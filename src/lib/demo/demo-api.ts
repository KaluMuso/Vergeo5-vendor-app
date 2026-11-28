import type { OrderDetail } from "@/lib/types";

import {
  demoAnalytics,
  demoDashboard,
  demoPayouts,
  demoProfile,
  DEMO_LISTINGS,
  DEMO_ORDERS,
} from "./demo-data";

/** Local adapter — satisfies the same paths as `api` without network I/O. */
export async function demoRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const method = init?.method?.toUpperCase() ?? "GET";
  if (path === "/vendor/orders/dashboard") {
    return demoDashboard() as T;
  }
  if (path.startsWith("/vendor/orders/queue")) {
    return DEMO_ORDERS as T;
  }
  if (path === "/vendor/listings") {
    return DEMO_LISTINGS as T;
  }
  if (path === "/vendor/payouts") {
    return demoPayouts() as T;
  }
  if (path === "/vendor/profile") {
    return demoProfile() as T;
  }
  if (path === "/vendor/analytics/summary") {
    return demoAnalytics() as T;
  }
  if (method === "GET" && path.startsWith("/vendor/orders/")) {
    const id = decodeURIComponent(path.split("/")[3] ?? "");
    const row = DEMO_ORDERS.find((order) => order.id === id) ?? DEMO_ORDERS[0]!;
    const detail: OrderDetail = {
      id: row.id,
      status: row.status,
      fulfilment: row.fulfilment,
      cod: false,
      paid: true,
      delivery_fee_ngwee: 0,
      created_at: row.created_at,
      items: [
        { id: "demo-item-1", title: row.preview_title, qty: row.item_count, unit_price_ngwee: row.total_ngwee },
      ],
      available_actions: row.available_actions,
    };
    return detail as T;
  }
  if (method === "POST" && path.includes("/vendor/listings/")) {
    return { listing: DEMO_LISTINGS[0] } as T;
  }
  throw new Error(`Demo adapter has no handler for ${method} ${path}`);
}

export type DemoQueuedResult = "ok";

export async function demoSendQueued(): Promise<DemoQueuedResult> {
  return "ok";
}