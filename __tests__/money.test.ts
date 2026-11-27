import { formatK } from "@/lib/money";
describe("formatK", () => {
  it("formats ngwee", () => { expect(formatK(123456)).toBe("K1,234.56"); expect(formatK(5)).toBe("K0.05"); expect(formatK(0)).toBe("K0.00"); });
  it("rejects floats", () => { expect(() => formatK(10.5)).toThrow(); });
});
