import { MAX_ATTEMPTS, OfflineQueue, backoffMs, newUuid, type KeyValueStore } from "@/lib/offline-queue";

function memory(seed?: string): KeyValueStore {
  const m = new Map<string, string>(seed ? [["vendor.offline-queue.v1", seed]] : []);
  return { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => { m.set(k, v); } };
}
let n = 0;
let clock = 1000;
const mk = (store = memory()) => new OfflineQueue(store, () => clock, () => `id${++n}`);

describe("OfflineQueue v2", () => {
  beforeEach(() => { clock = 1000; });

  it("does not queue the same order action or listing toggle twice", async () => {
    const q = mk();
    const a = await q.enqueue("o1", "confirm");
    const b = await q.enqueue("o1", "confirm");
    await q.enqueueOp({ type: "listing", listingId: "l1", action: "pause" });
    await q.enqueueOp({ type: "listing", listingId: "l1", action: "pause" });
    expect(b.id).toBe(a.id);
    expect((await q.list()).length).toBe(2);
  });

  it("always queues stock changes (each is its own operation_id)", async () => {
    const q = mk();
    const op = { type: "stock", listingId: "l1", delta: 2, reason: "count", saleUnit: "each", unitStepMilli: 1000 } as const;
    await q.enqueueOp(op); await q.enqueueOp(op);
    const ids = (await q.list()).map((a) => a.id);
    expect(new Set(ids).size).toBe(2);
  });

  it("backs off after a retry and skips the head until its time", async () => {
    const q = mk();
    await q.enqueue("o1", "confirm");
    const send = jest.fn(async () => "retry" as const);
    await q.flush(send);
    expect(send).toHaveBeenCalledTimes(1);
    await q.flush(send);
    expect(send).toHaveBeenCalledTimes(1);
    clock += backoffMs(1) + 1;
    await q.flush(send);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("force ignores backoff", async () => {
    const q = mk();
    await q.enqueue("o1", "confirm");
    const send = jest.fn(async () => "retry" as const);
    await q.flush(send); await q.flush(send, true);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("parks an action as failed after MAX_ATTEMPTS, keeps it, and moves on", async () => {
    const q = mk();
    await q.enqueue("bad", "confirm");
    await q.enqueue("good", "pack");
    const seen: string[] = [];
    const send = async (a: { op: { type: string; orderId?: string } }) => { seen.push(a.op.orderId ?? ""); return a.op.orderId === "bad" ? "retry" as const : "ok" as const; };
    for (let i = 0; i < MAX_ATTEMPTS; i++) { clock += 20 * 60_000; await q.flush(send as never); }
    const left = await q.list();
    expect(left.map((a) => a.failed)).toEqual([true]);
    expect(seen.filter((x) => x === "good").length).toBe(1);
    expect((await q.pending()).length).toBe(0);
    await q.resend(left[0]!.id);
    expect((await q.pending()).length).toBe(1);
  });

  it("reads items saved by the first release", async () => {
    const legacy = JSON.stringify([{ id: "old1", orderId: "o9", action: "ship", body: { tracking_note: "x" }, createdAt: 1, attempts: 2 }]);
    const q = mk(memory(legacy));
    const [a] = await q.list();
    expect(a!.op).toEqual({ type: "order", orderId: "o9", action: "ship", body: { tracking_note: "x" } });
    expect(a!.failed).toBe(false);
  });

  it("remove deletes one action", async () => {
    const q = mk();
    const a = await q.enqueue("o1", "confirm");
    await q.enqueue("o2", "pack");
    await q.remove(a.id);
    expect((await q.list()).length).toBe(1);
  });

  it("newUuid is a v4 uuid", () => { expect(newUuid()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/); });
  it("keeps a refused action, does not count it as sent, and carries on", async () => {
    const q = mk();
    await q.enqueue("bad", "confirm");
    await q.enqueue("good", "pack");
    const sent = await q.flush(async (a) => (a.op.type === "order" && a.op.orderId === "bad" ? "refused" : "ok"));
    expect(sent).toBe(1);
    expect(await q.list()).toMatchObject([{ failed: true, refused: true }]);
  });

  it("never shows or sends another account's actions on the same phone", async () => {
    let user = "first";
    const store = memory();
    const q = new OfflineQueue(store, () => clock, () => `u${++n}`, async () => user);
    await q.enqueue("o1", "confirm");
    user = "second";
    const send = jest.fn(async () => "ok" as const);
    expect(await q.list()).toEqual([]);
    await q.flush(send);
    expect(send).not.toHaveBeenCalled();
    user = "first";
    expect((await q.list()).length).toBe(1);
  });
  it("keeps both of two actions queued at once, and does not bring back a removed one", async () => {
    let release = () => {};
    const slow = new Promise<void>((resolve) => { release = resolve; });
    let calls = 0;
    const q = new OfflineQueue(memory(), () => clock, () => `c${++n}`, async () => { if (++calls === 2) await slow; return "me"; });
    const first = await q.enqueue("o1", "confirm");
    const second = q.enqueue("o2", "pack");
    const third = q.enqueue("o3", "pack");
    await q.remove(first.id);
    release();
    await Promise.all([second, third]);
    expect((await q.list()).map((a) => (a.op.type === "order" ? a.op.orderId : "")).sort()).toEqual(["o2", "o3"]);
  });

  it("sends each action once when two screens flush together", async () => {
    const q = mk();
    await q.enqueue("o1", "confirm");
    const send = jest.fn(async () => "ok" as const);
    await Promise.all([q.flush(send), q.flush(send)]);
    expect(send).toHaveBeenCalledTimes(1);
  });
});
