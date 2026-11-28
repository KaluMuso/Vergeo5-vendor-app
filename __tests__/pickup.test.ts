jest.mock("@/lib/config", () => ({ config: { apiBaseUrl: "http://api.test", supabaseUrl: "", supabaseAnonKey: "" } }));
import { ApiError, api } from "@/lib/api";
import { classifyVerifyError, looksLikeBarcode, verifyErrorKey } from "@/lib/pickup";
import { t } from "@/i18n";

describe("pickup verify", () => {
  it("classifies API error codes", () => {
    expect(classifyVerifyError(new ApiError(422, "pickup_invalid_pin"), "pin")).toBe("invalid_pin");
    expect(classifyVerifyError(new ApiError(409, "pickup_already_claimed"), "qr")).toBe("already_claimed");
    expect(classifyVerifyError(new ApiError(409, "pickup_token_stale"), "qr")).toBe("stale_token");
    expect(classifyVerifyError(new ApiError(403), "qr")).toBe("forbidden");
    expect(classifyVerifyError(new ApiError(404, "not_found"), "qr")).toBe("wrong_qr");
    expect(classifyVerifyError(new ApiError(404, "not_found"), "pin")).toBe("generic");
    expect(classifyVerifyError(new TypeError("Network request failed"), "qr")).toBe("offline");
  });
  it("every error kind has a message", () => {
    for (const k of ["offline", "wrong_qr", "invalid_pin", "already_claimed", "stale_token", "forbidden", "generic"] as const) expect(t(verifyErrorKey(k))).not.toBe(verifyErrorKey(k));
  });
  it("tells retail barcodes from pickup tokens", () => { expect(looksLikeBarcode("6001234567890")).toBe(true); expect(looksLikeBarcode("eyJhbGciOi.abc")).toBe(false); });
  it("sends qr token or order+pin, and reads the error code", async () => {
    const f = jest.fn(async () => ({ ok: false, status: 422, json: async () => ({ error: { code: "pickup_invalid_pin" } }) }));
    (globalThis as { fetch: unknown }).fetch = f;
    await expect(api.verifyPickup({ orderId: "o1", pin: "123456" })).rejects.toMatchObject({ status: 422, code: "pickup_invalid_pin" });
    const init = (f.mock.calls[0] as unknown as [string, { body: string }])[1];
    expect(JSON.parse(init.body)).toEqual({ order_id: "o1", pin: "123456" });
    await api.verifyPickup({ qrToken: "tok" }).catch(() => undefined);
    expect(JSON.parse((f.mock.calls[1] as unknown as [string, { body: string }])[1].body)).toEqual({ qr_token: "tok" });
  });
});
