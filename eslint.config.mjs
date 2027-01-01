/**
 * ESLint flat config: the recommended JavaScript and TypeScript rules, the
 * SolidJS reactivity rules for the application, browser and service worker
 * globals for the installable-app scripts in public/, and Node globals for the
 * data jobs, build scripts and browser test runners.
 */

import js from '@eslint/js';
import solid from 'eslint-plugin-solid/configs/typescript';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'public-dev/**',
      'node_modules/**',
      'public/a11y/**',
      'public/support/**',
      'public/theme-init.js',
      'data/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    ...solid,
    languageOptions: {
      globals: globals.browser,
    },
  },
  {
    files: ['public/pwa.js', 'public/float-tuck.js'],
    languageOptions: {
      sourceType: 'script',
      globals: globals.browser,
    },
  },
  {
    files: ['public/sw.js'],
    languageOptions: {
      sourceType: 'script',
      globals: globals.serviceworker,
    },
  },
  {
    files: ['scripts/**/*.ts', 'tests/**/*.{ts,mjs}', '.tools/**/*.mjs', '*.config.{ts,mjs}'],
    languageOptions: {
      globals: { ...globals.node, ...globals.browser },
    },
  },
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
);
