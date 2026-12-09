const assert = require("node:assert/strict");
const { test, before, after, beforeEach } = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const babel = require("@babel/core");
const firestore = require("firebase/firestore");
const { initializeTestEnvironment, assertFails, assertSucceeds } = require("@firebase/rules-unit-testing");
const root = path.resolve(__dirname, "..");
let env;
const phone = "+919876543210";
const stamp = firestore.Timestamp.fromMillis(1700000000000);
const profiles = {
  farmer: { selectedRole: "Farmer", displayName: "Test Farmer", organizationName: "" },
  otherFarmer: { selectedRole: "Farmer", displayName: "Other Farmer", organizationName: "" },
  buyer: { selectedRole: "Contractor", displayName: "Test Buyer", organizationName: "Buyer Business" },
  rival: { selectedRole: "Contractor", displayName: "Second Buyer", organizationName: "Second Business" },
  nursery: { selectedRole: "Nursery", displayName: "Nursery User", organizationName: "Test Nursery" },
};
const tree = (ownerId = "farmer") => ({
  ownerId, ownerName: profiles[ownerId].displayName, treeType: "Poplar 10 variety Trees",
  trees: 145, ageYears: 5, diameterInches: 12, heightFeet: 30, expectedRate: 1550,
  description: "Test listing", imageUrl: "", imagePath: "", mediaUrl: "", mediaPath: "",
  mediaType: "image", mediaContentType: "", location: "Test location", latitude: null, longitude: null,
  status: "active", createdAt: stamp, updatedAt: stamp,
});

function client(uid) {
  const context = uid ? env.authenticatedContext(uid, { phone_number: phone, firebase: { sign_in_provider: "phone" } }) : env.unauthenticatedContext();
  const db = context.firestore();
  const auth = { currentUser: uid ? { uid, phoneNumber: phone } : null };
  const authCallbacks = new Set();
  const firebase = {
    db, auth, firestoreModule: firestore,
    authModule: { onAuthStateChanged(_auth, callback) {
      authCallbacks.add(callback); callback(auth.currentUser); return () => authCallbacks.delete(callback);
    } },
  };
  const cache = new Map();
  function load(file) {
    const absolute = path.resolve(file);
    if (cache.has(absolute)) return cache.get(absolute).exports;
    const module = { exports: {} };
    cache.set(absolute, module);
    const transformed = babel.transformSync(fs.readFileSync(absolute, "utf8"), {
      filename: absolute, configFile: false, babelrc: false, plugins: ["@babel/plugin-transform-modules-commonjs"],
    }).code;
    const customRequire = (name) => {
      if (name.endsWith("firebaseConfig")) return { getFirebaseModules: () => firebase };
      if (name.endsWith("wordpressMedia")) return {};
      if (name.startsWith(".")) return load(path.resolve(path.dirname(absolute), name + ".js"));
      return require(name);
    };
    vm.runInThisContext("(function(require,module,exports){" + transformed + "\n})", { filename: absolute })(customRequire, module, module.exports);
    return module.exports;
  }
  return {
    db, firebase, api: load(path.join(root, "utils/firestoreData.js")),
    changeUser(next) { auth.currentUser = next ? { uid: next, phoneNumber: phone } : null; authCallbacks.forEach((callback) => callback(auth.currentUser)); },
  };
}
const read = async (db, collection, id) => (await firestore.getDocFromServer(firestore.doc(db, collection, id))).data();
async function seed(records) {
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    const batch = firestore.writeBatch(db);
    for (const [key, value] of Object.entries(records)) batch.set(firestore.doc(db, key), value);
    await batch.commit();
  });
}
function observe(subscribe, predicate = () => true) {
  let stop = () => {};
  let timer;
  const promise = new Promise((resolve, reject) => {
    timer = setTimeout(() => { stop(); reject(new Error("Listener timed out")); }, 12000);
    stop = subscribe((rows, meta) => {
      if (meta?.loading || !predicate(rows)) return;
      clearTimeout(timer); resolve(rows);
    }, (error) => { clearTimeout(timer); reject(error); });
  });
  return { promise, stop: () => { clearTimeout(timer); stop(); } };
}
async function place(uid = "buyer", listingId = "tree", amount = 1200) {
  const bidder = client(uid);
  const id = await bidder.api.placeTreeBid({ id: listingId }, amount);
  return { ...await read(bidder.db, "bids", id), id };
}

