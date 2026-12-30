import { one, q } from './db.js';
import { openNow } from './hours.js';
import { parseIntent, range, type Kind } from './intent.js';

const SPONSORED = (type: string, col: string) => `EXISTS (SELECT 1 FROM promotions p WHERE p.status='approved' AND p.target_type='${type}' AND p.target_id=${col} AND current_date BETWEEN p.starts_on AND p.ends_on)`;
// Fields readers may see. source_excerpt, submitted_by and other desk notes are left out on purpose.
const SELECT: Record<Kind, string> = {
  news: 'n.id,n.city_id,n.category,n.title,n.summary,n.lang,n.publisher,n.url,n.image_url,n.art,n.published_at,n.top,n.views,n.is_demo FROM news n',
  businesses: `n.id,n.city_id,n.category,n.name,n.description,n.logo_url,n.photos,n.art,n.address,ST_Y(n.location::geometry) lat,ST_X(n.location::geometry) lng,n.phone,n.whatsapp,n.source,n.source_url,n.hours,n.products,n.offers,n.verified,n.owner_id IS NOT NULL claimed,n.views,n.is_demo,
    coalesce(r.rating,0)::float rating, coalesce(r.reviews,0)::int reviews, ${SPONSORED('businesses','n.id')} sponsored
    FROM businesses n LEFT JOIN LATERAL (SELECT round(avg(rating),1) rating, count(*) reviews FROM reviews WHERE business_id=n.id AND status='approved') r ON true`,
  shorts: `n.id,n.city_id,n.title,n.description,n.video_url,n.art,n.place,n.lang,n.topic,n.official_news,n.business_id,n.views,n.is_demo,n.created_at,n.user_id,
    n.youtube_id,n.channel_url,n.thumb_url,n.wide,coalesce(n.channel,u.name) creator,u.handle,coalesce(u.verified_creator,false) verified_creator,(SELECT count(*)::int FROM marks WHERE action='like' AND target_type='shorts' AND target_id=n.id) likes,
    (SELECT count(*)::int FROM comments WHERE short_id=n.id AND status='approved') comments, ${SPONSORED('shorts','n.id')} sponsored FROM shorts n LEFT JOIN users u ON u.id=n.user_id`,
  events: `n.id,n.city_id,n.category,n.title,n.description,n.venue,ST_Y(n.location::geometry) lat,ST_X(n.location::geometry) lng,n.starts_at,n.ends_at,n.price,n.url,n.art,n.is_demo, ${SPONSORED('events','n.id')} sponsored FROM events n`,
  jobs: 'n.id,n.city_id,n.title,n.company,n.about_company,n.description,n.job_type,n.salary,n.area,n.contact,n.apply_url,n.closes_at,n.is_demo,n.created_at FROM jobs n',
};
const ORDER: Record<Kind, string> = { news: 'n.published_at DESC', businesses: 'sponsored DESC, rating DESC, reviews DESC, n.id', shorts: 'n.created_at DESC, n.id', events: 'n.starts_at', jobs: 'n.created_at DESC' };
const TEXT: Record<Kind, string> = {
  news: "n.title::text||' '||n.summary::text||' '||n.publisher||' '||n.category", businesses: "n.name||' '||n.description::text||' '||n.category||' '||n.address||' '||n.products::text",
  shorts: "n.title||' '||n.description||' '||n.place||' '||n.topic||' '||coalesce(n.channel,u.name)", events: "n.title::text||' '||n.description::text||' '||n.venue||' '||n.category", jobs: "n.title||' '||n.company||' '||n.description||' '||n.area" };
const LIVE: Partial<Record<Kind, string>> = { events: 'coalesce(n.ends_at,n.starts_at) > now()', jobs: `(n.closes_at IS NULL OR n.closes_at >= (now() AT TIME ZONE 'Asia/Kolkata')::date)` };
export const isKind = (k: string): k is Kind => k in SELECT;

