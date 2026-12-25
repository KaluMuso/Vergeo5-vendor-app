import { rememberedUser } from "@/lib/account";

function memory() {
  const m = new Map<string, string>();
  return { getItem: async (k: string) => m.get(k) ?? null, setItem: async (k: string, v: string) => { m.set(k, v); }, removeItem: async (k: string) => { m.delete(k); } };
}

it("remembers who is signed in while there is no session, until a real sign-out", async () => {
  let session: string | null = "shop-a";
  const account = rememberedUser(memory(), async () => session);
  expect(await account.current()).toBe("shop-a");
  session = null;
  expect(await account.current()).toBe("shop-a");
  await account.forget();
  expect(await account.current()).toBeNull();
});
