import {
  Platform,
  TurboModuleRegistry,
} from "react-native";
import Constants from "expo-constants";
import { getDemoFirebaseModules } from "./utils/demoSession";

const webFirebaseConfig = {
  apiKey: "AIzaSyB-DaOkNGmUQoE7XSFSxkztsLi-zGm2ypM",
  authDomain: "popwoodai.firebaseapp.com",
  projectId: "popwoodai",
  messagingSenderId: "453598383522",
  appId: "1:453598383522:web:bdb5139e84e8c8cca776fb",
  measurementId: "G-1578PTXCPC",
};

const hasNativeFirebaseModule =
  Platform.OS !== "web" &&
  Boolean(
    TurboModuleRegistry.get(
      "NativeRNFBTurboApp"
    )
  );
const isExpoGo = Constants.executionEnvironment === "storeClient";

let firebaseModules = null;
let firebaseInitializationError = null;

if (hasNativeFirebaseModule && !isExpoGo) {
  try {
    const appModule = require(
      "@react-native-firebase/app"
    );
    const authModule = require(
      "@react-native-firebase/auth"
    );
    const firestoreModule = require(
      "@react-native-firebase/firestore"
    );

    const app = appModule.getApps().length > 0
      ? appModule.getApp()
      : Platform.OS === "web"
        ? appModule.initializeApp(
            webFirebaseConfig
          )
        : appModule.getApp();

    firebaseModules = {
      app,
      auth: authModule.getAuth(app),
      db: firestoreModule.getFirestore(app),
      authModule,
      firestoreModule,
    };
  } catch (error) {
    firebaseInitializationError = error;
  }
}

export const app = firebaseModules?.app || null;
export const auth = firebaseModules?.auth || null;
export const db = firebaseModules?.db || null;
export const isFirebaseNativeReady =
  Boolean(firebaseModules);

export function getFirebaseModules() {
  return getDemoFirebaseModules() || getRealFirebaseModules();
}

export function getRealFirebaseModules() {
  if (Platform.OS === "web") {
    throw Object.assign(new Error("Use the PopTree app for account features, or the website's secure account-deletion page."), {
      code: "firebase/native-phone-auth-required",
    });
  }
  if (firebaseModules) {
    return firebaseModules;
  }

  throw Object.assign(
    new Error(
      isExpoGo
        ? "Firebase phone login requires a PopTree development build, not Expo Go."
        : firebaseInitializationError
          ? "Firebase initialization failed. Check this build's native Firebase configuration."
          : "This PopTree build is missing the native Firebase modules. Rebuild and reinstall it."
    ),
    {
      code:
        isExpoGo ? "firebase/expo-go-unsupported"
          : firebaseInitializationError ? "firebase/initialization-failed"
            : "firebase/native-module-unavailable",
      cause: firebaseInitializationError,
    }
  );
}

export function getPhoneAuthModules() {
  if (Platform.OS === "web") {
    throw Object.assign(new Error("Use the PopTree Android app for phone verification."), {
      code: "firebase/native-phone-auth-required",
    });
  }
  return getRealFirebaseModules();
}

export function subscribeToFirebaseAuth(
  callback
) {
  if (!firebaseModules) {
    callback(null);
    return () => {};
  }

  return firebaseModules.authModule
    .onAuthStateChanged(
      firebaseModules.auth,
      callback
    );
}
