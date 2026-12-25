import { OfflineQueue, type KeyValueStore } from "@/lib/offline-queue";

function memory(): KeyValueStore { const m = new Map<string, string>(); return { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => { m.set(k, v); } }; }
let n = 0;
const mk = () => new OfflineQueue(memory(), () => 1000, () => `id${++n}`);

describe("OfflineQueue", () => {
  it("persists and lists in order", async () => { const q = mk(); await q.enqueue("o1", "confirm"); await q.enqueue("o2", "pack"); expect((await q.list()).map((a) => (a.op as { orderId: string }).orderId)).toEqual(["o1", "o2"]); });
  it("flushes all on ok and keeps what was refused", async () => { const q = mk(); await q.enqueue("o1", "confirm"); await q.enqueue("o2", "pack"); const seen: string[] = []; const sent = await q.flush(async (a) => { seen.push((a.op as { orderId: string }).orderId); return (a.op as { orderId: string }).orderId === "o1" ? "refused" : "ok"; }); expect(sent).toBe(1); expect(seen).toEqual(["o1", "o2"]); expect(await q.list()).toMatchObject([{ refused: true, failed: true }]); });
  it("stops at first retry, keeps order, counts attempts", async () => { const q = mk(); await q.enqueue("o1", "confirm"); await q.enqueue("o2", "pack"); const sent = await q.flush(async () => "retry"); const left = await q.list(); expect(sent).toBe(0); expect(left.map((a) => (a.op as { orderId: string }).orderId)).toEqual(["o1", "o2"]); expect(left[0]!.attempts).toBe(1); });
  it("reuses the same idempotency id across retries", async () => { const q = mk(); const e = await q.enqueue("o1", "ship", { tracking_note: "x" }); await q.flush(async () => "retry"); expect((await q.list())[0]!.id).toBe(e.id); });
});
