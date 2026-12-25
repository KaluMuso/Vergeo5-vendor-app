import AsyncStorage from "@react-native-async-storage/async-storage";
import { OfflineQueue, newUuid } from "./offline-queue";
import { supabase } from "./session";

export const offlineQueue = new OfflineQueue(AsyncStorage, Date.now, newUuid, async () => (await supabase.auth.getSession()).data.session?.user.id ?? null);
