const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore, Timestamp } = require("firebase-admin/firestore");
const { onRequest } = require("firebase-functions/v2/https");
const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { defineSecret } = require("firebase-functions/params");
const crypto = require("node:crypto");
const { loadPolicy } = require("./deletion-policy.cjs");
const { sha, validateIdentity, enqueueDeletion, processDeletion, eachDocument } = require("./deletion-core.cjs");
initializeApp();
const db = getFirestore();
const auth = getAuth();
const mediaSecret = defineSecret("POPTREE_DELETION_MEDIA_SECRET");
const region = "asia-south1";

exports.accountApi = onRequest({ region, timeoutSeconds: 60, maxInstances: 3 }, async (req, res) => {
  res.set("Cache-Control", "no-store");
  const origins = (process.env.ACCOUNT_WEB_ORIGINS || "").split(",").map((item) => item.trim()).filter(Boolean);
  const origin = req.get("Origin");
  if (origin && !origins.includes(origin)) return res.status(403).json({ error: "This website is not authorized." });
  if (origin) { res.set("Access-Control-Allow-Origin", origin); res.set("Vary", "Origin"); }
  res.set("Access-Control-Allow-Headers", "Authorization, Content-Type, X-Deletion-Receipt");
  res.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  if (req.method === "OPTIONS") return res.status(204).send("");
  let policy;
  try { policy = loadPolicy(); } catch { return res.status(503).json({ error: "The account-deletion service is awaiting configuration. No request has been submitted." }); }
  try {
    if (req.method === "GET" && req.path === "/policy") return res.json(policy);
    if (req.method === "POST" && req.path === "/requests") {
      if (!req.is("application/json") || req.body?.confirmation !== "DELETE" || req.body?.policyVersion !== policy.version) {
        return res.status(400).json({ error: "Review the current deletion policy and confirm your request." });
      }
      const bearer = req.get("Authorization") || "";
      if (!bearer.startsWith("Bearer ") || bearer.length > 12000) return res.status(401).json({ error: "Phone verification is required." });
      const claims = await auth.verifyIdToken(bearer.slice(7), true);
      validateIdentity(claims);
      const result = await enqueueDeletion(db, claims, policy);
      return res.status(202).json(result);
    }
    const match = req.path.match(/^\/status\/([a-f0-9]{32})$/);
    if (req.method === "GET" && match) {
      const receipt = req.get("X-Deletion-Receipt") || "";
      if (!/^[A-Za-z0-9_-]{43}$/.test(receipt)) return res.status(404).json({ error: "Request receipt not found." });
      const found = await db.collection("accountDeletionRequests").where("requestId", "==", match[1]).limit(1).get();
      const job = found.docs[0]?.data();
      if (!job || job.expiresAt?.toMillis() < Date.now() || !crypto.timingSafeEqual(Buffer.from(job.receiptHash, "hex"), Buffer.from(sha(receipt), "hex"))) {
        return res.status(404).json({ error: "Request receipt not found." });
      }
      return res.json({ requestId: job.requestId, status: job.status === "retry" ? "processing" : job.status });
    }
    return res.status(404).json({ error: "Not found." });
  } catch (err) {
    const status = err.status || (String(err.code || "").startsWith("auth/") ? 401 : 500);
    return res.status(status).json({ error: status === 500 ? "The request could not be processed. Please retry or contact support." : status === 401 ? "Verify your phone again before continuing." : err.message });
  }
});

async function removeMedia(uid) {
  const base = new URL(process.env.WORDPRESS_API_ORIGIN || "");
  if (base.protocol !== "https:" || base.username || base.password) throw new Error("Configure the HTTPS WordPress origin.");
  const endpoint = new URL("/wp-json/popwood/v1/account-media-delete", base.origin);
  const secret = mediaSecret.value();
  if (secret.length < 32) throw new Error("Configure the WordPress deletion secret.");
  for (let page = 0; page < 500; page++) {
    const timestamp = String(Math.floor(Date.now() / 1000));
    const body = JSON.stringify({ uid });
    const signature = crypto.createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
    const response = await fetch(endpoint, { method: "POST", redirect: "error", signal: AbortSignal.timeout(30000),
      headers: { "Content-Type": "application/json", "X-PopTree-Time": timestamp, "X-PopTree-Signature": signature }, body });
    if (!response.ok) throw new Error("WordPress media deletion failed.");
    const result = await response.json();
    if (result?.success !== true || typeof result.remaining !== "number") throw new Error("Invalid media deletion response.");
    if (result.remaining === 0) return;
  }
  throw new Error("Media cleanup will continue on retry.");
}
async function processJob(uid) {
  await processDeletion({ db, auth, uid, removeMedia });
}
const workerOptions = { region, timeoutSeconds: 540, memory: "512MiB", secrets: [mediaSecret], maxInstances: 2 };

exports.deleteAccountWorker = onDocumentCreated({ ...workerOptions, document: "accountDeletionRequests/{uid}", retry: true }, async (event) => {
  await processJob(event.params.uid);
});
exports.retryAccountDeletions = onSchedule({ ...workerOptions, schedule: "every 15 minutes", timeZone: "Asia/Kolkata" }, async () => {
  const jobs = await db.collection("accountDeletionRequests").where("status", "in", ["queued", "retry", "processing"]).limit(25).get();
  for (const job of jobs.docs) {
    try { await processJob(job.id); } catch { console.error("Account deletion needs retry; inspect restricted job queue."); }
  }
});
exports.expireDeletionRecords = onSchedule({ region, schedule: "every 24 hours", timeZone: "Asia/Kolkata", timeoutSeconds: 540 }, async () => {
  const now = Timestamp.now();
  for (const name of ["accountDeletionArchives", "accountDeletionRequests"]) {
    await eachDocument(db.collection(name).where("expiresAt", "<=", now), async (doc) => {
      // Holds must be placed by an authorized operator, never by the mobile client.
      if (doc.data().legalHold === true) return;
      if (name === "accountDeletionRequests" && doc.data().status !== "complete") return;
      await db.recursiveDelete(doc.ref);
    }, "expiresAt");
  }
});
