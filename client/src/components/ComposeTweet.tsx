import { useState } from 'react';
import { createTweet } from '../api';
import { useAuth } from '../context/AuthContext';

interface ComposeTweetProps {
  token: string | null;
  onPosted: (tweet: { id: number; user_id: number; content: string; created_at: string }) => void;
}

export default function ComposeTweet({ token, onPosted }: ComposeTweetProps) {
  const [content, setContent] = useState('');
  const { user } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || !token) return;
    try {
      const res = await createTweet(token, content);
      setContent('');
      onPosted(res.tweet);
    } catch (err) {
      console.error('Failed to create tweet:', err);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="border-b border-gray-800 px-4 py-3">
      <div className="flex gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-700 text-sm font-bold text-gray-400">
          {user?.username?.[0]?.toUpperCase() ?? '?'}
        </div>
        <textarea
          value={content}
          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setContent(e.target.value.slice(0, 280))}
          placeholder="What is happening?!"
          className="min-h-[60px] w-full resize-none bg-transparent text-xl text-white placeholder-gray-500 outline-none"
          rows={2}
        />
      </div>
      <div className="mt-2 flex items-center justify-between">
        <span className="text-xs text-gray-500">{content.length}/280</span>
        <button
          type="submit"
          disabled={!content.trim()}
          className="rounded-full bg-blue-500 px-5 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          Post
        </button>
      </div>
    </form>
  );
}
