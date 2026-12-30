// Finds and credits YouTube videos through YouTube's official services. Nothing is downloaded: the app shows YouTube's own player.
import { one, q } from './db.js';
export interface Video { id: string; title: string; channel: string; channel_url: string; thumb_url: string; wide: boolean }

/** The video ids in pasted text: watch, Shorts, youtu.be and embed links, one or many. */
export const readLinks = (text: string) => [...new Set([...text.matchAll(/(?:youtube(?:-nocookie)?\.com\/(?:shorts\/|embed\/|live\/|watch\?(?:[^\s#]*&)?v=)|youtu\.be\/)([\w-]{11})(?![\w-])/g)].map(m => m[1]))];
/** Public credit for one video. Null means it is private, removed, or its owner does not allow playing it elsewhere. */
export async function lookup(id: string): Promise<Video | null> {
  const r = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/shorts/' + id), { signal: AbortSignal.timeout(8000) });
  if ([400, 401, 403, 404].includes(r.status)) return null; if (!r.ok) throw new Error('youtube_unavailable');
  const d: any = await r.json(), web = (u: any, host: RegExp) => { try { const x = new URL(u); return x.protocol === 'https:' && host.test(x.hostname) ? x.href : ''; } catch { return ''; } };
  return { id, title: String(d.title).slice(0, 200), channel: String(d.author_name).slice(0, 100), channel_url: web(d.author_url, /(^|\.)youtube\.com$/), thumb_url: web(d.thumbnail_url, /(^|\.)ytimg\.com$/), wide: d.width > d.height };
}
/** Up to 25 short videos for a search. Needs YOUTUBE_KEY. Google allows about 100 searches a day free. */
export async function find(words: string): Promise<string[]> {
  const r = await fetch('https://www.googleapis.com/youtube/v3/search?' + new URLSearchParams({ part: 'id', type: 'video', videoDuration: 'short', videoEmbeddable: 'true', safeSearch: 'strict', regionCode: 'IN', maxResults: '25', q: words }), { headers: { 'X-Goog-Api-Key': process.env.YOUTUBE_KEY! }, signal: AbortSignal.timeout(8000) });
  if (r.status === 403 || r.status === 429) throw new Error('youtube_limit'); if (!r.ok) throw new Error('youtube_unavailable');
  return ((await r.json() as any).items ?? []).map((x: any) => x.id?.videoId).filter((x: any) => /^[\w-]{11}$/.test(x));
}
const each = async <T, R>(l: T[], f: (x: T) => Promise<R>) => { const out: R[] = []; for (let i = 0; i < l.length; i += 8) out.push(...await Promise.all(l.slice(i, i + 8).map(f))); return out; };
/** Adds videos as pending. `tall` keeps only upright ones, for search results. */
export async function addVideos(city: string, ids: string[], tall = false) {
  const have = new Set((await q('SELECT youtube_id FROM shorts WHERE city_id=$1 AND youtube_id=ANY($2)', [city, ids])).map(x => x.youtube_id)), fresh = ids.filter(x => !have.has(x)); let added = 0, unusable = 0;
  for (const v of await each(fresh, id => lookup(id))) {
    if (!v || !v.channel) { unusable++; continue; } if (tall && v.wide) continue;
    if (await one(`INSERT INTO shorts(city_id,title,video_url,youtube_id,channel,channel_url,thumb_url,wide,checked_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,now()) ON CONFLICT (city_id,youtube_id) DO NOTHING RETURNING id`, [city, v.title, 'https://www.youtube.com/shorts/' + v.id, v.id, v.channel, v.channel_url, v.thumb_url, v.wide])) added++;
  }
  return { added, already: have.size, unusable };
}
/** Weekly: refreshes the credit, and takes down videos their owner has removed or made private. */
export async function recheck() {
  for (const s of await q("SELECT id,youtube_id FROM shorts WHERE youtube_id IS NOT NULL AND status<>'rejected' AND (checked_at IS NULL OR checked_at < now()-interval '7 days') ORDER BY checked_at NULLS FIRST LIMIT 200")) {
    let v; try { v = await lookup(s.youtube_id); } catch { continue; }      // YouTube is down or slow: try again next time
    if (v) await q('UPDATE shorts SET title=$2,channel=$3,channel_url=$4,thumb_url=$5,checked_at=now() WHERE id=$1', [s.id, v.title, v.channel, v.channel_url, v.thumb_url]);
    else await q("UPDATE shorts SET status='rejected',checked_at=now() WHERE id=$1", [s.id]);
  }
}
