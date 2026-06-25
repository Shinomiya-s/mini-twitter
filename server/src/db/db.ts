import { open } from 'sqlite';
import sqlite3 from 'sqlite3';
import { TABLES } from './tables';
import path from 'path';
import fs from 'fs';

const DB_PATH = path.join(process.cwd(), 'data', 'tweets.db');

let dbPromise: ReturnType<typeof open> | null = null;

export async function initDb(): Promise<ReturnType<typeof open>> {
  if (dbPromise) return dbPromise;

  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const instance = await open({
    filename: DB_PATH,
    driver: sqlite3.Database,
  });

  for (const sqlStmt of TABLES) {
    await instance.run(sqlStmt);
  }

  dbPromise = instance;
  return dbPromise;
}

export async function getDb(): Promise<ReturnType<typeof open>> {
  if (!dbPromise) throw new Error('Database not initialized. Call initDb() first.');
  return dbPromise;
}
