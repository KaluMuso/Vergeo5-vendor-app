jest.mock("@/lib/config", () => ({ config: { apiBaseUrl: "http://api.test", supabaseUrl: "", supabaseAnonKey: "" } }));
import { ApiError } from "@/lib/api";
import { registerDevice, unregisterDevice, type DeviceDeps } from "@/lib/device";
import { isMissingRoute, isSupported, resetFeatures } from "@/lib/features";

function deps(over: Partial<DeviceDeps> = {}): DeviceDeps & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    store: { getItem: async (k) => data.get(k) ?? null, setItem: async (k, v) => { data.set(k, v); }, removeItem: async (k) => { data.delete(k); } },
    register: async () => ({ id: "dev1" }),
    revoke: async () => ({}),
    ...over,
  };
}

describe("device registration", () => {
  beforeEach(() => resetFeatures());
  it("does nothing without a token", async () => { const d = deps(); const reg = jest.fn(); expect(await registerDevice({ ...d, register: reg }, null)).toBe("no-token"); expect(reg).not.toHaveBeenCalled(); });
  it("stores the device id when registered", async () => { const d = deps(); expect(await registerDevice(d, "tok")).toBe("registered"); expect(d.data.get("vendor.device-id.v1")).toBe("dev1"); });
  it("turns the feature off on a missing route and stops calling the API", async () => {
    const reg = jest.fn(async () => { throw new ApiError(404); });
    const d = deps({ register: reg });
    expect(await registerDevice(d, "tok")).toBe("unsupported");
    expect(isSupported("devices")).toBe(false);
    expect(await registerDevice(d, "tok")).toBe("unsupported");
    expect(reg).toHaveBeenCalledTimes(1);
  });
  it("keeps the feature on after a network or server failure", async () => {
    expect(await registerDevice(deps({ register: async () => { throw new Error("offline"); } }), "tok")).toBe("failed");
    expect(await registerDevice(deps({ register: async () => { throw new ApiError(500); } }), "tok")).toBe("failed");
    expect(isSupported("devices")).toBe(true);
  });
  it("revokes and forgets the id on sign-out", async () => {
    const revoke = jest.fn(async () => ({}));
    const d = deps({ revoke });
    await registerDevice(d, "tok");
    await unregisterDevice(d);
    expect(revoke).toHaveBeenCalledWith("dev1");
    expect(d.data.size).toBe(0);
  });
  it("sign-out never throws when offline and keeps the id for later", async () => {
    const d = deps({ revoke: async () => { throw new Error("offline"); } });
    await registerDevice(d, "tok");
    await expect(unregisterDevice(d)).resolves.toBeUndefined();
    expect(d.data.get("vendor.device-id.v1")).toBe("dev1");
  });
  it("tells a missing route from a normal not-found", () => {
    expect(isMissingRoute(404, undefined)).toBe(true);
    expect(isMissingRoute(405, "x")).toBe(true);
    expect(isMissingRoute(404, "not_found")).toBe(false);
  });
});
