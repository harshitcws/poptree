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
const flush = () => new Promise((resolve) => setImmediate(resolve));
const deferred = () => {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
};
const date = new Date();
const stamp = { toDate: () => date, toMillis: () => date.getTime() };
const roles = ["Farmer", "Contractor", "Nursery", "Aadti", "Transporter"];
function renderedText(node) {
  if (node === null || node === undefined) return "";
  if (typeof node !== "object") return String(node);
  return (Array.isArray(node) ? node : node.children || []).map(renderedText).join(" ");
}
const hostComponents = Object.fromEntries(["View", "Text", "ScrollView", "RefreshControl", "TouchableOpacity", "ActivityIndicator", "Image"].map((name) => [name, name]));

function fixture(role = "Farmer") {
  const f = { role, uid: "user-1", serverReads: [], apiReads: [], historyReads: [], listeners: [], authListeners: [], focus: [], alerts: [], fail: new Set(), waits: {}, apiPrice: "1480" };
  const profile = (uid, selectedRole = role) => ({ uid, phoneNumber: "+919876543210", displayName: "Real User", organizationName: "Real Business", selectedRole, status: "active", profileComplete: true });
  f.data = {
    users: { "user-1": profile("user-1"), "user-2": { ...profile("user-2"), displayName: "Second User", organizationName: "Second Business" } },
    treeListings: { tree: { ownerId: f.uid, status: "active", trees: 250, createdAt: stamp }, foreign: { ownerId: "other", status: "active", createdAt: stamp } },
    bids: { bid: { contractorId: role === "Contractor" ? f.uid : "buyer", listingOwnerId: role === "Farmer" ? f.uid : "farmer", status: "pending", createdAt: stamp } },
    deals: { deal: { contractorId: role === "Contractor" ? f.uid : "buyer", farmerId: role === "Farmer" ? f.uid : "farmer", treeType: "Poplar", amount: 5000, trees: 250, status: "won", createdAt: stamp } },
    nurseryListings: { plant: { ownerId: role === "Nursery" ? f.uid : "nursery", status: "active", nurseryName: "Real Nursery", plantType: "Poplar", variety: "109", price: 20, quantity: 200, createdAt: stamp }, inactive: { ownerId: "other", status: "inactive", price: 99 } },
    nurseryOrders: { order: { buyerId: ["Farmer", "Contractor"].includes(role) ? f.uid : "buyer", buyerRole: ["Farmer", "Contractor"].includes(role) ? role : "Farmer", nurseryId: role === "Nursery" ? f.uid : "nursery", nurseryName: "Real Nursery", plantType: "Poplar", variety: "109", quantity: 10, unitPrice: 20, totalAmount: 200, status: "pending", createdAt: stamp } },
    aadtiBills: { bill: { aadtiId: f.uid, farmerPhone: "+919999999999", totalAmount: 10000, netAmount: 9550, commission: 250, status: "paid", createdAt: stamp, updatedAt: stamp } },
    transporterTrips: { trip: { transporterId: f.uid, freightAmount: 2000, fuelCost: 500, status: "delivered", createdAt: stamp, updatedAt: stamp }, pending: { transporterId: f.uid, freightAmount: 4000, fuelCost: 1000, status: "active", createdAt: stamp } },
  };
  f.snapshot = (ref, metadata = {}) => {
    const records = f.data[ref.collection] || {};
    const docs = Object.entries(records).filter(([id, data]) => ref.id ? id === ref.id : data[ref.where.field] === ref.where.value)
      .map(([id, data]) => ({ id, data: () => ({ ...data }) }));
    return ref.id
      ? { id: ref.id, exists: () => docs.length > 0, data: () => docs[0]?.data(), metadata }
      : { docs, metadata };
  };
  const serverRead = async (ref) => {
    f.serverReads.push(ref);
    const snapshot = f.snapshot(ref);
    if (f.waits[ref.collection]) await f.waits[ref.collection].promise;
    if (f.fail.has(ref.collection)) throw Object.assign(new Error("Unavailable"), { code: f.failureCode || "firestore/unavailable" });
    return snapshot;
  };
  f.firebase = {
    auth: { currentUser: { uid: f.uid, phoneNumber: "+919876543210" } }, db: {},
    authModule: { onAuthStateChanged(auth, callback) {
      f.authListeners.push(callback); callback(auth.currentUser);
      return () => { f.authListeners = f.authListeners.filter((item) => item !== callback); };
    } },
    firestoreModule: {
      collection: (db, name) => ({ collection: name }),
      doc: (db, collection, id) => ({ collection, id }),
      where: (field, operator, value) => ({ field, operator, value }),
      query: (collection, where) => ({ ...collection, where }),
      getDocFromServer: serverRead,
      getDocsFromServer: serverRead,
      onSnapshot(ref, options, onData, onError) {
        const listener = { ref, onData, onError, active: true };
        f.listeners.push(listener);
        return () => { listener.active = false; };
      },
    },
  };
  f.emit = (collection, metadata = {}) => f.listeners.filter((item) => item.active && item.ref.collection === collection)
    .forEach((listener) => listener.onData(f.snapshot(listener.ref, metadata)));
  f.changeUser = (uid) => {
    f.firebase.auth.currentUser = uid ? { uid, phoneNumber: "+919876543210" } : null;
    f.authListeners.forEach((callback) => callback(f.firebase.auth.currentUser));
  };
  f.fetch = async (url, options) => {
    if (url.includes('/rates/history')) {
      f.historyReads.push({ url, options });
      const params = new URL(url).searchParams;
      const price = Number(f.apiPrice);
      if (f.waits.history) await f.waits.history.promise;
      if (f.fail.has('history')) throw new Error('History unavailable');
      return { ok: true, json: async () => ({ success: true, data: {
        period: params.get('period'), series: { market: params.get('market'), wood_type: params.get('wood_type'), currency: 'INR', unit: 'Qtl' },
        resolution: 'day', start_at: new Date(date.getTime() - 14 * 86400000).toISOString(), end_at: date.toISOString(),
        points: [{ id: 'publication', price, recorded_at: date.toISOString() }],
      } }) };
    }
    f.apiReads.push({ url, options });
    const price = f.apiPrice;
    if (f.waits.api) await f.waits.api.promise;
    if (f.fail.has("api")) throw new Error("Network unavailable");
    return { ok: true, json: async () => ({ success: true, data: {
      primary_rate: { price, market: "Poplar Market", wood_type: "Poplar", unit: "Qtl", currency: "INR", title: "Today's Rates", updated_label: "Updated by market" },
      weather: { temperature: f.temperature || "28 C", description: "Current published weather" },
    } }) };
  };
  const mocks = {
    "react-native-svg": { __esModule: true, default: "Svg", ...Object.fromEntries(["Svg", "G", "Path", "Circle", "Line", "Text", "Rect", "Defs", "LinearGradient", "Stop"].map((name) => [name, name])) },
    "react-native": { useWindowDimensions: () => ({ width: 390, height: 844 }), StatusBar: { currentHeight: 24 }, Platform: { OS: "android", select: (options) => options.android ?? options.default }, ...hostComponents, Alert: { alert: (...args) => f.alerts.push(args) }, StyleSheet: { create: (styles) => styles }, Dimensions: { get: () => ({ width: 390, height: 844 }) } },
    "@expo/vector-icons": { Ionicons: "Ionicons" },
    "react-native-safe-area-context": { useSafeAreaInsets: () => ({ top: 24, bottom: 24, left: 0, right: 0 }) },
    "react-native-chart-kit": { BarChart: "BarChart", LineChart: "LineChart" },
    "@react-navigation/native": { useFocusEffect: (callback) => React.useEffect(() => {
      f.focus.push(callback); callback();
      return () => { f.focus = f.focus.filter((item) => item !== callback); };
    }, [callback]) },
    "expo/fetch": { fetch: (...args) => f.fetch(...args) },
  };
  const files = {
    "firebaseConfig.js": { getFirebaseModules: () => f.firebase },
    "utils/wordpressMedia.js": {},
    "utils/firebaseAuth.js": { getFirebaseErrorMessage: (error) => error.message },
    "utils/userRoleSession.js": { logoutAndRedirectToRoleSelection: () => {} },
    "utils/nurseryPreferences.js": { getNurseryPreferences: async () => ({ notifications: true }) },
  };
  const cache = new Map();
  f.load = (relative) => {
    const filename = path.resolve(root, relative);
    const key = path.relative(root, filename).replaceAll("\\", "/");
    if (files[key]) return files[key];
    if (cache.has(filename)) return cache.get(filename).exports;
    if (/\.(png|jpg)$/.test(filename)) return filename;
    const module = { exports: {} };
    cache.set(filename, module);
    const { code } = babel.transformSync(fs.readFileSync(filename, "utf8"), {
      filename, babelrc: false, configFile: false,
      plugins: [["@babel/plugin-transform-react-jsx", { runtime: "automatic" }], "@babel/plugin-transform-modules-commonjs"],
    });
    const scopedRequire = (name) => mocks[name] || (name.startsWith(".")
      ? f.load(path.relative(root, path.resolve(path.dirname(filename), name + (path.extname(name) ? "" : ".js"))))
      : require(name));
    vm.runInThisContext(`(function(require, module, exports) { ${code}\n})`, { filename })(scopedRequire, module, module.exports);
    return module.exports;
  };
  f.controller = (timeoutMs) => {
    const api = f.load("utils/popwoodApi.js");
    return f.load("utils/dashboardRefresh.js").createDashboardRefresh({ role,
      getFirebase: () => f.firebase, fetchDashboard: api.fetchPopWoodDashboard, initialData: api.defaultDashboardData, timeoutMs });
  };
  return f;
}

