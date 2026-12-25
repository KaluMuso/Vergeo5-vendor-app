import { t } from "@/i18n";
import type { OrderDetail, OrderItemSummary } from "./types";

/** The code the web vendor app and the customer see. */
export function orderCode(id: string): string {
  return id.trim().replace(/-/g, "").slice(0, 8).toUpperCase();
}

/** "2 × Shirt (Blue, L)": what to take off the shelf. */
export function itemLine(item: OrderItemSummary): string {
  const options = (item.variant_options ?? []).map((o) => o.value);
  if (item.variant_sku) options.push(item.variant_sku);
  const detail = options.length > 0 ? ` (${options.join(", ")})` : "";
  return `${item.qty} × ${item.title ?? t("order.untitledItem")}${detail}`;
}

/** An unpaid Mobile Money or card order: nothing should be packed yet. */
export function waitingForPayment(order: Pick<OrderDetail, "cod" | "paid" | "status">): boolean {
  return !order.cod && !order.paid && order.status === "placed";
}

/** Same rule as the web: only an open delivery order waits for the call. Pickup and finished orders do not. */
export function awaitingCall(order: Pick<OrderDetail, "cash_phone_confirm_pending" | "fulfilment" | "status">): boolean {
  return Boolean(order.cash_phone_confirm_pending) && order.fulfilment === "delivery" && ["placed", "confirmed", "processing", "ready"].includes(order.status);
}

/** The customer is at the counter: a pickup order that is ready can be handed over with their code. */
export function canCheckPickup(order: Pick<OrderDetail, "fulfilment" | "status">): boolean {
  return order.fulfilment === "pickup" && order.status === "ready";
}

export function paymentKey(order: Pick<OrderDetail, "cod" | "paid">): string | null {
  if (order.cod) return "order.cod";
  return order.paid ? "order.paid" : null;
}
