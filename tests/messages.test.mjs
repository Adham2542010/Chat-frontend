import { describe, it, expect, beforeAll } from 'vitest';
import { req, loginAdmin } from './helper.mjs';

const NONEXISTENT_ID = '000000000000000000000000';
const INVALID_ID = 'not-an-id';

let token;

describe('Message API', () => {
  beforeAll(async () => {
    token = await loginAdmin();
  });

  it(`GET /messages/${INVALID_ID} → 400 (invalid ObjectId)`, async () => {
    const { status } = await req('GET', `/messages/${INVALID_ID}`, { token });
    expect(status).toBe(400);
  });

  it(`GET /messages/${NONEXISTENT_ID} → 404 (not found)`, async () => {
    const { status } = await req('GET', `/messages/${NONEXISTENT_ID}`, { token });
    expect(status).toBe(404);
  });

  it('POST /messages invalid conversationId → 400', async () => {
    const { status } = await req('POST', '/messages', {
      token,
      body: { conversationId: INVALID_ID, content: 'hello' }
    });
    expect(status).toBe(400);
  });

  it(`POST /messages/${NONEXISTENT_ID}/delivered → 404`, async () => {
    const { status } = await req('POST', `/messages/${NONEXISTENT_ID}/delivered`, { token });
    expect(status).toBe(404);
  });

  it(`POST /messages/${NONEXISTENT_ID}/seen → 404`, async () => {
    const { status } = await req('POST', `/messages/${NONEXISTENT_ID}/seen`, { token });
    expect(status).toBe(404);
  });

  it(`PATCH /messages/${INVALID_ID} → 400 (invalid message id)`, async () => {
    const { status } = await req('PATCH', `/messages/${INVALID_ID}`, {
      token,
      body: { content: 'edited' }
    });
    expect(status).toBe(400);
  });

  it(`DELETE /messages/${INVALID_ID} → 400 (invalid message id)`, async () => {
    const { status } = await req('DELETE', `/messages/${INVALID_ID}`, { token });
    expect(status).toBe(400);
  });
});
