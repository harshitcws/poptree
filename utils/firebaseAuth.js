import { roles } from "../data/roles";
import {
  getFirebaseModules,
  getRealFirebaseModules,
} from "../firebaseConfig";
import { createMsg91PhoneOtpSession, getMsg91OtpLength } from "./msg91PhoneOtpSession";

const phoneOtpSession = createMsg91PhoneOtpSession();

const FIREBASE_ERROR_MESSAGES = {
  "firebase/native-module-unavailable":
    "This build is missing native Firebase. Install a new PopTree development or release build; reloading JavaScript cannot add native modules.",
  "firebase/expo-go-unsupported":
    "Firebase phone login is not supported in Expo Go. Open the PopTree development build or install the PopTree APK.",
  "firebase/initialization-failed":
    "Firebase could not initialize. Check this build's Firebase configuration and rebuild the app.",
  "auth/billing-not-enabled":
    "Real SMS verification requires billing to be enabled for the Firebase project. Contact support or use a configured Firebase test number.",
  "auth/missing-activity-for-recaptcha":
    "Reopen the app and retry phone verification so the security check can open.",
  "auth/web-context-cancelled":
    "The security check was closed. Please request an OTP again and complete the check.",
  "auth/verification-timeout":
    "The security check or network request timed out. Check your connection and request an OTP again.",
  "auth/app-not-authorized":
    "This app is not authorized for Firebase phone login. Check the Android Firebase configuration and SHA fingerprints.",
  "auth/invalid-app-credential":
    "Firebase could not verify this app. Check this build's SHA-1/SHA-256 fingerprints and Firebase API key restrictions.",
  "auth/missing-client-identifier":
    "Firebase could not verify this device. Check the app signing fingerprints and complete the browser security check.",
  "auth/unauthorized-domain":
    "The Firebase security-check domain is not authorized. Contact support to check the Firebase configuration.",
  "auth/invalid-cert-hash":
    "This build's signing certificate is not registered with Firebase. Register its SHA-1 and SHA-256 fingerprints.",
  "auth/invalid-phone-number":
    "Enter a valid Indian mobile number.",
  "auth/invalid-verification-code":
    "The OTP is incorrect. Check the code and try again.",
  "auth/missing-verification-code":
    `Enter the complete ${getMsg91OtpLength()}-digit verification code.`,
  "auth/msg91-not-configured":
    "MSG91 phone verification is not configured yet. Please contact PopTree support.",
  "auth/captcha-check-failed":
    "Firebase could not verify this device. Please try again.",
  "auth/missing-phone-number":
    "Enter your mobile number.",
  "auth/network-request-failed":
    "Unable to connect. Check your internet connection and try again.",
  "auth/operation-not-allowed":
    "Phone-number login is not enabled in Firebase Authentication.",
  "auth/quota-exceeded":
    "The SMS limit has been reached. Please try again later.",
  "auth/session-expired":
    "This OTP has expired. Request a new code.",
  "auth/too-many-requests":
    "Too many attempts were made. Please wait before trying again.",
  "auth/code-expired":
    "This OTP has expired. Request a new code.",
  "firestore/permission-denied":
    "Firebase denied this action. Check the deployed Firestore rules and your selected role.",
  "firestore/unavailable":
    "The profile service is temporarily unavailable. Please try again.",
  "firestore/deadline-exceeded":
    "The profile request timed out. Check your connection and try again.",
  "firestore/resource-exhausted":
    "The profile service is busy. Please try again shortly.",
};

export function getFirebaseErrorMessage(error) {
  if (error?.code && FIREBASE_ERROR_MESSAGES[error.code]) {
    return FIREBASE_ERROR_MESSAGES[error.code];
  }

  return error?.message || "Something went wrong. Please try again.";
}

export function normalizeIndianPhoneNumber(value) {
  const digits = String(value || "").replace(/\D/g, "");
  const nationalNumber =
    digits.length === 12 && digits.startsWith("91")
      ? digits.slice(2)
      : digits;

  if (!/^[6-9]\d{9}$/.test(nationalNumber)) {
    throw Object.assign(
      new Error("Enter a valid 10-digit Indian mobile number."),
      { code: "auth/invalid-phone-number" }
    );
  }

  return `+91${nationalNumber}`;
}

export function validateOtp(code) {
  return new RegExp(`^\\d{${getMsg91OtpLength()}}$`).test(String(code || "").trim());
}

export function getPhoneOtpLength() { return getMsg91OtpLength(); }

export function requestPhoneOtp(phoneNumber, options) {
  return phoneOtpSession.request(normalizeIndianPhoneNumber(phoneNumber), options);
}

export function getPhoneOtpState() {
  return phoneOtpSession.getState();
}

