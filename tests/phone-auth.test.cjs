const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const babel = require("@babel/core");
const root = path.resolve(__dirname, "..");
const phone = "+919000000001";
const otherPhone = "+919000000002";
const flush = () => new Promise((resolve) => setImmediate(resolve));
const error = (code) => Object.assign(new Error(code), { code });

function load(relative, mocks = {}, timers = {}) {
  const filename = path.join(root, relative);
  const code = babel.transformSync(fs.readFileSync(filename, "utf8"), {
    filename, configFile: false, babelrc: false,
    plugins: ["@babel/plugin-transform-modules-commonjs"],
  }).code;
  const module = { exports: {} };
  vm.runInThisContext("(function(require,module,exports,setTimeout,clearTimeout){" + code + "\n})", { filename })(
    (name) => Object.hasOwn(mocks, name) ? mocks[name] : require(name), module, module.exports,
    timers.setTimeout || setTimeout, timers.clearTimeout || clearTimeout
  );
  return module.exports;
}

function fixture() {
  const f = { calls: [], listeners: [], time: 1000, timers: new Map(), signedOut: 0, nextTimer: 0 };
  const auth = { currentUser: null };
  const authModule = {
    signOut: async () => { f.signedOut++; auth.currentUser = null; },
    verifyPhoneNumber: (...args) => {
      f.calls.push(args);
      return { on: (event, callback, onError) => { f.listeners.push({ callback, onError }); } };
    },
    PhoneAuthProvider: { credential: (id, code) => ({ id, code }) },
    signInWithCredential: async (_, credential) => {
      f.credentials.push(credential);
      const user = f.signIn ? await f.signIn() : { uid: "verified-user", phoneNumber: phone };
      auth.currentUser = user;
      return { user };
    },
  };
  f.credentials = [];
  f.modules = { auth, authModule };
  const { createPhoneOtpSession } = load("utils/phoneOtpSession.js", {}, {
    setTimeout: (callback) => { const id = ++f.nextTimer; f.timers.set(id, callback); return id; },
    clearTimeout: (id) => f.timers.delete(id),
  });
  f.session = createPhoneOtpSession({ getModules: () => f.modules, now: () => f.time });
  f.emit = (state, extra = {}, index = f.listeners.length - 1) => f.listeners[index].callback({ state, ...extra });
  f.sent = async () => {
    const pending = f.session.request(phone); await flush();
    f.emit("sent", { verificationId: "first-id" }); await pending;
  };
  return f;
}

test("request waits for Firebase code-sent, deduplicates taps, and does not sign in early", async () => {
  const f = fixture(); const first = f.session.request(phone); const second = f.session.request(phone);
  assert.equal(first, second); await flush();
  assert.equal(f.calls.length, 1); assert.deepEqual(f.calls[0].slice(1), [phone, 60, false]);
  assert.equal(f.session.getState().sent, false); assert.equal(f.credentials.length, 0);
  f.emit("sent", { verificationId: "private-id" }); const result = await first;
  assert.equal(result.canVerify, true); assert.equal(result.resendAvailableAt, 31000);
  assert.equal(Object.hasOwn(result, "verificationId"), false); assert.equal(f.timers.size, 0);
  f.session.clear();
});

test("manual OTP validates six digits and the phone-number binding before native sign-in", async () => {
  const f = fixture(); await f.sent();
  for (const code of ["", "12345", "1234567", "abcdef"]) assert.throws(() => f.session.confirm(code, phone), { code: "auth/missing-verification-code" });
  assert.throws(() => f.session.confirm("123456", otherPhone), { code: "auth/session-expired" });
  assert.equal(f.credentials.length, 0);
  const one = f.session.confirm("123456", phone); const two = f.session.confirm("123456", phone);
  assert.equal(one, two); const user = await one;
  assert.equal(user.uid, "verified-user"); assert.equal(f.credentials.length, 1);
  assert.equal(f.session.getState().status, "verified"); f.session.clear();
});

