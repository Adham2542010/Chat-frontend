import { describe, it, expect, beforeAll } from 'vitest';
import { req, loginAdmin } from './helper.mjs';

const NONEXISTENT_ID = '000000000000000000000000';
const INVALID_ID = 'not-an-id';

let token;

describe('Conversation API', () => {
  beforeAll(async () => {
    token = await loginAdmin();
  });

  it('GET /conversations/my-conversations → 200', async () => {
    const { status } = await req('GET', '/conversations/my-conversations', { token });
    expect(status).toBe(200);
  });

  it('POST /conversations/get-or-create invalid id → 400', async () => {
    const { status } = await req('POST', '/conversations/get-or-create', {
      token,
      body: { targetUserId: INVALID_ID }
    });
    expect(status).toBe(400);
  });

  it(`POST /conversations/get-or-create nonexistent user → 404`, async () => {
    const { status } = await req('POST', '/conversations/get-or-create', {
      token,
      body: { targetUserId: NONEXISTENT_ID }
    });
    expect(status).toBe(404);
  });

  it(`PATCH /conversations/${INVALID_ID}/archive → 400`, async () => {
    const { status } = await req('PATCH', `/conversations/${INVALID_ID}/archive`, { token });
    expect(status).toBe(400);
  });

  it(`PATCH /conversations/${NONEXISTENT_ID}/archive → 4xx (not 500)`, async () => {
    const { status } = await req('PATCH', `/conversations/${NONEXISTENT_ID}/archive`, { token });
    expect(status).toBeGreaterThanOrEqual(400);
    expect(status).toBeLessThan(500);
  });
});
