jest.mock("@/lib/config", () => ({ config: { apiBaseUrl: "http://api.test", supabaseUrl: "", supabaseAnonKey: "" } }));

import { api } from "@/lib/api";

describe("bulk price API client", () => {
  it("posts preview and apply payloads to the bulk price endpoints", async () => {
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ lines: [] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          batch_id: "b1",
          operation_id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
          applied_count: 0,
          skipped_count: 0,
          idempotent_replay: false,
          lines: [],
        }),
      });
    (globalThis as { fetch: typeof fetch }).fetch = fetchMock as typeof fetch;

    await api.bulkPricePreview({
      listing_ids: ["l1"],
      adjustment_kind: "delta_ngwee",
      adjustment_value: 100,
    });
    await api.bulkPriceApply({
      listing_ids: ["l1"],
      adjustment_kind: "delta_ngwee",
      adjustment_value: 100,
      operation_id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    });

    expect(fetchMock.mock.calls[0][0]).toBe("http://api.test/vendor/listings/bulk-price/preview");
    expect(fetchMock.mock.calls[1][0]).toBe("http://api.test/vendor/listings/bulk-price/apply");
    const applyInit = fetchMock.mock.calls[1][1] as RequestInit & { idempotencyKey?: string };
    expect(applyInit.idempotencyKey).toBe("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa");
  });
});