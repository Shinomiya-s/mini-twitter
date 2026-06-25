import { Router } from 'express';
import { initDb, getDb } from '../db/db';
import { requireAuth, AuthRequest } from '../middleware/auth.middleware';

export interface TweetRow {
  id: number;
  user_id: number;
  content: string;
  created_at: string;
  username?: string;
  is_follower?: number;
}

export function tweetRoutes(): Router {
  const router = Router();

  // GET /api/tweets — timeline
  router.get('/', requireAuth, async (_req, res) => {
    const authReq = _req as AuthRequest;
    const viewerId = authReq.user!.userId;
    const db = await initDb();

    const tweets = await db.all(
      `SELECT t.id, t.user_id, t.content, strftime('%s', t.created_at) AS created_at,
              u.username,
              (SELECT 1 FROM follows WHERE follower_id = ? AND followee_id = t.user_id) AS is_follower
       FROM tweets t
       JOIN users u ON t.user_id = u.id
       ORDER BY t.created_at DESC`,
      viewerId,
    ) as (TweetRow & { created_at: string })[];

    res.json({ tweets: tweets.map((t) => ({
      id: t.id,
      user_id: t.user_id,
      content: t.content,
      created_at: new Date(Number(t.created_at) * 1000).toISOString(),
      username: t.username || '',
      is_follower: !!t.is_follower,
    })) });
  });

  // POST /api/tweets — create tweet
  router.post('/', requireAuth, async (req: AuthRequest, res) => {
    const { content } = req.body as { content: string };
    if (!content || content.trim().length === 0) {
      res.status(400).json({ error: 'Tweet content is required' });
      return;
    }
    if (content.length > 280) {
      res.status(400).json({ error: 'Tweet must be 280 characters or less' });
      return;
    }

    const db = await getDb();
    await db.run(
      'INSERT INTO tweets (user_id, content) VALUES (?, ?)',
      req.user!.userId,
      content,
    );
    const idResult = await db.get('SELECT last_insert_rowid() as id');
    const tweetId = idResult.id as number;

    const tweet = await db.get(
      `SELECT t.id, t.user_id, t.content, strftime('%s', t.created_at) AS created_at, u.username
       FROM tweets t
       JOIN users u ON t.user_id = u.id
       WHERE t.id = ?`,
      tweetId,
    ) as (TweetRow & { created_at: string }) | undefined;

    res.status(201).json({ tweet: {
      id: tweet!.id,
      user_id: tweet!.user_id,
      content: tweet!.content,
      created_at: new Date(Number(tweet!.created_at) * 1000).toISOString(),
      username: tweet!.username || '',
      is_follower: false,
    } });
  });

  // DELETE /api/tweets/:id
  router.delete('/:id', requireAuth, async (req: AuthRequest, res) => {
    const db = await getDb();
    const tweet = await db.get('SELECT * FROM tweets WHERE id = ?', Number(req.params.id)) as { user_id: number } | undefined;

    if (!tweet) {
      res.status(404).json({ error: 'Tweet not found' });
      return;
    }
    if (tweet.user_id !== req.user!.userId) {
      res.status(403).json({ error: 'Not your tweet' });
      return;
    }

    await db.run('DELETE FROM tweets WHERE id = ?', Number(req.params.id));
    res.json({ success: true });
  });

  return router;
}
