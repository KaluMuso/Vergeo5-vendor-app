import en from "./en.json";
import analytics from "./screens/analytics.json";
import home from "./screens/home.json";
import listings from "./screens/listings.json";
import more from "./screens/more.json";
import payouts from "./screens/payouts.json";
import profile from "./screens/profile.json";
import stock from "./screens/stock.json";

type Tree = { [k: string]: string | Tree };
/** Core strings live in en.json. Each screen owns src/i18n/screens/<name>.json (own top-level key) so parallel work never collides. */
const messages: Tree = { ...(en as Tree), ...(home as Tree), ...(listings as Tree), ...(stock as Tree), ...(payouts as Tree), ...(profile as Tree), ...(analytics as Tree), ...(more as Tree) };

/** Looks up a dotted key; supports {name} values and a minimal ICU plural. Missing key returns the key. */
export function t(key: string, values: Record<string, string | number> = {}): string {
  let node: string | Tree | undefined = messages;
  for (const part of key.split(".")) {
    if (typeof node !== "object" || node === undefined) return key;
    node = node[part];
  }
  if (typeof node !== "string") return key;
  const plural = node.match(/^\{(\w+), plural, one \{([^}]*)\} other \{([^}]*)\}\}$/);
  if (plural) {
    const [, name, one, other] = plural;
    const n = Number(values[name as string] ?? 0);
    return (n === 1 ? one : other)!.replace("#", String(n));
  }
  return node.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? `{${k}}`));
}

export function allKeys(tree: Tree = messages, prefix = ""): string[] {
  return Object.entries(tree).flatMap(([k, v]) => (typeof v === "string" ? [`${prefix}${k}`] : allKeys(v, `${prefix}${k}.`)));
}
