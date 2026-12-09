import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { extractApiError } from '@/lib/api';
import { ROLES } from '@/lib/rbac';

export default function RegisterPage() {
  const { isAuthenticated, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('employee');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({ fullName, email, password, role });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Registration failed.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-[calc(100svh-140px)] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-md border border-[#e4ddd3] bg-white p-6 sm:p-8">
        <div className="border-b border-[#e4ddd3] pb-4">
          <h1 className="text-xl font-bold text-[#1c1917]">Create account</h1>
          <p className="mt-1 text-xs text-[#6b655e]">
            Fill in your details to get started.
          </p>
        </div>

        <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-1.5">
            <Label htmlFor="register-full-name" className="text-xs font-medium text-[#44403c]">
              Full Name
            </Label>
            <Input
              id="register-full-name"
              name="fullName"
              type="text"
              autoComplete="name"
              placeholder="Alex Rivera"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              className="h-10 border-[#d6cec2] bg-white focus-visible:border-[#9a3412] focus-visible:ring-[#9a3412]/15"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="register-email" className="text-xs font-medium text-[#44403c]">
              Email
            </Label>
            <Input
              id="register-email"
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
            <Label htmlFor="register-password" className="text-xs font-medium text-[#44403c]">
              Password
            </Label>
            <Input
              id="register-password"
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="h-10 border-[#d6cec2] bg-white focus-visible:border-[#9a3412] focus-visible:ring-[#9a3412]/15"
            />
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="register-confirm-password"
              className="text-xs font-medium text-[#44403c]"
            >
              Confirm Password
            </Label>
            <Input
              id="register-confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              placeholder="Re-enter password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className="h-10 border-[#d6cec2] bg-white focus-visible:border-[#9a3412] focus-visible:ring-[#9a3412]/15"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="register-role" className="text-xs font-medium text-[#44403c]">
              Role
            </Label>
            <select
              id="register-role"
              name="role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="flex h-10 w-full rounded-md border border-[#d6cec2] bg-white px-3 py-2 text-sm capitalize text-[#1c1917] transition-[color,box-shadow] outline-none focus-visible:border-[#9a3412] focus-visible:ring-3 focus-visible:ring-[#9a3412]/15"
            >
              {ROLES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <Button
            type="submit"
            disabled={submitting}
            className="h-10 w-full bg-[#9a3412] text-sm font-semibold text-[#faf8f5] hover:bg-[#7c2d12]"
          >
            {submitting ? 'Creating account...' : 'Create Account'}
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

        <p className="mt-6 border-t border-[#e4ddd3] pt-4 text-center text-xs text-[#6b655e]">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-[#9a3412] underline-offset-4 hover:underline"
          >
            Login here
          </Link>
        </p>
      </div>
    </main>
  );
}
