import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { api } from "./api";
import { registerDevice, unregisterDevice, type DeviceDeps } from "./device";

const deviceDeps: DeviceDeps = {
  store: AsyncStorage,
  register: (token) => api.registerDevice(token, Platform.OS === "ios" ? "ios" : "android", Constants.expoConfig?.version),
  revoke: (id) => api.revokeDevice(id),
};

export const ORDER_CHANNEL = "new-orders";

/** Loud, high-importance Android channel so new-order alerts ring while the phone is asleep. */
export async function setupAlertChannel(): Promise<void> {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(ORDER_CHANNEL, {
    name: "New orders",
    importance: Notifications.AndroidImportance.MAX,
    sound: "default",
    vibrationPattern: [0, 500, 250, 500, 250, 500],
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    bypassDnd: false,
  });
}

/** Returns an Expo push token, or null if denied / emulator. Backend registration (device_tokens) lands with the API PR. */
export async function registerForPush(): Promise<string | null> {
  if (!Device.isDevice) return null;
  await setupAlertChannel();
  const existing = await Notifications.getPermissionsAsync();
  const status = existing.granted ? existing : await Notifications.requestPermissionsAsync();
  if (!status.granted) return null;
  return (await Notifications.getExpoPushTokenAsync()).data;
}

/** Registers for pushes and tells the API. The API call is skipped (no error) until the server supports it. */
export async function enableAlerts(): Promise<string | null> {
  const token = await registerForPush();
  await registerDevice(deviceDeps, token);
  return token;
}

/** Call before signing out so this phone stops getting the vendor's order alerts. */
export function disableAlerts(): Promise<void> {
  // Never let a slow network hold up sign-out.
  return Promise.race([unregisterDevice(deviceDeps), new Promise<void>((resolve) => setTimeout(resolve, 3000))]);
}
