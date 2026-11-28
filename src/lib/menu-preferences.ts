import AsyncStorage from "@react-native-async-storage/async-storage";

const SHOW_ALL_KEY = "vendor:settings:show_all_menu_items";

export async function loadShowAllMenuItems(): Promise<boolean> {
  const raw = await AsyncStorage.getItem(SHOW_ALL_KEY);
  return raw === "1";
}

export async function saveShowAllMenuItems(value: boolean): Promise<void> {
  await AsyncStorage.setItem(SHOW_ALL_KEY, value ? "1" : "0");
}