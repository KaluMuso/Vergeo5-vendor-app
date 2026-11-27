import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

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
