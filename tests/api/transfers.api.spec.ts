import { randomUUID } from 'node:crypto';
import { test, expect, login, transferBody } from '../support/fixtures.ts';
import { meta } from '../support/tags.ts';
import { expectSchema, transferSchema, errorSchema } from '../support/schemas.ts';
import { openTestDb, getBalanceCents, countTransfersFrom, insertTransferHistory } from '../support/db.ts';
import { DAILY_LIMIT_CENTS } from '../support/env.ts';

// Each test builds its own sender + receiver, so tests can run in parallel without touching each other.
function setup(testData: import('../support/factory.ts').TestData, senderCents: number) {
  const sender = testData.createUserWithAccount(senderCents);
  const receiver = testData.createUserWithAccount(0);
  return { sender, receiver };
}

test.describe('POST /transfers', () => {
  test('creates a PENDING transfer and moves integer cents', meta('PAY-110', 'smoke'), async ({ request, testData }) => {
    const { sender, receiver } = setup(testData, 10_000);
    const headers = { ...(await login(request, sender.user.username)), 'Idempotency-Key': randomUUID() };

    const started = Date.now();
    const res = await request.post('/transfers', { headers, data: transferBody(sender.account.id, receiver.account.id, 1_999) });
    expect(Date.now() - started).toBeLessThan(1000);

    expect(res.status()).toBe(201);
    expect(res.headers()['content-type']).toContain('application/json');
    const body = await res.json();
    expectSchema(transferSchema, body);
    expect(body.status).toBe('PENDING');

    const db = openTestDb();
    expect(getBalanceCents(db, sender.account.id)).toBe(8_001);
    expect(getBalanceCents(db, receiver.account.id)).toBe(1_999);
    db.close();
  });

  test('transfer becomes PAID after the settle delay', meta('PAY-110', 'regression'), async ({ request, testData }) => {
    const { sender, receiver } = setup(testData, 10_000);
    const headers = { ...(await login(request, sender.user.username)), 'Idempotency-Key': randomUUID() };
    const created = await (await request.post('/transfers', { headers, data: transferBody(sender.account.id, receiver.account.id, 100) })).json();

    // expect.poll retries until true: a web-first style check for APIs, no fixed sleep.
    await expect
      .poll(async () => (await (await request.get(`/transfers/${created.id}`, { headers })).json()).status, { timeout: 10_000 })
      .toBe('PAID');
  });

  test('missing Idempotency-Key -> 400', meta('PAY-114', 'regression'), async ({ request, testData }) => {
    const { sender, receiver } = setup(testData, 10_000);
    const headers = await login(request, sender.user.username);
    const res = await request.post('/transfers', { headers, data: transferBody(sender.account.id, receiver.account.id, 100) });
    expect(res.status()).toBe(400);
    expectSchema(errorSchema, await res.json());
  });

  test('401 without a token, 403 when the source account is not yours', meta('PAY-103', 'smoke'), async ({ request, testData }) => {
    const { sender, receiver } = setup(testData, 10_000);
    const data = transferBody(sender.account.id, receiver.account.id, 100);

    const noToken = await request.post('/transfers', { headers: { 'Idempotency-Key': randomUUID() }, data });
    expect(noToken.status()).toBe(401);

    const thief = testData.createUserWithAccount();
    const headers = { ...(await login(request, thief.user.username)), 'Idempotency-Key': randomUUID() };
    const forbidden = await request.post('/transfers', { headers, data });
    expect(forbidden.status()).toBe(403);

    const db = openTestDb();
    expect(getBalanceCents(db, sender.account.id)).toBe(10_000); // untouched
    db.close();
  });

  test('insufficient funds -> 422 and balances unchanged', meta('PAY-111', 'smoke'), async ({ request, testData }) => {
    const { sender, receiver } = setup(testData, 5_000);
    const headers = { ...(await login(request, sender.user.username)), 'Idempotency-Key': randomUUID() };
    const res = await request.post('/transfers', { headers, data: transferBody(sender.account.id, receiver.account.id, 5_001) });

    expect(res.status()).toBe(422);
    expect((await res.json()).error).toBe('INSUFFICIENT_FUNDS');
    const db = openTestDb();
    expect(getBalanceCents(db, sender.account.id)).toBe(5_000);
    expect(countTransfersFrom(db, sender.account.id)).toBe(0);
    db.close();
  });

  test('boundary: sending the exact balance succeeds and leaves 0', meta('PAY-111', 'regression'), async ({ request, testData }) => {
    const { sender, receiver } = setup(testData, 5_000);
    const headers = { ...(await login(request, sender.user.username)), 'Idempotency-Key': randomUUID() };
    const res = await request.post('/transfers', { headers, data: transferBody(sender.account.id, receiver.account.id, 5_000) });
    expect(res.status()).toBe(201);
    const db = openTestDb();
    expect(getBalanceCents(db, sender.account.id)).toBe(0);
    db.close();
  });

  // Invalid amounts: floats, strings, zero, negatives. Money must be a positive integer of cents.
  for (const [label, amount] of [['float 10.5', 10.5], ['string "100"', '100'], ['zero', 0], ['negative', -1], ['null', null]] as const) {
    test(`invalid amount (${label}) -> 400`, meta('PAY-112', 'regression'), async ({ request, testData }) => {
      const { sender, receiver } = setup(testData, 10_000);
      const headers = { ...(await login(request, sender.user.username)), 'Idempotency-Key': randomUUID() };
      const res = await request.post('/transfers', { headers, data: { fromAccountId: sender.account.id, toAccountId: receiver.account.id, amountCents: amount } });
      expect(res.status()).toBe(400);
      expect((await res.json()).error).toBe('INVALID_AMOUNT');
    });
  }

  test('transfer to the same account -> 400', meta('PAY-112', 'regression'), async ({ request, testData }) => {
    const { sender } = setup(testData, 10_000);
    const headers = { ...(await login(request, sender.user.username)), 'Idempotency-Key': randomUUID() };
    const res = await request.post('/transfers', { headers, data: transferBody(sender.account.id, sender.account.id, 100) });
    expect(res.status()).toBe(400);
  });

  test('unknown destination -> 404', meta('PAY-112', 'regression'), async ({ request, testData }) => {
    const { sender } = setup(testData, 10_000);
    const headers = { ...(await login(request, sender.user.username)), 'Idempotency-Key': randomUUID() };
    const res = await request.post('/transfers', { headers, data: transferBody(sender.account.id, 'acc-missing', 100) });
    expect(res.status()).toBe(404);
  });
});

