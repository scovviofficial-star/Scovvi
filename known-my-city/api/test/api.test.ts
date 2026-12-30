import assert from 'node:assert/strict'; import { after, before, test } from 'node:test'; import type { AddressInfo } from 'node:net';
import { app } from '../src/app.js'; import { pool, one, q } from '../src/db.js'; import { hashPassword } from '../src/auth.js';
import { canonicalUrl, detectCity, ingestXml, isPrivate, parseFeed } from '../src/ingest.js'; import { openNow } from '../src/hours.js'; import { parseIntent, range } from '../src/intent.js';
let base = '', srv: any; const tok: Record<string, string> = {}, refresh: Record<string, string> = {};
const call = async (m: string, p: string, body?: any, who?: string) => { const r = await fetch(base + p, { method: m, headers: { 'Content-Type': 'application/json', ...(who && { Authorization: 'Bearer ' + tok[who] }) }, body: body && JSON.stringify(body) }); return { s: r.status, b: await r.json() as any }; };
before(async () => {
  srv = app.listen(0); base = `http://localhost:${(srv.address() as AddressInfo).port}/v1`;
  const h = await hashPassword('correct-horse-9');
  for (const [n, role, c] of [['super','super_admin',null],['editor','news_editor','ballari'],['mod','content_moderator','ballari'],['biz','business_manager','ballari'],['hosa','city_admin','hosapete'],['reader','user',null],['owner','user',null]])
    await q("INSERT INTO users(name,email,password_hash,city_id,role,admin_city_id) VALUES ($1,$2,$3,'ballari',$4,$5) ON CONFLICT (email) DO UPDATE SET role=$4", [n, n + '@t.in', h, role, c]);
  for (const n of ['super','editor','mod','biz','hosa','reader','owner']) { const r = await call('POST', '/auth/login', { email: n + '@t.in', password: 'correct-horse-9' }); tok[n] = r.b.access; refresh[n] = r.b.refresh; }
});
after(async () => { srv.close(); await pool.end(); });

