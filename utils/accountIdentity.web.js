import { getApps, initializeApp } from "firebase/app";
import { browserSessionPersistence, deleteUser, getAdditionalUserInfo, getAuth,
  RecaptchaVerifier, setPersistence, signInWithPhoneNumber, signOut } from "firebase/auth";
import config from "../google-services.json";
import { normalizeIndianPhoneNumber } from "./firebaseAuth";

// Use the mobile app's Firebase project, not the legacy website preview project.
function deletionAuth() {
  const name = "poptree-account-deletion";
  const projectId = config.project_info.project_id;
  const client = config.client.find((item) => item.client_info.android_client_info.package_name === "com.cws.popwoodai");
  const app = getApps().find((item) => item.name === name) || initializeApp({
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_WEB_API_KEY || client.api_key[0].current_key,
    projectId, authDomain: `${projectId}.firebaseapp.com`,
  }, name);
  return getAuth(app);
}

export function createDeletionIdentity() {
  let verifier;
  let confirmation;
  let auth;
  let generation = 0;
  return {
    async send(value) {
      const phone = normalizeIndianPhoneNumber(value);
      if (phone === "+919999999999") throw new Error("Demo credentials cannot request account deletion.");
      auth = deletionAuth();
      const attempt = ++generation;
      confirmation = null;
      await setPersistence(auth, browserSessionPersistence);
      await signOut(auth);
      if (attempt !== generation) throw new Error("Verification cancelled. Please start again.");
      verifier?.clear();
      verifier = new RecaptchaVerifier(auth, "deletion-recaptcha", { size: "normal" });
      try {
        const result = await signInWithPhoneNumber(auth, phone, verifier);
        if (attempt !== generation) throw new Error("Verification cancelled. Please start again.");
        confirmation = result;
      } catch (error) {
        verifier?.clear();
        throw error;
      }
    },
    async verify(code) {
      if (!confirmation || !/^\d{6}$/.test(code)) throw new Error("Enter the 6-digit SMS code.");
      const attempt = generation;
      const result = await confirmation.confirm(code);
      if (getAdditionalUserInfo(result)?.isNewUser) {
        await deleteUser(result.user);
        throw new Error("No existing PopTree account was found for this number. No deletion request was created.");
      }
      if (attempt !== generation) {
        await signOut(auth);
        throw new Error("Verification cancelled. Please start again.");
      }
      return result.user.getIdToken(true);
    },
    clear() {
      generation++;
      confirmation = null;
      verifier?.clear();
      if (auth) signOut(auth).catch(() => {});
    },
  };
}