const screenFiles = {
  Farmer: "screens/farmer/FarmerHomeScreen.js", Contractor: "screens/contractor/ContractorHomeScreen.js",
  Aadti: "screens/aadti/AadtiHomeScreen.js", Nursery: "screens/nursery/NurseryHomeScreen.js",
  Transporter: "screens/transporter/TransporterHomeScreen.js",
  Market: "screens/MarketScreen.js",
};

test("Farmer hides Messages and Overview, retains bottom Bids, and opens the Orders route", async () => {
  const f = fixture("Farmer");
  const Screen = f.load(screenFiles.Farmer).default;
  const navigations = [];
  let screen;
  await act(async () => {
    screen = create(React.createElement(Screen, { navigation: { navigate: (...args) => navigations.push(args) } }));
    await flush();
  });
  try {
    const text = renderedText(screen.toJSON());
    assert.doesNotMatch(text, /My Bids|My Orders/);
    const button = (label) => screen.root.findAllByType("TouchableOpacity").find((item) =>
      item.findAllByType("Text").some((node) => node.children.join("") === label));
    assert.ok(button("Add Tree Listing"));
    assert.ok(button("My Listings"));
    assert.equal(button("Messages"), undefined);
    await act(async () => button("My Booking").props.onPress());
    const BottomNavigation = f.load("components/RoleBottomNavigation.js").default;
    let footer;
    await act(async () => {
      footer = create(React.createElement(BottomNavigation, {
        roleHomeRoute: "FarmerHome", routeName: "FarmerHome",
        navigationRef: { current: { navigate: (...args) => navigations.push(args) } },
      }));
    });
    await act(async () => footer.root.findByProps({ accessibilityLabel: "Bids" }).props.onPress());
    await act(async () => footer.unmount());
    assert.deepEqual(navigations, [["Orders"], ["FarmerBids"]]);
  } finally { await act(async () => screen.unmount()); }
});

