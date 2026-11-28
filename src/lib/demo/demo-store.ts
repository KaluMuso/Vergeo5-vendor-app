import AsyncStorage from "@react-native-async-storage/async-storage";

import { DEMO_NAMESPACE_PREFIX } from "./constants";

export async function resetDemoState(): Promise<void> {
  const keys = await AsyncStorage.getAllKeys();
  const demoKeys = keys.filter((key) => key.startsWith(DEMO_NAMESPACE_PREFIX));
  if (demoKeys.length > 0) {
    await AsyncStorage.multiRemove(demoKeys);
  }
}