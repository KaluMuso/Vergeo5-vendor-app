jest.mock("@/lib/config", () => ({ config: { apiBaseUrl: "http://api.test", supabaseUrl: "", supabaseAnonKey: "" } }));
import { ApiError } from "@/lib/api";
import { REFRESH_AFTER_MS, registerDevice, shouldRefreshRegistration, unregisterDevice, type DeviceDeps } from "@/lib/device";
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
  it("revokes on sign-out and leaves nothing pending", async () => {
    const revoke = jest.fn(async () => ({}));
    const d = deps({ revoke });
    await registerDevice(d, "tok");
    await unregisterDevice(d);
    expect(revoke).toHaveBeenCalledWith("dev1");
    expect(d.data.has("vendor.device-id.v1")).toBe(false);
    expect(JSON.parse(d.data.get("vendor.device-revokes.v1") ?? "[]")).toEqual([]);
  });
  it("offline sign-out never throws and queues the revoke for the next sign-in", async () => {
    let online = false;
    const revoke = jest.fn(async () => { if (!online) throw new Error("offline"); return {}; });
    const d = deps({ revoke });
    await registerDevice(d, "tok");
    await expect(unregisterDevice(d)).resolves.toBeUndefined();
    expect(JSON.parse(d.data.get("vendor.device-revokes.v1")!)).toEqual(["dev1"]);
    online = true;
    await registerDevice(d, "tok2");
    expect(revoke).toHaveBeenLastCalledWith("dev1");
    expect(JSON.parse(d.data.get("vendor.device-revokes.v1")!)).toEqual([]);
  });
  it("drops a pending revoke that the next account is not allowed to make (404/403)", async () => {
    const d = deps({ revoke: async () => { throw new ApiError(404); } });
    d.data.set("vendor.device-revokes.v1", JSON.stringify(["gone", "other"]));
    await registerDevice(d, "tok");
    expect(JSON.parse(d.data.get("vendor.device-revokes.v1")!)).toEqual([]);
  });
  it("keeps pending revokes on a server error", async () => {
    const d = deps({ revoke: async () => { throw new ApiError(500); } });
    d.data.set("vendor.device-revokes.v1", JSON.stringify(["x"]));
    await registerDevice(d, "tok");
    expect(JSON.parse(d.data.get("vendor.device-revokes.v1")!)).toEqual(["x"]);
  });
  it("does not queue the same id twice", async () => {
    const d = deps({ revoke: async () => { throw new Error("offline"); } });
    await registerDevice(d, "tok");
    await unregisterDevice(d);
    d.data.set("vendor.device-id.v1", "dev1");
    await unregisterDevice(d);
    expect(JSON.parse(d.data.get("vendor.device-revokes.v1")!)).toEqual(["dev1"]);
  });
  it("re-registers on every launch so the server's last_seen_at is refreshed", async () => {
    const reg = jest.fn(async () => ({ id: "dev1" }));
    const d = deps({ register: reg });
    await registerDevice(d, "tok");
    await registerDevice(d, "tok");
    await registerDevice(d, "tok");
    expect(reg).toHaveBeenCalledTimes(3);
    expect(d.data.get("vendor.device-id.v1")).toBe("dev1");
  });
  it("refreshes after 12 hours in the foreground, not before", () => {
    expect(shouldRefreshRegistration(0, REFRESH_AFTER_MS - 1)).toBe(false);
    expect(shouldRefreshRegistration(0, REFRESH_AFTER_MS)).toBe(true);
    expect(REFRESH_AFTER_MS).toBeLessThan(14 * 24 * 60 * 60 * 1000);
  });
  it("tells a missing route from a normal not-found", () => {
    expect(isMissingRoute(404, undefined)).toBe(true);
    expect(isMissingRoute(405, "x")).toBe(true);
    expect(isMissingRoute(404, "not_found")).toBe(false);
  });
});
