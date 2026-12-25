import type { ApiError } from "./api";

/** Plain words for a refused order action; anything unrecognised stays generic. */
export function orderActionErrorKey(error: Pick<ApiError, "code">): string {
  return error.code === "cod_phone_confirm_required" ? "order.codPhoneNotConfirmed" : "common.error";
}
