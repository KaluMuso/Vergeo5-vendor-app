import { REQUEST_TIMEOUT_MS, sendQueued } from "@/lib/api";

jest.mock("@/lib/config", () => ({ config: { apiBaseUrl: "http://api.test", supabaseUrl: "", supabaseAnonKey: "" } }));

it("gives up on a stalled request so it can be sent again later", async () => {
  jest.useFakeTimers();
  (globalThis as { fetch: unknown }).fetch = jest.fn((_url: string, init: { signal: AbortSignal }) =>
    new Promise((_resolve, reject) => { init.signal.addEventListener("abort", () => reject(new Error("aborted"))); }));
  const result = sendQueued({ id: "a", createdAt: 0, attempts: 0, nextAttemptAt: 0, failed: false, op: { type: "order", orderId: "o", action: "pack", body: {} } });
  await jest.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS + 1);
  await expect(result).resolves.toBe("retry");
  jest.useRealTimers();
});
