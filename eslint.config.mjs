import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FlatCompat } from '@eslint/eslintrc';

// Next.js 15 + ESLint 9 (flat config). `eslint-config-next` ships eslintrc-style
// shareable configs, so we bridge them into flat config with FlatCompat. This is
// the pattern create-next-app generates for Next 15 and is what `next lint` and
// `next build` both consume.
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const compat = new FlatCompat({ baseDirectory: __dirname });

const eslintConfig = [
  ...compat.extends('next/core-web-vitals'),
  {
    ignores: ['.next/**', 'node_modules/**', 'coverage/**'],
  },
];

export default eslintConfig;