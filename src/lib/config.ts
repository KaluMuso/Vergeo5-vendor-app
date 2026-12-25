import Constants from "expo-constants";

const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, string | undefined>;
export const config = {
  apiBaseUrl: extra.apiBaseUrl ?? "https://api.vergeo5.com",
  vendorWebUrl: extra.vendorWebUrl ?? "https://vendor.vergeo5.com",
  webUrl: extra.webUrl ?? "https://vergeo5.com",
  supabaseUrl: extra.supabaseUrl ?? "",
  supabaseAnonKey: extra.supabaseAnonKey ?? "",
};
