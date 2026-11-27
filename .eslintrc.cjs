module.exports = {
  root: true,
  parser: "@typescript-eslint/parser",
  plugins: ["@typescript-eslint", "react", "react-hooks"],
  extends: ["eslint:recommended", "plugin:@typescript-eslint/recommended", "plugin:react-hooks/recommended"],
  env: { es2022: true, node: true },
  rules: {
    // i18n keys only: JSX must not contain raw text (visible copy goes through t()).
    "react/jsx-no-literals": ["error", { noStrings: false, allowedStrings: [] }],
    // Money is integer ngwee; no float math on it.
    "no-restricted-syntax": ["error", { selector: "CallExpression[callee.name='parseFloat']", message: "No parseFloat: money is integer ngwee." }]
  },
  ignorePatterns: ["node_modules", ".expo", "babel.config.js"]
};
