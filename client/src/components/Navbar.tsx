import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-gray-800 bg-black px-4 py-3">
      <div className="mx-auto flex max-w-2xl items-center justify-between">
        <Link to="/" className="text-xl font-bold text-blue-400 hover:text-blue-300">
          Mini Twitter
        </Link>
        <div className="flex items-center gap-4">
          {user && (
            <>
              <Link to={`/profile/${user.id}`} className="text-sm text-gray-400 hover:text-white">
                @{user.username}
              </Link>
              <button onClick={handleLogout} className="text-sm text-gray-400 hover:text-white">
                Logout
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
