// A listing revision fences the bid query against bids arriving during acceptance.
const CHUNK_SIZE = 200;
const record = (snapshot) => snapshot.exists() ? { ...snapshot.data(), id: snapshot.id } : null;
function assertOwner(listing, uid) {
  if (!listing || listing.ownerId !== uid) throw new Error("Only the listing owner can update received bids.");
}

export async function saveTreeBid(session, listingId, amount) {
  const { db, user, profile, firestoreModule: fs } = session;
  const listingRef = fs.doc(db, "treeListings", listingId);
  const existing = await fs.getDocsFromServer(fs.query(fs.collection(db, "bids"),
    fs.where("contractorId", "==", user.uid), fs.where("listingId", "==", listingId)));
  if (existing.docs.length > 1) throw new Error("Multiple bids exist for this account and listing. Please contact support.");
  const bidRef = existing.docs[0]?.ref || fs.doc(db, "bids", `${listingId}_${user.uid}`);
  const commit = () => fs.runTransaction(db, async (transaction) => {
    const listing = record(await transaction.get(listingRef));
    const bid = record(await transaction.get(bidRef));
    if (!listing || listing.status !== "active") throw new Error("This listing is no longer accepting bids.");
    if (listing.ownerId === user.uid) throw new Error("You cannot bid on your own listing.");
    const now = fs.serverTimestamp();
    if (bid) {
      if (bid.contractorId !== user.uid || bid.listingId !== listingId || bid.status !== "pending") {
        throw new Error("This bid can no longer be changed.");
      }
      transaction.update(bidRef, { amount, updatedAt: now });
    } else {
      transaction.set(bidRef, {
        listingId, listingOwnerId: listing.ownerId, contractorId: user.uid,
        contractorName: profile.organizationName || profile.displayName,
        listingTitle: listing.treeType, amount, status: "pending", createdAt: now, updatedAt: now,
      });
      transaction.update(listingRef, { bidRevision: (listing.bidRevision || 0) + 1, updatedAt: now });
    }
  });
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try { await commit(); return bidRef.id; }
    catch (error) {
      // Some SDKs report a rule denial before a concurrent create's precondition failure.
      if (!/permission-denied/.test(error.code || "") || attempt === 2) throw error;
      const racedBid = record(await fs.getDocFromServer(bidRef));
      if (!racedBid || racedBid.contractorId !== user.uid || racedBid.status !== "pending") throw error;
    }
  }
}

function receivedQuery(fs, db, uid, listingId) {
  return fs.query(fs.collection(db, "bids"), fs.where("listingOwnerId", "==", uid), fs.where("listingId", "==", listingId));
}

async function rejectRemaining(session, listingRef, winnerId) {
  const { db, user, firestoreModule: fs } = session;
  const snapshot = await fs.getDocsFromServer(receivedQuery(fs, db, user.uid, listingRef.id));
  const pending = snapshot.docs.filter((doc) => doc.id !== winnerId && doc.data().status === "pending");
  for (let offset = 0; offset < pending.length; offset += CHUNK_SIZE) {
    await fs.runTransaction(db, async (transaction) => {
      const listing = record(await transaction.get(listingRef));
      assertOwner(listing, user.uid);
      if (listing.status !== "sold" || listing.acceptedBidId !== winnerId) throw new Error("The confirmed bid has changed.");
      const rows = [];
      for (const doc of pending.slice(offset, offset + CHUNK_SIZE)) rows.push(await transaction.get(doc.ref));
      for (const doc of rows) {
        const data = record(doc);
        if (data?.status === "pending" && data.listingOwnerId === user.uid && data.listingId === listing.id) {
          transaction.update(doc.ref, { status: "rejected", updatedAt: fs.serverTimestamp() });
        }
      }
    });
  }
}

export async function decideTreeBid(session, input, status) {
  const { db, user, profile, firestoreModule: fs } = session;
  if (!input?.id || !input.listingId) throw new Error("The bid or listing is missing. Please refresh and try again.");
  const bidRef = fs.doc(db, "bids", input.id);
  const listingRef = fs.doc(db, "treeListings", input.listingId);
  let confirmed = false;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const before = record(await fs.getDocFromServer(listingRef));
    assertOwner(before, user.uid);
    const candidates = status === "accepted" && before.status === "active"
      ? (await fs.getDocsFromServer(receivedQuery(fs, db, user.uid, listingRef.id))).docs
          .filter((doc) => doc.id !== input.id && doc.data().status === "pending").slice(0, CHUNK_SIZE)
      : [];
    try {
      await fs.runTransaction(db, async (transaction) => {
        const listing = record(await transaction.get(listingRef));
        const bid = record(await transaction.get(bidRef));
        assertOwner(listing, user.uid);
        if (!bid || bid.listingId !== listing.id || bid.listingOwnerId !== user.uid || bid.contractorId === user.uid) {
          throw new Error("This bid does not belong to your listing.");
        }
        // Repeat taps cannot create or overwrite another deal.
        if (status === "accepted" && bid.status === "accepted" && listing.acceptedBidId === bid.id && listing.status === "sold") {
          const deal = record(await transaction.get(fs.doc(db, "deals", bid.id)));
          if (!deal || deal.bidId !== bid.id || deal.farmerId !== user.uid || deal.contractorId !== bid.contractorId) {
            throw new Error("The accepted bid's confirmed order is missing. Please contact support.");
          }
          return;
        }
        if (bid.status === "rejected" && status === "rejected") return;
        if (bid.status !== "pending") throw new Error("This bid has already been processed. Please refresh.");
        const now = fs.serverTimestamp();
        if (status === "rejected") {
          transaction.update(bidRef, { status: "rejected", updatedAt: now });
          return;
        }
        if (listing.status !== "active") throw new Error("This listing already has a confirmed bid or is no longer available.");
        if ((listing.bidRevision || 0) !== (before.bidRevision || 0)) {
          throw Object.assign(new Error("New bids arrived. Please try again."), { code: "bid/retry-query" });
        }
        const otherBids = [];
        for (const candidate of candidates) otherBids.push(await transaction.get(candidate.ref));
        for (const other of otherBids) {
          const data = record(other);
          if (data?.status === "pending" && data.listingOwnerId === user.uid && data.listingId === listing.id) {
            transaction.update(other.ref, { status: "rejected", updatedAt: now });
          }
        }
        transaction.update(bidRef, { status: "accepted", updatedAt: now });
        transaction.update(listingRef, { status: "sold", acceptedBidId: bid.id, updatedAt: now });
        transaction.set(fs.doc(db, "deals", bid.id), {
          bidId: bid.id, listingId: listing.id, farmerId: user.uid,
          farmerName: profile.organizationName || profile.displayName,
          contractorId: bid.contractorId, contractorName: bid.contractorName,
          treeType: listing.treeType, trees: listing.trees, unitPrice: bid.amount / listing.trees,
          amount: bid.amount, description: listing.description || "", location: listing.location,
          status: "won", createdAt: now, updatedAt: now,
        });
      });
      confirmed = status === "accepted";
      break;
    } catch (error) {
      if (error.code === "bid/retry-query" && attempt < 4) continue;
      throw error;
    }
  }
  if (confirmed) {
    try { await rejectRemaining(session, listingRef, input.id); }
    catch (cause) {
      throw Object.assign(new Error("Your bid was accepted and the confirmed order was saved. Some remaining bids could not be closed. Tap Retry to finish updating them."), {
        code: "bid/accepted-cleanup-pending", cause,
      });
    }
  }
  return { bidId: input.id, listingId: input.listingId, status, dealId: confirmed ? input.id : null };
}