before(async () => {
  if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8085") throw new Error("Tests require the isolated local emulator on port 8085.");
  env = await initializeTestEnvironment({ projectId: "demo-popwood-bids",
    firestore: { host: "127.0.0.1", port: 8085, rules: fs.readFileSync(path.join(root, "firestore.rules"), "utf8") } });
});
beforeEach(async () => {
  await env.clearFirestore();
  const records = { "treeListings/tree": tree(), "treeListings/foreign": tree("otherFarmer") };
  for (const [uid, profile] of Object.entries(profiles)) records["users/" + uid] = {
    ...profile, uid, phoneNumber: phone, phoneVerified: true, authProvider: "phone",
    profileComplete: true, status: "active", createdAt: stamp, updatedAt: stamp,
  };
  await seed(records);
});
after(async () => { await env?.cleanup(); });

const newTreeValues = (overrides = {}) => ({
  treeType: "Poplar 132/145", treeCount: "150", age: "5", minDiameter: "12",
  maxDiameter: "18", expectedAmount: "187500", description: "New range listing",
  location: "Test village", latitude: 30.7, longitude: 76.7, ...overrides,
});

test("new listing saves the exact numeric range/total schema and reaches both listing listeners", async () => {
  const farmer = client("farmer");
  const buyer = client("buyer");
  const mine = observe((data, error) => farmer.api.subscribeToMyTreeListings(data, error),
    (rows) => rows.some((row) => row.treeType === "Poplar 132/145"));
  const browse = observe((data, error) => buyer.api.subscribeToActiveTreeListings(data, error),
    (rows) => rows.some((row) => row.treeType === "Poplar 132/145"));
  try {
    const id = await farmer.api.createTreeListing(newTreeValues());
    const saved = await read(farmer.db, "treeListings", id);
    assert.equal(saved.ownerId, "farmer");
    assert.equal(saved.minDiameter, 12); assert.equal(saved.maxDiameter, 18);
    assert.equal(saved.expectedAmount, 187500); assert.equal(saved.trees, 150);
    assert.equal(saved.ageYears, 5); assert.equal(saved.description, "New range listing");
    for (const key of ["diameterInches", "heightFeet", "expectedRate", "rate", "height", "diameter"]) {
      assert.equal(Object.hasOwn(saved, key), false, key);
    }
    for (const rows of await Promise.all([mine.promise, browse.promise])) {
      assert.equal(rows.find((row) => row.id === id).expectedAmount, 187500);
    }
  } finally { mine.stop(); browse.stop(); }
});

test("new listing edit uses the same document and preserves media, owner, timestamps and bid revision", async () => {
  const farmer = client("farmer");
  const id = await farmer.api.createTreeListing(newTreeValues({ mediaUri: "https://example.com/tree.mp4", mediaType: "video", mediaContentType: "video/mp4" }));
  const bid = await place("buyer", id, 180000);
  const before = await read(farmer.db, "treeListings", id);
  const watcher = observe((data, error) => farmer.api.subscribeToTreeListing(id, data, error),
    (row) => row?.expectedAmount === 190000);
  try {
    await farmer.api.updateTreeListing({ ...before, id }, newTreeValues({ minDiameter: "13.5", maxDiameter: "19", expectedAmount: "190,000" }));
    const updated = await watcher.promise;
    assert.equal(updated.id, id); assert.equal(updated.minDiameter, 13.5);
    assert.equal(updated.maxDiameter, 19); assert.equal(updated.expectedAmount, 190000);
    assert.equal(updated.ownerId, before.ownerId); assert.equal(updated.ownerName, before.ownerName);
    assert.equal(updated.createdAt.toMillis(), before.createdAt.toMillis());
    assert.equal(updated.mediaUrl, before.mediaUrl); assert.equal(updated.mediaType, "video");
    assert.equal(updated.bidRevision, 1);
    await farmer.api.setBidStatus(bid, "accepted");
    assert.equal((await read(farmer.db, "treeListings", id)).status, "sold");
    const deal = await read(farmer.db, "deals", bid.id);
    assert.equal(deal.amount, 180000); assert.equal(deal.farmerId, "farmer");
    assert.equal(deal.contractorId, "buyer");
    await assert.rejects(farmer.api.updateTreeListing({ ...updated, id }, newTreeValues()));
  } finally { watcher.stop(); }
});

