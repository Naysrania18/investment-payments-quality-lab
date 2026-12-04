import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import playwright from 'eslint-plugin-playwright';

export default tseslint.config(
  { ignores: ['node_modules/', 'playwright-report/', 'test-results/', 'data/', 'api-java/', 'app/public/'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    // Playwright "recommended" already bans waitForTimeout, page.pause, force clicks, networkidle, etc.
    ...playwright.configs['flat/recommended'],
    files: ['tests/**/*.ts'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      'playwright/no-wait-for-timeout': 'error', // no hard waits
      'playwright/no-force-option': 'error',
      'playwright/no-networkidle': 'error',
      'playwright/no-page-pause': 'error',
      'playwright/no-element-handle': 'error',
      'playwright/no-eval': 'error',
      'playwright/no-skipped-test': 'error',
      'playwright/no-focused-test': 'error',
      'playwright/prefer-web-first-assertions': 'error',
      'playwright/missing-playwright-await': 'error',
      'playwright/no-conditional-in-test': 'error',
      // Team convention: only getByRole / getByTestId / getByLabel, never CSS or XPath via page.locator()
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.property.name='locator']",
          message: 'Use getByRole / getByTestId instead of locator() with CSS or XPath.',
        },
      ],
      // Fixtures use `async ({}, use)` on purpose when they need no other fixture.
      'no-empty-pattern': 'off',
    },
  },
);
