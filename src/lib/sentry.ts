import * as Sentry from "@sentry/react-native";
import Constants from "expo-constants";

const SECRET_KEY = /(token|secret|password|authorization|cookie|apikey|api_key|pin|msisdn|phone|email|otp)/i;
const PHONE = /\+?\d[\d\s-]{7,}\d/g;
const BEARER = /Bearer\s+[A-Za-z0-9._~+/=-]+/gi;

/** Redact obvious secrets and phone numbers before anything leaves the phone. */
export function scrubValue(value: unknown, depth = 0): unknown {
  if (depth > 6) return "[truncated]";
  if (typeof value === "string") return value.replace(BEARER, "Bearer [redacted]").replace(PHONE, "[redacted]");
  if (Array.isArray(value)) return value.map((v) => scrubValue(v, depth + 1));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = SECRET_KEY.test(k) ? "[redacted]" : scrubValue(v, depth + 1);
    }
    return out;
  }
  return value;
}

/**
 * Start error reporting. A strict no-op unless EXPO_PUBLIC_SENTRY_DSN is set at build time,
 * so dev, CI and builds without a DSN send nothing. Errors only: no tracing, no session replay.
 */
// Expo only inlines EXPO_PUBLIC_* values written as literal `process.env.EXPO_PUBLIC_X`
// references, so they are spelled out here rather than passing `process.env` around.
const buildEnv = (): Record<string, string | undefined> => ({
  EXPO_PUBLIC_SENTRY_DSN: process.env.EXPO_PUBLIC_SENTRY_DSN,
  EXPO_PUBLIC_SENTRY_ENVIRONMENT: process.env.EXPO_PUBLIC_SENTRY_ENVIRONMENT,
  EXPO_PUBLIC_SENTRY_RELEASE: process.env.EXPO_PUBLIC_SENTRY_RELEASE,
});

export function initSentry(env: Record<string, string | undefined> = buildEnv()): boolean {
  const dsn = env.EXPO_PUBLIC_SENTRY_DSN;
  if (!dsn) return false;
  Sentry.init({
    dsn,
    environment: env.EXPO_PUBLIC_SENTRY_ENVIRONMENT || (typeof __DEV__ !== "undefined" && __DEV__ ? "development" : "production"),
    release: env.EXPO_PUBLIC_SENTRY_RELEASE || `${Constants.expoConfig?.slug ?? "vergeo5-vendor-app"}@${Constants.expoConfig?.version ?? "0"}`,
    sendDefaultPii: false,
    tracesSampleRate: 0,
    enableAutoSessionTracking: true,
    beforeSend: (event) => scrubValue(event) as typeof event,
    beforeBreadcrumb: (crumb) => scrubValue(crumb) as typeof crumb,
  });
  Sentry.setTag("application", "vendor-app");
  return true;
}

export const wrapRoot = Sentry.wrap;
