import js from "@eslint/js";
import globals from "globals";

export default [
  js.configs.recommended,
  {
    files: ["src/**/*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: {
        ...globals.browser,
        ...globals.webextensions
      }
    },
    rules: {
      "no-unused-vars": "warn",
      "no-undef": "error",
      "no-duplicate-imports": "error",
      "no-redeclare": "error",
      "no-unreachable": "error",
      "no-extra-semi": "warn",
      "prefer-const": "warn"
    }
  }
];
