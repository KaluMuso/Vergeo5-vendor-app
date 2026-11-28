jest.mock("@/lib/config", () => ({ config: { apiBaseUrl: "http://api.test", supabaseUrl: "", supabaseAnonKey: "" } }));

import { demoRequest } from "@/lib/demo/demo-api";
import { LiveApiInDemoModeError } from "@/lib/demo/demo-mode";

describe("demo mode", () => {
  const fetchSpy = jest.spyOn(global, "fetch");

  beforeEach(() => {
    fetchSpy.mockClear();
  });

  it("serves dashboard sample data with zero network calls", async () => {
    const dashboard = await demoRequest("/vendor/orders/dashboard");
    expect(dashboard).toMatchObject({ business_archetype: "registered_retailer" });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("blocks the live API client while demo is active", async () => {
    jest.resetModules();
    jest.doMock("@/lib/demo/demo-mode", () => ({
      isDemoActive: async () => true,
      assertLiveApiAllowed: async () => {
        throw new LiveApiInDemoModeError();
      },
      LiveApiInDemoModeError,
      enterDemoMode: async () => undefined,
      exitDemoMode: async () => undefined,
    }));
    const { liveVendorFetch } = await import("@/lib/api");
    await expect(liveVendorFetch("/vendor/orders/dashboard")).rejects.toBeInstanceOf(
      LiveApiInDemoModeError,
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});