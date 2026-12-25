import { ApiError } from "@/lib/api";
import { loadErrorKey } from "@/lib/load-error";
import { t } from "@/i18n";

jest.mock("@/lib/config", () => ({ config: { apiBaseUrl: "http://api.test", supabaseUrl: "", supabaseAnonKey: "" } }));

it("says offline only when there was no answer", () => {
  expect(loadErrorKey(new TypeError("network"))).toBe("common.offline");
  expect(loadErrorKey(new ApiError(401))).toBe("common.signedOut");
  expect(loadErrorKey(new ApiError(403))).toBe("common.notShop");
  expect(loadErrorKey(new ApiError(500))).toBe("common.error");
  for (const key of ["common.offline", "common.signedOut", "common.notShop", "common.error"]) expect(t(key)).not.toBe(key);
});
