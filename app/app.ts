import express from 'express';
import { fileURLToPath } from 'node:url';
import type { DatabaseSync } from 'node:sqlite';
import { authRoutes } from './routes/auth.ts';
import { accountRoutes } from './routes/accounts.ts';
import { transferRoutes } from './routes/transfers.ts';

export function createApp(db: DatabaseSync) {
  const app = express();
  app.use(express.json());
  app.get('/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/auth', authRoutes(db));
  app.use('/accounts', accountRoutes(db));
  app.use('/transfers', transferRoutes(db));
  app.use(express.static(fileURLToPath(new URL('./public', import.meta.url))));
  app.get('/', (_req, res) => res.redirect('/login.html'));
  return app;
}
