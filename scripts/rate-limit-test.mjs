// Hız sınırı testi: IP token limiti (saatte 20) aşılıyor mu?
const GAME_API = 'https://br-restless-meadow-bh6zjg1p-gameapi.compute.c-10.eu-central-1.aws.neon.tech';

console.log('IP başına token limiti testi (limit: 20/saat)');
let ok = 0, limited = 0, other = 0;

for (let i = 1; i <= 25; i++) {
  const res = await fetch(`${GAME_API}/ai-token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ playerId: `rl-test-${Date.now()}-${i}` }),
  });
  if (res.status === 200) ok++;
  else if (res.status === 429) limited++;
  else other++;
}

console.log(`  200 (izin): ${ok}`);
console.log(`  429 (limit): ${limited}`);
console.log(`  diğer: ${other}`);
console.log(limited > 0 ? '✅ Hız sınırı çalışıyor' : '⚠️ Hız sınırı devreye girmedi');
