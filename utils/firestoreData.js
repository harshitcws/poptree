import { getFirebaseModules } from "../firebaseConfig";
import { denyDemoWrite, getDemoSession } from "./demoSession";
import { saveTreeBid, decideTreeBid } from "./treeBidTransactions";
import { notifyPushEvent } from "./pushNotifications";
import {
  deleteListingMedia,
  uploadListingMedia,
} from "./wordpressMedia";

const ROLE_NAMES = {
  FARMER: "Farmer",
  CONTRACTOR: "Contractor",
  NURSERY: "Nursery",
  AADTI: "Aadti",
  TRANSPORTER: "Transporter",
};

function cleanText(value, label, minLength = 1, maxLength = 250) {
  const text = String(value || "").trim();

  if (text.length < minLength || text.length > maxLength) {
    throw new Error(
      `${label} must be between ${minLength} and ${maxLength} characters.`
    );
  }

  return text;
}

function optionalText(value, maxLength = 500) {
  const text = String(value || "").trim();

  if (text.length > maxLength) {
    throw new Error(`Text must be ${maxLength} characters or fewer.`);
  }

  return text;
}

function indianPhoneNumber(value) {
  const digits = String(value || "").replace(/\D/g, "");
  const nationalNumber =
    digits.length === 12 && digits.startsWith("91")
      ? digits.slice(2)
      : digits;

  if (!/^[6-9]\d{9}$/.test(nationalNumber)) {
    throw new Error("Enter a valid 10-digit Indian mobile number.");
  }

  return `+91${nationalNumber}`;
}
function positiveNumber(value, label, { integer = false } = {}) {
  const number = Number(String(value ?? "").replace(/,/g, ""));

  if (!Number.isFinite(number) || number <= 0) {
    throw new Error(`Enter a valid ${label.toLowerCase()}.`);
  }

  if (integer && !Number.isInteger(number)) {
    throw new Error(`${label} must be a whole number.`);
  }

  return number;
}

function nonNegativeNumber(value, label) {
  const number = Number(String(value ?? "").replace(/,/g, ""));

  if (!Number.isFinite(number) || number < 0) {
    throw new Error(`Enter a valid ${label.toLowerCase()}.`);
  }

  return number;
}

function timestampValue(value) {
  if (typeof value?.toMillis === "function") {
    return value.toMillis();
  }

  if (value instanceof Date) {
    return value.getTime();
  }

  return 0;
}

function snapshotDocuments(snapshot) {
  return snapshot.docs
    .map((item) => ({
      ...item.data(),
      id: item.id,
    }))
    .sort(
      (left, right) =>
        timestampValue(right.createdAt) -
        timestampValue(left.createdAt)
    );
}

function listenTo(queryReference, onData, onError) {
  const { firestoreModule } = getFirebaseModules();

  return firestoreModule.onSnapshot(
    queryReference,
    (snapshot) => onData(snapshotDocuments(snapshot)),
    (error) => onError?.(error)
  );
}

function normalizeNurseryOrder(order) {
  return {
    ...order,
    recordKey: `nurseryOrders:${order.id}`,
    sourceCollection: "nurseryOrders",
    orderType: "nursery_booking",
    buyerId: order.buyerId,
    buyerName: order.buyerName,
    buyerRole: order.buyerRole,
    buyerPhone: order.buyerPhone || "",
    sellerId: order.nurseryId,
    sellerName: order.nurseryName,
    sellerRole: ROLE_NAMES.NURSERY,
    sellerPhone: order.nurseryPhone || "",
    productName: order.plantType,
    variety: order.variety,
    bookingStartDate: order.bookingStartDate || "",
    bookingEndDate: order.bookingEndDate || "",
    confirmationStatus:
      order.status === "pending"
        ? "awaiting_confirmation"
        : order.status,
  };
}

function normalizeTreeDeal(deal) {
  return {
    ...deal,
    recordKey: `deals:${deal.id}`,
    sourceCollection: "deals",
    orderType: "tree_purchase",
    buyerId: deal.contractorId,
    buyerName: deal.contractorName || "",
    buyerRole: ROLE_NAMES.CONTRACTOR,
    buyerPhone: "",
    sellerId: deal.farmerId,
    sellerName: deal.farmerName || "",
    sellerRole: ROLE_NAMES.FARMER,
    sellerPhone: "",
    productName: deal.treeType,
    variety: "",
    quantity: deal.trees ?? null,
    unitPrice: deal.unitPrice ?? null,
    totalAmount: deal.amount,
    bookingStartDate: "",
    bookingEndDate: "",
    status: "confirmed",
    confirmationStatus: "confirmed",
  };
}

