/**
 * ESLint flat config.
 *
 * Uses Next.js's official rule sets (core web vitals + TypeScript). `next lint`
 * is deprecated and removed in Next 16, so linting runs through the ESLint CLI
 * directly (`npm run lint`). `next build` also picks this config up, so lint
 * errors fail the build before they can reach production.
 */
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

const config = [
  {
    ignores: [
      ".next/**",
      ".next-dev/**",
      "node_modules/**",
      "public/**", // generated/vendored assets (pdf.js worker, service worker)
      "next-env.d.ts",
    ],
  },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
];

export default config;
