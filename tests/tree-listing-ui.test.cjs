const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const babel = require("@babel/core");
const React = require("react");
const { act, create } = require("react-test-renderer");
global.IS_REACT_ACT_ENVIRONMENT = true;
const root = path.resolve(__dirname, "..");
const text = (node) => node == null ? "" : typeof node !== "object" ? String(node)
  : (Array.isArray(node) ? node : node.children || []).map(text).join(" ");

function fixture(listing) {
  const f = { actions: [], alerts: [], navigations: [] };
  const native = Object.fromEntries(["View", "Text", "TextInput", "ScrollView", "TouchableOpacity", "ActivityIndicator"].map((key) => [key, key]));
  native.StyleSheet = { create: (styles) => styles };
  native.Alert = { alert: (...args) => f.alerts.push(args) };
  const save = (type, record, values) => {
    f.actions.push({ type, record, values });
    return new Promise((resolve, reject) => { f.resolve = resolve; f.reject = reject; });
  };
  const api = {
    createTreeListing: (values) => save("create", null, values),
    updateTreeListing: (record, values) => save("update", record, values),
  };
  const cache = new Map();
  function load(file) {
    if (cache.has(file)) return cache.get(file).exports;
    const module = { exports: {} }; cache.set(file, module);
    const code = babel.transformSync(fs.readFileSync(file, "utf8"), {
      filename: file, configFile: false, babelrc: false,
      plugins: ["@babel/plugin-transform-modules-commonjs", ["@babel/plugin-transform-react-jsx", { runtime: "automatic" }]],
    }).code;
    const localRequire = (name) => {
      if (name === "react-native") return native;
      if (name === "expo-image-picker" || name === "expo-location") return {};
      if (name.endsWith("firestoreData")) return api;
      if (name.endsWith("firebaseAuth")) return { getFirebaseErrorMessage: (error) => error.message };
      if (name.endsWith("ListingMedia")) return "ListingMedia";
      return name.startsWith(".") ? load(path.resolve(path.dirname(file), name + ".js")) : require(name);
    };
    vm.runInThisContext("(function(require,module,exports){" + code + "\n})", { filename: file })(localRequire, module, module.exports);
    return module.exports;
  }
  f.format = load(path.join(root, "utils/treeListingFormat.js"));
  const Component = load(path.join(root, "screens/farmer/AddTreeListingScreen.js")).default;
  f.mount = async () => act(async () => { f.renderer = create(React.createElement(Component, {
    route: { params: listing ? { mode: "edit", listing } : {} },
    navigation: { navigate: (...args) => f.navigations.push(args) },
  })); });
  f.input = (label) => f.renderer.root.findAllByType("TextInput").find((node) => node.props.accessibilityLabel === label || node.props.placeholder === label);
  f.change = async (label, value) => act(async () => f.input(label).props.onChangeText(value));
  f.button = () => f.renderer.root.findAllByType("TouchableOpacity").at(-1);
  f.close = async () => act(async () => f.renderer.unmount());
  return f;
}

test("form uses side-by-side min/max fields, total amount, and keeps all other fields", async () => {
  const f = fixture(); await f.mount();
  try {
    const content = text(f.renderer.toJSON());
    for (const label of ["Min Diameter (Inch)", "Max Diameter (Inch)", "Expected Amount (Total Amount)",
      "Tree Type / Variety", "Number of Trees", "Tree Age (Years)", "Description", "Location", "Upload Photo or Video"]) assert.ok(content.includes(label), label);
    assert.doesNotMatch(content, /Height|Expected Rate/);
    const min = f.input("Min Diameter (Inch)"); const max = f.input("Max Diameter (Inch)");
    assert.equal(min.parent.parent, max.parent.parent);
    assert.equal(min.parent.parent.props.style.flexDirection, "row");
    assert.equal(min.props.keyboardType, "decimal-pad");
    for (const node of f.renderer.root.findAllByType("TextInput")) assert.equal(node.props.value, "");
  } finally { await f.close(); }
});

