import { config } from "./config";
import type { ActionBody, OrderDetail, OrderQueueItem, VendorActionName } from "./types";
import type { QueuedAction } from "./offline-queue";

let tokenProvider: () => Promise<string | null> = async () => null;
export function setTokenProvider(fn: () => Promise<string | null>) { tokenProvider = fn; }

async function request<T>(path: string, init: RequestInit & { idempotencyKey?: string } = {}): Promise<T> {
  const token = await tokenProvider();
  const res = await fetch(`${config.apiBaseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.idempotencyKey ? { "Idempotency-Key": init.idempotencyKey } : {}),
    },
  });
  if (!res.ok) throw new ApiError(res.status);
  return (await res.json()) as T;
}

export class ApiError extends Error { constructor(public status: number) { super(`API ${status}`); } }

export const api = {
  queue: () => request<OrderQueueItem[]>("/vendor/orders/queue"),
  order: (id: string) => request<OrderDetail>(`/vendor/orders/${encodeURIComponent(id)}`),
  act: (id: string, action: VendorActionName, body: ActionBody = {}, idempotencyKey?: string) =>
    request<unknown>(`/vendor/orders/${encodeURIComponent(id)}/${action}`, { method: "POST", body: JSON.stringify(body), idempotencyKey }),
};

/** Maps a queued action to an API call. 4xx (not 408/429) is dropped as unrecoverable; network or 5xx retries. */
export async function sendQueued(a: QueuedAction): Promise<"ok" | "retry" | "drop"> {
  try { await api.act(a.orderId, a.action, a.body, a.id); return "ok"; }
  catch (e) {
    if (e instanceof ApiError) return e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429 ? "drop" : "retry";
    return "retry";
  }
}
