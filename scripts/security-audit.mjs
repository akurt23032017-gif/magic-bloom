// Güvenlik denetimi: gizli anahtar build çıktısına sızmış mı?
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

// .env'den gerçek anahtarı oku
const env = readFileSync(join(root, '.env'), 'utf8');
const secret = (env.match(/^AI_GATEWAY_SECRET=(.*)$/m) || [])[1]?.trim();

if (!secret) {
  console.log('⚠️ .env içinde AI_GATEWAY_SECRET bulunamadı');
  process.exit(0);
}

console.log('Anahtar uzunluğu:', secret.length);

// dist klasörünü tara
const dist = join(root, 'dist');
let files = [];
function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) walk(p);
    else files.push(p);
  }
}
walk(dist);

console.log(`dist içinde ${files.length} dosya taranıyor...`);

let leaked = false;
for (const f of files) {
  const content = readFileSync(f, 'utf8');
  if (content.includes(secret)) {
    console.log('❌ SIZINTI BULUNDU:', f);
    leaked = true;
  }
  // kısmi sızıntı kontrolü: ilk 24 karakter
  if (content.includes(secret.slice(0, 24))) {
    console.log('❌ KISMİ SIZINTI:', f);
    leaked = true;
  }
}

if (!leaked) {
  console.log('✅ Gizli anahtar build çıktısında YOK.');
} else {
  console.log('⛔ Güvenlik sorunu: anahtar istemciye sızmış!');
  process.exit(1);
}

// Bonus: gateway token da sızmamalı
const gwToken = (env.match(/^NEON_AI_GATEWAY_TOKEN=(.*)$/m) || [])[1]?.trim();
if (gwToken) {
  let gwLeak = false;
  for (const f of files) {
    if (readFileSync(f, 'utf8').includes(gwToken)) {
      console.log('❌ Gateway token sızdı:', f);
      gwLeak = true;
    }
  }
  console.log(gwLeak ? '⛔ Gateway token istemciye sızmış!' : '✅ Gateway token build çıktısında YOK.');
}
