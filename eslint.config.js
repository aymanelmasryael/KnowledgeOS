import { fileURLToPath } from "node:url";
import path from "node:path";
import tseslint from "@typescript-eslint/eslint-plugin";
import tsparser from "@typescript-eslint/parser";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function workspaceConfig(workspacePath) {
  return {
    files: [`${workspacePath}/src/**/*.ts`],
    languageOptions: {
      parser: tsparser,
      parserOptions: {
        ecmaVersion: 2022,
        sourceType: "module",
        project: path.join(__dirname, workspacePath, "tsconfig.json"),
        tsconfigRootDir: __dirname,
      },
    },
    plugins: {
      "@typescript-eslint": tseslint,
    },
    rules: {
      ...tseslint.configs.recommended.rules,
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      "@typescript-eslint/explicit-function-return-type": "warn",
      "@typescript-eslint/no-explicit-any": "error",
      "no-console": ["warn", { allow: ["warn", "error"] }],
    },
  };
}

export default [
  workspaceConfig("kernel"),
  workspaceConfig("persistence"),
  workspaceConfig("graph"),
  workspaceConfig("search"),
  workspaceConfig("plugins"),
  workspaceConfig("api"),
  workspaceConfig("sdk/typescript"),
  {
    files: ["**/*.test.ts"],
    languageOptions: {
      parser: tsparser,
      parserOptions: {
        ecmaVersion: 2022,
        sourceType: "module",
      },
    },
    rules: {
      "@typescript-eslint/explicit-function-return-type": "off",
    },
  },
  {
    ignores: ["dist/", "node_modules/", "*.js"],
  },
];
