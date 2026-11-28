import AsyncStorage from "@react-native-async-storage/async-storage";

import { DEMO_ACTIVE_KEY, DEMO_NAMESPACE_PREFIX } from "./constants";
import { resetDemoState } from "./demo-store";

export class LiveApiInDemoModeError extends Error {
  constructor() {
    super("Live API is disabled in demo mode");
    this.name = "LiveApiInDemoModeError";
  }
}

export async function isDemoActive(): Promise<boolean> {
  return (await AsyncStorage.getItem(DEMO_ACTIVE_KEY)) === "1";
}

export async function enterDemoMode(): Promise<void> {
  await resetDemoState();
  await AsyncStorage.setItem(DEMO_ACTIVE_KEY, "1");
}

export async function exitDemoMode(): Promise<void> {
  const keys = await AsyncStorage.getAllKeys();
  const demoKeys = keys.filter((key) => key.startsWith(DEMO_NAMESPACE_PREFIX) || key === DEMO_ACTIVE_KEY);
  if (demoKeys.length > 0) {
    await AsyncStorage.multiRemove(demoKeys);
  }
}

export async function assertLiveApiAllowed(): Promise<void> {
  if (await isDemoActive()) {
    throw new LiveApiInDemoModeError();
  }
}