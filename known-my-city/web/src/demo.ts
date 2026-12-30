// The API's routes, answered in the browser from the shared demo data. Used only by `npm run build:demo`.
import * as seed from '../../api/src/seed-data';
import { openNow } from '../../api/src/hours';
import { parseIntent, range } from '../../api/src/intent';
import { fromOverture, newOnly, type Place, type Raw } from '../../api/src/places';
import overture from '../../api/data/overture-ballari.json';
import { can, RESOURCES, type Role } from '../../api/src/roles';
type Row = Record<string, any>;
const KEY = 'kmc-real-4', DAY = 864e5, iso = (ms: number) => new Date(ms).toISOString();
const at = (d: number, h: number) => { const x = new Date(Date.now() + 198e5 + d * DAY); x.setUTCHours(h, 0, 0, 0); return +x - 198e5; };
function fresh(): Record<string, Row[]> {
  const c = (r: readonly any[]) => r.map(x => { const { days, day_from, day_to, starts, ends, day, hour, hours, ...o } = x; if (days != null) o.created_at = iso(Date.now() - (days + .1) * DAY); else o.created_at = iso(Date.now());
    if (day_from != null) { o.starts_on = iso(Date.now() + day_from * DAY).slice(0, 10); o.ends_on = iso(Date.now() + day_to * DAY).slice(0, 10); } if (starts || day != null) { o.starts_at = starts ?? iso(at(day, hour)); o.ends_at = ends ?? iso(at(day, hour) + hours * 36e5); } else if (hours) o.hours = hours; return structuredClone(o); });
  const businesses = c(seed.businesses);
  return { businesses: [...businesses, ...listing(newOnly(fromOverture(overture.places as Raw[], 'Ballari'), businesses as any), 'ballari', 'overture', businesses.length + 1)], ...Object.fromEntries(['cities','languages','categories','news','news_sources','users','reviews','shorts','comments','events','jobs','plans','subscriptions','promotions','notifications'].map(k => [k, c((seed as any)[k])])), claims: [], reports: [], marks: [], analytics: [], me: [] };
}
const listing = (l: Place[], city_id: string, source: string, id: number): Row[] => [...l].reverse().map((x, i) => ({ id: id + i, city_id, source, status: 'pending', art: 'shop', description: {}, hours: {}, products: [], offers: [], photos: [], verified: false, owner_id: null, views: 0, is_demo: false, created_at: iso(Date.now()), ...x }));
let db = fresh(); try { localStorage.removeItem('kmc-real-3'); } catch { /* storage is optional */ }
try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (s) { db = { ...db, ...s }; db.shorts = db.shorts.filter(x => !x.video_url.startsWith('blob:')); } } catch { /* storage is optional */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* storage is optional */ } };
export const resetDemo = () => { try { localStorage.removeItem(KEY); } catch { /* */ } db = fresh(); };
export const session: { role: Role } = { role: 'super_admin' };
class E extends Error { constructor(public status: number, m: string) { super(m); } }
const get = (t: string, id: any) => db[t].find(x => String(x.id) === String(id));
const nextId = (t: string) => Math.max(0, ...db[t].map(x => +x.id || 0)) + 1;
const live = (p: Row) => p.status === 'approved' && p.starts_on <= iso(Date.now()).slice(0, 10) && p.ends_on >= iso(Date.now()).slice(0, 10);
const sponsored = (t: string, id: number) => db.promotions.some(p => live(p) && p.target_type === t && p.target_id === id);
const count = (a: string, t: string, id: number) => db.marks.filter(m => m.action === a && m.target_type === t && m.target_id === id).length;
const metres = (a: Row, lat: number, lng: number) => { const r = Math.PI / 180, x = (a.lng - lng) * r * Math.cos((a.lat + lat) * r / 2), y = (a.lat - lat) * r; return Math.round(Math.hypot(x, y) * 6371000); };
const user = () => db.me[0] ?? (() => { throw new E(401, 'sign_in_required'); })();
function list(kind: string, city: string, o: Row = {}): Row[] {
  let r = db[kind].filter(x => x.city_id === city && x.status === 'approved').map(({ source_excerpt, submitted_by, ...x }): Row => {
    if (kind === 'businesses') { const v = db.reviews.filter(y => y.business_id === x.id && y.status === 'approved'); return { ...x, claimed: !!x.owner_id, rating: v.length ? Math.round(v.reduce((n, y) => n + y.rating, 0) / v.length * 10) / 10 : 0, reviews: v.length, open: Object.keys(x.hours ?? {}).length ? openNow(x.hours) : null, sponsored: sponsored(kind, x.id), ...(o.lat != null && x.lat != null && { metres: metres(x, +o.lat, +o.lng) }) }; }
    if (kind === 'shorts') { const u = get('users', x.user_id) ?? db.me[0] ?? {}; return { ...x, creator: x.channel ?? u.name, handle: u.handle, verified_creator: !x.channel && !!u.verified_creator, likes: count('like', kind, x.id), comments: db.comments.filter(c => c.short_id === x.id && c.status === 'approved').length, sponsored: sponsored(kind, x.id) }; }
    return { ...x, sponsored: sponsored(kind, x.id) }; });
  if (kind === 'events' && !o.ids) r = r.filter(x => +new Date(x.ends_at ?? x.starts_at) > Date.now());
  if (kind === 'jobs' && !o.ids) r = r.filter(x => !x.closes_at || x.closes_at >= new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10));   // closing dates are Indian dates
  if (o.ids) { const s = String(o.ids).split(','); r = r.filter(x => s.includes(String(x.id))); }
  if (o.category && kind !== 'jobs' && kind !== 'shorts') r = r.filter(x => x.category === o.category);
  if (o.user) r = r.filter(x => String(x.user_id) === String(o.user));
  if (o.top) r = r.filter(x => x.top); if (o.km) r = r.filter(x => x.metres != null && x.metres <= o.km * 1000); if (o.minRating) r = r.filter(x => x.rating >= +o.minRating); if (o.open) r = r.filter(x => x.open);
  for (const t of o.terms ?? []) r = r.filter(x => JSON.stringify([x.title, x.summary, x.name, x.description, x.publisher, x.company, x.venue, x.area, x.address, x.place, x.products, x.category, x.creator, x.topic]).toLowerCase().includes(t));
  if (o.when && (kind === 'events' || kind === 'news')) { const [a, b] = range(o.when); r = r.filter(x => kind === 'events' ? +new Date(x.starts_at) < +b && +new Date(x.ends_at ?? x.starts_at) >= +a : +new Date(x.published_at) >= +a && +new Date(x.published_at) < +b); }
  const by = (f: (x: Row) => number) => r.sort((a, b) => f(b) - f(a));
  if (kind === 'news') by(o.sort === 'trending' ? x => (x.views + 5) / ((Date.now() - +new Date(x.published_at)) / 36e5 + 2) ** .6 : x => +new Date(x.published_at));
  else if (kind === 'businesses') by(o.sort === 'distance' ? x => -(x.metres ?? 1e9) : o.sort === 'popularity' ? x => x.views : x => (o.sort === 'rating' || !x.sponsored ? 0 : 100) + x.rating + x.reviews / 100);
  else if (kind === 'events') by(x => -new Date(x.starts_at)); else by(x => +new Date(x.created_at));
  return r.slice(0, o.limit ? +o.limit : 60);
}
const hot = (v: number, at: string) => (v + 1) / ((Date.now() - +new Date(at)) / 36e5 + 2) ** .6;
const DAYS = () => Array.from({ length: 14 }, (_, i) => iso(Date.now() + 198e5 - (13 - i) * DAY).slice(0, 10));
function admin(m: string, name: string, id: string | undefined, q: Row, b: Row): any {
  if (session.role === 'user') throw new E(403, 'staff_only');
  const city = session.role === 'super_admin' ? q.city || null : 'ballari', mine = (x: Row) => !city || x.city_id === city;
  if (name === 'stats') { const n = (t: string, s = 'pending') => db[t].filter(x => x.status === s && mine(x)).length; const a = db.analytics.filter(mine), g: Row = {}; a.forEach(x => g[x.name] = (g[x.name] ?? 0) + 1);
    return { queue: { ...Object.fromEntries(['news','shorts','businesses','claims','events','jobs','comments','promotions'].map(t => [t, n(t)])), reports: n('reports', 'open') }, totals: Object.fromEntries(['users','news','shorts','businesses','events','jobs'].map(t => [t, db[t].filter(mine).length])), days: DAYS().map(day => ({ day, n: a.filter(x => x.at === day).length })), actions: Object.entries(g).map(([name, n]) => ({ name, n })).sort((x, y) => y.n - x.n) }; }
  if (name === 'ingest') { if (!can(session.role, 'news_sources')) throw new E(403, 'not_allowed_for_role'); return []; }
  const r = RESOURCES[name]; if (!r) throw new E(404, 'not_found'); if (!can(session.role, name)) throw new E(403, 'not_allowed_for_role');
  if (name === 'shorts' && id === 'youtube') throw new E(501, 'youtube_unavailable');
  if (name === 'businesses' && id === 'import') { const c = b.city_id || city || 'ballari', l = newOnly(b.rows as Place[], db.businesses.filter(x => x.city_id === c) as any); db.businesses.push(...listing(l, c, 'direct', nextId('businesses'))); return { added: l.length, skipped: b.rows.length - l.length }; }
  if (name === 'businesses' && id === 'bulk') { let n = 0; for (const x of db.businesses) if (b.ids.includes(x.id) && mine(x) && x.status === 'pending' && !x.owner_id) { x.status = b.status; n++; } return { changed: n }; }
  if (m === 'GET') return db[name].filter(x => (!r.city || mine(x)) && (!q.category || x.category === q.category) && (!q.status || x.status === q.status) && (!q.q || JSON.stringify(x).toLowerCase().includes(String(q.q).toLowerCase()))).map((x): Row => ({ ...x, user_name: x.user_id ? (get('users', x.user_id) ?? db.me[0])?.name : undefined, business_name: x.business_id ? get('businesses', x.business_id)?.name : undefined })).sort((a, c) => typeof a.id === 'number' ? c.id - a.id : 0).slice(+q.offset || 0, (+q.offset || 0) + (+q.limit || 100));
  const v = Object.fromEntries(Object.entries(b).filter(([k]) => r.columns.includes(k)).map(([k, x]) => [k, x === '' ? null : x]));
  if (r.locked?.some(k => k in v) && session.role !== 'super_admin') throw new E(403, 'super_admin_only');
  for (const k of ['url','apply_url','homepage','feed_url']) if (v[k] && !/^https?:\/\//.test(v[k])) throw new E(400, 'bad_link');
  const check = (x: Row) => { if (name === 'news' && x.status === 'approved' && !Object.values(x.summary ?? {}).some((s: any) => s?.length >= 20)) throw new E(422, 'summary_required'); if (name === 'news_sources' && x.enabled && x.permission === 'none') throw new E(400, 'permission_required'); };
  if (m === 'POST') { const x: Row = { id: nextId(name), created_at: iso(Date.now()), ...(r.city && { city_id: b.city_id || city || 'ballari' }), ...(name === 'news' && { published_at: iso(Date.now()), art: 'fort', views: 0, status: 'pending' }), ...(['businesses','events','jobs','promotions'].includes(name) && { status: 'approved', art: 'shop', products: [], offers: [], photos: [], hours: {}, views: 0, impressions: 0, clicks: 0 }), ...(name === 'cities' && { enabled: true, live: false, match_terms: [b.name?.en] }), ...Object.fromEntries(Object.entries(v).filter(([, x]) => x != null)) }; check(x); db[name].push(x); return { id: x.id }; }
  const i = db[name].findIndex(x => String(x.id) === id && (!r.city || mine(x)) && (name !== 'categories' || x.kind === b.kind)); if (i < 0) throw new E(404, 'not_found');
  if (m === 'DELETE') { db[name].splice(i, 1); return {}; }
  const x = { ...db[name][i], ...v }; check(x); db[name][i] = x;
  if (name === 'claims' && v.status === 'approved') Object.assign(get('businesses', x.business_id)!, { owner_id: x.user_id, verified: true });
  if (v.status && v.status !== 'pending' && [x.user_id, x.submitted_by, x.owner_id].includes(99)) db.notifications.push({ id: nextId('notifications'), city_id: x.city_id, user_id: 99, title: v.status === 'approved' ? 'Approved' : 'Not approved', body: String(x.title?.en ?? x.title ?? x.name ?? x.business_name ?? 'Your claim'), created_at: iso(Date.now()) });
  return {};
}
function route(m: string, path: string, b: any): any {
  const u = new URL(path, 'http://x'), p = u.pathname.split('/').filter(Boolean), q: Row = Object.fromEntries(u.searchParams);
  if (p[0] === 'admin') return admin(m, p[1], p[2], q, b ?? {});
  if (p[0] === 'config') return { google: false };
  if (p[0] === 'cities') return db.cities.filter(c => c.enabled); if (p[0] === 'languages') return db.languages.filter(l => l.enabled !== false); if (p[0] === 'categories') return db.categories;
  if (p[0] === 'auth') { if (p[1] === 'logout') { db.me = []; return {}; } db.me = [{ id: 99, name: b.name, handle: null, email: 'preview account', bio: '', city_id: b.city_id ?? 'ballari', lang: b.lang ?? 'en', interests: [], role: 'user', status: 'active', is_demo: true }]; db.users = [...db.users.filter(x => x.id !== 99), db.me[0]]; return { user: db.me[0] }; }
  if (p[0] === 'me' && !p[1]) { if (m === 'PATCH') { Object.assign(user(), b); Object.assign(get('users', 99) ?? {}, b); } return user(); }
  if (p[1] === 'marks') { user(); if (m === 'PUT') { db.marks = db.marks.filter(x => !(x.action === b.action && x.target_type === b.target_type && x.target_id === b.target_id)); if (b.on) db.marks.unshift(b); } return db.marks; }
  if (p[0] === 'account') { user(); return p[2] === 'shorts' ? db.shorts.filter(x => x.user_id === 99).reverse() : [...db.businesses.filter(x => x.owner_id === 99), ...db.claims.filter(c => c.user_id === 99 && c.status === 'pending').map(c => ({ ...get('businesses', c.business_id), status: 'pending' }))]; }
  if (p[0] === 'track') { db.analytics.push({ city_id: b.city_id, name: b.name, at: DAYS()[13] }); if (db.analytics.length > 3000) db.analytics.shift(); const t = b.target_id && (b.name === 'play' ? get('shorts', b.target_id) : b.name.startsWith('ad_') ? get('promotions', b.target_id) : null); if (t) { const k = b.name === 'play' ? 'views' : b.name === 'ad_view' ? 'impressions' : 'clicks'; t[k] = (t[k] ?? 0) + 1; } return {}; }
  if (p[0] === 'creators') { const x = get('users', p[1]); if (!x) throw new E(404, 'not_found'); return { ...x, followers: count('follow', 'users', x.id) }; }
  if (p[0] === 'reports') { user(); db.reports.push({ id: nextId('reports'), city_id: get(b.target_type, b.target_id)?.city_id, user_id: 99, status: 'open', created_at: iso(Date.now()), ...b }); return {}; }
  if (p[0] === 'shorts') { if (m === 'GET') return db.comments.filter(c => c.short_id === +p[1] && c.status === 'approved').map(c => ({ ...c, name: (get('users', c.user_id) ?? db.me[0])?.name })).reverse();
    const c = { id: nextId('comments'), city_id: get('shorts', p[1])!.city_id, short_id: +p[1], user_id: user().id, body: b.body.trim(), status: /https?:|www\.|\b\d{10}\b/i.test(b.body) ? 'pending' : 'approved', created_at: iso(Date.now()) }; db.comments.push(c); return { ...c, name: user().name }; }
  if (p[0] === 'businesses') { const x = get('businesses', p[1])!; if (p[2] === 'claims') { if (x.owner_id || db.claims.some(c => c.business_id === x.id && c.user_id === 99)) throw new E(409, 'already_claimed'); db.claims.push({ id: nextId('claims'), city_id: x.city_id, business_id: x.id, user_id: user().id, message: b.message, status: 'pending', created_at: iso(Date.now()) }); return {}; }
    if (x.owner_id === user().id) throw new E(403, 'own_business'); db.reviews = db.reviews.filter(r => !(r.business_id === x.id && r.user_id === 99)); db.reviews.push({ id: nextId('reviews'), city_id: x.city_id, business_id: x.id, user_id: 99, rating: b.rating, body: b.body, status: 'approved', created_at: iso(Date.now()) }); return {}; }
  if (p[0] === 'c') { const city = p[1], k = p[2];
    if (k === 'home') return { top: list('news', city, { top: 1, limit: 6 }), trending: [...list('news', city, { limit: 12 }).filter(x => x.views > 0).map((x): Row => ({ ...x, type: 'news', score: hot(x.views, x.published_at) })), ...list('shorts', city).filter(x => x.views > 0).map((x): Row => ({ ...x, type: 'shorts', score: hot(x.views, x.created_at) }))].sort((a, c) => c.score - a.score).slice(0, 5), latest: list('news', city, { limit: 12 }).filter(x => !x.top).slice(0, 5), shorts: list('shorts', city, { limit: 8 }), businesses: list('businesses', city, { limit: 8 }), events: list('events', city, { limit: 5 }), jobs: list('jobs', city, { limit: 4 }), ads: db.promotions.filter(x => x.city_id === city && ['banner','sponsored_post'].includes(x.placement) && live(x)).slice(0, 3) };
    if (k === 'search') { const i = parseIntent(q.q, get('cities', city)?.match_terms ?? []), out: Row = { intent: i }; for (const x of i.kinds.length ? i.kinds : ['news','businesses','shorts','events','jobs']) out[x] = list(x, city, { terms: i.terms, when: i.when, ...(x === 'businesses' && { category: i.category, open: i.open, lat: q.lat, lng: q.lng, sort: i.near && q.lat ? 'distance' : i.best ? 'rating' : undefined }) }); return out; }
    if (k === 'notifications') return db.notifications.filter(n => n.city_id === city && (!n.user_id || (db.me[0] && n.user_id === 99))).reverse();
    if (k === 'submit') { const t = p[3], base = { id: nextId(t), city_id: city, status: 'pending', created_at: iso(Date.now()), lang: 'en', art: 'fort', views: 0 }; user();
      if ((t === 'jobs' || t === 'events') && !db.businesses.some(x => x.id === +b.business_id && x.owner_id === 99 && x.verified)) throw new E(403, 'verified_business_required');
      const l = (s: string) => ({ [b.lang ?? 'en']: s }); db[t].push(t === 'news' ? { ...base, ...b, title: l(b.title), summary: l(b.summary), sensitive: true, published_at: iso(Date.now()), submitted_by: 99 } : t === 'shorts' ? { ...base, ...b, user_id: 99, official_news: false } : t === 'businesses' ? { ...base, ...b, art: 'shop', description: l(b.description ?? ''), hours: {}, products: [], offers: [], photos: [], owner_id: 99, verified: false, lat: +b.lat, lng: +b.lng } : t === 'events' ? { ...base, ...b, art: 'festival', title: l(b.title), description: l(b.description ?? ''), submitted_by: 99 } : { ...base, ...b, company: get('businesses', b.business_id)!.name, about_company: '', submitted_by: 99 }); return base; }
    if (p[3]) { const x = list(k, city, { ids: p[3], ...q })[0]; if (!x) throw new E(404, 'not_found'); const o = get(k, x.id)!; if (k !== 'shorts') o.views = (o.views ?? 0) + 1; if (k === 'businesses') x.review_list = db.reviews.filter(r => r.business_id === x.id && r.status === 'approved').map(r => ({ ...r, name: (get('users', r.user_id) ?? db.me[0])?.name })).reverse(); return x; }
    return list(k, city, q); }
  throw new E(404, 'not_found');
}
export async function demoReq(m: string, path: string, body?: any) { await new Promise(r => setTimeout(r, 60)); const out = route(m, path, body); if (m !== 'GET') keep(); return structuredClone(out); }
