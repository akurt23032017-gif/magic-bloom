// Auth entegrasyon testi: kayıt -> giriş -> JWT -> AI token -> AI -> skor
import './load-env.mjs';

const AUTH_URL = process.env.NEON_AUTH_BASE_URL;
const GAME_API = 'https://br-restless-meadow-bh6zjg1p-gameapi.compute.c-10.eu-central-1.aws.neon.tech';
const AI_API = 'https://br-restless-meadow-bh6zjg1p-aiproxy.compute.c-10.eu-central-1.aws.neon.tech';

const email = `magicbloom.test.${Date.now()}@example.com`;
const password = 'Test1234!pass';
const name = 'TestOyuncu';
const ORIGIN = 'http://localhost:5173';
const authHeaders = {
  'Content-Type': 'application/json',
  Origin: ORIGIN,
};

// 1) Kayıt ol
console.log('1) Kayıt olunuyor:', email);
const signUpRes = await fetch(`${AUTH_URL}/sign-up/email`, {
  method: 'POST',
  headers: authHeaders,
  body: JSON.stringify({ email, password, name }),
});
const signUpData = await signUpRes.json().catch(() => ({}));
console.log('   HTTP', signUpRes.status, signUpRes.ok ? 'OK' : JSON.stringify(signUpData).slice(0, 200));
if (!signUpRes.ok) process.exit(1);
const userId = signUpData.user?.id;
console.log('   userId:', userId);

// 2) Giriş yap
console.log('2) Giriş yapılıyor...');
const signInRes = await fetch(`${AUTH_URL}/sign-in/email`, {
  method: 'POST',
  headers: authHeaders,
  body: JSON.stringify({ email, password }),
});
const signInData = await signInRes.json().catch(() => ({}));
console.log('   HTTP', signInRes.status, signInRes.ok ? 'OK' : JSON.stringify(signInData).slice(0, 200));
const cookie = signInRes.headers.get('set-cookie')?.split(';')[0];
if (!cookie) { console.log('   Cookie yok!'); process.exit(1); }

// 3) Session cookie'den JWT al (tarayıcıdaki authClient.token() ile aynı akış)
console.log('3) JWT alınıyor (/token endpoint)...');
const jwtRes = await fetch(`${AUTH_URL}/token`, {
  method: 'GET',
  headers: { Cookie: cookie, Origin: ORIGIN },
});
const jwtData = await jwtRes.json().catch(() => ({}));
const token = jwtData.token;
console.log('   HTTP', jwtRes.status, token ? '✅ JWT alındı' : JSON.stringify(jwtData).slice(0, 200));
if (!token) process.exit(1);
console.log('   JWT:', token.slice(0, 30) + '...');

const bearer = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

// 4) Token'sız AI-token isteği -> 401 bekleniyor
console.log('4) JWT olmadan AI-token isteği (401 bekleniyor)...');
const noAuth = await fetch(`${GAME_API}/ai-token`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({}),
});
console.log('   HTTP', noAuth.status, noAuth.status === 401 ? '✅' : '⚠️');

// 5) JWT ile AI token
console.log('5) JWT ile AI-token alınıyor...');
const tokenRes = await fetch(`${GAME_API}/ai-token`, {
  method: 'POST',
  headers: bearer,
  body: JSON.stringify({}),
});
const tokenData = await tokenRes.json().catch(() => ({}));
console.log('   HTTP', tokenRes.status, tokenData.token ? '✅ token alındı' : JSON.stringify(tokenData).slice(0, 250));
if (!tokenData.token) process.exit(1);

// 6) Sahte isimle skor gönderme -> isim JWT'den alınmalı
console.log('6) Skor gönderiliyor (sahte isim gönderilerek test)...');
const scoreRes = await fetch(`${GAME_API}/score`, {
  method: 'POST',
  headers: bearer,
  body: JSON.stringify({ score: 7777, level: 4, stars: 3, playerName: 'HACKER', playerId: 'fake-id' }),
});
const scoreData = await scoreRes.json().catch(() => ({}));
console.log('   HTTP', scoreRes.status, '| kaydedilen isim:', scoreData.entry?.player_name, '(HACKER olmamalı)');

// 7) AI çağrısı
console.log('7) AI çağrısı yapılıyor...');
const aiRes = await fetch(`${AI_API}/ask`, {
  method: 'POST',
  headers: { ...bearer, 'X-AI-Token': tokenData.token },
  body: JSON.stringify({ type: 'hint', language: 'tr', payload: { levelId: 4, targetFlowers: 20, moves: 25, petName: 'Bunny' } }),
});
console.log('   HTTP', aiRes.status);
if (aiRes.ok && aiRes.body) {
  const reader = aiRes.body.getReader();
  const dec = new TextDecoder();
  let text = '', buf = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const ls = buf.split('\n'); buf = ls.pop() ?? '';
    for (const line of ls) {
      const t = line.trim();
      if (!t.startsWith('data:')) continue;
      const p = t.slice(5).trim();
      if (!p || p === '[DONE]') continue;
      try { const e = JSON.parse(p); if (e.type === 'text-delta') text += e.delta; } catch {}
    }
  }
  console.log('   AI yanıtı:', text.slice(0, 160));
} else {
  console.log('   AI hatası:', (await aiRes.text()).slice(0, 200));
}

// 8) Profil
console.log('8) Profil kaydediliyor...');
const profRes = await fetch(`${GAME_API}/player`, {
  method: 'POST',
  headers: bearer,
  body: JSON.stringify({ level: 4, stars: 9, gems: 100, coins: 500, totalScore: 7777, gamesPlayed: 4, language: 'tr', activePetId: 'pet-bunny' }),
});
const profData = await profRes.json().catch(() => ({}));
console.log('   HTTP', profRes.status, '| isim:', profData.player?.player_name, '| email:', profData.player?.email);

// 9) Leaderboard
console.log('9) Leaderboard okunuyor...');
const lbRes = await fetch(`${GAME_API}/leaderboard?limit=5`);
const lbData = await lbRes.json().catch(() => ({}));
console.log('   HTTP', lbRes.status, '| ilk kayıt:', lbData.entries?.[0]?.player_name, lbData.entries?.[0]?.score);

console.log('\n✅ Test tamamlandı');
console.log('Test email:', email);
console.log('Test password:', password);
