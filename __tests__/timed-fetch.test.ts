import { AUTH_TIMEOUT_MS, timedFetch } from "@/lib/timed-fetch";

afterEach(() => jest.useRealTimers());

it("gives up on a stalled sign-in request", async () => {
  jest.useFakeTimers();
  (globalThis as { fetch: unknown }).fetch = jest.fn((_url: string, init: { signal: AbortSignal }) =>
    new Promise((_resolve, reject) => { init.signal.addEventListener("abort", () => reject(new Error("aborted"))); }));
  const result = expect(timedFetch("http://auth.test/token")).rejects.toThrow("aborted");
  await jest.advanceTimersByTimeAsync(AUTH_TIMEOUT_MS + 1);
  await result;
});

it("passes an answer through", async () => {
  (globalThis as { fetch: unknown }).fetch = jest.fn(async () => new Response('{"a":1}', { status: 401 }));
  const res = await timedFetch("http://auth.test/token");
  expect(res.status).toBe(401);
  expect(await res.json()).toEqual({ a: 1 });
});