test('home holds only the selected city', async () => {
  const b = (await call('GET', '/c/ballari/home')).b; assert.ok(b.top.length && b.shorts.length && b.businesses.length);
  for (const k of ['top','latest','shorts','businesses','events','jobs']) for (const x of b[k]) assert.equal(x.city_id, 'ballari');
  assert.equal((await call('GET', '/c/hosapete/home')).b.latest.length, 0);
});
test('pending stories and desk notes never reach readers', async () => {
  const b = (await call('GET', '/c/ballari/news')).b; assert.ok(!b.some((n: any) => /Six cricketers/.test(n.title.en))); assert.ok(!('source_excerpt' in b[0]));
  const id = (await one("SELECT id FROM news WHERE status='pending' LIMIT 1"))!.id; assert.equal((await call('GET', '/c/ballari/news/' + id)).s, 404);
});
test('directory: distance, radius, category, rating and open filters', async () => {
  const near = (await call('GET', '/c/ballari/businesses?lat=15.1394&lng=76.9214&sort=distance')).b; assert.deepEqual(near.map((x: any) => x.metres), near.map((x: any) => x.metres).sort((a: number, b: number) => a - b));
  assert.ok((await call('GET', '/c/ballari/businesses?lat=15.1394&lng=76.9214&km=0.5')).b.every((x: any) => x.metres <= 500));
  assert.ok((await call('GET', '/c/ballari/businesses?category=cafe')).b.every((x: any) => x.category === 'cafe'));
  assert.ok((await call('GET', '/c/ballari/businesses?minRating=5')).b.every((x: any) => x.rating >= 5)); assert.ok((await call('GET', '/c/ballari/businesses?open=1')).b.every((x: any) => x.open));
});
test('search understands the four example questions', async () => {
  const s = async (x: string) => (await call('GET', '/c/ballari/search?q=' + encodeURIComponent(x))).b;
  assert.equal((await s('Best cafés in Ballari')).businesses[0].name, 'Kaapi Katte'); assert.ok((await s('Hospitals near me')).businesses.every((b: any) => b.category === 'hospital'));
  const t = await s("Today's news in Ballari"); assert.deepEqual(t.intent.kinds, ['news']); assert.equal(t.intent.when, 'today'); assert.equal((await s('Events this weekend')).intent.when, 'weekend');
  assert.ok((await s('biryani')).businesses.length); assert.equal((await s("%'; DROP TABLE news;--")).news.length, 0);
});
test('accounts: weak password, duplicate, refresh works once', async () => {
  assert.equal((await call('POST', '/auth/register', { name: 'A B', email: 'a@t.in', password: 'short', city_id: 'ballari', lang: 'kn' })).s, 400);
  assert.equal((await call('POST', '/auth/register', { name: 'A B', email: 'reader@t.in', password: 'long-enough-1', city_id: 'ballari', lang: 'kn' })).s, 409);
  assert.equal((await call('POST', '/auth/login', { email: 'reader@t.in', password: 'nope' })).s, 401);
  assert.equal((await call('POST', '/auth/refresh', { refresh: refresh.reader })).s, 200); assert.equal((await call('POST', '/auth/refresh', { refresh: refresh.reader })).s, 401);
  assert.equal((await call('PATCH', '/me', { role: 'super_admin' }, 'reader')).s, 400); assert.equal((await call('PATCH', '/me', { lang: 'kn' }, 'reader')).b.lang, 'kn');
});
test('likes, comments and reports', async () => {
  assert.equal((await call('PUT', '/me/marks', { action: 'like', target_type: 'shorts', target_id: 1, on: true })).s, 401);
  await call('PUT', '/me/marks', { action: 'like', target_type: 'shorts', target_id: 1, on: true }, 'reader'); assert.equal((await call('GET', '/c/ballari/shorts/1')).b.likes, 1);
  assert.equal((await call('POST', '/shorts/1/comments', { body: 'Lovely' }, 'reader')).b.status, 'approved'); assert.equal((await call('POST', '/shorts/1/comments', { body: 'Buy at www.spam.in' }, 'reader')).b.status, 'pending');
  assert.equal((await call('POST', '/reports', { target_type: 'shorts', target_id: 1, reason: 'Wrong place' }, 'reader')).s, 200);
});
test('role limits', async () => {
  assert.equal((await call('GET', '/admin/news', undefined, 'reader')).s, 403); assert.equal((await call('GET', '/admin/news', undefined, 'mod')).s, 403); assert.equal((await call('GET', '/admin/businesses', undefined, 'editor')).s, 403);
  assert.equal((await call('GET', '/admin/cities', undefined, 'hosa')).s, 403); assert.equal((await call('PATCH', '/admin/users/5', { role: 'super_admin' }, 'mod')).s, 403);
  const l = (await call('GET', '/admin/users', undefined, 'super')).b; assert.ok(l.length && !('password_hash' in l[0]));
});
test('a city admin cannot see or change another city', async () => {
  assert.equal((await call('GET', '/admin/news?city=ballari', undefined, 'hosa')).b.length, 0);
  assert.equal((await call('PATCH', '/admin/news/1', { top: false }, 'hosa')).s, 404); assert.equal((await call('DELETE', '/admin/shorts/1', undefined, 'hosa')).s, 404);
});
const feed = (items: string) => `<rss><channel>${items}</channel></rss>`, it = (t: string, u: string, d = '') => `<item><title>${t}</title><link>${u}</link><description><![CDATA[${d}]]></description><pubDate>${new Date(Date.now() - 36e5).toUTCString()}</pubDate></item>`;
test('ingestion: city detection, duplicates, approval needs our own summary', async () => {
  const src = await one("INSERT INTO news_sources(city_id,name,feed_url,permission,enabled) VALUES ('ballari','Test Wire','https://example.com/f','licensed',true) ON CONFLICT (feed_url) DO UPDATE SET name='Test Wire' RETURNING *");
  const text = 'Ballari City Corporation will relay water lines on Station Road from Monday and has asked residents to store water for two days.';
  const t = await ingestXml(src, feed(it('Ballari corporation to relay water lines on Station Road','https://www.example.com/a?utm_source=x', text) + it('Ballari corporation to relay water lines on Station Road','https://example.com/a')
    + it('Ballari corporation will relay water lines on Station Road','https://other.example/b') + it('Parliament session extended','https://example.com/c') + it('Hosapete dam gates opened','https://example.com/d')));
  assert.deepEqual(t, { seen: 5, added: 2, duplicates: 2, notLocal: 1 });
  const n = (await one("SELECT * FROM news WHERE url LIKE '%www.example.com/a%'"))!; assert.equal(n.status, 'pending'); assert.equal(n.city_id, 'ballari');
  assert.equal((await one("SELECT city_id FROM news WHERE url='https://example.com/d'"))!.city_id, 'hosapete'); assert.equal((await one("SELECT duplicate_of FROM news WHERE url='https://other.example/b'"))!.duplicate_of, n.id);
  assert.equal((await call('PATCH', '/admin/news/' + n.id, { status: 'approved' }, 'editor')).b.error, 'summary_required');
  assert.equal((await call('PATCH', '/admin/news/' + n.id, { status: 'approved', summary: { en: text } }, 'editor')).b.error, 'summary_copies_source');
  assert.equal((await call('PATCH', '/admin/news/' + n.id, { status: 'approved', summary: { en: 'Expect dry taps for two days near Station Road while old pipes are replaced.' } }, 'editor')).s, 200);
  assert.ok((await call('GET', '/c/ballari/news')).b.some((x: any) => x.id === n.id));
});
test('a feed cannot be enabled without permission on record', async () => { const id = (await one("SELECT id FROM news_sources WHERE name='Udayavani'"))!.id; assert.equal((await call('PATCH', '/admin/news_sources/' + id, { enabled: true }, 'editor')).s, 400); });
test('claiming a business, then posting a job from it', async () => {
  const job = { business_id: 12, title: 'Mechanic', description: 'Repair two-wheelers at our workshop.', job_type: 'Full time', contact: 'Visit the shop' };
  assert.equal((await call('POST', '/c/ballari/submit/jobs', job, 'owner')).s, 403); assert.equal((await call('POST', '/businesses/12/claims', { message: 'I own this garage, GST on file' }, 'owner')).s, 200);
  const c = (await call('GET', '/admin/claims?status=pending', undefined, 'biz')).b[0]; assert.equal(c.business_name, 'Speedy Puncture & Garage'); await call('PATCH', '/admin/claims/' + c.id, { status: 'approved' }, 'biz');
  const j = await call('POST', '/c/ballari/submit/jobs', job, 'owner'); assert.equal(j.b.status, 'pending'); assert.ok(!(await call('GET', '/c/ballari/jobs')).b.some((x: any) => x.id === j.b.id));
  await call('PATCH', '/admin/jobs/' + j.b.id, { status: 'approved' }, 'biz'); assert.ok((await call('GET', '/c/ballari/jobs')).b.some((x: any) => x.id === j.b.id)); assert.ok((await call('GET', '/c/ballari/notifications', undefined, 'owner')).b.some((x: any) => x.title === 'Approved'));
  assert.equal((await call('POST', '/businesses/12/reviews', { rating: 5 }, 'owner')).s, 403);
});
test('video upload waits for moderation', async () => {
  const put = await fetch(base + '/uploads/local', { method: 'PUT', headers: { 'Content-Type': 'video/mp4', Authorization: 'Bearer ' + tok.reader }, body: Buffer.from('fake') }), url = (await put.json() as any).url;
  assert.equal((await call('POST', '/c/ballari/submit/shorts', { title: 'Mine', video_url: 'https://evil.example/x.mp4' }, 'reader')).s, 400);
  const v = (await call('POST', '/c/ballari/submit/shorts', { title: 'Mine', video_url: url }, 'reader')).b; assert.ok(!(await call('GET', '/c/ballari/shorts')).b.some((x: any) => x.id === v.id));
  await call('PATCH', '/admin/shorts/' + v.id, { status: 'approved' }, 'mod'); assert.ok((await call('GET', '/c/ballari/shorts')).b.some((x: any) => x.id === v.id)); assert.equal((await call('GET', '/account/content/shorts', undefined, 'reader')).b.length, 1);
});
test('every admin list loads, a new city can be added', async () => {
  const { RESOURCES } = await import('../src/roles.js'); for (const r of Object.keys(RESOURCES)) assert.equal((await call('GET', '/admin/' + r + '?q=a', undefined, 'super')).s, 200, r);
  assert.equal((await call('GET', '/admin/stats', undefined, 'super')).b.days.length, 14);
  await call('DELETE', '/x'); await q("DELETE FROM cities WHERE id='koppal'");
  assert.equal((await call('POST', '/admin/cities', { id: 'koppal', name: { en: 'Koppal' }, state: 'Karnataka', lat: 15.35, lng: 76.15, match_terms: ['Koppal'] }, 'super')).s, 200); assert.ok((await call('GET', '/cities')).b.some((c: any) => c.id === 'koppal'));
});
test('pure helpers', () => {
  assert.equal(canonicalUrl('http://www.a.in/x/?utm_medium=1#z'), 'https://a.in/x'); assert.equal(parseFeed('<feed><entry><title>T</title><link href="https://a.in/1"/><updated>2026-01-01</updated></entry></feed>').length, 1);
  const c = [{ id: 'ballari', match_terms: ['Ballari','ಬಳ್ಳಾರಿ'] }, { id: 'hosapete', match_terms: ['Hosapete'] }]; assert.equal(detectCity({ title: 'ಬಳ್ಳಾರಿಯಲ್ಲಿ ಮಳೆ', excerpt: '' }, c, 'hosapete'), 'ballari');
  const h: any = { mon: [['18:00','02:00']] }; assert.ok(openNow(h, new Date('2026-12-28T19:00:00Z'))); assert.ok(!openNow(h, new Date('2026-12-28T21:00:00Z')));
  assert.equal(parseIntent('ಬಳ್ಳಾರಿ ಆಸ್ಪತ್ರೆ', ['ಬಳ್ಳಾರಿ']).category, 'hospital'); const [a, b] = range('weekend', new Date('2026-12-28T13:00:00Z')); assert.equal(a.toISOString(), '2027-01-01T18:30:00.000Z'); assert.equal(+b - +a, 2 * 864e5);
  assert.ok(isPrivate('169.254.169.254') && isPrivate('10.0.0.1') && !isPrivate('8.8.8.8'));
});
test('OpenStreetMap import: maps categories, skips repeats and unnamed places', async () => {
  const { save, toBusiness } = await import('../src/osm.js');
  const e = [{ type: 'node', id: 1, lat: 15.14, lon: 76.92, tags: { name: 'Import Test Cafe', amenity: 'cafe', phone: '+91 1' } }, { type: 'way', id: 2, center: { lat: 15.141, lon: 76.921 }, tags: { name: 'Import Test Salon', shop: 'hairdresser' } }, { type: 'node', id: 3, lat: 15, lon: 76, tags: { amenity: 'cafe' } }, { type: 'node', id: 4, lat: 15.1401, lon: 76.9201, tags: { name: 'Import Test Cafe', amenity: 'cafe' } }];
  assert.equal(toBusiness(e[1])!.category, 'salon'); assert.equal(await save('ballari', e), 2); assert.equal(await save('ballari', e), 0); assert.ok(!(await call('GET', '/c/ballari/businesses')).b.some((x: any) => x.name.startsWith('Import Test')));
  await q("UPDATE businesses SET status='approved' WHERE source='openstreetmap'"); const b = (await call('GET', '/c/ballari/businesses?category=salon')).b.find((x: any) => x.name === 'Import Test Salon'); assert.equal(b.open, null); assert.equal(b.source, 'openstreetmap');
});
test('Google results: off without a key, live and unsaved with one, capped per day', async () => {
  delete process.env.GOOGLE_PLACES_KEY; assert.equal((await call('GET', '/config')).b.google, false); assert.equal((await call('GET', '/places/search?city=ballari&q=gyms')).s, 501);
  const real = globalThis.fetch, n = +(await one('SELECT count(*) n FROM businesses'))!.n; let sent: any; process.env.GOOGLE_PLACES_KEY = 'k'; process.env.GOOGLE_PLACES_DAILY = '1';
  globalThis.fetch = (async (u: any, o: any) => { if (!String(u).includes('places.googleapis.com')) return real(u, o); sent = JSON.parse(o.body); return new Response(JSON.stringify({ places: [{ id: 'g1', displayName: { text: 'Mock Gym' }, formattedAddress: 'Ballari', rating: 4.2, userRatingCount: 9, currentOpeningHours: { openNow: true }, googleMapsUri: 'https://maps.google.com/?cid=1' }] })); }) as any;
  try { const r = await call('GET', '/places/search?city=ballari&q=gyms'); assert.equal(r.b[0].name, 'Mock Gym'); assert.equal(r.b[0].open, true); assert.equal(sent.textQuery, 'gyms in Ballari'); assert.equal((await call('GET', '/places/search?city=ballari&q=gyms')).s, 429); }
  finally { globalThis.fetch = real; delete process.env.GOOGLE_PLACES_KEY; }
  assert.equal(+(await one('SELECT count(*) n FROM businesses'))!.n, n);
});
test('Overture import: maps types, skips repeats and other names for the same place', async () => {
  const { fromOverture, newOnly, overtureCategory } = await import('../src/places.js'), { savePlaces, addCategories } = await import('../src/import.js'); await addCategories();
  const r = (id: string, name: string, basic: string, score = .9, o = {}) => ({ id, name, type: '', basic, score, lat: 15.17, lng: 76.95, ...o });
  assert.equal(overtureCategory({ type: 'electrician', basic: 'home_service' }), 'electrician'); assert.equal(overtureCategory({ type: 'x', basic: 'manufacturer' }), null);
  const l = fromOverture([r('1', 'Ovt Cycle Mart', 'sporting_goods_store'), r('2', 'Ovt Cycle Mart', 'sporting_goods_store', .8), r('3', 'Ovt Doubtful', 'cafe', .55), r('4', 'Sirivaram', 'historic_site'), r('5', 'Ovt Mills', 'manufacturer'), r('6', 'Ovt Pump', 'gas_station', .75, { phone: '+91 98765 00001' })], 'Ballari');
  assert.deepEqual(l.map(x => x.name), ['Ovt Cycle Mart', 'Ovt Cycle Mart', 'Ovt Pump']); assert.equal(newOnly(l, []).length, 2);
  assert.deepEqual(await savePlaces('ballari', l, 'overture'), { added: 2, skipped: 1 }); assert.deepEqual(await savePlaces('ballari', l, 'overture'), { added: 0, skipped: 3 });
  assert.equal(newOnly([{ ...l[2], external_id: null, name: 'Ovt Pump Station', lat: 15.1, lng: 76.9 }], [l[2]] as any).length, 0);   // same phone, much the same name, wrong pin
  assert.ok(!(await call('GET', '/c/ballari/businesses?category=fuel')).b.length);
});
test('spreadsheet: reads real files, explains bad rows, waits for approval, bulk decision keeps to its city', async () => {
  const { readSheet } = await import('../src/places.js'), cats = (await call('GET', '/categories')).b;
  const s = readSheet('\uFEFFName,Category,Address,Phone,Lat,Lng,Opens,Closes,Closed on\r\n"Sheet ""A"" Tailors",Tailors,"1st Cross, Gandhi Nagar",08392-111111,,,9:30 AM,8:30 pm,sun\r\nSheet B,plumber,Moka Road,9.19E+11,,,,,\nSheet C,wizard,Moka Road,,,,,,\nSheet D,plumber,Moka Road,,15.1,,,,\n\nSheet E,plumber,Moka Road,,15.11,76.91,,,', cats);
  assert.deepEqual(s.good.map(x => x.name), ['Sheet "A" Tailors', 'Sheet E']); assert.deepEqual(s.bad.map(x => x.row), [3, 4, 5]); assert.deepEqual(s.good[0].hours.mon, [['09:30', '20:30']]); assert.deepEqual(s.good[0].hours.sun, []);
  assert.match(readSheet('shop,area\nA,B', cats).bad[0].why, /name, category, address/);
  const up = (who: string) => call('POST', '/admin/businesses/import', { city_id: 'ballari', rows: s.good }, who); assert.equal((await up('reader')).s, 403); assert.equal((await up('editor')).s, 403);
  assert.deepEqual((await up('biz')).b, { added: 2, skipped: 0 }); assert.deepEqual((await up('biz')).b, { added: 0, skipped: 2 });
  assert.equal((await call('POST', '/admin/businesses/import', { city_id: 'ballari', rows: [{ ...s.good[0], name: 'X1', category: 'nope' }] }, 'biz')).s, 400);
  const p = (await call('GET', '/admin/businesses?status=pending&category=plumber', undefined, 'biz')).b; assert.deepEqual(p.map((x: any) => x.name), ['Sheet E']); const bulk = (who: string) => call('POST', '/admin/businesses/bulk', { city_id: 'ballari', ids: [p[0].id], status: 'approved' }, who);
  assert.equal((await bulk('mod')).s, 403); assert.equal((await bulk('hosa')).b.changed, 0); assert.equal((await bulk('biz')).b.changed, 1);
  assert.equal((await call('GET', '/c/ballari/search?q=plumber')).b.businesses[0].name, 'Sheet E');
});
test('YouTube: reads links, credits the creator, waits for approval, takes down removed videos', async () => {
  const { readLinks, recheck } = await import('../src/youtube.js'), { q } = await import('../src/db.js'), real = globalThis.fetch; let gone = false;
  assert.deepEqual(readLinks('https://youtube.com/shorts/AAAAAAAAAA1?si=x\nhttps://youtu.be/AAAAAAAAAA2 https://m.youtube.com/watch?app=m&v=AAAAAAAAAA3 https://youtu.be/AAAAAAAAAA2 https://evil.example/AAAAAAAAAA4'), ['AAAAAAAAAA1', 'AAAAAAAAAA2', 'AAAAAAAAAA3']);
  globalThis.fetch = (async (u: any, o: any) => { const s = String(u); if (!s.startsWith('https://www.youtube.com/oembed')) return real(u, o); if (gone || s.includes('AAAAAAAAAA2')) return new Response('', { status: 401 });
    return Response.json({ title: 'Test clip', author_name: 'Test Channel', author_url: s.includes('AAAAAAAAAA3') ? 'javascript:alert(1)' : 'https://www.youtube.com/@test', thumbnail_url: 'https://i.ytimg.com/vi/x/hq2.jpg', width: 113, height: 200 }); }) as any;
  try {
    const add = (who: string, links = 'https://youtu.be/AAAAAAAAAA1 https://youtu.be/AAAAAAAAAA2 https://youtu.be/AAAAAAAAAA3') => call('POST', '/admin/shorts/youtube', { city_id: 'ballari', links }, who), live = async () => (await call('GET', '/c/ballari/shorts')).b.filter((x: any) => x.youtube_id);
    assert.equal((await add('biz')).s, 403); assert.equal((await add('mod', 'hello')).s, 400); assert.equal((await call('POST', '/admin/shorts/youtube', { city_id: 'ballari', search: 'Ballari food' }, 'mod')).s, 501);
    assert.deepEqual((await add('mod')).b, { added: 2, already: 0, unusable: 1 }); assert.equal((await add('mod')).b.already, 2); assert.equal((await live()).length, 0);
    const p = (await call('GET', '/admin/shorts?status=pending', undefined, 'mod')).b.filter((x: any) => x.youtube_id); assert.equal(p.find((x: any) => x.youtube_id.endsWith('3')).channel_url, '');
    assert.equal((await call('PATCH', '/admin/shorts/' + p[0].id, { status: 'approved' }, 'mod')).s, 200); assert.equal((await live())[0].creator, 'Test Channel');
    await recheck(); assert.equal((await live()).length, 1); gone = true; await q("UPDATE shorts SET checked_at=now()-interval '8 days' WHERE youtube_id IS NOT NULL"); await recheck(); assert.equal((await live()).length, 0);
  } finally { globalThis.fetch = real; }
});
