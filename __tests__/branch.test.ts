import { branchStore, shopChoices } from "@/lib/branch";
import { sendQueued, setBranchProvider } from "@/lib/api";
import { OfflineQueue } from "@/lib/offline-queue";

jest.mock("@/lib/config", () => ({ config: { apiBaseUrl: "http://api.test", supabaseUrl: "", supabaseAnonKey: "" } }));

function memory() {
  const m = new Map<string, string>();
  return { getItem: async (k: string) => m.get(k) ?? null, setItem: async (k: string, v: string) => { m.set(k, v); } };
}
const shop = (id: string, primary = false) => ({ id, display_name: id, is_primary: primary });

describe("shop picker", () => {
  it("offers a choice only with second shops on and more than one shop", () => {
    expect(shopChoices({ enabled: false, businesses: [] })).toEqual([]);
    expect(shopChoices({ enabled: true, businesses: [{ branches: [shop("a", true)] }] })).toEqual([]);
    expect(shopChoices({ enabled: true, businesses: [{ branches: [shop("a", true), shop("b")] }] }).map((s) => s.id)).toEqual(["primary", "b"]);
  });
  it("does not carry one account's choice to another", async () => {
    let user = "one";
    const branches = branchStore(memory(), async () => user);
    await branches.choose("b");
    expect(await branches.current()).toBe("b");
    user = "two";
    expect(await branches.current()).toBe("primary");
  });
  it("sends a queued action for the shop it was made in", async () => {
    let picked = "b";
    setBranchProvider(async () => picked);
    const queue = new OfflineQueue(memory(), Date.now, () => "id", async () => "me", async () => picked);
    await queue.enqueue("o1", "pack");
    picked = "c";
    const fetched = jest.fn(async () => ({ ok: true, status: 200, json: async () => ({}) }));
    (globalThis as { fetch: unknown }).fetch = fetched;
    await queue.flush(sendQueued);
    const [, init] = (fetched.mock.calls as unknown as [string, { headers: Record<string, string> }][])[0]!;
    expect(init.headers["X-Vendor-Branch"]).toBe("b");
  });
});
