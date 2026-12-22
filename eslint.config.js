import js from "@eslint/js";
import globals from "globals";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";

export default [
  {
    ignores: ["coverage/**", "frontend/dist/**"]
  },
  {
    files: ["src/**/*.js", "tests/**/*.js", "eslint.config.js", "frontend/vite.config.js"],
    ...js.configs.recommended,
    languageOptions: {
      globals: globals.node
    }
  },
  {
    files: ["frontend/src/**/*.{js,jsx}"],
    ...js.configs.recommended,
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } }
    },
    plugins: {
      react,
      "react-hooks": reactHooks
    },
    rules: {
      ...js.configs.recommended.rules,
      "react/jsx-uses-vars": "error",
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error"
    }
  }
];