export function mergeOrderSources(sourceRecords) {
  const uniqueOrders = new Map();

  sourceRecords.flat().forEach((order) => {
    uniqueOrders.set(order.recordKey, order);
  });

  return [...uniqueOrders.values()].sort(
    (left, right) =>
      timestampValue(right.createdAt) -
      timestampValue(left.createdAt)
  );
}

async function requireSession(allowedRoles = []) {
  if (getDemoSession()) denyDemoWrite();
  const {
    auth,
    db,
    firestoreModule,
  } = getFirebaseModules();
  const user = auth.currentUser;

  if (!user?.uid || !user.phoneNumber) {
    throw new Error("Please log in with your verified phone number.");
  }

  const profileSnapshot = await firestoreModule.getDoc(
    firestoreModule.doc(db, "users", user.uid)
  );
  const profile = profileSnapshot.exists()
    ? profileSnapshot.data()
    : null;

  if (!profile?.profileComplete) {
    throw new Error("Complete your profile before continuing.");
  }

  if (
    profile.uid !== user.uid ||
    profile.phoneNumber !== user.phoneNumber
  ) {
    throw new Error(
      "The Firebase profile does not match the verified account."
    );
  }

  if (profile.status !== "active") {
    throw new Error("This Firebase profile is not active.");
  }

  if (
    allowedRoles.length > 0 &&
    !allowedRoles.includes(profile.selectedRole)
  ) {
    throw new Error(
      `This action is available to ${allowedRoles.join(" or ")} accounts.`
    );
  }

  return {
    user,
    profile,
    db,
    firestoreModule,
  };
}

function emptyMedia() {
  return {
    mediaUrl: "",
    mediaPath: "",
    mediaType: "image",
    mediaContentType: "",
    imageUrl: "",
    imagePath: "",
  };
}

async function uploadMedia({
  uri,
  folder,
  documentId,
  contentType,
  mediaType,
}) {
  if (!uri) {
    return emptyMedia();
  }

  if (/^https?:\/\//i.test(uri)) {
    const resolvedMediaType =
      mediaType === "video" ? "video" : "image";

    return {
      mediaUrl: uri,
      mediaPath: "",
      mediaType: resolvedMediaType,
      mediaContentType: contentType || "",
      imageUrl:
        resolvedMediaType === "image" ? uri : "",
      imagePath: "",
    };
  }

  return uploadListingMedia({
    uri,
    folder,
    documentId,
    contentType,
    mediaType,
  });
}

async function removeMedia(mediaPath) {
  if (!mediaPath) {
    return;
  }

  await deleteListingMedia(mediaPath);
}

async function removeMediaQuietly(mediaPath) {
  try {
    await removeMedia(mediaPath);
  } catch (error) {
    console.warn(
      "WordPress media cleanup could not be completed.",
      error
    );
  }
}

function treeListingPayload(values) {
  const optionalPositiveNumber = (value, label) =>
    value === "" || value === null || value === undefined
      ? undefined
      : positiveNumber(value, label);
  const minDiameter = optionalPositiveNumber(values.minDiameter, "Minimum diameter");
  const maxDiameter = optionalPositiveNumber(values.maxDiameter, "Maximum diameter");
  if (minDiameter != null && maxDiameter != null && minDiameter > maxDiameter) {
    throw new Error("Maximum diameter must be greater than or equal to minimum diameter.");
  }

  return {
    treeType: cleanText(values.treeType, "Tree type", 2, 100),
    trees: positiveNumber(values.treeCount ?? values.trees, "Number of trees", {
      integer: true,
    }),
    ...(optionalPositiveNumber(values.age ?? values.ageYears, "Tree age") != null
      ? { ageYears: optionalPositiveNumber(values.age ?? values.ageYears, "Tree age") }
      : {}),
    ...(minDiameter != null ? { minDiameter } : {}),
    ...(maxDiameter != null ? { maxDiameter } : {}),
    ...(optionalPositiveNumber(values.expectedAmount, "Expected total amount") != null
      ? { expectedAmount: optionalPositiveNumber(values.expectedAmount, "Expected total amount") }
      : {}),
    description: optionalText(values.description, 700),
    location: optionalText(values.location, 180),
    latitude:
      typeof values.latitude === "number" ? values.latitude : null,
    longitude:
      typeof values.longitude === "number" ? values.longitude : null,
  };
}

