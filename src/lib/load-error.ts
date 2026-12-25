import { ApiError } from "./api";

/** Why a screen could not load. Only a request that never got an answer means "offline". */
export function loadErrorKey(error: unknown): string {
  if (!(error instanceof ApiError)) return "common.offline";
  if (error.status === 401) return "common.signedOut";
  if (error.status === 403) return "common.notShop";
  return "common.error";
}
