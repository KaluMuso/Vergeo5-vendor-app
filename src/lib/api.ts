import { config } from "./config";
import type { BusinessesResponse, ActionBody, BarcodeListing, VerifyPickupResponse, AnalyticsSummary, Dashboard, ListingSummary, OrderDetail, OrderQueueItem, PayoutBalances, PayoutHistory, QueueStatusFilter, StockContext, VendorActionName, VendorProfile } from "./types";
import type { QueuedAction, SendResult } from "./offline-queue";
import { actionPath } from "./order-actions";

let tokenProvider: () => Promise<string | null> = async () => null;
export function setTokenProvider(fn: () => Promise<string | null>) { tokenProvider = fn; }

let branchProvider: () => Promise<string> = async () => "primary";
export function setBranchProvider(fn: () => Promise<string>) { branchProvider = fn; }

/** A stalled connection must not hang for ever: it would block every later send. */
export const REQUEST_TIMEOUT_MS = 25_000;

async function request<T>(path: string, init: RequestInit & { idempotencyKey?: string; branch?: string } = {}): Promise<T> {
  const token = await tokenProvider();
  const branch = init.branch ?? (await branchProvider());
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(`${config.apiBaseUrl}${path}`, {
      ...init,
      signal: abort.signal,
      headers: {
        "Content-Type": "application/json",
        // An owner with more than one shop must say which.
        "X-Vendor-Branch": branch,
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
  } finally {
    clearTimeout(timer);
  }
}

export class ApiError extends Error { constructor(public status: number, public code?: string) { super(`API ${status}`); } }

export const api = {
  businesses: () => request<BusinessesResponse>("/vendor/businesses"),
  dashboard: () => request<Dashboard>("/vendor/orders/dashboard"),
  queue: (status: QueueStatusFilter = "needs_action") => request<OrderQueueItem[]>(`/vendor/orders/queue?status=${status}`),
  listings: () => request<ListingSummary[]>("/vendor/listings"),
  listing: (id: string) => request<ListingSummary>(`/vendor/listings/${encodeURIComponent(id)}`),
  setListingPaused: (id: string, paused: boolean, branch?: string) => request<{ listing: ListingSummary }>(`/vendor/listings/${encodeURIComponent(id)}/${paused ? "pause" : "unpause"}`, { method: "POST", body: "{}", branch }),
  stock: (id: string) => request<StockContext>(`/vendor/listings/${encodeURIComponent(id)}/stock`),
  adjustStock: (id: string, body: { operation_id: string; location_id?: string | null; delta: number; reason: string; sale_unit: string; unit_step_milli: number }, branch?: string) =>
    request<unknown>(`/vendor/listings/${encodeURIComponent(id)}/stock`, { method: "PATCH", body: JSON.stringify(body), branch }),
  /** Online only: never queued (rate-limited, security sensitive, one-shot). Exactly one of qrToken or orderId+pin. */
  verifyPickup: (input: { qrToken: string } | { orderId: string; pin: string }) =>
    request<VerifyPickupResponse>("/vendor/pickup/verify", { method: "POST", body: JSON.stringify("qrToken" in input ? { qr_token: input.qrToken } : { order_id: input.orderId, pin: input.pin }) }),
  registerDevice: (token: string, platform: "android" | "ios", appVersion?: string) =>
    // The phone is registered to the main shop whichever is picked, so sign-out always finds it again.
    request<{ id: string; platform: string }>("/vendor/devices", { method: "POST", body: JSON.stringify({ token, platform, app_version: appVersion }), branch: "primary" }),
  revokeDevice: (id: string) => request<{ id: string; revoked: boolean }>(`/vendor/devices/${encodeURIComponent(id)}`, { method: "DELETE", branch: "primary" }),
  listingByBarcode: (code: string) => request<BarcodeListing>(`/vendor/listings/lookup/barcode/${encodeURIComponent(code)}`),
  payouts: () => request<PayoutBalances>("/vendor/payouts"),
  payoutHistory: () => request<PayoutHistory>("/vendor/payouts/history"),
  profile: () => request<VendorProfile>("/vendor/profile"),
  analyticsSummary: () => request<AnalyticsSummary>("/vendor/analytics/summary"),
  order: (id: string) => request<OrderDetail>(`/vendor/orders/${encodeURIComponent(id)}`),
  act: (id: string, action: VendorActionName, body: ActionBody = {}, idempotencyKey?: string, branch?: string) =>
    request<unknown>(`/vendor/orders/${encodeURIComponent(id)}/${actionPath(action)}`, { method: "POST", body: JSON.stringify(body), idempotencyKey, branch }),
};

/** The server said no and always will. An ended sign-in, a timeout or "too many requests" can be tried again. */
export function isRefusal(e: unknown): boolean {
  return e instanceof ApiError && e.status >= 400 && e.status < 500 && ![401, 408, 429].includes(e.status);
}

/** Maps a queued action to its API call. A 4xx refusal is kept for the shop to see; an ended sign-in, 408, 429, network or 5xx retries. */
export async function sendQueued(a: QueuedAction): Promise<SendResult> {
  try {
    const op = a.op;
    // Send for the shop it was made in, whichever is picked now. Older items were all for the main shop.
    const branch = a.branch ?? "primary";
    if (op.type === "order") await api.act(op.orderId, op.action, op.body, a.id, branch);
    else if (op.type === "listing") await api.setListingPaused(op.listingId, op.action === "pause", branch);
    else await api.adjustStock(op.listingId, { operation_id: a.id, ...(op.locationId ? { location_id: op.locationId } : {}), delta: op.delta, reason: op.reason, sale_unit: op.saleUnit, unit_step_milli: op.unitStepMilli }, branch);
    return "ok";
  } catch (e) {
    return isRefusal(e) ? "refused" : "retry";
  }
}
