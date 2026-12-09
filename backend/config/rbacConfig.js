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

export function hasRolePermission(role, permission) {
  const perms = ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.employee;
  return perms.includes(permission);
}
