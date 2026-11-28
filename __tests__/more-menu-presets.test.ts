import {
  MORE_MENU_BY_BUSINESS_ARCHETYPE,
  visibleMoreMenuItems,
} from "@/lib/more-menu-presets";

describe("more-menu-presets", () => {
  it("shows every More item when business archetype is null", () => {
    expect(visibleMoreMenuItems(null, false)).toEqual([
      "profile",
      "analytics",
      "scan",
      "pending",
      "settings",
    ]);
  });

  it("hides scan for market traders", () => {
    expect(visibleMoreMenuItems("market_trader", false)).not.toContain("scan");
    expect(visibleMoreMenuItems("market_trader", false)).toContain("pending");
  });

  it("respects the show-all override", () => {
    expect(visibleMoreMenuItems("market_trader", true)).toContain("scan");
  });

  it("covers all six business archetypes", () => {
    expect(Object.keys(MORE_MENU_BY_BUSINESS_ARCHETYPE)).toHaveLength(6);
  });
});