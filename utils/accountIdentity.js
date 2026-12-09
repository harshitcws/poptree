import { getRealFirebaseModules } from "../firebaseConfig";
import { createPhoneOtpSession } from "./phoneOtpSession";
import { normalizeIndianPhoneNumber } from "./firebaseAuth";
import { getDemoSession } from "./demoSession";

export function createDeletionIdentity() {
  let uid = null;
  let phone = null;
  const otp = createPhoneOtpSession({ getModules: () => {
    const modules = getRealFirebaseModules();
    return { ...modules, authModule: { ...modules.authModule,
      // Reauthenticate the existing user without creating/switching accounts.
      signOut: async () => {},
      signInWithCredential: async (_auth, credential) => {
        const user = modules.auth.currentUser;
        if (!uid || user?.uid !== uid) throw new Error("Your account changed. Start verification again.");
        return modules.authModule.reauthenticateWithCredential(user, credential);
      },
    } };
  } });
  return {
    async send(value) {
      if (getDemoSession()) throw new Error("Demo access cannot delete real accounts. Log out of demo mode first.");
      const { auth } = getRealFirebaseModules();
      const normalized = normalizeIndianPhoneNumber(value);
      if (!auth.currentUser || auth.currentUser.phoneNumber !== normalized) {
        throw new Error("Enter the phone number of the account you are currently logged into.");
      }
      uid = auth.currentUser.uid;
      phone = normalized;
      return otp.request(phone);
    },
    async verify(code) {
      const user = await otp.confirm(code, phone);
      if (user.uid !== uid) throw new Error("The verified account does not match this deletion request.");
      return user.getIdToken(true);
    },
    clear: () => otp.clear(),
  };
}
