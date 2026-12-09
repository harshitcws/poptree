import { roles } from "../data/roles";

export const DEMO_PHONE = "+919999999999";
export const DEMO_OTP = "123456";
export const isDemoEnabled = () => process.env.EXPO_PUBLIC_DEMO_MODE === "read-only";
const error = (code, message) => Object.assign(new Error(message), { code });
const listeners = new Set();
let session = null;
let pendingUntil = 0;
let attempts = 0;
let lockedUntil = 0;
export const isDemoPhone = (phone) => phone === DEMO_PHONE;
export const getDemoSession = () => isDemoEnabled() ? session : null;
export const subscribeToDemo = (callback) => {
  listeners.add(callback);
  callback(getDemoSession());
  return () => listeners.delete(callback);
};
const publish = () => listeners.forEach((callback) => callback(getDemoSession()));

export function clearDemoSession() {
  session = null;
  pendingUntil = 0;
  publish();
}

export function requestDemoOtp(phone) {
  if (!isDemoEnabled() || !isDemoPhone(phone)) {
    throw error("demo/disabled", "Demo access is not enabled in this build.");
  }
  if (Date.now() < lockedUntil) throw error("demo/locked", "Wait one minute before trying demo login again.");
  pendingUntil = Date.now() + 5 * 60 * 1000;
  return { demo: true, phoneNumber: phone };
}

export function confirmDemoOtp(phone, code, roleName) {
  const role = roles.find((item) => item.name === roleName);
  if (!isDemoEnabled() || !isDemoPhone(phone) || !role || pendingUntil <= Date.now()) {
    throw error("demo/expired", "Start demo login again from the login screen.");
  }
  if (Date.now() < lockedUntil) throw error("demo/locked", "Wait one minute before trying demo login again.");
  if (String(code) !== DEMO_OTP) {
    if (++attempts >= 5) {
      lockedUntil = Date.now() + 60000;
      attempts = 0;
      pendingUntil = 0;
    }
    throw error("demo/invalid-code", "Incorrect demo OTP. Enter 123456.");
  }
  attempts = 0;
  pendingUntil = 0;
  // A local preview identity, never a Firebase user or an authorization token.
  session = Object.freeze({ uid: `demo:${role.name}`, role: role.name, screen: role.screen, isDemo: true });
  publish();
  return session;
}

export function denyDemoWrite() {
  throw error("demo/read-only", "Demo access is read-only. Log in with your own verified number to make changes.");
}

export function getDemoFirebaseModules() {
  const current = getDemoSession();
  if (!current) return null;
  const user = { uid: current.uid, phoneNumber: DEMO_PHONE, isDemo: true, getIdToken: denyDemoWrite };
  const profile = {
    uid: user.uid, phoneNumber: DEMO_PHONE, selectedRole: current.role, roleScreen: current.screen,
    displayName: `Demo ${current.role}`, organizationName: current.role === "Farmer" ? "" : `Demo ${current.role}`,
    locality: "Demo location", district: "Sample data", profileComplete: true, status: "active", isDemo: true,
  };
  const read = (ref) => ref.kind === "doc"
    ? { id: ref.id, exists: () => ref.collection === "users" && ref.id === current.uid,
        data: () => ref.collection === "users" && ref.id === current.uid ? { ...profile } : undefined }
    : { docs: [], empty: true, size: 0, forEach() {} };
  const fs = {
    doc: (_db, collection, id) => ({ kind: "doc", collection, id }),
    collection: (_db, name) => ({ kind: "collection", name }),
    query: (ref) => ref, where: () => null, orderBy: () => null, limit: () => null,
    getDoc: async (ref) => read(ref), getDocFromServer: async (ref) => read(ref),
    getDocs: async (ref) => read(ref), getDocsFromServer: async (ref) => read(ref),
    onSnapshot: (ref, next) => { next(read(ref)); return () => {}; },
    serverTimestamp: () => null,
    setDoc: denyDemoWrite, updateDoc: denyDemoWrite, deleteDoc: denyDemoWrite,
    addDoc: denyDemoWrite, runTransaction: denyDemoWrite, writeBatch: denyDemoWrite,
  };
  return {
    isDemo: true, db: null, auth: { currentUser: user }, firestoreModule: fs,
    authModule: {
      onAuthStateChanged: (_auth, next) => { next(user); return () => {}; },
      getIdToken: denyDemoWrite, signOut: async () => clearDemoSession(),
    },
  };
}
