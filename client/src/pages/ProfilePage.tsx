import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getUserProfile, followUser, unfollowUser, createTweet } from '../api';
import { useAuth } from '../context/AuthContext';
import ComposeTweet from '../components/ComposeTweet';
import TweetCard from '../components/TweetCard';

export default function ProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { user, token } = useAuth();
  const [profileUser, setProfileUser] = useState<{
    id: number;
    username: string;
    email: string;
    avatar_url: string | null;
    created_at: string;
  } | null>(null);
  const [tweets, setTweets] = useState<
    { id: number; user_id: number; content: string; created_at: string; username?: string; is_follower?: boolean }[]
  >([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [followLoading, setFollowLoading] = useState(false);

  useEffect(() => {
    if (!token || !id) return;
    getUserProfile(token, Number(id))
      .then((d) => {
        setProfileUser(d.user);
        setTweets(d.tweets);
        setIsFollowing(d.is_following);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [token, id]);

  const handlePosted = (tweet: { id: number; user_id: number; content: string; created_at: string }) => {
    setTweets((prev) => [tweet, ...prev]);
  };

  const handleDelete = (tweetId: number) => {
    setTweets((prev) => prev.filter((t) => t.id !== tweetId));
  };

  const handleFollow = async () => {
    if (!token || !id) return;
    setFollowLoading(true);
    try {
      if (isFollowing) {
        await unfollowUser(token, Number(id));
      } else {
        await followUser(token, Number(id));
      }
      setIsFollowing((prev) => !prev);
    } catch (err) {
      console.error('Follow error:', err);
    } finally {
      setFollowLoading(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading...</div>;
  if (!profileUser) return <div className="p-8 text-center text-gray-500">User not found</div>;

  const isOwn = user?.id === profileUser.id;

  return (
    <div className="mx-auto max-w-2xl border-x border-gray-800">
      {!isOwn && token && (
        <div className="flex justify-end px-4 pt-3">
          <button
            onClick={handleFollow}
            disabled={followLoading}
            className={`rounded-full px-5 py-2 text-sm font-bold transition disabled:opacity-50 ${
              isFollowing
                ? 'border border-gray-600 bg-transparent text-white hover:bg-red-500/10 hover:border-red-500 hover:text-red-400'
                : 'bg-white text-black'
            }`}
          >
            {followLoading
              ? '...'
              : isFollowing
                ? 'Unfollow'
                : 'Follow'}
          </button>
        </div>
      )}

      <div className="border-b border-gray-800 px-4 py-3">
        <h1 className="text-xl font-bold text-white">@{profileUser.username}</h1>
        <p className="text-sm text-gray-500">
          Joined {new Date(profileUser.created_at).toLocaleDateString()}
        </p>
      </div>

      {isOwn && (
        <ComposeTweet token={token} onPosted={handlePosted} />
      )}

      {tweets.length === 0 ? (
        <div className="p-8 text-center text-gray-500">No tweets yet.</div>
      ) : (
        tweets.map((t) => (
          <TweetCard
            key={t.id}
            tweet={t}
            onDelete={handleDelete}
          />
        ))
      )}
    </div>
  );
}