test("create submits only new keys, retains draft on failure, and navigates only after success", async () => {
  const f = fixture(); await f.mount();
  try {
    for (const [label, value] of [["Poplar 109/110", "Poplar 109"], ["150", "200"], ["5", "6"],
      ["Min Diameter (Inch)", "12"], ["Max Diameter (Inch)", "18"], ["Expected Amount (Total Amount)", "187500"],
      ["Write details...", "Actual description"], ["Village, district", "Actual village"]]) await f.change(label, value);
    let pending;
    await act(async () => { pending = f.button().props.onPress(); });
    assert.equal(f.button().props.disabled, true);
    assert.ok(f.renderer.root.findAllByType("ActivityIndicator").length);
    await act(async () => f.button().props.onPress());
    assert.equal(f.actions.length, 1);
    const values = f.actions[0].values;
    assert.equal(values.minDiameter, "12"); assert.equal(values.maxDiameter, "18"); assert.equal(values.expectedAmount, "187500");
    for (const key of ["height", "heightFeet", "rate", "expectedRate", "diameter", "diameterInches"]) assert.equal(Object.hasOwn(values, key), false);
    await act(async () => { f.reject(new Error("Network unavailable")); await pending; });
    assert.equal(f.alerts.at(-1)[0], "Could not save listing"); assert.equal(f.navigations.length, 0);
    assert.equal(f.input("Expected Amount (Total Amount)").props.value, "187500");
    assert.equal(f.input("Write details...").props.value, "Actual description");
    await act(async () => { pending = f.button().props.onPress(); });
    await act(async () => { f.resolve(); await pending; });
    const success = f.alerts.at(-1); assert.equal(success[0], "Success");
    success[2][0].onPress(); assert.deepEqual(f.navigations, [["MyListings"]]);
  } finally { await f.close(); }
});

test("legacy edit copies single diameter into both bounds but never uses a rate as total", async () => {
  const listing = { id: "original", ownerId: "farmer", diameterInches: 15, heightFeet: 40,
    expectedRate: 1250, imageUrl: "https://example.com/photo.jpg", description: "Keep me" };
  const f = fixture(listing); await f.mount();
  try {
    assert.equal(f.input("Min Diameter (Inch)").props.value, "15");
    assert.equal(f.input("Max Diameter (Inch)").props.value, "15");
    assert.equal(f.input("Expected Amount (Total Amount)").props.value, "");
    await f.change("Expected Amount (Total Amount)", "200000");
    let pending; await act(async () => { pending = f.button().props.onPress(); });
    assert.equal(f.actions[0].type, "update"); assert.equal(f.actions[0].record.id, "original");
    assert.equal(f.actions[0].values.mediaUri, listing.imageUrl);
    assert.equal(f.actions[0].values.description, "Keep me");
    await act(async () => { f.resolve(); await pending; });
  } finally { await f.close(); }
});

test("current schema prefill and display prefer explicit range/total over retained legacy data", async () => {
  const listing = { id: "current", minDiameter: 12, maxDiameter: 18, expectedAmount: 187500,
    diameterInches: 15, expectedRate: 1250 };
  const f = fixture(listing); await f.mount();
  try {
    assert.equal(f.input("Min Diameter (Inch)").props.value, "12");
    assert.equal(f.input("Max Diameter (Inch)").props.value, "18");
    assert.equal(f.input("Expected Amount (Total Amount)").props.value, "187500");
    assert.equal(f.format.formatTreePrice(listing), "Rs 1,87,500 total");
    assert.equal(f.format.formatTreeDiameter(listing), "12 - 18 Inch");
    assert.equal(f.format.formatTreePrice({ expectedRate: 1250 }), "Rs 1,250/Qtl");
    assert.equal(f.format.formatTreeDiameter({ diameterInches: 15 }), "15 Inch");
    assert.equal(f.format.formatTreePrice({}), "Not provided");
    assert.equal(f.format.formatTreeDiameter({}), "Not provided");
  } finally { await f.close(); }
});
