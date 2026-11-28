import { config } from "./config";
import { assertLiveApiAllowed, isDemoActive } from "./demo/demo-mode";
import { demoRequest } from "./demo/demo-api";
import type { ActionBody, BarcodeListing, VerifyPickupResponse, AnalyticsSummary, Dashboard, ListingSummary, OrderDetail, OrderQueueItem, PayoutBalances, PayoutHistory, QueueStatusFilter, StockContext, VendorActionName, VendorProfile } from "./types";
import type { QueuedAction } from "./offline-queue";

let tokenProvider: () => Promise<string | null> = async () => null;
export function setTokenProvider(fn: () => Promise<string | null>) { tokenProvider = fn; }

async function request<T>(path: string, init: RequestInit & { idempotencyKey?: string } = {}): Promise<T> {
  if (await isDemoActive()) {
    return demoRequest<T>(path, init);
  }
  const token = await tokenProvider();
  const res = await fetch(`${config.apiBaseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.idempotencyKey ? { "Idempotency-Key": init.idempotencyKey } : {}),
    },
  });
  if (!res.ok) {
    let code: string | undefined;
    try { code = ((await res.json()) as { error?: { code?: string } }).error?.code; } catch { /* body is not JSON */ }
    throw new ApiError(res.status, code);
  }
  return (await res.json()) as T;
}

export class ApiError extends Error { constructor(public status: number, public code?: string) { super(`API ${status}`); } }

/** Bypasses the demo adapter; throws if demo mode is on. */
export async function liveVendorFetch(path: string, init?: RequestInit): Promise<Response> {
  await assertLiveApiAllowed();
  const token = await tokenProvider();
  return fetch(`${config.apiBaseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
}

export const api = {
  dashboard: () => request<Dashboard>("/vendor/orders/dashboard"),
  queue: (status: QueueStatusFilter = "needs_action") => request<OrderQueueItem[]>(`/vendor/orders/queue?status=${status}`),
  listings: () => request<ListingSummary[]>("/vendor/listings"),
  listing: (id: string) => request<ListingSummary>(`/vendor/listings/${encodeURIComponent(id)}`),
  setListingPaused: (id: string, paused: boolean) => request<{ listing: ListingSummary }>(`/vendor/listings/${encodeURIComponent(id)}/${paused ? "pause" : "unpause"}`, { method: "POST", body: "{}" }),
  stock: (id: string) => request<StockContext>(`/vendor/listings/${encodeURIComponent(id)}/stock`),
  adjustStock: (id: string, body: { operation_id: string; delta: number; reason: string; sale_unit: string; unit_step_milli: number }) =>
    request<unknown>(`/vendor/listings/${encodeURIComponent(id)}/stock`, { method: "PATCH", body: JSON.stringify(body) }),
  /** Online only: never queued (rate-limited, security sensitive, one-shot). Exactly one of qrToken or orderId+pin. */
  verifyPickup: (input: { qrToken: string } | { orderId: string; pin: string }) =>
    request<VerifyPickupResponse>("/vendor/pickup/verify", { method: "POST", body: JSON.stringify("qrToken" in input ? { qr_token: input.qrToken } : { order_id: input.orderId, pin: input.pin }) }),
  registerDevice: (token: string, platform: "android" | "ios", appVersion?: string) =>
    request<{ id: string; platform: string }>("/vendor/devices", { method: "POST", body: JSON.stringify({ token, platform, app_version: appVersion }) }),
  revokeDevice: (id: string) => request<{ id: string; revoked: boolean }>(`/vendor/devices/${encodeURIComponent(id)}`, { method: "DELETE" }),
  listingByBarcode: (code: string) => request<BarcodeListing>(`/vendor/listings/lookup/barcode/${encodeURIComponent(code)}`),
  payouts: () => request<PayoutBalances>("/vendor/payouts"),
  payoutHistory: () => request<PayoutHistory>("/vendor/payouts/history"),
  profile: () => request<VendorProfile>("/vendor/profile"),
  analyticsSummary: () => request<AnalyticsSummary>("/vendor/analytics/summary"),
  order: (id: string) => request<OrderDetail>(`/vendor/orders/${encodeURIComponent(id)}`),
  act: (id: string, action: VendorActionName, body: ActionBody = {}, idempotencyKey?: string) =>
    request<unknown>(`/vendor/orders/${encodeURIComponent(id)}/${action}`, { method: "POST", body: JSON.stringify(body), idempotencyKey }),
};

/** Maps a queued action to its API call. 4xx (not 408/429) is dropped as unrecoverable; network or 5xx retries. */
export async function sendQueued(a: QueuedAction): Promise<"ok" | "retry" | "drop"> {
  try {
    const op = a.op;
    if (op.type === "order") await api.act(op.orderId, op.action, op.body, a.id);
    else if (op.type === "listing") await api.setListingPaused(op.listingId, op.action === "pause");
    else await api.adjustStock(op.listingId, { operation_id: a.id, delta: op.delta, reason: op.reason, sale_unit: op.saleUnit, unit_step_milli: op.unitStepMilli });
    return "ok";
  } catch (e) {
    if (e instanceof ApiError) return e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429 ? "drop" : "retry";
    return "retry";
  }
}
