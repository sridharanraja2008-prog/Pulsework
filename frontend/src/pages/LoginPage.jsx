import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { extractApiError } from '@/lib/api';

export default function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [forgotNotice, setForgotNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setForgotNotice('');
    setSubmitting(true);

    try {
      await login({ email, password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Sign in failed.'));
    } finally {
      setSubmitting(false);
    }
  }

  function handleForgotPassword(event) {
    event.preventDefault();
    setError('');
    setForgotNotice(
      email
        ? `Password reset link sent to ${email}.`
        : 'Enter your email above to request a password reset.'
    );
  }

  return (
    <main className="mx-auto flex min-h-[calc(100svh-140px)] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-md border border-[#e4ddd3] bg-white p-6 sm:p-8">
        <div className="border-b border-[#e4ddd3] pb-4">
          <h1 className="text-xl font-bold text-[#1c1917]">Sign in</h1>
          <p className="mt-1 text-xs text-[#6b655e]">
            Enter your email and password to continue.
          </p>
        </div>

        <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-1.5">
            <Label htmlFor="login-email" className="text-xs font-medium text-[#44403c]">
              Email
            </Label>
            <Input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="alex@pulseworks.ai"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="h-10 border-[#d6cec2] bg-white focus-visible:border-[#9a3412] focus-visible:ring-[#9a3412]/15"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="login-password" className="text-xs font-medium text-[#44403c]">
                Password
              </Label>
              <a
                href="#forgot-password"
                onClick={handleForgotPassword}
                className="text-xs font-medium text-[#6b655e] hover:text-[#1c1917] hover:underline"
              >
                Forgot Password?
              </a>
            </div>
            <Input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="h-10 border-[#d6cec2] bg-white focus-visible:border-[#9a3412] focus-visible:ring-[#9a3412]/15"
            />
          </div>

          <Button
            type="submit"
            disabled={submitting}
            className="h-10 w-full bg-[#9a3412] text-sm font-semibold text-[#faf8f5] hover:bg-[#7c2d12]"
          >
            {submitting ? 'Signing in...' : 'Login'}
          </Button>
        </form>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-xs font-medium text-[#991b1b]"
          >
            {error}
          </p>
        )}

        {forgotNotice && (
          <p
            role="status"
            className="mt-4 rounded border border-[#e4ddd3] bg-[#f5f1eb] px-3 py-2 text-xs font-medium text-[#1c1917]"
          >
            {forgotNotice}
          </p>
        )}

        <p className="mt-6 border-t border-[#e4ddd3] pt-4 text-center text-xs text-[#6b655e]">
          New here?{' '}
          <Link
            to="/register"
            className="font-semibold text-[#9a3412] underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    </main>
  );
}
