const otpError = (code, message) => Object.assign(new Error(message), { code });
const idleState = () => ({
  status: "idle", phoneNumber: null, canVerify: false, sent: false,
  user: null, error: null, resendAvailableAt: 0,
});

// Credentials stay in memory and belong to one phone-number request only.
export function createPhoneOtpSession({ getModules, now = Date.now }) {
  let current = null;
  let authTask = Promise.resolve();
  const subscribers = new Set();
  const getState = () => current ? {
    status: current.status,
    phoneNumber: current.phoneNumber,
    canVerify: Boolean(current.verificationId) && current.status !== "error",
    sent: current.sent,
    user: current.user,
    error: current.error,
    resendAvailableAt: current.resendAvailableAt,
  } : idleState();
  const publish = () => subscribers.forEach((callback) => callback(getState()));
  const isCurrent = (session) => current === session && session.acceptEvents;
  const cancelled = () => otpError("auth/request-cancelled", "The OTP request was cancelled.");

  function settleSend(session, error) {
    clearTimeout(session.timer);
    if (session.settled) return;
    session.settled = true;
    if (error) session.reject(error);
    else session.resolve(getState());
  }

  function clear() {
    if (current) {
      current.acceptEvents = false;
      settleSend(current, cancelled());
    }
    current = null;
    publish();
  }

  function fail(session, error) {
    if (!isCurrent(session) || session.user) return;
    session.acceptEvents = false;
    session.status = "error";
    session.error = error;
    session.verificationId = null;
    session.resendAvailableAt = 0;
    settleSend(session, error);
    publish();
  }

  function authenticate(session, verificationId, code) {
    if (session.authPromise) return session.authPromise;
    const { auth, authModule } = session.modules;
    session.status = "verifying";
    session.error = null;
    publish();
    const task = authTask.then(async () => {
      if (!isCurrent(session)) throw cancelled();
      const credential = authModule.PhoneAuthProvider.credential(verificationId, code);
      const result = await authModule.signInWithCredential(auth, credential);
      if (!isCurrent(session) || result.user?.phoneNumber !== session.phoneNumber) {
        if (result.user?.uid && auth.currentUser?.uid === result.user.uid) {
          await authModule.signOut(auth);
        }
        throw isCurrent(session)
          ? otpError("auth/phone-number-mismatch", "The verified phone number does not match this request.")
          : cancelled();
      }
      session.user = result.user;
      session.status = "verified";
      session.error = null;
      settleSend(session);
      publish();
      return result.user;
    }).catch((error) => {
      if (isCurrent(session)) {
        if (["auth/session-expired", "auth/code-expired", "auth/phone-number-mismatch"].includes(error.code)) {
          fail(session, error);
        } else {
          session.status = session.verificationId ? "sent" : "error";
          session.error = error;
          if (!session.verificationId) session.resendAvailableAt = 0;
          settleSend(session, error);
          publish();
        }
      }
      throw error;
    }).finally(() => { session.authPromise = null; });
    session.authPromise = task;
    // Serialize native sign-in/sign-out, including cleanup after a cancelled request.
    authTask = task.catch(() => {});
    return task;
  }

  function request(phoneNumber, { forceResend = false } = {}) {
    const modules = getModules();
    if (current?.phoneNumber === phoneNumber) {
      if (current.status === "requesting") return current.sendPromise;
      if (current.status === "verifying") {
        throw otpError("auth/verification-in-progress", "Verification is already in progress.");
      }
      if (current.user || (!forceResend && current.verificationId)) return Promise.resolve(getState());
      if (current.resendAvailableAt > now()) {
        throw otpError("auth/resend-too-soon", "Please wait before requesting another OTP.");
      }
    }
    clear();
    const session = {
      modules, phoneNumber, status: "requesting", acceptEvents: true,
      verificationId: null, sent: false, user: null, error: null,
      resendAvailableAt: 0, settled: false, authPromise: null,
    };
    session.sendPromise = new Promise((resolve, reject) => {
      session.resolve = resolve;
      session.reject = reject;
    });
    current = session;
    session.timer = setTimeout(() => fail(session, otpError(
      "auth/verification-timeout", "Phone verification timed out. Please try again."
    )), 120000);
    publish();

    const start = authTask.then(async () => {
      if (!isCurrent(session)) return;
      if (modules.auth.currentUser) await modules.authModule.signOut(modules.auth);
      if (!isCurrent(session)) return;
      // RNFB's modular signInWithPhoneNumber ignores a force-resend argument.
      // verifyPhoneNumber exposes both the Android resend token and auto-verification.
      modules.authModule.verifyPhoneNumber(modules.auth, phoneNumber, 60, forceResend)
        .on("state_changed", (snapshot) => {
          if (!isCurrent(session) || session.user) return;
          if (snapshot.state === "error") {
            fail(session, snapshot.error || otpError("auth/unknown", "Phone verification failed."));
          } else if (snapshot.state === "verified") {
            // Android instant verification can return no ID/code; the SDK consumes
            // its native cached credential ONLY after this verified callback.
            authenticate(session, snapshot.verificationId || null, snapshot.code || null).catch(() => {});
          } else if (["sent", "timeout"].includes(snapshot.state) && snapshot.verificationId) {
            session.verificationId = snapshot.verificationId;
            if (!session.sent) session.resendAvailableAt = now() + 30000;
            session.sent = true;
            if (!session.authPromise) session.status = "sent";
            // Auto-retrieval timeout does not expire the manually entered OTP.
            settleSend(session);
            publish();
          }
        }, (error) => fail(session, error));
    }).catch((error) => fail(session, error));
    authTask = start;
    return session.sendPromise;
  }

  function confirm(code, phoneNumber) {
    const session = current;
    if (!session || !isCurrent(session) || session.phoneNumber !== phoneNumber) {
      throw otpError("auth/session-expired", "Request a new OTP before continuing.");
    }
    if (session.user) return Promise.resolve(session.user);
    if (session.authPromise) return session.authPromise;
    if (!/^\d{6}$/.test(String(code || "").trim())) {
      throw otpError("auth/missing-verification-code", "Enter the complete 6-digit verification code.");
    }
    if (!session.verificationId) throw otpError("auth/session-expired", "Request a new OTP before continuing.");
    return authenticate(session, session.verificationId, code.trim());
  }

  return {
    request, confirm, clear, getState,
    subscribe(callback) {
      subscribers.add(callback);
      callback(getState());
      return () => subscribers.delete(callback);
    },
  };
}
