import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['node_modules/', 'demo/dist/', '_site/'] },
  js.configs.recommended,
  {
    files: ['**/*.{js,mjs,cjs}'],
    languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: { ...globals.node, ...globals.browser } },
    rules: { 'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' }] }
  },
  { files: ['**/*.cjs'], languageOptions: { sourceType: 'commonjs' } }
];
