// Readability rules for the 2.0 code (packages/fieldcraft, tooling/*).
// Prettier owns layout (100 columns); these rules catch what it cannot fix.
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";

export default tseslint.config(
  { ignores: ["dist/**", "node_modules/**", "coverage/**"] },
  ...tseslint.configs.recommended,
  prettier,
  {
    rules: {
      // Prettier wraps code but not comments or long strings.
      "max-len": ["error", { code: 100, ignoreUrls: true, ignoreRegExpLiterals: true }],
      curly: ["error", "all"],
      "max-statements-per-line": ["error", { max: 1 }],
      "no-nested-ternary": "error",
      "max-depth": ["error", 3],
      complexity: ["error", 12],
      "max-params": ["error", 4],
      "max-lines-per-function": ["error", { max: 60, skipBlankLines: true, skipComments: true }],
      eqeqeq: ["error", "always"],
      "prefer-const": "error",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
  {
    // Test blocks are long by nature; keep the line and nesting rules.
    files: ["**/__tests__/**", "**/*.test.ts", "**/*.test.tsx"],
    rules: {
      "max-lines-per-function": "off",
      complexity: "off",
    },
  },
);
