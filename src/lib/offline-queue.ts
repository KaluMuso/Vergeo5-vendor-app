import { actionName } from "./order-actions";
import type { ActionBody, VendorActionName } from "./types";

/** Everything the vendor can do offline. Each op maps to exactly one idempotent API call. */
export type QueuedOp =
  | { type: "order"; orderId: string; action: VendorActionName; body: ActionBody }
  | { type: "stock"; listingId: string; delta: number; reason: string; saleUnit: string; unitStepMilli: number; locationId?: string | null }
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
  /** The server said no: sending it again will not help. */
  refused?: boolean;
  /** Who queued it. Another account on the same phone never sees or sends it. */
  owner?: string;
  /** The shop it was made in, for an owner with several. */
  branch?: string;
  /** Legacy v1 fields, kept readable for items saved by the first release. */
  orderId?: string;
  action?: VendorActionName;
  body?: ActionBody;
}
export interface KeyValueStore { getItem(k: string): Promise<string | null>; setItem(k: string, v: string): Promise<void> }
export type SendResult = "ok" | "retry" | "refused";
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

/**
 * Durable FIFO of vendor actions. Order is preserved: the queue stops at the first action that must wait.
 * Every read-change-save runs one at a time, so actions queued, sent or discarded together cannot overwrite each other.
 */
export class OfflineQueue {
  private tail: Promise<unknown> = Promise.resolve();
  private flushing: Promise<number> | null = null;

  constructor(
    private store: KeyValueStore,
    private now: () => number = Date.now,
    private newId: () => string = newUuid,
    private currentUser: () => Promise<string | null> = async () => "local",
    private currentBranch: () => Promise<string> = async () => "primary",
  ) {}

  private locked<T>(work: () => Promise<T>): Promise<T> {
    const next = this.tail.then(work, work);
    this.tail = next.catch(() => undefined);
    return next;
  }
  private async read(): Promise<QueuedAction[]> {
    const raw = await this.store.getItem(KEY);
    return raw ? (JSON.parse(raw) as QueuedAction[]).map(normalise) : [];
  }
  private save(items: QueuedAction[]) { return this.store.setItem(KEY, JSON.stringify(items)); }
  private change(edit: (items: QueuedAction[]) => QueuedAction[]): Promise<void> {
    return this.locked(async () => this.save(edit(await this.read())));
  }

  /** This account's actions. Ones saved before accounts were recorded are given to the first account seen. */
  async list(): Promise<QueuedAction[]> {
    const user = await this.currentUser();
    if (!user) return [];
    return this.locked(async () => {
      let items = await this.read();
      if (items.some((a) => !a.owner)) {
        items = items.map((a) => (a.owner ? a : { ...a, owner: user }));
        await this.save(items);
      }
      return items.filter((a) => a.owner === user);
    });
  }
  /** Actions still waiting to be sent automatically. */
  async pending(): Promise<QueuedAction[]> { return (await this.list()).filter((a) => !a.failed); }

  /** Queue any op. Toggles and order actions that are already waiting are not queued twice. */
  /** Pass the shop the order or product was loaded for, so a switch in between cannot move it to another. */
  async enqueueOp(op: QueuedOp, shop?: string): Promise<QueuedAction> {
    const user = await this.currentUser();
    if (!user) throw new Error("No signed-in account to queue this for");
    const branch = shop ?? (await this.currentBranch());
    return this.locked(async () => {
      const items = await this.read();
      const key = opKey(op);
      const dup = key ? items.find((a) => !a.failed && a.owner === user && opKey(a.op) === key) : undefined;
      if (dup) return dup;
      const entry: QueuedAction = { id: this.newId(), op, createdAt: this.now(), attempts: 0, nextAttemptAt: 0, failed: false, owner: user, branch };
      await this.save([...items, entry]);
      return entry;
    });
  }
  enqueue(orderId: string, action: VendorActionName, body: ActionBody = {}, shop?: string): Promise<QueuedAction> {
    return this.enqueueOp({ type: "order", orderId, action, body }, shop);
  }

  async remove(id: string): Promise<void> { await this.change((items) => items.filter((a) => a.id !== id)); }

  /** Put a failed action back in line for the next flush. */
  async resend(id: string): Promise<void> {
    await this.change((items) => items.map((a) => (a.id === id ? { ...a, failed: false, refused: false, attempts: 0, nextAttemptAt: 0 } : a)));
  }

  /**
   * Sends in order. Stops at the first "retry" so the order of actions is kept; a refused action, or one that fails
   * MAX_ATTEMPTS times, is parked as failed (never silently dropped) and the queue moves on. Returns the sent count.
   * `force` ignores backoff (used by the manual "send now" button). Only one flush runs at a time.
   */
  flush(send: Sender, force = false): Promise<number> {
    this.flushing ??= this.drain(send, force).finally(() => { this.flushing = null; });
    return this.flushing;
  }

  private async drain(send: Sender, force: boolean): Promise<number> {
    let sent = 0;
    for (;;) {
      const head = (await this.list()).find((a) => !a.failed);
      if (!head) break;
      if (!force && head.nextAttemptAt > this.now()) break;
      // The account may have changed since the list was read.
      if ((await this.currentUser()) !== head.owner) break;
      const result = await send(head);
      if (result === "ok") {
        await this.remove(head.id);
        sent += 1;
        continue;
      }
      const attempts = head.attempts + 1;
      const failed = result === "refused" || attempts >= MAX_ATTEMPTS;
      const next = { ...head, attempts, failed, refused: result === "refused", nextAttemptAt: this.now() + backoffMs(attempts) };
      await this.change((items) => items.map((a) => (a.id === head.id ? next : a)));
      if (!failed) break;
    }
    return sent;
  }
}
