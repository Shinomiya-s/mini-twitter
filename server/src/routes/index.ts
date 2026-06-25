import { Router, type Express } from 'express';
import { initDb, getDb } from '../db/db';
import { authRoutes } from './auth.routes';
import { tweetRoutes } from './tweet.routes';
import { followRoutes } from './follow.routes';
import { userRoutes } from './user.routes';

export function registerRoutes(app: Express) {
  const api = Router();

  // DEV ONLY: reset all data
  api.delete('/dev/reset', async (_req, res) => {
    const db = await getDb();
    await db.run('DELETE FROM follows');
    await db.run('DELETE FROM tweets');
    await db.run('DELETE FROM users');
    res.json({ success: true });
  });

  api.use('/auth', authRoutes());
  api.use('/tweets', tweetRoutes());
  api.use('/follow', followRoutes());
  api.use('/users', userRoutes());

  app.use('/api', api);
}
