import * as fs from "fs";
import * as path from "path";

const root = path.join(__dirname, "..");
const tabsDir = path.join(root, "app", "(tabs)");

describe("routes", () => {
  it("every tab registered in _layout has a screen file", () => {
    const layout = fs.readFileSync(path.join(tabsDir, "_layout.tsx"), "utf8");
    const names = [...layout.matchAll(/<Tabs\.Screen name="([\w-]+)"/g)].map((m) => m[1]!);
    expect(names.length).toBeGreaterThan(5);
    const missing = names.filter((n) => !fs.existsSync(path.join(tabsDir, `${n}.tsx`)));
    expect(missing).toEqual([]);
  });
  it("every screen file in (tabs) is registered", () => {
    const layout = fs.readFileSync(path.join(tabsDir, "_layout.tsx"), "utf8");
    const files = fs.readdirSync(tabsDir).filter((f) => f.endsWith(".tsx") && f !== "_layout.tsx").map((f) => f.replace(".tsx", ""));
    expect(files.filter((f) => !layout.includes(`name="${f}"`))).toEqual([]);
  });
  it("no screen uses MoMo or parseFloat", () => {
    const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
    const bad = [...walk(path.join(root, "app")), ...walk(path.join(root, "src"))]
      .filter((f) => /\.(tsx?|json)$/.test(f))
      .filter((f) => /MoMo|parseFloat/.test(fs.readFileSync(f, "utf8")) && !f.endsWith("payouts.tsx"));
    expect(bad).toEqual([]);
  });
});