test("legacy edit adds explicit total without converting rate or discarding legacy fields", async () => {
  const farmer = client("farmer");
  const legacy = tree();
  delete legacy.mediaUrl; delete legacy.mediaPath; delete legacy.mediaType; delete legacy.mediaContentType;
  legacy.imageUrl = "https://example.com/legacy.jpg"; legacy.imagePath = "wp:123";
  await seed({ "treeListings/tree": legacy });
  await farmer.api.updateTreeListing({ ...legacy, id: "tree" }, newTreeValues());
  const saved = await read(farmer.db, "treeListings", "tree");
  assert.equal(saved.expectedAmount, 187500); assert.equal(saved.expectedRate, 1550);
  assert.equal(saved.heightFeet, 30); assert.equal(saved.diameterInches, 12);
  assert.equal(saved.mediaUrl, legacy.imageUrl); assert.equal(saved.imagePath, "wp:123");
  assert.equal(saved.createdAt.toMillis(), legacy.createdAt.toMillis());
});

test("invalid range/amount is rejected before upload or writes; equal diameters work", async () => {
  const farmer = client("farmer");
  const cases = [
    [{ minDiameter: "" }, /minimum diameter/i], [{ maxDiameter: "" }, /maximum diameter/i],
    [{ minDiameter: "-1" }, /minimum diameter/i], [{ maxDiameter: "0" }, /maximum diameter/i],
    [{ minDiameter: "19", maxDiameter: "18" }, /greater than or equal/i],
    [{ minDiameter: "12abc" }, /minimum diameter/i], [{ maxDiameter: "Infinity" }, /maximum diameter/i],
    [{ expectedAmount: "" }, /expected total amount/i], [{ expectedAmount: "0" }, /expected total amount/i],
    [{ expectedAmount: "NaN" }, /expected total amount/i], [{ expectedAmount: "-100" }, /expected total amount/i],
  ];
  for (const [values, message] of cases) {
    const input = newTreeValues({ ...values, mediaUri: "file:///must-not-upload.jpg" });
    await assert.rejects(farmer.api.createTreeListing(input), message);
    await assert.rejects(farmer.api.updateTreeListing({ ...tree(), id: "tree" }, input), message);
  }
  assert.equal((await read(farmer.db, "treeListings", "tree")).expectedAmount, undefined);
  assert.equal((await firestore.getDocsFromServer(firestore.query(
    firestore.collection(farmer.db, "treeListings"), firestore.where("ownerId", "==", "farmer")
  ))).size, 1);
  const id = await farmer.api.createTreeListing(newTreeValues({ minDiameter: "12.5", maxDiameter: "12.5" }));
  assert.equal((await read(farmer.db, "treeListings", id)).maxDiameter, 12.5);
});

test("rules reject invalid/partial range even on legacy documents and deny cross-owner/role edits", async () => {
  const farmer = client("farmer");
  const now = firestore.serverTimestamp();
  for (const patch of [
    { minDiameter: 12 }, { minDiameter: 12, maxDiameter: 18 },
    { minDiameter: 19, maxDiameter: 18, expectedAmount: 100 },
    { minDiameter: 0, maxDiameter: 18, expectedAmount: 100 },
    { minDiameter: 12, maxDiameter: 18, expectedAmount: -1 },
    { minDiameter: "12", maxDiameter: 18, expectedAmount: 100 },
  ]) await assertFails(firestore.updateDoc(firestore.doc(farmer.db, "treeListings", "tree"), { ...patch, updatedAt: now }));
  const id = await farmer.api.createTreeListing(newTreeValues());
  const listing = { ...await read(farmer.db, "treeListings", id), id };
  for (const uid of ["otherFarmer", "buyer", "nursery", null]) {
    const user = client(uid);
    await assert.rejects(user.api.updateTreeListing(listing, newTreeValues()));
    await assertFails(firestore.updateDoc(firestore.doc(user.db, "treeListings", id), { expectedAmount: 1, updatedAt: now }));
  }
  const noRange = { ...listing, minDiameter: firestore.deleteField(), maxDiameter: firestore.deleteField(), expectedAmount: firestore.deleteField(), updatedAt: now };
  delete noRange.id;
  await assertFails(firestore.updateDoc(firestore.doc(farmer.db, "treeListings", id), noRange));
});

test("the old listingId-only query is denied; the UID-scoped received-bids query works", async () => {
  const bid = await place();
  const farmer = client("farmer");
  await assertFails(firestore.getDocsFromServer(firestore.query(firestore.collection(farmer.db, "bids"), firestore.where("listingId", "==", "tree"))));
  const watcher = observe((data, error) => farmer.api.subscribeToListingBids("tree", data, error), (rows) => rows.length === 1);
  try { assert.equal((await watcher.promise)[0].id, bid.id); } finally { watcher.stop(); }
});

