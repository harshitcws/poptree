import { getDashboardSources } from "./dashboardData";

export function waitForRefresh(promise, signal, timeoutMs) {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
    };
    const abort = () => {
      cleanup();
      reject(Object.assign(new Error("Refresh cancelled"), { name: "AbortError" }));
    };
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error("The request timed out. Please try again."));
    }, timeoutMs);
    signal.addEventListener("abort", abort, { once: true });
    if (signal.aborted) return abort();
    Promise.resolve(promise).then(
      (value) => { cleanup(); resolve(value); },
      (error) => { cleanup(); reject(error); }
    );
  });
}

function verifiedProfile(snapshot, user, role) {
  const profile = snapshot.exists() ? snapshot.data() : null;
  let message;
  if (!profile?.profileComplete) message = "Complete your profile to load your dashboard.";
  else if (profile.status !== "active") message = "Your account is not active.";
  else if (profile.uid !== user.uid || !user.phoneNumber || profile.phoneNumber !== user.phoneNumber) {
    message = "Your profile does not match the signed-in account.";
  } else if (profile.selectedRole !== role) message = "Your selected role has changed. Please sign in again.";
  if (message) throw Object.assign(new Error(message), { code: "dashboard/invalid-profile" });
  return { ...profile, id: snapshot.id };
}

const permissionError = (error) => /permission-denied|unauthenticated/.test(error?.code || "");

