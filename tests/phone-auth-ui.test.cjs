const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const babel = require("@babel/core");
const React = require("react");
const { act, create } = require("react-test-renderer");
global.IS_REACT_ACT_ENVIRONMENT = true;
const phone = "+919000000001";
const user = { uid: "real-auth-uid", phoneNumber: phone };
const text = (node) => node == null ? "" : typeof node !== "object" ? String(node)
  : (Array.isArray(node) ? node : node.children || []).map(text).join(" ");

function fixture(screen, initial = {}, selectedRole = "Farmer", demoEnabled = false) {
  const f = { alerts: [], requests: [], confirms: [], profiles: [], roles: [], navigations: [], clears: 0 };
  f.state = { status: "sent", phoneNumber: phone, canVerify: true, sent: true, user: null, resendAvailableAt: 0, ...initial };
  const subscribers = new Set(); const listeners = new Map();
  f.emit = (state) => { f.state = state; subscribers.forEach((cb) => cb(state)); };
  f.event = (name) => (listeners.get(name) || []).forEach((cb) => cb());
  const navigation = {
    addListener: (name, cb) => {
      const list = listeners.get(name) || []; list.push(cb); listeners.set(name, list);
      return () => listeners.set(name, (listeners.get(name) || []).filter((value) => value !== cb));
    },
  };
  for (const method of ["navigate", "replace", "reset"]) navigation[method] = (...args) => f.navigations.push([method, ...args]);
  const native = Object.fromEntries(["View", "Text", "ScrollView", "TextInput", "Image", "TouchableOpacity", "ActivityIndicator", "KeyboardAvoidingView"].map((name) => [name, name]));
  native.Platform = { OS: "android" };
  native.StyleSheet = { create: (styles) => styles };
  native.Alert = { alert: (...args) => f.alerts.push(args) };
  native.AppState = { addEventListener: () => ({ remove() {} }) };
  const api = {
    normalizeIndianPhoneNumber: (value) => {
      if (!/^[6-9]\d{9}$/.test(value)) throw new Error("Invalid mobile number");
      return `+91${value}`;
    },
    clearPendingPhoneConfirmation: () => { f.clears++; f.emit({ status: "idle", canVerify: false }); },
    getFirebaseErrorMessage: (error) => error.message,
    getPhoneOtpLength: () => 6,
    getPhoneOtpState: () => f.state,
    subscribeToPhoneOtp: (cb) => { subscribers.add(cb); cb(f.state); return () => subscribers.delete(cb); },
    requestPhoneOtp: (...args) => {
      f.requests.push(args);
      return new Promise((resolve, reject) => { f.resolveSend = resolve; f.rejectSend = reject; });
    },
    confirmPhoneOtp: (...args) => {
      f.confirms.push(args);
      return new Promise((resolve, reject) => { f.resolveVerify = resolve; f.rejectVerify = reject; });
    },
    validateOtp: (code) => /^\d{6}$/.test(code),
    completeVerifiedLogin: async (...args) => { f.profiles.push(args); return f.complete ? f.complete() : "Farmer"; },
  };
  const filename = path.resolve(__dirname, "../screens/auth/" + screen + "Screen.js");
  const code = babel.transformSync(fs.readFileSync(filename, "utf8"), {
    filename, configFile: false, babelrc: false,
    plugins: ["@babel/plugin-transform-modules-commonjs", ["@babel/plugin-transform-react-jsx", { runtime: "automatic" }]],
  }).code;
  const module = { exports: {} };
  vm.runInThisContext("(function(require,module,exports){" + code + "\n})", { filename })((name) => {
    if (name === "react-native") return native;
    if (name.endsWith("firebaseAuth")) return api;
    if (name.endsWith("smsOtpAutofill")) return { subscribeToSmsOtp: () => () => {}, clearCapturedSmsOtp: () => {}, startSmsOtpAutofill: async () => false };
    if (name.endsWith("LoginRolePicker")) return { default: () => null, __esModule: true };
    if (name.endsWith("BotanicalSurface")) return { default: ({ children }) => children, __esModule: true };
    if (name === "@expo/vector-icons") return { Ionicons: "Ionicons" };
    if (name.endsWith("DemoCredentials")) return { default: () => null, __esModule: true };
    if (name.endsWith("demoSession")) return {
      isDemoEnabled: () => demoEnabled,
      isDemoPhone: (value) => value === "+919999999999",
      requestDemoOtp: (value) => { if (!demoEnabled || value !== "+919999999999") throw new Error("Demo is disabled"); f.demoRequested = true; },
      confirmDemoOtp: (value, code, role) => { if (!demoEnabled || value !== "+919999999999" || code !== "123456") throw new Error("Incorrect demo OTP");
        return { screen: role === "Aadti" ? "AadtiProfile" : role + "Home" }; },
    };
    if (name.endsWith("userRoleSession")) return { clearAuthSession: async () => {}, saveSelectedRole: async (role) => { f.roles.push(role); return role; } };
    if (name.endsWith(".png")) return 1;
    return require(name);
  }, module, module.exports);
  f.mount = async (strict = false) => act(async () => {
    const element = React.createElement(module.exports.default, { navigation, route: { params: { selectedRole, phoneNumber: demoEnabled ? "+919999999999" : phone, demo: demoEnabled } } });
    f.renderer = create(strict ? React.createElement(React.StrictMode, null, element) : element);
  });
  f.buttons = () => f.renderer.root.findAllByType("TouchableOpacity");
  f.change = async (value) => act(async () => f.renderer.root.findByType("TextInput").props.onChangeText(value));
  f.close = async () => act(async () => f.renderer.unmount());
  return f;
}