test("real bid -> farmer accepts -> one confirmed order reaches both live order listeners", async () => {
  const bid = await place();
  const losingBid = await place("rival", "tree", 1100);
  const farmer = client("farmer");
  const buyer = client("buyer");
  const sellerOrders = observe((data, error) => farmer.api.subscribeToMyOrders(data, error), (rows) => rows.length === 1);
  const buyerOrders = observe((data, error) => buyer.api.subscribeToMyOrders(data, error), (rows) => rows.length === 1);
  const bidderStatus = observe((data, error) => buyer.api.subscribeToMyBids(data, error), (rows) => rows[0]?.status === "accepted");
  try {
    // Stale or tampered route data must never determine the buyer or price.
    await farmer.api.setBidStatus({ ...bid, amount: 1, contractorId: "rival", contractorName: "Wrong" }, "accepted");
    const [sold, accepted, rejected, deal] = await Promise.all([
      read(farmer.db, "treeListings", "tree"), read(farmer.db, "bids", bid.id),
      read(farmer.db, "bids", losingBid.id), read(farmer.db, "deals", bid.id),
    ]);
    assert.equal(sold.status, "sold"); assert.equal(sold.acceptedBidId, bid.id);
    assert.equal(accepted.status, "accepted"); assert.equal(rejected.status, "rejected");
    assert.equal(deal.contractorId, "buyer"); assert.equal(deal.amount, 1200);
    assert.equal(deal.farmerId, "farmer"); assert.equal(deal.unitPrice, 1200 / 145);
    for (const orders of await Promise.all([sellerOrders.promise, buyerOrders.promise])) {
      assert.equal(orders[0].id, bid.id); assert.equal(orders[0].status, "confirmed");
      assert.equal(orders[0].buyerId, "buyer"); assert.equal(orders[0].sellerId, "farmer");
    }
    await bidderStatus.promise;
    await farmer.api.setBidStatus(bid, "accepted");
    assert.equal((await firestore.getDocsFromServer(firestore.query(firestore.collection(farmer.db, "deals"), firestore.where("farmerId", "==", "farmer")))).size, 1);
  } finally { sellerOrders.stop(); buyerOrders.stop(); bidderStatus.stop(); }
});

test("other farmers, unrelated bidders, roles, and signed-out users cannot read or modify bids", async () => {
  const bid = await place();
  for (const uid of ["otherFarmer", "rival", "nursery", null]) {
    const user = client(uid);
    await assertFails(firestore.getDocFromServer(firestore.doc(user.db, "bids", bid.id)));
    await assertFails(firestore.updateDoc(firestore.doc(user.db, "bids", bid.id), { status: "accepted", updatedAt: firestore.serverTimestamp() }));
  }
  const other = client("otherFarmer");
  await assert.rejects(other.api.setBidStatus(bid, "accepted"));
  const rows = await firestore.getDocsFromServer(firestore.query(firestore.collection(other.db, "bids"),
    firestore.where("listingOwnerId", "==", "otherFarmer"), firestore.where("listingId", "==", "tree")));
  assert.equal(rows.size, 0);
});

test("rejection updates the real bid, keeps the listing active, and creates no deal", async () => {
  const bid = await place();
  const farmer = client("farmer");
  await farmer.api.setBidStatus(bid, "rejected");
  await farmer.api.setBidStatus(bid, "rejected");
  assert.equal((await read(farmer.db, "bids", bid.id)).status, "rejected");
  assert.equal((await read(farmer.db, "treeListings", "tree")).status, "active");
  const deals = await firestore.getDocsFromServer(firestore.query(firestore.collection(farmer.db, "deals"), firestore.where("farmerId", "==", "farmer")));
  assert.equal(deals.size, 0);
  await assert.rejects(farmer.api.setBidStatus(bid, "accepted"));
});

