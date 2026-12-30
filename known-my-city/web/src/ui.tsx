import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { BadgeCheck, Banknote, BedDouble, BookOpen, Building2, CakeSlice, Camera, Droplets, Fuel, Gem, Gift, Glasses, HandCoins, HeartHandshake, Package, PaintRoller, PawPrint, Printer, Ruler, Settings2, Sofa, Trophy, WashingMachine, Zap, Clapperboard, Briefcase, Car, CircleAlert, Coffee, Dumbbell, GraduationCap, HardHat, Hospital, KeyRound, Landmark, PartyPopper, Pill, Plane, School, Scissors, Shirt, ShoppingBag, ShoppingCart, Smartphone, Star, Stethoscope, Store, UtensilsCrossed, Wrench, X } from 'lucide-react';
import { page, photo, PHOTOS } from './photos'; import { media } from './api'; import type { Lang } from './i18n';

export interface Ctx {
  city: any; cities: any[]; cats: any[]; lang: Lang; user: any; marks: any[]; pos: { lat: number; lng: number; real: boolean } | null;
  t: (k: string, v?: Record<string, any>) => string; tx: (x: any) => string; go: (h: string) => void; back: () => void;
  set: (p: { city?: string; lang?: Lang; user?: any; pos?: any }) => void; mark: (action: string, type: string, id: number) => Promise<boolean>; has: (action: string, type: string, id: number) => boolean;
  toast: (m: string) => void; need: () => boolean; share: (hash: string, title: string) => void; report: (type: string, id: number) => void; cat: (kind: string, id: string) => string; locate: () => Promise<boolean>; pickCity: () => void;
}
export const App = createContext<Ctx>(null as any); export const useApp = () => useContext(App);

export function Logo({ size = 30, word = true }: { size?: number; word?: boolean }) {
  return <span className="logo" style={{ fontSize: size * .62 }}><Mark size={size} />{word && <b>Known My City</b>}</span>;
}
/** A map pin whose head is a fort: three battlements and an open gate. */
export const Mark = ({ size = 30 }) => <svg width={size} height={size * 1.16} viewBox="0 0 50 58" aria-hidden="true"><path d="M25 57C14 45 5 36 5 24V8.5A3.5 3.5 0 0 1 8.500 5h4A3.500 3.500 0 0 1 16 8.500V12h3.500V4.500A3.500 3.500 0 0 1 23 1h4a3.500 3.500 0 0 1 3.500 3.500V12H34V8.500A3.500 3.500 0 0 1 37.500 5h4A3.500 3.500 0 0 1 45 8.500V24c0 12-9 21-20 33Z" fill="#5ce1d0"/><path d="M17 38V27a8 8 0 0 1 16 0v11q-4 5.500-8 9.500-4-4-8-9.500Z" fill="#2a78bd"/><path d="M17 38V27a8 8 0 0 1 8-8v28.500q-4-4-8-9.500Z" fill="#0a1118" opacity=".28"/></svg>;
export function Art({ kind, src, className = '', credit, children }: { kind: string; src?: string | null; className?: string; credit?: boolean; children?: ReactNode }) {
  const own = src && !src.startsWith('photos/'), k = photo(src && !own ? src.slice(7, -4) : kind), { t } = useApp() ?? {}, p = PHOTOS[k];
  return <div className={'art ' + className}><img src={own ? media(src) : `photos/${k}.jpg`} alt={own ? '' : p.what} loading={className === 'hero' ? 'eager' : 'lazy'} onError={own ? e => { e.currentTarget.style.visibility = 'hidden'; } : undefined} />{children}{credit && !own && <a className="cred" href={page(k)} target="_blank" rel="noopener">{t('illustration')}: {p.by}, {p.lic}</a>}</div>;
}
export const ICON: Record<string, any> = { restaurant: UtensilsCrossed, cafe: Coffee, hotel: BedDouble, hospital: Hospital, clinic: Stethoscope, pharmacy: Pill, clothing: Shirt, supermarket: ShoppingCart, mall: ShoppingBag, salon: Scissors, school: School, college: GraduationCap, realestate: KeyRound, construction: HardHat, automobile: Car, mechanic: Wrench, electronics: Smartphone, planner: PartyPopper, travel: Plane, gym: Dumbbell, professional: Briefcase, sights: Landmark, bank: Banknote, cinema: Clapperboard, electrician: Zap, plumber: Droplets, tailor: Ruler, repair: Settings2, homeservice: PaintRoller, laundry: WashingMachine, bakery: CakeSlice, jewellery: Gem, furniture: Sofa, optician: Glasses, books: BookOpen, gifts: Gift, sports: Trophy, pets: PawPrint, photographer: Camera, printing: Printer, courier: Package, finance: HandCoins, fuel: Fuel, government: Building2, worship: HeartHandshake };
/** A listing shows its own photo. Without one it gets its category icon, never a picture of some other place. */
export function Thumb({ x, className = '', children }: { x: any; className?: string; children?: ReactNode }) { const I = ICON[x.category] ?? Store; return x.photos?.[0] ? <Art kind={x.art} src={x.photos[0]} className={className}>{children}</Art> : <div className={'art tile ' + className}><I strokeWidth={1.6} />{children}</div>; }
export const Demo = () => <span className="tag">{useApp().t('demo')}</span>;
export const Spon = () => <span className="tag spon">{useApp().t('sponsored')}</span>;
export const Ok = () => <BadgeCheck className="ok" size={17} aria-label={useApp().t('verified')} />;
export const Stars = ({ n, c }: { n: number; c?: number }) => <span className="stars"><Star size={14} fill="currentColor" />{n ? n.toFixed(1) : '–'}{c != null && <i>({c})</i>}</span>;
export const Avatar = ({ name = '?', size = 40 }: { name?: string; size?: number }) => <span className="avatar" style={{ width: size, height: size, fontSize: size * .44 }}>{[...name][0]?.toUpperCase()}</span>;

