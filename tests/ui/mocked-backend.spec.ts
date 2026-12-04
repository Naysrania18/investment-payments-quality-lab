import { test, expect } from '../support/fixtures.ts';
import { meta } from '../support/tags.ts';

// page.route intercepts the browser's network calls, so we can test failure and slowness
// that are hard to produce with the real backend.
test.describe('Transfer form with a mocked backend', () => {
  test('shows an error when the backend returns 503', meta('PAY-113', 'regression'), async ({ page, transferPage, aliceAccount, bobAccount }) => {
    await page.route('**/transfers', (route) =>
      route.request().method() === 'POST'
        ? route.fulfill({ status: 503, json: { error: 'UNAVAILABLE', message: 'Payments service unavailable' } })
        : route.continue(),
    );
    await transferPage.goto();
    await transferPage.send(aliceAccount.id, bobAccount.id, '10.00');
    await expect(transferPage.error).toHaveText('Transfer failed: Payments service unavailable');
    await expect(transferPage.submit).toBeEnabled(); // the user can retry
  });

  test('disables the button while a slow backend responds', meta('PAY-113', 'regression'), async ({ page, transferPage, aliceAccount, bobAccount }) => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    await page.route('**/transfers', async (route) => {
      if (route.request().method() !== 'POST') return route.continue();
      await gate; // hold the response until the test says go (deterministic, not a timer)
      await route.fulfill({ status: 503, json: { error: 'UNAVAILABLE', message: 'Slow and failed' } });
    });
    await transferPage.goto();
    await transferPage.send(aliceAccount.id, bobAccount.id, '10.00');

    await expect(transferPage.submit).toBeDisabled();
    await expect(transferPage.submit).toHaveText('Sending...');
    release();
    await expect(transferPage.submit).toBeEnabled();
  });
});
