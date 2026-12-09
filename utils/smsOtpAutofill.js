import { NativeEventEmitter, NativeModules, Platform } from "react-native";

const nativeModule = Platform.OS === "android" ? NativeModules.SmsOtpAutofill : null;
const emitter = nativeModule ? new NativeEventEmitter(nativeModule) : null;
const subscribers = new Set();
let pendingCode = "";
let eventSubscription = null;

function codeFromMessage(message, expectedLength) {
  const runs = String(message || "").match(/\d+/g) || [];
  return runs.find((part) => part.length === expectedLength)
    || runs.find((part) => part.length >= 4 && part.length <= 8)
    || "";
}

function ensureEventSubscription() {
  if (!emitter || eventSubscription) return;
  eventSubscription = emitter.addListener("SmsOtpAutofillReceived", ({ message }) => {
    const code = codeFromMessage(message, Math.max(...Array.from(subscribers, (item) => item.length), 4));
    if (!code) return;
    pendingCode = code;
    subscribers.forEach(({ callback, length }) => {
      if (code.length === length || code.length >= 4) callback(code.slice(0, length));
    });
  });
}

export async function startSmsOtpAutofill() {
  if (!nativeModule) return false;
  ensureEventSubscription();
  try {
    await nativeModule.startListening();
    return true;
  } catch {
    return false;
  }
}

export function subscribeToSmsOtp(callback, length) {
  if (!emitter) return () => {};
  ensureEventSubscription();
  const subscriber = { callback, length };
  subscribers.add(subscriber);
  if (pendingCode && pendingCode.length >= 4) callback(pendingCode.slice(0, length));
  return () => subscribers.delete(subscriber);
}

export function clearCapturedSmsOtp() {
  pendingCode = "";
}

