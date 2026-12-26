function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export const BASE = 'http://localhost:5000/api';

export async function req(method, path, { token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  let res = await fetch(BASE + path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  // Retry once on rate limit
  if (res.status === 429) {
    await sleep(1000);
    res = await fetch(BASE + path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
  }
  let json;
  try { json = await res.json(); } catch { json = {}; }
  return { status: res.status, json };
}

export async function loginAdmin() {
  const { status, json } = await req('POST', '/auth/login', {
    body: { email: 'admin@chat.com', password: 'admin123' }
  });
  if (status === 200 && json.token) return json.token;
  return null;
}
