// Saves outside places as listings. New ones wait for a Business Manager unless --approve is given.
//   npm run import:overture                       the saved Ballari file, places Overture is at least 70% sure of
//   npm run import:overture -- --min 0.5          the less certain ones too
import { readFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url';
import type { PoolClient } from 'pg';
import { one, pool, q, tx } from './db.js'; import { fromOverture, newOnly, type Place } from './places.js'; import { categories } from './seed-data.js';

export async function savePlaces(city: string, items: Place[], source: string, status = 'pending') {
  return tx(async (c: PoolClient) => {
    await c.query('SELECT 1 FROM cities WHERE id=$1 FOR UPDATE', [city]);          // two imports at once would add the same places twice
    const have = (await c.query('SELECT name,phone,external_id,ST_Y(location::geometry) lat,ST_X(location::geometry) lng FROM businesses WHERE city_id=$1', [city])).rows, fresh = newOnly(items, have);
    // Least certain first, so the best ones have the newest numbers and head the dashboard list.
    for (const b of [...fresh].reverse()) await c.query(`INSERT INTO businesses(city_id,category,name,address,phone,whatsapp,location,description,hours,source,source_url,external_id,status) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) ON CONFLICT (external_id) DO NOTHING`,
      [city, b.category, b.name, b.address, b.phone, b.whatsapp ?? null, b.lat == null ? null : `SRID=4326;POINT(${b.lng} ${b.lat})`, JSON.stringify(b.description ?? {}), JSON.stringify(b.hours ?? {}), source, b.source_url ?? null, b.external_id ?? null, status]);
    return { added: fresh.length, skipped: items.length - fresh.length };
  });
}
/** Categories added since the database was first filled. Names that staff have changed are left alone. */
export async function addCategories() { for (const c of categories) await q('INSERT INTO categories(id,kind,name,sensitive,sort) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (kind,id) DO NOTHING', [c.id, c.kind, JSON.stringify(c.name), c.sensitive, c.sort]); }

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { migrate } = await import('./migrate.js'); await migrate(); await addCategories();
  const a = process.argv.slice(2), i = a.indexOf('--min'), min = i < 0 ? .7 : Number(a[i + 1]), city = a.find((x, n) => /^[a-z]+$/.test(x) && n !== i + 1) ?? 'ballari';
  if (!(min >= 0 && min <= 1)) throw new Error('--min needs a number from 0 to 1');
  const c = await one('SELECT name FROM cities WHERE id=$1', [city]); if (!c) throw new Error('No such city: ' + city);
  const { places } = JSON.parse(readFileSync(new URL(`../data/overture-${city}.json`, import.meta.url), 'utf8')), r = await savePlaces(city, fromOverture(places, c.name.en, min), 'overture', a.includes('--approve') ? 'approved' : 'pending');
  console.log(`${r.added} places added, ${r.skipped} already listed`); await pool.end();
}
