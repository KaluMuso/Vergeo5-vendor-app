import type { KeyValueStore } from "./offline-queue";
import type { BusinessesResponse } from "./types";

/** What the API calls the owner's main shop. */
export const PRIMARY = "primary";
const KEY = "vendor.shop.v1";

export interface ShopChoice { id: string; name: string }

/** The shops to choose between; empty when there is nothing to choose. */
export function shopChoices(response: BusinessesResponse): ShopChoice[] {
  if (!response.enabled) return [];
  const shops = response.businesses.flatMap((b) => b.branches.map((s) => ({ id: s.is_primary ? PRIMARY : s.id, name: s.display_name })));
  return shops.length > 1 ? shops : [];
}

/** The picked shop, remembered for the account that picked it. */
export function branchStore(store: KeyValueStore, currentUser: () => Promise<string | null>) {
  return {
    async current(): Promise<string> {
      const raw = await store.getItem(KEY);
      if (!raw) return PRIMARY;
      const saved = JSON.parse(raw) as { user: string; shop: string };
      return saved.user === (await currentUser()) ? saved.shop : PRIMARY;
    },
    async choose(shop: string): Promise<void> {
      const user = await currentUser();
      if (user) await store.setItem(KEY, JSON.stringify({ user, shop }));
    },
  };
}
