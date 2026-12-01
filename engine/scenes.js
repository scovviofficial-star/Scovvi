// Storytelling scene library. Each scene: SCENES.name(g, b) builds SVG into group g
// (1080x1920 canvas) and returns update(lt) where lt = seconds since the beat started.
// b = the beat's params from episode.json + {color, dur}.
/* global P */
const NS = 'http://www.w3.org/2000/svg';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
const eOut = t => 1 - Math.pow(1 - clamp(t), 3), eIO = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const eBack = t => { t = clamp(t); const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let UID = 0; const uid = p => p + (++UID);
let DEFS;
function el(tag, a, p) { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
function grad(stops, o = {}) { const id = uid('g'); const type = o.radial ? 'radialGradient' : 'linearGradient';
  const g = el(type, Object.assign(o.radial ? {id} : (o.h ? {id, x1: 0, y1: 0, x2: 1, y2: 0} : {id, x1: 0, y1: 0, x2: 0, y2: 1})), DEFS);
  stops.forEach(([of, c, op]) => el('stop', {offset: of, 'stop-color': c, 'stop-opacity': op ?? 1}, g)); return `url(#${id})`; }
function txt(p, x, y, s, a = {}) { const e = el('text', Object.assign({x, y, 'text-anchor': 'middle', fill: '#fff', 'font-family': 'Inter, NotoTe, sans-serif', 'font-weight': 800, 'font-size': 40}, a), p); e.textContent = s; return e; }
function wrap(s, n) { const out = []; let cur = ''; String(s || '').split(/\s+/).forEach(w => { if ((cur + ' ' + w).trim().length > n && cur) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }); if (cur) out.push(cur); return out; }
const fmtIN = n => { const neg = n < 0; const s = String(Math.round(Math.abs(n))); const r = s.length <= 3 ? s : s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + s.slice(-3); return (neg ? '-' : '') + r; };
const fmtNum = (v, dec) => dec ? v.toFixed(dec) : fmtIN(v);

// ---------------- shared pieces ----------------
const SKY = {day: ['#4fb8f5', '#c4ecff'], hot: ['#ff9a3c', '#ffe0a3'], dusk: ['#3b2566', '#ff9a6b'], night: ['#060d26', '#1d2c5e'], storm: ['#3f4d66', '#9fb0c6'], dawn: ['#ff9f80', '#ffe6c0'], studio: ['#16204a', '#070b1c'], gold: ['#2a1a05', '#6b4310']};
const H = {
  sky(g, k = 'day') { const c = SKY[k] || SKY.day; el('rect', {width: 1080, height: 1920, fill: grad([[0, c[0]], [.75, c[1]], [1, c[1]]])}, g); },
  stars(g, n = 60, seed = 5) { const R = rng(seed), s = []; for (let i = 0; i < n; i++) s.push([el('circle', {cx: R() * 1080, cy: R() * 1000, r: 1 + R() * 2.5, fill: '#fff'}, g), R() * 6]); return lt => s.forEach(([c, p]) => c.setAttribute('opacity', .4 + .6 * Math.abs(Math.sin(lt * 1.5 + p)))); },
  sun(g, x, y, r = 120, col = '#fff2b0') { const s = el('g', {transform: `translate(${x} ${y})`}, g); el('circle', {r: r * 2.1, fill: grad([[0, col, .8], [1, col, 0]], {radial: 1})}, s);
    const rays = el('g', {}, s); for (let i = 0; i < 14; i++) el('path', {d: `M-12 ${-r - 18} L0 ${-r - 90} L12 ${-r - 18}Z`, fill: col, opacity: .75, transform: `rotate(${i * 360 / 14})`}, rays);
    el('circle', {r, fill: col}, s); return lt => rays.setAttribute('transform', `rotate(${lt * 10})`); },
  clouds(g, n = 4, seed = 1, col = '#fff', y0 = 300, y1 = 700, sp = 14) { const R = rng(seed), cs = [];
    for (let i = 0; i < n; i++) { const c = el('g', {}, g), s = .7 + R() * .6; [[0, 0, 70], [65, -25, 85], [135, 0, 68], [65, 22, 72]].forEach(([x, y, r]) => el('circle', {cx: x * s, cy: y * s, r: r * s, fill: col}, c)); cs.push([c, R() * 1080 - 100, y0 + R() * (y1 - y0), sp * (.6 + R() * .8)]); }
    return lt => cs.forEach(([c, x, y, v]) => c.setAttribute('transform', `translate(${((x + lt * v + 300) % 1500) - 300} ${y})`)); },
  hills(g, y, c1, c2) { el('path', {d: `M0 ${y} Q 200 ${y - 140} 420 ${y - 40} T 820 ${y - 70} T 1080 ${y - 30} L1080 1920 L0 1920Z`, fill: c1}, g); el('path', {d: `M0 ${y + 60} Q 260 ${y - 30} 560 ${y + 40} T 1080 ${y + 20} L1080 1920 L0 1920Z`, fill: c2}, g); },
  ground(g, y, c1, c2) { el('rect', {y, width: 1080, height: 1920 - y, fill: grad([[0, c1], [1, c2]])}, g); },
  skyline(g, base, col, seed = 2, win = '#ffe27a', h = 1) { const R = rng(seed); let x = -20; const wins = [];
    while (x < 1100) { const w = 70 + R() * 110, bh = (160 + R() * 380) * h; el('rect', {x, y: base - bh, width: w, height: bh, fill: col}, g);
      if (R() < .25) el('path', {d: `M${x + w / 2 - 30} ${base - bh} A30 30 0 0 1 ${x + w / 2 + 30} ${base - bh}Z`, fill: col}, g);
      if (R() < .2) el('rect', {x: x + w / 2 - 3, y: base - bh - 60, width: 6, height: 60, fill: col}, g);
      for (let yy = base - bh + 24; yy < base - 20; yy += 40) for (let xx = x + 14; xx < x + w - 20; xx += 30) if (R() < .45) wins.push([el('rect', {x: xx, y: yy, width: 14, height: 18, fill: win, opacity: .8}, g), R() * 9]);
      x += w + 4 + R() * 10; }
    return lt => wins.forEach(([w, p]) => w.setAttribute('opacity', .35 + .5 * (Math.sin(lt * .8 + p) > -.6))); },
  person(g, x, y, s = 1, shirt = '#2c6bed', o = {}) { const p = el('g', {transform: `translate(${x} ${y}) scale(${s})`}, g);
    el('path', {d: 'M-18 -52 L-24 0 M18 -52 L24 0', stroke: o.pants || '#2a2a3a', 'stroke-width': 16, 'stroke-linecap': 'round'}, p);
    el('rect', {x: -30, y: -138, width: 60, height: 92, rx: 22, fill: shirt}, p);
    if (o.shawl) el('path', {d: 'M-30 -130 L0 -60 L30 -130', stroke: o.shawl, 'stroke-width': 12, fill: 'none'}, p);
    el('circle', {cx: 0, cy: -168, r: 28, fill: o.skin || '#7a5236'}, p); el('path', {d: 'M-28 -172 Q0 -214 28 -172 Q14 -186 0 -186 Q-14 -186 -28 -172Z', fill: o.hair || '#1d1612'}, p);
    const armR = el('g', {transform: 'translate(24 -126)'}, p); el('path', {d: 'M0 0 L18 62', stroke: shirt, 'stroke-width': 15, 'stroke-linecap': 'round'}, armR); el('circle', {cx: 19, cy: 66, r: 9, fill: o.skin || '#7a5236'}, armR);
    const armL = el('g', {transform: 'translate(-24 -126)'}, p); el('path', {d: 'M0 0 L-18 62', stroke: shirt, 'stroke-width': 15, 'stroke-linecap': 'round'}, armL); el('circle', {cx: -19, cy: 66, r: 9, fill: o.skin || '#7a5236'}, armL);
    return {p, armR, armL}; },
  crowd(g, n, x0, x1, y, seed = 4, sc = 1, cols) { const R = rng(seed), hs = []; cols = cols || ['#24304f', '#2e3b60', '#1c2642', '#34436b'];
    for (let i = 0; i < n; i++) { const x = x0 + R() * (x1 - x0), yy = y + R() * 60, c = el('g', {}, g); el('ellipse', {cx: 0, cy: 40 * sc, rx: 46 * sc, ry: 44 * sc, fill: cols[i % cols.length]}, c); el('circle', {cx: 0, cy: -16 * sc, r: 26 * sc, fill: cols[(i + 1) % cols.length]}, c); hs.push([c, x, yy, R() * 6]); }
    hs.sort((a, b) => a[2] - b[2]).forEach(h => g.appendChild(h[0]));
    return (lt, jump = 0) => hs.forEach(([c, x, yy, p]) => c.setAttribute('transform', `translate(${x} ${yy - Math.max(0, Math.sin(lt * (3 + jump * 4) + p)) * (4 + jump * 26)})`)); },
  confetti(g, n = 50, seed = 11, t0 = 0) { const R = rng(seed), cols = ['#FFD45C', '#35D07F', '#ffffff', '#FF6A6A', '#5BC8FF', '#FF8A1F'], cs = [];
    for (let i = 0; i < n; i++) cs.push({x: R() * 1080, d: R() * 1.4, sp: 160 + R() * 220, rot: R() * 360, vr: (R() - .5) * 500, sw: R() * 6, e: el('rect', {width: 14, height: 24, rx: 3, fill: cols[i % cols.length]}, g)});
    return lt => cs.forEach(c => { const tt = lt - t0 - c.d; c.e.setAttribute('transform', `translate(${c.x + Math.sin(tt * 3 + c.sw) * 24} ${(tt * c.sp) % 1700 - 60}) rotate(${c.rot + tt * c.vr})`); c.e.setAttribute('opacity', tt > 0 ? .95 : 0); }); },
  coins(g, n, seed, x0, x1, rest, t0 = .6) { const R = rng(seed), cs = [];
    for (let i = 0; i < n; i++) { const c = el('g', {}, g); el('circle', {r: 34, fill: grad([[0, '#ffe58a'], [1, '#d99a12']]), stroke: '#a86d06', 'stroke-width': 4}, c); txt(c, 0, 13, '₹', {'font-size': 38, 'font-weight': 900, fill: '#8a5600'});
      cs.push({c, x: x0 + R() * (x1 - x0), t: t0 + R() * 1.8, rest: rest - Math.abs(R() - .5) * 110 - (i / n) * 80, rot: (R() - .5) * 70}); }
    return lt => cs.forEach(o => { const tt = lt - o.t; if (tt < 0) { o.c.style.opacity = 0; return; } o.c.style.opacity = 1; let y = -80 + 1300 * tt * tt; const land = Math.sqrt((o.rest + 80) / 1300);
      if (tt > land) { const tb = tt - land; y = o.rest - Math.abs(Math.sin(tb * 9)) * 50 * Math.exp(-tb * 6); } o.c.setAttribute('transform', `translate(${o.x} ${y}) rotate(${o.rot + Math.min(tt, land) * 60})`); }); },
  // big number panel; v: {value|to, from, prefix, suffix, label, decimals}
  counter(g, y, v, col = '#FFD23F', t0 = .5, d = 1.8, size = 120) { const bd = window.__BEAT_DUR__ || 99; t0 = Math.min(t0, Math.max(.2, bd * .15)); d = Math.max(.5, Math.min(d, bd - t0 - 1.0)); const p = el('g', {}, g); el('rect', {x: 120, y, width: 840, height: size + 110, rx: 34, fill: 'rgba(8,12,30,.62)'}, p);
    const num = txt(p, 540, y + size + 10, '', {'font-family': 'InterTight', 'font-weight': 900, 'font-size': size, fill: col}); const lab = txt(p, 540, y + size + 70, (v.label || '').toUpperCase(), {'font-size': 34, 'letter-spacing': 5});
    const to = Number(v.to ?? v.value ?? 0), from = Number(v.from ?? 0), dec = v.decimals || (String(v.to ?? v.value ?? '').includes('.') ? String(v.to ?? v.value).split('.')[1].length : 0);
    return lt => { p.style.opacity = clamp((lt - t0 + .2) / .3); p.setAttribute('transform', `translate(0 ${(1 - eOut((lt - t0 + .2) / .5)) * 30})`);
      num.textContent = v.text ? v.text : (v.prefix || '') + fmtNum(lerp(from, to, eIO((lt - t0) / d)), dec) + (v.suffix || ''); }; },
  flag(g, x, y, h = 120) { const f = el('g', {transform: `translate(${x} ${y})`}, g); el('rect', {x: -4, y: 0, width: 8, height: h * 2.6, fill: '#ccc'}, f);
    const cl = ['#FF9933', '#ffffff', '#138808'].map((c, i) => el('path', {fill: c}, f)); const chakra = el('circle', {r: h * .11, fill: 'none', stroke: '#000080', 'stroke-width': 3}, f);
    return lt => { const W = h * 1.5, sh = h / 3; cl.forEach((pth, i) => { let d = ''; for (let k = 0; k <= 10; k++) { const xx = 4 + W * k / 10, dy = Math.sin(lt * 4 - k * .6) * 6 * k / 10; d += (k ? ' L' : 'M') + `${xx} ${i * sh + dy}`; } for (let k = 10; k >= 0; k--) { const xx = 4 + W * k / 10, dy = Math.sin(lt * 4 - k * .6) * 6 * k / 10; d += ` L${xx} ${(i + 1) * sh + dy}`; } pth.setAttribute('d', d + 'Z'); });
      chakra.setAttribute('cx', 4 + W / 2); chakra.setAttribute('cy', 1.5 * sh + Math.sin(lt * 4 - 3) * 3); }; },
  bubble(g, x, y, w, text, o = {}) { const lines = wrap(text, o.chars || 20), lh = o.size ? o.size * 1.2 : 62, hgt = lines.length * lh + 60; const b = el('g', {}, g);
    el('rect', {x: x - w / 2, y, width: w, height: hgt, rx: 34, fill: o.fill || '#fff'}, b); el('path', {d: o.tailLeft ? `M${x - w / 4} ${y + hgt - 2} L${x - w / 4 - 40} ${y + hgt + 60} L${x - w / 4 + 40} ${y + hgt - 2}Z` : `M${x + w / 6} ${y + hgt - 2} L${x + w / 6 + 30} ${y + hgt + 60} L${x + w / 6 + 70} ${y + hgt - 2}Z`, fill: o.fill || '#fff'}, b);
    const ts = lines.map((l, i) => txt(b, x, y + 30 + lh * (i + .8), l, {'font-family': 'InterTight', 'font-weight': 900, 'font-size': o.size || 52, fill: o.ink || '#141824'}));
    return lt => { const p = eBack((lt - (o.t0 || .4)) / .45); b.style.opacity = clamp((lt - (o.t0 || .4)) / .15); b.setAttribute('transform', `translate(${x} ${y + hgt}) scale(${Math.max(.01, p)}) translate(${-x} ${-y - hgt})`); }; },
  label(g, y, s, col = '#fff', size = 44) { return txt(g, 540, y, String(s || '').toUpperCase(), {'font-size': size, 'font-weight': 900, 'letter-spacing': 4, fill: col}); },
  icon(g, name, x, y, sc = 1, col = '#fff') { const I = {rupee: 'M-40 -60 H40 M-40 -30 H40 M-20 -60 C 30 -60 30 0 -20 0 H-40 L 30 60', up: 'M-60 40 L-20 0 L10 20 L60 -40 M30 -40 H60 V-10', down: 'M-60 -40 L-20 0 L10 -20 L60 40 M30 40 H60 V10', chip: 'M-40 -40 H40 V40 H-40 Z M-20 -20 H20 V20 H-20 Z M-25 -40 V-60 M0 -40 V-60 M25 -40 V-60 M-25 40 V60 M0 40 V60 M25 40 V60 M-40 -25 H-60 M-40 0 H-60 M-40 25 H-60 M40 -25 H60 M40 0 H60 M40 25 H60', globe: 'M0 -60 A60 60 0 1 0 0.1 -60 Z M-60 0 H60 M0 -60 C -30 -30 -30 30 0 60 M0 -60 C 30 -30 30 30 0 60', people: 'M-30 -20 A18 18 0 1 0 -29.9 -20 M30 -20 A18 18 0 1 0 30.1 -20 M-60 50 C -60 10 0 10 0 50 M0 50 C 0 10 60 10 60 50', bolt: 'M10 -70 L-30 10 H0 L-10 70 L30 -10 H0 Z', health: 'M-20 -60 H20 V-20 H60 V20 H20 V60 H-20 V20 H-60 V-20 H-20 Z', plane: 'M-60 10 L60 -10 M10 -2 L-20 -50 M10 -2 L-10 50', home: 'M-60 0 L0 -55 L60 0 M-45 -10 V55 H45 V-10', water: 'M0 -60 C 30 -20 45 5 45 25 A45 45 0 0 1 -45 25 C -45 5 -30 -20 0 -60Z', car: 'M-60 20 V-5 L-40 -35 H40 L60 -5 V20 Z M-35 20 A12 12 0 1 0 -34.9 20 M35 20 A12 12 0 1 0 35.1 20'};
    return el('path', {d: I[name] || I.globe, fill: 'none', stroke: col, 'stroke-width': 10 / sc, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', transform: `translate(${x} ${y}) scale(${sc})`}, g); },
};

// ---------------- scenes ----------------
const SCENES = {
  title_intro(g, b) {
    H.sky(g, 'studio'); const rays = el('g', {transform: 'translate(540 760)', opacity: .18}, g);
    for (let i = 0; i < 18; i++) el('path', {d: 'M-30 0 L30 0 L0 -1200Z', fill: i % 2 ? '#fff' : (b.color || '#E8202A'), transform: `rotate(${i * 20})`}, rays);
    const logo = el('g', {}, g); el('rect', {x: -150, y: -150, width: 300, height: 300, rx: 70, fill: grad([[0, '#ff3b3b'], [1, '#b30f1a']])}, logo); txt(logo, 0, 50, b.logo || 'T5', {'font-family': 'InterTight', 'font-weight': 900, 'font-size': 150});
    const t1 = txt(g, 540, 1080, (b.title || "TODAY'S TOP 5").toUpperCase(), {'font-family': 'InterTight', 'font-weight': 900, 'font-size': 120});
    const t2 = txt(g, 540, 1170, (b.date || '').toUpperCase(), {'font-size': 44, 'letter-spacing': 6, opacity: .85});
    const dots = (b.colors || []).map((c, i, a) => { const d = el('g', {transform: `translate(${540 + (i - (a.length - 1) / 2) * 150} 1320)`}, g); el('circle', {r: 52, fill: c}, d); txt(d, 0, 18, String(i + 1), {'font-family': 'Inter', 'font-weight': 900, 'font-size': 50, fill: '#0b0f1c'}); return d; });
    return lt => { rays.setAttribute('transform', `translate(540 760) rotate(${lt * 8})`); const lp = eBack(lt / .6); logo.setAttribute('transform', `translate(540 ${700}) scale(${Math.max(.01, lp)}) rotate(${(1 - clamp(lt / .6)) * -20})`);
      [t1, t2].forEach((t, i) => { const p = eOut((lt - .4 - i * .2) / .5); t.style.opacity = p; t.setAttribute('transform', `translate(0 ${(1 - p) * 40})`); });
      dots.forEach((d, i) => { const p = eBack((lt - 1 - i * .15) / .4); d.style.opacity = clamp((lt - 1 - i * .15) / .1); d.setAttribute('transform', `translate(${540 + (i - (dots.length - 1) / 2) * 150} 1320) scale(${Math.max(.01, p)})`); }); };
  },
  outro_subscribe(g, b) {
    H.sky(g, 'studio'); const st = H.stars(g, 70, 3);
    const lines = wrap(b.title || 'New stories every day', 14).map((l, i) => txt(g, 540, 560 + i * 130, l.toUpperCase(), {'font-family': 'InterTight', 'font-weight': 900, 'font-size': 118}));
    const btn = el('g', {}, g); const br = el('rect', {x: -330, y: -80, width: 660, height: 160, rx: 80, fill: '#E8202A'}, btn); const bt = txt(btn, 0, 22, 'SUBSCRIBE', {'font-family': 'Inter', 'font-weight': 900, 'font-size': 64, 'letter-spacing': 3});
    const bell = el('g', {}, g); el('path', {d: 'M0 -70c-26 0-46 22-46 50v32l-14 22h120l-14-22v-32c0-28-20-50-46-50z', fill: '#fff'}, bell); el('circle', {cx: 0, cy: 50, r: 14, fill: '#fff'}, bell);
    const cur = el('path', {d: 'M0 0 L0 80 L20 64 L33 92 L46 86 L33 58 L58 57 Z', fill: '#fff', stroke: '#111', 'stroke-width': 5}, g);
    return lt => { st(lt); lines.forEach((t, i) => { const p = eOut((lt - .2 - i * .12) / .5); t.style.opacity = p; t.setAttribute('transform', `translate(0 ${(1 - p) * 40})`); });
      const bp = eBack((lt - .8) / .5); btn.setAttribute('transform', `translate(540 1000) scale(${Math.max(.01, bp)})`); btn.style.opacity = clamp((lt - .8) / .1);
      const done = lt > 2.3; br.setAttribute('fill', done ? '#3a3f4d' : '#E8202A'); bt.textContent = done ? 'SUBSCRIBED' : 'SUBSCRIBE';
      const cp = eIO((lt - 1.3) / .8), press = clamp((lt - 2.2) / .1) * (1 - clamp((lt - 2.4) / .2)); cur.setAttribute('transform', `translate(${lerp(980, 640, cp)} ${lerp(1500, 1010, cp)}) scale(${1 - .15 * press})`); cur.style.opacity = clamp((lt - 1.2) / .2);
      bell.style.opacity = clamp((lt - 1.4) / .3); bell.setAttribute('transform', `translate(540 1230) rotate(${lt > 2.5 ? Math.sin((lt - 2.5) * 22) * 16 * Math.max(0, 1 - (lt - 2.5) / 1.2) : 0})`); };
  },
  // Zoom from neighbouring states into one state and drop a pin. {state, label}
  map_zoom(g, b) {
    el('rect', {width: 1080, height: 1920, fill: grad([[0, '#0b1636'], [1, '#050a1c']])}, g);
    const dots = el('g', {opacity: .22}, g); for (let y = 40; y < 1920; y += 60) for (let x = 30; x < 1080; x += 60) el('circle', {cx: x, cy: y, r: 2.5, fill: '#5b7bd5'}, dots);
    const cam = el('g', {}, g), all = {};
    Object.keys(P.states).forEach(id => { all[id] = el('path', {d: P.states[id], fill: '#1c2a52', stroke: '#4a63a8', 'stroke-width': 2, 'vector-effect': 'non-scaling-stroke', 'stroke-linejoin': 'round'}, cam); });
    const tgt = all[b.state] || all.tg; const bb = tgt.getBBox(); const ex = Math.max(bb.width, bb.height) * .45, border = ['jk', 'la', 'ar', 'sk', 'hp', 'ut'];
    Object.entries(all).forEach(([id, p]) => { if (p === tgt) return; const r = p.getBBox(); const ok = !border.includes(id) && r.x < bb.x + bb.width + ex && r.x + r.width > bb.x - ex && r.y < bb.y + bb.height + ex && r.y + r.height > bb.y - ex; if (!ok) p.remove(); });
    cam.appendChild(tgt); const bbAll = cam.getBBox();
    const fit = (r, w, h, cy) => { const s = Math.min(w / r.width, h / r.height); return [s, 540 - (r.x + r.width / 2) * s, cy - (r.y + r.height / 2) * s]; };
    const A = fit(bbAll, 1180, 1300, 880), B = fit(bb, 760, 760, 860);
    const pin = el('g', {}, g); el('ellipse', {cx: 0, cy: 6, rx: 26, ry: 9, fill: 'rgba(0,0,0,.35)'}, pin);
    el('path', {d: 'M0 0 C -40 -50 -46 -80 -46 -100 A46 46 0 1 1 46 -100 C 46 -80 40 -50 0 0Z', fill: '#E8202A', stroke: '#fff', 'stroke-width': 6}, pin); el('circle', {cx: 0, cy: -100, r: 16, fill: '#fff'}, pin);
    const name = txt(g, 540, 1330, (b.label || '').toUpperCase(), {'font-family': 'InterTight', 'font-weight': 900, 'font-size': (b.label || '').length > 12 ? 84 : 110, 'letter-spacing': 3});
    const sub = txt(g, 540, 1400, (b.sublabel || '').toUpperCase(), {'font-size': 40, 'letter-spacing': 5, opacity: .8});
    const ring = el('circle', {r: 20, fill: 'none', stroke: b.color, 'stroke-width': 6}, g);
    return lt => { const k = eIO((lt - .1) / 1.5), s = lerp(A[0], B[0], k), x = lerp(A[1], B[1], k), y = lerp(A[2], B[2], k);
      cam.setAttribute('transform', `translate(${x} ${y}) scale(${s})`); tgt.setAttribute('fill', k > .35 ? b.color : '#1c2a52'); tgt.setAttribute('fill-opacity', k > .35 ? .25 + .75 * clamp((k - .35) / .4) : 1);
      const cx = (bb.x + bb.width / 2) * B[0] + B[1], cy = (bb.y + bb.height / 2) * B[0] + B[2];
      pin.setAttribute('transform', `translate(${cx} ${cy - (1 - clamp((lt - 1.4) / .45)) * 300}) scale(${Math.max(.01, eBack((lt - 1.4) / .5))})`); pin.style.opacity = clamp((lt - 1.4) / .15);
      const rp = ((lt - 1.8) % 1.2) / 1.2; ring.setAttribute('cx', cx); ring.setAttribute('cy', cy); ring.setAttribute('r', 20 + Math.max(0, rp) * 120); ring.setAttribute('opacity', lt > 1.8 ? 1 - rp : 0);
      [name, sub].forEach((t, i) => { t.style.opacity = clamp((lt - 1.6 - i * .2) / .4); t.setAttribute('transform', `translate(0 ${(1 - eOut((lt - 1.6 - i * .2) / .5)) * 40})`); }); };
  },
  // Parliament building + seat hemicycle growing. {from, to, label}
  parliament(g, b) {
    H.sky(g, 'dusk'); const cl = H.clouds(g, 3, 4, 'rgba(255,220,200,.35)', 280, 520, 10);
    const bld = el('g', {transform: 'translate(540 860)'}, g);
    el('rect', {x: -440, y: -40, width: 880, height: 120, fill: '#e8d9c0'}, bld); el('rect', {x: -470, y: 70, width: 940, height: 40, fill: '#cdb995'}, bld);
    for (let i = 0; i < 17; i++) el('rect', {x: -420 + i * 52, y: -150, width: 22, height: 115, fill: '#f3e8d4'}, bld);
    el('rect', {x: -440, y: -175, width: 880, height: 30, fill: '#e2cfae'}, bld); el('path', {d: 'M-200 -175 A200 120 0 0 1 200 -175Z', fill: '#efe1c6'}, bld); el('rect', {x: -6, y: -330, width: 6, height: 40, fill: '#555'}, bld);
    const fl = H.flag(bld, -3, -470, 36);
    const N = b.to || 0, from = b.from ?? N; const seats = el('g', {}, g); const dots = [];
    if (N) { const cx = 540, cy = 1390, rows = 12, R0 = 120, R1 = 330; const rr = Array.from({length: rows}, (_, i) => R0 + (R1 - R0) * i / (rows - 1)); const tot = rr.reduce((a, r) => a + r, 0);
      const cnt = rr.map(r => Math.round(N * r / tot)); cnt[rows - 1] += N - cnt.reduce((a, c) => a + c, 0); const pts = [];
      rr.forEach((r, i) => { for (let k = 0; k < cnt[i]; k++) { const a = Math.PI - Math.PI * (k + .5) / cnt[i]; pts.push({x: cx + r * Math.cos(a), y: cy - r * Math.sin(a), a}); } }); pts.sort((p, q) => q.a - p.a);
      el('rect', {x: 120, y: 1000, width: 840, height: 430, rx: 34, fill: 'rgba(8,12,30,.62)'}, seats);
      pts.forEach((p, i) => dots.push(el('circle', {cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: N > 600 ? 5.5 : 8, fill: i < from ? 'rgba(255,255,255,.6)' : b.color, opacity: i < from ? 1 : 0}, seats))); }
    const num = txt(seats, 540, 1370, '', {'font-family': 'InterTight', 'font-weight': 900, 'font-size': 96}); const lab = txt(seats, 540, 1420, (b.label || '').toUpperCase(), {'font-size': 28, 'letter-spacing': 4, opacity: .85});
    return lt => { cl(lt); fl(lt); const p = eOut(lt / .8); bld.setAttribute('transform', `translate(540 ${860 + (1 - p) * 60}) scale(${.96 + .04 * p})`);
      seats.style.opacity = N ? clamp((lt - .5) / .3) : 0; const v = Math.round(lerp(from, N, eIO((lt - 1) / 2.2))); num.textContent = N ? fmtIN(v) : '';
      for (let i = from; i < dots.length; i++) dots[i].setAttribute('opacity', i < v ? 1 : 0); };
  },
  // A leader at a podium speaking. {who, quote}
  speaker(g, b) {
    H.sky(g, 'studio'); const spot = el('path', {d: 'M440 0 L640 0 L900 1500 L180 1500Z', fill: grad([[0, '#fff', .22], [1, '#fff', 0]])}, g);
    const f1 = H.flag(g, 150, 640, 70), f2 = H.flag(g, 820, 640, 70);
    const sp = H.person(g, 540, 1190, 2.2, b.shirt || '#f2f2f2', {shawl: b.shawl || '#FF8A1F', pants: '#e9e9e9'});
    const pod = el('g', {transform: 'translate(540 1180)'}, g); el('path', {d: 'M-190 0 L190 0 L160 300 L-160 300Z', fill: '#5b3a24'}, pod); el('rect', {x: -200, y: -20, width: 400, height: 40, rx: 10, fill: '#7a4f31'}, pod);
    el('rect', {x: -150, y: 60, width: 300, height: 76, rx: 12, fill: '#f5e7c8'}, pod); txt(pod, 0, 112, (b.who || '').toUpperCase(), {'font-size': (b.who || '').length > 14 ? 30 : 40, 'font-weight': 900, fill: '#3b2416'});
    [-60, 0, 60].forEach(x => { el('path', {d: `M${x} -20 L${x * 1.3} -120`, stroke: '#222', 'stroke-width': 8}, pod); el('rect', {x: x * 1.3 - 14, y: -150, width: 28, height: 44, rx: 12, fill: '#333'}, pod); });
    const cr = H.crowd(g, 14, 40, 1040, 1520, 7, 1.3);
    const bub = H.bubble(g, 540, 330, 900, `“${b.quote || ''}”`, {t0: .6, chars: 22, size: 54});
    return lt => { f1(lt); f2(lt); cr(lt); bub(lt); sp.armR.setAttribute('transform', `translate(24 -126) rotate(${-40 + Math.sin(lt * 3.5) * 28})`); spot.setAttribute('opacity', .8 + .2 * Math.sin(lt * 2)); };
  },
  // Two sides arguing. {left, left_quote, right, right_quote}
  debate(g, b) {
    H.sky(g, 'studio'); const L = H.person(g, 250, 1230, 1.9, '#2c6bed'), R = H.person(g, 830, 1230, 1.9, '#E8202A');
    [[250, b.left], [830, b.right]].forEach(([x, s]) => { const p = el('g', {transform: `translate(${x} 1210)`}, g); el('path', {d: 'M-150 0 L150 0 L125 260 L-125 260Z', fill: '#2a3352'}, p); el('rect', {x: -160, y: -18, width: 320, height: 36, rx: 10, fill: '#3a4670'}, p); txt(p, 0, 130, (s || '').toUpperCase(), {'font-size': (s || '').length > 12 ? 30 : 38, 'font-weight': 900}); });
    const vs = txt(g, 540, 1080, 'VS', {'font-family': 'InterTight', 'font-weight': 900, 'font-size': 120, fill: '#FFD23F'});
    const b1 = H.bubble(g, 400, 300, 620, b.left_quote, {t0: .5, chars: 16, size: 46, tailLeft: 1}), b2 = H.bubble(g, 680, 640, 620, b.right_quote, {t0: (b.dur || 4) * .45, chars: 16, size: 46, fill: '#FFE9EA'});
    return lt => { b1(lt); b2(lt); L.armR.setAttribute('transform', `translate(24 -126) rotate(${-50 + Math.sin(lt * 4) * 25})`); R.armL.setAttribute('transform', `translate(-24 -126) rotate(${50 + Math.sin(lt * 4 + 2) * 25})`); vs.setAttribute('transform', `translate(540 1080) scale(${1 + .06 * Math.sin(lt * 5)}) translate(-540 -1080)`); };
  },
  // Money pouring in. {amount|value, prefix, suffix, label, backdrop: dry|village|city}
  money(g, b) {
    const bd = b.backdrop || 'city'; let up = () => {};
    if (bd === 'dry') { H.sky(g, 'hot'); up = H.sun(g, 800, 500, 120); H.hills(g, 1050, '#d98b4a', '#c47a3e'); H.ground(g, 1150, '#b0713a', '#6e4220'); }
    else if (bd === 'village') { H.sky(g, 'day'); up = H.clouds(g, 3, 2); H.hills(g, 1050, '#5fae4a', '#4a963c'); H.ground(g, 1150, '#6bbf52', '#2f7a2a'); }
    else { H.sky(g, 'night'); const s = H.stars(g, 40); const k = H.skyline(g, 1250, '#1a2648', 6); H.ground(g, 1250, '#141d38', '#0a0f22'); up = lt => { s(lt); k(lt); }; }
    const co = H.coins(g, 44, 5, 220, 860, 1380, .7); const cn = H.counter(g, 560, {to: b.amount ?? b.value, from: b.from || 0, prefix: b.prefix ?? '₹', suffix: b.suffix || '', label: b.label}, '#FFD23F', .5, 2);
    return lt => { up(lt); co(lt); cn(lt); };
  },
  // Heat, cracked land, withered crops. {label, temp}
  drought(g, b) {
    const R = rng(3); H.sky(g, 'hot'); const su = H.sun(g, 790, 520, 130); H.hills(g, 1010, '#d98b4a', '#c47a3e'); H.ground(g, 1100, '#b0713a', '#6e4220');
    el('ellipse', {cx: 540, cy: 1290, rx: 400, ry: 120, fill: '#c99a62', stroke: '#8a5a2b', 'stroke-width': 6}, g);
    const cr = el('g', {stroke: '#5a3418', 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round'}, g), cps = [];
    for (let i = 0; i < 26; i++) { let x = 160 + R() * 760, y = 1200 + R() * 600, d = `M${x} ${y}`; for (let k = 0; k < 5; k++) { x += (R() - .5) * 120; y += (R() - .3) * 60; d += ` L${x.toFixed(0)} ${y.toFixed(0)}`; } const p = el('path', {d}, cr); const L = p.getTotalLength(); p.style.strokeDasharray = L; cps.push([p, L, R() * .8]); }
    const pl = []; for (let i = 0; i < 7; i++) { const x = 80 + i * 150, y = 1150 + (i % 2) * 50, pg = el('g', {}, g); el('path', {d: 'M0 0 C 4 -60 -6 -110 18 -150 M8 -80 C 40 -80 60 -50 64 -20 M2 -50 C -30 -50 -50 -20 -52 8', stroke: '#7d6a30', 'stroke-width': 8, fill: 'none', 'stroke-linecap': 'round'}, pg); pl.push([pg, x, y]); }
    const th = el('g', {transform: 'translate(200 620)'}, g); el('rect', {x: -26, y: -200, width: 52, height: 240, rx: 26, fill: '#fff'}, th); el('circle', {cy: 60, r: 46, fill: '#fff'}, th); const mer = el('rect', {x: -14, width: 28, rx: 14, fill: '#E8202A'}, th); el('circle', {cy: 60, r: 32, fill: '#E8202A'}, th);
    const tl = txt(g, 200, 760, b.temp || '', {'font-family': 'InterTight', 'font-weight': 900, 'font-size': 64, fill: '#7a1a0a'});
    return lt => { su(lt); cps.forEach(([p, L, d]) => p.style.strokeDashoffset = L * (1 - eOut((lt - d) / 1))); pl.forEach(([pg, x, y], i) => pg.setAttribute('transform', `translate(${x} ${y}) rotate(${12 + Math.sin(lt * 1.5 + i) * 3})`));
      const h = lerp(40, 200, eIO(lt / 2)); mer.setAttribute('y', 40 - h); mer.setAttribute('height', h + 20); tl.style.opacity = clamp((lt - 1) / .4); };
  },
  // Rain, tank filling, groundwater recharge, crops greening. {amount, prefix, suffix, label}
  water_works(g, b) {
    const R = rng(21); el('rect', {width: 1080, height: 1920, fill: grad([[0, '#5a6f8f'], [.5, '#9fb7cf'], [1, '#cfe3ef']])}, g);
    const sunny = el('rect', {width: 1080, height: 900, fill: grad([[0, '#6ec6ff'], [1, '#d8f1ff']]), opacity: 0}, g);
    const clouds = el('g', {}, g); [[180, 330], [520, 290], [860, 340], [360, 430], [720, 430]].forEach(([x, y], i) => { const c = el('g', {transform: `translate(${x} ${y})`}, clouds); [[0, 0, 90], [80, -30, 100], [160, 0, 85], [80, 30, 90]].forEach(([cx, cy, r]) => el('circle', {cx: cx - 80, cy, r, fill: i % 2 ? '#7d8da6' : '#909fb6'}, c)); });
    const rain = []; for (let i = 0; i < 70; i++) rain.push([el('line', {stroke: 'rgba(220,240,255,.8)', 'stroke-width': 4, 'stroke-linecap': 'round'}, g), 60 + R() * 960, R()]);
    el('rect', {y: 900, width: 1080, height: 140, fill: '#7a5230'}, g); el('rect', {y: 1040, width: 1080, height: 230, fill: '#5d3d22'}, g); el('rect', {y: 1270, width: 1080, height: 650, fill: '#3b3a45'}, g);
    const aq = el('rect', {y: 1270, width: 1080, height: 650, fill: grad([[0, '#2f8fe0'], [1, '#1a4f9c']]), opacity: 0}, g); const aql = txt(g, 540, 1700, 'GROUNDWATER', {'font-weight': 900, 'letter-spacing': 5, opacity: 0});
    const basin = 'M180 900 L300 1140 L780 1140 L900 900 Z'; el('path', {d: basin, fill: '#4a2f19'}, g); const cid = uid('bc'); const cp = el('clipPath', {id: cid}, DEFS); el('path', {d: basin}, cp);
    const water = el('path', {fill: grad([[0, '#5cc6ff'], [1, '#1f6fd1']]), 'clip-path': `url(#${cid})`}, g); txt(g, 540, 1100, (b.place || 'VILLAGE TANK').toUpperCase(), {'font-size': 36, 'font-weight': 900, 'letter-spacing': 4});
    const arrows = [380, 540, 700].map(x => [el('path', {d: 'M-18 0 L18 0 L18 50 L36 50 L0 95 L-36 50 L-18 50 Z', fill: '#7fd7ff'}, g), x]);
    const crops = [70, 130, 950, 1010].map(x => { const c = el('g', {}, g); const parts = [el('path', {d: 'M0 0 C 4 -50 -4 -90 6 -130', 'stroke-width': 9, fill: 'none', 'stroke-linecap': 'round'}, c), el('path', {d: 'M4 -70 C 40 -90 60 -70 66 -50 C 40 -44 20 -50 4 -70Z'}, c), el('path', {d: 'M2 -40 C -34 -60 -56 -40 -62 -20 C -36 -14 -16 -20 2 -40Z'}, c)]; return [c, x, parts]; });
    const ws = [[250, 900, 0], [830, 900, 1]].map(([x, y, i]) => { const p = H.person(g, x, y, .9, i ? '#E8202A' : '#2c6bed'); if (i) p.p.setAttribute('transform', `translate(${x} ${y}) scale(-.9 .9)`); el('path', {d: 'M18 62 L90 130 M82 118 L110 152 L92 160 L72 132Z', stroke: '#8a6a3a', 'stroke-width': 7, fill: '#9aa7b8'}, p.armR); return p; });
    const cn = (b.amount ?? b.value) != null ? H.counter(g, 560, {to: b.amount ?? b.value, prefix: b.prefix ?? '₹', suffix: b.suffix || '', label: b.label}, '#FFD23F', .4, 1.6, 110) : () => {};
    return lt => { const clr = clamp((lt - 3) / 1.2); clouds.setAttribute('transform', `translate(${lt * 10} ${-clr * 260})`); clouds.style.opacity = 1 - clr; sunny.setAttribute('opacity', clr);
      rain.forEach(([l, x, ph]) => { const y = ((lt * 1500 + ph * 1000) % 600) + 360; l.setAttribute('x1', x); l.setAttribute('x2', x - 10); l.setAttribute('y1', y); l.setAttribute('y2', y + 40); l.setAttribute('opacity', y < 880 ? 1 - clr : 0); });
      const lvl = lerp(1135, 930, eIO((lt - .4) / 3)); let d = `M150 1200 L150 ${lvl}`; for (let x = 150; x <= 930; x += 20) d += ` L${x} ${(lvl + Math.sin(x / 40 + lt * 3) * 7).toFixed(1)}`; water.setAttribute('d', d + ' L930 1200 Z');
      const rec = clamp((lt - 1.3) / 2.3); aq.setAttribute('opacity', rec * .95); aql.setAttribute('opacity', rec);
      arrows.forEach(([a, x], i) => { const p = (lt * .9 + i * .33) % 1; a.setAttribute('transform', `translate(${x} ${1150 + p * 170})`); a.setAttribute('opacity', lt > 1.2 ? Math.sin(p * Math.PI) : 0); });
      const gr = clamp((lt - 2) / 1.5), col = `rgb(${Math.round(lerp(125, 46, gr))},${Math.round(lerp(106, 170, gr))},${Math.round(lerp(48, 70, gr))})`;
      crops.forEach(([c, x, parts], i) => { parts[0].setAttribute('stroke', col); parts[1].setAttribute('fill', col); parts[2].setAttribute('fill', col); c.setAttribute('transform', `translate(${x} 900) rotate(${lerp(14, 0, gr) + Math.sin(lt * 1.4 + i) * 3}) scale(${lerp(.85, 1.15, gr)})`); });
      ws.forEach((w, i) => w.armR.setAttribute('transform', `translate(24 -126) rotate(${-30 + Math.sin(lt * 5 + i * 1.5) * 22})`)); cn(lt); };
  },
  // Calendar page flip + optional festival decor and month bar. {month, day, event, decor: kites|lamps|none, months, per}
  calendar(g, b) {
    const R = rng(9); const dec = b.decor || 'none'; let up = () => {};
    if (dec === 'lamps') { H.sky(g, 'night'); const s = H.stars(g, 60); const ls = []; for (let i = 0; i < 9; i++) { const x = 80 + i * 115, y = 1340 + (i % 2) * 30, l = el('g', {transform: `translate(${x} ${y})`}, g); el('path', {d: 'M-40 0 Q0 40 40 0Z', fill: '#c4621d'}, l); const fl = el('path', {d: 'M0 -6 C 14 -30 6 -50 0 -64 C -6 -50 -14 -30 0 -6Z', fill: '#ffd23f'}, l); el('circle', {cy: -30, r: 46, fill: grad([[0, '#ffcf5a', .5], [1, '#ffcf5a', 0]], {radial: 1})}, l); ls.push([fl, R() * 6]); } up = lt => { s(lt); ls.forEach(([f, p]) => f.setAttribute('transform', `scale(${1 + .12 * Math.sin(lt * 9 + p)} ${1 + .2 * Math.sin(lt * 7 + p)})`)); }; }
    else { H.sky(g, 'day'); const c = H.clouds(g, 4, 6); let ks = [];
      if (dec === 'kites') { ['#FF3D7F', '#FFD23F', '#35D07F', '#FF8A1F', '#9B6BFF', '#E8202A'].forEach((col, i) => { const s = el('path', {fill: 'none', stroke: 'rgba(40,40,60,.45)', 'stroke-width': 2.5}, g), k = el('g', {}, g);
        el('path', {d: 'M0 -70 L52 0 L0 80 L-52 0Z', fill: col}, k); el('path', {d: 'M0 -70 L0 80 M-52 0 L52 0', stroke: 'rgba(255,255,255,.6)', 'stroke-width': 3}, k); const tail = el('path', {fill: 'none', stroke: col, 'stroke-width': 6}, k);
        ks.push({k, s, tail, x: 120 + i * 170, y: 360 + R() * 560, ph: R() * 6, sc: .7 + R() * .5}); }); }
      el('path', {fill: '#2b3a67', d: 'M0 1420 L0 1300 L120 1300 L120 1250 L200 1250 L200 1320 L330 1320 L330 1230 L360 1200 L390 1230 L390 1300 L520 1300 L520 1260 L640 1260 L640 1310 L760 1310 L760 1240 L860 1240 L860 1290 L960 1290 L960 1250 L1080 1250 L1080 1420 Z'}, g); el('rect', {y: 1418, width: 1080, height: 502, fill: '#22305a'}, g);
      up = lt => { c(lt); ks.forEach(o => { const x = o.x + Math.sin(lt * .9 + o.ph) * 30, y = o.y + Math.cos(lt * 1.1 + o.ph) * 24; o.k.setAttribute('transform', `translate(${x} ${y}) rotate(${Math.sin(lt * 1.6 + o.ph) * 10}) scale(${o.sc})`); let td = 'M0 80'; for (let k = 1; k <= 8; k++) td += ` L${(Math.sin(lt * 4 + k * .9 + o.ph) * 14 * k / 4).toFixed(1)} ${80 + k * 22}`; o.tail.setAttribute('d', td); o.s.setAttribute('d', `M${x} ${y + 60 * o.sc} Q ${x + 60} ${y + 300} ${x + 120} 1300`); }); }; }
    const cal = el('g', {}, g); el('rect', {x: -230, y: -190, width: 460, height: 380, rx: 30, fill: '#fff'}, cal); el('rect', {x: -230, y: -190, width: 460, height: 140, rx: 30, fill: '#E8202A'}, cal); el('rect', {x: -230, y: -80, width: 460, height: 30, fill: '#E8202A'}, cal);
    txt(cal, 0, -115, (b.month || '').toUpperCase(), {'font-size': 50, 'font-weight': 900, 'letter-spacing': 6}); txt(cal, 0, 60, String(b.day || ''), {'font-family': 'InterTight', 'font-weight': 900, 'font-size': 170, fill: '#1b1f27'});
    txt(cal, 0, 145, (b.event || '').toUpperCase(), {'font-size': (b.event || '').length > 12 ? 34 : 46, 'font-weight': 900, 'letter-spacing': 3, fill: '#E8202A'});
    const n = b.months || 0, bar = el('g', {}, g), segs = [];
    if (n) { el('rect', {x: 70, y: 1160, width: 940, height: 190, rx: 30, fill: 'rgba(15,25,60,.82)'}, bar); txt(bar, 110, 1225, (b.bar_label || `${n} months`).toUpperCase(), {'text-anchor': 'start', 'font-size': 40, 'font-weight': 900, 'letter-spacing': 3});
      for (let i = 0; i < n; i++) { const w = (860 - (n - 1) * 14) / n, x = 110 + i * (w + 14); el('rect', {x, y: 1250, width: w, height: 70, rx: 14, fill: 'rgba(255,255,255,.15)'}, bar); const r = el('rect', {x, y: 1250, width: 0, height: 70, rx: 14, fill: '#35D07F'}, bar); const t = txt(bar, x + w / 2, 1297, b.per || '', {'font-size': n > 6 ? 22 : 30, 'font-weight': 900}); segs.push([r, w, t]); } }
    return lt => { up(lt); const cf = eBack((lt - .15) / .6); cal.setAttribute('transform', `translate(540 700) scale(1 ${Math.max(.01, cf)})`); cal.style.opacity = clamp((lt - .15) / .15);
      bar.style.opacity = clamp((lt - .9) / .3); segs.forEach(([r, w, t], i) => { const p = eOut((lt - 1.1 - i * .3) / .3); r.setAttribute('width', w * p); t.style.opacity = p; }); };
  },
  // Navy ship at sea. {big, label}
  warship(g, b) {
    H.sky(g, 'dawn'); const su = H.sun(g, 760, 760, 110, '#fff0c8'); const gulls = [0, 1, 2].map(i => el('path', {d: 'M-20 0 Q-10 -12 0 0 Q10 -12 20 0', stroke: '#333', 'stroke-width': 4, fill: 'none'}, g));
    const waves = [0, 1, 2].map(i => el('path', {fill: ['#2b6f9e', '#245e88', '#1b4c70'][i]}, g)); const ship = el('g', {}, g);
    el('path', {d: 'M-430 0 L450 -14 L390 70 L-350 70 Z', fill: '#4b5b74'}, ship); el('path', {d: 'M-390 -8 L430 -18 L425 -6 L-388 4Z', fill: '#6d7f9c'}, ship);
    el('path', {d: 'M-200 -14 L-200 -100 L-30 -122 L160 -122 L210 -86 L250 -18 Z', fill: '#5d6f8d'}, ship); el('path', {d: 'M-80 -122 L-54 -200 L54 -200 L92 -122 Z', fill: '#6d7f9c'}, ship);
    el('rect', {x: -10, y: -300, width: 12, height: 100, fill: '#9fb0cc'}, ship); el('path', {d: 'M-50 -270 L46 -270 L36 -250 L-40 -250Z', fill: '#9fb0cc'}, ship); el('rect', {x: -330, y: -44, width: 100, height: 30, rx: 8, fill: '#6d7f9c'}, ship); el('rect', {x: -370, y: -34, width: 56, height: 8, fill: '#9fb0cc'}, ship);
    const fl = H.flag(ship, -6, -400, 26); txt(ship, 300, 40, b.pennant || '', {'font-size': 34, 'font-weight': 900, fill: '#e8eef8'}); g.insertBefore(ship, waves[1]);
    const big = txt(g, 540, 470, b.big || '', {'font-family': 'InterTight', 'font-weight': 900, 'font-size': 150, fill: '#fff', opacity: 0}); const lab = H.label(g, 540, b.label, '#fff', 40); lab.setAttribute('y', 540); lab.style.opacity = 0;
    return lt => { su(lt); fl(lt); gulls.forEach((gl, i) => gl.setAttribute('transform', `translate(${(200 + i * 160 + lt * 50) % 1100} ${380 + i * 50 + Math.sin(lt * 3 + i) * 10}) scale(${1 + .2 * Math.sin(lt * 8 + i)} 1)`));
      waves.forEach((w, i) => { const base = 1120 + i * 70, amp = 14 - i * 3, ph = lt * (1.4 + i * .5) + i * 2; let d = `M0 1920 L0 ${base}`; for (let x = 0; x <= 1080; x += 24) d += ` L${x} ${(base + Math.sin(x / 80 + ph) * amp).toFixed(1)}`; w.setAttribute('d', d + ' L1080 1920 Z'); });
      ship.setAttribute('transform', `translate(${lerp(-300, 540, eOut(lt / 2.4))} ${1110 + Math.sin(lt * 1.6) * 6}) rotate(${Math.sin(lt * 1.2) * 1.2}) scale(1)`);
      big.style.opacity = clamp((lt - 1.4) / .4); lab.style.opacity = clamp((lt - 1.6) / .4); };
  },
  // Trophy, confetti, cheering crowd. {big, label, stars}
  trophy(g, b) {
    H.sky(g, 'night'); [[180, 0], [900, 0]].forEach(([x]) => el('path', {d: `M${x - 30} 0 L${x + 30} 0 L${540 + (x - 540) * .2} 1300 L${540 + (x - 540) * .1} 1300Z`, fill: grad([[0, '#fff', .25], [1, '#fff', 0]])}, g));
    const tr = el('g', {}, g); const cup = 'M-150 -190 L150 -190 L140 -90 C 125 12 62 50 0 55 C -62 50 -125 12 -140 -90 Z'; const gd = grad([[0, '#FFE7A1'], [.45, '#F5B83B'], [1, '#B86E10']], {h: 1});
    el('path', {d: cup, fill: gd}, tr); el('path', {d: 'M-145 -165 C -235 -165 -235 -40 -120 -25 M145 -165 C 235 -165 235 -40 120 -25', fill: 'none', stroke: gd, 'stroke-width': 28}, tr);
    el('rect', {x: -28, y: 50, width: 56, height: 78, fill: gd}, tr); el('rect', {x: -115, y: 125, width: 230, height: 64, rx: 12, fill: '#7a4a0c'}, tr); el('rect', {x: -88, y: 140, width: 176, height: 34, rx: 8, fill: gd}, tr);
    const cid = uid('tc'); el('path', {d: cup}, el('clipPath', {id: cid}, DEFS)); const shine = el('rect', {x: -300, y: -250, width: 70, height: 360, fill: 'rgba(255,255,255,.6)', transform: 'skewX(-20)'}, el('g', {'clip-path': `url(#${cid})`}, tr));
    const cr = H.crowd(g, 22, 0, 1080, 1360, 9, 1.4, ['#1c2a52', '#26386e', '#14204a', '#2f4580']);
    const big = txt(g, 540, 440, b.big || '', {'font-family': 'InterTight', 'font-weight': 900, 'font-size': 150, fill: '#FFD45C'}); const lab = H.label(g, 520, b.label, '#fff', 40);
    const ns = b.stars || 0, stars = []; for (let i = 0; i < ns; i++) stars.push(el('path', {d: 'M0 -26 L7 -8 L26 -8 L11 4 L17 23 L0 11 L-17 23 L-11 4 L-26 -8 L-7 -8Z', fill: '#FFD45C', transform: `translate(${540 - (ns - 1) * 34 + i * 68} 600)`, opacity: .15}, g));
    const cf = H.confetti(g, 60, 12, 1.0);
    return lt => { tr.setAttribute('transform', `translate(540 ${980 + Math.sin(lt * 1.5) * 8}) scale(${Math.max(.01, eBack((lt - .2) / .7)) * 1.4})`); shine.setAttribute('x', -300 + (lt * 300) % 900);
      cr(lt, 1); cf(lt); big.style.opacity = clamp((lt - .8) / .4); lab.style.opacity = clamp((lt - 1) / .4); stars.forEach((s, i) => s.setAttribute('opacity', .15 + .85 * clamp((lt - 1.2 - i * .25) / .2))); };
  },
  // Sports action. {sport: cricket|hockey|football|badminton|chess|kabaddi, score, label}
  sport(g, b) {
    const sp = b.sport || 'cricket'; H.sky(g, 'night'); const fl = [180, 900].map(x => { el('rect', {x: x - 4, y: 220, width: 8, height: 420, fill: '#55607a'}, g); el('rect', {x: x - 70, y: 190, width: 140, height: 50, rx: 8, fill: '#fff8d0'}, g); return x; });
    H.crowd(g, 30, 0, 1080, 640, 13, .9, ['#26386e', '#1c2a52', '#33477d']);
    const field = el('path', {d: 'M-200 1920 L160 760 L920 760 L1280 1920Z', fill: grad([[0, '#2f8f3a'], [1, '#1f6b2a']])}, g);
    for (let i = 0; i < 6; i++) el('path', {d: `M${160 - 60 * i} ${760 + i * 193} L${920 + 60 * i} ${760 + i * 193}`, stroke: 'rgba(255,255,255,.08)', 'stroke-width': 90}, g);
    let act = () => {};
    if (sp === 'cricket') { el('path', {d: 'M480 820 L600 820 L700 1500 L380 1500Z', fill: '#c9b27a'}, g); [500, 520, 540].forEach(x => el('rect', {x: x + 20, y: 820, width: 8, height: 70, fill: '#fff'}, g));
      const bat = H.person(g, 520, 1420, 2.2, '#2c6bed', {pants: '#f2f2f2'}); const batStick = el('rect', {x: 10, y: 50, width: 18, height: 150, rx: 6, fill: '#e8c98a'}, bat.armR); const ball = el('circle', {r: 16, fill: '#d22'}, g);
      act = lt => { const sw = clamp((lt - 1) / .3); bat.armR.setAttribute('transform', `translate(24 -126) rotate(${lerp(-110, 70, eOut(sw))})`); const tb = lt - 1.2;
        if (tb < 0) { const p = clamp((lt - .3) / .9); ball.setAttribute('cx', lerp(560, 600, p)); ball.setAttribute('cy', lerp(830, 1300, p)); ball.setAttribute('r', lerp(8, 18, p)); }
        else { ball.setAttribute('cx', 600 + tb * 420); ball.setAttribute('cy', 1300 - tb * 1500 + tb * tb * 700); ball.setAttribute('r', Math.max(6, 18 - tb * 4)); } }; }
    else if (sp === 'badminton') { el('rect', {x: 120, y: 1060, width: 840, height: 16, fill: '#fff'}, g); el('rect', {x: 120, y: 980, width: 840, height: 80, fill: 'rgba(255,255,255,.25)'}, g);
      const p1 = H.person(g, 280, 1500, 1.7, '#E8202A'), p2 = H.person(g, 800, 900, 1.1, '#2c6bed'); const sh = el('path', {d: 'M0 0 L-14 -26 L14 -26Z', fill: '#fff'}, g);
      act = lt => { const t = (lt % 1.6) / 1.6, dir = Math.floor(lt / 1.6) % 2; const a = dir ? [800, 880] : [300, 1340], c = dir ? [300, 1340] : [800, 880]; sh.setAttribute('transform', `translate(${lerp(a[0], c[0], t)} ${lerp(a[1], c[1], t) - Math.sin(t * Math.PI) * 420}) rotate(${dir ? -120 : 60})`);
        p1.armR.setAttribute('transform', `translate(24 -126) rotate(${-90 + Math.sin(lt * 4) * 40})`); p2.armL.setAttribute('transform', `translate(-24 -126) rotate(${90 + Math.sin(lt * 4 + 2) * 40})`); }; }
    else if (sp === 'chess') { el('rect', {width: 1080, height: 1920, fill: 'rgba(5,8,20,.75)'}, g); const bd = el('g', {transform: 'translate(540 1080) scale(1 .55) rotate(45)'}, g);
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) el('rect', {x: -360 + c * 90, y: -360 + r * 90, width: 90, height: 90, fill: (r + c) % 2 ? '#7a5236' : '#f0d9b5'}, bd);
      const king = el('g', {}, g); el('path', {d: 'M-50 0 L50 0 L40 -30 L28 -150 C 60 -170 60 -210 0 -220 C -60 -210 -60 -170 -28 -150 L-40 -30 Z', fill: '#1b1b1b', stroke: '#888', 'stroke-width': 4}, king); el('path', {d: 'M-8 -260 H8 V-240 H24 V-226 H8 V-214 H-8 V-226 H-24 V-240 H-8Z', fill: '#1b1b1b'}, king);
      const q = el('g', {}, g); el('path', {d: 'M-50 0 L50 0 L40 -30 L28 -140 L50 -200 L20 -170 L0 -215 L-20 -170 L-50 -200 L-28 -140 L-40 -30 Z', fill: '#fff', stroke: '#888', 'stroke-width': 4}, q);
      act = lt => { q.setAttribute('transform', `translate(${lerp(320, 430, eOut((lt - .4) / .6))} 1150)`); const f = eIO((lt - 1.2) / .8); king.setAttribute('transform', `translate(700 1080) rotate(${f * 85})`); }; }
    else { // hockey / football / kabaddi: goal + players + ball into net
      const goal = el('g', {transform: 'translate(540 860)'}, g); const net = el('path', {fill: 'rgba(255,255,255,.18)', stroke: 'rgba(255,255,255,.6)', 'stroke-width': 2}, goal); el('path', {d: 'M-180 0 V-150 H180 V0', fill: 'none', stroke: '#fff', 'stroke-width': 12}, goal);
      const gk = H.person(g, 540, 1000, 1.1, '#FFD23F'); const pl = H.person(g, 420, 1600, 2.2, b.team_color || '#2c6bed'); if (sp === 'hockey') el('path', {d: 'M18 62 L40 230 Q 44 250 70 246', stroke: '#c49a5a', 'stroke-width': 12, fill: 'none', 'stroke-linecap': 'round'}, pl.armR);
      const ball = el('circle', {r: sp === 'hockey' ? 14 : 26, fill: sp === 'hockey' ? '#fff' : '#f4f4f4', stroke: '#333', 'stroke-width': 3}, g); const flash = el('circle', {cx: 540, cy: 800, r: 10, fill: '#fff', opacity: 0}, g);
      act = lt => { const sh = clamp((lt - .9) / .6); ball.setAttribute('cx', lerp(520, 470 + 90 * Math.sin(lt), eOut(sh))); ball.setAttribute('cy', lerp(1640, 800, eOut(sh))); ball.setAttribute('r', lerp(sp === 'hockey' ? 14 : 26, 8, sh));
        pl.armR.setAttribute('transform', `translate(24 -126) rotate(${lt < 1 ? -60 + lt * 60 : lerp(0, 40, clamp((lt - 1) / .2))})`); gk.p.setAttribute('transform', `translate(${540 + Math.sin(lt * 3) * 60 + (lt > 1.3 ? 120 : 0)} 1000) scale(1.1) rotate(${lt > 1.3 ? 30 : 0})`);
        const bulge = lt > 1.5 ? Math.exp(-(lt - 1.5) * 3) * 30 : 0; net.setAttribute('d', `M-170 0 Q 0 ${bulge} 170 0 L150 -140 Q 0 ${-140 - bulge} -150 -140 Z`);
        flash.setAttribute('opacity', lt > 1.5 ? Math.max(0, 1 - (lt - 1.5) * 2) : 0); flash.setAttribute('r', Math.max(0, 10 + (lt - 1.5) * 300)); }; }
    const sc = b.score ? el('g', {}, g) : null; if (sc) { el('rect', {x: 240, y: 330, width: 600, height: 140, rx: 30, fill: 'rgba(8,12,30,.8)', stroke: '#FFD23F', 'stroke-width': 4}, sc); txt(sc, 540, 425, b.score, {'font-family': 'InterTight', 'font-weight': 900, 'font-size': 76}); }
    return lt => { act(lt); if (sc) { sc.style.opacity = clamp((lt - 1.6) / .3); sc.setAttribute('transform', `translate(540 400) scale(${Math.max(.01, eBack((lt - 1.6) / .4))}) translate(-540 -400)`); } };
  },
  // Stock market / economy chart. {direction: up|down, index, value, change}
  market(g, b) {
    H.sky(g, 'night'); const s = H.stars(g, 40); const sk = H.skyline(g, 1500, '#121c3a', 8, '#7fb2ff', 1.2);
    const up = (b.direction || 'up') === 'up', col = up ? '#35D07F' : '#FF4D5E'; const R = rng(up ? 31 : 32); const pts = []; let y = up ? 1200 : 760;
    for (let i = 0; i <= 18; i++) { pts.push([90 + i * 50, y]); y += (up ? -1 : 1) * (14 + R() * 26) + (R() - .5) * 70; }
    const line = el('path', {fill: 'none', stroke: col, 'stroke-width': 12, 'stroke-linejoin': 'round', 'stroke-linecap': 'round'}, g); const area = el('path', {fill: grad([[0, col, .35], [1, col, 0]])}, g);
    const head = el('circle', {r: 18, fill: '#fff'}, g); const pan = el('g', {}, g); el('rect', {x: 120, y: 330, width: 840, height: 250, rx: 34, fill: 'rgba(8,12,30,.7)'}, pan);
    txt(pan, 540, 400, (b.index || 'SENSEX').toUpperCase(), {'font-size': 40, 'letter-spacing': 6, opacity: .8}); txt(pan, 540, 490, b.value || '', {'font-family': 'InterTight', 'font-weight': 900, 'font-size': 92}); txt(pan, 540, 555, `${up ? '▲' : '▼'} ${b.change || ''}`, {'font-size': 44, 'font-weight': 900, fill: col});
    return lt => { s(lt); sk(lt); const p = eIO((lt - .2) / 2.2), n = Math.max(1, Math.round(p * (pts.length - 1))); const sub = pts.slice(0, n + 1); const d = 'M' + sub.map(q => q.join(' ')).join(' L');
      line.setAttribute('d', d); area.setAttribute('d', d + ` L${sub[sub.length - 1][0]} 1500 L90 1500 Z`); head.setAttribute('cx', sub[sub.length - 1][0]); head.setAttribute('cy', sub[sub.length - 1][1]);
      pan.style.opacity = clamp((lt - .3) / .3); };
  },
  // Generic big number with an icon and optional bars. {value|to, from, prefix, suffix, label, icon, bars, text}
  stat(g, b) {
    H.sky(g, 'studio'); const ic = el('g', {}, g); el('circle', {r: 190, fill: b.color, 'fill-opacity': .18, stroke: b.color, 'stroke-width': 6}, ic); H.icon(ic, b.icon || 'globe', 0, 0, 1.8);
    const hb = (b.bars || []).length > 0, iy = hb ? 560 : 700;
    const cn = H.counter(g, hb ? 800 : 1000, {to: b.value ?? b.to, from: b.from || 0, prefix: b.prefix || '', suffix: b.suffix || '', label: b.label, text: b.text}, '#fff', .6, 1.8, 130);
    const bars = (b.bars || []).map((v, i, a) => { const mx = Math.max(...a), w = 700 / a.length; const r = el('rect', {x: 190 + i * w + 10, y: 1430, width: w - 20, height: 0, rx: 12, fill: i === a.length - 1 ? b.color : 'rgba(255,255,255,.4)'}, g); const t = txt(g, 190 + i * w + w / 2, 1420, fmtIN(v), {'font-size': 40, 'font-weight': 900, fill: '#0b0f1c'}); return [r, 300 * v / mx, t]; });
    return lt => { ic.setAttribute('transform', `translate(540 ${iy + Math.sin(lt * 1.5) * 10}) scale(${Math.max(.01, eBack((lt - .1) / .6)) * (hb ? .75 : 1)})`); cn(lt); bars.forEach(([r, h, t], i) => { const q = h * eOut((lt - 1 - i * .12) / .5); r.setAttribute('y', 1430 - q); r.setAttribute('height', q); t.setAttribute('y', 1430 - q + 50); t.style.opacity = clamp((q - 60) / 20); }); };
  },
  // Rocket launch. {label}
  rocket(g, b) {
    H.sky(g, 'night'); const s = H.stars(g, 90, 8); const pad = el('g', {}, g); el('rect', {x: 640, y: 700, width: 30, height: 760, fill: '#4a5570'}, pad); for (let y = 720; y < 1440; y += 60) el('path', {d: `M640 ${y} L670 ${y + 60} M670 ${y} L640 ${y + 60}`, stroke: '#4a5570', 'stroke-width': 6}, pad);
    H.ground(g, 1460, '#1d2238', '#0d1020'); const rk = el('g', {}, g); el('path', {d: 'M-40 0 L-40 -420 C -40 -500 0 -560 0 -560 C 0 -560 40 -500 40 -420 L40 0 Z', fill: '#eef1f6'}, rk); el('path', {d: 'M-40 -80 L-100 20 L-40 0Z M40 -80 L100 20 L40 0Z', fill: '#E8202A'}, rk);
    el('rect', {x: -40, y: -300, width: 80, height: 30, fill: '#FF8A1F'}, rk); el('rect', {x: -40, y: -270, width: 80, height: 20, fill: '#fff'}, rk); el('rect', {x: -40, y: -250, width: 80, height: 30, fill: '#138808'}, rk);
    const flame = el('path', {fill: grad([[0, '#fff6c0'], [.5, '#ffb347'], [1, '#ff4d1a', 0]])}, rk); const R = rng(15); const smoke = []; for (let i = 0; i < 26; i++) smoke.push([el('circle', {fill: '#d9dde6'}, g), R() * 2 - 1, R(), R()]);
    return lt => { s(lt); const lift = Math.max(0, lt - 1), y = 1440 - lift * lift * 180; rk.setAttribute('transform', `translate(540 ${y}) translate(${lt < 1 ? Math.sin(lt * 60) * 2 : 0} 0)`);
      const fh = 120 + Math.sin(lt * 40) * 20 + lift * 60; flame.setAttribute('d', `M-36 0 Q 0 ${fh * 2.2} 36 0Z`); flame.style.opacity = clamp((lt - .3) / .3);
      smoke.forEach(([c, dx, ph, sz], i) => { const tt = (lt - .4 - ph * .8); if (tt < 0) { c.setAttribute('opacity', 0); return; } c.setAttribute('cx', 540 + dx * tt * 260); c.setAttribute('cy', 1460 - tt * 40); c.setAttribute('r', 40 + tt * 90 * (.5 + sz)); c.setAttribute('opacity', Math.max(0, .9 - tt * .25)); }); };
  },
  // Court verdict. {verdict, label}
  court(g, b) {
    H.sky(g, 'day'); const c = H.clouds(g, 3, 8); const bld = el('g', {transform: 'translate(540 1100)'}, g);
    el('path', {d: 'M-440 -330 L0 -520 L440 -330Z', fill: '#e9e2d6'}, bld); el('rect', {x: -440, y: -330, width: 880, height: 40, fill: '#d9d0c0'}, bld); for (let i = 0; i < 8; i++) el('rect', {x: -400 + i * 108, y: -290, width: 44, height: 360, fill: '#f4efe6'}, bld);
    el('rect', {x: -470, y: 70, width: 940, height: 40, fill: '#cfc4b0'}, bld); el('rect', {x: -500, y: 110, width: 1000, height: 40, fill: '#bfb39c'}, bld);
    const sc = el('g', {transform: 'translate(0 -420)'}, bld); el('path', {d: 'M0 -40 V40 M-90 -20 H90', stroke: '#b8860b', 'stroke-width': 8}, sc); const pl = el('g', {}, sc); [-90, 90].forEach(x => el('path', {d: `M${x - 30} 40 Q ${x} 70 ${x + 30} 40 Z M${x} -20 L${x - 30} 40 M${x} -20 L${x + 30} 40`, stroke: '#b8860b', 'stroke-width': 5, fill: '#d4a017'}, pl));
    const gv = el('g', {}, g); el('rect', {x: -30, y: -160, width: 60, height: 200, rx: 12, fill: '#6b3f1d', transform: 'rotate(90)'}, gv); el('rect', {x: -16, y: 0, width: 32, height: 220, rx: 8, fill: '#8a5a2b'}, gv); const ring = el('circle', {cx: 540, cy: 1460, r: 10, fill: 'none', stroke: '#FFD23F', 'stroke-width': 8}, g);
    el('rect', {x: 340, y: 1460, width: 400, height: 60, rx: 14, fill: '#5b3a24'}, g);
    const bub = H.bubble(g, 540, 330, 900, b.verdict || '', {t0: 1.4, chars: 22, size: 52});
    return lt => { c(lt); pl.setAttribute('transform', `rotate(${Math.sin(lt * 2) * 6})`); const hit = (lt % 1.4) / 1.4; gv.setAttribute('transform', `translate(700 1330) rotate(${hit < .2 ? lerp(-40, 0, hit / .2) : lerp(0, -40, (hit - .2) / .8)})`);
      ring.setAttribute('r', 10 + hit * 180); ring.setAttribute('opacity', 1 - hit); ring.setAttribute('cx', 560); bub(lt); };
  },
  // Train / plane / road / metro. {mode, label}
  transport(g, b) {
    const m = b.mode || 'train'; H.sky(g, m === 'metro' ? 'dusk' : 'day'); const c = H.clouds(g, 4, 10); let act;
    if (m === 'plane') { H.hills(g, 1200, '#7fbf6a', '#5ea84c'); el('rect', {y: 1380, width: 1080, height: 140, fill: '#3b4252'}, g); for (let x = 0; x < 1080; x += 120) el('rect', {x, y: 1440, width: 70, height: 14, fill: '#fff'}, g);
      const pl = el('g', {}, g); el('path', {d: 'M-260 0 C -260 -40 -200 -50 -160 -50 L200 -50 C 260 -50 300 -20 300 0 C 300 20 260 30 200 30 L-200 30 C -240 30 -260 20 -260 0Z', fill: '#f4f6fa'}, pl);
      el('path', {d: 'M-20 -10 L-140 -170 L-80 -170 L80 -10Z M-20 10 L-140 150 L-80 150 L80 10Z', fill: '#d5dbe6'}, pl); el('path', {d: 'M-230 -30 L-280 -140 L-220 -140 L-170 -40Z', fill: '#E8202A'}, pl); for (let i = 0; i < 10; i++) el('circle', {cx: -140 + i * 34, cy: -20, r: 8, fill: '#5c7ab0'}, pl);
      act = lt => { const tt = Math.max(0, lt - .6); pl.setAttribute('transform', `translate(${-200 + lt * 380} ${1340 - tt * tt * 90}) rotate(${-clamp(tt / .8) * 14}) scale(.9)`); }; }
    else if (m === 'road') { H.hills(g, 1050, '#7fbf6a', '#5ea84c'); el('path', {d: 'M440 1050 L640 1050 L1080 1920 L0 1920Z', fill: '#3b4252'}, g); const dash = el('g', {}, g); const cars = [0, 1, 2, 3].map(i => { const cg = el('g', {}, g); el('rect', {x: -60, y: -40, width: 120, height: 70, rx: 18, fill: ['#E8202A', '#2c6bed', '#FFD23F', '#35D07F'][i]}, cg); el('rect', {x: -40, y: -70, width: 80, height: 40, rx: 12, fill: 'rgba(200,230,255,.9)'}, cg); return [cg, i]; });
      act = lt => { dash.innerHTML = ''; for (let k = 0; k < 8; k++) { const p = ((k / 8 + lt * .4) % 1), y = 1050 + p * p * 870; el('rect', {x: 540 - 4 - p * 6, y, width: 8 + p * 12, height: 20 + p * 60, fill: '#fff'}, dash); }
        cars.forEach(([cg, i]) => { const p = ((i / 4 + lt * .25) % 1), y = 1050 + p * p * 870; cg.setAttribute('transform', `translate(${540 + (i % 2 ? -1 : 1) * (40 + p * 300)} ${y}) scale(${.2 + p * 1.6})`); }); }; }
    else { // train or metro on a bridge
      const ys = m === 'metro' ? 1060 : 1180; if (m === 'metro') H.skyline(g, 1400, '#2a2350', 14, '#ffd27a'); else { H.hills(g, 1150, '#7fbf6a', '#5ea84c'); el('rect', {y: 1300, width: 1080, height: 620, fill: grad([[0, '#4aa3df'], [1, '#2b6f9e']])}, g); }
      el('rect', {y: ys + 60, width: 1080, height: 40, fill: '#6b6f7d'}, g); for (let x = 30; x < 1080; x += 200) el('rect', {x, y: ys + 100, width: 40, height: 400, fill: '#5d6170'}, g);
      const tr = el('g', {}, g); for (let i = 0; i < 6; i++) { const car = el('g', {transform: `translate(${i * 250} 0)`}, tr); el('rect', {x: 0, y: -80, width: 240, height: 130, rx: i === 0 ? 50 : 18, fill: m === 'metro' ? '#d8dde8' : '#f2f4f8'}, car); el('rect', {x: 0, y: 10, width: 240, height: 16, fill: m === 'metro' ? '#9B6BFF' : '#2c6bed'}, car); for (let w = 0; w < 4; w++) el('rect', {x: 20 + w * 56, y: -60, width: 40, height: 40, rx: 8, fill: '#33415e'}, car); }
      act = lt => tr.setAttribute('transform', `translate(${1100 - lt * 520} ${ys})`); }
    return lt => { c(lt); act(lt); };
  },
  // City and development. {label}
  city(g, b) {
    H.sky(g, 'day'); const c = H.clouds(g, 4, 12); const sk = H.skyline(g, 1350, '#3d4f7a', 21, '#cfe3ff');
    const crane = el('g', {transform: 'translate(820 1350)'}, g); el('rect', {x: -10, y: -760, width: 20, height: 760, fill: '#FFD23F'}, crane); const jib = el('g', {transform: 'translate(0 -760)'}, crane); el('rect', {x: -120, y: -10, width: 420, height: 20, fill: '#FFD23F'}, jib); const hook = el('rect', {x: 220, y: 0, width: 4, height: 200, fill: '#333'}, jib);
    H.ground(g, 1350, '#4a5068', '#2b2f40'); const cars = [0, 1, 2, 3, 4].map(i => { const cg = el('g', {}, g); el('rect', {x: -50, y: -30, width: 100, height: 46, rx: 14, fill: ['#E8202A', '#2c6bed', '#FFD23F', '#35D07F', '#fff'][i]}, cg); return [cg, i]; });
    return lt => { c(lt); sk(lt); jib.setAttribute('transform', `translate(0 -760) rotate(${Math.sin(lt * .6) * 8})`); hook.setAttribute('height', 160 + Math.sin(lt * 1.2) * 40); cars.forEach(([cg, i]) => cg.setAttribute('transform', `translate(${((i * 260 + lt * (i % 2 ? 200 : -180)) % 1400 + 1400) % 1400 - 160} ${1410 + (i % 2) * 70})`)); };
  },
  // Farming. {mood: harvest|green, label}
  farm(g, b) {
    const gold = b.mood === 'harvest'; H.sky(g, 'day'); const su = H.sun(g, 820, 480, 100); const c = H.clouds(g, 3, 14); H.hills(g, 1000, '#7fbf6a', '#5ea84c');
    for (let i = 0; i < 9; i++) el('path', {d: `M${-200 + i * 60} 1920 L${470 + i * 18} 1040 L${490 + i * 18} 1040 L${-120 + i * 60} 1920Z`, fill: i % 2 ? (gold ? '#d9a62e' : '#4caf50') : (gold ? '#c4901f' : '#3e9a43')}, g);
    for (let i = 0; i < 9; i++) el('path', {d: `M${1280 - i * 60} 1920 L${610 - i * 18} 1040 L${590 - i * 18} 1040 L${1200 - i * 60} 1920Z`, fill: i % 2 ? (gold ? '#d9a62e' : '#4caf50') : (gold ? '#c4901f' : '#3e9a43')}, g);
    const tr = el('g', {}, g); el('rect', {x: -120, y: -110, width: 200, height: 90, rx: 16, fill: '#E8202A'}, tr); el('rect', {x: -40, y: -190, width: 100, height: 90, rx: 10, fill: '#c41a22'}, tr); el('circle', {cx: -70, cy: 0, r: 60, fill: '#222'}, tr); el('circle', {cx: 70, cy: 20, r: 40, fill: '#222'}, tr);
    const f = H.person(g, 250, 1700, 1.8, '#f2f2f2', {shawl: '#35D07F'});
    return lt => { su(lt); c(lt); tr.setAttribute('transform', `translate(${lerp(1200, 620, eOut(lt / 3))} 1400) scale(1.1)`); f.armR.setAttribute('transform', `translate(24 -126) rotate(${-70 + Math.sin(lt * 3) * 30})`); };
  },
  // Weather. {kind: rain|heat|cyclone|cold|flood, label}
  weather(g, b) {
    const k = b.kind || 'rain'; const R = rng(17);
    if (k === 'heat') return SCENES.drought(g, b);
    if (k === 'cyclone') { H.sky(g, 'storm'); el('rect', {y: 1150, width: 1080, height: 770, fill: '#2b5f86'}, g); const sw = el('g', {}, g); for (let i = 0; i < 5; i++) el('path', {d: `M0 0 ${Array.from({length: 40}, (_, j) => { const a = j * .32 + i * 1.26, r = 20 + j * 12; return `L${(Math.cos(a) * r).toFixed(0)} ${(Math.sin(a) * r * .8).toFixed(0)}`; }).join(' ')}`, fill: 'none', stroke: 'rgba(255,255,255,.55)', 'stroke-width': 26 - i * 3, 'stroke-linecap': 'round'}, sw);
      const palms = [150, 930].map(x => { const p = el('g', {}, g); el('path', {d: 'M0 0 Q 10 -200 30 -360', stroke: '#6b4a2b', 'stroke-width': 22, fill: 'none'}, p); const lv = el('g', {transform: 'translate(30 -360)'}, p); for (let i = 0; i < 6; i++) el('path', {d: 'M0 0 Q 80 -40 150 30', stroke: '#2f8f3a', 'stroke-width': 18, fill: 'none', transform: `rotate(${i * 60})`}, lv); return [p, lv, x]; });
      const wind = []; for (let i = 0; i < 16; i++) wind.push([el('path', {d: 'M0 0 Q 60 -10 120 0', stroke: 'rgba(255,255,255,.6)', 'stroke-width': 5, fill: 'none'}, g), R() * 1080, 300 + R() * 1000]);
      return lt => { sw.setAttribute('transform', `translate(540 700) rotate(${-lt * 70}) scale(${.9 + .05 * Math.sin(lt * 2)})`); palms.forEach(([p, lv, x]) => { p.setAttribute('transform', `translate(${x} 1400) rotate(${-12 + Math.sin(lt * 3) * 6})`); lv.setAttribute('transform', `translate(30 -360) rotate(${lt * 20})`); }); wind.forEach(([w, x, y]) => w.setAttribute('transform', `translate(${(x + lt * 900) % 1300 - 150} ${y})`)); }; }
    if (k === 'cold') { H.sky(g, 'storm'); H.hills(g, 1100, '#e8eef6', '#cfd9e8'); const fl = []; for (let i = 0; i < 80; i++) fl.push([el('circle', {r: 3 + R() * 6, fill: '#fff'}, g), R() * 1080, R(), R() * 6]); const mist = [0, 1, 2].map(i => el('rect', {x: -200, y: 900 + i * 220, width: 1500, height: 160, rx: 80, fill: 'rgba(255,255,255,.35)'}, g));
      return lt => { fl.forEach(([c, x, p, s]) => { c.setAttribute('cx', x + Math.sin(lt + s) * 30); c.setAttribute('cy', (p * 1900 + lt * 120) % 1900); }); mist.forEach((m, i) => m.setAttribute('transform', `translate(${Math.sin(lt * .4 + i) * 120} 0)`)); }; }
    // rain / flood
    H.sky(g, 'storm'); const cl = H.clouds(g, 6, 19, '#7d8ba3', 240, 520, 20); const houses = [180, 540, 900].map(x => { const h = el('g', {transform: `translate(${x} 1300)`}, g); el('rect', {x: -110, y: -150, width: 220, height: 150, fill: '#e9d9bf'}, h); el('path', {d: 'M-140 -150 L0 -250 L140 -150Z', fill: '#b5482e'}, h); el('rect', {x: -30, y: -90, width: 60, height: 90, fill: '#7a5236'}, h); return h; });
    el('rect', {y: 1300, width: 1080, height: 620, fill: '#4a5a3c'}, g); const water = el('rect', {y: 1300, width: 1080, height: 620, fill: grad([[0, '#6fa8d6', .85], [1, '#2b5f86', .95]])}, g);
    const rain = []; for (let i = 0; i < 90; i++) rain.push([el('line', {stroke: 'rgba(220,240,255,.75)', 'stroke-width': 4}, g), R() * 1100, R()]);
    const flood = k === 'flood';
    return lt => { cl(lt); rain.forEach(([l, x, p]) => { const y = (p * 1500 + lt * 1600) % 1500 + 300; l.setAttribute('x1', x); l.setAttribute('x2', x - 14); l.setAttribute('y1', y); l.setAttribute('y2', y + 44); }); const lvl = flood ? lerp(1320, 1180, eIO(lt / 3)) : 1310; water.setAttribute('y', lvl); water.setAttribute('height', 1920 - lvl); };
  },
  // Voting. {label, value, suffix}
  election(g, b) {
    H.sky(g, 'day'); const c = H.clouds(g, 3, 23); H.ground(g, 1250, '#d9cdb5', '#b9ab90');
    const box = el('g', {transform: 'translate(540 1150)'}, g); el('rect', {x: -200, y: -160, width: 400, height: 300, rx: 20, fill: '#2c3a66'}, box); el('rect', {x: -120, y: -170, width: 240, height: 22, rx: 8, fill: '#111'}, box); txt(box, 0, 20, 'VOTE', {'font-family': 'InterTight', 'font-weight': 900, 'font-size': 90});
    const slips = [0, 1, 2, 3, 4].map(i => el('rect', {width: 120, height: 80, rx: 8, fill: '#fff', stroke: '#ccc'}, g));
    const q = []; for (let i = 0; i < 6; i++) q.push(H.person(g, 60 + i * 80, 1560 + (i % 2) * 10, 1.2, ['#E8202A', '#2c6bed', '#FFD23F', '#35D07F', '#9B6BFF', '#FF8A1F'][i]));
    const ink = el('g', {transform: 'translate(860 1560)'}, g); el('rect', {x: -40, y: -180, width: 80, height: 200, rx: 40, fill: '#c98f6a'}, ink); el('rect', {x: -8, y: -170, width: 16, height: 70, rx: 8, fill: '#3b1f7a'}, ink);
    const cn = b.value != null ? H.counter(g, 330, {to: b.value, suffix: b.suffix ?? '%', label: b.label, decimals: b.decimals}, '#FFD23F', .5, 1.8, 110) : () => {};
    return lt => { c(lt); slips.forEach((s, i) => { const p = ((lt * .7 + i / 5) % 1); s.setAttribute('transform', `translate(${480 + (i % 2) * 20} ${700 + p * 300}) rotate(${(i % 2 ? 1 : -1) * 20 * (1 - p)})`); s.setAttribute('opacity', p < .9 ? 1 : 0); }); q.forEach((p, i) => p.p.setAttribute('transform', `translate(${60 + i * 80 + Math.sin(lt * 2 + i) * 4} ${1560 + (i % 2) * 10}) scale(1.2)`)); cn(lt); };
  },
  // Temple / devotional. {label}
  temple(g, b) {
    H.sky(g, 'dusk'); const st = H.stars(g, 30); const t = el('g', {transform: 'translate(540 1350)'}, g); const tiers = 7;
    for (let i = 0; i < tiers; i++) { const w = 520 - i * 60, h = 90; el('rect', {x: -w / 2, y: -h * (i + 1), width: w, height: h - 6, rx: 6, fill: i % 2 ? '#e0a84a' : '#d39436'}, t); for (let k = -w / 2 + 20; k < w / 2 - 20; k += 50) el('rect', {x: k, y: -h * (i + 1) + 20, width: 22, height: 40, rx: 10, fill: '#8a5a1a'}, t); }
    el('path', {d: 'M-80 -630 Q0 -720 80 -630Z', fill: '#e0a84a'}, t); el('rect', {x: -6, y: -720, width: 12, height: 60, fill: '#FFD23F'}, t); el('rect', {x: -330, y: 0, width: 660, height: 60, fill: '#b9802a'}, t);
    const ls = []; for (let i = 0; i < 12; i++) { const l = el('g', {transform: `translate(${60 + i * 87} 1470)`}, g); el('path', {d: 'M-26 0 Q0 26 26 0Z', fill: '#c4621d'}, l); const f = el('path', {d: 'M0 -4 C 10 -20 4 -34 0 -44 C -4 -34 -10 -20 0 -4Z', fill: '#ffd23f'}, l); ls.push([f, i]); }
    const cr = H.crowd(g, 16, 0, 1080, 1560, 27, 1.1, ['#7a3b2e', '#a0522d', '#5b2c22', '#c46a3a']);
    return lt => { st(lt); cr(lt); ls.forEach(([f, i]) => f.setAttribute('transform', `scale(${1 + .15 * Math.sin(lt * 9 + i)})`)); t.setAttribute('transform', `translate(540 1350) scale(${1 + .02 * eOut(lt / 3)})`); };
  },
  // Agreement between two sides. {left, right, label}
  handshake(g, b) {
    H.sky(g, 'studio'); const gl = el('g', {transform: 'translate(540 780)'}, g); el('circle', {r: 300, fill: '#1d3b7a'}, gl); [-120, 0, 120].forEach(y => el('ellipse', {cx: 0, cy: y, rx: 300 * Math.sqrt(1 - (y / 300) ** 2), ry: 14, fill: 'none', stroke: 'rgba(255,255,255,.18)', 'stroke-width': 3}, gl));
    const mer = el('ellipse', {cx: 0, cy: 0, rx: 150, ry: 300, fill: 'none', stroke: 'rgba(255,255,255,.18)', 'stroke-width': 3}, gl); const arc = el('path', {d: 'M-200 60 Q 0 -260 200 40', fill: 'none', stroke: '#FFD23F', 'stroke-width': 10, 'stroke-dasharray': '24 18'}, gl);
    [[-200, 60], [200, 40]].forEach(([x, y]) => el('circle', {cx: x, cy: y, r: 22, fill: '#FFD23F'}, gl));
    const hs = el('g', {}, g); const armL = el('g', {}, hs), armR = el('g', {}, hs);
    el('rect', {x: -460, y: -60, width: 340, height: 120, rx: 40, fill: '#2c6bed'}, armL); el('rect', {x: -150, y: -66, width: 40, height: 132, rx: 12, fill: '#e8eef8'}, armL);
    el('rect', {x: 120, y: -60, width: 340, height: 120, rx: 40, fill: '#E8202A'}, armR); el('rect', {x: 110, y: -66, width: 40, height: 132, rx: 12, fill: '#e8eef8'}, armR);
    el('path', {d: 'M-120 -50 L10 -50 Q 60 -50 60 -20 L60 40 Q 60 60 30 60 L-120 60Z', fill: '#d9a47a', stroke: '#8a5a3a', 'stroke-width': 5}, armL);
    el('path', {d: 'M-30 -40 Q -10 -80 30 -60', fill: 'none', stroke: '#8a5a3a', 'stroke-width': 10, 'stroke-linecap': 'round'}, armL);
    el('path', {d: 'M110 -55 L-20 -55 Q -60 -55 -60 -25 Q -60 0 -30 0 L40 0 M-60 0 Q -64 30 -30 30 L40 30 M-50 30 Q -54 58 -24 58 L110 58Z', fill: '#c48a62', stroke: '#7a4a2a', 'stroke-width': 5, 'stroke-linejoin': 'round'}, armR);
    const deal = el('g', {}, g); el('circle', {r: 70, fill: '#35D07F'}, deal); el('path', {d: 'M-30 0 L-8 24 L34 -24', stroke: '#fff', 'stroke-width': 14, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round'}, deal);
    const l1 = txt(g, 270, 1500, (b.left || '').toUpperCase(), {'font-size': 44, 'font-weight': 900}), l2 = txt(g, 810, 1500, (b.right || '').toUpperCase(), {'font-size': 44, 'font-weight': 900});
    return lt => { mer.setAttribute('rx', 150 * Math.abs(Math.cos(lt * .8))); arc.setAttribute('stroke-dashoffset', -lt * 80); const p = eOut((lt - .3) / .9), sh = lt > 1.2 ? Math.sin((lt - 1.2) * 9) * 14 * Math.max(0, 1 - (lt - 1.2) / 1.5) : 0;
      armL.setAttribute('transform', `translate(${-(1 - p) * 400} ${sh})`); armR.setAttribute('transform', `translate(${(1 - p) * 400} ${sh})`); hs.setAttribute('transform', 'translate(540 1270) scale(.95)');
      deal.setAttribute('transform', `translate(540 1080) scale(${Math.max(.01, eBack((lt - 1.3) / .4))})`); deal.style.opacity = clamp((lt - 1.3) / .1); [l1, l2].forEach(t => t.style.opacity = clamp((lt - .8) / .4)); };
  },
  // Industry / investment / jobs. {value, prefix, suffix, label}
  factory(g, b) {
    H.sky(g, 'day'); const c = H.clouds(g, 3, 29); H.ground(g, 1350, '#6d7486', '#454b5c'); const f = el('g', {transform: 'translate(540 1350)'}, g);
    el('path', {d: 'M-450 0 L-450 -260 L-300 -360 L-300 -260 L-150 -360 L-150 -260 L0 -360 L0 -260 L450 -260 L450 0Z', fill: '#c9ced9'}, f); [[300, -560], [380, -500]].forEach(([x, y]) => el('rect', {x, y, width: 50, height: -y - 260, fill: '#9aa2b4'}, f));
    for (let i = 0; i < 6; i++) el('rect', {x: -420 + i * 140, y: -200, width: 90, height: 70, rx: 8, fill: '#5c7ab0'}, f);
    const smoke = []; for (let i = 0; i < 12; i++) smoke.push([el('circle', {fill: 'rgba(240,240,245,.8)'}, g), i]); const gears = [[220, 1120, 70], [330, 1170, 46]].map(([x, y, r]) => { const gg = el('g', {}, g); for (let k = 0; k < 8; k++) el('rect', {x: -12, y: -r - 18, width: 24, height: 30, fill: '#FFD23F', transform: `rotate(${k * 45})`}, gg); el('circle', {r, fill: '#FFD23F'}, gg); el('circle', {r: r * .35, fill: '#c9ced9'}, gg); return [gg, x, y, r]; });
    const boxes = [0, 1, 2, 3, 4].map(i => el('rect', {width: 70, height: 60, rx: 8, fill: '#b5782e'}, g)); el('rect', {y: 1420, width: 1080, height: 20, fill: '#333'}, g);
    const cn = (b.value ?? b.amount) != null ? H.counter(g, 330, {to: b.value ?? b.amount, prefix: b.prefix || '', suffix: b.suffix || '', label: b.label}, '#FFD23F', .5, 1.8, 110) : () => {};
    return lt => { c(lt); smoke.forEach(([s, i]) => { const t = (lt * .5 + i / 12) % 1; s.setAttribute('cx', (i % 2 ? 865 : 945) + t * 120); s.setAttribute('cy', (i % 2 ? 790 : 850) - t * 320); s.setAttribute('r', 20 + t * 60); s.setAttribute('opacity', 1 - t); });
      gears.forEach(([gg, x, y, r], i) => gg.setAttribute('transform', `translate(${x} ${y}) rotate(${(i ? -1 : 1) * lt * 90 * 70 / r})`)); boxes.forEach((bx, i) => bx.setAttribute('transform', `translate(${(i * 240 + lt * 160) % 1200 - 120} 1360)`)); cn(lt); };
  },
  // Health. {label}
  health(g, b) {
    H.sky(g, 'day'); const c = H.clouds(g, 3, 31); H.ground(g, 1400, '#cfd6e2', '#a9b3c4'); const h = el('g', {transform: 'translate(540 1400)'}, g);
    el('rect', {x: -360, y: -560, width: 720, height: 560, fill: '#f4f7fb'}, h); for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) el('rect', {x: -320 + k * 110, y: -520 + r * 120, width: 70, height: 70, rx: 8, fill: '#9ec5ea'}, h);
    el('rect', {x: -90, y: -640, width: 180, height: 180, rx: 30, fill: '#E8202A'}, h); el('path', {d: 'M-20 -620 H20 V-570 H70 V-530 H20 V-480 H-20 V-530 H-70 V-570 H-20Z', fill: '#fff'}, h);
    const amb = el('g', {}, g); el('rect', {x: -160, y: -110, width: 320, height: 120, rx: 18, fill: '#fff', stroke: '#E8202A', 'stroke-width': 6}, amb); el('rect', {x: 80, y: -150, width: 70, height: 50, rx: 10, fill: '#cfe3ff'}, amb); el('circle', {cx: -90, cy: 20, r: 32, fill: '#222'}, amb); el('circle', {cx: 90, cy: 20, r: 32, fill: '#222'}, amb); const sir = el('rect', {x: -30, y: -140, width: 60, height: 26, rx: 8, fill: '#2c6bed'}, amb);
    const ecg = el('path', {fill: 'none', stroke: '#35D07F', 'stroke-width': 10, 'stroke-linejoin': 'round'}, g);
    return lt => { c(lt); amb.setAttribute('transform', `translate(${lerp(-200, 1300, (lt * .25) % 1)} 1560)`); sir.setAttribute('fill', Math.floor(lt * 4) % 2 ? '#2c6bed' : '#E8202A');
      let d = ''; for (let x = 0; x <= 1080; x += 10) { const ph = ((x + lt * 400) % 360) / 360; const y = ph > .4 && ph < .45 ? -120 : ph > .45 && ph < .5 ? 80 : ph > .5 && ph < .53 ? -30 : 0; d += (d ? ' L' : 'M') + `${x} ${560 + y}`; } ecg.setAttribute('d', d); };
  },
  // Technology / digital / AI. {label}
  tech(g, b) {
    H.sky(g, 'night'); const R = rng(37); const lines = []; for (let i = 0; i < 18; i++) { let x = R() * 1080, y = 300 + R() * 1200, d = `M${x} ${y}`; for (let k = 0; k < 4; k++) { if (k % 2) y += (R() - .5) * 300; else x += (R() - .5) * 400; d += ` L${x.toFixed(0)} ${y.toFixed(0)}`; } const p = el('path', {d, stroke: '#3fa0ff', 'stroke-width': 4, fill: 'none', opacity: .5}, g); const L = p.getTotalLength(); p.style.strokeDasharray = `${L * .2} ${L}`; lines.push([p, L, R()]); }
    const ph = el('g', {transform: 'translate(540 980)'}, g); el('rect', {x: -230, y: -440, width: 460, height: 880, rx: 60, fill: '#10162e', stroke: '#9fb0cc', 'stroke-width': 10}, ph); const scr = el('rect', {x: -200, y: -400, width: 400, height: 800, rx: 34, fill: grad([[0, '#2c6bed'], [1, '#9B6BFF']])}, ph);
    const chip = el('g', {}, ph); H.icon(chip, 'chip', 0, -80, 2); const bars = [0, 1, 2].map(i => el('rect', {x: -140, y: 140 + i * 70, width: 0, height: 36, rx: 18, fill: 'rgba(255,255,255,.75)'}, ph));
    return lt => { lines.forEach(([p, L, o]) => p.style.strokeDashoffset = -((lt * .3 + o) % 1) * L * 1.2); ph.setAttribute('transform', `translate(540 ${980 + Math.sin(lt * 1.3) * 10}) scale(${Math.max(.01, eBack(lt / .6))})`); chip.setAttribute('opacity', .6 + .4 * Math.sin(lt * 4)); bars.forEach((bb, i) => bb.setAttribute('width', 280 * eOut((lt - .6 - i * .2) / .5) * [1, .7, .85][i])); };
  },
  // Schools / exams / education. {label}
  education(g, b) {
    H.sky(g, 'day'); const c = H.clouds(g, 3, 41); H.ground(g, 1350, '#7fbf6a', '#4a963c'); const s = el('g', {transform: 'translate(540 1350)'}, g);
    el('rect', {x: -400, y: -380, width: 800, height: 380, fill: '#f0d9a8'}, s); el('path', {d: 'M-440 -380 L0 -560 L440 -380Z', fill: '#b5482e'}, s); el('rect', {x: -60, y: -170, width: 120, height: 170, fill: '#7a5236'}, s); for (let k = 0; k < 6; k++) el('rect', {x: -360 + k * 120 + (k > 2 ? 60 : 0), y: -320, width: 70, height: 80, rx: 8, fill: '#9ec5ea'}, s); const bell = el('circle', {cx: 0, cy: -440, r: 30, fill: '#FFD23F'}, s);
    const caps = [0, 1, 2, 3, 4].map(i => { const cg = el('g', {}, g); el('path', {d: 'M-60 0 L0 -30 L60 0 L0 30Z', fill: '#1b1f27'}, cg); el('rect', {x: -30, y: 6, width: 60, height: 30, fill: '#1b1f27'}, cg); el('path', {d: 'M50 4 L50 50', stroke: '#FFD23F', 'stroke-width': 5}, cg); return cg; });
    const kids = [0, 1, 2, 3].map(i => H.person(g, 220 + i * 210, 1650, 1.3, ['#2c6bed', '#E8202A', '#35D07F', '#FF8A1F'][i]));
    return lt => { c(lt); caps.forEach((cg, i) => { const t = Math.max(0, lt - .6 - i * .15); cg.setAttribute('transform', `translate(${200 + i * 170 + Math.sin(t * 2 + i) * 30} ${1500 - t * 520 + t * t * 120}) rotate(${t * 200 * (i % 2 ? 1 : -1)})`); cg.style.opacity = t > 0 ? 1 : 0; }); kids.forEach((k, i) => k.armR.setAttribute('transform', `translate(24 -126) rotate(${-150 + Math.sin(lt * 5 + i) * 20})`)); };
  },
};
const SCENE_NAMES = Object.keys(SCENES);
