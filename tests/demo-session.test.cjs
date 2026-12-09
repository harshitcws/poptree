const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const babel = require("@babel/core");
function fixture(enabled = true) {
  const cache = new Map();
  const env = { EXPO_PUBLIC_DEMO_MODE: enabled ? "read-only" : "disabled" };
  function load(file) {
    if (cache.has(file)) return cache.get(file).exports;
    const mod = { exports: {} }; cache.set(file, mod);
    const code = babel.transformSync(fs.readFileSync(file, "utf8"), { filename: file, configFile: false, babelrc: false,
      plugins: ["@babel/plugin-transform-modules-commonjs"] }).code;
    vm.runInNewContext(`(function(require,module,exports,process){${code}\n})`, { Date, Set, Object, String, Error })(
      (name) => { assert.ok(name.startsWith("."), "Demo code must not import Firebase or network libraries"); return load(path.resolve(path.dirname(file), name + ".js")); }, mod, mod.exports, { env });
    return mod.exports;
  }
  return { demo: load(path.resolve(__dirname, "../utils/demoSession.js")), env };
}
test("demo requires an explicit read-only flag; production defaults cannot authenticate", () => {
  const { demo, env } = fixture(false);
  assert.throws(() => demo.requestDemoOtp(demo.DEMO_PHONE), /not enabled/);
  assert.equal(demo.getDemoSession(), null);
  delete env.EXPO_PUBLIC_DEMO_MODE;
  assert.equal(demo.isDemoEnabled(), false);
});
test("only the exact demo phone/code and a known role work; no SMS or Firebase imports", () => {
  const { demo } = fixture();
  assert.throws(() => demo.requestDemoOtp("+919000000001"));
  assert.throws(() => demo.confirmDemoOtp(demo.DEMO_PHONE, "123456", "Farmer"), /Start demo/);
  demo.requestDemoOtp(demo.DEMO_PHONE);
  assert.throws(() => demo.confirmDemoOtp(demo.DEMO_PHONE, "111111", "Farmer"), /Incorrect/);
  assert.throws(() => demo.confirmDemoOtp(demo.DEMO_PHONE, "123456", "Admin"));
  assert.equal(demo.getDemoSession(), null);
  assert.equal(demo.confirmDemoOtp(demo.DEMO_PHONE, "123456", "Farmer").screen, "FarmerHome");
});
for (const role of ["Farmer", "Contractor", "Aadti", "Nursery", "Transporter"]) {
  test(`${role}: isolated profile, empty private records, no tokens/writes, logout clears session`, async () => {
    const { demo } = fixture(); demo.requestDemoOtp(demo.DEMO_PHONE);
    demo.confirmDemoOtp(demo.DEMO_PHONE, "123456", role);
    const modules = demo.getDemoFirebaseModules(); const fs = modules.firestoreModule;
    const profile = await fs.getDoc(fs.doc(null, "users", `demo:${role}`));
    assert.equal(profile.data().selectedRole, role);
    assert.equal((await fs.getDoc(fs.doc(null, "users", "some-real-uid"))).exists(), false);
    assert.equal((await fs.getDocs(fs.collection(null, "deals"))).size, 0);
    for (const method of ["setDoc", "updateDoc", "deleteDoc", "addDoc", "runTransaction", "writeBatch"]) assert.throws(() => fs[method](), /read-only/);
    assert.throws(() => modules.authModule.getIdToken(), /read-only/);
    assert.throws(() => modules.auth.currentUser.getIdToken(), /read-only/);
    demo.clearDemoSession(); assert.equal(demo.getDemoSession(), null);
    assert.equal(demo.getDemoFirebaseModules(), null);
  });
}
test("five wrong demo codes invalidate the request and enforce a cooldown", () => {
  const { demo } = fixture(); demo.requestDemoOtp(demo.DEMO_PHONE);
  for (let i = 0; i < 5; i++) assert.throws(() => demo.confirmDemoOtp(demo.DEMO_PHONE, "000000", "Farmer"));
  assert.throws(() => demo.requestDemoOtp(demo.DEMO_PHONE), /Wait one minute/);
});
