import AsyncStorage from "@react-native-async-storage/async-storage";
import { OfflineQueue } from "./offline-queue";
export const offlineQueue = new OfflineQueue(AsyncStorage);
