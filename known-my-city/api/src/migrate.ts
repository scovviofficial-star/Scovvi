import { readdirSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { pool, q, tx } from './db.js';
const dir = new URL('../db/', import.meta.url);
export async function migrate() {
  await q('CREATE TABLE IF NOT EXISTS migrations (name text PRIMARY KEY, at timestamptz DEFAULT now())');
  const done = new Set((await q('SELECT name FROM migrations')).map(r => r.name));
  for (const f of readdirSync(dir).filter(f => f.endsWith('.sql')).sort()) if (!done.has(f))
    await tx(async c => { await c.query(readFileSync(new URL(f, dir), 'utf8')); await c.query('INSERT INTO migrations(name) VALUES ($1)', [f]); console.log('migrated', f); });
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) { await migrate(); await pool.end(); }
