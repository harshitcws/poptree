const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const babel = require("@babel/core");
const React = require("react");
const { act, create } = require("react-test-renderer");
global.IS_REACT_ACT_ENVIRONMENT = true;

function fixture(role = "Farmer") {
  const f = { role, navigations: [], alerts: [], bookings: [] };
  const nursery = { id: "test-nursery", nurseryName: "Test Nursery", variety: "109", quantity: 50, price: 20 };
  const native = Object.fromEntries(["View", "Text", "ScrollView", "TouchableOpacity", "ActivityIndicator", "TextInput", "Modal"].map((key) => [key, key]));
  native.Platform = { OS: "android", select: (options) => options.android ?? options.default };
  native.KeyboardAvoidingView = "KeyboardAvoidingView";
  native.StyleSheet = { create: (styles) => styles };
  native.Alert = { alert: (...args) => f.alerts.push(args) };
  const mocks = {
    "react-native": native,
    "@expo/vector-icons": { Ionicons: "Ionicons" },
    "react-native-safe-area-context": { useSafeAreaInsets: () => ({ bottom: 24 }) },
    useCurrentUserProfile: { __esModule: true, default: () => ({ status: "ready", profile: f.role ? { selectedRole: f.role } : null, user: { uid: "test-user" }, view: {} }) },
    useRoleProfileStats: { __esModule: true, default: () => ({ rows: [], isLoading: false }) },
    FirebaseProfileSections: { ProfileDataState: () => null, ProfileIdentityCard: () => null, ProfileOverviewRows: () => null },
    ListingMedia: { __esModule: true, default: () => null },
    LocationWithMap: { __esModule: true, default: () => null },
    HelpAboutCard: { __esModule: true, default: () => null },
    ProfileMenuItem: { __esModule: true, default: ({ label, onPress }) =>
      React.createElement("TouchableOpacity", { onPress }, React.createElement("Text", null, label)) },
    userRoleSession: { logoutAndRedirectToRoleSelection() {} },
    firebaseAuth: { getFirebaseErrorMessage: (error) => error.message },
    firestoreData: {
      subscribeToNurseryListings: (callback) => { callback([nursery]); return () => {}; },
      createNurseryOrder: async (...args) => { f.bookings.push(args); return "test-booking"; },
    },
  };
  f.load = (relative) => {
    const filename = path.resolve(__dirname, "..", relative);
    const compiled = babel.transformSync(fs.readFileSync(filename, "utf8"), { filename, configFile: false, babelrc: false,
      plugins: ["@babel/plugin-transform-modules-commonjs", ["@babel/plugin-transform-react-jsx", { runtime: "automatic" }]] }).code;
    const mod = { exports: {} };
    vm.runInThisContext(`(function(require,module,exports){${compiled}\n})`, { filename })((name) =>
      mocks[name] || mocks[name.split("/").at(-1)] || require(name), mod, mod.exports);
    return mod.exports.default;
  };
  f.navigation = { navigate: (...args) => f.navigations.push(args) };
  f.mount = async (file) => act(async () => { f.renderer = create(React.createElement(f.load(file), { navigation: f.navigation, route: { params: { nurseryId: "test-nursery" } } })); });
  f.button = (label) => f.renderer.root.findAllByType("TouchableOpacity").find((item) =>
    item.findAllByType("Text").some((node) => node.children.join("") === label));
  f.close = async () => act(async () => f.renderer.unmount());
  return f;
}

test("shared Orders header follows the current role and resets to its original title for other or missing profiles", async () => {
  const f = fixture();
  const Title = f.load("components/OrdersHeaderTitle.js");
  const render = () => React.createElement("Text", null, React.createElement(Title, { fallback: "Orders & Bookings" }));
  await act(async () => { f.renderer = create(render()); });
  try {
    for (const role of ["Farmer", "Contractor", "Aadti", "Nursery", "Transporter", null, "Farmer"]) {
      f.role = role;
      await act(async () => f.renderer.update(render()));
      assert.deepEqual(f.renderer.toJSON().children, [role === "Farmer" ? "My Booking" : "Orders & Bookings"]);
    }
  } finally { await f.close(); }
});

test("Farmer profile renames My Orders while keeping the existing Orders and My Bids routes", async () => {
  const f = fixture();
  await f.mount("screens/farmer/FarmerProfileScreen.js");
  try {
    assert.equal(f.button("My Orders"), undefined);
    await act(async () => f.button("My Booking").props.onPress());
    await act(async () => f.button("My Bids").props.onPress());
    assert.deepEqual(f.navigations, [["Orders"], ["FarmerBids"]]);
  } finally { await f.close(); }
});

for (const role of ["Farmer", "Contractor", "Aadti", "Nursery", "Transporter"]) {
  test(`${role}: nursery booking success uses the role-specific label but the same booking API and Orders route`, async () => {
    const f = fixture(role);
    await f.mount("screens/NurseryDirectoryScreen.js");
    try {
      await act(async () => f.button("Book Plants").props.onPress());
      await act(async () => f.renderer.root.findByType("TextInput").props.onChangeText("10"));
      await act(async () => f.button("Send Booking").props.onPress());
      assert.equal(f.bookings.length, 1);
      assert.equal(f.bookings[0][0].id, "test-nursery");
      assert.equal(f.bookings[0][1], "10");
      assert.equal(f.alerts[0][0], "Booking sent");
      const action = f.alerts[0][2][1];
      assert.equal(action.text, role === "Farmer" ? "View My Booking" : "View My Orders");
      action.onPress();
      assert.deepEqual(f.navigations, [["Orders"]]);
    } finally { await f.close(); }
  });
}
