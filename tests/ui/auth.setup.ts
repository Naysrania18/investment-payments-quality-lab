import { test as setup, expect } from '@playwright/test';
import { LoginPage } from './pages/LoginPage.ts';
import { SEEDED, env } from '../support/env.ts';

export const AUTH_FILE = 'playwright/.auth/alice.json';

// Runs once before the UI tests: log in through the real UI and save the browser state
// (localStorage holds the JWT). Every UI test then starts already logged in.
setup('log in as alice and save storageState', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(SEEDED.alice.username, env.demoPassword);
  await expect(page).toHaveURL(/account\.html/);
  await page.context().storageState({ path: AUTH_FILE });
});
