import { t } from "@/i18n";
import { awaitingCall, canCheckPickup, itemLine, orderCode, paymentKey, waitingForPayment } from "@/lib/order-view";

describe("order view", () => {
  it("shows the same order code as the web", () => { expect(orderCode("ab12cd34-ef56-0000-0000-000000000000")).toBe("AB12CD34"); });
  it("shows the size and colour to pack", () => {
    const item = { id: "i", title: "Shirt", qty: 2, unit_price_ngwee: 100, variant_options: [{ group: "Colour", value: "Blue" }, { group: "Size", value: "L" }] };
    expect(itemLine(item)).toBe("2 × Shirt (Blue, L)");
    expect(itemLine({ id: "i", title: null, qty: 1, unit_price_ngwee: 100 })).toBe(`1 × ${t("order.untitledItem")}`);
  });
  it("tells the shop to wait for an unpaid order, but not for cash or paid ones", () => {
    expect(waitingForPayment({ cod: false, paid: false, status: "placed" })).toBe(true);
    expect(waitingForPayment({ cod: true, paid: false, status: "placed" })).toBe(false);
    expect(waitingForPayment({ cod: false, paid: true, status: "placed" })).toBe(false);
    expect(waitingForPayment({ cod: false, paid: false, status: "cancelled" })).toBe(false);
    expect(paymentKey({ cod: false, paid: false })).toBeNull();
  });
  it("says to wait for the call only on an open cash delivery order", () => {
    const pending = { cash_phone_confirm_pending: true, fulfilment: "delivery", status: "processing" };
    expect(awaitingCall(pending)).toBe(true);
    expect(awaitingCall({ ...pending, fulfilment: "pickup" })).toBe(false);
    for (const status of ["cancelled", "shipped", "delivered", "completed"]) expect(awaitingCall({ ...pending, status })).toBe(false);
    expect(awaitingCall({ ...pending, cash_phone_confirm_pending: false })).toBe(false);
  });
  it("offers the code check only on a pickup order that is ready", () => {
    expect(canCheckPickup({ fulfilment: "pickup", status: "ready" })).toBe(true);
    expect(canCheckPickup({ fulfilment: "delivery", status: "ready" })).toBe(false);
    expect(canCheckPickup({ fulfilment: "pickup", status: "processing" })).toBe(false);
  });
});
