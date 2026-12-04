import { test, expect } from '../support/fixtures.ts';
import { meta } from '../support/tags.ts';
import { SEEDED, env } from '../support/env.ts';

// These tests check the login screen itself, so they start logged OUT.
test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Login', () => {
  test('valid credentials land on the accounts page', meta('PAY-101', 'smoke'), async ({ page, loginPage, accountPage }) => {
    await loginPage.goto();
    await loginPage.login(SEEDED.bob.username, env.demoPassword);
    await expect(page).toHaveURL(/account\.html/);
    await expect(accountPage.heading).toBeVisible();
  });

  test('wrong password shows an error and stays on the page', meta('PAY-101', 'regression'), async ({ page, loginPage }) => {
    await loginPage.goto();
    await loginPage.login(SEEDED.bob.username, 'definitely-wrong');
    await expect(loginPage.error).toHaveText('Invalid username or password');
    await expect(page).toHaveURL(/login\.html/);
  });

  test('account page redirects to login when signed out', meta('PAY-102', 'regression'), async ({ page, accountPage }) => {
    await accountPage.goto();
    await expect(page).toHaveURL(/login\.html/);
  });
});
