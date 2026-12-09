import { OTPWidget } from "@msg91comm/sendotp-react-native";
import { getRealFirebaseModules } from "../firebaseConfig";

const widgetId = process.env.EXPO_PUBLIC_MSG91_WIDGET_ID || "";
const tokenAuth = process.env.EXPO_PUBLIC_MSG91_TOKEN_AUTH || "";
const wordpressApiBase = (process.env.EXPO_PUBLIC_POPWOOD_API_BASE_URL || "https://ridhisidhiwood.com").replace(/\/$/, "");
const apiBase = process.env.EXPO_PUBLIC_MSG91_AUTH_API_URL || `${wordpressApiBase}/wp-json/popwood/v1/auth/msg91`;
const otpLength = Math.max(4, Math.min(8, Number(process.env.EXPO_PUBLIC_MSG91_OTP_LENGTH) || 4));

const idleState = () => ({ status: "idle", phoneNumber: null, canVerify: false, sent: false,
  user: null, error: null, resendAvailableAt: 0 });
const authError = (code, message) => Object.assign(new Error(message), { code });

export function getMsg91OtpLength() { return otpLength; }

export function createMsg91PhoneOtpSession() {
  let current = null;
  const subscribers = new Set();
  const state = () => current ? { status: current.status, phoneNumber: current.phoneNumber,
    canVerify: Boolean(current.reqId || current.accessToken), sent: current.sent,
    user: current.user, error: current.error, resendAvailableAt: current.resendAvailableAt } : idleState();
  const publish = () => subscribers.forEach((callback) => callback(state()));
  function clear() { current = null; publish(); }

  async function firebaseSignIn(session, accessToken) {
    if (current !== session) throw authError("auth/session-expired", "Request a new OTP before continuing.");
    if (!/^https:\/\/[^/]+/i.test(apiBase)) throw authError("auth/msg91-not-configured", "OTP sign-in is awaiting server configuration.");
    const response = await fetch(apiBase.replace(/\/$/, ""), {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phoneNumber: session.phoneNumber, accessToken }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || typeof result.customToken !== "string") {
      // WordPress REST errors use { code, message, data }, not { error }.
      // Preserve the server's safe, actionable message so failures after MSG91
      // accepts the OTP (for example Firebase account/token errors) aren't
      // incorrectly shown as an invalid OTP.
      const message = [result.message, result.error, result.detail]
        .find((value) => typeof value === "string" && value.trim());
      throw authError(
        "auth/msg91-bridge-failed",
        message || "Phone verification could not be completed. Please try again."
      );
    }
    const { auth, authModule } = getRealFirebaseModules();
    const signedIn = await authModule.signInWithCustomToken(auth, result.customToken);
    if (current !== session || signedIn.user?.phoneNumber !== session.phoneNumber) {
      if (auth.currentUser?.uid === signedIn.user?.uid) await authModule.signOut(auth);
      throw authError("auth/phone-number-mismatch", "The verified phone number does not match this request.");
    }
    session.user = signedIn.user;
    session.status = "verified";
    session.error = null;
    publish();
    return signedIn.user;
  }

  async function request(phoneNumber, { forceResend = false } = {}) {
    if (!widgetId || !tokenAuth) throw authError("auth/msg91-not-configured", "MSG91 mobile OTP is awaiting dashboard setup.");
    if (!/^https:\/\/[^/]+/i.test(apiBase)) throw authError("auth/msg91-not-configured", "OTP sign-in is awaiting server configuration.");
    const previous = current?.phoneNumber === phoneNumber ? current : null;
    if (previous?.status === "sent" && !forceResend) return state();
    if (previous?.resendAvailableAt > Date.now()) {
      throw authError("auth/resend-too-soon", "Please wait before requesting another OTP.");
    }
    const session = { phoneNumber, status: "requesting", reqId: previous?.reqId || null, accessToken: null,
      sent: false, user: null, error: null, resendAvailableAt: 0 };
    current = session;
    publish();
    try {
      await OTPWidget.initializeWidget(widgetId, tokenAuth);
      const result = forceResend && session.reqId
        ? await OTPWidget.retryOTP({ reqId: session.reqId, retryChannel: 11 })
        : await OTPWidget.sendOTP({ identifier: phoneNumber.replace("+", "") });
      if (current !== session || result?.type !== "success") throw authError("auth/unknown", result?.message || "MSG91 could not send the OTP.");
      session.reqId = result.message || session.reqId;
      session.accessToken = result["access-token"] || null;
      session.sent = true;
      session.status = "sent";
      session.resendAvailableAt = Date.now() + 30000;
      publish();
      if (session.accessToken && result.invisibleVerified) {
        session.status = "verifying";
        publish();
        await firebaseSignIn(session, session.accessToken);
      }
      return state();
    } catch (error) {
      if (current === session) { session.status = "error"; session.error = error; publish(); }
      throw error;
    }
  }

  async function confirm(code, phoneNumber) {
    const session = current;
    if (!session || session.phoneNumber !== phoneNumber || !session.reqId) throw authError("auth/session-expired", "Request a new OTP before continuing.");
    if (session.user) return session.user;
    if (!new RegExp(`^\\d{${otpLength}}$`).test(String(code || "").trim())) throw authError("auth/missing-verification-code", `Enter the complete ${otpLength}-digit verification code.`);
    session.status = "verifying"; session.error = null; publish();
    try {
      const result = await OTPWidget.verifyOTP({ reqId: session.reqId, otp: String(code).trim() });
      // MSG91's Verify OTP endpoint returns its JWT in `message`; some SDK/API
      // versions expose the same value as `access-token`.
      const accessToken = result?.["access-token"] || result?.message;
      if (current !== session || result?.type !== "success" || typeof accessToken !== "string" || accessToken.length < 20) {
        throw authError("auth/invalid-verification-code", result?.message || "The OTP is incorrect. Check the code and try again.");
      }
      session.accessToken = accessToken;
      return await firebaseSignIn(session, session.accessToken);
    } catch (error) {
      if (current === session) { session.status = "sent"; session.error = error; publish(); }
      throw error;
    }
  }

  return { request, confirm, clear, getState: state, subscribe(callback) {
    subscribers.add(callback); callback(state()); return () => subscribers.delete(callback);
  } };
}
