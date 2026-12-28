export const DEMO = import.meta.env.VITE_DEMO === '1';
// Loaded only in the preview build, so sample data never ships in the real app.
const demoReq = async (m: string, path: string, body?: any) => import.meta.env.VITE_DEMO === '1' ? (await import('./demo')).demoReq(m, path, body) : null;
const BASE = (import.meta.env.VITE_API_URL ?? 'http://localhost:4000') as string;
const store = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string | null) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* */ } } };
let access: string | null = null, renewing: Promise<boolean> | null = null;
export class ApiError extends Error { constructor(public status: number, m: string, public fields?: string[]) { super(m); } }
const keep = (r: any) => { if (r?.access) { access = r.access; store.set('kmc-refresh', r.refresh); } return r; };
async function renew() {            // one refresh at a time: each token works only once
  return renewing ??= (async () => { const t = store.get('kmc-refresh'); if (!t) return false; try { const r = await fetch(BASE + '/v1/auth/refresh', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh: t }) }); if (r.status === 401) { store.set('kmc-refresh', null); access = null; } if (!r.ok) return false; keep(await r.json()); return true; } catch { return false; } })().finally(() => { renewing = null; });
}
async function http(m: string, path: string, body?: any, again = true): Promise<any> {
  if (!access && store.get('kmc-refresh')) await renew();
  const r = await fetch(BASE + '/v1' + path, { method: m, headers: { ...(body && { 'Content-Type': 'application/json' }), ...(access && { Authorization: 'Bearer ' + access }) }, body: body && JSON.stringify(body) });
  if (r.status === 401 && again && access) { access = null; if (await renew()) return http(m, path, body, false); }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new ApiError(r.status, j.error ?? 'server_error', j.fields);
  return path === '/auth/login' || path === '/auth/register' ? keep(j) : j;
}
export const req = (m: string, path: string, body?: any): Promise<any> => DEMO ? demoReq(m, path, body) : http(m, path, body);
export const qs = (o: Record<string, any>) => { const p = new URLSearchParams(); for (const [k, v] of Object.entries(o)) if (v != null && v !== '' && v !== false) p.set(k, v === true ? '1' : String(v)); const s = p.toString(); return s ? '?' + s : ''; };
export async function logout() { if (DEMO) return demoReq('POST', '/auth/logout'); const refresh = store.get('kmc-refresh'); store.set('kmc-refresh', null); access = null; if (refresh) await fetch(BASE + '/v1/auth/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh }) }).catch(() => {}); }
export const track = (city_id: string, name: string, target_type?: string, target_id?: number) => { req('POST', '/track', { city_id, name, target_type, target_id }).catch(() => {}); };
/** Uploaded files come back as /uploads/... from the local API and as full links from R2 or S3. */
export const media = (u: string) => u.startsWith('/uploads/') ? BASE + u : u;
export async function upload(file: File): Promise<string> {
  if (DEMO) return URL.createObjectURL(file);
  const r = await http('POST', '/uploads', { type: file.type, size: file.size }), local = !r.url;
  const put = await fetch(local ? BASE + r.upload : r.upload, { method: 'PUT', headers: { 'Content-Type': file.type, ...(local && { Authorization: 'Bearer ' + access }) }, body: file });
  if (!put.ok) throw new ApiError(put.status, 'upload_failed'); return local ? (await put.json()).url : r.url;
}
