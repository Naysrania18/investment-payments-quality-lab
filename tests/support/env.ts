import 'dotenv/config';

// Everything the tests need from the environment, in one place. No hardcoded secrets.
function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name}. Copy .env.example to .env (or set it in CI secrets).`);
  return value;
}

export const env = {
  baseUrl: `http://localhost:${process.env.PORT ?? 3100}`,
  dbPath: process.env.DB_PATH ?? 'data/test.db',
  demoPassword: required('DEMO_PASSWORD'),
};

// Seeded fake users (see app/seed.ts)
export const SEEDED = {
  alice: { id: 'user-alice', username: 'alice' },
  bob: { id: 'user-bob', username: 'bob' },
};

export const DAILY_LIMIT_CENTS = 1_000_000;
