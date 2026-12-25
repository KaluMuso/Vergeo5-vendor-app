import AsyncStorage from "@react-native-async-storage/async-storage";
import { rememberedUser } from "./account";
import { OfflineQueue, newUuid } from "./offline-queue";
import { supabase } from "./session";

export const account = rememberedUser(AsyncStorage, async () => (await supabase.auth.getSession()).data.session?.user.id ?? null);
export const offlineQueue = new OfflineQueue(AsyncStorage, Date.now, newUuid, account.current);
