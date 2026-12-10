// Build ciktisinda Auth URL'inin gomuldugunu ve gizli anahtarin olmadigini dogrular
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const dist = "dist";
let files = [];
function walk(dir) {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) walk(p);
    else files.push(p);
  }
}
walk(dist);

const env = readFileSync(".env", "utf8");
const authUrl = (env.match(/^VITE_NEON_AUTH_URL=(.*)$/m) || [])[1]?.trim();

let found = false;
for (const f of files) {
  const c = readFileSync(f, "utf8");
  if (authUrl && c.includes(authUrl)) {
    console.log('✅ Auth URL bulundu:', f);
    found = true;
  }
}

if (!found) {
  console.log('❌ Auth URL build ciktisinda bulunamadi!');
  process.exit(1);
}

// Guvenilir olmayan degerler build'de olmamali
const forbidden = ['AI_GATEWAY_SECRET', 'NEON_AI_GATEWAY_TOKEN', 'DATABASE_URL'];
for (const key of forbidden) {
  const val = (env.match(new RegExp(`^${key}=(.*)$`, 'm')) || [])[1]?.trim();
  if (!val) continue;
  for (const f of files) {
    if (readFileSync(f, 'utf8').includes(val)) {
      console.log(`❌ ${key} build ciktisinda sizdi:`, f);
      process.exit(1);
    }
  }
  console.log(`✅ ${key} build ciktisinda YOK`);
}
