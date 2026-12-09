export const ROLES = ['employee', 'admin'];

export const ROLE_PERMISSIONS = {
  admin: [
    'tasks:read',
    'tasks:create',
    'tasks:assign',
    'tasks:update',
    'tasks:delete',
    'users:read',
    'users:manage',
    'ai:use',
    'admin:panel',
  ],
  employee: [
    'tasks:read',
    'tasks:update',
    'users:read',
    'ai:use',
  ],
};

export function hasPermission(user, permission) {
  if (!user?.role) return false;
  const perms = ROLE_PERMISSIONS[user.role] || ROLE_PERMISSIONS.employee;
  return perms.includes(permission);
}

export function canEditTask(user, task) {
  if (!user || !task) return false;
  if (user.role === 'admin') return true;
  const owner = (task.assignedEmployee || '').trim().toLowerCase();
  const currentName = (user.fullName || '').trim().toLowerCase();
  return Boolean(owner && currentName && owner === currentName);
}
