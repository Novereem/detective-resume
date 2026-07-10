import globals from "globals";
import tseslint from "typescript-eslint";
import pluginReact from "eslint-plugin-react";
import { defineConfig } from "eslint/config";

export default defineConfig([
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "out/**",
      "coverage/**",
      "next-env.d.ts",
    ],
  },
  {
    files: ["**/*.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    settings: { react: { version: "detect" } },
  },
  tseslint.configs.recommended,
  pluginReact.configs.flat.recommended,
  {
    rules: {
      // Next.js uses the automatic JSX runtime — no `React` import needed,
      // and prop-types are covered by TypeScript.
      "react/react-in-jsx-scope": "off",
      "react/prop-types": "off",
      // This is a TypeScript-first codebase; keep these as signal, not blockers.
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },
  {
    // react-three-fiber renders many intrinsic elements with props ESLint
    // treats as "unknown" DOM attributes (args, position, intensity, ...).
    files: [
      "src/components/DetectiveRoom/**/*.{ts,tsx}",
      "src/components/Models/**/*.{ts,tsx}",
      "src/components/Effects/**/*.{ts,tsx}",
      "src/components/CameraEffects/**/*.{ts,tsx}",
      "src/components/Puzzles/**/*.{ts,tsx}",
      "src/components/PlayerControls/**/*.{ts,tsx}",
      "src/components/Debug/**/*.{ts,tsx}",
    ],
    rules: { "react/no-unknown-property": "off" },
  },
  {
    files: ["**/__tests__/**/*.{ts,tsx}", "**/*.test.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      // Test mocks legitimately capture `this` from constructors.
      "@typescript-eslint/no-this-alias": "off",
    },
  },
]);
