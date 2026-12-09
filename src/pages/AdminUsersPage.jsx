import { useEffect, useState } from 'react';
import { Shield } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import {
  createUser,
  deleteUser,
  extractApiError,
  fetchUsers,
  updateUser,
} from '@/lib/api';
import { ROLES, ROLE_PERMISSIONS, hasPermission } from '@/lib/rbac';

const ROLE_BADGE = {
  admin: 'destructive',
  employee: 'secondary',
};

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const canManageUsers = hasPermission(currentUser, 'users:manage');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('employee');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let active = true;
    fetchUsers()
      .then((data) => {
        if (active) setUsers(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Failed to load team members.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setError('');
    setCreating(true);
    try {
      const created = await createUser({ fullName, email, password, role });
      setUsers((prev) => [...prev, created]);
      setFullName('');
      setEmail('');
      setPassword('');
      setRole('employee');
    } catch (err) {
      setError(extractApiError(err, 'Could not create user.'));
    } finally {
      setCreating(false);
    }
  };

  const handleRoleChange = async (userId, nextRole) => {
    setBusyId(userId);
    setError('');
    try {
      const updated = await updateUser(userId, { role: nextRole });
      setUsers((prev) =>
        prev.map((u) => ((u.id || u._id) === userId ? updated : u))
      );
    } catch (err) {
      setError(extractApiError(err, 'Could not update role.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (userId, currentActive) => {
    setBusyId(userId);
    setError('');
    try {
      const updated = await updateUser(userId, { isActive: !currentActive });
      setUsers((prev) =>
        prev.map((u) => ((u.id || u._id) === userId ? updated : u))
      );
    } catch (err) {
      setError(extractApiError(err, 'Could not update user status.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteUser = async (userId) => {
    setBusyId(userId);
    setError('');
    try {
      await deleteUser(userId);
      setUsers((prev) => prev.filter((u) => (u.id || u._id) !== userId));
    } catch (err) {
      setError(extractApiError(err, 'Could not delete user.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-8">
      <div className="space-y-6">
        <div className="flex items-center gap-2.5 border-b border-[#e4ddd3] pb-5">
          <span className="flex size-8 items-center justify-center rounded-md bg-[#9a3412]/10 text-[#9a3412]">
            <Shield className="size-4" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1c1917]">
              Role-Based Access Control
            </h1>
            <p className="text-sm text-[#6b655e]">
              {canManageUsers
                ? 'Manage team roles and permissions (Admin edit access).'
                : 'View team members, roles, and permissions (Read-only mode).'}
            </p>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-md border border-[#fecaca] bg-[#fef2f2] px-4 py-2.5 text-xs font-medium text-[#991b1b]"
          >
            {error}
          </p>
        )}

        <section className="grid gap-3 sm:grid-cols-2" aria-label="Role permissions">
          {ROLES.map((r) => (
            <div
              key={r}
              className="rounded-md border border-[#e4ddd3] bg-white p-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-[#1c1917]">
                  {r}
                </span>
                <Badge variant={ROLE_BADGE[r]}>{ROLE_PERMISSIONS[r].length} perms</Badge>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-[#6b655e]">
                {ROLE_PERMISSIONS[r].join(', ')}
              </p>
            </div>
          ))}
        </section>

        {canManageUsers && (
          <form
            onSubmit={handleCreateUser}
            className="space-y-4 rounded-md border border-[#e4ddd3] bg-white p-5"
          >
            <h2 className="text-sm font-semibold text-[#1c1917]">Add Team Member</h2>
            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <Label htmlFor="rbac-name" className="text-xs text-[#44403c]">
                  Full Name
                </Label>
                <Input
                  id="rbac-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  placeholder="Sam Patel"
                  className="mt-1 h-9 border-[#d6cec2] bg-white"
                />
              </div>
              <div>
                <Label htmlFor="rbac-email" className="text-xs text-[#44403c]">
                  Email
                </Label>
                <Input
                  id="rbac-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="sam@pulseworks.ai"
                  className="mt-1 h-9 border-[#d6cec2] bg-white"
                />
              </div>
              <div>
                <Label htmlFor="rbac-password" className="text-xs text-[#44403c]">
                  Password
                </Label>
                <Input
                  id="rbac-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="Min 6 chars"
                  className="mt-1 h-9 border-[#d6cec2] bg-white"
                />
              </div>
              <div>
                <Label htmlFor="rbac-role" className="text-xs text-[#44403c]">
                  Role
                </Label>
                <select
                  id="rbac-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="mt-1 flex h-9 w-full rounded-md border border-[#d6cec2] bg-white px-2.5 text-sm text-[#1c1917]"
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={creating}
                className="h-9 bg-[#9a3412] px-4 text-xs font-semibold text-[#faf8f5] hover:bg-[#7c2d12]"
              >
                {creating ? 'Adding...' : 'Create User'}
              </Button>
            </div>
          </form>
        )}

        <section className="rounded-md border border-[#e4ddd3] bg-white">
          <div className="border-b border-[#e4ddd3] px-5 py-3.5">
            <h2 className="text-sm font-semibold text-[#1c1917]">
              Team Members ({users.length})
            </h2>
          </div>

          {loading ? (
            <p className="p-5 text-xs text-[#78716c]">Loading users...</p>
          ) : (
            <ul className="divide-y divide-[#e4ddd3]">
              {users.map((u) => {
                const uid = u.id || u._id;
                const isSelf = String(uid) === String(currentUser?.id);
                return (
                  <li
                    key={uid}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#1c1917]">
                          {u.fullName}
                        </span>
                        {isSelf && (
                          <Badge variant="outline" className="text-[10px]">
                            You
                          </Badge>
                        )}
                        {u.isActive === false && (
                          <Badge variant="destructive" className="text-[10px]">
                            Deactivated
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-[#6b655e]">{u.email}</p>
                    </div>

                    {canManageUsers ? (
                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Role for ${u.fullName}`}
                          value={u.role || 'employee'}
                          disabled={busyId === uid}
                          onChange={(e) => handleRoleChange(uid, e.target.value)}
                          className="h-8 rounded border border-[#d6cec2] bg-[#faf8f5] px-2 text-xs font-medium text-[#1c1917]"
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                        {!isSelf && (
                          <>
                            <button
                              type="button"
                              disabled={busyId === uid}
                              onClick={() =>
                                handleToggleActive(uid, u.isActive !== false)
                              }
                              className="h-8 rounded border border-[#d6cec2] bg-white px-2.5 text-xs font-medium text-[#44403c] hover:bg-[#f3efe9] disabled:opacity-50"
                            >
                              {u.isActive === false ? 'Activate' : 'Deactivate'}
                            </button>
                            <button
                              type="button"
                              disabled={busyId === uid}
                              onClick={() => handleDeleteUser(uid)}
                              className="h-8 rounded px-2.5 text-xs font-medium text-[#78716c] hover:bg-[#fef2f2] hover:text-[#991b1b] disabled:opacity-50"
                            >
                              Remove
                            </button>
                          </>
                        )}
                      </div>
                    ) : (
                      <Badge variant={ROLE_BADGE[u.role] || 'secondary'}>
                        {u.role || 'employee'}
                      </Badge>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
