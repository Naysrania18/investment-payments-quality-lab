import { test as base, expect, type APIRequestContext } from '@playwright/test';
import { LoginPage } from '../ui/pages/LoginPage.ts';
import { AccountPage } from '../ui/pages/AccountPage.ts';
import { TransferPage } from '../ui/pages/TransferPage.ts';
import { openTestDb } from './db.ts';
import { AccountBuilder, TestData } from './factory.ts';
import { SEEDED, env } from './env.ts';

type Fixtures = {
  testData: TestData; // isolated data for this test, removed afterwards
  loginPage: LoginPage;
  accountPage: AccountPage;
  transferPage: TransferPage;
  aliceAccount: { id: string; balanceCents: number }; // fresh account owned by seeded alice (the UI user)
  bobAccount: { id: string }; // fresh recipient account
};

export const test = base.extend<Fixtures>({
  testData: async ({}, use) => {
    const db = openTestDb();
    const data = new TestData(db);
    await use(data);
    data.cleanup();
    db.close();
  },
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  accountPage: async ({ page }, use) => use(new AccountPage(page)),
  transferPage: async ({ page }, use) => use(new TransferPage(page)),
  aliceAccount: async ({ testData }, use) => {
    await use(testData.createAccount(new AccountBuilder().ownedBy(SEEDED.alice.id).withName('UI Test Checking').withBalance(500_000)));
  },
  bobAccount: async ({ testData }, use) => {
    await use(testData.createAccount(new AccountBuilder().ownedBy(SEEDED.bob.id).withName('UI Test Savings').withBalance(0)));
  },
});

export { expect };

// ---- API helpers ----

export async function login(request: APIRequestContext, username: string, password = env.demoPassword) {
  const res = await request.post('/auth/login', { data: { username, password } });
  expect(res.status()).toBe(200);
  const { token } = await res.json();
  return { Authorization: `Bearer ${token}` };
}

export function transferBody(fromAccountId: string, toAccountId: string, amountCents: number) {
  return { fromAccountId, toAccountId, amountCents };
}
