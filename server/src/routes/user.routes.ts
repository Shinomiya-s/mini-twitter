import { Router } from 'express';
import { getDb } from '../db/db';
import { requireAuth, AuthRequest } from '../middleware/auth.middleware';

export function userRoutes(): Router {
  const router = Router();

  // GET /api/users/:id
  router.get('/:id', requireAuth, async (req: AuthRequest, res) => {
    const viewerId = req.user!.userId;
    const targetId = Number(req.params.id);
    const db = await getDb();

    const user = await db.get(
      'SELECT id, username, email, avatar_url, strftime(\'%s\', created_at) AS created_at FROM users WHERE id = ?',
      targetId,
    ) as Record<string, unknown> | undefined;

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const tweets = await db.all(
      `SELECT t.id, t.user_id, t.content, strftime('%s', t.created_at) AS created_at, u.username
       FROM tweets t
       JOIN users u ON t.user_id = u.id
       WHERE t.user_id = ?
       ORDER BY t.created_at DESC`,
      targetId,
    );

    const follow = await db.get(
      'SELECT 1 FROM follows WHERE follower_id = ? AND followee_id = ?',
      viewerId,
      targetId,
    );

    res.json({
      user: {
        id: user.id as number,
        username: user.username as string,
        email: user.email as string,
        avatar_url: user.avatar_url ? String(user.avatar_url) : null,
        created_at: new Date(Number(user.created_at) * 1000).toISOString(),
      },
      tweets: (tweets as Record<string, unknown>[]).map((t) => ({
        id: t.id as number,
        user_id: t.user_id as number,
        content: t.content as string,
        created_at: new Date(Number(t.created_at as string) * 1000).toISOString(),
        username: (t.username as string) || '',
      })),
      is_following: !!follow,
    });
  });

  return router;
}
