jest.mock("@/lib/config", () => ({ config: { apiBaseUrl: "http://api.test", supabaseUrl: "", supabaseAnonKey: "" } }));
import { sendQueued } from "@/lib/api";
import type { QueuedAction } from "@/lib/offline-queue";

const base = { id: "11111111-1111-4111-8111-111111111111", createdAt: 0, attempts: 0, nextAttemptAt: 0, failed: false };
function mockFetch(status: number) {
  const f = jest.fn(async () => ({ ok: status < 400, status, json: async () => ({}) }));
  (globalThis as { fetch: unknown }).fetch = f;
  return f;
}
const calls = (f: jest.Mock) => f.mock.calls as unknown as [string, { method: string; body: string; headers: Record<string, string> }][];

describe("sendQueued", () => {
  it("sends order actions with the queue id as Idempotency-Key", async () => {
    const f = mockFetch(200);
    const a: QueuedAction = { ...base, op: { type: "order", orderId: "o1", action: "confirm", body: {} } };
    expect(await sendQueued(a)).toBe("ok");
    const [url, init] = calls(f)[0]!;
    expect(url).toBe("http://api.test/vendor/orders/o1/confirm");
    expect(init.headers["Idempotency-Key"]).toBe(base.id);
  });
  it("sends stock changes with the queue id as operation_id", async () => {
    const f = mockFetch(200);
    const a: QueuedAction = { ...base, op: { type: "stock", listingId: "l1", delta: -3, reason: "sold in shop", saleUnit: "each", unitStepMilli: 1000 } };
    await sendQueued(a);
    const [url, init] = calls(f)[0]!;
    expect(url).toBe("http://api.test/vendor/listings/l1/stock");
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(init.body)).toEqual({ operation_id: base.id, delta: -3, reason: "sold in shop", sale_unit: "each", unit_step_milli: 1000 });
  });
  it("pauses and resumes listings", async () => {
    const f = mockFetch(200);
    await sendQueued({ ...base, op: { type: "listing", listingId: "l1", action: "pause" } });
    await sendQueued({ ...base, op: { type: "listing", listingId: "l1", action: "unpause" } });
    expect(calls(f).map((c) => c[0])).toEqual(["http://api.test/vendor/listings/l1/pause", "http://api.test/vendor/listings/l1/unpause"]);
  });
  it("reports 4xx as refused, retries an ended sign-in, 5xx, 408 and 429", async () => {
    const a: QueuedAction = { ...base, op: { type: "order", orderId: "o1", action: "pack", body: {} } };
    mockFetch(409); expect(await sendQueued(a)).toBe("refused");
    mockFetch(422); expect(await sendQueued(a)).toBe("refused");
    mockFetch(500); expect(await sendQueued(a)).toBe("retry");
    mockFetch(401); expect(await sendQueued(a)).toBe("retry");
    mockFetch(408); expect(await sendQueued(a)).toBe("retry");
    mockFetch(429); expect(await sendQueued(a)).toBe("retry");
  });
  it("retries on network failure", async () => {
    (globalThis as { fetch: unknown }).fetch = jest.fn(async () => { throw new Error("offline"); });
    expect(await sendQueued({ ...base, op: { type: "order", orderId: "o1", action: "pack", body: {} } })).toBe("retry");
  });
  it("names the main shop on every call", async () => {
    const f = mockFetch(200);
    await sendQueued({ ...base, op: { type: "order", orderId: "o1", action: "pack", body: {} } });
    expect(calls(f)[0]![1].headers["X-Vendor-Branch"]).toBe("primary");
  });
  it("sends the branch with a stock change that has one", async () => {
    const f = mockFetch(200);
    await sendQueued({ ...base, op: { type: "stock", listingId: "l1", delta: 1, reason: "count", saleUnit: "each", unitStepMilli: 1000, locationId: "loc1" } });
    expect(JSON.parse(calls(f)[0]![1].body).location_id).toBe("loc1");
  });
});
