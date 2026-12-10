// players tablosunun kolonlarini kontrol eder
import './load-env.mjs';
import pg from 'pg';

const c = new pg.Client({
  connectionString: process.env.DATABASE_URL_UNPOOLED,
  ssl: { rejectUnauthorized: false },
});
await c.connect();
const { rows } = await c.query(
  `SELECT column_name, data_type FROM information_schema.columns WHERE table_name='players' ORDER BY ordinal_position`
);
console.log('players kolonlari:');
rows.forEach((r) => console.log('  -', r.column_name, ':', r.data_type));
await c.end();
