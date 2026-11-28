/** More-menu visibility by `vendors.business_archetype` (not merchandise `archetype`). */

export type MoreMenuItemKey = "profile" | "analytics" | "scan" | "pending" | "settings";

export const MORE_MENU_ITEM_KEYS: readonly MoreMenuItemKey[] = [
  "profile",
  "analytics",
  "scan",
  "pending",
  "settings",
] as const;

export type BusinessArchetype =
  | "market_trader"
  | "registered_retailer"
  | "service_professional"
  | "manufacturer"
  | "importer_wholesaler"
  | "event_organiser";

export const BUSINESS_ARCHETYPES: readonly BusinessArchetype[] = [
  "market_trader",
  "registered_retailer",
  "service_professional",
  "manufacturer",
  "importer_wholesaler",
  "event_organiser",
] as const;

type PresetRow = Record<MoreMenuItemKey, boolean>;

/** Navigation only — does not change API permissions. */
export const MORE_MENU_BY_BUSINESS_ARCHETYPE: Record<BusinessArchetype, PresetRow> = {
  market_trader: {
    profile: true,
    analytics: false,
    scan: false,
    pending: true,
    settings: true,
  },
  registered_retailer: {
    profile: true,
    analytics: true,
    scan: true,
    pending: true,
    settings: true,
  },
  service_professional: {
    profile: true,
    analytics: true,
    scan: false,
    pending: true,
    settings: true,
  },
  manufacturer: {
    profile: true,
    analytics: true,
    scan: true,
    pending: true,
    settings: true,
  },
  importer_wholesaler: {
    profile: true,
    analytics: true,
    scan: true,
    pending: true,
    settings: true,
  },
  event_organiser: {
    profile: true,
    analytics: true,
    scan: false,
    pending: true,
    settings: true,
  },
};

export function isBusinessArchetype(value: string | null | undefined): value is BusinessArchetype {
  if (!value) return false;
  return (BUSINESS_ARCHETYPES as readonly string[]).includes(value);
}

export function visibleMoreMenuItems(
  businessArchetype: string | null | undefined,
  showAllMenuItems: boolean,
): MoreMenuItemKey[] {
  if (showAllMenuItems || !isBusinessArchetype(businessArchetype)) {
    return [...MORE_MENU_ITEM_KEYS];
  }
  const preset = MORE_MENU_BY_BUSINESS_ARCHETYPE[businessArchetype];
  return MORE_MENU_ITEM_KEYS.filter((key) => preset[key]);
}