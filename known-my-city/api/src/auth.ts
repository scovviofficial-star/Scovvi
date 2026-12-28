import { randomBytes, scrypt as _s, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';
import { one, q } from './db.js';
import { STAFF, type Role } from './roles.js';
const scrypt = promisify(_s) as (p: string, s: Buffer, n: number) => Promise<Buffer>;
const SECRET = process.env.JWT_SECRET ?? '';
if (SECRET.length < 32) throw new Error('JWT_SECRET must be set to at least 32 characters');

export interface User { id: number; name: string; email: string; role: Role; city_id: string; admin_city_id: string | null; lang: string; status: string }
declare global { namespace Express { interface Request { user?: User } } }

export const hashPassword = async (p: string) => { const s = randomBytes(16); return s.toString('hex') + ':' + (await scrypt(p, s, 64)).toString('hex'); };
export async function checkPassword(p: string, stored: string | null) {
  const [s, h] = (stored ?? '00:' + '00'.repeat(64)).split(':');         // same work when the user does not exist
  return timingSafeEqual(await scrypt(p, Buffer.from(s, 'hex'), 64), Buffer.from(h, 'hex')) && !!stored;
}
const sha = (t: string) => createHash('sha256').update(t).digest('hex');
export async function issue(userId: number) {
  const refresh = randomBytes(32).toString('base64url');
  await q("INSERT INTO refresh_tokens(hash,user_id,expires_at) VALUES ($1,$2,now()+interval '60 days')", [sha(refresh), userId]);
  return { access: jwt.sign({ sub: String(userId) }, SECRET, { expiresIn: '15m', algorithm: 'HS256' }), refresh };
}
/** Refresh tokens work once; each use replaces the token. */
export async function rotate(token: string) {
  const r = await one('DELETE FROM refresh_tokens WHERE hash=$1 AND expires_at>now() RETURNING user_id', [sha(token)]);
  return r ? issue(r.user_id) : null;
}
export const revoke = (token: string) => q('DELETE FROM refresh_tokens WHERE hash=$1', [sha(token)]);

export async function readUser(req: Request, res: Response, next: NextFunction) {
  const t = req.headers.authorization?.replace(/^Bearer /, '');
  if (t) {
    let id: number;
    try { id = Number((jwt.verify(t, SECRET, { algorithms: ['HS256'] }) as any).sub); } catch { return res.status(401).json({ error: 'session_expired' }); }
    // Role and suspension are read from the database, so a change applies at once.
    req.user = await one<User>("SELECT id,name,email,role,city_id,admin_city_id,lang,status FROM users WHERE id=$1 AND status='active'", [id]);
    if (!req.user) return res.status(401).json({ error: 'account_unavailable' });
  }
  next();
}
export const needUser = (req: Request, res: Response, next: NextFunction) => req.user ? next() : res.status(401).json({ error: 'sign_in_required' });
export const needStaff = (req: Request, res: Response, next: NextFunction) =>
  req.user && STAFF.includes(req.user.role) ? next() : res.status(403).json({ error: 'staff_only' });
