import { createHash } from 'node:crypto';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { XMLParser } from 'fast-xml-parser';
import { one, q } from './db.js';

export const canonicalUrl = (raw: string) => {
  const u = new URL(raw); u.hash = ''; u.protocol = 'https:'; u.hostname = u.hostname.replace(/^www\./, '');
  for (const k of [...u.searchParams.keys()]) if (/^(utm_|fbclid|gclid|ref$|source$)/.test(k)) u.searchParams.delete(k);
  return u.toString().replace(/\/$/, '');
};
export const urlHash = (u: string) => createHash('sha256').update(canonicalUrl(u)).digest('hex');
const plain = (s: any) => String(s?.['#text'] ?? s ?? '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();

export interface Item { title: string; url: string; excerpt: string; date: Date | null; image?: string }
export function parseFeed(xml: string): Item[] {
  const d = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@', processEntities: true }).parse(xml);
  const raw = d.rss?.channel?.item ?? d.feed?.entry ?? d['rdf:RDF']?.item ?? [];
  return (Array.isArray(raw) ? raw : [raw]).flatMap((i: any) => {
    const link = Array.isArray(i.link) ? (i.link.find((l: any) => l['@rel'] !== 'self') ?? i.link[0]) : i.link;
    const url = plain(link?.['@href'] ?? link), title = plain(i.title);
    if (!title || !/^https?:\/\//.test(url)) return [];
    const at = new Date(plain(i.pubDate ?? i.published ?? i.updated ?? i['dc:date']));
    return [{ title, url, excerpt: plain(i.description ?? i.summary).slice(0, 600), date: isNaN(+at) ? null : at,
      image: i['media:content']?.['@url'] ?? i.enclosure?.['@url'] }];
  });
}

/** Scores every city by its known spellings; a headline mention counts three times. Null means not local: skip it. */
export function detectCity(item: Pick<Item,'title'|'excerpt'>, cities: { id: string; match_terms: string[] }[], sourceCity: string, cityFeed = false): string | null {
  const count = (text: string, term: string) => {
    const e = term.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Indian-language words take suffixes (ಬಳ್ಳಾರಿಯಲ್ಲಿ), so only the start is anchored for them.
    return (text.toLowerCase().match(new RegExp(/^[\x00-\x7f]+$/.test(term) ? `\\b${e}\\b` : `(?<![\\p{L}\\p{M}])${e}`, 'gu')) ?? []).length;
  };
  const score = cities.map(c => [c.id, c.match_terms.reduce((n,t) => n + 3*count(item.title, t) + count(item.excerpt, t), 0)] as const).sort((a,b) => b[1]-a[1]);
  if (score[0]?.[1] > 0) return score[0][1] === score.find(s => s[0] === sourceCity)?.[1] ? sourceCity : score[0][0];
  return cityFeed ? sourceCity : null;
}
const TOPIC: [string, RegExp][] = [
  ['crime', /police|arrest|murder|accident|killed|theft|crash|jail|court|ಪೊಲೀಸ|ಬಂಧನ|ಅಪಘಾತ|ಕೊಲೆ|ಸಾವು/i], ['politics', /election|\bBJP\b|congress|\bJD\(?S\)?|\bMLA\b|minister|ಚುನಾವಣೆ|ಸಚಿವ|ಶಾಸಕ/i],
  ['weather', /\brain|weather|heat ?wave|\bIMD\b|ಮಳೆ|ಹವಾಮಾನ/i], ['education', /school|college|university|exam|student|ಶಾಲೆ|ಕಾಲೇಜು|ವಿದ್ಯಾರ್ಥಿ|ಪರೀಕ್ಷೆ/i],
  ['sports', /cricket|kabaddi|tournament|sports|athlet|ಕ್ರೀಡ|ಕ್ರಿಕೆಟ್/i], ['development', /road|airport|railway|bridge|corporation|project|water supply|ರಸ್ತೆ|ಕಾಮಗಾರಿ|ಪಾಲಿಕೆ/i],
  ['business', /industr|jeans|steel|market|invest|ಉದ್ಯಮ|ಮಾರುಕಟ್ಟೆ/i], ['entertainment', /film|movie|concert|ಚಿತ್ರ|ಸಂಗೀತ/i],
];
export const guessCategory = (i: Pick<Item,'title'|'excerpt'>) => (TOPIC.find(([,r]) => r.test(i.title)) ?? TOPIC.find(([,r]) => r.test(i.excerpt)))?.[0] ?? 'announcements';

export const isPrivate = (ip: string) => /^(0|10|127)\.|^169\.254\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\.|^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|^(::1?$|f[cd]|fe80)|^::ffff:/i.test(ip);
async function getFeed(url: string, hops = 3): Promise<string> {
  const u = new URL(url);
  if (u.protocol !== 'https:') throw new Error('Feeds must use https');
  const ips = isIP(u.hostname) ? [{ address: u.hostname }] : await lookup(u.hostname, { all: true });
  if (ips.some(i => isPrivate(i.address))) throw new Error('Feed address is not public');
  const r = await fetch(u, { redirect: 'manual', signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'KnownMyCityBot/1.0 (RSS reader)', Accept: 'application/rss+xml, application/atom+xml, text/xml' } });
  if (r.status >= 300 && r.status < 400 && hops) return getFeed(new URL(r.headers.get('location')!, u).href, hops - 1);
  if (!r.ok) throw new Error('Feed answered ' + r.status);
  const text = await r.text(); if (text.length > 5e6) throw new Error('Feed is too large'); return text;
}

export interface Tally { seen: number; added: number; duplicates: number; notLocal: number }
export async function ingestXml(source: any, xml: string): Promise<Tally> {
  const cities = await q('SELECT id, match_terms FROM cities WHERE enabled'), t: Tally = { seen: 0, added: 0, duplicates: 0, notLocal: 0 };
  const sensitive = new Set((await q("SELECT id FROM categories WHERE kind='news' AND sensitive")).map(r => r.id));
  for (const item of parseFeed(xml)) {
    t.seen++;
    const hash = urlHash(item.url);
    if (await one('SELECT 1 FROM news WHERE url_hash=$1', [hash])) { t.duplicates++; continue; }
    const city = detectCity(item, cities as any, source.city_id);
    if (!city) { t.notLocal++; continue; }
    const at = item.date && +item.date <= Date.now() ? item.date : new Date();
    // The same event from another publisher: kept, but linked to the first story so an editor can merge it.
    const twin = await one(`SELECT id FROM news WHERE city_id=$1 AND duplicate_of IS NULL AND abs(extract(epoch FROM published_at-$3::timestamptz)) < 259200
      AND EXISTS (SELECT 1 FROM jsonb_each_text(title) x WHERE similarity(x.value,$2) > 0.45) ORDER BY published_at LIMIT 1`, [city, item.title, at]);
    const cat = guessCategory(item);
    // Every feed item waits for an editor: the publisher's text is a private note, never shown to readers.
    await q(`INSERT INTO news(city_id,category,title,source_excerpt,lang,publisher,url,url_hash,image_url,published_at,sensitive,source_id,duplicate_of)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) ON CONFLICT (url_hash) DO NOTHING`,
      [city, cat, { [source.lang]: item.title }, item.excerpt, source.lang, source.name, item.url, hash, source.images_licensed ? item.image ?? null : null, at, sensitive.has(cat), source.id, twin?.id ?? null]);
    twin ? t.duplicates++ : t.added++;
  }
  return t;
}
export async function runSource(source: any) {
  try { const t = await ingestXml(source, await getFeed(source.feed_url)); await q('UPDATE news_sources SET last_run_at=now(), last_error=NULL WHERE id=$1', [source.id]); return { source: source.name, ...t }; }
  catch (e: any) { await q('UPDATE news_sources SET last_run_at=now(), last_error=$2 WHERE id=$1', [source.id, String(e.message).slice(0, 300)]); return { source: source.name, error: e.message }; }
}
export async function runAll(cityId?: string) {
  const out: any[] = [];
  for (const s of await q("SELECT * FROM news_sources WHERE enabled AND permission<>'none' AND feed_url IS NOT NULL AND ($1::text IS NULL OR city_id=$1)", [cityId ?? null])) out.push(await runSource(s));
  return out;
}
