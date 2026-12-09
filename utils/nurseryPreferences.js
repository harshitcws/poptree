import AsyncStorage from "@react-native-async-storage/async-storage";
import { getFirebaseModules } from "../firebaseConfig";

const DEFAULTS = Object.freeze({ notifications: true, darkMode: false, language: "English" });

function storageKey() {
  const uid = getFirebaseModules().auth?.currentUser?.uid;
  return uid ? `poptree.nursery.settings.${uid}` : "poptree.nursery.settings";
}

export async function getNurseryPreferences() {
  try {
    const value = await AsyncStorage.getItem(storageKey());
    return value ? { ...DEFAULTS, ...JSON.parse(value) } : { ...DEFAULTS };
  } catch {
    return { ...DEFAULTS };
  }
}

export async function saveNurseryPreference(name, value) {
  const current = await getNurseryPreferences();
  const next = { ...current, [name]: value };
  await AsyncStorage.setItem(storageKey(), JSON.stringify(next));
  return next;
}
