import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, loading, user } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <main className="mx-auto flex min-h-[calc(100svh-140px)] max-w-md items-center justify-center px-4">
        <p className="text-sm text-[#6b655e]">Verifying session...</p>
      </main>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (
    Array.isArray(allowedRoles) &&
    allowedRoles.length > 0 &&
    !allowedRoles.includes(user?.role)
  ) {
    return (
      <main className="mx-auto flex min-h-[calc(100svh-140px)] max-w-md items-center px-4">
        <div className="w-full rounded-md border border-[#fecaca] bg-[#fef2f2] p-6 text-center">
          <h1 className="text-lg font-bold text-[#991b1b]">Access Denied</h1>
          <p className="mt-1 text-xs text-[#7f1d1d]">
            You do not have permission to view this page.
          </p>
          <Link
            to="/dashboard"
            className="mt-4 inline-block rounded-md bg-[#9a3412] px-4 py-2 text-xs font-semibold text-[#faf8f5] hover:bg-[#7c2d12]"
          >
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  return children;
}
