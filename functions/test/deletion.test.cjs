const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Timestamp } = require("firebase-admin/firestore");
const { validateIdentity, enqueueDeletion, processDeletion, redactRecord } = require("../deletion-core.cjs");
const { loadPolicy } = require("../deletion-policy.cjs");
const { memoryFirestore } = require("./memory-firestore.cjs");
const now = Date.now();
const claims = { uid: "owner", phone_number: "+919000000001", auth_time: Math.floor(now / 1000), firebase: { sign_in_provider: "phone" } };
const policy = { version: "test-only", businessRetentionDays: 30, receiptRetentionDays: 7 };
test("policy fails closed until approved support and retention configuration exists", () => {
  assert.throws(() => loadPolicy({}));
  assert.throws(() => loadPolicy({ ACCOUNT_DELETION_ENABLED: "true" }));
});
test("rejects demo, anonymous, stale and future credentials; accepts a recent real phone identity", () => {
  assert.equal(validateIdentity(claims, now), "owner");
  for (const bad of [{ ...claims, uid: "demo:Farmer" }, { ...claims, phone_number: "+919999999999" },
    { ...claims, firebase: { sign_in_provider: "anonymous" } }, { ...claims, auth_time: 1 },
    { ...claims, auth_time: Math.floor(now / 1000) + 1000 }, { ...claims, auth_time: undefined }]) assert.throws(() => validateIdentity(bad, now));
});
test("request is keyed by authenticated UID, duplicate submission does not create another job", async () => {
  const db = memoryFirestore({ "users/owner": { status: "active", phoneNumber: claims.phone_number } });
  const one = await enqueueDeletion(db, claims, policy, now);
  const two = await enqueueDeletion(db, claims, policy, now);
  assert.equal(one.requestId, two.requestId); assert.notEqual(one.receipt, two.receipt);
  assert.equal([...db.records.keys()].filter((key) => key.startsWith("accountDeletionRequests/")).length, 1);
  assert.equal(db.records.get("users/owner").status, "deletion_requested");
  assert.equal(db.records.get("accountDeletionRequests/owner").receipt, undefined);
});
test("redaction keeps the unrelated buyer's data and amount; cancels a pending order", () => {
  const order = { nurseryId: "owner", nurseryName: "Private", nurseryPhone: claims.phone_number,
    buyerId: "other", buyerName: "Other Buyer", buyerPhone: "+919000000002", status: "pending", totalAmount: 1200 };
  const result = { ...order, ...redactRecord("nurseryOrders", order, "owner", claims.phone_number, "deleted:ref") };
  assert.equal(result.buyerName, "Other Buyer"); assert.equal(result.buyerId, "other");
  assert.equal(result.nurseryName, "Deleted account"); assert.equal(result.nurseryPhone, "");
  assert.equal(result.status, "cancelled"); assert.equal(result.totalAmount, 1200);
  assert.equal(redactRecord("nurseryOrders", order, "stranger", "", "deleted:x"), null);
});
test("verified-phone links in Aadti bills are scrubbed without deleting the bill", () => {
  const patch = redactRecord("aadtiBills", { aadtiId: "other", farmerPhone: claims.phone_number, farmerName: "Owner", village: "Private", netAmount: 5000 }, "owner", claims.phone_number, "deleted:ref");
  assert.equal(patch.farmerPhone, ""); assert.equal(patch.farmerName, "Deleted account");
  assert.equal(patch.aadtiId, undefined); assert.equal(patch.netAmount, undefined);
});
test("worker retries media failure, then deletes only owned personal data and Auth, retaining shared records", async () => {
  const db = memoryFirestore({
    "users/owner": { status: "active", phoneNumber: claims.phone_number },
    "users/owner/preferences/a": { private: true }, "users/other": { displayName: "Other" },
    "treeListings/one": { ownerId: "owner" }, "treeListings/two": { ownerId: "other" },
    "nurseryListings/one": { ownerId: "owner" },
    "deals/deal1": { farmerId: "owner", farmerName: "Owner", contractorId: "other", contractorName: "Buyer", amount: 5000 },
    "bids/bid1": { listingOwnerId: "owner", contractorId: "other", contractorName: "Buyer", status: "pending" },
  });
  await enqueueDeletion(db, claims, policy, now);
  const actions = [];
  const auth = { getUser: async () => ({ phoneNumber: claims.phone_number }), updateUser: async (...args) => actions.push(["disable", ...args]),
    revokeRefreshTokens: async (uid) => actions.push(["revoke", uid]), deleteUser: async (uid) => actions.push(["delete", uid]) };
  let failMedia = true;
  const removeMedia = async (uid) => { assert.equal(uid, "owner"); if (failMedia) throw new Error("media offline"); };
  await assert.rejects(processDeletion({ db, auth, uid: "owner", removeMedia, now: () => now }), /media offline/);
  assert.equal(db.records.get("accountDeletionRequests/owner").status, "retry");
  assert.ok(db.records.has("users/owner")); assert.ok(!actions.some(([action]) => action === "delete"));
  failMedia = false;
  await processDeletion({ db, auth, uid: "owner", removeMedia, now: () => now });
  assert.equal(db.records.get("accountDeletionRequests/owner").status, "complete");
  assert.ok(!db.records.has("users/owner")); assert.ok(!db.records.has("users/owner/preferences/a"));
  assert.ok(!db.records.has("treeListings/one")); assert.ok(db.records.has("treeListings/two"));
  assert.equal(db.records.get("users/other").displayName, "Other");
  assert.equal(db.records.get("deals/deal1").amount, 5000); assert.equal(db.records.get("deals/deal1").farmerName, "Deleted account");
  assert.equal(db.records.get("bids/bid1").status, "rejected");
  assert.ok(actions.some(([action]) => action === "delete"));
  const archiveCount = [...db.records.keys()].filter((key) => key.includes("/records/")).length;
  await processDeletion({ db, auth, uid: "owner", removeMedia, now: () => now });
  assert.equal([...db.records.keys()].filter((key) => key.includes("/records/")).length, archiveCount);
});
