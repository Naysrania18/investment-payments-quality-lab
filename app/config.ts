import 'dotenv/config';

// All secrets come from environment variables. The app refuses to start without them.
function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable ${name} (see .env.example)`);
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 3100),
  dbPath: process.env.DB_PATH ?? 'data/app.db',
  jwtSecret: required('JWT_SECRET'),
  demoPassword: required('DEMO_PASSWORD'), // password given to the seeded fake users
  dailyLimitCents: 1_000_000, // $10,000.00 per source account per UTC day
  settleDelayMs: Number(process.env.SETTLE_DELAY_MS ?? 2000), // Pending -> Paid after this long
};
