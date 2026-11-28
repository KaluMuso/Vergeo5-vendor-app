import type {
  AnalyticsSummary,
  Dashboard,
  ListingSummary,
  OrderQueueItem,
  PayoutBalances,
  VendorProfile,
} from "@/lib/types";

export const DEMO_LISTINGS: ListingSummary[] = [
  {
    id: "demo-listing-1",
    title: "Bluetooth speaker",
    price_ngwee: 350_000,
    status: "active",
    stock_mode: "finite",
    stock_qty: 12,
    sale_unit: "each",
    unit_step_milli: 1000,
    images: [],
  },
  {
    id: "demo-listing-2",
    title: "Phone case bundle",
    price_ngwee: 45_000,
    status: "paused",
    stock_mode: "finite",
    stock_qty: 80,
    sale_unit: "each",
    unit_step_milli: 1000,
    images: [],
  },
];

export const DEMO_ORDERS: OrderQueueItem[] = [
  {
    id: "demo-order-1",
    status: "placed",
    fulfilment: "pickup_shop",
    total_ngwee: 395_000,
    item_count: 2,
    preview_title: "Bluetooth speaker + case",
    created_at: "2026-11-28T09:00:00.00Z",
    available_actions: ["confirm", "reject"],
    urgency: 1,
  },
];

export function demoDashboard(): Dashboard {
  return {
    takings_ngwee: 1_240_000,
    takings_date: "2026-11-28",
    needs_action: DEMO_ORDERS,
    queue_counts: { needs_action: 1, all: 3 },
    business_archetype: "registered_retailer",
  };
}

export function demoAnalytics(): AnalyticsSummary {
  return {
    window_days: 7,
    total_views: 128,
    total_orders: 7,
    gmv_ngwee: 3_450_000,
    impressions: 420,
    pdp_views: 96,
  };
}

export function demoPayouts(): PayoutBalances {
  return {
    escrow_held_ngwee: 120_000,
    released_available_ngwee: 900_000,
    paid_out_ngwee: 2_100_000,
    payouts_blocked: false,
    payouts_paused: false,
    payout_hold_until: null,
    payout_msisdn: "0970000001",
    payout_rail: "mobile_money",
  };
}

export function demoProfile(): VendorProfile {
  return {
    vendor_id: "demo-vendor",
    slug: "lusaka-demo",
    display_name: "Lusaka Demo Shop",
    description: "Sample shop for exploring the app offline.",
    whatsapp_msisdn: "0970000001",
    landmark: "East Park Mall",
    status: "active",
    kyc_tier: 2,
    completeness_score: 88,
  };
}