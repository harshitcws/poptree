const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const babel = require("@babel/core");
const React = require("react");
const { act, create } = require("react-test-renderer");
global.IS_REACT_ACT_ENVIRONMENT = true;
const text = (node) => node == null ? "" : typeof node !== "object" ? String(node) : (Array.isArray(node) ? node : node.children || []).map(text).join(" ");
function fixture({ unavailable = false, demo = false } = {}) {
  const state = { api: [], sends: [], verifies: [], signOuts: 0, cleaned: 0 };
  const policy = { version: "test", supportEmail: "support@example.test", processingDays: 7, businessRetentionDays: 30, backupRetentionDays: 7, receiptRetentionDays: 7 };
  const accountRequest = async (url, opts) => {
    state.api.push([url, opts]);
    if (unavailable) throw new Error("Account deletion is not configured yet.");
    if (url === "/policy") return policy;
    if (url === "/requests") return { requestId: "test-reference", receipt: "test-receipt", status: "queued" };
    return { status: "complete" };
  };
  const mocks = {
    "react-native": { ...Object.fromEntries(["View", "Text", "TextInput", "TouchableOpacity", "Image", "ScrollView", "ActivityIndicator", "KeyboardAvoidingView"].map((name) => [name, name])),
      Platform: { OS: "android" }, StyleSheet: { create: (styles) => styles }, Linking: { openURL() {} } },
    "@expo/vector-icons": { Ionicons: "Icon" },
    "../utils/accountDeletionApi": { accountRequest },
    "../utils/accountIdentity": { createDeletionIdentity: () => ({ send: async (phone) => state.sends.push(phone),
      verify: async (code) => { state.verifies.push(code); if (code !== "654321") throw new Error("The OTP is incorrect."); return "verified-real-token"; },
      clear: () => state.cleaned++, }) },
    "../utils/firebaseAuth": { getFirebaseErrorMessage: (err) => err.message },
    "../utils/userRoleSession": { clearAuthSession: async () => state.signOuts++ },
    "../utils/demoSession": { getDemoSession: () => demo ? { isDemo: true } : null },
    "../components/DeletionRecaptcha": { default: () => null, __esModule: true },
  };
  const filename = path.resolve(__dirname, "../screens/AccountDeletionScreen.js");
  const compiled = babel.transformSync(fs.readFileSync(filename, "utf8"), { filename, configFile: false, babelrc: false,
    plugins: ["@babel/plugin-transform-modules-commonjs", ["@babel/plugin-transform-react-jsx", { runtime: "automatic" }]] }).code;
  const mod = { exports: {} };
  vm.runInThisContext(`(function(require,module,exports){${compiled}\n})`)((name) => mocks[name] || (name.endsWith(".png") ? 1 : require(name)), mod, mod.exports);
  state.mount = async () => act(async () => { state.renderer = create(React.createElement(mod.exports.default, { navigation: { reset() {} } })); });
  state.button = (label) => state.renderer.root.findAllByType("TouchableOpacity").find((item) => text(item.toJSON ? item.toJSON() : { children: item.findAllByType("Text").flatMap((t) => t.children) }).includes(label));
  state.press = async (label) => act(async () => state.button(label).props.onPress());
  state.input = async (label, value) => act(async () => state.renderer.root.findAllByType("TextInput").find((node) => node.props.accessibilityLabel === label).props.onChangeText(value));
  state.text = () => text(state.renderer.toJSON());
  state.close = async () => act(async () => state.renderer.unmount());
  return state;
}
test("Android deletion screen is public and fails closed when backend/policy is unavailable", async () => {
  const f = fixture({ unavailable: true }); await f.mount();
  try {
    assert.match(f.text(), /Delete your account/); assert.match(f.text(), /No request has been submitted/);
    assert.equal(f.renderer.root.findAllByType("TextInput").length, 0);
    assert.ok(f.button("Retry connection"));
  } finally { await f.close(); }
});
test("Android demo session cannot initiate deletion or send verification SMS", async () => {
  const f = fixture({ demo: true }); await f.mount();
  try { await f.input("Account mobile number", "9999999999"); await f.press("Send verification code");
    assert.equal(f.sends.length, 0); assert.match(f.text(), /Demo access cannot delete/);
    assert.equal(f.api.length, 1);
  } finally { await f.close(); }
});
test("Android deletion requires consent and OTP, shows request receipt only after server accepts", async () => {
  const f = fixture(); await f.mount();
  try {
    await f.input("Account mobile number", "9000000001"); await f.press("Send verification code");
    assert.equal(f.button("Confirm account deletion").props.disabled, true);
    await f.input("Deletion verification code", "123456");
    await act(async () => f.renderer.root.findAllByType("TouchableOpacity").find((node) => node.props.accessibilityRole === "checkbox").props.onPress());
    await f.press("Confirm account deletion"); assert.match(f.text(), /OTP is incorrect/);
    assert.equal(f.api.length, 1); assert.equal(f.signOuts, 0);
    await f.input("Deletion verification code", "654321"); await f.press("Confirm account deletion");
    assert.equal(f.api[1][0], "/requests"); assert.equal(f.api[1][1].token, "verified-real-token");
    assert.equal(f.api[1][1].body.uid, undefined);
    assert.match(f.text(), /Deletion request received/); assert.match(f.text(), /not a claim/);
    assert.equal(f.signOuts, 1);
    await f.press("Check request status"); assert.match(f.text(), /Account deletion completed/);
  } finally { await f.close(); }
});
