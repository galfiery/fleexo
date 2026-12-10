// @ts-check
import eslint from '@eslint/js';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['eslint.config.mjs'],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  eslintPluginPrettierRecommended,
  {
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.jest,
      },
      sourceType: 'commonjs',
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-floating-promises': 'warn',
      '@typescript-eslint/no-unsafe-argument': 'warn',
      "prettier/prettier": ["error", { endOfLine: "auto" }],
    },
  },
  {
    // Tests build partial mocks and reach into private members on purpose:
    // the type-safety rules meant for production code only add noise here.
    files: ['**/*.spec.ts', 'src/testing/**/*.ts', 'test/**/*.ts'],
    rules: {
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      // Async mocks (async () => value) stand in for async dependencies.
      '@typescript-eslint/require-await': 'off',
      // expect(mock.method).toHaveBeenCalled() is the Jest idiom.
      '@typescript-eslint/unbound-method': 'off',
      // Partial DTOs are cast (`as any`, `as Dto`) to mark them as test
      // fixtures, even where the parameter would accept them as they are.
      '@typescript-eslint/no-unnecessary-type-assertion': 'off',
    },
  },
);
