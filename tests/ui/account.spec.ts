import { test, expect } from '../support/fixtures.ts';
import { meta } from '../support/tags.ts';

// Uses the saved alice login (storageState) from the project config.
test.describe('Account balance', () => {
  test('shows the balance formatted as dollars', meta('PAY-102', 'smoke'), async ({ accountPage, aliceAccount }) => {
    await accountPage.goto();
    await expect(accountPage.balanceOf(aliceAccount.id)).toHaveText('$5,000.00');
  });

  test('does not show another user\'s accounts', meta('PAY-103', 'regression'), async ({ accountPage, bobAccount, aliceAccount }) => {
    await accountPage.goto();
    await expect(accountPage.balanceOf(aliceAccount.id)).toBeVisible();
    await expect(accountPage.balanceOf(bobAccount.id)).toHaveCount(0);
  });

  test('sign out returns to login', meta('PAY-101', 'regression'), async ({ page, accountPage }) => {
    await accountPage.goto();
    await accountPage.signOut.click();
    await expect(page).toHaveURL(/login\.html/);
  });
});