export function useLoad<T = any>(fn: () => Promise<T>, deps: any[]) {
  const [s, set] = useState<{ data?: T; error?: any; loading: boolean }>({ loading: true }), n = useRef(0);
  const run = useCallback(() => { const me = ++n.current; set(x => ({ ...x, error: undefined, loading: true })); fn().then(data => me === n.current && set({ data, loading: false }), error => me === n.current && set({ error, loading: false })); }, deps);
  useEffect(() => { set({ loading: true }); run(); return () => { n.current++; }; }, [run]);
  return { ...s, reload: run };
}
export function Load({ s, children, skeleton }: { s: { data?: any; error?: any; loading: boolean; reload: () => void }; children: (d: any) => ReactNode; skeleton?: ReactNode }) {
  const { t } = useApp();
  if (s.data !== undefined) return <>{children(s.data)}</>;
  if (s.error) return <Empty icon={<CircleAlert />} title={t(s.error.status === 404 ? 'empty' : 'error')} body={s.error.status === 404 ? '' : t('errorBody')}><button className="btn" onClick={s.reload}>{t('retry')}</button></Empty>;
  return <>{skeleton ?? <Bones />}</>;
}
export const Bones = ({ n = 5 }) => <div className="bones" aria-busy="true">{Array.from({ length: n }, (_, i) => <div key={i}><i /><span><b /><b /></span></div>)}</div>;
export const Empty = ({ icon, title, body, children }: { icon?: ReactNode; title: string; body?: string; children?: ReactNode }) => <div className="empty">{icon ?? <Mark size={40} />}<h2>{title}</h2>{body && <p>{body}</p>}{children}</div>;
export function Sheet({ title, onClose, children, side }: { title?: string; onClose: () => void; children: ReactNode; side?: boolean }) {
  const r = useRef<HTMLDivElement>(null), cb = useRef(onClose); cb.current = onClose;
  useEffect(() => { const was = document.activeElement as HTMLElement; r.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') cb.current(); if (e.key === 'Tab') { const f = [...r.current!.querySelectorAll<HTMLElement>('button,a[href],input,select,textarea')].filter(x => !x.hasAttribute('disabled')); const a = f[0], z = f.at(-1); if (e.shiftKey && (document.activeElement === a || document.activeElement === r.current)) { e.preventDefault(); z?.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a?.focus(); } } };
    addEventListener('keydown', k); return () => { removeEventListener('keydown', k); was?.focus?.(); }; }, []);
  return createPortal(<div className={'scrim' + (side ? ' side' : '')} onClick={e => e.target === e.currentTarget && onClose()}><div className="sheet" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={r}>{title && <header><h2>{title}</h2><button className="ic" onClick={onClose} aria-label="Close"><X /></button></header>}{children}</div></div>, document.body);
}
export interface Field { k: string; label: string; type?: 'text'|'area'|'select'|'number'|'email'|'password'|'tel'|'url'|'date'|'datetime-local'|'file'|'check'|'ml'|'lines'|'json'; options?: [string, string][]; required?: boolean; min?: number; max?: number; hint?: string; accept?: string; auto?: string }
const ML: [Lang, string][] = [['en','English'],['kn','ಕನ್ನಡ'],['te','తెలుగు'],['hi','हिन्दी']];
export function Form({ fields, init = {}, submit, onSubmit, note }: { fields: Field[]; init?: any; submit: string; onSubmit: (v: any) => Promise<any>; note?: string }) {
  const [v, setV] = useState<any>(init), [err, setErr] = useState(''), [busy, setBusy] = useState(false), s = (k: string, x: any) => setV((o: any) => ({ ...o, [k]: x }));
  return <form className="form" onSubmit={async e => { e.preventDefault(); setErr(''); setBusy(true); try { await onSubmit(v); } catch (x: any) { setErr(explain(x)); } finally { setBusy(false); } }}>
    {fields.map(f => { const id = 'f-' + f.k, val = v[f.k] ?? '', c = { id, required: f.required, value: val, onChange: (e: any) => s(f.k, e.target.value) };
      if (f.type === 'check') return <label key={f.k} className="check"><input type="checkbox" checked={!!v[f.k]} onChange={e => s(f.k, e.target.checked)} />{f.label}</label>;
      if (f.type === 'ml') return <fieldset key={f.k}><legend>{f.label}</legend>{ML.map(([l, n]) => <label key={l}><span>{n}</span><textarea rows={f.k === 'title' || f.k === 'name' ? 1 : 3} value={v[f.k]?.[l] ?? ''} required={f.required && l === 'en'} onChange={e => { const x = { ...v[f.k], [l]: e.target.value }; if (!e.target.value) delete x[l]; s(f.k, x); }} /></label>)}</fieldset>;
      return <label key={f.k} htmlFor={id}><span>{f.label}{!f.required && f.type !== 'file' ? <i> · optional</i> : ''}</span>
        {f.type === 'area' ? <textarea rows={4} {...c} minLength={f.min} maxLength={f.max} /> : f.type === 'select' ? <select {...c}><option value="" disabled>Choose…</option>{f.options!.map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select>
          : f.type === 'lines' ? <textarea rows={3} id={id} value={(v[f.k] ?? []).join('\n')} onChange={e => s(f.k, e.target.value.split('\n'))} /> : f.type === 'json' ? <Json id={id} value={v[f.k]} onChange={x => s(f.k, x)} />
          : f.type === 'file' ? <input id={id} type="file" accept={f.accept} required={f.required} onChange={e => s(f.k, e.target.files?.[0])} /> : <input type={f.type ?? 'text'} {...c} minLength={f.type === 'number' ? undefined : f.min} maxLength={f.type === 'number' ? undefined : f.max} step={f.type === 'number' ? 'any' : undefined} autoComplete={f.auto} />}
        {f.hint && <small>{f.hint}</small>}</label>; })}
    {err && <p className="err" role="alert"><CircleAlert size={18} />{err}</p>}{note && <p className="note">{note}</p>}<button className="btn main" disabled={busy}>{busy ? '…' : submit}</button></form>;
}
function Json({ id, value, onChange }: { id: string; value: any; onChange: (v: any) => void }) { const [s, set] = useState(JSON.stringify(value ?? {}, null, 1)), [bad, setBad] = useState(false); return <textarea id={id} rows={4} className={bad ? 'bad' : ''} spellCheck={false} value={s} onChange={e => { set(e.target.value); try { onChange(JSON.parse(e.target.value)); setBad(false); } catch { setBad(true); } }} />; }
export const explain = (e: any) => ({ no_youtube_links: 'No YouTube links were found in that text.', youtube_unavailable: 'YouTube did not answer. Try again in a few minutes.', youtube_limit: 'Google refused the search. Today’s free searches may be used up, or the key may need checking.', youtube_not_configured: 'Search needs a YouTube key on the server. Pasting links works without one.', wrong_email_or_password: 'That email and password do not match.', email_in_use: 'There is already an account with this email. Sign in instead.', check_fields: 'Some details are missing or not in the right form' + (e.fields?.length ? ': ' + e.fields.join(', ') : '') + '.', verified_business_required: 'You need a verified business in this city first.', already_claimed: 'This business is already claimed, or your claim is in review.', own_business: 'You cannot review your own business.', summary_required: 'Write a summary of at least 20 characters in your own words before approving.', summary_copies_source: 'The summary is too close to the publisher’s text. Rewrite it in your own words.', permission_required: 'Record the publisher’s permission before switching this feed on.', not_allowed_for_role: 'Your role cannot do this.', super_admin_only: 'Only a Super Admin can change this.', already_exists: 'This is already in the system.', too_many_requests: 'Too many tries. Wait a few minutes.', bad_link: 'Links must start with https://', upload_failed: 'The file did not upload. Try again.', sign_in_required: 'Sign in to continue.' } as Record<string, string>)[e.message] ?? 'That did not work. Check your connection and try again.';
