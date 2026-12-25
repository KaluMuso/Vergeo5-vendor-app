import { createClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";
import { config } from "./config";
import { setTokenProvider } from "./api";
import { timedFetch } from "./timed-fetch";

const storage = {
  getItem: (k: string) => SecureStore.getItemAsync(k),
  setItem: (k: string, v: string) => SecureStore.setItemAsync(k, v),
  removeItem: (k: string) => SecureStore.deleteItemAsync(k),
};

export const supabase = createClient(config.supabaseUrl || "http://localhost", config.supabaseAnonKey || "anon", {
  auth: { storage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
  global: { fetch: timedFetch },
});

setTokenProvider(async () => (await supabase.auth.getSession()).data.session?.access_token ?? null);
