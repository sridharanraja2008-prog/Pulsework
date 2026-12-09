import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import AppLogo from '@/components/AppLogo';
import NotificationBell from '@/components/NotificationBell';
import { Button, buttonVariants } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'Tasks', to: '/tasks' },
  { label: 'AI Assistant', to: '/ai' },
  { label: 'Team & Roles', to: '/admin' },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    setMobileOpen(false);
    logout();
    navigate('/login');
  };

  const userInitial = user?.fullName?.[0]?.toUpperCase() || 'U';

  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside className="hidden w-52 shrink-0 flex-col justify-between border-r border-[#e4ddd3] bg-[#f5f1eb] p-5 md:flex">
        <div className="space-y-6">
          <Link to="/" className="flex items-center gap-2.5">
            <AppLogo />
            <span className="text-sm font-semibold tracking-tight text-[#1c1917]">
              PulseWorks-AI
            </span>
          </Link>

          <nav className="flex flex-col gap-1" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'rounded-md px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-[#eae3d8] text-[#1c1917]'
                      : 'text-[#57534e] hover:bg-[#efe9e0] hover:text-[#1c1917]'
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="border-t border-[#e4ddd3] pt-4">
          {isAuthenticated ? (
            <div className="space-y-2">
              <NotificationBell />
              <NavLink
                to="/profile"
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 rounded-md border px-2.5 py-2 text-sm transition-colors',
                    isActive
                      ? 'border-[#9a3412] bg-white text-[#1c1917]'
                      : 'border-[#e4ddd3] bg-[#faf8f5] text-[#1c1917] hover:border-[#c2b8aa]'
                  )
                }
              >
                <span className="flex size-6 shrink-0 items-center justify-center rounded bg-[#1c1917] text-xs font-semibold text-[#faf8f5]">
                  {userInitial}
                </span>
                <span className="min-w-0 flex-1 truncate text-xs font-medium">
                  {user.fullName}
                </span>
                <span className="rounded bg-[#eae3d8] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#57534e]">
                  {user.role || 'employee'}
                </span>
              </NavLink>
              <Button
                type="button"
                variant="outline"
                onClick={handleLogout}
                className="h-8 w-full border-[#d6cec2] bg-white text-xs text-[#44403c] hover:bg-[#f3efe9] hover:text-[#1c1917]"
              >
                Logout
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <Link
                to="/login"
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'sm' }),
                  'w-full border-[#d6cec2] bg-white text-[#1c1917] hover:bg-[#f3efe9]'
                )}
              >
                Login
              </Link>
              <Link
                to="/register"
                className={cn(
                  buttonVariants({ size: 'sm' }),
                  'w-full bg-[#9a3412] text-[#faf8f5] hover:bg-[#7c2d12]'
                )}
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="border-b border-[#e4ddd3] bg-[#f5f1eb] md:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2.5">
            <AppLogo className="size-7" />
            <span className="text-sm font-semibold tracking-tight text-[#1c1917]">
              PulseWorks-AI
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="rounded border border-[#d6cec2] bg-white px-2.5 py-1 text-xs font-medium text-[#1c1917]"
          >
            {mobileOpen ? 'Close' : 'Menu'}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-[#e4ddd3] bg-[#faf8f5] px-4 py-3">
            <nav className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'rounded-md px-3 py-2 text-sm font-medium',
                      isActive ? 'bg-[#eae3d8] text-[#1c1917]' : 'text-[#57534e]'
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            {isAuthenticated ? (
              <div className="mt-3 space-y-2 border-t border-[#e4ddd3] pt-3">
                <NotificationBell align="right" />
                <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    buttonVariants({ variant: 'outline', size: 'sm' }),
                    'w-full border-[#d6cec2] bg-white text-[#1c1917]'
                  )}
                >
                  Profile
                </Link>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleLogout}
                  className="w-full bg-[#1c1917] text-[#faf8f5] hover:bg-[#292524]"
                >
                  Logout
                </Button>
                </div>
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#e4ddd3] pt-3">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    buttonVariants({ variant: 'outline', size: 'sm' }),
                    'w-full border-[#d6cec2] bg-white text-[#1c1917]'
                  )}
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    buttonVariants({ size: 'sm' }),
                    'w-full bg-[#9a3412] text-[#faf8f5] hover:bg-[#7c2d12]'
                  )}
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        )}
      </header>
    </>
  );
}
