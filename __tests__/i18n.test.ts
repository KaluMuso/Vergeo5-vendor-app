import { allKeys, t } from "@/i18n";
import * as fs from "fs";
import * as path from "path";

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
}
describe("i18n", () => {
  it("plural and values", () => { expect(t("orders.items", { count: 1 })).toBe("1 item"); expect(t("orders.items", { count: 3 })).toBe("3 items"); expect(t("scan.barcode", { code: "X" })).toBe("Barcode: X"); });
  it("missing key returns key", () => { expect(t("nope.nope")).toBe("nope.nope"); });
  it("every static t('key') used in source exists", () => {
    const keys = new Set(allKeys());
    const root = path.join(__dirname, "..");
    const files = [...walk(path.join(root, "app")), ...walk(path.join(root, "src"))].filter((f) => /\.tsx?$/.test(f));
    const missing: string[] = [];
    for (const f of files) for (const m of fs.readFileSync(f, "utf8").matchAll(/\bt\("([a-z][\w.-]*)"/g)) if (!keys.has(m[1]!)) missing.push(`${path.basename(f)}:${m[1]}`);
    expect(missing).toEqual([]);
  });
  it("action keys cover every vendor action", () => { for (const a of ["confirm", "reject", "pack", "ship", "ready-for-collection", "ready-for-pickup"]) expect(t(`action.${a}`)).not.toBe(`action.${a}`); });
});
