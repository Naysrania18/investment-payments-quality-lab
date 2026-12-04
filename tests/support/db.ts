import { DatabaseSync } from 'node:sqlite';
import { env } from './env.ts';

// Tests talk to the same SQLite file as the app (WAL mode allows this from parallel workers).
export function openTestDb(): DatabaseSync {
  const db = new DatabaseSync(env.dbPath);
  db.exec('PRAGMA busy_timeout = 5000;');
  return db;
}

// ---- Query helpers: let a test check the DATABASE, not just the API response ----

export function getBalanceCents(db: DatabaseSync, accountId: string): number {
  const row = db.prepare('SELECT balance_cents AS b FROM accounts WHERE id = ?').get(accountId) as { b: number };
  return row.b;
}

export function countTransfersFrom(db: DatabaseSync, accountId: string): number {
  const row = db.prepare('SELECT COUNT(*) AS n FROM transfers WHERE from_account_id = ?').get(accountId) as { n: number };
  return row.n;
}

// ---- Seed helpers ----

export function insertTransferHistory(db: DatabaseSync, fromAccountId: string, toAccountId: string, amountCents: number) {
  // Lets a test "spend" part of the daily limit without making many API calls.
  db.prepare('INSERT INTO transfers (id, from_account_id, to_account_id, amount_cents, created_at) VALUES (?, ?, ?, ?, ?)').run(
    `seed-${Math.random().toString(36).slice(2)}`,
    fromAccountId,
    toAccountId,
    amountCents,
    Date.now(),
  );
}

export function deleteAccountData(db: DatabaseSync, accountIds: string[]) {
  for (const id of accountIds) {
    db.prepare('DELETE FROM transfers WHERE from_account_id = ? OR to_account_id = ?').run(id, id);
    db.prepare('DELETE FROM accounts WHERE id = ?').run(id);
  }
}
