import type { ActionBody, VendorActionName } from "./types";

export interface QueuedAction { id: string; orderId: string; action: VendorActionName; body: ActionBody; createdAt: number; attempts: number }
export interface KeyValueStore { getItem(k: string): Promise<string | null>; setItem(k: string, v: string): Promise<void> }
export type Sender = (a: QueuedAction) => Promise<"ok" | "retry" | "drop">;

const KEY = "vendor.offline-queue.v1";

/** Durable FIFO of order actions. The id doubles as the Idempotency-Key so a retry never double-applies. */
export class OfflineQueue {
  constructor(private store: KeyValueStore, private now: () => number = Date.now, private newId: () => string = () => `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`) {}

  async list(): Promise<QueuedAction[]> {
    const raw = await this.store.getItem(KEY);
    return raw ? (JSON.parse(raw) as QueuedAction[]) : [];
  }
  private save(items: QueuedAction[]) { return this.store.setItem(KEY, JSON.stringify(items)); }

  async enqueue(orderId: string, action: VendorActionName, body: ActionBody = {}): Promise<QueuedAction> {
    const items = await this.list();
    const entry: QueuedAction = { id: this.newId(), orderId, action, body, createdAt: this.now(), attempts: 0 };
    await this.save([...items, entry]);
    return entry;
  }

  /** Sends in order. Stops at the first "retry" so order of actions per vendor is preserved. Returns sent count. */
  async flush(send: Sender): Promise<number> {
    let items = await this.list();
    let sent = 0;
    while (items.length > 0) {
      const head = items[0]!;
      const result = await send(head);
      if (result === "retry") {
        items = [{ ...head, attempts: head.attempts + 1 }, ...items.slice(1)];
        await this.save(items);
        break;
      }
      items = items.slice(1);
      sent += 1;
      await this.save(items);
    }
    return sent;
  }
}
