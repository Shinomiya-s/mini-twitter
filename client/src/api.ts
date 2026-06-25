export interface User {
  id: number;
  username: string;
  email: string;
  avatar_url: string | null;
  created_at: string;
}

export interface Tweet {
  id: number;
  user_id: number;
  content: string;
  created_at: string;
  username?: string;
  is_follower?: boolean;
}

export interface ApiResponse<T> {
  user?: User;
  users?: User[];
  tweets?: Tweet[];
  token?: string;
  is_following?: boolean;
  success?: boolean;
  error?: string;
}

const BASE = '/api';

function headers(token: string | null): Record<string, string> {
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

export async function login(email: string, password: string) {
  const res = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json() as Promise<{ token: string; user: User }>;
}

export async function register(username: string, email: string, password: string) {
  const res = await fetch(`${BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, email, password }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json() as Promise<{ token: string; user: User }>;
}

export async function me(token: string) {
  const res = await fetch(`${BASE}/auth/me`, { headers: headers(token) });
  if (!res.ok) throw new Error('Failed to fetch user');
  return res.json() as Promise<{ user: User }>;
}

export async function getTimeline(token: string) {
  const res = await fetch(`${BASE}/tweets`, { headers: headers(token) });
  if (!res.ok) throw new Error('Failed to fetch timeline');
  return res.json() as Promise<{ tweets: Tweet[] }>;
}

export async function createTweet(token: string, content: string) {
  const res = await fetch(`${BASE}/tweets`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify({ content }),
  });
  if (!res.ok) throw new Error('Failed to create tweet');
  return res.json() as Promise<{ tweet: Tweet }>;
}

export async function deleteTweet(token: string, id: number) {
  const res = await fetch(`${BASE}/tweets/${id}`, {
    method: 'DELETE',
    headers: headers(token),
  });
  if (!res.ok) throw new Error('Failed to delete tweet');
  return res.json() as Promise<{ success: boolean }>;
}

export async function getUserProfile(token: string, id: number) {
  const res = await fetch(`${BASE}/users/${id}`, { headers: headers(token) });
  if (!res.ok) throw new Error('Failed to fetch user');
  return res.json() as Promise<{ user: User; tweets: Tweet[]; is_following: boolean }>;
}

export async function followUser(token: string, userId: number) {
  const res = await fetch(`${BASE}/follow`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify({ followeeId: userId }),
  });
  if (!res.ok) throw new Error('Failed to follow');
  return res.json() as Promise<{ success: boolean }>;
}

export async function unfollowUser(token: string, userId: number) {
  const res = await fetch(`${BASE}/follow/${userId}`, {
    method: 'DELETE',
    headers: headers(token),
  });
  if (!res.ok) throw new Error('Failed to unfollow');
  return res.json() as Promise<{ success: boolean }>;
}
