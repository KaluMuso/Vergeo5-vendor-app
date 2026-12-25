import { t } from "@/i18n";
import { orderActionErrorKey } from "@/lib/order-errors";

describe("orderActionErrorKey", () => {
  it("says not to send a cash order whose phone is not confirmed", () => {
    const key = orderActionErrorKey({ code: "cod_phone_confirm_required" });
    expect(t(key)).toContain("Do not send this order yet");
  });

  it("stays generic for other refusals", () => {
    expect(orderActionErrorKey({ code: "invalid_transition" })).toBe("common.error");
    expect(orderActionErrorKey({})).toBe("common.error");
  });
});
