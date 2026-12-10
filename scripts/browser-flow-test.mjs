// Tarayıcı akışını taklit eder: cookie tabanlı oturum -> /token -> JWT
// (authClient.token() tarayıcıda aynı endpoint'i kullanır)
import './load-env.mjs';

const AUTH_URL = process.env.NEON_AUTH_BASE_URL;
const email = process.argv[2];
const password = process.argv[3] || 'Test1234!pass';

const headers = { 'Content-Type': 'application/json', Origin: 'http://localhost:5173' };

const signInRes = await fetch(`${AUTH_URL}/sign-in/email`, {
  method: 'POST',
  headers,
  body: JSON.stringify({ email, password }),
});
const cookie = signInRes.headers.get('set-cookie')?.split(';')[0];
const signInData = await signInRes.json();
console.log('1) Giris:', signInRes.status, '| session token:', signInData.token?.slice(0, 18) + '...');

// authClient.token() tarayıcıda cookie ile /token ister
const tokenRes = await fetch(`${AUTH_URL}/token`, {
  method: 'GET',
  headers: { Cookie: cookie, Origin: 'http://localhost:5173' },
});
const tokenData = await tokenRes.json();
console.log('2) /token:', tokenRes.status, tokenData.token ? '✅ JWT alındı' : '❌ JWT yok');

if (!tokenData.token) {
  console.log('   Yanıt:', JSON.stringify(tokenData).slice(0, 200));
  process.exit(1);
}

// Bu JWT ile gerçek AI çağrısı
const GAME_API = 'https://br-restless-meadow-bh6zjg1p-gameapi.compute.c-10.eu-central-1.aws.neon.tech';
const bearer = { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenData.token}` };

const tRes = await fetch(`${GAME_API}/ai-token`, {
  method: 'POST',
  headers: bearer,
  body: JSON.stringify({}),
});
const tData = await tRes.json();
console.log('3) AI token:', tRes.status, tData.token ? '✅' : JSON.stringify(tData).slice(0, 150));

// Profil guncelle (frontend syncPlayer akisi)
const pRes = await fetch(`${GAME_API}/player`, {
  method: 'POST',
  headers: bearer,
  body: JSON.stringify({ level: 5, stars: 12, gems: 250, coins: 1200, totalScore: 9999, gamesPlayed: 5, language: 'tr', activePetId: 'pet-fox' }),
});
const pData = await pRes.json();
console.log('4) Profil:', pRes.status, '|', pData.player?.player_name, '| lvl', pData.player?.level, '|', pData.player?.email);
