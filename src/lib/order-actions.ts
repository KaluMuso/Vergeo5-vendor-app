import type { ActionBody, VendorActionName } from "./types";

/** The API names actions with underscores; its routes use hyphens. */
export function actionPath(action: string): string {
  return action.replace(/_/g, "-");
}

/** Items queued by an earlier release carry the hyphenated name. */
export function actionName(action: string): VendorActionName {
  return action.replace(/-/g, "_") as VendorActionName;
}

export function actionBody(action: VendorActionName, reason: string, note: string): ActionBody {
  if (action === "reject") return { reason: reason.trim() };
  if (action === "ship") return { tracking_note: note.trim() };
  return {};
}

/** The API refuses an empty reason or delivery note, so ask for it before sending. */
export function missingTextKey(action: VendorActionName, body: ActionBody): string | null {
  if (action === "reject" && !body.reason) return "order.reasonNeeded";
  if (action === "ship" && !body.tracking_note) return "order.noteNeeded";
  return null;
}
