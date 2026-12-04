import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { requireAuth } from '../auth.ts';

type AccountRow = { id: string; owner_id: string; name: string; balance_cents: number };

const toJson = (a: AccountRow) => ({
  id: a.id,
  ownerId: a.owner_id,
  name: a.name,
  balanceCents: a.balance_cents,
  currency: 'USD',
});

export function accountRoutes(db: DatabaseSync) {
  const router = Router();
  router.use(requireAuth);

  // GET /accounts -> only the caller's own accounts
  router.get('/', (req, res) => {
    const rows = db.prepare('SELECT * FROM accounts WHERE owner_id = ? ORDER BY name').all(req.userId!) as AccountRow[];
    res.json(rows.map(toJson));
  });

  // GET /accounts/:id -> 404 if missing, 403 if it belongs to someone else
  router.get('/:id', (req, res) => {
    const account = db.prepare('SELECT * FROM accounts WHERE id = ?').get(req.params.id) as AccountRow | undefined;
    if (!account) return res.status(404).json({ error: 'NOT_FOUND', message: 'Account not found' });
    if (account.owner_id !== req.userId) {
      return res.status(403).json({ error: 'FORBIDDEN', message: 'You do not own this account' });
    }
    res.json(toJson(account));
  });

  return router;
}
