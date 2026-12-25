import type { ListingSummary, StockContext } from "./types";

export function listingStatusKey(listing: Pick<ListingSummary, "status" | "product_status">): string {
  if (listing.status === "draft") return "listings.draft";
  if (listing.status === "paused") return "listings.paused";
  if (listing.product_status === "pending_moderation") return "listings.waitingApproval";
  return "listings.live";
}

/** A draft has no pause or resume: "resume" would publish it. */
export function canPause(listing: Pick<ListingSummary, "status">): boolean {
  return listing.status === "active" || listing.status === "paused";
}

/** With stock kept per branch a change has to say which branch; one active branch needs no choice. */
export function stockBranch(context: StockContext, chosen: string | null): string | null {
  if (!context.branch_tracked) return null;
  const active = context.branches.filter((b) => b.active);
  if (active.length === 1) return active[0]!.location_id;
  return active.some((b) => b.location_id === chosen) ? chosen : null;
}

export function currentStock(context: StockContext, branch: string | null): number | null {
  if (!context.branch_tracked) return context.stock_qty;
  return context.branches.find((b) => b.location_id === branch)?.stock_qty ?? null;
}