test("duplicate submissions reuse one UID-linked bid; existing amounts update before acceptance", async () => {
  const buyer = client("buyer");
  const ids = await Promise.all([buyer.api.placeTreeBid({ id: "tree" }, 1200), buyer.api.placeTreeBid({ id: "tree" }, 1500)]);
  assert.equal(ids[0], ids[1]);
  const bids = await firestore.getDocsFromServer(firestore.query(firestore.collection(buyer.db, "bids"), firestore.where("contractorId", "==", "buyer")));
  assert.equal(bids.size, 1);
  await buyer.api.placeTreeBid({ id: "tree" }, 1700);
  const bid = { id: ids[0], listingId: "tree" };
  const farmer = client("farmer");
  await farmer.api.setBidStatus(bid, "accepted");
  assert.equal((await read(farmer.db, "deals", ids[0])).amount, 1700);
  await assert.rejects(buyer.api.placeTreeBid({ id: "tree" }, 1800));
});

test("concurrent accepts produce exactly one winner, one deal, and a rejected loser", async () => {
  const [a, b] = [await place(), await place("rival")];
  const farmer = client("farmer");
  const results = await Promise.allSettled([farmer.api.setBidStatus(a, "accepted"), client("farmer").api.setBidStatus(b, "accepted")]);
  assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
  const statuses = [(await read(farmer.db, "bids", a.id)).status, (await read(farmer.db, "bids", b.id)).status].sort();
  assert.deepEqual(statuses, ["accepted", "rejected"]);
  const orders = await firestore.getDocsFromServer(firestore.query(firestore.collection(farmer.db, "deals"), firestore.where("farmerId", "==", "farmer")));
  assert.equal(orders.size, 1);
});

test("a bid arriving between the listing read and bids query forces a safe retry", async () => {
  const bid = await place();
  const farmer = client("farmer");
  let inserted = false;
  farmer.firebase.firestoreModule = { ...firestore, getDocsFromServer: async (query) => {
    if (!inserted) { inserted = true; await place("rival"); }
    return firestore.getDocsFromServer(query);
  } };
  await farmer.api.setBidStatus(bid, "accepted");
  assert.equal((await read(farmer.db, "bids", "tree_rival")).status, "rejected");
});

test("rules reject a standalone acceptance, standalone sale, and forged deal", async () => {
  const bid = await place();
  const farmer = client("farmer");
  const now = firestore.serverTimestamp();
  await assertFails(firestore.updateDoc(firestore.doc(farmer.db, "bids", bid.id), { status: "accepted", updatedAt: now }));
  await assertFails(firestore.updateDoc(firestore.doc(farmer.db, "treeListings", "tree"), { status: "sold", acceptedBidId: bid.id, updatedAt: now }));
  const batch = firestore.writeBatch(farmer.db);
  batch.update(firestore.doc(farmer.db, "bids", bid.id), { status: "accepted", updatedAt: now });
  batch.update(firestore.doc(farmer.db, "treeListings", "tree"), { status: "sold", acceptedBidId: bid.id, updatedAt: now });
  batch.set(firestore.doc(farmer.db, "deals", bid.id), {
    bidId: bid.id, listingId: "tree", farmerId: "farmer", farmerName: "Test Farmer",
    contractorId: "buyer", contractorName: "Buyer Business", treeType: tree().treeType, trees: 145,
    unitPrice: 1, amount: 1, description: tree().description, location: tree().location,
    status: "won", createdAt: now, updatedAt: now,
  });
  await assertFails(batch.commit());
  assert.equal((await read(farmer.db, "bids", bid.id)).status, "pending");
  assert.equal((await read(farmer.db, "treeListings", "tree")).status, "active");
});

test("forged ownership, random duplicate IDs, and revision-only writes are denied", async () => {
  const bid = await place();
  const buyer = client("buyer");
  const now = firestore.serverTimestamp();
  const { id, ...data } = bid;
  await assertFails(firestore.setDoc(firestore.doc(buyer.db, "bids", "duplicate"), { ...data, createdAt: now, updatedAt: now }));
  await assertFails(firestore.updateDoc(firestore.doc(buyer.db, "bids", id), { listingOwnerId: "otherFarmer", updatedAt: now }));
  await assertFails(firestore.updateDoc(firestore.doc(buyer.db, "treeListings", "tree"), { bidRevision: 2, updatedAt: now }));
  await assertFails(firestore.updateDoc(firestore.doc(buyer.db, "treeListings", "tree"), { expectedRate: 1, updatedAt: now }));
});

