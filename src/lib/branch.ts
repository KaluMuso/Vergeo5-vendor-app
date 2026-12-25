import type { KeyValueStore } from "./offline-queue";
import type { BusinessesResponse } from "./types";

/** What the API calls the owner's main shop. */
export const PRIMARY = "primary";
const KEY = "vendor.shop.v1";

export interface ShopChoice { id: string; name: string; approved: boolean }

/** The shops to choose between; empty when there is nothing to choose. A refused shop is not offered. */
export function shopChoices(response: BusinessesResponse): ShopChoice[] {
  if (!response.enabled) return [];
  const shops = response.businesses.flatMap((b) =>
    b.branches
      .filter((s) => s.branch_status !== "rejected")
      .map((s) => ({ id: s.is_primary ? PRIMARY : s.id, name: s.display_name, approved: (s.branch_status ?? "approved") === "approved" })));
  return shops.length > 1 ? shops : [];
}

export interface PickedShop { shop: string; name: string | null }

/** The picked shop, remembered for the account that picked it. Screens subscribe so they can start afresh. */
export function branchStore(store: KeyValueStore, currentUser: () => Promise<string | null>) {
  const listeners = new Set<() => void>();
  async function picked(): Promise<PickedShop> {
    const raw = await store.getItem(KEY);
    const saved = raw ? (JSON.parse(raw) as { user: string; shop: string; name?: string }) : null;
    if (!saved || saved.user !== (await currentUser())) return { shop: PRIMARY, name: null };
    return { shop: saved.shop, name: saved.name ?? null };
  }
  return {
    picked,
    current: async (): Promise<string> => (await picked()).shop,
    async choose(shop: string, name?: string): Promise<void> {
      const user = await currentUser();
      if (!user) return;
      await store.setItem(KEY, JSON.stringify({ user, shop, name }));
      for (const listener of listeners) listener();
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
  };
}
