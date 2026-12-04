import type { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './auth.ts';
import { config } from './config.ts';

// Fake demo data only. INSERT OR IGNORE makes this safe to run on every start.
export function seed(db: DatabaseSync) {
  const hash = hashPassword(config.demoPassword);
  const addUser = db.prepare('INSERT OR IGNORE INTO users (id, username, password_hash) VALUES (?, ?, ?)');
  const addAccount = db.prepare('INSERT OR IGNORE INTO accounts (id, owner_id, name, balance_cents) VALUES (?, ?, ?, ?)');

  addUser.run('user-alice', 'alice', hash);
  addUser.run('user-bob', 'bob', hash);
  addAccount.run('acc-alice-checking', 'user-alice', 'Alice Checking', 250_000);
  addAccount.run('acc-alice-brokerage', 'user-alice', 'Alice Brokerage Cash', 1_000_000);
  addAccount.run('acc-bob-checking', 'user-bob', 'Bob Checking', 80_000);
}
