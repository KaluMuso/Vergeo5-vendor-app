/** Mirrors services/api vendor_order_queue.py and vendor_orders.py. Replace with @vergeo/types once published. */
export type VendorActionName = "confirm" | "reject" | "pack" | "ship" | "ready_for_collection" | "ready_for_pickup";

export interface OrderQueueItem {
  id: string; status: string; fulfilment: string; total_ngwee: number; item_count: number;
  preview_title: string; created_at: string; available_actions: VendorActionName[]; urgency: number;
}
export interface OrderItemSummary {
  id: string; title: string | null; qty: number; unit_price_ngwee: number;
  variant_options?: { group: string; value: string }[]; variant_sku?: string | null;
}
export interface OrderDetail {
  id: string; status: string; fulfilment: string; cod: boolean; paid: boolean; delivery_fee_ngwee: number;
  created_at: string; items: OrderItemSummary[]; available_actions: VendorActionName[];
  /** Cash orders only. */
  customer_phone?: string | null;
  /** Cash order still waiting for the Convergeo phone call: it cannot be marked sent. */
  cash_phone_confirm_pending?: boolean;
}
export interface ActionBody { reason?: string; tracking_note?: string }

export type QueueStatusFilter = "all" | "needs_action" | "placed" | "confirmed" | "processing" | "ready" | "shipped" | "delivered" | "completed" | "cancelled";
/** GET /vendor/orders/dashboard (vendor_order_queue.py). */
export interface Dashboard { takings_ngwee: number; takings_date: string; needs_action: OrderQueueItem[]; queue_counts: Record<string, number>; archetype?: string | null; business_archetype?: string | null }
/** GET /vendor/listings (vendor_listings_manage.py ListingSummary, fields the app uses). */
export interface ListingSummary {
  id: string; title: string; price_ngwee: number; status: string; stock_mode: string; stock_qty: number | null;
  sale_unit: string; unit_step_milli: number; images: { url?: string }[];
  /** "pending_moderation" until Convergeo approves a new product. */
  product_status?: string | null;
}
/** GET /vendor/listings/{id}/stock returns a loose context object. */
export interface StockBranch { location_id: string; label: string | null; stock_qty: number; active: boolean }
export interface StockContext { stock_mode: string; branch_tracked: boolean; stock_qty: number | null; branches: StockBranch[] }
/** GET /vendor/payouts and /vendor/payouts/history (vendor_payouts.py). */
export interface PayoutBalances {
  escrow_held_ngwee: number; released_available_ngwee: number; paid_out_ngwee: number; payouts_blocked: boolean; payouts_paused: boolean;
  payout_hold_until: string | null; payout_msisdn: string | null; payout_rail: string | null;
}
export interface PayoutHistoryItem { id: string; amount_ngwee: number; rail: string; status: string; lenco_reference: string; created_at: string }
export interface PayoutHistory { items: PayoutHistoryItem[] }
/** GET /vendor/profile (vendor_profile.py, fields the app uses). */
export interface VendorProfile {
  vendor_id: string; slug: string; display_name: string; description: string | null; whatsapp_msisdn: string | null; landmark: string | null;
  status: string; kyc_tier: number | null; completeness_score: number;
}
/** GET /vendor/analytics/summary (vendor_analytics.py). */
export interface AnalyticsSummary { window_days: number; total_views: number; total_orders: number; gmv_ngwee: number; impressions: number; pdp_views: number }

/** POST /vendor/pickup/verify (pickup_verify.py). */
export interface VerifyPickupResponse { order_id: string; from_status: string; to_status: string; event: string; token_version: number }

/** GET /vendor/listings/lookup/barcode/{code} (vendor_barcode.py). */
export interface BarcodeListing { listing_id: string; title: string; price_ngwee: number; status: string; stock_mode: string; stock_qty: number | null; barcode: string | null }

/** GET /vendor/businesses (vendor_branches.py, fields the app uses). `enabled` is false while second shops are off. */
export interface BusinessesResponse { enabled: boolean; businesses: { branches: { id: string; display_name: string; is_primary: boolean; branch_status?: string }[] }[] }
