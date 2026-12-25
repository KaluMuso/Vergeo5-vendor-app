import { existsSync, readdirSync } from "fs";
import { join } from "path";

// Expo only links native code for packages at the top of node_modules. One left
// under expo/node_modules builds fine and then crashes the app on start.
it("has no native Expo module hidden inside expo/node_modules", () => {
  const nested = join(__dirname, "..", "node_modules", "expo", "node_modules");
  const hidden = existsSync(nested)
    ? readdirSync(nested).filter((name) => existsSync(join(nested, name, "expo-module.config.json")))
    : [];
  expect(hidden).toEqual([]);
});
