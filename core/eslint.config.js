import eslint from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.strict,
  {
    files: ["src/**/*.ts", "test/**/*.ts"],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/explicit-module-boundary-types": "error",
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "react",
              message: "core は UI を持たない。",
            },
            {
              name: "node:fs",
              message: "ファイル操作は app が担当する。",
            },
            {
              name: "node:fs/promises",
              message: "ファイル操作は app が担当する。",
            },
            {
              name: "node:child_process",
              message: "プロセス起動は app が担当する。",
            },
            {
              name: "node:path",
              message: "パス操作は app が担当する。",
            },
          ],
          patterns: [
            {
              group: ["@tauri-apps/*", "node:fs/*", "node:path/*"],
              message: "core は UI、ファイル、パス、プロセスに依存しない。",
            },
          ],
        },
      ],
    },
  },
);
