import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { hashPassword } from '../../app/auth.ts';
import { deleteAccountData } from './db.ts';
import { env } from './env.ts';

// ---- Builders: sensible defaults, override only what the test cares about ----

export class AccountBuilder {
  private account = { id: `acc-${randomUUID()}`, ownerId: '', name: 'Test Account', balanceCents: 100_000 };
  ownedBy(userId: string) { this.account.ownerId = userId; return this; }
  withBalance(cents: number) { this.account.balanceCents = cents; return this; }
  withName(name: string) { this.account.name = name; return this; }
  build() { return { ...this.account }; }
}

export class UserBuilder {
  private user = { id: `user-${randomUUID()}`, username: `tester-${randomUUID().slice(0, 8)}` };
  withUsername(name: string) { this.user.username = name; return this; }
  build() { return { ...this.user, password: env.demoPassword }; }
}

// ---- TestData: inserts rows and remembers them so cleanup() removes exactly what this test made ----

export class TestData {
  private userIds: string[] = [];
  private accountIds: string[] = [];
  private passwordHash = hashPassword(env.demoPassword);

  constructor(private db: DatabaseSync) {}

  createUser(builder = new UserBuilder()) {
    const user = builder.build();
    this.db.prepare('INSERT INTO users (id, username, password_hash) VALUES (?, ?, ?)').run(user.id, user.username, this.passwordHash);
    this.userIds.push(user.id);
    return user;
  }

  createAccount(builder: AccountBuilder) {
    const a = builder.build();
    this.db.prepare('INSERT INTO accounts (id, owner_id, name, balance_cents) VALUES (?, ?, ?, ?)').run(a.id, a.ownerId, a.name, a.balanceCents);
    this.accountIds.push(a.id);
    return a;
  }

  // Convenience: a user who owns one funded account
  createUserWithAccount(balanceCents = 100_000) {
    const user = this.createUser();
    const account = this.createAccount(new AccountBuilder().ownedBy(user.id).withBalance(balanceCents));
    return { user, account };
  }

  cleanup() {
    deleteAccountData(this.db, this.accountIds);
    for (const id of this.userIds) this.db.prepare('DELETE FROM users WHERE id = ?').run(id);
    // Idempotency keys belong to users, so they go too.
    for (const id of this.userIds) this.db.prepare('DELETE FROM idempotency_keys WHERE user_id = ?').run(id);
  }
}
