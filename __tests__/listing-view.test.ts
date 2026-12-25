import { canPause, currentStock, listingStatusKey, stockBranch } from "@/lib/listing-view";
import { t } from "@/i18n";
import type { StockContext } from "@/lib/types";

const branch = (id: string, qty: number, active = true) => ({ location_id: id, label: id, stock_qty: qty, active });
const ctx = (branches: StockContext["branches"]): StockContext => ({ stock_mode: "tracked", branch_tracked: branches.length > 0, stock_qty: branches.length ? null : 7, branches });

describe("listing view", () => {
  it("does not call a draft or an unapproved product live", () => {
    expect(listingStatusKey({ status: "draft" })).toBe("listings.draft");
    expect(listingStatusKey({ status: "active", product_status: "pending_moderation" })).toBe("listings.waitingApproval");
    expect(listingStatusKey({ status: "active", product_status: "active" })).toBe("listings.live");
    for (const key of ["listings.draft", "listings.waitingApproval", "listings.paused", "listings.live"]) expect(t(key)).not.toBe(key);
  });
  it("offers no pause or resume on a draft, which would publish it", () => {
    expect(canPause({ status: "draft" })).toBe(false);
    expect(canPause({ status: "paused" })).toBe(true);
  });
  it("asks for a branch only when there is a choice", () => {
    expect(stockBranch(ctx([]), null)).toBeNull();
    expect(stockBranch(ctx([branch("a", 1), branch("b", 2, false)]), null)).toBe("a");
    const two = ctx([branch("a", 1), branch("b", 2)]);
    expect(stockBranch(two, null)).toBeNull();
    expect(stockBranch(two, "b")).toBe("b");
    expect(currentStock(two, "b")).toBe(2);
    expect(currentStock(ctx([]), null)).toBe(7);
  });
});