export async function createTreeListing(values) {
  const payload = treeListingPayload(values);
  const {
    user,
    profile,
    db,
    firestoreModule,
  } = await requireSession([ROLE_NAMES.FARMER]);
  const listingReference = firestoreModule.doc(
    firestoreModule.collection(db, "treeListings")
  );
  const media = await uploadMedia({
    uri: values.mediaUri || values.imageUri,
    folder: "treeListings",
    documentId: listingReference.id,
    contentType:
      values.mediaContentType || values.imageContentType,
    mediaType: values.mediaType,
  });
  const now = firestoreModule.serverTimestamp();

  try {
    await firestoreModule.setDoc(listingReference, {
      ownerId: user.uid,
      ownerName: profile.displayName,
      ...payload,
      ...media,
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
  } catch (error) {
    await removeMediaQuietly(media.mediaPath);
    throw error;
  }

  try { await notifyPushEvent("tree-listing", listingReference.id); } catch { /* Push delivery is best effort after the listing is saved. */ }

  return listingReference.id;
}

export async function updateTreeListing(listing, values) {
  const payload = treeListingPayload(values);
  const {
    user,
    db,
    firestoreModule,
  } = await requireSession([ROLE_NAMES.FARMER]);

  if (!listing?.id || listing.ownerId !== user.uid) {
    throw new Error("You can only edit your own listing.");
  }

  const selectedMediaUri =
    values.mediaUri || values.imageUri || "";
  const existingMediaUri =
    listing.mediaUrl || listing.imageUrl || "";
  let media = {
    mediaUrl: existingMediaUri,
    mediaPath: listing.mediaPath || listing.imagePath || "",
    mediaType: listing.mediaType || "image",
    mediaContentType: listing.mediaContentType || "",
    imageUrl: listing.imageUrl || "",
    imagePath: listing.imagePath || "",
  };
  let replacementMediaPath = "";
  let oldMediaPath = "";

  if (
    selectedMediaUri &&
    selectedMediaUri !== existingMediaUri &&
    !/^https?:\/\//i.test(selectedMediaUri)
  ) {
    oldMediaPath = listing.mediaPath || listing.imagePath;
    media = await uploadMedia({
      uri: selectedMediaUri,
      folder: "treeListings",
      documentId: listing.id,
      contentType:
        values.mediaContentType ||
        values.imageContentType,
      mediaType: values.mediaType,
    });
    replacementMediaPath = media.mediaPath;
  }

  try {
    await firestoreModule.updateDoc(
      firestoreModule.doc(db, "treeListings", listing.id),
      {
        ...payload,
        ...media,
        updatedAt: firestoreModule.serverTimestamp(),
      }
    );
  } catch (error) {
    await removeMediaQuietly(replacementMediaPath);
    throw error;
  }

  if (
    oldMediaPath &&
    oldMediaPath !== replacementMediaPath
  ) {
    await removeMediaQuietly(oldMediaPath);
  }
}

export async function deleteTreeListing(listing) {
  const {
    user,
    db,
    firestoreModule,
  } = await requireSession([ROLE_NAMES.FARMER]);

  if (!listing?.id || listing.ownerId !== user.uid) {
    throw new Error("You can only delete your own listing.");
  }

  await firestoreModule.deleteDoc(
    firestoreModule.doc(db, "treeListings", listing.id)
  );
  await removeMediaQuietly(
    listing.mediaPath || listing.imagePath
  );
}

export function subscribeToMyTreeListings(onData, onError) {
  const {
    auth,
    db,
    firestoreModule,
  } = getFirebaseModules();
  const user = auth.currentUser;

  if (!user) {
    onError?.(new Error("Please log in to view your listings."));
    return () => {};
  }

  return listenTo(
    firestoreModule.query(
      firestoreModule.collection(db, "treeListings"),
      firestoreModule.where("ownerId", "==", user.uid)
    ),
    onData,
    onError
  );
}

export function subscribeToActiveTreeListings(onData, onError) {
  const {
    db,
    firestoreModule,
  } = getFirebaseModules();

  return listenTo(
    firestoreModule.query(
      firestoreModule.collection(db, "treeListings"),
      firestoreModule.where("status", "==", "active")
    ),
    onData,
    onError
  );
}

export function subscribeToTreeListing(listingId, onData, onError) {
  const {
    db,
    firestoreModule,
  } = getFirebaseModules();

  return firestoreModule.onSnapshot(
    firestoreModule.doc(db, "treeListings", listingId),
    (snapshot) =>
      onData(
        snapshot.exists()
          ? { id: snapshot.id, ...snapshot.data() }
          : null
      ),
    (error) => onError?.(error)
  );
}

export async function placeTreeBid(listing, amount) {
  if (!listing?.id) throw new Error("Please select a tree listing.");
  const session = await requireSession([ROLE_NAMES.CONTRACTOR]);
  const bidId = await saveTreeBid(session, listing.id, positiveNumber(amount, "Bid amount"));
  try { await notifyPushEvent("bid", bidId); } catch { /* Push delivery is best effort after the bid is saved. */ }
  return bidId;
}

// Rebind on auth changes and never deliver a previous account's listener results.
function subscribeToUserBids(ownerField, listingId, onData, onError) {
  const { auth, authModule, db, firestoreModule: fs } = getFirebaseModules();
  let stop = () => {};
  let generation = 0;
  let disposed = false;
  const stopAuth = authModule.onAuthStateChanged(auth, (user) => {
    const version = ++generation;
    stop();
    onData([], { loading: true });
    if (!user) {
      onError?.(new Error("Please log in to view bids."));
      return;
    }
    const conditions = [fs.where(ownerField, "==", user.uid)];
    if (listingId) conditions.push(fs.where("listingId", "==", listingId));
    const query = fs.query(fs.collection(db, "bids"), ...conditions);
    const current = () => !disposed && version === generation && auth.currentUser?.uid === user.uid;
    const fail = (error) => { if (current()) { onData([]); onError?.(error); } };
    let revision = 0;
    try {
      stop = fs.onSnapshot(query, { includeMetadataChanges: true }, (snapshot) => {
        if (!current() || snapshot.metadata?.fromCache || snapshot.metadata?.hasPendingWrites) return;
        revision += 1;
        onData(snapshotDocuments(snapshot));
      }, (error) => { revision += 1; fail(error); });
      // A server read also makes retries fail clearly when the device is offline.
      fs.getDocsFromServer(query).then((snapshot) => {
        if (current() && revision === 0) onData(snapshotDocuments(snapshot));
      }, (error) => { if (revision === 0) fail(error); });
    } catch (error) { fail(error); }
  });
  return () => { disposed = true; generation += 1; stop(); stopAuth(); };
}

export function subscribeToListingBids(listingId, onData, onError) {
  if (!listingId) {
    onError?.(new Error("Please select a tree listing."));
    return () => {};
  }
  return subscribeToUserBids("listingOwnerId", listingId, onData, onError);
}

export function subscribeToReceivedBids(onData, onError) {
  return subscribeToUserBids("listingOwnerId", null, onData, onError);
}

export function subscribeToMyBids(onData, onError) {
  return subscribeToUserBids("contractorId", null, onData, onError);
}

export async function setBidStatus(bid, status) {
  if (!["accepted", "rejected"].includes(status)) throw new Error("Invalid bid status.");
  return decideTreeBid(await requireSession([ROLE_NAMES.FARMER]), bid, status);
}

export function subscribeToMyDeals(onData, onError) {
  const {
    auth,
    db,
    firestoreModule,
  } = getFirebaseModules();
  const user = auth.currentUser;

  if (!user) {
    onError?.(new Error("Please log in to view deals."));
    return () => {};
  }

  return listenTo(
    firestoreModule.query(
      firestoreModule.collection(db, "deals"),
      firestoreModule.where("contractorId", "==", user.uid)
    ),
    onData,
    onError
  );
}

function nurseryListingPayload(values) {
  return {
    plantType: cleanText(values.plantType, "Plant type", 2, 100),
    variety: cleanText(values.variety, "Variety", 2, 100),
    age: optionalText(values.age, 60),
    quantity: positiveNumber(values.quantity, "Quantity", {
      integer: true,
    }),
    price: positiveNumber(values.price, "Price"),
    location: cleanText(values.location, "Location", 2, 180),
    description: optionalText(values.description, 700),
    bookingStartDate: optionalText(values.bookingStartDate, 40),
    bookingEndDate: optionalText(values.bookingEndDate, 40),
    delivery: Boolean(values.delivery),
  };
}

export async function createNurseryListing(values) {
  const {
    user,
    profile,
    db,
    firestoreModule,
  } = await requireSession([ROLE_NAMES.NURSERY]);
  const listingReference = firestoreModule.doc(
    firestoreModule.collection(db, "nurseryListings")
  );
  const media = await uploadMedia({
    uri: values.mediaUri || values.imageUri,
    folder: "nurseryListings",
    documentId: listingReference.id,
    contentType:
      values.mediaContentType || values.imageContentType,
    mediaType: values.mediaType,
  });
  const now = firestoreModule.serverTimestamp();

  try {
    await firestoreModule.setDoc(listingReference, {
      ownerId: user.uid,
      nurseryName:
        profile.organizationName || profile.displayName,
      phoneNumber: user.phoneNumber,
      ...nurseryListingPayload(values),
      ...media,
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
  } catch (error) {
    await removeMediaQuietly(media.mediaPath);
    throw error;
  }

  return listingReference.id;
}

export async function deleteNurseryListing(listing) {
  const {
    user,
    db,
    firestoreModule,
  } = await requireSession([ROLE_NAMES.NURSERY]);

  if (!listing?.id || listing.ownerId !== user.uid) {
    throw new Error("You can only delete your own nursery listing.");
  }

  await firestoreModule.deleteDoc(
    firestoreModule.doc(db, "nurseryListings", listing.id)
  );
  await removeMediaQuietly(
    listing.mediaPath || listing.imagePath
  );
}

export function subscribeToNurseryListings(onData, onError, ownerOnly = false) {
  const {
    auth,
    db,
    firestoreModule,
  } = getFirebaseModules();
  const collectionReference =
    firestoreModule.collection(db, "nurseryListings");
  let queryReference;

  if (ownerOnly) {
    if (!auth.currentUser) {
      onError?.(new Error("Please log in to view your listings."));
      return () => {};
    }

    queryReference = firestoreModule.query(
      collectionReference,
      firestoreModule.where("ownerId", "==", auth.currentUser.uid)
    );
  } else {
    queryReference = firestoreModule.query(
      collectionReference,
      firestoreModule.where("status", "==", "active")
    );
  }

  return listenTo(queryReference, onData, onError);
}

export async function createNurseryOrder(listing, quantity) {
  const {
    user,
    profile,
    db,
    firestoreModule,
  } = await requireSession([
    ROLE_NAMES.FARMER,
    ROLE_NAMES.CONTRACTOR,
  ]);
  const orderQuantity = positiveNumber(quantity, "Quantity", {
    integer: true,
  });

  if (!listing?.id || !listing.ownerId) {
    throw new Error("This nursery listing is not available.");
  }

  if (listing.ownerId === user.uid) {
    throw new Error("You cannot book your own nursery listing.");
  }

  const previousOrders = await firestoreModule.getDocs(
    firestoreModule.query(
      firestoreModule.collection(db, "nurseryOrders"),
      firestoreModule.where("buyerId", "==", user.uid)
    )
  );
  const duplicateOrder = previousOrders.docs.find(
    (snapshot) => snapshot.data().listingId === listing.id
  );

  if (duplicateOrder) {
    throw new Error(
      "You already placed a booking for this nursery listing. Check My Orders for its latest status."
    );
  }

  const listingReference = firestoreModule.doc(
    db,
    "nurseryListings",
    listing.id
  );
  const orderReference = firestoreModule.doc(
    db,
    "nurseryOrders",
    `${listing.id}_${user.uid}`
  );
  const now = firestoreModule.serverTimestamp();

  await firestoreModule.runTransaction(
    db,
    async (transaction) => {
      const latestListingSnapshot = await transaction.get(
        listingReference
      );

      if (!latestListingSnapshot.exists()) {
        throw new Error("This nursery listing is no longer available.");
      }

      const latestListing = latestListingSnapshot.data();

      if (
        latestListing.ownerId !== listing.ownerId ||
        latestListing.status !== "active"
      ) {
        throw new Error("This nursery listing is no longer active.");
      }

      if (orderQuantity > latestListing.quantity) {
        throw new Error("The requested quantity is not available.");
      }

      transaction.set(orderReference, {
        listingId: listing.id,
        nurseryId: latestListing.ownerId,
        nurseryName: latestListing.nurseryName,
        nurseryPhone: latestListing.phoneNumber,
        buyerId: user.uid,
        buyerName:
          profile.organizationName || profile.displayName,
        buyerPhone: user.phoneNumber,
        buyerRole: profile.selectedRole,
        plantType: latestListing.plantType,
        variety: latestListing.variety,
        quantity: orderQuantity,
        unitPrice: latestListing.price,
        totalAmount: orderQuantity * latestListing.price,
        bookingStartDate: latestListing.bookingStartDate,
        bookingEndDate: latestListing.bookingEndDate,
        location: latestListing.location,
        delivery: latestListing.delivery,
        description: latestListing.description || "",
        status: "pending",
        createdAt: now,
        updatedAt: now,
      });
    }
  );

  return orderReference.id;
}

export const ORDER_SOURCES = [
  { key: "nurseryBuyer", collection: "nurseryOrders", ownerField: "buyerId", normalize: normalizeNurseryOrder },
  { key: "nurserySeller", collection: "nurseryOrders", ownerField: "nurseryId", normalize: normalizeNurseryOrder },
  { key: "treeBuyer", collection: "deals", ownerField: "contractorId", normalize: normalizeTreeDeal },
  { key: "treeSeller", collection: "deals", ownerField: "farmerId", normalize: normalizeTreeDeal },
];

export function subscribeToMyOrders(onData, onError) {
  const {
    auth,
    db,
    firestoreModule,
  } = getFirebaseModules();
  const user = auth.currentUser;

  if (!user) {
    onError?.(new Error("Please log in to view your orders."));
    return () => {};
  }

  const sources = ORDER_SOURCES;
  const records = new Map(
    sources.map((source) => [source.key, []])
  );
  const readySources = new Set();
  let isStopped = false;
  let hasReportedError = false;

  const publish = () => {
    if (!isStopped && readySources.size === sources.length) {
      onData(
        mergeOrderSources([...records.values()])
      );
    }
  };

  const unsubscribes = sources.map((source) => {
    const queryReference = firestoreModule.query(
      firestoreModule.collection(db, source.collection),
      firestoreModule.where(
        source.ownerField,
        "==",
        user.uid
      )
    );

    return firestoreModule.onSnapshot(
      queryReference,
      (snapshot) => {
        records.set(
          source.key,
          snapshot.docs.map((item) =>
            source.normalize({
              id: item.id,
              ...item.data(),
            })
          )
        );
        readySources.add(source.key);
        publish();
      },
      (error) => {
        readySources.add(source.key);

        if (!hasReportedError) {
          hasReportedError = true;
          onError?.(error);
        }

        publish();
      }
    );
  });

  return () => {
    isStopped = true;
    unsubscribes.forEach((unsubscribe) => unsubscribe());
  };
}

export function subscribeToRoleNotifications(role, onData, onError) {
  const { auth, db, firestoreModule } = getFirebaseModules();
  const user = auth.currentUser;
  if (!user) {
    onError?.(new Error("Please log in to view notifications."));
    return () => {};
  }
  const isFarmer = role === ROLE_NAMES.FARMER;
  if (!isFarmer && role !== ROLE_NAMES.NURSERY) {
    onError?.(new Error("Notifications are not available for this role."));
    return () => {};
  }
  const collectionName = isFarmer ? "bids" : "nurseryOrders";
  const recipientField = isFarmer ? "listingOwnerId" : "nurseryId";
  const query = firestoreModule.query(
    firestoreModule.collection(db, collectionName),
    firestoreModule.where(recipientField, "==", user.uid)
  );
  return listenTo(query, (records) => {
    const notifications = records.map((record) => {
      if (isFarmer) {
        return {
          ...record,
          type: "tree_bid",
          title: "New bid on your listing",
          message: `${record.contractorName || "A contractor"} placed a bid of Rs ${Number(record.amount || 0).toLocaleString("en-IN")} on ${record.listingTitle || "your tree listing"}.`,
          eventAt: record.createdAt,
        };
      }
      const isNew = record.status === "pending";
      return {
        ...record,
        type: isNew ? "nursery_booking" : "nursery_order_update",
        title: isNew ? "New plant booking" : "Booking status updated",
        message: isNew
          ? `${record.buyerName || "A customer"} booked ${record.quantity} ${record.variety || record.plantType || "plants"}.`
          : `Booking for ${record.variety || record.plantType || "plants"} is ${record.status}.`,
        eventAt: record.updatedAt || record.createdAt,
      };
    });
    onData(notifications
      .sort((a, b) => timestampValue(b.eventAt) - timestampValue(a.eventAt))
      .slice(0, 50));
  }, onError);
}

export function subscribeToNurseryOrders(onData, onError) {
  const {
    auth,
    db,
    firestoreModule,
  } = getFirebaseModules();
  const user = auth.currentUser;

  if (!user) {
    onError?.(new Error("Please log in to view orders."));
    return () => {};
  }

  return listenTo(
    firestoreModule.query(
      firestoreModule.collection(db, "nurseryOrders"),
      firestoreModule.where("nurseryId", "==", user.uid)
    ),
    onData,
    onError
  );
}

export async function updateNurseryOrderStatus(order, status) {
  if (!["confirmed", "completed", "cancelled"].includes(status)) {
    throw new Error("Invalid order status.");
  }

  const {
    user,
    db,
    firestoreModule,
  } = await requireSession([ROLE_NAMES.NURSERY]);

  if (order?.nurseryId !== user.uid) {
    throw new Error("You can only update your own nursery orders.");
  }

  await firestoreModule.updateDoc(
    firestoreModule.doc(db, "nurseryOrders", order.id),
    {
      status,
      updatedAt: firestoreModule.serverTimestamp(),
    }
  );
}

export async function updateNurseryBooking(order, values) {
  const {
    user,
    db,
    firestoreModule,
  } = await requireSession([
    ROLE_NAMES.FARMER,
    ROLE_NAMES.CONTRACTOR,
  ]);

  if (order?.buyerId !== user.uid || order.status !== "pending") {
    throw new Error("Only your pending bookings can be edited.");
  }

  const quantity = positiveNumber(values.quantity, "Quantity", {
    integer: true,
  });
  const unitPrice = positiveNumber(order.unitPrice, "Unit price");

  await firestoreModule.updateDoc(
    firestoreModule.doc(db, "nurseryOrders", order.id),
    {
      quantity,
      totalAmount: quantity * unitPrice,
      updatedAt: firestoreModule.serverTimestamp(),
    }
  );
}

export async function deleteNurseryBooking(order) {
  const {
    user,
    db,
    firestoreModule,
  } = await requireSession([
    ROLE_NAMES.FARMER,
    ROLE_NAMES.CONTRACTOR,
  ]);

  if (order?.buyerId !== user.uid || order.status !== "pending") {
    throw new Error("Only your pending bookings can be deleted.");
  }

  await firestoreModule.deleteDoc(
    firestoreModule.doc(db, "nurseryOrders", order.id)
  );
}

export async function cancelNurseryBooking(order) {
  const {
    user,
    db,
    firestoreModule,
  } = await requireSession([
    ROLE_NAMES.FARMER,
    ROLE_NAMES.CONTRACTOR,
  ]);

  if (
    order?.buyerId !== user.uid ||
    !["pending", "confirmed"].includes(order.status)
  ) {
    throw new Error("This booking can no longer be cancelled.");
  }

  await firestoreModule.updateDoc(
    firestoreModule.doc(db, "nurseryOrders", order.id),
    {
      status: "cancelled",
      updatedAt: firestoreModule.serverTimestamp(),
    }
  );
}

export async function createAadtiBill(values) {
  const {
    user,
    profile,
    db,
    firestoreModule,
  } = await requireSession([ROLE_NAMES.AADTI]);
  const quantity = positiveNumber(values.quantity, "Quantity");
  const rate = positiveNumber(values.rate, "Rate");
  const totalAmount = quantity * rate;
  const commission = totalAmount * 0.025;
  const gst = totalAmount * 0.02;
  const netAmount = totalAmount - commission - gst;
  const now = firestoreModule.serverTimestamp();
  const billNumber = `PW-${Date.now().toString().slice(-9)}`;
  const billReference = firestoreModule.doc(
    firestoreModule.collection(db, "aadtiBills")
  );

  await firestoreModule.setDoc(billReference, {
    aadtiId: user.uid,
    aadtiName:
      profile.organizationName || profile.displayName,
    billNumber,
    farmerName: cleanText(values.farmerName, "Farmer name", 2, 100),
    farmerPhone: indianPhoneNumber(values.mobile),
    village: cleanText(values.village, "Village", 2, 100),
    item: cleanText(values.item, "Item", 2, 100),
    quantity,
    rate,
    totalAmount,
    commission,
    gst,
    netAmount,
    status: "pending",
    createdAt: now,
    updatedAt: now,
  });

  return {
    id: billReference.id,
    billNumber,
    totalAmount,
    netAmount,
  };
}

export function subscribeToAadtiBills(onData, onError) {
  const {
    auth,
    db,
    firestoreModule,
  } = getFirebaseModules();
  const user = auth.currentUser;

  if (!user) {
    onError?.(new Error("Please log in to view bills."));
    return () => {};
  }

  return listenTo(
    firestoreModule.query(
      firestoreModule.collection(db, "aadtiBills"),
      firestoreModule.where("aadtiId", "==", user.uid)
    ),
    onData,
    onError
  );
}

export async function updateAadtiBillStatus(bill, status) {
  if (!["pending", "paid"].includes(status)) {
    throw new Error("Invalid bill status.");
  }

  const {
    user,
    db,
    firestoreModule,
  } = await requireSession([ROLE_NAMES.AADTI]);

  if (bill?.aadtiId !== user.uid) {
    throw new Error("You can only update your own bills.");
  }

  await firestoreModule.updateDoc(
    firestoreModule.doc(db, "aadtiBills", bill.id),
    {
      status,
      updatedAt: firestoreModule.serverTimestamp(),
    }
  );
}
export async function createTransporterTrip(values) {
  const {
    user,
    profile,
    db,
    firestoreModule,
  } = await requireSession([ROLE_NAMES.TRANSPORTER]);
  const now = firestoreModule.serverTimestamp();
  const tripReference = firestoreModule.doc(
    firestoreModule.collection(db, "transporterTrips")
  );

  await firestoreModule.setDoc(tripReference, {
    transporterId: user.uid,
    transporterName:
      profile.organizationName || profile.displayName,
    fromLocation: cleanText(
      values.fromLocation,
      "Pickup location",
      2,
      150
    ),
    destination: cleanText(
      values.destination,
      "Destination",
      2,
      150
    ),
    loadType: cleanText(values.loadType, "Load type", 2, 100),
    vehicleNumber: cleanText(
      values.vehicleNumber,
      "Vehicle number",
      4,
      30
    ).toUpperCase(),
    freightAmount: positiveNumber(
      values.freightAmount,
      "Freight amount"
    ),
    fuelCost: nonNegativeNumber(values.fuelCost, "Fuel cost"),
    status: "active",
    createdAt: now,
    updatedAt: now,
  });

  return tripReference.id;
}

export function subscribeToTransporterTrips(onData, onError) {
  const {
    auth,
    db,
    firestoreModule,
  } = getFirebaseModules();
  const user = auth.currentUser;

  if (!user) {
    onError?.(new Error("Please log in to view trips."));
    return () => {};
  }

  return listenTo(
    firestoreModule.query(
      firestoreModule.collection(db, "transporterTrips"),
      firestoreModule.where("transporterId", "==", user.uid)
    ),
    onData,
    onError
  );
}

export async function updateTransporterTripStatus(trip, status) {
  if (!["active", "delivered", "cancelled"].includes(status)) {
    throw new Error("Invalid trip status.");
  }

  const {
    user,
    db,
    firestoreModule,
  } = await requireSession([ROLE_NAMES.TRANSPORTER]);

  if (trip?.transporterId !== user.uid) {
    throw new Error("You can only update your own trips.");
  }

  await firestoreModule.updateDoc(
    firestoreModule.doc(db, "transporterTrips", trip.id),
    {
      status,
      updatedAt: firestoreModule.serverTimestamp(),
    }
  );
}

export async function getCurrentUserProfile() {
  const { profile } = await requireSession();
  return profile;
}

export async function updateCurrentUserProfile(
  values,
  expectedRole
) {
  const {
    user,
    profile,
    db,
    firestoreModule,
  } = await requireSession();

  if (
    expectedRole &&
    profile.selectedRole !== expectedRole
  ) {
    throw new Error(
      `This profile belongs to the ${profile.selectedRole} role.`
    );
  }

  const displayName = cleanText(
    values.displayName,
    "Name",
    2,
    100
  );
  const locality = cleanText(
    values.locality,
    "Locality",
    2,
    100
  );
  const district = cleanText(
    values.district,
    "District",
    2,
    100
  );
  const hasOrganizationName =
    Object.prototype.hasOwnProperty.call(
      values,
      "organizationName"
    );
  const organizationName = hasOrganizationName
    ? optionalText(values.organizationName, 120)
    : profile.organizationName;

  if (
    profile.selectedRole !== ROLE_NAMES.FARMER &&
    organizationName.length < 2
  ) {
    throw new Error("Enter a valid organization name.");
  }

  const updates = {};

  if (displayName !== profile.displayName) {
    updates.displayName = displayName;
  }

  if (
    hasOrganizationName &&
    organizationName !== profile.organizationName
  ) {
    updates.organizationName = organizationName;
  }

  if (locality !== profile.locality) {
    updates.locality = locality;
  }

  if (district !== profile.district) {
    updates.district = district;
  }

  if (Object.keys(updates).length === 0) {
    return profile;
  }

  updates.updatedAt = firestoreModule.serverTimestamp();
  updates.lastLoginAt = firestoreModule.serverTimestamp();

  const profileReference = firestoreModule.doc(
    db,
    "users",
    user.uid
  );

  await firestoreModule.updateDoc(
    profileReference,
    updates
  );

  const updatedSnapshot = await firestoreModule.getDoc(
    profileReference
  );

  if (!updatedSnapshot.exists()) {
    throw new Error(
      "The updated Firebase profile could not be loaded."
    );
  }

  return {
    id: updatedSnapshot.id,
    ...updatedSnapshot.data(),
  };
}

export { ROLE_NAMES };
