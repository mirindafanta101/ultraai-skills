// Shared deterministic player. window.draw(frame) paints one frame of EP (from build.py). The look lives in style.js (STYLE).
const cv = document.getElementById('c'), X = cv.getContext('2d'), TAU = Math.PI * 2; let EP, W, H, S, B1, B2;
// UltraAI aspect framing. W x H = the picture drawn for the chosen aspect. The world (sets, people, props, cam, lamps) stays the
// native frame NW x NH. FIT = world->picture scale at zoom 1, from STYLE.views[aspect].view (world height seen at zoom 1),
// default "cover". VW x VH = the world window seen at zoom 1. Native aspect: FIT 1, NATIVE true, nothing below moves anything.
let NW, NH, FIT = 1, VW, VH, VIEW = {}, NATIVE = true; const PLACES = {};   // PLACES: story's own sets (story.json sets.<id>.code)
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = k => (k = clamp(k), k * k * (3 - 2 * k)), out3 = k => 1 - Math.pow(1 - clamp(k), 3);
const pop = (T, d = .3) => T <= 0 ? 0 : T >= d ? 1 : 1 + 2.6 * Math.pow(T / d - 1, 3) + 1.6 * Math.pow(T / d - 1, 2);
const hash = n => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
const rng = (seed = 7) => { let r = seed * 48271 % 2147483647 || 7; return () => (r = r * 16807 % 2147483647) / 2147483647; };
function rgb(c) { const n = parseInt(c.length === 4 ? c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c.slice(1, 7), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
const mix = (a, b, k) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(lerp(v, q[i], k)).toString(16).padStart(2, '0')).join(''); };
const shade = (c, k) => k < 0 ? mix(c, '#000000', -k) : mix(c, '#ffffff', k), rgba = (c, a) => `rgba(${rgb(c).join()},${a})`;
const path = (g, p, close = true) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); if (close) g.closePath(); };
const fs = (g, f, s, w) => { if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = w; g.stroke(); } };
const poly = (g, p, f, s, w = 3) => { path(g, p); fs(g, f, s, w); };
const rect = (g, x, y, w, h, f, s, lw = 3) => { g.beginPath(); g.rect(x, y, w, h); fs(g, f, s, lw); };
const rr = (g, x, y, w, h, r, f, s, lw = 3) => { g.beginPath(); g.roundRect(x, y, w, h, r); fs(g, f, s, lw); };
const oval = (g, x, y, rx, ry, f, s, lw = 3, rot = 0) => { g.beginPath(); g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU); fs(g, f, s, lw); };
const line = (g, p, s, w, cap = 'round') => { path(g, p, false); g.lineCap = cap; g.lineJoin = 'round'; g.strokeStyle = s; g.lineWidth = w; g.stroke(); };
const lg = (g, x0, y0, x1, y1, ...c) => { const q = g.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; };
const rg = (g, x, y, r0, r1, ...c) => { const q = g.createRadialGradient(x, y, r0, x, y, r1); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; };
const glow = (g, x, y, r, c, a = 1, sy = 1) => { g.save(); g.globalCompositeOperation = 'screen'; g.translate(x, y); g.scale(1, sy); g.globalAlpha *= a; g.fillStyle = rg(g, 0, 0, 0, r, c, rgba(c, .35), rgba(c, 0)); g.fillRect(-r, -r, r * 2, r * 2); g.restore(); };
const at = (g, x, y, s, rot, fn) => { g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (s !== 1) Array.isArray(s) ? g.scale(...s) : g.scale(s, s); fn(g); g.restore(); };
function text(g, s, x, y, size, c, o = {}) { g.font = `${o.w || STYLE.weight} ${size}px ${o.f || STYLE.font}`; g.textAlign = o.a || 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; if (o.max) { const m = g.measureText(s).width; if (m > o.max) { size *= o.max / m; g.font = `${o.w || STYLE.weight} ${size}px ${o.f || STYLE.font}`; } } if (o.s) { g.lineWidth = o.s; g.strokeStyle = o.sc || '#14101a'; g.strokeText(s, x, y); } g.fillStyle = c; g.fillText(s, x, y); return g.measureText(s).width; }
// two-segment limb: returns [elbow, hand]; bend = side of the joint
function ik(x0, y0, x1, y1, a, b, bend = 1) { let dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1; const m = (a + b) * .999; if (d > m) { x1 = x0 + dx * m / d; y1 = y0 + dy * m / d; dx = x1 - x0; dy = y1 - y0; d = m; } const q = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)) * bend, t = Math.atan2(dy, dx) + q; return [[x0 + Math.cos(t) * a, y0 + Math.sin(t) * a], [x1, y1]]; }
// painted-once layers. key must name everything the drawing depends on
const CACHE = new Map();
function cached(key, x, y, w, h, fn, k = 1, blur = 0) { let c = CACHE.get(key); if (!c) { const K = S * k; c = new OffscreenCanvas(Math.ceil(w * K), Math.ceil(h * K)); let q = c.getContext('2d'); q.scale(K, K); q.translate(-x, -y); fn(q); if (blur) { const d = new OffscreenCanvas(c.width, c.height), e = d.getContext('2d'); e.filter = `blur(${blur * K}px)`; e.drawImage(c, 0, 0); e.filter = 'none'; e.globalCompositeOperation = 'destination-over'; e.drawImage(c, 0, 0); c = d; } CACHE.set(key, c); } return c; }
const layer = (g, key, x, y, w, h, fn, k, blur) => g.drawImage(cached(key, x, y, w, h, fn, k, blur), x, y, w, h);
const blinkAt = (t, seed) => { const P = 3 + hash(seed) * 1.6; return (t + hash(seed + 5) * P) % P < .13; };
function actor(sh, id, t) { // state of one character now: keys, entrances, lip sync
  const c = EP.cast[id], T = t - sh.t0; let s = { ...sh.cast[id] }, prev = s, t1 = -9;
  for (const k of sh.keys || []) if (k.id === id && T >= k.at) { prev = { ...s }; s = { ...s, ...k }; t1 = k.at; if (k.to != null) { const q = clamp((T - k.at) / (k.dur || 1)); s.x = lerp(prev.x, k.to, q); s.dist = Math.abs(s.x - prev.x); s.moving = q < 1; s.face = k.face ?? Math.sign(k.to - prev.x); } }
  if (s.enter) { const q = clamp((T - (s.enter.at || 0)) / s.enter.dur); if (q < 1) { s.dist = Math.abs(s.x - s.enter.from) * q; s.x = lerp(s.enter.from, s.x, q); s.moving = true; } }
  s.x = stageX(sh, s.x);   // other aspects: wide shots may bring people closer together (see frame)
  const ln = EP.lines.find(l => l.who === id && l.lip && t >= l.t0 && t < l.t0 + l.lip.length / EP.fps);
  return { ...s, id, d: c.d, t, T, seed: c.seed, open: ln ? ln.lip[Math.floor((t - ln.t0) * EP.fps)] : 0, blink: blinkAt(t, c.seed), posePrev: prev.pose, poseK: ease((T - t1) / .2) };
}
// Camera framing for an aspect that is not native (cached per shot). z0, cx = the shot's own zoom and aim (world units).
// Face shot (z0 >= STYLE.faceZoom, default 1.5): keep the zoom, centre on the shot's first speaker who is on screen.
// Other shots: centre on everyone (incl. where keys walk them), zoom out as far as 1 to fit them, and below that bring them
// closer together around their middle (never closer than about one body), so nobody is cut. sh.follow === false: cam as written.
// z1 = zoom at the end of the shot (slow push): the fit holds until then. Returns { f, m, z, x, follow }: people x -> m + (x - m) * f, zoom z, aim x.
function frame(sh, z0, cx, z1 = z0) {
  if (sh._fr) return sh._fr;
  const ids = Object.keys(sh.cast || {}); if (NATIVE || sh.follow === false || !ids.length) return sh._fr = { f: 1, m: 0, z: z0, x: cx, follow: false };
  const P = ids.map(id => { const c = sh.cast[id], xs = [c.x, ...(sh.keys || []).filter(q => q.id === id && q.to != null).map(q => q.to)]; return { id, x: c.x, lo: Math.min(...xs), hi: Math.max(...xs), k: (c.k || 1) * (EP.cast[id]?.d?.k || 1) }; });
  const G = Math.max(1, z1 / z0), B = p => (STYLE.body || 80) * p.k + 10;
  if (z0 >= (STYLE.faceZoom || 1.5)) {   // face shot; anyone else on the window edge is moved fully in or fully out (smallest shift that keeps the speaker in)
    const who = (sh.lines || []).map(l => l.who).find(w => w && sh.cast[w]), p = P.find(p => p.id === who) || P.reduce((a, b) => Math.abs(b.x - cx) < Math.abs(a.x - cx) ? b : a), hw = VW / 2 / (z0 * G); let x = p.x;
    for (const o of P) { const lo = o.x - B(o), hi = o.x + B(o); if (o === p || hi <= x - hw || lo >= x + hw || (lo >= x - hw && hi <= x + hw)) continue; const s = [hi - (x - hw), lo - (x + hw), lo < x - hw ? lo - (x - hw) : hi - (x + hw)].filter(s => Math.abs(x + s - p.x) <= hw - B(p)).sort((a, b) => Math.abs(a) - Math.abs(b))[0]; if (s != null) x += s; }
    return sh._fr = { f: 1, m: 0, z: z0, x, follow: true };
  }
  const half = Math.max(...P.map(p => (STYLE.body || 80) * p.k)) + 40, lo = Math.min(...P.map(p => p.lo)), hi = Math.max(...P.map(p => p.hi)), m = (lo + hi) / 2, span = hi - lo;
  const zmin = Math.max(VH / (NH + 74), VW / (NW + 74)); let z = Math.max(Math.min(z0, 1), Math.min(z0, VW / G / (span + 2 * half))), f = 1;
  if (span + 2 * half > VW / G / z) { const xs = P.map(p => p.x).sort((a, b) => a - b), d = Math.min(...xs.slice(1).map((x, i) => x - xs[i]).filter(v => v > 1), 1e9); f = Math.max((VW / G / z - 2 * half) / span, Math.min(1, (half - 40) * 1.9 / d), .2); z = Math.max(zmin, Math.min(z, VW / G / (span * f + 2 * half))); }
  return sh._fr = { f, m, z, x: m, follow: true };
}
const stageX = (sh, x) => sh._fr && sh._fr.f !== 1 ? sh._fr.m + (x - sh._fr.m) * sh._fr.f : x;
const order = sh => Object.keys(sh.cast || {}).sort((a, b) => (sh.cast[a].z ?? 0) - (sh.cast[b].z ?? 0));
function rich(s) { const o = []; let m = 0; for (const p of s.split(/([*~])/)) if (p === '*') m = m ? 0 : 1; else if (p === '~') m = m ? 0 : 2; else if (p) o.push([p, m]); return o; }
// UltraAI: the user's subtitle setting (ULTRAAI_OPTIONS, through build.json "app"): its size and place; "off" draws none
function appSub(o) { const a = EP.app?.subtitles; if (!a) return o; const r = { ...o, size: o.size * ({ s: .78, m: 1, l: 1.28 }[a.size] || 1) }; if (a.position === 'top') r.y = H * .12 + r.size; else if (a.position === 'middle') r.y = H * .56; return r; }
function subtitle(g, t) {   // VIEW.sub: per-aspect y / max / size of the subtitle row
  const l = EP.lines.find(l => t >= l.s0 && t < l.s1); if (!l || EP.app?.subtitles?.on === false) return; const o = appSub({ ...STYLE.sub, ...VIEW.sub }), seg = rich(l.text); let z = o.size; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  const F = () => g.font = `${o.w || STYLE.weight} ${z}px ${o.f || STYLE.font}`; F(); let w = seg.reduce((a, s) => a + g.measureText(s[0]).width, 0); if (w > o.max) { z *= o.max / w; w = o.max; F(); }
  const k = o.pop ? lerp(.8, 1, out3((t - l.s0) / .1)) : 1; g.save(); g.globalAlpha = o.fade ? clamp((t - l.s0) / o.fade + .15) : 1; g.translate(W / 2 + (o.dx || 0), o.y); g.scale(k, k); const tint = l.who && EP.cast[l.who]?.sub || o.fill;
  for (const pass of [0, 1]) { let x = -w / 2; for (const [s, m] of seg) { const n = g.measureText(s).width; if (!pass) { if (o.shadow) { g.shadowColor = o.shadow; g.shadowBlur = 8 * S; g.shadowOffsetY = 2 * S; } g.lineWidth = o.stroke; g.strokeStyle = o.sc; g.strokeText(s, x, 0); g.shadowColor = 'transparent'; g.shadowOffsetY = 0; } else { g.fillStyle = [tint, o.gold, o.red][m]; g.fillText(s, x, 0); } x += n; } } g.restore();
}
async function init(ep) {
  EP = ep; S = EP.scale; [W, H] = EP.size; [NW, NH] = EP.native || EP.size; NATIVE = W === NW && H === NH;
  VIEW = (!NATIVE && STYLE.views?.[EP.aspect]) || {}; FIT = NATIVE ? 1 : VIEW.view ? H / VIEW.view : Math.max(W / NW, H / NH); VW = W / FIT; VH = H / FIT;
  cv.width = W * S; cv.height = H * S; B1 = new OffscreenCanvas(cv.width, cv.height); B2 = new OffscreenCanvas(cv.width, cv.height);
  for (const c of Object.values(EP.cast)) c.d = { ...STYLE.base, ...c.design };
  await Promise.all(STYLE.fonts.map(f => document.fonts.load(f, 'กAa1๑')));
  // story's own places: the file calls place({ paint(g, o) {...}, lamps }) or place((g, o) => {...}); it runs here, in this page only
  for (const [k, v] of Object.entries(EP.sets || {})) if (v.src) { new Function('place', v.src)(p => PLACES[k] = typeof p === 'function' ? { paint: p } : p); if (typeof PLACES[k]?.paint !== 'function') throw new Error(`place '${k}' (${v.code}): call place({ paint(g, o) { ... } })`); }
  for (const [k, v] of Object.entries(EP.sets || {})) if (v.image) { const i = new Image(); i.src = v.image; await i.decode(); v.img = i; }
  return true;
}
// set images fill the native world (NW x NH), the camera frames them like painted sets
const cover = (g, im, w = NW, h = NH, m = 40) => { const k = Math.max((w + m * 2) / im.width, (h + m * 2) / im.height); g.drawImage(im, (w - im.width * k) / 2, (h - im.height * k) / 2, im.width * k, im.height * k); };
function paint(c, i, t) { const g = c.getContext('2d'), sh = EP.shots[i], T = t - sh.t0; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none'; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.setTransform(S, 0, 0, S, 0, 0); g.save(); if (sh.shake) { const a = sh.shake * Math.exp(-Math.max(0, T - (sh.shakeAt || 0)) * 3.2) * (T >= (sh.shakeAt || 0) ? 12 : 0); g.translate(Math.sin(t * 71) * a, Math.cos(t * 59) * a); } STYLE.scene(g, sh, T, T / sh.dur, t); g.restore(); }
function draw(f) {
  const t = f / EP.fps, g = X, n = EP.shots.length; let i = EP.shots.findLastIndex(s => t >= s.t0 - 1e-6); if (i < 0) i = 0; const sh = EP.shots[i], T = t - sh.t0, left = sh.dur - T, nx = EP.shots[i + 1], tr = s => s.trans || STYLE.trans, D = s => s.transDur || { fade: .35, black: .3, whip: .16, cut: 0, white: .22 }[tr(s)];
  paint(cv, i, t); g.setTransform(1, 0, 0, 1, 0, 0);
  if (i && tr(sh) === 'fade' && T < D(sh)) { paint(B1, i - 1, t); g.globalAlpha = 1 - ease(T / D(sh)); g.drawImage(B1, 0, 0); g.globalAlpha = 1; }
  if (i && tr(sh) === 'white' && T < D(sh)) { g.fillStyle = `rgba(255,255,255,${.9 * (1 - T / D(sh))})`; g.fillRect(0, 0, cv.width, cv.height); }
  let k = 0; if (i && tr(sh) === 'black') k = 1 - T / D(sh); if (nx && tr(nx) === 'black') k = Math.max(k, 1 - left / D(nx)); if (k > 0) { g.fillStyle = `rgba(0,0,0,${clamp(k)})`; g.fillRect(0, 0, cv.width, cv.height); }
  let w = 0; if (i && tr(sh) === 'whip') w = 1 - T / D(sh); if (nx && tr(nx) === 'whip') w = Math.max(w, 1 - left / D(nx)); if (w > 0) { const b = B1.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 1; b.drawImage(cv, 0, 0); const R = w * w * cv.width * .17, m = 18, dir = i % 2 ? 1 : -1; for (let j = 0; j < m; j++) { g.globalAlpha = 1 / (j + 1); const x = dir * R * (j / (m - 1) - .5) * 2; g.drawImage(B1, x, 0); if (x > 0) g.drawImage(B1, x - cv.width, 0); else if (x < 0) g.drawImage(B1, x + cv.width, 0); } g.globalAlpha = 1; }
  g.setTransform(S, 0, 0, S, 0, 0); g.save(); STYLE.over(g, sh, T, t); g.restore(); subtitle(g, t);
}
