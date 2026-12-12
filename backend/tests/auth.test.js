import { expect, test } from '@jest/globals';
import jwt from 'jsonwebtoken';
import { env } from 'node:process';
import { authorize, protect, requirePermission } from '../middleware/authMiddleware.js';

const assert = {
  equal: (actual, expected) => expect(actual).toBe(expected),
  match: (actual, regex) => expect(actual).toMatch(regex),
};

function createRes() {
  return {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
  };
}

test('protect rejects missing Bearer token with 401', async () => {
  const req = { headers: {} };
  const res = createRes();
  let nextErr = null;

  await protect(req, res, (err) => {
    nextErr = err;
  });

  assert.equal(res.statusCode, 401);
  assert.match(nextErr.message, /missing token/i);
});

test('protect rejects invalid JWT with 401', async () => {
  const req = { headers: { authorization: 'Bearer invalid.jwt.token' } };
  const res = createRes();
  let nextErr = null;

  await protect(req, res, (err) => {
    nextErr = err;
  });

  assert.equal(res.statusCode, 401);
  assert.match(nextErr.message, /invalid or expired token/i);
});

test('authorize allows matching role and blocks unauthorized role with 403', () => {
  const adminOnly = authorize('admin');

  const memberReq = { user: { role: 'member' } };
  const memberRes = createRes();
  let memberErr = null;
  adminOnly(memberReq, memberRes, (err) => {
    memberErr = err;
  });
  assert.equal(memberRes.statusCode, 403);
  assert.match(memberErr.message, /insufficient permissions/i);

  const adminReq = { user: { role: 'admin' } };
  const adminRes = createRes();
  let adminErr = null;
  adminOnly(adminReq, adminRes, (err) => {
    adminErr = err;
  });
  assert.equal(adminRes.statusCode, 200);
  assert.equal(adminErr, undefined);
});

test('JWT payload supports id and role verification', () => {
  const secret = env.JWT_SECRET || 'pulseworks-dev-secret-change-in-production';
  const token = jwt.sign({ id: '507f1f77bcf86cd799439011', role: 'admin' }, secret, {
    expiresIn: '1h',
  });
  const decoded = jwt.verify(token, secret);
  assert.equal(decoded.id, '507f1f77bcf86cd799439011');
  assert.equal(decoded.role, 'admin');
});

test('requirePermission enforces RBAC matrix across employee and admin', () => {
  const canCreateTasks = requirePermission('tasks:create');
  const canDeleteTasks = requirePermission('tasks:delete');
  const canManageUsers = requirePermission('users:manage');

  const employeeReq = { user: { role: 'employee' } };
  const employeeCreateRes = createRes();
  let employeeCreateErr = null;
  canCreateTasks(employeeReq, employeeCreateRes, (err) => {
    employeeCreateErr = err;
  });
  assert.equal(employeeCreateRes.statusCode, 403);
  assert.match(employeeCreateErr.message, /tasks:create/);

  const employeeRes = createRes();
  let employeeDeleteErr = null;
  canDeleteTasks(employeeReq, employeeRes, (err) => {
    employeeDeleteErr = err;
  });
  assert.equal(employeeRes.statusCode, 403);
  assert.match(employeeDeleteErr.message, /tasks:delete/);

  const employeeUsersRes = createRes();
  let employeeUsersErr = null;
  canManageUsers(employeeReq, employeeUsersRes, (err) => {
    employeeUsersErr = err;
  });
  assert.equal(employeeUsersRes.statusCode, 403);
  assert.match(employeeUsersErr.message, /users:manage/);

  const adminReq = { user: { role: 'admin' } };
  const adminDeleteRes = createRes();
  let adminDeleteErr = null;
  canDeleteTasks(adminReq, adminDeleteRes, (err) => {
    adminDeleteErr = err;
  });
  assert.equal(adminDeleteRes.statusCode, 200);
  assert.equal(adminDeleteErr, undefined);

  const adminUsersRes = createRes();
  let adminUsersErr = null;
  canManageUsers(adminReq, adminUsersRes, (err) => {
    adminUsersErr = err;
  });
  assert.equal(adminUsersRes.statusCode, 200);
  assert.equal(adminUsersErr, undefined);
});
