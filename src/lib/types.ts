/** Mirrors services/api vendor_order_queue.py and vendor_orders.py. Replace with @vergeo/types once published. */
export type VendorActionName = "confirm" | "reject" | "pack" | "ship" | "ready-for-collection" | "ready-for-pickup";

export interface OrderQueueItem {
  id: string; status: string; fulfilment: string; total_ngwee: number; item_count: number;
  preview_title: string; created_at: string; available_actions: VendorActionName[]; urgency: number;
}
export interface OrderItemSummary { id: string; title: string; qty: number; unit_price_ngwee: number; }
export interface OrderDetail {
  id: string; status: string; fulfilment: string; cod: boolean; paid: boolean; delivery_fee_ngwee: number;
  created_at: string; items: OrderItemSummary[]; available_actions: VendorActionName[];
}
export interface ActionBody { reason?: string; tracking_note?: string }
