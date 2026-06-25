import { Link } from 'react-router-dom';
import { useState } from 'react';
import { deleteTweet } from '../api';
import { useAuth } from '../context/AuthContext';

interface TweetCardProps {
  tweet: {
    id: number;
    user_id: number;
    content: string;
    created_at: string;
    username?: string;
    is_follower?: boolean;
  };
  onDelete: (id: number) => void;
}

export default function TweetCard({ tweet, onDelete }: TweetCardProps) {
  const { user, token } = useAuth();
  const [showConfirm, setShowConfirm] = useState(false);
  const isOwn = user?.id === tweet.user_id;

  const timeAgo = (date: string) => {
    const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h`;
    return `${Math.floor(hours / 24)}d`;
  };

  const handleDelete = async () => {
    if (!token) return;
    try {
      await deleteTweet(token, tweet.id);
      onDelete(tweet.id);
    } catch (err) {
      console.error('Failed to delete:', err);
    }
  };

  return (
    <div className="border-b border-gray-800 px-4 py-3 hover:bg-gray-900/50">
      <div className="flex gap-3">
        <Link to={`/profile/${tweet.user_id}`} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-700 text-sm font-bold text-gray-400 hover:opacity-80">
          {tweet.username?.[0]?.toUpperCase() ?? '?'}
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Link to={`/profile/${tweet.user_id}`} className="font-bold text-white truncate hover:opacity-80">
              {tweet.username}
            </Link>
            {tweet.is_follower && (
              <span className="rounded-full bg-blue-500/20 px-2 py-0.5 text-[10px] text-blue-400">
                FOLLOWING
              </span>
            )}
            <span className="text-sm text-gray-500">
              · {timeAgo(tweet.created_at)}
            </span>
          </div>
          <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-gray-200">
            {tweet.content}
          </p>
          {isOwn && (
            <div className="mt-2">
              {showConfirm ? (
                <div className="flex gap-2">
                  <button
                    onClick={handleDelete}
                    className="rounded px-3 py-1.5 text-xs font-bold text-red-400 hover:bg-red-500/10"
                  >
                    Delete
                  </button>
                  <button
                    onClick={() => setShowConfirm(false)}
                    className="rounded px-3 py-1.5 text-xs font-bold text-gray-400 hover:bg-gray-700"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowConfirm(true)}
                  className="text-xs text-gray-500 hover:text-red-400"
                >
                  Delete
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
