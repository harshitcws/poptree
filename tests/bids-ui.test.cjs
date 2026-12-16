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
function fixture(screen) {
  const f = { listeners: [], alerts: [], actions: [], navigations: [] };
  const native = Object.fromEntries(["View", "Text", "ScrollView", "TouchableOpacity", "RefreshControl", "ActivityIndicator"].map((key) => [key, key]));
  native.StyleSheet = { create: (styles) => styles };
  native.Alert = { alert: (...args) => f.alerts.push(args) };
  const subscribe = (data, error) => {
    const listener = { data, error, active: true };
    f.listeners.push(listener);
    return () => { listener.active = false; };
  };
  const api = {
    subscribeToReceivedBids: subscribe, subscribeToMyBids: subscribe,
    subscribeToListingBids: (_id, data, error) => subscribe(data, error),
    subscribeToTreeListing: (_id, data) => { data(f.listing); return () => {}; },
    deleteTreeListing: async () => {},
    setBidStatus: (bid, status) => {
      f.actions.push({ bid, status });
      return new Promise((resolve, reject) => { f.resolve = resolve; f.reject = reject; });
    },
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
      if (name.endsWith("BotanicalSurface")) return { __esModule: true, default: ({ children }) => React.createElement("View", null, children) };
      if (name === "react-native") return native;
      if (name === "@expo/vector-icons") return { Ionicons: "Ionicons" };
      if (name === "@react-navigation/native") return { useFocusEffect: (callback) => React.useEffect(callback, [callback]) };
      if (name.endsWith("firestoreData")) return api;
      if (name.endsWith("firebaseAuth")) return { getFirebaseErrorMessage: (error) => error.message };
      if (name.endsWith("ListingMedia")) return () => null;
      return name.startsWith(".") ? load(path.resolve(path.dirname(file), name + ".js")) : require(name);
    };
    vm.runInThisContext("(function(require,module,exports){" + code + "\n})", { filename: file })(localRequire, module, module.exports);
    return module.exports;
  }
  f.listing = { id: "tree", ownerId: "farmer", treeType: "Actual Listing", trees: 145, status: "active", location: "Actual Location" };
  f.Component = load(path.join(root, "screens", screen + ".js")).default;
  f.mount = async () => {
    await act(async () => { f.renderer = create(React.createElement(f.Component, {
      navigation: { navigate: (...args) => f.navigations.push(args) }, route: { params: { listing: f.listing } },
    })); });
  };
  f.emit = async (rows) => act(async () => f.listeners.filter((item) => item.active).forEach((item) => item.data(rows)));
  f.fail = async () => act(async () => f.listeners.filter((item) => item.active).forEach((item) =>
    item.error({ code: "firestore/permission-denied", message: "Denied" })));
  f.button = (label) => f.renderer.root.findAllByType("TouchableOpacity").find((button) =>
    button.findAllByType("Text").some((node) => node.children.join("") === label));
  f.text = () => text(f.renderer.toJSON());
  f.close = async () => act(async () => f.renderer.unmount());
  return f;
}

for (const screen of ["farmer/FarmerBidsScreen", "farmer/ListingDetailsScreen", "contractor/ContractorBidsScreen"]) {
  test(screen + ": loading -> permission error, not fake empty -> Retry -> actual bid", async () => {
    const f = fixture(screen); await f.mount();
    try {
      assert.ok(f.renderer.root.findAllByType("ActivityIndicator").length);
      await f.fail();
      assert.match(f.text(), /could not be loaded/i);
      assert.doesNotMatch(f.text(), /No bids received|No bids submitted/);
      await act(async () => f.button("Retry").props.onPress());
      await f.emit([{ id: "actual", listingId: "tree", listingOwnerId: "farmer",
        listingTitle: "Actual Listing", contractorName: "Actual Buyer", amount: 2400, status: "pending" }]);
      assert.match(f.text(), /2,400/);
      assert.doesNotMatch(f.text(), /could not be loaded/i);
      await f.emit([]);
      assert.match(f.text(), /No bids/);
    } finally { await f.close(); }
  });
}

for (const screen of ["farmer/FarmerBidsScreen", "farmer/ListingDetailsScreen"]) {
  test(screen + ": Accept is guarded, shows saving, refreshes, and links to Orders", async () => {
    const f = fixture(screen); await f.mount();
    try {
      const bid = { id: "actual", listingId: "tree", listingOwnerId: "farmer",
        listingTitle: "Actual Listing", contractorName: "Actual Buyer", amount: 2400, status: "pending" };
      await f.emit([bid]);
      let action;
      await act(async () => { action = f.button("Accept").props.onPress(); f.button("Accept").props.onPress(); });
      assert.equal(f.actions.length, 1);
      assert.equal(f.button("Accept").props.disabled, true);
      assert.ok(f.renderer.root.findAllByType("ActivityIndicator").length);
      await act(async () => { f.resolve(); await action; });
      assert.equal(f.alerts[0][0], "Bid accepted");
      await f.emit([{ ...bid, status: "accepted" }]);
      assert.match(f.text(), /accepted/);
      assert.equal(f.button("Accept"), undefined);
      f.alerts[0][2].find((button) => button.text === "View My Booking").onPress();
      assert.equal(f.navigations[0][0], "Orders");
    } finally { await f.close(); }
  });
}

test("an acceptance failure is surfaced and offers a safe Retry without claiming success", async () => {
  const f = fixture("farmer/FarmerBidsScreen"); await f.mount();
  try {
    await f.emit([{ id: "actual", listingId: "tree", contractorName: "Buyer", amount: 1200, status: "pending" }]);
    let action;
    await act(async () => { action = f.button("Accept").props.onPress(); });
    await act(async () => { f.reject(new Error("Network unavailable")); await action; });
    assert.equal(f.alerts[0][0], "Could not update bid");
    assert.equal(f.alerts[0][1], "Network unavailable");
    assert.ok(f.alerts[0][2].some((button) => button.text === "Retry"));
  } finally { await f.close(); }
});
