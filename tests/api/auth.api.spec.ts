import { test, expect } from '../support/fixtures.ts';
import { meta } from '../support/tags.ts';
import { expectSchema, loginSchema, errorSchema } from '../support/schemas.ts';
import { env } from '../support/env.ts';

test.describe('POST /auth/login', () => {
  test('returns a JWT for valid credentials', meta('PAY-101', 'smoke'), async ({ request, testData }) => {
    const { user } = testData.createUserWithAccount();
    const started = Date.now();
    const res = await request.post('/auth/login', { data: { username: user.username, password: env.demoPassword } });

    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('application/json');
    expect(Date.now() - started).toBeLessThan(1000); // simple response-time budget
    const body = await res.json();
    expectSchema(loginSchema, body);
    expect(body.userId).toBe(user.id);
    expect(body.token.split('.')).toHaveLength(3); // header.payload.signature
  });

  test('wrong password -> 401 with the same message as unknown user', meta('PAY-101', 'regression'), async ({ request, testData }) => {
    const { user } = testData.createUserWithAccount();
    const wrongPassword = await request.post('/auth/login', { data: { username: user.username, password: 'nope' } });
    const unknownUser = await request.post('/auth/login', { data: { username: 'no-such-user', password: 'nope' } });

    expect(wrongPassword.status()).toBe(401);
    expect(unknownUser.status()).toBe(401);
    expectSchema(errorSchema, await wrongPassword.json());
    // No user enumeration: both failures look identical.
    expect(await wrongPassword.json()).toEqual(await unknownUser.json());
  });

  test('missing fields -> 400', meta('PAY-101', 'regression'), async ({ request }) => {
    const res = await request.post('/auth/login', { data: { username: 'alice' } });
    expect(res.status()).toBe(400);
  });
});