for (const role of ["Contractor", "Aadti", "Transporter"]) {
  test(`${role}: existing My Orders dashboard label is unchanged`, async () => {
    const f = fixture(role);
    const Screen = f.load(screenFiles[role]).default;
    let screen;
    await act(async () => { screen = create(React.createElement(Screen, { navigation: { navigate() {} } })); await flush(); });
    try {
      const text = renderedText(screen.toJSON());
      assert.match(text, /My Orders/);
      assert.doesNotMatch(text, /My Booking/);
      if (role === "Contractor") assert.match(text, /My Bids/);
    } finally { await act(async () => screen.unmount()); }
  });
}

for (const [role, screenFile] of Object.entries(screenFiles)) {
  test(`${role}: Home -> pull -> fresh server data -> spinner completes -> updated cards`, async (t) => {
    const f = fixture(role);
    const Screen = f.load(screenFile).default;
    let screen;
    t.after(async () => { if (screen) await act(async () => { screen.unmount(); }); });
    await act(async () => { screen = create(React.createElement(Screen, { navigation: { navigate() {} } })); await flush(); });
    const scroll = () => screen.root.findAllByType("ScrollView").find((item) => item.props.refreshControl);
    assert.ok(scroll(), "screen has a pull-to-refresh control");
    assert.equal(scroll().props.alwaysBounceVertical, true);
    const text = () => renderedText(screen.toJSON());
    if (["Farmer", "Contractor", "Market"].includes(role)) assert.match(text(), /Rs 1,480 \/ Qtl/);
    const oldApiCount = f.apiReads.length;
    f.serverReads.length = 0;
    f.apiPrice = "1730";
    f.temperature = "25 C";
    f.data.users["user-1"].displayName = "Updated User";
    f.data.users["user-1"].organizationName = "Updated Business";
    f.data.bids.second = { ...f.data.bids.bid, status: "pending" };
    f.data.nurseryOrders.order.status = "confirmed";
    f.data.nurseryListings.plant.nurseryName = "Updated Nursery";
    f.data.aadtiBills.bill.commission = 400;
    f.data.aadtiBills.bill.totalAmount = 12000;
    f.data.transporterTrips.pending.status = "delivered";
    f.waits.api = deferred();
    let refresh;
    await act(async () => { refresh = scroll().props.refreshControl.props.onRefresh(); await flush(); });
    assert.equal(scroll().props.refreshControl.props.refreshing, true, "spinner waits for API even when Firestore finishes");
    await act(async () => { f.waits.api.resolve(); await refresh; });
    assert.equal(scroll().props.refreshControl.props.refreshing, false);
    assert.equal(f.apiReads.length, oldApiCount + 1, "every gesture fetches the market API again");
    assert.equal(f.apiReads.at(-1).options.cache, "no-store");
    assert.notEqual(f.apiReads.at(-1).url, f.apiReads.at(-2).url);
    if (roles.includes(role)) {
      const sourceConfig = f.load("utils/dashboardData.js").getDashboardSources(role);
      assert.equal(f.serverReads.length, sourceConfig.length + 1, "profile and every dashboard source are read from server");
      assert.match(text(), role === "Farmer" ? /Updated User/ : /Updated Business/);
      for (const ref of f.serverReads.filter((item) => !item.id)) {
        assert.ok(ref.where.value === f.uid || (ref.collection === "nurseryListings" && ref.where.value === "active"));
      }
    } else assert.equal(f.serverReads.length, 0, "public screens never read private collections");
    if (["Farmer", "Contractor", "Market"].includes(role)) assert.match(text(), /Rs 1,730 \/ Qtl/);
    if (["Farmer", "Contractor", "Public"].includes(role)) assert.doesNotMatch(text(), /25 C/);
    if (["Farmer", "Contractor"].includes(role)) assert.match(text(), /Updated Nursery/);
    if (role === "Farmer") {
      assert.doesNotMatch(text(), /Bids Received|Active Listings|Overview|Messages/);
      assert.ok(f.alerts.some(([title]) => title === "New bid received"));
    }
    if (role === "Contractor") { assert.match(text(), /My Bids/); assert.match(text(), /My Orders/); }
    if (role === "Nursery") {
      assert.doesNotMatch(text(), /Loading|Pending Orders|Nursery Overview|Messages/);
      assert.match(text(), /Today's Plant Orders/);
      assert.ok(f.alerts.some(([title]) => title === "Booking updated"));
    }
    if (role === "Aadti") { assert.match(text(), /Rs 400/); assert.ok(screen.root.findByType("BarChart").props.data.datasets[0].data.includes(12000)); }
    if (role === "Transporter") { assert.match(text(), /Rs 4,500/); assert.match(text(), /0 Active Trips/); }
    await act(async () => { screen.unmount(); });
    assert.equal(f.listeners.filter((item) => item.active).length, 0, "listeners are cleaned up");
  });
}

test("Market refresh waits for history, preserves the selected period, and updates both rate sections", async (t) => {
  const f = fixture("Market");
  const Screen = f.load(screenFiles.Market).default;
  let screen;
  t.after(async () => { if (screen) await act(async () => screen.unmount()); });
  await act(async () => { screen = create(React.createElement(Screen)); await flush(); });
  assert.equal(f.historyReads.length, 1);
  assert.match(f.historyReads[0].url, /period=15d/);
  const section = () => screen.root.findByProps({ testID: "market-history-section" });
  const chartFrame = () => section().findAllByType("View").find((item) => item.props.onLayout);
  await act(async () => { chartFrame().props.onLayout({ nativeEvent: { layout: { width: 350 } } }); });
  await act(async () => { section().findByProps({ accessibilityLabel: "1 Year" }).props.onPress(); await flush(); });
  assert.match(f.historyReads.at(-1).url, /period=1y/);
  const previous = f.historyReads.length;
  const oldUrl = f.historyReads.at(-1).url;
  f.apiPrice = "1999";
  f.waits.history = deferred();
  const scroll = () => screen.root.findAllByType("ScrollView").find((item) => item.props.refreshControl);
  let refresh;
  await act(async () => { refresh = scroll().props.refreshControl.props.onRefresh(); await flush(); });
  assert.equal(scroll().props.refreshControl.props.refreshing, true);
  assert.equal(f.historyReads.length, previous + 1);
  assert.notEqual(f.historyReads.at(-1).url, oldUrl);
  assert.match(f.historyReads.at(-1).url, /period=1y/);
  await act(async () => { f.waits.history.resolve(); await refresh; });
  assert.equal(scroll().props.refreshControl.props.refreshing, false);
  assert.equal(section().findByProps({ accessibilityLabel: "1 Year" }).props.accessibilityState.checked, true);
  assert.ok(section().findAllByType("Path").some((node) => typeof node.props.d === "string"));
  assert.match(renderedText(screen.toJSON()), /Rs 1,999 \/ Qtl/);
  assert.equal(f.serverReads.length, 0);
});

test("refresh waits for all order reads and coalesces duplicate pulls", async () => {
  const f = fixture("Contractor"); const c = f.controller(); c.start(); await c.refresh({ refreshing: false });
  f.waits.nurseryOrders = deferred();
  const first = c.refresh(); const second = c.refresh();
  assert.equal(first, second); await flush(); assert.equal(c.getSnapshot().isRefreshing, true);
  f.waits.nurseryOrders.resolve(); await first;
  assert.equal(c.getSnapshot().isRefreshing, false); c.dispose();
});

test("partial failure preserves known data, refreshes successful sources, and retries", async () => {
  const f = fixture("Farmer"); const c = f.controller(); c.start(); await c.refresh({ refreshing: false });
  f.fail.add("api"); f.fail.add("bids"); f.data.nurseryListings.plant.price = 40;
  await c.refresh();
  assert.equal(c.getSnapshot().records.nurseries[0].price, 40);
  assert.equal(c.getSnapshot().records.bids.length, 1);
  assert.ok(c.getSnapshot().errors.api); assert.ok(c.getSnapshot().errors.bids);
  assert.equal(c.getSnapshot().isRefreshing, false);
  f.fail.clear(); f.apiPrice = "1850"; await c.refresh();
  assert.deepEqual(c.getSnapshot().errors, {}); assert.equal(c.getSnapshot().dashboardData.primary_rate.price, "1850"); c.dispose();
});

test("timeouts end the spinner and late API responses cannot replace newer data", async () => {
  const f = fixture("Farmer"); const c = f.controller(25); c.start(); await c.refresh({ refreshing: false });
  const old = deferred(); f.waits.api = old; f.apiPrice = "1500";
  await c.refresh(); assert.ok(c.getSnapshot().errors.api); assert.equal(c.getSnapshot().isRefreshing, false);
  delete f.waits.api; f.apiPrice = "1900"; await c.refresh();
  old.resolve(); await flush(); assert.equal(c.getSnapshot().dashboardData.primary_rate.price, "1900"); c.dispose();
});

test("logout cancels reads, clears private data, and rejects old callbacks", async () => {
  const f = fixture("Contractor"); const c = f.controller(); c.start(); await c.refresh({ refreshing: false });
  const oldListener = f.listeners.find((item) => item.ref.collection === "bids");
  const oldSnapshot = f.snapshot(oldListener.ref);
  f.waits.bids = deferred(); const oldRead = c.refresh(); await flush();
  f.changeUser(null); f.waits.bids.resolve(); await oldRead; await flush();
  oldListener.onData(oldSnapshot);
  assert.deepEqual(c.getSnapshot().records, {}); assert.equal(c.getSnapshot().profile, null);
  assert.equal(c.getSnapshot().profileStatus, "unauthenticated"); c.dispose();
});

test("account change during refresh never mixes user records or profile names", async () => {
  const f = fixture("Contractor"); const c = f.controller(); c.start(); await c.refresh({ refreshing: false });
  const pending = deferred(); f.waits.bids = pending; const oldRead = c.refresh(); await flush();
  delete f.waits.bids; f.changeUser("user-2"); await c.refresh({ refreshing: false });
  pending.resolve(); await oldRead;
  assert.equal(c.getSnapshot().profile.uid, "user-2"); assert.equal(c.getSnapshot().profile.organizationName, "Second Business");
  assert.deepEqual(c.getSnapshot().records.bids, []); assert.deepEqual(c.getSnapshot().records.treeBuyer, []); c.dispose();
});

test("role mismatch and invalid profiles clear private data", async () => {
  for (const change of [{ selectedRole: "Nursery" }, { status: "inactive" }, { uid: "other" }, { phoneNumber: "+918888888888" }, { profileComplete: false }]) {
    const f = fixture("Contractor"); const c = f.controller(); c.start(); await c.refresh({ refreshing: false });
    Object.assign(f.data.users[f.uid], change); f.emit("users"); await c.refresh();
    assert.equal(c.getSnapshot().profile, null); assert.deepEqual(c.getSnapshot().records, {});
    assert.ok(c.getSnapshot().errors.profile); c.dispose();
  }
});

test("confirmed bookings and profile edits arrive in real time; cached snapshots are ignored", async () => {
  const f = fixture("Nursery"); const c = f.controller(); c.start(); await c.refresh({ refreshing: false });
  f.data.nurseryOrders.order.status = "completed"; f.data.users[f.uid].organizationName = "New Name";
  f.emit("nurseryOrders", { fromCache: true });
  assert.equal(c.getSnapshot().records.nurserySeller[0].status, "pending");
  f.emit("nurseryOrders"); f.emit("users");
  const { dashboardOrders, dashboardStats } = f.load("utils/dashboardData.js");
  const orders = dashboardOrders(c.getSnapshot().records, f.uid);
  assert.equal(orders.length, 1); assert.equal(orders[0].status, "completed");
  assert.equal(dashboardStats(c.getSnapshot().records, orders, f.uid).nurseryEarnings, 200);
  assert.equal(c.getSnapshot().profile.organizationName, "New Name"); c.dispose();
});

test("older reads do not overwrite a newer real-time snapshot", async () => {
  const f = fixture("Contractor"); const c = f.controller(); c.start(); await c.refresh({ refreshing: false });
  f.waits.bids = deferred(); const pending = c.refresh(); await flush();
  f.data.bids.bid.status = "accepted"; f.emit("bids"); f.waits.bids.resolve(); await pending;
  assert.equal(c.getSnapshot().records.bids[0].status, "accepted"); c.dispose();
});

test("permission denial clears affected private records rather than retaining unauthorized data", async () => {
  const f = fixture("Contractor"); const c = f.controller(); c.start(); await c.refresh({ refreshing: false });
  f.fail.add("bids"); f.failureCode = "firestore/permission-denied"; await c.refresh();
  assert.deepEqual(c.getSnapshot().records.bids, []); assert.equal(c.getSnapshot().loaded.bids, false); c.dispose();
});

test("failed initial requests display unavailable data, never fabricated rates", async () => {
  const f = fixture("Farmer"); f.fail.add("api"); f.fail.add("users"); const c = f.controller();
  c.start(); await c.refresh({ refreshing: false });
  const { getDisplayPrice } = f.load("utils/popwoodApi.js");
  assert.equal(getDisplayPrice(c.getSnapshot().dashboardData.primary_rate), "Rate unavailable");
  assert.equal(c.getSnapshot().dashboardData.weather.temperature, "--");
  assert.deepEqual(c.getSnapshot().records, {}); assert.equal(c.getSnapshot().isLoading, false); c.dispose();
});

test("API fallback URLs keep fresh request headers and handle missing optional fields", async () => {
  const f = fixture(); const original = f.fetch; let first = true;
  f.fetch = async (...args) => { if (first) { first = false; f.apiReads.push({ url: args[0], options: args[1] }); return { ok: false, status: 404 }; } return original(...args); };
  const api = f.load("utils/popwoodApi.js"); const data = await api.fetchPopWoodDashboard();
  assert.equal(f.apiReads.length, 2); assert.match(f.apiReads[1].url, /rest_route=.*&_popwood_refresh=/);
  assert.equal(api.getDisplayPrice(data.primary_rate), "Rs 1,480 / Qtl");
  assert.equal(api.getDisplayPrice(api.mergeDashboardData({}).primary_rate), "Rate unavailable");
  assert.equal(api.getDisplayPrice({ price: 0, currency: "INR" }), "Rs 0 / Qtl");
});

test("returning to Home refreshes market prices and Firestore sources", async () => {
  const f = fixture("Contractor"); const Screen = f.load(screenFiles.Contractor).default; let screen;
  await act(async () => { screen = create(React.createElement(Screen, { navigation: { navigate() {} } })); await flush(); });
  const previous = f.apiReads.length; f.apiPrice = "2200";
  await act(async () => { f.focus.forEach((callback) => callback()); await flush(); });
  assert.equal(f.apiReads.length, previous + 1); assert.match(renderedText(screen.toJSON()), /Rs 2,200 \/ Qtl/);
  await act(async () => { screen.unmount(); });
});

test("deleted listings and empty orders replace previous records on refresh", async () => {
  const f = fixture("Farmer"); const c = f.controller(); c.start(); await c.refresh({ refreshing: false });
  f.data.treeListings = {}; f.data.nurseryOrders = {}; f.data.deals = {}; f.data.nurseryListings = {};
  await c.refresh(); const state = c.getSnapshot();
  assert.deepEqual(state.records.listings, []); assert.deepEqual(state.records.nurseries, []);
  assert.deepEqual(f.load("utils/dashboardData.js").dashboardOrders(state.records, f.uid), []);
  assert.equal(state.loaded.listings, true); c.dispose();
});

test("one confirmed nursery booking updates both buyer and seller without duplicates", async () => {
  const buyer = fixture("Farmer"); const seller = fixture("Nursery");
  seller.firebase.auth.currentUser.uid = "nursery";
  buyer.data.users.nursery = { ...seller.data.users["user-1"], uid: "nursery" };
  seller.data = buyer.data;
  const bc = buyer.controller(); const sc = seller.controller();
  bc.start(); sc.start(); await Promise.all([bc.refresh({ refreshing: false }), sc.refresh({ refreshing: false })]);
  buyer.data.nurseryOrders.order.status = "confirmed";
  buyer.emit("nurseryOrders"); seller.emit("nurseryOrders");
  const buyerOrders = buyer.load("utils/dashboardData.js").dashboardOrders(bc.getSnapshot().records, "user-1").filter((order) => order.orderType === "nursery_booking");
  const sellerOrders = seller.load("utils/dashboardData.js").dashboardOrders(sc.getSnapshot().records, "nursery");
  assert.equal(buyerOrders.length, 1); assert.equal(sellerOrders.length, 1);
  assert.equal(buyerOrders[0].recordKey, sellerOrders[0].recordKey);
  assert.equal(buyerOrders[0].status, "confirmed"); assert.equal(sellerOrders[0].status, "confirmed");
  bc.dispose(); sc.dispose();
});

test("disposing a dashboard prevents late responses from updating state", async () => {
  const f = fixture("Farmer"); const c = f.controller(); c.start(); await c.refresh({ refreshing: false });
  f.waits.api = deferred(); f.apiPrice = "9000"; const pending = c.refresh();
  c.dispose(); const finalState = c.getSnapshot(); f.waits.api.resolve(); await pending;
  assert.equal(c.getSnapshot(), finalState);
});
