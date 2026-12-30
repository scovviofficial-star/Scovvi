import cors from 'cors'; import express, { type NextFunction, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit'; import helmet from 'helmet'; import { z } from 'zod';
import { checkPassword, hashPassword, issue, needStaff, needUser, readUser, revoke, rotate } from './auth.js';
import { home, isKind, list, search } from './content.js';
import { one, q, tx } from './db.js';
import { canonicalUrl, runAll, urlHash } from './ingest.js';
import { savePlaces } from './import.js';
import { can, RESOURCES } from './roles.js'; import { addVideos, find, readLinks } from './youtube.js';
import { DIR, MAX, presign, saveLocal, TYPES, usingS3 } from './storage.js';

export const app = express();
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }), cors({ origin: (process.env.CORS_ORIGIN ?? '').split(',') }), express.json({ limit: '200kb' }));
app.use('/uploads', express.static(DIR.pathname, { maxAge: '30d', immutable: true }));
const H = (fn: (req: Request, res: Response) => Promise<any>) => (req: Request, res: Response, next: NextFunction) => fn(req, res).then(r => { if (!res.headersSent) res.json(r ?? { ok: true }); }).catch(next);
class Fail extends Error { constructor(public code: number, m: string) { super(m); } }
const limit = (n: number, minutes = 15) => rateLimit({ windowMs: minutes * 60000, limit: process.env.NODE_ENV === 'test' ? 1e6 : n, standardHeaders: true, legacyHeaders: false, message: { error: 'too_many_requests' } });
const v1 = express.Router(); app.use('/v1', limit(1500), readUser, v1);
app.get('/health', H(async () => { await q('SELECT 1'); return { ok: true }; }));

// ---- accounts
const email = z.string().trim().toLowerCase().email().max(200), lang = z.enum(['kn','en','te','hi']);
const Me = 'id,name,email,handle,bio,city_id,lang,interests,role,admin_city_id,verified_creator';
const me = (id: number) => one(`SELECT ${Me} FROM users WHERE id=$1`, [id]);
v1.post('/auth/register', limit(10), H(async req => {
  const b = z.object({ name: z.string().trim().min(2).max(60), email, password: z.string().min(10).max(200), city_id: z.string(), lang }).parse(req.body);
  const u = await one('INSERT INTO users(name,email,password_hash,city_id,lang) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (email) DO NOTHING RETURNING id', [b.name, b.email, await hashPassword(b.password), b.city_id, b.lang]);
  if (!u) throw new Fail(409, 'email_in_use');
  return { user: await me(u.id), ...await issue(u.id) };
}));
v1.post('/auth/login', limit(20), H(async req => {
  const b = z.object({ email, password: z.string().max(200) }).parse(req.body), u = await one('SELECT id,password_hash,status FROM users WHERE email=$1', [b.email]);
  if (!await checkPassword(b.password, u?.password_hash ?? null) || u.status !== 'active') throw new Fail(401, 'wrong_email_or_password');
  return { user: await me(u.id), ...await issue(u.id) };
}));
v1.post('/auth/refresh', limit(120), H(async req => { const t = await rotate(z.string().parse(req.body?.refresh)); if (!t) throw new Fail(401, 'session_expired'); return t; }));
v1.post('/auth/logout', H(async req => { if (req.body?.refresh) await revoke(String(req.body.refresh)); }));
v1.get('/me', needUser, H(req => me(req.user!.id)));
v1.patch('/me', needUser, H(async req => {
  const b = z.object({ name: z.string().trim().min(2).max(60), bio: z.string().max(300), city_id: z.string(), lang, interests: z.array(z.string().max(40)).max(20) }).partial().strict().parse(req.body), k = Object.keys(b);
  if (k.length) await q(`UPDATE users SET ${k.map((c,i) => `${c}=$${i+2}`)} WHERE id=$1`, [req.user!.id, ...Object.values(b)]);
  return me(req.user!.id);
}));
v1.delete('/me', needUser, H(async req => { await q('DELETE FROM users WHERE id=$1', [req.user!.id]); }));

