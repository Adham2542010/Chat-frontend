import { describe, it, expect, beforeAll } from 'vitest';
import { BASE, req, loginAdmin } from './helper.mjs';

let token;

describe('Auth API', () => {
  beforeAll(async () => {
    token = await loginAdmin();
  });

  it('GET /health → 200 + mongo connected', async () => {
    const { status, json } = await req('GET', '/health');
    expect(status).toBe(200);
    expect(json.mongodb.connected).toBe(true);
  });

  it('POST /auth/login valid → 200 + token, no password', async () => {
    const { status, json } = await req('POST', '/auth/login', {
      body: { email: 'admin@chat.com', password: 'admin123' }
    });
    expect(status).toBe(200);
    expect(json.token).toBeDefined();
    expect(json.password).toBeUndefined();
  });

  it('POST /auth/login wrong password → 401', async () => {
    const { status } = await req('POST', '/auth/login', {
      body: { email: 'admin@chat.com', password: 'wrongpassword' }
    });
    expect(status).toBe(401);
  });

  it('POST /auth/verify-email empty body → 400', async () => {
    const { status } = await req('POST', '/auth/verify-email', { body: {} });
    expect(status).toBe(400);
  });

  it('GET /users/me without token → 401', async () => {
    const { status } = await req('GET', '/users/me');
    expect(status).toBe(401);
  });

  it('GET /users/me invalid token → 401', async () => {
    const { status } = await req('GET', '/users/me', { token: 'invalid.token.here' });
    expect(status).toBe(401);
  });

  it('GET /users/me valid token → 200 + no password', async () => {
    expect(token).toBeDefined();
    const { status, json } = await req('GET', '/users/me', { token });
    expect(status).toBe(200);
    expect(json.password).toBeUndefined();
    expect(json._id).toBeDefined();
  });

  it('POST /auth/logout → 2xx', async () => {
    const { status } = await req('POST', '/auth/logout', { token });
    expect(status).toBeGreaterThanOrEqual(200);
    expect(status).toBeLessThan(300);
  });
});
