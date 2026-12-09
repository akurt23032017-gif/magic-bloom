// Veritabanı doğrulama scripti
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

const ai = await c.query(
  'SELECT player_id, type, model, language, created_at FROM ai_usage ORDER BY id DESC LIMIT 3'
);
console.log('AI USAGE:', JSON.stringify(ai.rows, null, 1));

const lb = await c.query(
  'SELECT player_name, score, level, stars FROM leaderboard_entries ORDER BY score DESC LIMIT 3'
);
console.log('LEADERBOARD:', JSON.stringify(lb.rows, null, 1));

const pl = await c.query('SELECT id, player_name, level, total_score FROM players LIMIT 3');
console.log('PLAYERS:', JSON.stringify(pl.rows, null, 1));

await c.end();