export function subscribeToPhoneOtp(callback) {
  return phoneOtpSession.subscribe(callback);
}

export function hasPendingPhoneConfirmation(phoneNumber) {
  const state = getPhoneOtpState();
  return state.canVerify && (!phoneNumber || state.phoneNumber === phoneNumber);
}

export function clearPendingPhoneConfirmation() {
  phoneOtpSession.clear();
}

export function confirmPhoneOtp(code, phoneNumber) {
  return phoneOtpSession.confirm(code, normalizeIndianPhoneNumber(phoneNumber));
}

export function getAllowedRole(roleName) {
  return roles.find((role) => role.name === roleName) || null;
}

export async function getUserProfile(uid) {
  if (!uid) {
    return null;
  }

  const {
    db,
    firestoreModule,
  } = getFirebaseModules();
  const snapshot = await firestoreModule.getDoc(
    firestoreModule.doc(db, "users", uid)
  );

  return snapshot.exists() ? snapshot.data() : null;
}

function assertVerifiedUser(user) {
  const { auth } = getRealFirebaseModules();
  if (!user?.uid || !user.phoneNumber || auth.currentUser?.uid !== user.uid ||
      auth.currentUser?.phoneNumber !== user.phoneNumber) {
    throw new Error("A verified Firebase phone session is required.");
  }
}

export async function completeVerifiedLogin(user, roleName) {
  assertVerifiedUser(user);

  const role = getAllowedRole(roleName);
  if (!role) {
    throw new Error("Select a valid user role.");
  }

  const profile = await getUserProfile(user.uid);
  if (!profile?.profileComplete) {
    return null;
  }

  if (profile.status !== "active") throw new Error("This account is not active. Contact support if you have requested account deletion.");

  if (profile.phoneNumber !== user.phoneNumber) {
    throw new Error(
      "The verified phone number does not match this profile."
    );
  }

  const {
    db,
    firestoreModule,
  } = getFirebaseModules();

  assertVerifiedUser(user);
  await firestoreModule.setDoc(
    firestoreModule.doc(db, "users", user.uid),
    {
      selectedRole: role.name,
      roleScreen: role.screen,
      lastLoginAt:
        firestoreModule.serverTimestamp(),
      updatedAt:
        firestoreModule.serverTimestamp(),
    },
    { merge: true }
  );

  return role.screen;
}

export async function saveVerifiedUserProfile({
  user,
  roleName,
  displayName,
  organizationName,
  locality,
  district,
}) {
  assertVerifiedUser(user);

  const role = getAllowedRole(roleName);
  if (!role) {
    throw new Error("Select a valid user role.");
  }

  const cleanDisplayName = String(displayName || "").trim();
  const cleanOrganizationName = String(
    organizationName || ""
  ).trim();
  const cleanLocality = String(locality || "").trim();
  const cleanDistrict = String(district || "").trim();

  if (
    cleanDisplayName.length < 2 ||
    cleanDisplayName.length > 100
  ) {
    throw new Error(
      "Enter an account holder name between 2 and 100 characters."
    );
  }

  if (
    role.name !== "Farmer" &&
    cleanOrganizationName.length < 2
  ) {
    throw new Error("Enter the business or organization name.");
  }

  if (cleanOrganizationName.length > 120) {
    throw new Error(
      "The business or organization name must be 120 characters or fewer."
    );
  }

  if (
    cleanLocality.length < 2 ||
    cleanLocality.length > 100 ||
    cleanDistrict.length < 2 ||
    cleanDistrict.length > 100
  ) {
    throw new Error(
      "Enter a valid locality and district between 2 and 100 characters."
    );
  }

  const existingProfile = await getUserProfile(user.uid);
  const {
    db,
    firestoreModule,
  } = getFirebaseModules();
  const timestampFields = existingProfile
    ? {}
    : {
        createdAt:
          firestoreModule.serverTimestamp(),
      };

  assertVerifiedUser(user);
  await firestoreModule.setDoc(
    firestoreModule.doc(db, "users", user.uid),
    {
      uid: user.uid,
      phoneNumber: user.phoneNumber,
      phoneVerified: true,
      authProvider: "phone",
      selectedRole: role.name,
      roleScreen: role.screen,
      displayName: cleanDisplayName,
      organizationName: cleanOrganizationName,
      locality: cleanLocality,
      district: cleanDistrict,
      profileComplete: true,
      status: "active",
      ...timestampFields,
      lastLoginAt:
        firestoreModule.serverTimestamp(),
      updatedAt:
        firestoreModule.serverTimestamp(),
    },
    { merge: Boolean(existingProfile) }
  );

  return role.screen;
}