test("pre-existing pending bids without revision metadata still work", async () => {
  await seed({ "bids/legacy": { listingId: "tree", listingOwnerId: "farmer", contractorId: "buyer",
    contractorName: "Buyer Business", listingTitle: tree().treeType, amount: 1200, status: "pending", createdAt: stamp, updatedAt: stamp } });
  const buyer = client("buyer");
  assert.equal(await buyer.api.placeTreeBid({ id: "tree" }, 1300), "legacy");
  await client("farmer").api.setBidStatus({ id: "legacy", listingId: "tree" }, "accepted");
  assert.equal((await read(buyer.db, "deals", "legacy")).amount, 1300);
});

test("legacy photo-only listings can receive and accept bids without overwriting their media", async () => {
  const legacy = tree();
  for (const key of ["mediaUrl", "mediaPath", "mediaType", "mediaContentType"]) delete legacy[key];
  legacy.imageUrl = "https://example.invalid/old-photo.jpg";
  legacy.imagePath = "legacy-photo";
  await seed({ "treeListings/tree": legacy });
  const bid = await place();
  const farmer = client("farmer");
  await farmer.api.setBidStatus(bid, "accepted");
  const saved = await read(farmer.db, "treeListings", "tree");
  assert.equal(saved.imageUrl, legacy.imageUrl);
  assert.equal(saved.imagePath, legacy.imagePath);
  assert.equal(saved.mediaUrl, undefined);
  assert.equal(saved.status, "sold");
});

test("rejected, inactive, wrong-role profiles and invalid amounts cannot place bids", async () => {
  for (const amount of [0, -1, "abc", Infinity]) await assert.rejects(client("buyer").api.placeTreeBid({ id: "tree" }, amount));
  await assert.rejects(client("farmer").api.placeTreeBid({ id: "tree" }, 1200));
  await seed({ "users/buyer": { ...profiles.buyer, uid: "buyer", phoneNumber: phone, status: "inactive", profileComplete: true } });
  await assert.rejects(client("buyer").api.placeTreeBid({ id: "tree" }, 1200));
});

test("logout clears received bids and late callbacks cannot repopulate them", async () => {
  await place();
  const farmer = client("farmer");
  let latest = [];
  const seen = observe((data, error) => farmer.api.subscribeToReceivedBids((rows, meta) => { latest = rows; data(rows, meta); }, error), (rows) => rows.length === 1);
  await seen.promise;
  farmer.changeUser(null);
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.equal(latest.length, 0);
  seen.stop();
});

test("more than one transaction of conflicting bids is closed without duplicate deals", async () => {
  const winner = await place();
  const records = {};
  for (let i = 0; i < 205; i += 1) records["bids/extra-" + i] = {
    listingId: "tree", listingOwnerId: "farmer", contractorId: "extra-" + i, contractorName: "Other buyer",
    listingTitle: tree().treeType, amount: 1100, status: "pending", createdAt: stamp, updatedAt: stamp,
  };
  await seed(records);
  const farmer = client("farmer");
  await farmer.api.setBidStatus(winner, "accepted");
  const bids = await firestore.getDocsFromServer(firestore.query(firestore.collection(farmer.db, "bids"), firestore.where("listingOwnerId", "==", "farmer")));
  assert.equal(bids.docs.filter((doc) => doc.data().status === "accepted").length, 1);
  assert.equal(bids.docs.filter((doc) => doc.data().status === "rejected").length, 205);
});

test("a cleanup interruption reports a confirmed order and retry never duplicates or overwrites it", async () => {
  const bid = await place();
  const farmer = client("farmer");
  let queries = 0;
  farmer.firebase.firestoreModule = { ...firestore, getDocsFromServer: (query) => {
    if (++queries === 2) return Promise.reject(Object.assign(new Error("Offline"), { code: "unavailable" }));
    return firestore.getDocsFromServer(query);
  } };
  await assert.rejects(farmer.api.setBidStatus(bid, "accepted"), { code: "bid/accepted-cleanup-pending" });
  const first = await read(farmer.db, "deals", bid.id);
  farmer.firebase.firestoreModule = firestore;
  await farmer.api.setBidStatus(bid, "accepted");
  const second = await read(farmer.db, "deals", bid.id);
  assert.equal(first.createdAt.toMillis(), second.createdAt.toMillis());
  const stranger = client("otherFarmer");
  await assertFails(firestore.getDocFromServer(firestore.doc(stranger.db, "deals", bid.id)));
  await assertFails(firestore.updateDoc(firestore.doc(farmer.db, "deals", bid.id), { amount: 1 }));
  await assertFails(firestore.deleteDoc(firestore.doc(farmer.db, "treeListings", "tree")));
});
