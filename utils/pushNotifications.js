import { Platform } from "react-native";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { fetch } from "expo/fetch";
import { getRealFirebaseModules } from "../firebaseConfig";
import { POPWOOD_API_BASE_URL } from "./popwoodApi";

const apiBase = POPWOOD_API_BASE_URL.replace(/\/+$/, "");

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function postPushRequest(user, route, body) {
  const token = await user.getIdToken();
  const response = await fetch(`${apiBase}/wp-json/popwood/v1/push/${route}`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result?.success === false) {
    throw new Error(result?.message || "Push notification service is unavailable.");
  }
  return result;
}

export async function registerPushTokenForUser(user) {
  if (!user?.uid || !Device.isDevice || Platform.OS === "web") return null;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "PopTree notifications",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#14532d",
    });
  }

  let permissions = await Notifications.getPermissionsAsync();
  if (permissions.status !== "granted") {
    permissions = await Notifications.requestPermissionsAsync();
  }
  if (permissions.status !== "granted") return null;

  let token;
  if (Platform.OS === "android") {
    // Use native FCM on Android so Expo account credentials are not required.
    token = (await Notifications.getDevicePushTokenAsync()).data;
  } else {
    const projectId = Constants.easConfig?.projectId || Constants.expoConfig?.extra?.eas?.projectId;
    if (!projectId) throw new Error("Expo project ID is missing from the app configuration.");
    token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  }
  if (typeof token !== "string" || !token) throw new Error("The device did not return a push token.");
  return registerDevicePushTokenForUser(user, token);
}

export async function registerDevicePushTokenForUser(user, token) {
  if (!user?.uid || typeof token !== "string" || !token || Platform.OS === "web") return null;
  await postPushRequest(user, "register", {
    token,
    platform: Platform.OS,
    provider: Platform.OS === "android" ? "fcm" : "expo",
  });
  return token;
}

export async function notifyPushEvent(event, id) {
  if (!id || !["tree-listing", "bid"].includes(event)) return false;
  const { auth } = getRealFirebaseModules();
  const user = auth.currentUser;
  if (!user) return false;
  await postPushRequest(user, event, event === "bid" ? { bidId: id } : { listingId: id });
  return true;
}
