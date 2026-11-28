import { ApiError } from "./api";
import { isMissingRoute, isSupported, markUnsupported } from "./features";
import type { KeyValueStore } from "./offline-queue";

const KEY = "vendor.device-id.v1";

export interface DeviceDeps {
  store: KeyValueStore & { removeItem(k: string): Promise<void> };
  register(token: string): Promise<{ id: string }>;
  revoke(id: string): Promise<unknown>;
}

/** Registers this phone's push token with the API. Quietly does nothing until the API supports it. */
export async function registerDevice(deps: DeviceDeps, token: string | null): Promise<"registered" | "unsupported" | "no-token" | "failed"> {
  if (!token) return "no-token";
  if (!isSupported("devices")) return "unsupported";
  try {
    const { id } = await deps.register(token);
    await deps.store.setItem(KEY, id);
    return "registered";
  } catch (e) {
    if (e instanceof ApiError && isMissingRoute(e.status, e.code)) { markUnsupported("devices"); return "unsupported"; }
    return "failed";
  }
}

/** Stops pushes to this phone on sign-out. Best effort: signing out must never be blocked by it. */
export async function unregisterDevice(deps: DeviceDeps): Promise<void> {
  try {
    const id = await deps.store.getItem(KEY);
    if (!id) return;
    await deps.revoke(id);
    await deps.store.removeItem(KEY);
  } catch (e) {
    // A 404 means it is already gone; anything else (offline) is left for the next sign-in to overwrite.
    if (e instanceof ApiError && e.status === 404) await deps.store.removeItem(KEY).catch(() => undefined);
  }
}
