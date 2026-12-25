import { actionBody, actionName, actionPath, missingTextKey } from "@/lib/order-actions";
import { OfflineQueue } from "@/lib/offline-queue";
import en from "@/i18n/en.json";

const API_NAMES = ["confirm", "reject", "pack", "ship", "ready_for_pickup", "ready_for_collection"] as const;

describe("order actions", () => {
  it("has a label for every action name the API sends", () => {
    for (const name of API_NAMES) expect(Object.keys(en.action)).toContain(name);
  });
  it("turns API names into route paths", () => {
    expect(actionPath("ready_for_pickup")).toBe("ready-for-pickup");
    expect(actionPath("ready_for_collection")).toBe("ready-for-collection");
    expect(actionName("ready-for-pickup")).toBe("ready_for_pickup");
  });
  it("asks for the text the API requires", () => {
    expect(missingTextKey("reject", actionBody("reject", "  ", ""))).toBe("order.reasonNeeded");
    expect(missingTextKey("ship", actionBody("ship", "", " "))).toBe("order.noteNeeded");
    expect(missingTextKey("ship", actionBody("ship", "", "Rider John"))).toBeNull();
    expect(missingTextKey("confirm", actionBody("confirm", "", ""))).toBeNull();
  });
  it("renames an action queued by an earlier release", async () => {
    const saved = JSON.stringify([{ id: "a", op: { type: "order", orderId: "o", action: "ready-for-pickup", body: {} }, createdAt: 1, attempts: 0 }]);
    const queue = new OfflineQueue({ getItem: async () => saved, setItem: async () => undefined });
    expect((await queue.list())[0]!.op).toMatchObject({ action: "ready_for_pickup" });
  });
});
