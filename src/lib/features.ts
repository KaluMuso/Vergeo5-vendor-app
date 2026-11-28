/** Server features the app can use only once the API ships them. A 404/405 flips a feature off for this session. */
export type Feature = "devices" | "barcode";

const unsupported = new Set<Feature>();

export function isSupported(feature: Feature): boolean { return !unsupported.has(feature); }
export function markUnsupported(feature: Feature): void { unsupported.add(feature); }
export function resetFeatures(): void { unsupported.clear(); }

/** True when the API answered "no such route": the feature is not deployed yet (not a normal not-found). */
export function isMissingRoute(status: number, code: string | undefined): boolean {
  return status === 405 || (status === 404 && code === undefined);
}
