import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["node_modules/**", "tests/**"] },
  js.configs.recommended,
  {
    files: ["extension/**/*.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: { ...globals.browser, ...globals.webextensions },
    },
    rules: {
      eqeqeq: "error",
      "no-var": "error",
      "prefer-const": "error",
      "no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
  {
    // classic (non-module) scripts
    files: ["extension/content/loader.js"],
    languageOptions: { sourceType: "script" },
  },
];
