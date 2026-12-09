import AsyncStorage from "@react-native-async-storage/async-storage";

import { roles } from "../data/roles";
import {
  auth,
  getFirebaseModules,
  getRealFirebaseModules,
} from "../firebaseConfig";
import {
  clearPendingPhoneConfirmation,
  getUserProfile,
} from "./firebaseAuth";
import { clearDemoSession, getDemoSession } from "./demoSession";

export const SELECTED_ROLE_KEY = "popwood:selectedRole";
export const SELECTED_ROLE_SCREEN_KEY =
  "popwood:selectedRoleScreen";

const SESSION_STORAGE_KEYS = [
  SELECTED_ROLE_KEY,
  SELECTED_ROLE_SCREEN_KEY,
];

export function getRoleByName(roleName) {
  return roles.find((role) => role.name === roleName);
}

export function getRoleScreen(roleName) {
  const role = getRoleByName(roleName);
  return role?.screen || null;
}

export async function getSavedRoleScreen() {
  const demo = getDemoSession();
  if (demo) return demo.screen;
  const user = auth?.currentUser;

  if (!user) {
    return null;
  }

  const profile = await getUserProfile(user.uid);
  const role = getRoleByName(profile?.selectedRole);

  if (
    !profile?.profileComplete || profile.status !== "active" ||
    profile?.phoneNumber !== user.phoneNumber ||
    !role ||
    profile?.roleScreen !== role.screen
  ) {
    return null;
  }

  await AsyncStorage.multiSet([
    [SELECTED_ROLE_KEY, role.name],
    [SELECTED_ROLE_SCREEN_KEY, role.screen],
  ]);

  return role.screen;
}

export async function clearSelectedRole() {
  await AsyncStorage.multiRemove(SESSION_STORAGE_KEYS);
}

export async function clearAuthSession() {
  clearDemoSession();
  clearPendingPhoneConfirmation();

  try {
    if (auth?.currentUser) {
      const { authModule } = getRealFirebaseModules();
      await authModule.signOut(auth);
    }
  } finally {
    await clearSelectedRole();
  }
}

export async function logoutAndRedirectToRoleSelection(
  navigation
) {
  try {
    await clearAuthSession();
  } finally {
    navigation.reset({
      index: 0,
      routes: [{ name: "RoleSelection" }],
    });
  }
}

export async function saveSelectedRole(roleName) {
  const role = getRoleByName(roleName);

  if (!role) {
    return null;
  }

  await AsyncStorage.multiSet([
    [SELECTED_ROLE_KEY, role.name],
    [SELECTED_ROLE_SCREEN_KEY, role.screen],
  ]);

  return role.screen;
}
