import { test, expect } from '../support/fixtures.ts';
import { meta } from '../support/tags.ts';
import { openTestDb, getBalanceCents } from '../support/db.ts';

test.describe('Transfer form', () => {
  test('transfer goes Pending then Paid and moves the money', meta('PAY-110', 'smoke'), async ({ transferPage, aliceAccount, bobAccount }) => {
    await transferPage.goto();
    await transferPage.send(aliceAccount.id, bobAccount.id, '25.50');

    await expect(transferPage.status).toHaveText('Pending');
    // Web-first assertion: retries until the server flips the status (~2s). No sleeping.
    await expect(transferPage.status).toHaveText('Paid', { timeout: 10_000 });

    const db = openTestDb();
    expect(getBalanceCents(db, aliceAccount.id)).toBe(500_000 - 2_550);
    expect(getBalanceCents(db, bobAccount.id)).toBe(2_550);
    db.close();
  });

  test('insufficient funds shows an error and moves nothing', meta('PAY-111', 'regression'), async ({ transferPage, aliceAccount, bobAccount }) => {
    await transferPage.goto();
    await transferPage.send(aliceAccount.id, bobAccount.id, '5000.01'); // balance is exactly $5,000.00
    await expect(transferPage.error).toContainText('Insufficient funds');

    const db = openTestDb();
    expect(getBalanceCents(db, aliceAccount.id)).toBe(500_000);
    db.close();
  });

  test('rejects a non-numeric amount in the browser', meta('PAY-112', 'regression'), async ({ transferPage, aliceAccount, bobAccount }) => {
    await transferPage.goto();
    await transferPage.send(aliceAccount.id, bobAccount.id, '12.345');
    await expect(transferPage.error).toHaveText('Enter a valid amount like 25.00');
  });
});
