import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Bookmark, Briefcase, CalendarDays, Camera, Check, Clapperboard, Compass, House, LayoutDashboard, LifeBuoy, LocateFixed, LogIn, LogOut, Menu, Newspaper, Rss, Search, Settings, ShieldCheck, Store, UserRound } from 'lucide-react';
import { DEMO, logout, req, track } from './api'; import { pickText, tr, type Lang } from './i18n';
import { App, Art, Avatar, Logo, Mark, Sheet, useApp, type Ctx } from './ui'; import * as S from './screens'; import * as A from './account'; import Shorts from './shorts';
const Admin = lazy(() => import('./admin'));
const read = (k: string, d: any) => { try { return JSON.parse(localStorage.getItem('kmc-' + k) ?? 'null') ?? d; } catch { return d; } }, write = (k: string, v: any) => { try { localStorage.setItem('kmc-' + k, JSON.stringify(v)); } catch { /* */ } };
const LANGS: [Lang, string, string][] = [['kn','ಕನ್ನಡ','Kannada'],['en','English','English'],['te','తెలుగు','Telugu'],['hi','हिन्दी','Hindi']];

export default function Root() {
  const [boot, setBoot] = useState<{ cities: any[]; cats: any[] } | null>(null), [fail, setFail] = useState(false);
  const [prefs, setPrefs] = useState<{ city: string; lang: Lang; done: boolean }>(() => read('prefs', { city: 'ballari', lang: 'en', done: false }));
  const [user, setUser] = useState<any>(null), [marks, setMarks] = useState<any[]>([]), [pos, setPos] = useState<Ctx['pos']>(null);
  const [hash, setHash] = useState(() => location.hash.slice(1)), depth = useRef(0), [msg, setMsg] = useState(''), [drawer, setDrawer] = useState(false), [cityPick, setCityPick] = useState(false), [shareX, setShare] = useState<any>(null), [rep, setRep] = useState<any>(null), timer = useRef<any>(0);
  const start = useCallback(() => { setFail(false); Promise.all([req('GET', '/cities'), req('GET', '/categories')]).then(([cities, cats]) => setBoot({ cities, cats }), () => setFail(true)); }, []);
  useEffect(start, [start]);
  useEffect(() => { req('GET', '/me').then(u => { setUser(u); return req('GET', '/me/marks').then(setMarks); }).catch(() => {}); }, []);
  useEffect(() => { const f = () => { setHash(location.hash.slice(1)); setDrawer(false); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => write('prefs', prefs), [prefs]); useEffect(() => { document.documentElement.lang = prefs.lang; }, [prefs.lang]);
  const page = hash.startsWith('shorts') ? 'shorts' : hash; useEffect(() => { scrollTo(0, 0); }, [page]);
  useEffect(() => { if (boot && prefs.done) track(prefs.city, 'open'); }, [!!boot, prefs.done, prefs.city]);
  const toast = useCallback((m: string) => { setMsg(m); clearTimeout(timer.current); timer.current = setTimeout(() => setMsg(''), 3200); }, []);
  const ctx = useMemo<Ctx | null>(() => { if (!boot) return null;
    const city = boot.cities.find(c => c.id === prefs.city) ?? boot.cities[0], lang = prefs.lang, t = tr(lang), go = (h: string) => { depth.current++; location.hash = h || 'home'; };
    const has = (a: string, ty: string, id: number) => marks.some(m => m.action === a && m.target_type === ty && m.target_id === id), need = () => { if (user) return true; go('signin'); return false; };
    return { ...boot, city, lang, user, marks, pos, t, tx: x => pickText(x, lang), go, need, has, toast, back: () => { if (depth.current > 0) { depth.current--; history.back(); } else go('home'); },
      set: p => { if (p.city || p.lang) { setPrefs(o => ({ ...o, ...(p.city && { city: p.city }), ...(p.lang && { lang: p.lang }) })); if (user) req('PATCH', '/me', { ...(p.city && { city_id: p.city }), ...(p.lang && { lang: p.lang }) }).catch(() => {}); } if (p.city) setPos(null); if ('user' in p) { setUser(p.user); p.user ? req('GET', '/me/marks').then(setMarks).catch(() => {}) : setMarks([]); } if ('pos' in p) setPos(p.pos); },
      mark: async (action, target_type, target_id) => { if (!need()) return false; const on = !has(action, target_type, target_id), m = { action, target_type, target_id }, f = (l: any[]) => l.filter(x => !(x.action === action && x.target_type === target_type && x.target_id === target_id));
        setMarks(l => on ? [m, ...f(l)] : f(l)); try { await req('PUT', '/me/marks', { ...m, on }); return true; } catch { setMarks(l => on ? f(l) : [m, ...f(l)]); toast(t('error')); return false; } },
      share: (h, title) => { track(city.id, 'share'); const url = location.href.split('#')[0] + '#' + h; if (!DEMO && navigator.share) navigator.share({ title, url }).catch(() => {}); else setShare({ url, title }); },
      report: (type, id) => { if (need()) setRep({ type, id }); }, cat: (kind, id) => pickText(boot.cats.find(c => c.kind === kind && c.id === id)?.name ?? id, lang), pickCity: () => setCityPick(true),
      locate: () => new Promise(res => { const no = () => { setPos({ lat: city.lat, lng: city.lng, real: false }); res(false); }; if (!navigator.geolocation) return no(); navigator.geolocation.getCurrentPosition(p => { setPos({ lat: p.coords.latitude, lng: p.coords.longitude, real: true }); res(true); }, no, { timeout: 8000, maximumAge: 300000 }); }) };
  }, [boot, prefs, user, marks, pos, toast]);
  if (fail) return <div className="boot"><Mark size={48} /><h1>We could not connect</h1><p>Check your internet connection and try again.</p><button className="btn main" onClick={start}>Try again</button></div>;
  if (!ctx) return <div className="boot"><Mark size={64} /></div>;
  const [, name = 'home', arg] = /^([a-z]+(?:-[a-z]+)*?)(?:-(\d+))?$/.exec(hash || 'home') ?? [];
  if (name === 'admin') return <Suspense fallback={<div className="boot"><Mark size={64} /></div>}><Admin exit={() => { location.hash = 'home'; }} /></Suspense>;
  if (!prefs.done) return <App.Provider value={ctx}><Onboarding done={() => setPrefs(o => ({ ...o, done: true }))} />{msg && <div className="toast" role="status">{msg}</div>}</App.Provider>;
  const { t, go } = ctx, id = Number(arg), explore = /^explore(?:-([a-z]+))?$/.exec(name);
  const screens: Record<string, () => JSX.Element> = { home: () => <S.Home />, news: () => id ? <S.Story id={id} key={id} /> : <S.News />, businesses: () => <S.Business id={id} key={id} />, events: () => id ? <S.Event id={id} key={id} /> : <S.Events />, jobs: () => id ? <S.Job id={id} key={id} /> : <S.Jobs />, search: () => <S.SearchPage />,
    creator: () => <A.Creator id={id} key={id} />, signin: () => <A.SignIn />, profile: () => <A.Profile />, 'my-shorts': () => <A.MyShorts />, saved: () => <A.Saved />, feed: () => <A.Feed />, 'my-businesses': () => <A.MyBusinesses />, notifications: () => <A.Notifications />, preferences: () => <A.Preferences />, help: () => <A.Help />, privacy: () => <A.Privacy />, credits: () => <A.Credits />, upload: () => <A.Upload />,
    'add-business': () => <A.AddBusiness />, 'add-news': () => <A.AddNews />, 'add-job': () => <A.AddPost kind="jobs" />, 'add-event': () => <A.AddPost kind="events" /> };
  const root = ['home','news','shorts','events','jobs'].includes(name) && !id || !!explore, tab = explore || name === 'businesses' ? 'explore' : name;
  const nav: [string, any][] = [['home', House], ['news', Newspaper], ['shorts', Clapperboard], ['explore', Compass], ['events', CalendarDays]];
  return <App.Provider value={ctx}>
    {name === 'shorts' ? <Shorts first={id || undefined} key={ctx.city.id} /> : <>
      {root && <header className="top"><div className="bar"><button className="ic" onClick={() => setDrawer(true)} aria-label="Menu"><Menu /></button><button className="plain" onClick={() => go('home')} aria-label="Known My City"><Logo size={27} /></button><span className="sp" />
        <button className="ic" onClick={() => go('search')} aria-label={t('search', { city: ctx.tx(ctx.city.name) })}><Search /></button><button className="ic" onClick={() => go('notifications')} aria-label={t('notifications')}><Bell /></button><button className="plain" onClick={() => go(ctx.user ? 'profile' : 'signin')} aria-label={t('myProfile')}>{ctx.user ? <Avatar name={ctx.user.name} size={36} /> : <span className="avatar off"><UserRound size={19} /></span>}</button></div></header>}
      <main className={root ? '' : 'inner'}>{explore ? <S.Explore category={explore[1]} key={explore[1]} /> : (screens[name] ?? screens.home)()}</main></>}
    {(root || name === 'shorts') && <nav className="tabs">{nav.map(([k, I]) => <button key={k} aria-current={tab === k ? 'page' : undefined} onClick={() => tab !== k || !root ? go(k) : scrollTo({ top: 0, behavior: 'smooth' })}><I size={22} /><span>{t(k)}</span></button>)}</nav>}
    {drawer && <Drawer close={() => setDrawer(false)} />}{cityPick && <Sheet title={t('pickCity')} onClose={() => setCityPick(false)}><Cities pick={c => { ctx.set({ city: c }); setCityPick(false); }} /></Sheet>}
    {shareX && <Sheet title={t('share')} onClose={() => setShare(null)}><div className="share"><p>{shareX.title}</p><input readOnly value={shareX.url} onFocus={e => e.target.select()} aria-label="Link" /><button className="btn main" onClick={() => navigator.clipboard.writeText(shareX.url).then(() => { toast(t('copied')); setShare(null); }, () => toast('Select the link and copy it'))}>{t('copy')}</button><a className="btn" href={'https://wa.me/?text=' + encodeURIComponent(shareX.title + ' ' + shareX.url)} target="_blank" rel="noopener">WhatsApp</a></div></Sheet>}
    {rep && <Sheet title={t('report')} onClose={() => setRep(null)}><div className="pick">{['False or misleading','Harmful or violent','Harassment or hate','Private information','Spam or scam','Copied without permission'].map(r => <button key={r} onClick={async () => { try { await req('POST', '/reports', { target_type: rep.type, target_id: rep.id, reason: r }); toast(t('reported')); } catch { toast(t('error')); } setRep(null); }}>{r}</button>)}</div></Sheet>}
    {msg && <div className="toast" role="status">{msg}</div>}
  </App.Provider>;

  function Drawer({ close }: { close: () => void }) {
    const { user, city } = ctx!, items: [string, string, any][][] = [[['profile','myProfile',UserRound],['my-shorts','myShorts',Clapperboard],['saved','savedNews',Bookmark],['feed','myFeed',Rss],['my-businesses','myBusinesses',Store]], [['jobs','jobs',Briefcase],['notifications','notifications',Bell],['preferences','settings',Settings]], [['help','help',LifeBuoy],['privacy','privacy',ShieldCheck],['credits','credits',Camera]]];
    return <Sheet side onClose={close}><div className="drawer"><Art kind="fort" className="dh"><button className="who" onClick={() => go(user ? 'profile' : 'signin')}>{user ? <Avatar name={user.name} size={52} /> : <Mark size={40} />}<span><b>{user ? user.name : 'Known My City'}</b><small>{user ? ctx!.tx(city.name) : t('signinWhy')}</small></span></button></Art>
      {items.map((g, i) => <div className="group" key={i}>{g.map(([h, k, I]) => <button key={h} onClick={() => go(h)}><I size={21} />{t(k)}</button>)}</div>)}
      <div className="group">{user ? <button onClick={async () => { await logout(); ctx!.set({ user: null }); close(); }}><LogOut size={21} />{t('logout')}</button> : <button onClick={() => go('signin')}><LogIn size={21} />{t('signin')}</button>}{DEMO && <button className="adm" onClick={() => go('admin')}><LayoutDashboard size={21} />Admin dashboard</button>}</div>
      <div className="social">{A.SOCIAL.map(([n, d, url]) => url ? <a key={n} href={url} target="_blank" rel="noopener" aria-label={n}><svg viewBox="0 0 24 24" width="22"><path d={d} /></svg></a> : <button key={n} aria-label={n} onClick={() => { close(); toast(n + ' page is not set up yet'); }}><svg viewBox="0 0 24 24" width="22"><path d={d} /></svg></button>)}</div></div></Sheet>;
  }
  function Cities({ pick }: { pick: (id: string) => void }) { return <Picker value={ctx!.city.id} onPick={pick} options={ctx!.cities.map(c => [c.id, pickText(c.name, prefs.lang), t(c.live ? 'live' : 'soon')])} />; }
}
function Picker({ value, options, onPick }: { value: string; options: [string, string, string][]; onPick: (v: any) => void }) { return <div className="pick" role="radiogroup">{options.map(([k, a, b]) => <button key={k} role="radio" aria-checked={value === k} onClick={() => onPick(k)}><span><b>{a}</b><small>{b}</small></span>{value === k && <Check />}</button>)}</div>; }

function Onboarding({ done }: { done: () => void }) {
  const c = useApp(), [n, setN] = useState(0), { t, city, lang } = c;
  const next = <button className="btn main" onClick={() => setN(n + 1)}>{t('next')}</button>;
  return <div className={'onb s' + n}>{n > 0 && <div className="steps" aria-label={`Step ${n} of 3`}>{[1, 2, 3].map(i => <i key={i} className={i <= n ? 'on' : ''} />)}</div>}
    {n === 0 && <><Art kind="city" className="hero" /><div className="intro"><Mark size={58} /><h1>Known<br />My City</h1><p>{t('tagline')}</p><button className="btn main" onClick={() => setN(1)}>{t('start')}</button><div className="mini">{LANGS.map(([k, a]) => <button key={k} aria-pressed={lang === k} onClick={() => c.set({ lang: k })}>{a}</button>)}</div></div></>}
    {n === 1 && <section><h1>{t('pickCity')}</h1><p>{t('pickCityBody')}</p><Picker value={city.id} onPick={v => c.set({ city: v })} options={c.cities.map(x => [x.id, c.tx(x.name), t(x.live ? 'live' : 'soon')])} />{next}</section>}
    {n === 2 && <section><h1>{t('pickLang')}</h1><Picker value={lang} onPick={v => c.set({ lang: v })} options={LANGS} />{next}</section>}
    {n === 3 && <section className="loc"><span className="pulse"><LocateFixed size={44} /></span><h1>{t('locTitle')}</h1><p>{t('locBody')}</p><button className="btn main" onClick={async () => { if (!await c.locate()) c.toast(t('locFail')); done(); }}>{t('locOn')}</button><button className="btn" onClick={done}>{t('locOff')}</button></section>}</div>;
}