test.describe('Daily limit', () => {
  test('exactly reaching the limit is allowed, one more cent is rejected', meta('PAY-115', 'regression'), async ({ request, testData }) => {
    const sender = testData.createUserWithAccount(DAILY_LIMIT_CENTS * 2);
    const receiver = testData.createUserWithAccount(0);
    const headers = await login(request, sender.user.username);

    const atLimit = await request.post('/transfers', {
      headers: { ...headers, 'Idempotency-Key': randomUUID() },
      data: transferBody(sender.account.id, receiver.account.id, DAILY_LIMIT_CENTS),
    });
    expect(atLimit.status()).toBe(201);

    const overLimit = await request.post('/transfers', {
      headers: { ...headers, 'Idempotency-Key': randomUUID() },
      data: transferBody(sender.account.id, receiver.account.id, 1),
    });
    expect(overLimit.status()).toBe(422);
    expect((await overLimit.json()).error).toBe('DAILY_LIMIT_EXCEEDED');
  });

  test('earlier transfers today count towards the limit', meta('PAY-115', 'regression'), async ({ request, testData }) => {
    const sender = testData.createUserWithAccount(DAILY_LIMIT_CENTS * 2);
    const receiver = testData.createUserWithAccount(0);
    const db = openTestDb();
    insertTransferHistory(db, sender.account.id, receiver.account.id, DAILY_LIMIT_CENTS - 500); // seed history directly in SQL
    db.close();

    const headers = await login(request, sender.user.username);
    const ok = await request.post('/transfers', { headers: { ...headers, 'Idempotency-Key': randomUUID() }, data: transferBody(sender.account.id, receiver.account.id, 500) });
    const tooMuch = await request.post('/transfers', { headers: { ...headers, 'Idempotency-Key': randomUUID() }, data: transferBody(sender.account.id, receiver.account.id, 1) });
    expect(ok.status()).toBe(201);
    expect(tooMuch.status()).toBe(422);
  });
});

test.describe('Idempotency', () => {
  test('same key + same body twice creates ONE transfer and replays the response', meta('PAY-114', 'smoke'), async ({ request, testData }) => {
    const { sender, receiver } = setup(testData, 10_000);
    const headers = { ...(await login(request, sender.user.username)), 'Idempotency-Key': randomUUID() };
    const data = transferBody(sender.account.id, receiver.account.id, 1_000);

    const first = await request.post('/transfers', { headers, data });
    const second = await request.post('/transfers', { headers, data });

    expect(first.status()).toBe(201);
    expect(second.status()).toBe(201);
    expect(second.headers()['idempotent-replay']).toBe('true');
    expect(await second.json()).toEqual(await first.json()); // same transfer id

    const db = openTestDb();
    expect(countTransfersFrom(db, sender.account.id)).toBe(1);
    expect(getBalanceCents(db, sender.account.id)).toBe(9_000); // debited once, not twice
    db.close();
  });

  test('parallel duplicate requests still create only one transfer', meta('PAY-114', 'regression'), async ({ request, testData }) => {
    const { sender, receiver } = setup(testData, 10_000);
    const headers = { ...(await login(request, sender.user.username)), 'Idempotency-Key': randomUUID() };
    const data = transferBody(sender.account.id, receiver.account.id, 1_000);

    const responses = await Promise.all([1, 2, 3, 4, 5].map(() => request.post('/transfers', { headers, data })));
    expect(responses.map((r) => r.status())).toEqual([201, 201, 201, 201, 201]);

    const db = openTestDb();
    expect(countTransfersFrom(db, sender.account.id)).toBe(1);
    db.close();
  });

  test('same key with a DIFFERENT body -> 409', meta('PAY-114', 'regression'), async ({ request, testData }) => {
    const { sender, receiver } = setup(testData, 10_000);
    const headers = { ...(await login(request, sender.user.username)), 'Idempotency-Key': randomUUID() };

    await request.post('/transfers', { headers, data: transferBody(sender.account.id, receiver.account.id, 1_000) });
    const res = await request.post('/transfers', { headers, data: transferBody(sender.account.id, receiver.account.id, 2_000) });
    expect(res.status()).toBe(409);
    expect((await res.json()).error).toBe('IDEMPOTENCY_KEY_REUSED');
  });

  test('different keys create different transfers', meta('PAY-114', 'regression'), async ({ request, testData }) => {
    const { sender, receiver } = setup(testData, 10_000);
    const auth = await login(request, sender.user.username);
    const data = transferBody(sender.account.id, receiver.account.id, 1_000);

    await request.post('/transfers', { headers: { ...auth, 'Idempotency-Key': randomUUID() }, data });
    await request.post('/transfers', { headers: { ...auth, 'Idempotency-Key': randomUUID() }, data });

    const db = openTestDb();
    expect(countTransfersFrom(db, sender.account.id)).toBe(2);
    db.close();
  });
});