// Each mounted dashboard owns its state. Session and request generations fence off late results.
export function createDashboardRefresh({ role, getFirebase, fetchDashboard, initialData, timeoutMs = 20000 }) {
  const initialState = () => ({
    dashboardData: initialData, records: {}, loaded: {}, errors: {},
    user: null, profile: null, profileStatus: role ? "loading" : "public",
    isLoading: true, isRefreshing: false,
  });
  let state = initialState();
  const subscribers = new Set();
  let active = false;
  let firebase;
  let user = null;
  let authReady = !role;
  let session = 0;
  let request = 0;
  let privateVersion = 0;
  let profileRevision = 0;
  let flight = null;
  let controller;
  let unsubscribeAuth = () => {};
  let unsubscribeProfile = () => {};
  const listeners = new Map();
  const revisions = {};
  const sources = getDashboardSources(role);

  const publish = (changes) => {
    if (!active) return;
    state = { ...state, ...changes };
    subscribers.forEach((subscriber) => subscriber());
  };
  const clearError = (key) => {
    const errors = { ...state.errors };
    delete errors[key];
    return errors;
  };
  const sessionMatches = (version) => active && session === version &&
    (!role || firebase?.auth.currentUser?.uid === user?.uid);
  const stopSources = () => {
    privateVersion += 1;
    listeners.forEach((unsubscribe) => unsubscribe());
    listeners.clear();
  };
  const rejectProfile = (error) => {
    stopSources();
    publish({ profile: null, profileStatus: "error", records: {}, loaded: {},
      errors: { ...state.errors, profile: error.message } });
  };
  const queryFor = (source) => {
    const { db, firestoreModule: fs } = firebase;
    return fs.query(fs.collection(db, source.collection), fs.where(
      source.ownerField || source.filterField, "==", source.ownerField ? user.uid : source.filterValue
    ));
  };
  const applyRecords = (source, snapshot) => {
    const rows = snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }))
      .filter((row) => source.ownerField ? row[source.ownerField] === user.uid : row[source.filterField] === source.filterValue)
      .map((row) => source.normalize ? source.normalize(row) : row)
      .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
    publish({ records: { ...state.records, [source.key]: rows },
      loaded: { ...state.loaded, [source.key]: true }, errors: clearError(source.key) });
  };
  const recordError = (source, error) => {
    const changes = { errors: { ...state.errors, [source.key]: source.label } };
    if (permissionError(error)) {
      changes.records = { ...state.records, [source.key]: [] };
      changes.loaded = { ...state.loaded, [source.key]: false };
    }
    publish(changes);
  };
  const listenToSources = () => {
    const version = session;
    const dataVersion = privateVersion;
    sources.forEach((source) => {
      if (listeners.has(source.key)) return;
      const current = () => sessionMatches(version) && privateVersion === dataVersion;
      try {
        const unsubscribe = firebase.firestoreModule.onSnapshot(queryFor(source),
        { includeMetadataChanges: true }, (snapshot) => {
          if (!current() || snapshot.metadata?.fromCache || snapshot.metadata?.hasPendingWrites) return;
          revisions[source.key] = (revisions[source.key] || 0) + 1;
          applyRecords(source, snapshot);
        }, (error) => {
          if (!current()) return;
          listeners.delete(source.key);
          recordError(source, error);
        });
        listeners.set(source.key, unsubscribe);
      } catch (error) {
        recordError(source, error);
      }
    });
  };
  const applyProfile = (snapshot) => {
    const profile = verifiedProfile(snapshot, user, role);
    publish({ profile, profileStatus: "ready", errors: clearError("profile") });
    listenToSources();
  };

  function refresh({ refreshing = true } = {}) {
    if (!active || !authReady) return Promise.resolve();
    if (flight && (state.isRefreshing || !refreshing)) return flight;
    controller?.abort();
    controller = new AbortController();
    const refreshController = controller;
    const { signal } = refreshController;
    const version = session;
    const requestId = ++request;
    const current = () => sessionMatches(version) && request === requestId && !signal.aborted;
    publish({ isRefreshing: refreshing, isLoading: !refreshing && state.isLoading });
    const apiTask = (async () => {
      try {
        const data = await waitForRefresh(fetchDashboard({ signal }), signal, timeoutMs);
        if (current()) publish({ dashboardData: data, errors: clearError("api") });
      } catch (error) {
        if (current()) publish({ errors: { ...state.errors, api: "Market rates and weather" } });
      }
    })();
    const privateTask = (async () => {
      if (!role || !user) return;
      const { db, firestoreModule: fs } = firebase;
      try {
        const revision = profileRevision;
        const snapshot = await waitForRefresh(fs.getDocFromServer(fs.doc(db, "users", user.uid)), signal, timeoutMs);
        if (!current()) return;
        if (revision === profileRevision) applyProfile(snapshot);
        if (state.profileStatus !== "ready") return;
      } catch (error) {
        if (!current()) return;
        if (error.code === "dashboard/invalid-profile" || permissionError(error)) rejectProfile(error);
        else publish({ errors: { ...state.errors, profile: "Profile could not be refreshed. Check your connection and try again." } });
        return;
      }
      const dataVersion = privateVersion;
      await Promise.allSettled(sources.map(async (source) => {
        const revision = revisions[source.key] || 0;
        try {
          const snapshot = await waitForRefresh(fs.getDocsFromServer(queryFor(source)), signal, timeoutMs);
          if (current() && privateVersion === dataVersion && revision === (revisions[source.key] || 0)) {
            applyRecords(source, snapshot);
          }
        } catch (error) {
          if (current() && privateVersion === dataVersion) recordError(source, error);
        }
      }));
    })();
    flight = Promise.allSettled([apiTask, privateTask]).finally(() => {
      if (current()) {
        flight = null;
        publish({ isLoading: false, isRefreshing: false });
      }
      refreshController.abort();
    });
    return flight;
  }

  return {
    getSnapshot: () => state,
    subscribe: (callback) => { subscribers.add(callback); return () => subscribers.delete(callback); },
    refresh,
    start() {
      active = true;
      if (!role) { refresh({ refreshing: false }); return; }
      try {
        firebase = getFirebase();
        unsubscribeAuth = firebase.authModule.onAuthStateChanged(firebase.auth, (nextUser) => {
          if (!active || (authReady && nextUser?.uid === user?.uid && nextUser?.phoneNumber === user?.phoneNumber)) return;
          session += 1;
          request += 1;
          controller?.abort();
          flight = null;
          unsubscribeProfile();
          stopSources();
          profileRevision = 0;
          authReady = true;
          user = nextUser || null;
          publish({ ...initialState(), user, profileStatus: user ? "loading" : "unauthenticated",
            errors: user ? {} : { profile: "Please sign in to load your dashboard." } });
          if (user) {
            const version = session;
            unsubscribeProfile = firebase.firestoreModule.onSnapshot(
              firebase.firestoreModule.doc(firebase.db, "users", user.uid),
              { includeMetadataChanges: true }, (snapshot) => {
                if (!sessionMatches(version) || snapshot.metadata?.fromCache || snapshot.metadata?.hasPendingWrites) return;
                profileRevision += 1;
                try { applyProfile(snapshot); } catch (error) { rejectProfile(error); }
              }, (error) => {
                if (sessionMatches(version)) rejectProfile(error);
              }
            );
          }
          refresh({ refreshing: false });
        });
      } catch (error) {
        authReady = true;
        publish({ profileStatus: "error", errors: { profile: error.message } });
        refresh({ refreshing: false });
      }
    },
    dispose() {
      active = false;
      authReady = !role;
      session += 1;
      request += 1;
      controller?.abort();
      flight = null;
      unsubscribeAuth();
      unsubscribeProfile();
      stopSources();
    },
  };
}