export interface Opts { category?: string; terms?: string[]; lat?: number; lng?: number; km?: number; minRating?: number; sort?: string; open?: boolean; when?: 'today'|'weekend'; top?: boolean; user?: number; ids?: number[]; limit?: number; offset?: number }
export async function list(kind: Kind, city: string, o: Opts = {}) {
  const args: any[] = [city], where = ["n.city_id=$1", "n.status='approved'"], $ = (v: any) => '$' + args.push(v);
  if (LIVE[kind] && !o.ids) where.push(LIVE[kind]!);
  if (o.category && kind !== 'shorts' && kind !== 'jobs') where.push(`n.category=${$(o.category)}`);
  if (o.ids) where.push(`n.id=ANY(${$(o.ids)})`);
  if (o.top) where.push('n.top');
  if (kind === 'shorts') where.push("(n.youtube_id IS NOT NULL OR u.status='active')");
  if (o.user && kind === 'shorts') where.push(`n.user_id=${$(o.user)}`);
  for (const t of o.terms ?? []) where.push(`(${TEXT[kind]}) ILIKE ${$('%' + t.replace(/[\\%_]/g, '\\$&') + '%')}`);
  if (o.when && (kind === 'events' || kind === 'news')) { const [a,b] = range(o.when), c = kind === 'events' ? 'n.starts_at' : 'n.published_at'; where.push(`${c} < ${$(b)} AND ${kind === 'events' ? 'coalesce(n.ends_at,n.starts_at)' : c} >= ${$(a)}`); }
  let order = ORDER[kind], extra = '';
  if (kind === 'businesses') {
    if (o.minRating) where.push(`r.rating >= ${$(o.minRating)}`);
    if (o.lat != null && o.lng != null) {
      const p = `ST_SetSRID(ST_MakePoint(${$(o.lng)},${$(o.lat)}),4326)::geography`; extra = `round(ST_Distance(n.location,${p}))::int metres, `;
      if (o.km) where.push(`ST_DWithin(n.location,${p},${$(o.km * 1000)})`);
      if (o.sort === 'distance') order = 'metres NULLS LAST';
    }
    if (o.sort === 'rating') order = 'rating DESC, reviews DESC'; if (o.sort === 'popularity') order = 'n.views DESC';
  }
  if (kind === 'news' && o.sort === 'trending') order = 'n.views / power(extract(epoch FROM now()-n.published_at)/3600+2, 0.6) DESC';
  const limit = Math.min(o.limit ?? 30, 500);
  const sql = `SELECT ${extra}${SELECT[kind]} WHERE ${where.join(' AND ')} ORDER BY ${order}`;
  let rows = await q(sql + (o.open ? ' LIMIT 1000' : ` LIMIT ${$(limit)} OFFSET ${$(o.offset ?? 0)}`), args);
  if (kind === 'businesses') { rows = rows.map(r => ({ ...r, open: Object.keys(r.hours ?? {}).length ? openNow(r.hours) : null })); if (o.open) rows = rows.filter(r => r.open).slice(o.offset ?? 0, (o.offset ?? 0) + limit); }
  return rows;
}
export const ads = (city: string) => q("SELECT id,advertiser,headline,body,art,target_type,target_id,is_demo FROM promotions WHERE city_id=$1 AND placement IN ('banner','sponsored_post') AND status='approved' AND current_date BETWEEN starts_on AND ends_on ORDER BY random() LIMIT 3", [city]);
/** Stories and videos in one list: views, weighed down as they get older. */
export const rank = (news: any[], shorts: any[]) => { const s = (v: number, at: string | Date) => (v + 1) / ((Date.now() - +new Date(at)) / 36e5 + 2) ** 0.6;
  return [...news.filter(x => x.views > 0).map(x => ({ ...x, type: 'news', score: s(x.views, x.published_at) })), ...shorts.filter(x => x.views > 0).map(x => ({ ...x, type: 'shorts', score: s(x.views, x.created_at) }))].sort((a, b) => b.score - a.score).slice(0, 5); };
export async function home(city: string) {
  const [top, trending, latest, shorts, businesses, events, jobs, ad] = await Promise.all([
    list('news', city, { top: true, limit: 6 }), list('news', city, { sort: 'trending', limit: 5 }), list('news', city, { limit: 12 }), list('shorts', city, { limit: 8 }),
    list('businesses', city, { limit: 8 }), list('events', city, { limit: 5 }), list('jobs', city, { limit: 4 }), ads(city)]);
  return { top, trending: rank(trending, shorts), latest: latest.filter(x => !top.some(y => y.id === x.id)).slice(0, 5), shorts, businesses, events, jobs, ads: ad };
}
export async function search(city: string, raw: string, at: { lat?: number; lng?: number } = {}) {
  const c = await one('SELECT match_terms FROM cities WHERE id=$1', [city]), i = parseIntent(raw, c?.match_terms ?? []);
  const kinds: Kind[] = i.kinds.length ? i.kinds : ['news','businesses','shorts','events','jobs'], out: any = { intent: i };
  await Promise.all(kinds.map(async k => { out[k] = await list(k, city, { terms: i.terms, limit: 20, when: i.when, ...(k === 'businesses' ? { category: i.category, open: i.open, ...at, sort: i.near && at.lat != null ? 'distance' : i.best ? 'rating' : undefined } : {}) }); }));
  return out;
}
