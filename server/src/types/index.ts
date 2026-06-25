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

export interface JWTPayload {
  userId: number;
  username: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  username: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}
