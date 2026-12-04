import { test, expect, login } from '../support/fixtures.ts';
import { meta } from '../support/tags.ts';
import { expectSchema, accountSchema, errorSchema } from '../support/schemas.ts';

test.describe('GET /accounts/:id', () => {
  test('owner gets the account and matching schema', meta('PAY-102', 'smoke'), async ({ request, testData }) => {
    const { user, account } = testData.createUserWithAccount(123_456);
    const headers = await login(request, user.username);

    const res = await request.get(`/accounts/${account.id}`, { headers });
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('application/json');
    const body = await res.json();
    expectSchema(accountSchema, body);
    expect(body.balanceCents).toBe(123_456); // integer cents, exactly
    expect(body.ownerId).toBe(user.id);
  });

  test('no token -> 401', meta('PAY-103', 'smoke'), async ({ request, testData }) => {
    const { account } = testData.createUserWithAccount();
    const res = await request.get(`/accounts/${account.id}`);
    expect(res.status()).toBe(401);
    expectSchema(errorSchema, await res.json());
  });

  test('garbage token -> 401', meta('PAY-103', 'regression'), async ({ request, testData }) => {
    const { account } = testData.createUserWithAccount();
    const res = await request.get(`/accounts/${account.id}`, { headers: { Authorization: 'Bearer not.a.jwt' } });
    expect(res.status()).toBe(401);
  });

  // 401 = "who are you?" (no valid identity).  403 = "I know you, but this is not yours."
  test('valid token but someone else\'s account -> 403', meta('PAY-103', 'smoke'), async ({ request, testData }) => {
    const owner = testData.createUserWithAccount();
    const intruder = testData.createUserWithAccount();
    const headers = await login(request, intruder.user.username);

    const res = await request.get(`/accounts/${owner.account.id}`, { headers });
    expect(res.status()).toBe(403);
    const body = await res.json();
    expectSchema(errorSchema, body);
    expect(JSON.stringify(body)).not.toContain(String(owner.account.balanceCents)); // no data leaks in the error
  });

  test('unknown account -> 404', meta('PAY-102', 'regression'), async ({ request, testData }) => {
    const { user } = testData.createUserWithAccount();
    const res = await request.get('/accounts/does-not-exist', { headers: await login(request, user.username) });
    expect(res.status()).toBe(404);
  });
});
