const crypto = require("node:crypto");
const { FieldPath, Timestamp } = require("firebase-admin/firestore");
const sha = (value) => crypto.createHash("sha256").update(value).digest("hex");
const failure = (status, message) => Object.assign(new Error(message), { status });

function validateIdentity(claims, now = Date.now()) {
  const age = Math.floor(now / 1000) - claims?.auth_time;
  const provider = claims?.firebase?.sign_in_provider;
  const verifiedPhoneProvider = provider === "phone" ||
    (provider === "custom" && claims?.phone_auth_provider === "msg91");
  if (!claims?.uid || claims.uid.startsWith("demo:") || claims.demo === true ||
    !verifiedPhoneProvider || !/^\+91[6-9]\d{9}$/.test(claims.phone_number || "") ||
    claims.phone_number === "+919999999999") throw failure(403, "A real, verified phone account is required.");
  if (!Number.isFinite(age) || age < -30 || age > 300) throw failure(401, "Verify your phone again before requesting deletion.");
  return claims.uid;
}

async function enqueueDeletion(db, claims, policy, now = Date.now()) {
  const uid = validateIdentity(claims, now);
  const requestId = sha(`poptree-deletion:${uid}`).slice(0, 32);
  const receipt = crypto.randomBytes(32).toString("base64url");
  const ref = db.collection("accountDeletionRequests").doc(uid);
  const profile = db.collection("users").doc(uid);
  let status = "queued";
  await db.runTransaction(async (tx) => {
    const [job, user] = await Promise.all([tx.get(ref), tx.get(profile)]);
    if (job.exists) {
      status = job.data().status;
      tx.update(ref, { receiptHash: sha(receipt) });
      return;
    }
    tx.create(ref, { uid, requestId, receiptHash: sha(receipt), status,
      policy, requestedAt: Timestamp.fromMillis(now), attempts: 0, leaseUntil: Timestamp.fromMillis(0) });
    if (user.exists) tx.update(profile, { status: "deletion_requested", updatedAt: Timestamp.fromMillis(now) });
  });
  return { requestId, receipt, status };
}

// Only fields owned by this participant are redacted. The other party's identity is preserved.
const RELATIONSHIPS = [
  ["bids", "contractorId", ["contractorName"], []],
  ["bids", "listingOwnerId", [], []],
  ["deals", "contractorId", ["contractorName"], []],
  ["deals", "farmerId", ["farmerName"], ["location"]],
  ["nurseryOrders", "buyerId", ["buyerName"], ["buyerPhone"]],
  ["nurseryOrders", "nurseryId", ["nurseryName"], ["nurseryPhone", "location", "description"]],
  ["aadtiBills", "aadtiId", ["aadtiName"], []],
  ["transporterTrips", "transporterId", ["transporterName"], ["vehicleNumber", "fromLocation", "destination"]],
];

function redactRecord(collection, data, uid, phone, tombstone) {
  const patch = {};
  for (const [name, field, names, personal] of RELATIONSHIPS) {
    if (name !== collection || data[field] !== uid) continue;
    patch[field] = tombstone;
    names.forEach((key) => { if (key in data) patch[key] = "Deleted account"; });
    personal.forEach((key) => { if (key in data) patch[key] = ""; });
  }
  // Bills store the farmer's verified phone rather than their UID.
  if (collection === "aadtiBills" && phone && data.farmerPhone === phone) {
    patch.farmerName = "Deleted account"; patch.farmerPhone = ""; patch.village = "";
  }
  if (!Object.keys(patch).length) return null;
  if (data.status === "pending" && ["bids", "nurseryOrders"].includes(collection)) patch.status = collection === "bids" ? "rejected" : "cancelled";
  if (collection === "transporterTrips" && data.status === "active") patch.status = "cancelled";
  patch.accountDeleted = true;
  return patch;
}

async function eachDocument(query, visit, orderField) {
  let cursor;
  for (;;) {
    let page = orderField ? query.orderBy(orderField).orderBy(FieldPath.documentId()).limit(100) : query.orderBy(FieldPath.documentId()).limit(100);
    if (cursor) page = page.startAfter(cursor);
    const snapshot = await page.get();
    if (snapshot.empty) return;
    for (const doc of snapshot.docs) await visit(doc);
    cursor = snapshot.docs[snapshot.docs.length - 1];
  }
}

async function processDeletion({ db, auth, uid, removeMedia, now = Date.now }) {
  const jobRef = db.collection("accountDeletionRequests").doc(uid);
  const acquired = await db.runTransaction(async (tx) => {
    const job = await tx.get(jobRef);
    if (!job.exists || job.data().status === "complete" || job.data().leaseUntil?.toMillis() > now()) return null;
    tx.update(jobRef, { status: "processing", attempts: (job.data().attempts || 0) + 1, leaseUntil: Timestamp.fromMillis(now() + 600000) });
    return job.data();
  });
  if (!acquired) return;
  try {
    let account;
    try { account = await auth.getUser(uid); } catch (err) { if (err.code !== "auth/user-not-found") throw err; }
    if (account) {
      await auth.updateUser(uid, { disabled: true });
      await auth.revokeRefreshTokens(uid);
    }
    const profileRef = db.collection("users").doc(uid);
    const user = await profileRef.get();
    const phone = account?.phoneNumber || user.data()?.phoneNumber;
    const tombstone = `deleted:${acquired.requestId}`;
    // Retained originals are admin-only and expire on the approved schedule.
    const archive = db.collection("accountDeletionArchives").doc(uid);
    await archive.set({ expiresAt: Timestamp.fromMillis(acquired.requestedAt.toMillis() + acquired.policy.businessRetentionDays * 86400000) }, { merge: true });
    const queries = RELATIONSHIPS.map(([collection, field]) => [collection, field, uid]);
    if (phone) queries.push(["aadtiBills", "farmerPhone", phone]);
    for (const [collection, field, value] of queries) {
      await eachDocument(db.collection(collection).where(field, "==", value), async (doc) => {
        await db.runTransaction(async (tx) => {
          const fresh = await tx.get(doc.ref);
          if (!fresh.exists) return;
          const patch = redactRecord(collection, fresh.data(), uid, phone, tombstone);
          if (!patch) return;
          const copy = archive.collection("records").doc(`${collection}_${doc.id}`);
          const existing = await tx.get(copy);
          if (!existing.exists) tx.create(copy, { source: doc.ref.path, data: fresh.data() });
          tx.update(doc.ref, { ...patch, updatedAt: Timestamp.fromMillis(now()) });
        });
      });
    }
    // The trusted WordPress endpoint also locks uploads from any still-valid old ID token.
    await removeMedia(uid);
    for (const name of ["treeListings", "nurseryListings"]) {
      await eachDocument(db.collection(name).where("ownerId", "==", uid), (doc) => db.recursiveDelete(doc.ref));
    }
    await db.recursiveDelete(profileRef);
    try { await auth.deleteUser(uid); } catch (err) { if (err.code !== "auth/user-not-found") throw err; }
    await jobRef.update({ status: "complete", completedAt: Timestamp.fromMillis(now()),
      leaseUntil: Timestamp.fromMillis(0), expiresAt: Timestamp.fromMillis(now() + acquired.policy.receiptRetentionDays * 86400000) });
  } catch (err) {
    await jobRef.update({ status: "retry", leaseUntil: Timestamp.fromMillis(0), lastAttemptAt: Timestamp.fromMillis(now()) });
    throw err;
  }
}

module.exports = { sha, validateIdentity, enqueueDeletion, redactRecord, processDeletion, eachDocument };
