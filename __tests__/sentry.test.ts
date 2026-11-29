jest.mock("@sentry/react-native", () => ({ init: jest.fn(), setTag: jest.fn(), wrap: (c: unknown) => c }));
jest.mock("expo-constants", () => ({ __esModule: true, default: { expoConfig: { slug: "vergeo5-vendor-app", version: "0.1.0" } } }));

import * as Sentry from "@sentry/react-native";
import { initSentry, scrubValue } from "@/lib/sentry";

describe("sentry", () => {
  beforeEach(() => jest.clearAllMocks());
  it("does nothing without a DSN", () => {
    expect(initSentry({})).toBe(false);
    expect(Sentry.init).not.toHaveBeenCalled();
  });
  it("starts errors-only with a DSN", () => {
    expect(initSentry({ EXPO_PUBLIC_SENTRY_DSN: "https://k@o0.ingest.sentry.io/1" })).toBe(true);
    const opts = (Sentry.init as jest.Mock).mock.calls[0][0];
    expect(opts.tracesSampleRate).toBe(0);
    expect(opts.sendDefaultPii).toBe(false);
  });
  it("redacts secrets, phones and bearer tokens", () => {
    const out = scrubValue({ authorization: "Bearer abc.def", note: "call +260977123456 now", pin: "1234", nested: { token: "x", ok: "fine" } }) as Record<string, unknown>;
    expect(out.authorization).toBe("[redacted]");
    expect(out.pin).toBe("[redacted]");
    expect(out.note).toBe("call [redacted] now");
    expect(out.nested).toEqual({ token: "[redacted]", ok: "fine" });
  });
});
