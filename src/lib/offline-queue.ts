import { actionName } from "./order-actions";
import type { ActionBody, VendorActionName } from "./types";

/** Everything the vendor can do offline. Each op maps to exactly one idempotent API call. */
export type QueuedOp =
  | { type: "order"; orderId: string; action: VendorActionName; body: ActionBody }
  | { type: "stock"; listingId: string; delta: number; reason: string; saleUnit: string; unitStepMilli: number }
  | { type: "listing"; listingId: string; action: "pause" | "unpause" };

export interface QueuedAction {
  /** Doubles as the Idempotency-Key (orders) and the stock operation_id (UUID v4). Stable across retries. */
  id: string;
  op: QueuedOp;
  createdAt: number;
  attempts: number;
  /** Do not try before this time (ms). Backoff after a retry. */
  nextAttemptAt: number;
  /** Set after MAX_ATTEMPTS: kept for the vendor to resend or discard, never sent automatically. */
  failed: boolean;
  /** Legacy v1 fields, kept readable for items saved by the first release. */
  orderId?: string;
  action?: VendorActionName;
  body?: ActionBody;
}
export interface KeyValueStore { getItem(k: string): Promise<string | null>; setItem(k: string, v: string): Promise<void> }
export type SendResult = "ok" | "retry" | "drop";
export type Sender = (a: QueuedAction) => Promise<SendResult>;

const KEY = "vendor.offline-queue.v1";
export const MAX_ATTEMPTS = 8;
const BASE_BACKOFF_MS = 5_000;
const MAX_BACKOFF_MS = 15 * 60_000;

export function backoffMs(attempts: number): number {
  return Math.min(MAX_BACKOFF_MS, BASE_BACKOFF_MS * 2 ** Math.max(0, attempts - 1));
}

export function newUuid(): string {
  const hex = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join("");
  return `${hex(8)}-${hex(4)}-4${hex(3)}-${"89ab"[Math.floor(Math.random() * 4)]}${hex(3)}-${hex(12)}`;
}

/** Stable key used to ignore a double-tap: same op on the same target is already waiting. */
export function opKey(op: QueuedOp): string {
  if (op.type === "order") return `order:${op.orderId}:${op.action}`;
  if (op.type === "listing") return `listing:${op.listingId}:${op.action}`;
  return "";
}

function normalise(raw: QueuedAction): QueuedAction {
  // Items saved by the first release had orderId/action/body at the top level.
  const op: QueuedOp = raw.op ?? { type: "order", orderId: raw.orderId ?? "", action: raw.action ?? "confirm", body: raw.body ?? {} };
  const named = op.type === "order" ? { ...op, action: actionName(op.action) } : op;
  return { ...raw, op: named, nextAttemptAt: raw.nextAttemptAt ?? 0, failed: raw.failed ?? false };
}

/** Durable FIFO of vendor actions. Order is preserved: the queue stops at the first action that must wait. */
export class OfflineQueue {
  constructor(private store: KeyValueStore, private now: () => number = Date.now, private newId: () => string = newUuid) {}

  async list(): Promise<QueuedAction[]> {
    const raw = await this.store.getItem(KEY);
    return raw ? (JSON.parse(raw) as QueuedAction[]).map(normalise) : [];
  }
  /** Actions still waiting to be sent automatically. */
  async pending(): Promise<QueuedAction[]> { return (await this.list()).filter((a) => !a.failed); }
  private save(items: QueuedAction[]) { return this.store.setItem(KEY, JSON.stringify(items)); }

  /** Queue any op. Toggles and order actions that are already waiting are not queued twice. */
  async enqueueOp(op: QueuedOp): Promise<QueuedAction> {
    const items = await this.list();
    const key = opKey(op);
    const dup = key ? items.find((a) => !a.failed && opKey(a.op) === key) : undefined;
    if (dup) return dup;
    const entry: QueuedAction = { id: this.newId(), op, createdAt: this.now(), attempts: 0, nextAttemptAt: 0, failed: false };
    await this.save([...items, entry]);
    return entry;
  }
  enqueue(orderId: string, action: VendorActionName, body: ActionBody = {}): Promise<QueuedAction> {
    return this.enqueueOp({ type: "order", orderId, action, body });
  }

  async remove(id: string): Promise<void> { await this.save((await this.list()).filter((a) => a.id !== id)); }

  /** Put a failed action back in line for the next flush. */
  async resend(id: string): Promise<void> {
    await this.save((await this.list()).map((a) => (a.id === id ? { ...a, failed: false, attempts: 0, nextAttemptAt: 0 } : a)));
  }

  /**
   * Sends in order. Stops at the first "retry" so the order of actions is kept; an action that fails MAX_ATTEMPTS times
   * is parked as failed (never silently dropped) and the queue moves on. Returns the sent count.
   * `force` ignores backoff (used by the manual "send now" button).
   */
  async flush(send: Sender, force = false): Promise<number> {
    let items = await this.list();
    let sent = 0;
    for (;;) {
      const idx = items.findIndex((a) => !a.failed);
      if (idx === -1) break;
      const head = items[idx]!;
      if (!force && head.nextAttemptAt > this.now()) break;
      const result = await send(head);
      if (result === "retry") {
        const attempts = head.attempts + 1;
        const failed = attempts >= MAX_ATTEMPTS;
        items = items.map((a, i) => (i === idx ? { ...head, attempts, failed, nextAttemptAt: this.now() + backoffMs(attempts) } : a));
        await this.save(items);
        if (failed) continue;
        break;
      }
      items = items.filter((_, i) => i !== idx);
      sent += 1;
      await this.save(items);
    }
    return sent;
  }
}
