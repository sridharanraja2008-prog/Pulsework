import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { extractApiError } from '@/lib/api';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_AVATAR_EXTS = /\.(jpe?g|png|webp)$/i;

export default function ProfilePage() {
  const {
    user,
    isAuthenticated,
    updateProfile,
    uploadAvatar,
    removeAvatar,
    logout,
  } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState('');
  const [error, setError] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMessage('');
    setError('');
    try {
      await updateProfile({
        fullName,
        ...(password ? { password } : {}),
      });
      setPassword('');
      setSavedMessage('Profile updated in MongoDB.');
    } catch (err) {
      setError(extractApiError(err, 'Unable to update profile.'));
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError('');
    setSavedMessage('');

    if (!ALLOWED_AVATAR_TYPES.has(file.type) || !ALLOWED_AVATAR_EXTS.test(file.name)) {
      setError('Only JPG, JPEG, PNG, and WEBP files are allowed.');
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      setError('File must not exceed 2 MB.');
      return;
    }

    setUploadingAvatar(true);
    try {
      await uploadAvatar(file);
      setSavedMessage('Profile file uploaded to Cloudinary.');
    } catch (err) {
      setError(extractApiError(err, 'Could not upload profile file.'));
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setError('');
    setSavedMessage('');
    setUploadingAvatar(true);
    try {
      await removeAvatar();
      setSavedMessage('Profile file removed.');
    } catch (err) {
      setError(extractApiError(err, 'Could not remove profile file.'));
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const initial = user?.fullName?.[0]?.toUpperCase() || 'U';
  const hasUploadedAvatar = Boolean(user?.profileImage?.secure_url);

  return (
    <main className="mx-auto max-w-xl px-4 py-10 sm:px-8">
      <div className="rounded-md border border-[#e4ddd3] bg-white">
        <div className="flex items-center justify-between gap-4 border-b border-[#e4ddd3] px-6 py-5">
          <div className="flex items-center gap-3.5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-md border border-[#d6cec2] bg-[#1c1917] text-base font-bold text-[#faf8f5]">
              {initial}
            </span>
            <div>
              <h1 className="text-lg font-bold text-[#1c1917]">{user.fullName}</h1>
              <p className="text-xs text-[#6b655e]">{user.email}</p>
            </div>
          </div>
          <Badge variant="neutral" className="capitalize">
            {user.role || 'member'}
          </Badge>
        </div>

        <div className="space-y-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-[#e4ddd3] bg-[#faf8f5] p-3">
            <div>
              <p className="text-xs font-medium text-[#1c1917]">Profile Attachment</p>
              <p className="text-[11px] text-[#78716c]">
                {hasUploadedAvatar
                  ? 'File stored on Cloudinary (JPG, PNG, WEBP)'
                  : 'Optional JPG, PNG, or WEBP up to 2 MB'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label className="inline-flex cursor-pointer items-center rounded border border-[#d6cec2] bg-white px-3 py-1.5 text-xs font-medium text-[#1c1917] hover:bg-[#f3efe9]">
                {uploadingAvatar
                  ? 'Uploading...'
                  : hasUploadedAvatar
                    ? 'Replace'
                    : 'Upload'}
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  disabled={uploadingAvatar}
                  onChange={handleAvatarChange}
                  className="sr-only"
                />
              </label>
              {hasUploadedAvatar && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploadingAvatar}
                  onClick={handleRemoveAvatar}
                  className="h-7 border-[#fecaca] bg-white text-xs text-[#991b1b] hover:bg-[#fef2f2]"
                >
                  Remove
                </Button>
              )}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="profile-name" className="text-xs font-medium text-[#44403c]">
                Full Name
              </Label>
              <Input
                id="profile-name"
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-10 border-[#d6cec2] bg-white focus-visible:border-[#9a3412] focus-visible:ring-[#9a3412]/15"
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="profile-password"
                className="text-xs font-medium text-[#44403c]"
              >
                New Password (optional)
              </Label>
              <Input
                id="profile-password"
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Leave blank to keep current password"
                className="h-10 border-[#d6cec2] bg-white focus-visible:border-[#9a3412] focus-visible:ring-[#9a3412]/15"
              />
            </div>

            <Button
              type="submit"
              disabled={saving}
              className="h-10 w-full bg-[#9a3412] text-sm font-semibold text-[#faf8f5] hover:bg-[#7c2d12]"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </form>

          {error && (
            <p
              role="alert"
              className="rounded border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-xs font-medium text-[#991b1b]"
            >
              {error}
            </p>
          )}

          {savedMessage && (
            <p
              role="status"
              className="rounded border border-[#bbf7d0] bg-[#f0fdf4] px-3 py-2 text-xs font-medium text-[#166534]"
            >
              {savedMessage}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#e4ddd3] px-6 py-4">
          <span className="text-xs text-[#78716c]">
            {user.createdAt
              ? `Joined ${new Date(user.createdAt).toLocaleDateString()}`
              : 'Active session'}
          </span>
          <Button
            type="button"
            variant="outline"
            onClick={handleLogout}
            className="h-8 border-[#d6cec2] bg-white text-xs text-[#44403c] hover:bg-[#f3efe9]"
          >
            Logout
          </Button>
        </div>
      </div>
    </main>
  );
}