test("wrong OTP is retryable, but expired OTP requires a fresh request", async () => {
  const f = fixture(); await f.sent();
  f.signIn = async () => { throw error("auth/invalid-verification-code"); };
  await assert.rejects(f.session.confirm("123456", phone), { code: "auth/invalid-verification-code" });
  assert.equal(f.session.getState().canVerify, true);
  f.signIn = async () => { throw error("auth/session-expired"); };
  await assert.rejects(f.session.confirm("123456", phone), { code: "auth/session-expired" });
  assert.equal(f.session.getState().canVerify, false); assert.equal(f.session.getState().resendAvailableAt, 0);
  f.session.clear();
});

test("automatic and instant verification sign in using the native verified credential", async () => {
  for (const snapshot of [{ verificationId: "auto-id", code: "123456" }, { verificationId: null, code: null }]) {
    const f = fixture(); const pending = f.session.request(phone); await flush();
    f.emit("verified", snapshot); const result = await pending;
    assert.equal(result.user.uid, "verified-user"); assert.equal(result.status, "verified");
    assert.deepEqual(f.credentials[0], { id: snapshot.verificationId, code: snapshot.code });
    f.session.clear();
  }
});

test("auto-retrieval timeout preserves manual verification and the original cooldown", async () => {
  const f = fixture(); await f.sent(); f.time = 61000;
  f.emit("timeout", { verificationId: "first-id" });
  assert.equal(f.session.getState().canVerify, true); assert.equal(f.session.getState().resendAvailableAt, 31000);
  await f.session.confirm("123456", phone); f.session.clear();
});

test("resend enforces the cooldown and uses the native force-resend flag", async () => {
  const f = fixture(); await f.sent();
  assert.throws(() => f.session.request(phone, { forceResend: true }), { code: "auth/resend-too-soon" });
  f.time = 31001; const pending = f.session.request(phone, { forceResend: true }); await flush();
  assert.equal(f.calls[1][3], true);
  f.emit("verified", { verificationId: "old-id", code: "111111" }, 0);
  assert.equal(f.credentials.length, 0);
  f.emit("sent", { verificationId: "new-id" }); await pending;
  await f.session.confirm("123456", phone); assert.equal(f.credentials[0].id, "new-id"); f.session.clear();
});

test("native errors and stalled security checks reject the send request without claiming SMS sent", async () => {
  for (const timedOut of [false, true]) {
    const f = fixture(); const pending = f.session.request(phone);
    const rejected = assert.rejects(pending, { code: timedOut ? "auth/verification-timeout" : "auth/billing-not-enabled" });
    await flush();
    if (timedOut) [...f.timers.values()][0]();
    else f.emit("error", { error: error("auth/billing-not-enabled") });
    await rejected;
    assert.equal(f.session.getState().sent, false); assert.equal(f.session.getState().canVerify, false);
    f.emit("verified", { verificationId: "late", code: "123456" }); await flush();
    assert.equal(f.credentials.length, 0); f.session.clear();
  }
});

test("cancelling or changing the phone ignores all late native callbacks", async () => {
  const f = fixture(); const pending = f.session.request(phone);
  const rejected = assert.rejects(pending, { code: "auth/request-cancelled" }); await flush();
  const next = f.session.request(otherPhone); await rejected; await flush();
  f.emit("verified", { verificationId: "old", code: "123456" }, 0); await flush();
  assert.equal(f.credentials.length, 0); assert.equal(f.session.getState().phoneNumber, otherPhone);
  f.emit("sent", { verificationId: "new" }); await next; f.session.clear();
  f.emit("verified", { verificationId: "new", code: "123456" }); await flush();
  assert.equal(f.credentials.length, 0);
});