// ---- reading
v1.get('/cities', H(() => q('SELECT id,name,state,live,ST_Y(centre::geometry) lat,ST_X(centre::geometry) lng FROM cities WHERE enabled ORDER BY sort,id')));
v1.get('/languages', H(() => q('SELECT id,name FROM languages WHERE enabled')));
v1.get('/categories', H(() => q('SELECT id,kind,name FROM categories ORDER BY kind,sort')));
const City = z.string().regex(/^[a-z-]{2,40}$/), num = z.coerce.number();
v1.get('/c/:city/home', H(req => home(City.parse(req.params.city))));
v1.get('/c/:city/search', limit(300), H(req => { const p = z.object({ q: z.string().min(1).max(120), lat: num.optional(), lng: num.optional() }).parse(req.query); return search(City.parse(req.params.city), p.q, p); }));
v1.get('/c/:city/notifications', H(req => q('SELECT id,title,body,link,is_demo,created_at FROM notifications WHERE city_id=$1 AND (user_id IS NULL OR user_id=$2) ORDER BY created_at DESC LIMIT 50', [City.parse(req.params.city), req.user?.id ?? null])));
const Q = z.object({ category: z.string().optional(), lat: num.min(-90).max(90).optional(), lng: num.min(-180).max(180).optional(), km: num.positive().max(200).optional(), minRating: num.min(1).max(5).optional(),
  sort: z.enum(['distance','rating','popularity','trending']).optional(), open: z.literal('1').transform(() => true).optional(), when: z.enum(['today','weekend']).optional(), user: num.int().optional(), limit: num.int().min(1).max(500).optional(), offset: num.int().min(0).optional(), ids: z.string().transform(s => s.split(',').map(Number).filter(Number.isInteger)).optional() });
v1.get('/c/:city/:kind(news|businesses|shorts|events|jobs)', H(req => list(req.params.kind as any, City.parse(req.params.city), Q.parse(req.query))));
v1.get('/c/:city/:kind(news|businesses|shorts|events|jobs)/:id(\\d+)', H(async req => {
  const { kind, id } = req.params as any, [row] = await list(kind, City.parse(req.params.city), { ids: [+id] }); if (!row) throw new Fail(404, 'not_found');
  if (kind === 'news' || kind === 'businesses' || kind === 'shorts') await q(`UPDATE ${kind} SET views=views+1 WHERE id=$1`, [+id]);
  if (kind === 'businesses') row.review_list = await q("SELECT r.id,r.rating,r.body,r.is_demo,r.created_at,u.name FROM reviews r JOIN users u ON u.id=r.user_id WHERE business_id=$1 AND r.status='approved' ORDER BY r.created_at DESC LIMIT 50", [+id]);
  return row;
}));
v1.get('/creators/:id(\\d+)', H(async req => { const u = await one("SELECT id,name,handle,bio,city_id,verified_creator,official_news,(SELECT count(*)::int FROM marks WHERE action='follow' AND target_type='users' AND target_id=users.id) followers FROM users WHERE id=$1 AND status='active'", [+req.params.id]); if (!u) throw new Fail(404,'not_found'); return u; }));
v1.get('/shorts/:id(\\d+)/comments', H(req => q("SELECT c.id,c.body,c.created_at,c.is_demo,c.user_id,u.name FROM comments c JOIN users u ON u.id=c.user_id JOIN shorts s ON s.id=c.short_id AND s.status='approved' WHERE short_id=$1 AND c.status='approved' ORDER BY c.created_at DESC LIMIT 100", [+req.params.id])));
v1.post('/track', limit(600), H(async req => {
  const b = z.object({ city_id: City, name: z.enum(['open','view','play','call','whatsapp','directions','share','search','ad_view','ad_click']), target_type: z.string().max(20).optional(), target_id: num.int().optional() }).parse(req.body);
  await q('INSERT INTO analytics(city_id,name,target_type,target_id) VALUES ($1,$2,$3,$4)', [b.city_id, b.name, b.target_type, b.target_id]);
  if (b.target_id && b.name.startsWith('ad_')) await q(`UPDATE promotions SET ${b.name === 'ad_view' ? 'impressions=impressions' : 'clicks=clicks'}+1 WHERE id=$1`, [b.target_id]);
  if (b.target_id && b.name === 'play') await q('UPDATE shorts SET views=views+1 WHERE id=$1', [b.target_id]);
}));
// Live Google results. Google's terms: show them with "Google Maps" credit, never save them, never draw them on another map.
let googleDay = '', googleUsed = 0;
v1.get('/config', H(async () => ({ google: !!process.env.GOOGLE_PLACES_KEY, youtube: !!process.env.YOUTUBE_KEY })));
v1.get('/places/search', limit(40), H(async req => {
  if (!process.env.GOOGLE_PLACES_KEY) throw new Fail(501, 'places_not_configured');
  const text = z.string().trim().min(2).max(100).parse(req.query.q), day = new Date().toISOString().slice(0, 10);
  const c = await one('SELECT name,ST_Y(centre::geometry) lat,ST_X(centre::geometry) lng FROM cities WHERE id=$1 AND enabled', [String(req.query.city)]); if (!c) throw new Fail(404, 'not_found');
  if (day !== googleDay) { googleDay = day; googleUsed = 0; }
  if (++googleUsed > +(process.env.GOOGLE_PLACES_DAILY ?? 300)) throw new Fail(429, 'too_many_requests');   // Google bills per search
  const f = ['id','displayName','formattedAddress','rating','userRatingCount','nationalPhoneNumber','currentOpeningHours.openNow','googleMapsUri','attributions'];
  const r = await fetch('https://places.googleapis.com/v1/places:searchText', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': process.env.GOOGLE_PLACES_KEY, 'X-Goog-FieldMask': f.map(x => 'places.' + x).join(',') },
    body: JSON.stringify({ textQuery: `${text} in ${c.name.en}`, regionCode: 'IN', locationBias: { circle: { center: { latitude: c.lat, longitude: c.lng }, radius: 12000 } }, pageSize: 20 }) });
  if (!r.ok) throw new Fail(502, 'places_failed');
  return ((await r.json() as any).places ?? []).map((p: any) => ({ id: p.id, name: p.displayName?.text, address: p.formattedAddress, rating: p.rating ?? null, reviews: p.userRatingCount ?? 0, phone: p.nationalPhoneNumber ?? null, open: p.currentOpeningHours?.openNow ?? null, url: p.googleMapsUri, credit: (p.attributions ?? []).map((a: any) => a.provider) }));
}));

