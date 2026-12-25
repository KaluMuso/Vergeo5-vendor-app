import type { KeyValueStore } from "./offline-queue";

const KEY = "vendor.last-user.v1";

export interface AccountStore extends KeyValueStore { removeItem(k: string): Promise<void> }

/**
 * Who is using this phone. With no signal and an expired token there is no session, though the shop is still signed
 * in, so the last account seen is remembered until a real sign-out.
 */
export function rememberedUser(store: AccountStore, sessionUser: () => Promise<string | null>) {
  return {
    async current(): Promise<string | null> {
      const id = await sessionUser();
      if (!id) return store.getItem(KEY);
      await store.setItem(KEY, id);
      return id;
    },
    forget: () => store.removeItem(KEY),
  };
}
