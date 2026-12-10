// /token endpoint'inden JWT almayi dener
import './load-env.mjs';

const AUTH_URL = process.env.NEON_AUTH_BASE_URL;
const email = process.argv[2];

const headers = { 'Content-Type': 'application/json', Origin: 'http://localhost:5173' };
const signInRes = await fetch(`${AUTH_URL}/sign-in/email`, {
  method: 'POST',
  headers,
  body: JSON.stringify({ email, password: 'Test1234!pass' }),
});

const setCookie = signInRes.headers.get('set-cookie');
const cookie = setCookie?.split(';')[0];
const data = await signInRes.json();
console.log('session_token:', data.token?.slice(0, 20), '...');
console.log('cookie:', cookie?.slice(0, 60), '...');

// Yöntem 1: Cookie header ile /token
const r1 = await fetch(`${AUTH_URL}/token`, {
  method: 'GET',
  headers: { Cookie: cookie, Origin: 'http://localhost:5173' },
});
const t1 = await r1.text();
console.log('\n[1] GET /token (cookie):', r1.status, t1.slice(0, 150));

// Yöntem 2: Authorization: Bearer session token ile /token
const r2 = await fetch(`${AUTH_URL}/token`, {
  method: 'GET',
  headers: { Authorization: `Bearer ${data.token}`, Origin: 'http://localhost:5173' },
});
const t2 = await r2.text();
console.log('[2] GET /token (bearer session):', r2.status, t2.slice(0, 150));

// Yöntem 3: POST /token
const r3 = await fetch(`${AUTH_URL}/token`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: 'http://localhost:5173' },
  body: JSON.stringify({}),
});
const t3 = await r3.text();
console.log('[3] POST /token (cookie):', r3.status, t3.slice(0, 150));
