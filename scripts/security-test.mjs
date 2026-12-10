// Güvenlik testi: meşru akış (token al -> AI isteği) ve hız sınırı
const GAME_API = 'https://br-restless-meadow-bh6zjg1p-gameapi.compute.c-10.eu-central-1.aws.neon.tech';
const AI_API = 'https://br-restless-meadow-bh6zjg1p-aiproxy.compute.c-10.eu-central-1.aws.neon.tech';

const playerId = 'sec-test-' + Date.now();

// 1) Token al
const tokenRes = await fetch(`${GAME_API}/ai-token`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ playerId }),
});
console.log('1) Token endpoint HTTP:', tokenRes.status);
const { token, expiresIn } = await tokenRes.json();
console.log('   Token alındı:', token ? token.slice(0, 24) + '...' : 'YOK', '| TTL:', expiresIn, 'sn');

// 2) Token ile AI isteği
const aiRes = await fetch(`${AI_API}/ask`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'X-AI-Token': token },
  body: JSON.stringify({
    type: 'hint',
    language: 'tr',
    playerId,
    payload: { levelId: 2, targetFlowers: 15, targetCrates: 3, moves: 22, petName: 'Bunny' },
  }),
});
console.log('2) AI endpoint HTTP:', aiRes.status);

if (aiRes.ok && aiRes.body) {
  const reader = aiRes.body.getReader();
  const dec = new TextDecoder();
  let text = '';
  let buf = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop() ?? '';
    for (const line of lines) {
      const t = line.trim();
      if (!t.startsWith('data:')) continue;
      const p = t.slice(5).trim();
      if (!p || p === '[DONE]') continue;
      try {
        const evt = JSON.parse(p);
        if (evt.type === 'text-delta') text += evt.delta;
      } catch {}
    }
  }
  console.log('3) AI yanıtı:', text.slice(0, 180));
}

// 3) Eski (süresi dolmuş) token tekrar kullanılabilir mi? (replay testi)
const replay = await fetch(`${AI_API}/ask`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'X-AI-Token': token },
  body: JSON.stringify({ type: 'coach', language: 'tr', playerId, payload: {} }),
});
console.log('4) Aynı token ile 2. istek HTTP:', replay.status, '(60 sn geçerli olduğu için 200 beklenir)');
