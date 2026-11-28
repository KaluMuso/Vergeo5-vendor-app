import { ApiError } from "./api";
import { isMissingRoute, isSupported, markUnsupported } from "./features";
import type { KeyValueStore } from "./offline-queue";

const KEY = "vendor.device-id.v1";
const PENDING_KEY = "vendor.device-revokes.v1";

/** The API treats a token not seen for 14 days as abandoned, so refresh well inside that. */
export const REFRESH_AFTER_MS = 12 * 60 * 60 * 1000;
export function shouldRefreshRegistration(lastMs: number, nowMs: number): boolean { return nowMs - lastMs >= REFRESH_AFTER_MS; }

export interface DeviceDeps {
  store: KeyValueStore & { removeItem(k: string): Promise<void> };
  register(token: string): Promise<{ id: string }>;
  revoke(id: string): Promise<unknown>;
}

async function readPending(deps: DeviceDeps): Promise<string[]> {
  const raw = await deps.store.getItem(PENDING_KEY);
  try { return raw ? (JSON.parse(raw) as string[]) : []; } catch { return []; }
}
const writePending = (deps: DeviceDeps, ids: string[]) => deps.store.setItem(PENDING_KEY, JSON.stringify(ids));

/** Revokes every device id left over from a sign-out that could not reach the API. Safe to call often. */
export async function flushPendingRevokes(deps: DeviceDeps): Promise<void> {
  const pending = await readPending(deps);
  if (pending.length === 0) return;
  const left: string[] = [];
  for (const id of pending) {
    try { await deps.revoke(id); }
    catch (e) {
      // 404 = already revoked, or it belongs to a different account (nothing this sign-in may do). Both are done.
      // Anything else (offline, server error) stays queued for the next attempt.
      if (!(e instanceof ApiError && (e.status === 404 || e.status === 403))) left.push(id);
    }
  }
  await writePending(deps, left);
}

/** Registers this phone's push token with the API. Quietly does nothing until the API supports it. */
export async function registerDevice(deps: DeviceDeps, token: string | null): Promise<"registered" | "unsupported" | "no-token" | "failed"> {
  if (!token) return "no-token";
  if (!isSupported("devices")) return "unsupported";
  try {
    await flushPendingRevokes(deps);
    const { id } = await deps.register(token);
    await deps.store.setItem(KEY, id);
    return "registered";
  } catch (e) {
    if (e instanceof ApiError && isMissingRoute(e.status, e.code)) { markUnsupported("devices"); return "unsupported"; }
    return "failed";
  }
}

/**
 * Stops pushes to this phone on sign-out. The id is written to the pending list first, so even if the app is killed or
 * offline mid-request the revoke is retried at the next sign-in. Best effort: sign-out is never blocked by it.
 */
export async function unregisterDevice(deps: DeviceDeps): Promise<void> {
  try {
    const id = await deps.store.getItem(KEY);
    if (!id) return;
    const pending = await readPending(deps);
    if (!pending.includes(id)) await writePending(deps, [...pending, id]);
    await deps.store.removeItem(KEY);
    await flushPendingRevokes(deps);
  } catch {
    // Nothing more to do; the id is already in the pending list if we got that far.
  }
}
