const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");
const babel = require("@babel/core");
const { PNG } = require("pngjs");
const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

function load(file) {
  const filename = path.join(root, file);
  const module = { exports: {} };
  const code = babel.transformSync(read(file), { filename, configFile: false, babelrc: false,
    plugins: ["@babel/plugin-transform-modules-commonjs"] }).code;
  const requireMock = (name) => name === "expo/fetch" ? { fetch: () => {} }
    : name.startsWith(".") ? load(path.relative(root, path.resolve(path.dirname(filename), name + ".js"))) : require(name);
  vm.runInThisContext("(function(require,module,exports){" + code + "\n})")(requireMock, module, module.exports);
  return module.exports;
}

const { brandText } = load("utils/branding.js");
const { mergeDashboardData, POPWOOD_DASHBOARD_URL } = load("utils/popwoodApi.js");

test("display copy uses PopTree, preserving URLs, emails and technical identifiers", () => {
  assert.equal(brandText("Welcome to PopWood.ai. PopWood support, popwood users!"), "Welcome to PopTree. PopTree support, PopTree users!");
  const identifiers = "https://PopWood.ai/path support@PopWood.ai EXPO_PUBLIC_POPWOOD_API_BASE_URL /popwood/v1 popwood-api com.cws.popwoodai";
  assert.equal(brandText(identifiers), identifiers);
  assert.equal(brandText(null), null);
});

test("WordPress branding is normalized only for presentation without changing stored data", () => {
  const input = {
    primary_rate: { title: "PopWood rates", market: "PopWood Market", wood_type: "Poplar", price: 1420, rate_date: "2026-10-09", source: "carried_forward" },
    help_about: { intro: { title: "About PopWood.ai", body: "PopWood support: https://popwood.ai" }, cards: [{ id: "popwood-support", title: "PopWood help", body: "Contact support@popwood.ai" }] },
    announcements: [{ id: "popwood-welcome", title: "Welcome to PopWood.ai", body: "Open PopWood." }],
    support: { email: "support@popwood.ai" },
  };
  const before = JSON.stringify(input);
  const output = mergeDashboardData(input);
  assert.equal(output.primary_rate.title, "PopTree rates");
  assert.equal(output.primary_rate.market, input.primary_rate.market);
  assert.equal(output.primary_rate.price, 1420);
  assert.equal(output.primary_rate.rate_date, "2026-10-09");
  assert.equal(output.primary_rate.source, "carried_forward");
  assert.equal(output.help_about.intro.title, "About PopTree");
  assert.equal(output.help_about.intro.body, "PopTree support: https://popwood.ai");
  assert.equal(output.help_about.cards[0].id, "popwood-support");
  assert.equal(output.announcements[0].title, "Welcome to PopTree");
  assert.equal(output.support.email, input.support.email);
  assert.equal(JSON.stringify(input), before);
});

test("display name changes while production integration IDs remain intact", () => {
  const app = JSON.parse(read("app.json")).expo;
  const google = JSON.parse(read("google-services.json"));
  assert.equal(app.name, "PopTree");
  assert.equal(app.web.name, "PopTree");
  assert.equal(app.slug, "PopWoodApp");
  assert.equal(app.android.package, "com.cws.popwoodai");
  assert.equal(app.extra.eas.projectId, "b0dcf8ff-9cce-4b5a-84d7-760804758bfa");
  assert.equal(google.project_info.project_id, "popwood-cws");
  assert(google.client.some(client => client.client_info.android_client_info.package_name === app.android.package));
  assert.match(POPWOOD_DASHBOARD_URL, /\/wp-json\/popwood\/v1\/dashboard$/);
  assert.match(read("utils/userRoleSession.js"), /popwood:selectedRole/);
});

test("all role dashboards and login use the original high-resolution PopTree logo with contain sizing", () => {
  const files = ["farmer/FarmerHomeScreen", "contractor/ContractorHomeScreen", "aadti/AadtiHomeScreen", "nursery/NurseryHomeScreen", "transporter/TransporterHomeScreen", "auth/LoginScreen"];
  for (const file of files) {
    const source = read(`screens/${file}.js`);
    assert.match(source, /assets\/images\/PopTree_logo\.png/);
    assert.match(source, /resizeMode="contain"/);
    assert.doesNotMatch(source, /\bPopWood(?:\.ai)?\b/);
  }
});

test("launcher and splash assets are opaque square PNGs with nonblank original artwork", () => {
  for (const file of ["poptree-icon.png", "poptree-adaptive-icon.png", "poptree-splash.png", "poptree-favicon.png"]) {
    const png = PNG.sync.read(fs.readFileSync(path.join(root, "assets/images", file)));
    assert.equal(png.width, file.includes("favicon") ? 256 : 1024);
    assert.equal(png.width, png.height);
    let colored = 0;
    for (let i = 0; i < png.data.length; i += 4) {
      assert.equal(png.data[i + 3], 255);
      if (png.data[i + 1] - png.data[i] > 20) colored++;
    }
    assert(colored > png.width * png.height * 0.02, `${file} must contain green artwork`);
  }
  const master = PNG.sync.read(fs.readFileSync(path.join(root, "assets/images/PopTree_logo.png")));
  assert.equal(master.width, 1297);
  assert.equal(master.height, 1213);
});

test("adaptive artwork stays inside Android's central circular safe zone", () => {
  const png = PNG.sync.read(fs.readFileSync(path.join(root, "assets/images/poptree-adaptive-icon.png")));
  for (let y = 0; y < png.height; y++) for (let x = 0; x < png.width; x++) {
    const i = (y * png.width + x) * 4;
    if (Math.min(png.data[i], png.data[i + 1], png.data[i + 2]) < 180) {
      assert(Math.hypot(x - 512, y - 512) < 313, `Artwork outside safe zone at ${x},${y}`);
    }
  }
});
