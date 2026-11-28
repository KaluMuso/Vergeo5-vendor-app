import { ApiError } from "./api";

export type VerifyErrorKind = "offline" | "wrong_qr" | "invalid_pin" | "already_claimed" | "stale_token" | "forbidden" | "generic";

/** Mirrors apps/vendor scan/_lib/verify-errors.ts so both apps tell the vendor the same thing. */
export function classifyVerifyError(e: unknown, source: "qr" | "pin"): VerifyErrorKind {
  if (!(e instanceof ApiError)) return "offline";
  const code = e.code ?? "";
  if (code === "pickup_invalid_pin") return "invalid_pin";
  if (code === "pickup_already_claimed") return "already_claimed";
  if (code === "pickup_token_stale") return "stale_token";
  if (code === "forbidden" || e.status === 403) return "forbidden";
  if (source === "qr" && ["internal_error", "validation_error", "pickup_not_applicable", "not_found"].includes(code)) return "wrong_qr";
  return "generic";
}

export function verifyErrorKey(kind: VerifyErrorKind): string {
  return `scan.errors.${kind}`;
}

/** Scanned text is a pickup QR token unless it is clearly a retail barcode (digits only, 8–14 long). */
export function looksLikeBarcode(data: string): boolean {
  return /^\d{8,14}$/.test(data.trim());
}