test("Login waits for successful Firebase send, blocks double taps, then passes only phone and role", async () => {
  const f = fixture("Login"); await f.mount();
  try {
    await f.change("9000000001"); let pending;
    await act(async () => { pending = f.buttons()[0].props.onPress(); });
    assert.equal(f.requests.length, 1); assert.equal(f.navigations.length, 0);
    assert.equal(f.buttons()[0].props.disabled, true);
    await act(async () => { f.buttons()[0].props.onPress(); }); assert.equal(f.requests.length, 1);
    await act(async () => { f.resolveSend({ status: "sent" }); await pending; });
    assert.deepEqual(f.navigations, [["navigate", "Otp", { phoneNumber: phone, selectedRole: "Farmer" }]]);
  } finally { await f.close(); }
});

test("unsupported runtime/send failure stays on Login and never claims code sent", async () => {
  const f = fixture("Login"); await f.mount();
  try {
    await f.change("123"); await act(async () => f.buttons()[0].props.onPress()); assert.equal(f.requests.length, 0);
    await f.change("9000000001"); let pending;
    await act(async () => { pending = f.buttons()[0].props.onPress(); });
    await act(async () => { f.rejectSend(new Error("Use the development build, not Expo Go")); await pending; });
    assert.equal(f.navigations.length, 0); assert.equal(f.buttons()[0].props.disabled, false);
    assert.match(f.alerts.at(-1)[1], /development build/);
  } finally { await f.close(); }
});

test("leaving Login cancels an in-flight request and ignores its late response", async () => {
  const f = fixture("Login"); await f.mount();
  try {
    await f.change("9000000001"); let pending;
    await act(async () => { pending = f.buttons()[0].props.onPress(); });
    await act(async () => f.event("blur"));
    await act(async () => { f.resolveSend({ status: "sent" }); await pending; });
    assert.equal(f.navigations.length, 0); assert.ok(f.clears > 0);
  } finally { await f.close(); }
});

test("OTP mount, including Strict Mode, does not send duplicate SMS; missing session offers resend", async () => {
  const f = fixture("Otp", { status: "idle", canVerify: false, sent: false }); await f.mount(true);
  try {
    assert.equal(f.requests.length, 0); assert.equal(f.buttons()[0].props.disabled, true);
    assert.doesNotMatch(text(f.renderer.toJSON()), /code sent to/);
    assert.match(text(f.renderer.toJSON()), /session was interrupted/);
  } finally { await f.close(); }
});