test("an in-flight sign-in cancelled by logout is signed out before the next request starts", async () => {
  const f = fixture(); await f.sent(); let finish;
  f.signIn = () => new Promise((resolve) => { finish = resolve; });
  const verification = f.session.confirm("123456", phone);
  const rejected = assert.rejects(verification, { code: "auth/request-cancelled" }); await flush();
  f.session.clear(); const next = f.session.request(otherPhone); await flush();
  assert.equal(f.calls.length, 1);
  finish({ uid: "cancelled-user", phoneNumber: phone }); await rejected; await flush();
  assert.equal(f.modules.auth.currentUser, null); assert.equal(f.signedOut, 1); assert.equal(f.calls.length, 2);
  f.emit("sent", { verificationId: "new" }); await next; f.session.clear();
});

test("a native credential for another phone is rejected and signed out", async () => {
  const f = fixture(); await f.sent(); f.signIn = async () => ({ uid: "wrong", phoneNumber: otherPhone });
  await assert.rejects(f.session.confirm("123456", phone), { code: "auth/phone-number-mismatch" });
  assert.equal(f.modules.auth.currentUser, null); assert.equal(f.session.getState().user, null); f.session.clear();
});

test("runtime guard distinguishes Expo Go, missing modules, and broken native configuration", () => {
  for (const kind of ["go", "missing", "broken"]) {
    let required = 0;
    const mocks = {
      "react-native": { Platform: { OS: "android" }, TurboModuleRegistry: { get: () => kind === "broken" ? {} : null } },
      "expo-constants": { executionEnvironment: kind === "go" ? "storeClient" : "bare" },
      "./utils/demoSession": { getDemoFirebaseModules: () => null },
      "@react-native-firebase/app": { getApps: () => { required++; throw new Error("bad google-services"); } },
      "@react-native-firebase/auth": {}, "@react-native-firebase/firestore": {},
    };
    const config = load("firebaseConfig.js", mocks);
    assert.throws(config.getPhoneAuthModules, { code: { go: "firebase/expo-go-unsupported", missing: "firebase/native-module-unavailable", broken: "firebase/initialization-failed" }[kind] });
    assert.equal(required, kind === "broken" ? 1 : 0);
  }
});

test("phone normalization, OTP validation, and profile writes require the currently authenticated UID", async () => {
  const f = fixture(); const writes = [];
  const user = { uid: "live", phoneNumber: phone };
  f.modules.auth.currentUser = user;
  f.modules.db = {};
  f.modules.firestoreModule = {
    doc: (_, collection, uid) => ({ collection, uid }),
    getDoc: async () => ({ exists: () => true, data: () => ({ uid: "live", phoneNumber: phone, profileComplete: true, status: "active" }) }),
    setDoc: async (...args) => writes.push(args), serverTimestamp: () => "server-time",
  };
  const api = load("utils/firebaseAuth.js", {
    "../firebaseConfig": { getFirebaseModules: () => f.modules, getRealFirebaseModules: () => f.modules, getPhoneAuthModules: () => f.modules },
    "../data/roles": { roles: [{ name: "Farmer", screen: "Farmer" }, { name: "Nursery", screen: "Nursery" }] },
    "./msg91PhoneOtpSession": { createMsg91PhoneOtpSession: () => f.session, getMsg91OtpLength: () => 4 },
  });
  assert.equal(api.normalizeIndianPhoneNumber("90000 00001"), phone);
  assert.equal(api.normalizeIndianPhoneNumber(phone), phone);
  assert.throws(() => api.normalizeIndianPhoneNumber("123"), { code: "auth/invalid-phone-number" });
  assert.equal(api.getPhoneOtpLength(), 4);
  assert.equal(api.validateOtp("1234"), true); assert.equal(api.validateOtp("12345"), false);
  await assert.rejects(api.completeVerifiedLogin({ uid: "old", phoneNumber: phone }, "Farmer"));
  assert.equal(writes.length, 0);
  assert.equal(await api.completeVerifiedLogin(user, "Nursery"), "Nursery");
  assert.deepEqual(writes[0][0], { collection: "users", uid: "live" });
  assert.equal(writes[0][1].selectedRole, "Nursery"); assert.deepEqual(writes[0][2], { merge: true });
  assert.match(api.getFirebaseErrorMessage(error("auth/billing-not-enabled")), /billing/);
  f.session.clear();
});
