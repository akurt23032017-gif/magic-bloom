// AI_GATEWAY_SECRET üretir ve .env dosyasına ekler (tekrar çalıştırmak mevcut değeri korur).
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = join(__dirname, '..', '.env');

const KEY = 'AI_GATEWAY_SECRET';
const existing = existsSync(envPath) ? readFileSync(envPath, 'utf8') : '';
const match = existing.match(new RegExp(`^${KEY}=(.*)$`, 'm'));

if (match && match[1].trim().length >= 32) {
  console.log('AI_GATEWAY_SECRET zaten mevcut, değiştirilmedi.');
  process.exit(0);
}

const secret = randomBytes(48).toString('base64url');
const line = `${KEY}=${secret}\n`;

if (existing.includes(KEY)) {
  writeFileSync(envPath, existing.replace(new RegExp(`^${KEY}=.*$`, 'm'), line.trim()));
} else {
  writeFileSync(envPath, existing.endsWith('\n') || existing === '' ? existing + line : existing + '\n' + line);
}

console.log('AI_GATEWAY_SECRET üretildi ve .env dosyasına yazıldı.');
console.log('Uzunluk:', secret.length);