test("manual verification checks six digits, deduplicates taps, and completes the selected role", async () => {
  const f = fixture("Otp", {}, "Contractor"); await f.mount();
  try {
    await f.change("12345"); await act(async () => f.buttons()[0].props.onPress()); assert.equal(f.confirms.length, 0);
    await f.change("123456"); let pending;
    await act(async () => { pending = f.buttons()[0].props.onPress(); });
    await act(async () => { f.buttons()[0].props.onPress(); });
    assert.deepEqual(f.confirms, [["123456", phone]]); assert.equal(f.buttons()[1].props.disabled, true);
    await act(async () => { f.emit({ ...f.state, status: "verified", user }); f.resolveVerify(user); await pending; });
    assert.deepEqual(f.profiles, [[user, "Contractor"]]); assert.deepEqual(f.roles, ["Contractor"]);
    assert.equal(f.navigations.at(-1)[1].routes[0].name, "Contractor");
  } finally { await f.close(); }
});

test("automatic verification routes a new verified user to ProfileSetup exactly once", async () => {
  const f = fixture("Otp", {}, "Nursery"); f.complete = async () => null; await f.mount();
  try {
    await act(async () => f.emit({ ...f.state, status: "verified", user }));
    assert.equal(f.profiles.length, 1); assert.equal(f.roles.length, 0);
    assert.deepEqual(f.navigations, [["replace", "ProfileSetup", { phoneNumber: phone, selectedRole: "Nursery" }]]);
  } finally { await f.close(); }
});

test("profile failure preserves the verified session for Continue without resending or repeating sign-in", async () => {
  const f = fixture("Otp"); f.complete = async () => { throw new Error("Profile service offline"); }; await f.mount();
  try {
    await act(async () => f.emit({ ...f.state, status: "verified", user }));
    assert.equal(f.profiles.length, 1); assert.equal(f.navigations.length, 0);
    assert.match(text(f.renderer.toJSON()), /Continue/); assert.equal(f.buttons()[1].props.disabled, true);
    f.complete = async () => "Farmer";
    await act(async () => f.buttons()[0].props.onPress());
    assert.equal(f.profiles.length, 2); assert.equal(f.confirms.length, 0); assert.equal(f.requests.length, 0);
    assert.equal(f.navigations.length, 1);
  } finally { await f.close(); }
});

test("Resend requests a fresh code, blocks verification during send, and handles instant verification", async () => {
  const f = fixture("Otp"); await f.mount();
  try {
    let pending; await act(async () => { pending = f.buttons()[1].props.onPress(); });
    assert.deepEqual(f.requests, [[phone, { forceResend: true }]]);
    assert.equal(f.buttons()[0].props.disabled, true);
    await act(async () => { f.emit({ ...f.state, status: "verified", user }); f.resolveSend(f.state); await pending; });
    assert.equal(f.profiles.length, 1); assert.equal(f.navigations.length, 1);
  } finally { await f.close(); }
});

test("OTP screen cannot consume a verified session belonging to another phone", async () => {
  const f = fixture("Otp", { phoneNumber: "+919000000002", status: "verified", user: { ...user, phoneNumber: "+919000000002" } });
  await f.mount();
  try { assert.equal(f.profiles.length, 0); assert.equal(f.buttons()[0].props.disabled, true); }
  finally { await f.close(); }
});

test("Android demo Login navigates without invoking Firebase or sending SMS", async () => {
  const f = fixture("Login", {}, "Farmer", true); await f.mount();
  try {
    await f.change("9999999999"); await act(async () => f.buttons()[0].props.onPress());
    assert.equal(f.requests.length, 0); assert.equal(f.demoRequested, true);
    assert.deepEqual(f.navigations[0], ["navigate", "Otp", { phoneNumber: "+919999999999", selectedRole: "Farmer", demo: true }]);
  } finally { await f.close(); }
});
for (const role of ["Farmer", "Contractor", "Aadti", "Nursery", "Transporter"]) {
  test(`Android demo OTP for ${role}: wrong code stays put; exact code navigates without Firebase writes`, async () => {
    const f = fixture("Otp", {}, role, true); await f.mount();
    try {
      await f.change("111111"); await act(async () => f.buttons()[0].props.onPress());
      assert.equal(f.navigations.length, 0); assert.match(f.alerts.at(-1)[1], /Incorrect demo OTP/);
      await f.change("123456"); await act(async () => f.buttons()[0].props.onPress());
      assert.equal(f.navigations.at(-1)[1].routes[0].name, role === "Aadti" ? "AadtiProfile" : role + "Home");
      assert.equal(f.confirms.length, 0); assert.equal(f.requests.length, 0); assert.equal(f.profiles.length, 0);
    } finally { await f.close(); }
  });
}