// ---- taking part
const Target = z.object({ target_type: z.enum(['news','shorts','businesses','events','jobs','users']), target_id: num.int() });
v1.get('/me/marks', needUser, H(req => q('SELECT action,target_type,target_id FROM marks WHERE user_id=$1 ORDER BY created_at DESC', [req.user!.id])));
v1.put('/me/marks', needUser, H(async req => {
  const b = Target.extend({ action: z.enum(['like','save','follow']), on: z.boolean() }).parse(req.body), a = [req.user!.id, b.action, b.target_type, b.target_id];
  if ((b.action === 'follow') !== (b.target_type === 'users')) throw new Fail(400, 'bad_target');
  await q(b.on ? 'INSERT INTO marks(user_id,action,target_type,target_id) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING' : 'DELETE FROM marks WHERE user_id=$1 AND action=$2 AND target_type=$3 AND target_id=$4', a);
}));
v1.post('/shorts/:id(\\d+)/comments', needUser, limit(60), H(async req => {
  const body = z.string().trim().min(1).max(500).parse(req.body?.body), held = /https?:|www\.|\b\d{10}\b/i.test(body);   // links and phone numbers wait for a moderator
  const c = await one("INSERT INTO comments(city_id,short_id,user_id,body,status) SELECT city_id,id,$2,$3,$4 FROM shorts WHERE id=$1 AND status='approved' RETURNING id,body,status,created_at", [+req.params.id, req.user!.id, body, held ? 'pending' : 'approved']);
  if (!c) throw new Fail(404, 'not_found'); return { ...c, name: req.user!.name };
}));
v1.post('/reports', needUser, limit(30), H(async req => {
  const b = z.object({ target_type: z.enum(['news','shorts','comments','reviews','businesses','events','jobs']), target_id: num.int(), reason: z.string().trim().min(3).max(500) }).parse(req.body);
  const t = await one(`SELECT city_id FROM ${b.target_type} WHERE id=$1`, [b.target_id]); if (!t) throw new Fail(404, 'not_found');
  await q('INSERT INTO reports(city_id,user_id,target_type,target_id,reason) VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING', [t.city_id, req.user!.id, b.target_type, b.target_id, b.reason]);
}));
v1.post('/businesses/:id(\\d+)/reviews', needUser, limit(30), H(async req => {
  const b = z.object({ rating: z.number().int().min(1).max(5), body: z.string().trim().max(1000).default('') }).parse(req.body);
  const biz = await one("SELECT city_id,owner_id FROM businesses WHERE id=$1 AND status='approved'", [+req.params.id]);
  if (!biz) throw new Fail(404, 'not_found'); if (biz.owner_id === req.user!.id) throw new Fail(403, 'own_business');
  return one('INSERT INTO reviews(city_id,business_id,user_id,rating,body) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (business_id,user_id) DO UPDATE SET rating=$4, body=$5, created_at=now() RETURNING id', [biz.city_id, +req.params.id, req.user!.id, b.rating, b.body]);
}));
v1.post('/businesses/:id(\\d+)/claims', needUser, limit(10), H(async req => {
  const m = z.string().trim().min(10).max(1000).parse(req.body?.message);
  const r = await one('INSERT INTO claims(city_id,business_id,user_id,message) SELECT city_id,id,$2,$3 FROM businesses WHERE id=$1 AND owner_id IS NULL ON CONFLICT DO NOTHING RETURNING id', [+req.params.id, req.user!.id, m]);
  if (!r) throw new Fail(409, 'already_claimed');
}));
const s = (max: number, min = 2) => z.string().trim().min(min).max(max), web = z.string().url().refine(u => /^https?:/.test(u)).refine(u => u.length < 500);
const ownBusiness = async (u: number, id: number, city: string) => { if (!await one('SELECT 1 FROM businesses WHERE id=$1 AND owner_id=$2 AND verified AND city_id=$3', [id, u, city])) throw new Fail(403, 'verified_business_required'); };
v1.post('/c/:city/submit/:kind(news|shorts|businesses|events|jobs)', needUser, limit(20), H(async req => {
  const city = City.parse(req.params.city), u = req.user!, l = lang.catch('en').parse(req.body?.lang);     // everything here starts as "pending"
  switch (req.params.kind) {
    case 'news': { const b = z.object({ title: s(200, 8), summary: s(600, 20), category: s(40), url: web, publisher: s(80) }).parse(req.body);
      return one('INSERT INTO news(city_id,category,title,summary,lang,publisher,url,url_hash,published_at,sensitive,submitted_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,now(),true,$9) RETURNING id,status', [city, b.category, { [l]: b.title }, { [l]: b.summary }, l, b.publisher, canonicalUrl(b.url), urlHash(b.url), u.id]); }
    case 'shorts': { const b = z.object({ title: s(120), description: z.string().max(500).default(''), place: z.string().max(80).default(''), topic: z.string().max(40).default('city'), video_url: z.string().max(500) }).parse(req.body);
      if (!b.video_url.startsWith(usingS3 ? process.env.S3_PUBLIC_URL + '/' : '/uploads/')) throw new Fail(400, 'upload_first');
      return one('INSERT INTO shorts(city_id,user_id,title,description,place,topic,lang,video_url) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id,status', [city, u.id, b.title, b.description, b.place, b.topic, l, b.video_url]); }
    case 'businesses': { const b = z.object({ name: s(100), category: s(40), description: z.string().max(1000).default(''), address: s(300, 5), phone: z.string().regex(/^\+?[\d -]{8,16}$/), whatsapp: z.string().max(20).default(''), lat: num.min(6).max(38), lng: num.min(68).max(98) }).parse(req.body);
      return one('INSERT INTO businesses(city_id,category,name,description,address,phone,whatsapp,location,owner_id) VALUES ($1,$2,$3,$4,$5,$6,$7,ST_SetSRID(ST_MakePoint($8,$9),4326),$10) RETURNING id,status', [city, b.category, b.name, { [l]: b.description }, b.address, b.phone, b.whatsapp || null, b.lng, b.lat, u.id]); }
    case 'events': { const b = z.object({ business_id: num.int(), title: s(150), description: z.string().max(2000).default(''), category: s(40), venue: s(200), starts_at: z.coerce.date(), ends_at: z.coerce.date().optional(), price: z.string().max(60).default(''), url: web.optional() }).parse(req.body);
      await ownBusiness(u.id, b.business_id, city);
      return one('INSERT INTO events(city_id,category,title,description,venue,starts_at,ends_at,price,url,business_id,submitted_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id,status', [city, b.category, { [l]: b.title }, { [l]: b.description }, b.venue, b.starts_at, b.ends_at, b.price, b.url, b.business_id, u.id]); }
    default: { const b = z.object({ business_id: num.int(), title: s(120), description: s(3000, 20), job_type: s(40), salary: z.string().max(80).optional(), area: z.string().max(100).default(''), contact: s(120), apply_url: web.optional(), closes_at: z.string().regex(/^\d{4}-\d\d-\d\d$/).optional() }).parse(req.body);
      await ownBusiness(u.id, b.business_id, city);
      return one('INSERT INTO jobs(city_id,title,company,description,job_type,salary,area,contact,apply_url,closes_at,business_id,submitted_by) SELECT $1,$2,name,$3,$4,$5,$6,$7,$8,$9,id,$11 FROM businesses WHERE id=$10 RETURNING id,status', [city, b.title, b.description, b.job_type, b.salary, b.area, b.contact, b.apply_url, b.closes_at, b.business_id, u.id]); }
  }
}));
v1.get('/account/content/:kind(shorts|businesses)', needUser, H(req => req.params.kind === 'shorts' ? q('SELECT id,title,video_url,art,status,views,created_at FROM shorts WHERE user_id=$1 ORDER BY id DESC', [req.user!.id])
  : q("SELECT b.id,b.name,b.category,b.address,b.art,b.verified,b.status FROM businesses b WHERE owner_id=$1 UNION ALL SELECT b.id,b.name,b.category,b.address,b.art,b.verified,'pending' FROM claims c JOIN businesses b ON b.id=c.business_id WHERE c.user_id=$1 AND c.status='pending'", [req.user!.id])));
