import { createHash, randomUUID } from 'node:crypto';
import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { requireAuth } from '../auth.ts';
import { config } from '../config.ts';

type AccountRow = { id: string; owner_id: string; balance_cents: number };
type TransferRow = { id: string; from_account_id: string; to_account_id: string; amount_cents: number; created_at: number };

// Status is derived from age, so there are no timers to lose on restart:
// younger than settleDelayMs -> PENDING, otherwise PAID.
const toJson = (t: TransferRow) => ({
  id: t.id,
  fromAccountId: t.from_account_id,
  toAccountId: t.to_account_id,
  amountCents: t.amount_cents,
  status: Date.now() - t.created_at >= config.settleDelayMs ? 'PAID' : 'PENDING',
  createdAt: new Date(t.created_at).toISOString(),
});

export function transferRoutes(db: DatabaseSync) {
  const router = Router();
  router.use(requireAuth);

  // GET /transfers/:id -> owner of the source account only
  router.get('/:id', (req, res) => {
    const t = db.prepare('SELECT * FROM transfers WHERE id = ?').get(req.params.id) as TransferRow | undefined;
    if (!t) return res.status(404).json({ error: 'NOT_FOUND', message: 'Transfer not found' });
    const from = db.prepare('SELECT owner_id FROM accounts WHERE id = ?').get(t.from_account_id) as { owner_id: string };
    if (from.owner_id !== req.userId) return res.status(403).json({ error: 'FORBIDDEN', message: 'Not your transfer' });
    res.json(toJson(t));
  });

  // POST /transfers  (header: Idempotency-Key)  body: {fromAccountId, toAccountId, amountCents}
  router.post('/', (req, res) => {
    const userId = req.userId!;
    const key = req.header('idempotency-key');
    if (!key) return res.status(400).json({ error: 'IDEMPOTENCY_KEY_REQUIRED', message: 'Idempotency-Key header is required' });

    const { fromAccountId, toAccountId, amountCents } = req.body ?? {};
    if (typeof fromAccountId !== 'string' || typeof toAccountId !== 'string') {
      return res.status(400).json({ error: 'BAD_REQUEST', message: 'fromAccountId and toAccountId are required' });
    }
    // Integer cents only: 10.5 or "10" or 0 or negative are all rejected.
    if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
      return res.status(400).json({ error: 'INVALID_AMOUNT', message: 'amountCents must be a positive integer' });
    }
    if (fromAccountId === toAccountId) {
      return res.status(400).json({ error: 'SAME_ACCOUNT', message: 'Cannot transfer to the same account' });
    }

    const requestHash = createHash('sha256').update(JSON.stringify({ fromAccountId, toAccountId, amountCents })).digest('hex');

    // BEGIN IMMEDIATE takes the write lock up front, so two concurrent requests with the
    // same key run one after the other: the second one sees the first one's saved response.
    db.exec('BEGIN IMMEDIATE');
    try {
      const saved = db.prepare('SELECT * FROM idempotency_keys WHERE user_id = ? AND key = ?').get(userId, key) as
        | { request_hash: string; status_code: number; response_body: string }
        | undefined;
      if (saved) {
        db.exec('COMMIT');
        if (saved.request_hash !== requestHash) {
          return res.status(409).json({ error: 'IDEMPOTENCY_KEY_REUSED', message: 'Key was used with a different request' });
        }
        return res.status(saved.status_code).set('Idempotent-Replay', 'true').json(JSON.parse(saved.response_body));
      }

      const reply = (status: number, body: object) => {
        // Only successful results are stored for replay; validation errors can be retried freely.
        if (status === 201) {
          db.prepare('INSERT INTO idempotency_keys VALUES (?, ?, ?, ?, ?)').run(userId, key, requestHash, status, JSON.stringify(body));
        }
        db.exec('COMMIT');
        return res.status(status).json(body);
      };

      const from = db.prepare('SELECT * FROM accounts WHERE id = ?').get(fromAccountId) as AccountRow | undefined;
      const to = db.prepare('SELECT * FROM accounts WHERE id = ?').get(toAccountId) as AccountRow | undefined;
      if (!from || !to) return reply(404, { error: 'NOT_FOUND', message: 'Account not found' });
      if (from.owner_id !== userId) return reply(403, { error: 'FORBIDDEN', message: 'You do not own the source account' });
      if (from.balance_cents < amountCents) {
        return reply(422, { error: 'INSUFFICIENT_FUNDS', message: 'Insufficient funds' });
      }

      const startOfDayUtc = new Date().setUTCHours(0, 0, 0, 0);
      const { total } = db
        .prepare('SELECT COALESCE(SUM(amount_cents), 0) AS total FROM transfers WHERE from_account_id = ? AND created_at >= ?')
        .get(fromAccountId, startOfDayUtc) as { total: number };
      if (total + amountCents > config.dailyLimitCents) {
        return reply(422, { error: 'DAILY_LIMIT_EXCEEDED', message: 'Daily transfer limit exceeded' });
      }

      const transfer: TransferRow = {
        id: randomUUID(),
        from_account_id: fromAccountId,
        to_account_id: toAccountId,
        amount_cents: amountCents,
        created_at: Date.now(),
      };
      db.prepare('INSERT INTO transfers VALUES (?, ?, ?, ?, ?)').run(...Object.values(transfer));
      db.prepare('UPDATE accounts SET balance_cents = balance_cents - ? WHERE id = ?').run(amountCents, fromAccountId);
      db.prepare('UPDATE accounts SET balance_cents = balance_cents + ? WHERE id = ?').run(amountCents, toAccountId);
      return reply(201, toJson(transfer));
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  });

  return router;
}
