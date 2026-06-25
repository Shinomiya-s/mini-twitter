import { Router } from 'express';
import { initDb, getDb } from '../db/db';
import { requireAuth, AuthRequest } from '../middleware/auth.middleware';

export function followRoutes(): Router {
  const router = Router();

  // POST /api/follow
  router.post('/', requireAuth, async (req: AuthRequest, res) => {
    const { followeeId } = req.body as { followeeId: number };
    const followerId = req.user!.userId;

    if (!followeeId || followeeId === followerId) {
      res.status(400).json({ error: 'Invalid followee' });
      return;
    }

    const db = await getDb();
    const followee = await db.get('SELECT id FROM users WHERE id = ?', followeeId);
    if (!followee) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const existing = await db.get(
      'SELECT 1 FROM follows WHERE follower_id = ? AND followee_id = ?',
      followerId,
      followeeId,
    );
    if (existing) {
      res.status(409).json({ error: 'Already following' });
      return;
    }

    await db.run('INSERT INTO follows (follower_id, followee_id) VALUES (?, ?)', followerId, followeeId);
    res.status(201).json({ success: true });
  });

  // DELETE /api/follow/:followeeId
  router.delete('/:followeeId', requireAuth, async (req: AuthRequest, res) => {
    const db = await getDb();
    await db.run(
      'DELETE FROM follows WHERE follower_id = ? AND followee_id = ?',
      req.user!.userId,
      req.params.followeeId,
    );
    res.json({ success: true });
  });

  return router;
}
