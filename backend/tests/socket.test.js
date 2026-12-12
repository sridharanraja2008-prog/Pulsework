import { describe, expect, it } from '@jest/globals';
import http from 'node:http';
import express from 'express';

const assert = {
  equal: (actual, expected) => expect(actual).toBe(expected),
  deepEqual: (actual, expected) => expect(actual).toEqual(expected),
};
import {
  AUTH_COOKIE_NAME,
  extractTokenFromHeaders,
  parseCookies,
} from '../middleware/authMiddleware.js';
import Activity from '../models/Activity.js';
import { formatActivity } from '../services/activityService.js';
import { getIO, initSocketServer } from '../socket/socketServer.js';

describe('Socket.IO & HttpOnly Cookie Auth Helpers', () => {
  it('parses HttpOnly cookie header and extracts pulseworks_token', () => {
    const cookieHeader = `other=123; ${AUTH_COOKIE_NAME}=abc.def.ghi; theme=warm`;
    const parsed = parseCookies(cookieHeader);
    assert.equal(parsed[AUTH_COOKIE_NAME], 'abc.def.ghi');
    assert.equal(
      extractTokenFromHeaders({ cookie: cookieHeader }),
      'abc.def.ghi'
    );
  });

  it('prefers Bearer token when both Authorization header and cookie exist', () => {
    const token = extractTokenFromHeaders({
      authorization: 'Bearer bearer.jwt.token',
      cookie: `${AUTH_COOKIE_NAME}=cookie.jwt.token`,
    });
    assert.equal(token, 'bearer.jwt.token');
  });

  it('validates Activity model schema fields', async () => {
    const doc = new Activity({
      type: 'task:assigned',
      category: 'task',
      message: 'Admin assigned task "Deploy" to Sam.',
      performedBy: '507f1f77bcf86cd799439011',
      performedByName: 'Admin',
      targetUser: '507f1f77bcf86cd799439012',
      targetUsers: ['507f1f77bcf86cd799439012'],
    });

    await doc.validate();

    const formatted = formatActivity(doc, '507f1f77bcf86cd799439012');
    assert.equal(formatted.type, 'task:assigned');
    assert.equal(formatted.unread, true);
    assert.deepEqual(formatted.targetUsers, ['507f1f77bcf86cd799439012']);
  });

  it('attaches Socket.IO server to Express app and HTTP server', () => {
    const app = express();
    const server = http.createServer(app);
    const io = initSocketServer(server, app);

    assert.equal(app.get('io'), io);
    assert.equal(getIO(), io);

    io.close();
    server.close();
  });
});
