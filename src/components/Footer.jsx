import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';

export default function Footer() {
  const { isAuthenticated } = useAuth();

  return (
    <footer className="border-t border-[#e4ddd3] bg-[#faf8f5]">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-[#78716c] sm:flex-row sm:px-8">
        <span className="font-medium text-[#1c1917]">PulseWorks-AI</span>

        <nav className="flex items-center gap-5" aria-label="Footer navigation">
          <Link to="/" className="hover:text-[#1c1917]">
            Home
          </Link>
          <Link to="/dashboard" className="hover:text-[#1c1917]">
            Dashboard
          </Link>
          <Link to="/tasks" className="hover:text-[#1c1917]">
            Tasks
          </Link>
          {isAuthenticated ? (
            <Link to="/profile" className="hover:text-[#1c1917]">
              Profile
            </Link>
          ) : (
            <>
              <Link to="/login" className="hover:text-[#1c1917]">
                Login
              </Link>
              <Link to="/register" className="hover:text-[#1c1917]">
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </footer>
  );
}
