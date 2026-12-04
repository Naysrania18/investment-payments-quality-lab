import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { signToken, verifyPassword } from '../auth.ts';

export function authRoutes(db: DatabaseSync) {
  const router = Router();

  // POST /auth/login {username, password} -> {token, userId}
  router.post('/login', (req, res) => {
    const { username, password } = req.body ?? {};
    if (typeof username !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'BAD_REQUEST', message: 'username and password are required' });
    }
    const user = db.prepare('SELECT id, password_hash FROM users WHERE username = ?').get(username) as
      | { id: string; password_hash: string }
      | undefined;
    // Same message for "unknown user" and "wrong password" so we don't leak which usernames exist.
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: 'INVALID_CREDENTIALS', message: 'Invalid username or password' });
    }
    res.json({ token: signToken(user.id), userId: user.id });
  });

  return router;
}
