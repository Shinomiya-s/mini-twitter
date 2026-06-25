import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { initDb, getDb } from '../db/db';
import { requireAuth, AuthRequest } from '../middleware/auth.middleware';
import type { AuthResponse, User, RegisterInput, LoginInput } from '../types';

const SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-prod';

function userRowToUser(row: Record<string, unknown>): User {
  return {
    id: row.id as number,
    username: row.username as string,
    email: row.email as string,
    avatar_url: row.avatar_url ? String(row.avatar_url) : null,
    created_at: row.created_at as string,
  };
}

function signToken(user: User): string {
  return jwt.sign(
    { userId: user.id, username: user.username },
    SECRET,
  );
}

export function authRoutes(): Router {
  const router = Router();

  router.post('/register', async (_req, res) => {
    const { username, email, password } = _req.body as RegisterInput;

    if (!username || !email || !password) {
      res.status(400).json({ error: 'username, email, and password are required' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters' });
      return;
    }

    const db = await initDb();
    const existing = await db.get(
      'SELECT id FROM users WHERE email = ? OR username = ?',
      email,
      username,
    );
    if (existing) {
      res.status(409).json({ error: 'Email or username already taken' });
      return;
    }

    const hash = await bcrypt.hash(password, 10);
    await db.run(
      'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
      username,
      email,
      hash,
    );
    const idResult = await db.get('SELECT last_insert_rowid() as id');

    const user: User = {
      id: idResult.id as number,
      username,
      email,
      avatar_url: null,
      created_at: new Date().toISOString(),
    };

    res.status(201).json({ token: signToken(user), user } as AuthResponse);
  });

  router.post('/login', async (_req, res) => {
    const { email, password } = _req.body as LoginInput;

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    const db = await initDb();
    const row = await db.get('SELECT * FROM users WHERE email = ?', email) as Record<string, string | number> | undefined;
    if (!row) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const match = await bcrypt.compare(password, row.password_hash as string);
    if (!match) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const user = userRowToUser(row);
    res.json({ token: signToken(user), user } as AuthResponse);
  });

  router.get('/me', requireAuth, async (req: AuthRequest, res) => {
    const db = await getDb();
    const row = await db.get(
      'SELECT id, username, email, avatar_url, created_at FROM users WHERE id = ?',
      req.user!.userId,
    ) as Record<string, string | number> | undefined;
    if (!row) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ user: userRowToUser(row) });
  });

  return router;
}
