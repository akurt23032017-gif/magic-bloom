// Test verilerini temizler
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import pg from 'pg';

const __dirname = dirname(fileURLToPath(import.meta.url));
const envRaw = readFileSync(join(__dirname, '..', '.env'), 'utf8');
for (const line of envRaw.split('\n')) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m && !process.env[m[1]]) {
    process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const c = new pg.Client({
  connectionString: process.env.DATABASE_URL_UNPOOLED,
  ssl: { rejectUnauthorized: false },
});

await c.connect();
await c.query("DELETE FROM leaderboard_entries WHERE player_id LIKE 'test-%'");
await c.query("DELETE FROM ai_usage WHERE player_id LIKE 'test-%'");
await c.query("DELETE FROM level_scores WHERE player_id LIKE 'test-%'");
await c.query("DELETE FROM players WHERE id LIKE 'test-%'");
await c.query("DELETE FROM ai_usage WHERE player_id LIKE 'sec-test-%'");
await c.query("DELETE FROM rate_limits WHERE key LIKE '%test-%'");
await c.query("DELETE FROM rate_limits WHERE key LIKE 'ai_token_ip:%'");
await c.query("DELETE FROM rate_limits WHERE key LIKE 'ai_call_ip:%'");
await c.query("DELETE FROM leaderboard_entries WHERE player_name = 'TestOyuncu'");
await c.query("DELETE FROM players WHERE player_name = 'TestOyuncu'");
await c.query("DELETE FROM level_scores WHERE player_id NOT IN (SELECT id FROM players)");
await c.query("DELETE FROM ai_usage WHERE player_id NOT IN (SELECT id FROM players)");
console.log('Test data cleaned.');
await c.end();
