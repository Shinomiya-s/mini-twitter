import { useState, useEffect } from 'react';
import { getTimeline, createTweet } from '../api';
import { useAuth } from '../context/AuthContext';
import ComposeTweet from '../components/ComposeTweet';
import TweetCard from '../components/TweetCard';

export default function TimelinePage() {
  const { token, user } = useAuth();
  const [tweets, setTweets] = useState<
    { id: number; user_id: number; content: string; created_at: string; username?: string; is_follower?: boolean }[]
  >([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    getTimeline(token)
      .then((d) => {
        setTweets(d.tweets);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [token]);

  const handlePosted = (tweet: { id: number; user_id: number; content: string; created_at: string }) => {
    setTweets((prev) => [{
      ...tweet,
      username: user?.username || '',
      is_follower: false,
    }, ...prev]);
  };

  const handleDelete = (id: number) => {
    setTweets((prev) => prev.filter((t) => t.id !== id));
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading...</div>;

  return (
    <div className="mx-auto max-w-2xl border-x border-gray-800">
      <ComposeTweet token={token} onPosted={handlePosted} />
      {tweets.length === 0 ? (
        <div className="p-8 text-center text-gray-500">No tweets yet. Be the first!</div>
      ) : (
        tweets.map((t) => (
          <TweetCard key={t.id} tweet={t} onDelete={handleDelete} />
        ))
      )}
    </div>
  );
}
