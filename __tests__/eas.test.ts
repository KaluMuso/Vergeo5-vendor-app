import * as fs from "fs";
import * as path from "path";

describe("eas.json", () => {
  const eas = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "eas.json"), "utf8")) as { build: Record<string, { android?: { buildType?: string }; developmentClient?: boolean }> };
  it("has development, preview and production profiles", () => { expect(Object.keys(eas.build).sort()).toEqual(["development", "preview", "production"]); });
  it("dev client is used for push and scanner; Play gets an app bundle", () => {
    expect(eas.build.development!.developmentClient).toBe(true);
    expect(eas.build.production!.android!.buildType).toBe("app-bundle");
  });
  it("holds no secrets", () => { expect(fs.readFileSync(path.join(__dirname, "..", "eas.json"), "utf8")).not.toMatch(/token|secret|key/i); });
});
