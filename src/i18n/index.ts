import en from "./en.json";

type Tree = { [k: string]: string | Tree };
const messages: Tree = en;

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