v1.post('/uploads', needUser, limit(30), H(async req => {
  const b = z.object({ type: z.string().refine(t => t in TYPES), size: z.number().int().positive().max(MAX) }).parse(req.body);
  return usingS3 ? presign(b.type, b.size) : { upload: '/v1/uploads/local', url: null };
}));
v1.put('/uploads/local', needUser, limit(30), express.raw({ type: Object.keys(TYPES), limit: MAX }), H(async req => {
  const t = String(req.headers['content-type']); if (usingS3 || !(t in TYPES) || !Buffer.isBuffer(req.body)) throw new Fail(400, 'bad_file'); return { url: await saveLocal(t, req.body) };
}));

// ---- admin
const admin = express.Router(); v1.use('/admin', needStaff, admin);
const scope = (req: Request, wanted?: string) => { const u = req.user!; if (u.role === 'super_admin') { return wanted ? City.parse(wanted) : null; } if (!u.admin_city_id) throw new Fail(403, 'no_city_assigned'); return u.admin_city_id; };
const res = (req: Request) => { const n = req.params.resource, r = RESOURCES[n]; if (!r) throw new Fail(404, 'not_found'); if (!can(req.user!.role, n)) throw new Fail(403, 'not_allowed_for_role'); return r; };
const audit = (req: Request, city: string | null, action: string, resource: string, id: any, detail?: any) => q('INSERT INTO audit_log(user_id,city_id,action,resource,target_id,detail) VALUES ($1,$2,$3,$4,$5,$6)', [req.user!.id, city, action, resource, id == null ? null : String(id), detail ?? null]);
admin.get('/stats', H(async req => {
  const c = scope(req, req.query.city as string), w = '($1::text IS NULL OR city_id=$1)';
  const queue = await one(`SELECT ${['news','shorts','businesses','claims','events','jobs','comments','promotions'].map(t => `(SELECT count(*)::int FROM ${t} WHERE status='pending' AND ${w}) "${t}"`)}, (SELECT count(*)::int FROM reports WHERE status='open' AND ${w}) reports`, [c]);
  const totals = await one(`SELECT ${['users','news','shorts','businesses','events','jobs'].map(t => `(SELECT count(*)::int FROM ${t} WHERE ${w}) "${t}"`)}`, [c]);
  const days = await q(`SELECT to_char(d,'YYYY-MM-DD') "day", (SELECT count(*)::int FROM analytics WHERE ${w} AND (created_at AT TIME ZONE 'Asia/Kolkata')::date=d::date) n FROM generate_series((now() AT TIME ZONE 'Asia/Kolkata')::date-13,(now() AT TIME ZONE 'Asia/Kolkata')::date,'1 day') d`, [c]);
  const actions = await q(`SELECT name, count(*)::int n FROM analytics WHERE ${w} AND created_at>now()-interval '14 days' GROUP BY 1 ORDER BY 2 DESC`, [c]);
  return { queue, totals, days, actions };
}));
admin.post('/ingest', H(async req => { if (!can(req.user!.role, 'news_sources')) throw new Fail(403, 'not_allowed_for_role'); const c = scope(req, req.body?.city), out = await runAll(c ?? undefined); await audit(req, c, 'ingest', 'news_sources', null, out); return out; }));
const HIDE = "- 'password_hash' - 'location' - 'centre'";
admin.get('/:resource', H(async req => {
  const r = res(req), c = r.city ? scope(req, req.query.city as string) : null, args: any[] = [Math.min(Number(req.query.limit) || 100, 200), Number(req.query.offset) || 0], w: string[] = [];
  if (c) w.push(`t.city_id=$${args.push(c)}`); if (req.query.status) w.push(`t.status::text=$${args.push(String(req.query.status))}`);
  if (req.query.category && r.columns.includes('category')) w.push(`t.category=$${args.push(String(req.query.category))}`);
  if (req.query.q) w.push(`(to_jsonb(t) - 'password_hash' - 'email')::text ILIKE $${args.push('%' + String(req.query.q).slice(0, 80).replace(/[\\%_]/g, '\\$&') + '%')}`);
  const geo = r.table === 'businesses' ? ",'lat',ST_Y(t.location::geometry),'lng',ST_X(t.location::geometry)" : r.table === 'cities' ? ",'lat',ST_Y(t.centre::geometry),'lng',ST_X(t.centre::geometry)" : '';
  const joins = ['shorts','comments','reviews','reports','claims'].includes(r.table) ? ",'user_name',(SELECT name FROM users WHERE id=t.user_id)" : '';
  const biz = ['claims','reviews','subscriptions'].includes(r.table) ? ",'business_name',(SELECT name FROM businesses WHERE id=t.business_id)" : '';
  return (await q(`SELECT to_jsonb(t) ${HIDE} || jsonb_build_object('_',0${geo}${joins}${biz}) - '_' x FROM ${r.table} t ${w.length ? 'WHERE ' + w.join(' AND ') : ''} ORDER BY ${['cities','languages','categories'].includes(r.table) ? 't.id' : 't.id DESC'} LIMIT $1 OFFSET $2`, args)).map(x => x.x);
}));
function pick(req: Request) {
  const r = res(req), out: Record<string, any> = {};
  for (const [k, v] of Object.entries(req.body ?? {})) if (r.columns.includes(k)) {
    if (r.locked?.includes(k) && req.user!.role !== 'super_admin') throw new Fail(403, 'super_admin_only');
    out[k] = r.json?.includes(k) ? JSON.stringify(v) : v === '' ? null : v;
  }
  for (const k of ['url','apply_url','homepage','feed_url','image_url','source_url']) if (out[k] && !/^https?:\/\//.test(out[k])) throw new Fail(400, 'bad_link');
  if (out.lat != null && out.lng != null) { const g = `SRID=4326;POINT(${Number(out.lng)} ${Number(out.lat)})`; out[r.table === 'cities' ? 'centre' : 'location'] = g; }
  delete out.lat; delete out.lng; return { r, out };
}
/** An approved story needs our own summary, and it may not be the publisher's text pasted in. */
async function checkNews(row: any) {
  if (row.status !== 'approved') return;
  const sums = Object.values((typeof row.summary === 'string' ? JSON.parse(row.summary) : row.summary) ?? {}).filter(Boolean) as string[];
  if (!sums.some(t => t.length >= 20)) throw new Fail(422, 'summary_required');
  if (row.source_excerpt) for (const t of sums) if ((await one('SELECT similarity($1,$2) s', [t, row.source_excerpt]))!.s > 0.7) throw new Fail(422, 'summary_copies_source');
}
const listings = (req: Request) => { if (!can(req.user!.role, 'businesses')) throw new Fail(403, 'not_allowed_for_role'); const c = scope(req, req.body?.city_id); if (!c) throw new Fail(400, 'city_required'); return c; };
/** Rows from a staff spreadsheet. They always wait for approval, and places we already list are skipped. */
const Row = z.object({ name: z.string().trim().min(2).max(100), category: z.string().regex(/^[a-z]+$/), address: z.string().trim().min(3).max(300), phone: z.string().max(20).nullish(), whatsapp: z.string().max(20).nullish(), lat: z.number().min(-90).max(90).nullable(), lng: z.number().min(-180).max(180).nullable(), description: z.record(z.string(), z.string().max(1000)).default({}), hours: z.record(z.string(), z.array(z.tuple([z.string().regex(/^\d\d:\d\d$/), z.string().regex(/^\d\d:\d\d$/)]))).default({}) });
admin.post('/businesses/import', H(async req => { const c = listings(req), rows = z.array(Row).min(1).max(100).parse(req.body.rows), out = await savePlaces(c, rows.map(r => ({ ...r, phone: r.phone ?? null })), 'direct'); await audit(req, c, 'import', 'businesses', null, out); return out; }));
/** One decision for many listings. Leaves out anything a person sent in themselves: those need a look, and an answer. */
admin.post('/businesses/bulk', H(async req => { const c = listings(req), b = z.object({ ids: z.array(z.number().int()).min(1).max(200), status: z.enum(['approved', 'rejected']) }).parse(req.body);
  const done = await q("UPDATE businesses SET status=$1 WHERE id=ANY($2) AND city_id=$3 AND status='pending' AND owner_id IS NULL RETURNING id", [b.status, b.ids, c]); await audit(req, c, b.status, 'businesses', null, { ids: done.map(x => x.id) }); return { changed: done.length }; }));
/** YouTube videos, from pasted links or a search. They wait for approval like any other Short. */
admin.post('/shorts/youtube', H(async req => {
  if (!can(req.user!.role, 'shorts')) throw new Fail(403, 'not_allowed_for_role'); const c = scope(req, req.body?.city_id); if (!c) throw new Fail(400, 'city_required');
  const b = z.object({ links: z.string().max(10000).optional(), search: z.string().trim().min(3).max(80).optional() }).parse(req.body); if (b.search && !process.env.YOUTUBE_KEY) throw new Fail(501, 'youtube_not_configured');
  try { const ids = b.search ? await find(b.search) : readLinks(b.links ?? '').slice(0, 50); if (!ids.length && !b.search) throw new Fail(400, 'no_youtube_links'); const out = await addVideos(c, ids, !!b.search); await audit(req, c, 'add_youtube', 'shorts', null, { search: b.search, ...out }); return out; }
  catch (e: any) { if (e instanceof Fail || e.code) throw e; throw new Fail(e.message === 'youtube_limit' ? 429 : 502, e.message === 'youtube_limit' ? 'youtube_limit' : 'youtube_unavailable'); }
}));
admin.post('/:resource', H(async req => {
  const { r, out } = pick(req); if (!r.create) throw new Fail(405, 'not_allowed');
  if (r.city) { out.city_id = scope(req, req.body.city_id); if (!out.city_id) throw new Fail(400, 'city_required'); }
  if (r.table === 'news') { if (!out.url) throw new Fail(400, 'link_required'); out.url_hash = urlHash(out.url); out.published_at ??= new Date(); await checkNews(out); }
  if (r.table === 'subscriptions' && !await one('SELECT 1 FROM businesses WHERE id=$1 AND city_id=$2', [out.business_id, out.city_id])) throw new Fail(400, 'business_not_in_city');
  const k = Object.keys(out), row = await one(`INSERT INTO ${r.table}(${k}) VALUES (${k.map((_, i) => '$' + (i + 1))}) RETURNING id`, Object.values(out));
  await audit(req, out.city_id ?? null, 'create', r.table, row!.id); return row;
}));
admin.patch('/:resource/:id', H(async req => {
  const { r, out } = pick(req), k = Object.keys(out), c = r.city ? scope(req) : null, id = req.params.id; if (!k.length) throw new Fail(400, 'nothing_to_change');
  const kind = r.table === 'categories' ? String(req.body.kind) : null;
  const row = await tx(async t => {
    const cur = (await t.query(`SELECT * FROM ${r.table} WHERE id::text=$1 ${c ? 'AND city_id=$2' : kind ? 'AND kind=$2' : ''} FOR UPDATE`, c ? [id, c] : kind ? [id, kind] : [id])).rows[0];
    if (!cur) throw new Fail(404, 'not_found');
    if (r.table === 'users' && cur.role !== 'user' && req.user!.role !== 'super_admin') throw new Fail(403, 'super_admin_only');
    if (r.table === 'news') { await checkNews({ ...cur, ...out }); if (out.url) out.url_hash = urlHash(out.url); if (out.status) { out.reviewed_by = req.user!.id; out.reviewed_at = new Date(); } }
    const keys = Object.keys(out);
    const u = (await t.query(`UPDATE ${r.table} SET ${keys.map((x, i) => `${x}=$${i + 2}`)} WHERE id::text=$1 ${kind ? `AND kind=$${keys.length + 2}` : ''} RETURNING *`, [id, ...Object.values(out), ...(kind ? [kind] : [])])).rows[0];
    if (r.table === 'claims' && out.status === 'approved') await t.query('UPDATE businesses SET owner_id=$1, verified=true WHERE id=$2 AND owner_id IS NULL', [u.user_id, u.business_id]);
    const owner = u.user_id ?? u.submitted_by ?? u.owner_id;       // tell the person what was decided
    if (owner && out.status && out.status !== cur.status && ['news','shorts','businesses','claims','events','jobs'].includes(r.table))
      await t.query('INSERT INTO notifications(city_id,user_id,title,body) VALUES ($1,$2,$3,$4)', [u.city_id, owner, out.status === 'approved' ? 'Approved' : out.status === 'rejected' ? 'Not approved' : 'Back in review', `${r.table}: ${typeof u.title === 'object' ? Object.values(u.title ?? {})[0] ?? '' : u.title ?? u.name ?? 'your claim'}`]);
    return u;
  });
  await audit(req, row.city_id ?? null, 'update', r.table, id, Object.fromEntries(k.map(x => [x, req.body[x]])));
}));
admin.delete('/:resource/:id(\\d+)', H(async req => {
  const r = res(req), c = r.city ? scope(req) : null; if (!r.remove) throw new Fail(405, 'not_allowed');
  if (!await one(`DELETE FROM ${r.table} WHERE id=$1 AND ($2::text IS NULL OR city_id=$2) RETURNING id`, [+req.params.id, c])) throw new Fail(404, 'not_found');
  await audit(req, c, 'delete', r.table, req.params.id);
}));

app.use((_req, res) => { res.status(404).json({ error: 'not_found' }); });
app.use((e: any, _req: Request, res: Response, _n: NextFunction) => {
  if (e instanceof Fail) return res.status(e.code).json({ error: e.message });
  if (e instanceof z.ZodError) return res.status(400).json({ error: 'check_fields', fields: e.issues.map(i => i.path.join('.')) });
  if (e.code === '23505') return res.status(409).json({ error: 'already_exists' });
  if (['23503','23514','22P02','23502','22007'].includes(e.code)) return res.status(400).json({ error: 'check_fields' });
  if (e.status && e.status < 500) return res.status(e.status).json({ error: 'bad_request' });
  console.error(e); res.status(500).json({ error: 'server_error' });
});
