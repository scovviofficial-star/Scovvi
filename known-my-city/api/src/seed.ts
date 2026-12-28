import { hashPassword } from './auth.js'; import { pool, one, q } from './db.js'; import { urlHash } from './ingest.js'; import { migrate } from './migrate.js';
import * as real from './seed-data.js'; import * as fixtures from './fixtures.js';
await migrate();
// default: real starter content for Ballari. --empty: cities, languages and categories only. --demo: invented records for the tests.
const demo = process.argv.includes('--demo'), empty = process.argv.includes('--empty'), d: any = demo ? fixtures : real, day = (n = 0) => new Date(Date.now() + n * 864e5), at = (n: number, h: number) => { const x = new Date(Date.now() + 330 * 6e4 + n * 864e5); x.setUTCHours(h, 0, 0, 0); return new Date(+x - 330 * 6e4); };
const JSONB = new Set(['name','title','description','summary','hours','products','offers','photos','perks']);
async function put(table: string, row: any, conflict = '(id)') {
  const { days, day_from, day_to, starts, ends, day: dd, hour, hours: len, lat, lng, ...r } = row;
  if (table === 'businesses') r.hours = len;
  if (lat != null) r[table === 'cities' ? 'centre' : 'location'] = `SRID=4326;POINT(${lng} ${lat})`;
  if (days != null) r.created_at = day(-days - 0.1);
  if (day_from != null) { r.starts_on = day(day_from); r.ends_on = day(day_to); }
  if (table === 'events') { r.starts_at = starts ?? at(dd, hour); r.ends_at = ends ?? new Date(+at(dd, hour) + len * 36e5); }
  const k = Object.keys(r), v = k.map(c => JSONB.has(c) && typeof r[c] === 'object' && r[c] ? JSON.stringify(r[c]) : r[c]);
  await q(`INSERT INTO ${table}(${k}) VALUES (${k.map((_, i) => '$' + (i + 1))}) ON CONFLICT ${conflict} DO NOTHING`, v);
}
for (const x of d.cities) await put('cities', x);
for (const x of d.languages) await put('languages', x);
for (const x of d.categories) await put('categories', x, '(kind,id)');
for (const x of d.plans) await put('plans', x);
for (const x of d.news_sources) await put('news_sources', x);
if (!empty) {
  for (const x of d.news) await put('news', { ...x, url_hash: urlHash(x.url.replace('#', '?item=')) }, '(url_hash)');
  for (const t of ['users','businesses','reviews','shorts','comments','events','jobs','promotions','subscriptions','notifications'] as const) for (const x of d[t] as any[]) await put(t, x);
}
for (const t of ['news_sources','plans','news','users','businesses','reviews','shorts','comments','events','jobs','promotions','subscriptions','notifications']) await q(`SELECT setval(pg_get_serial_sequence('${t}','id'), greatest((SELECT max(id) FROM ${t}),1))`);
const { SEED_ADMIN_EMAIL: e, SEED_ADMIN_PASSWORD: p } = process.env;
if (e && p) {
  if (p.length < 12) throw new Error('SEED_ADMIN_PASSWORD needs at least 12 characters');
  if (!await one('SELECT 1 FROM users WHERE email=$1', [e.toLowerCase()])) await q("INSERT INTO users(name,email,password_hash,city_id,role) VALUES ('Super Admin',$1,$2,'ballari','super_admin')", [e.toLowerCase(), await hashPassword(p)]);
}
console.log('seeded', demo ? 'with test records' : empty ? 'reference data only' : 'with real starter content for Ballari'); await pool.end();
