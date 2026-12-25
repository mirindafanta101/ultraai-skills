// Deterministic stage: window.draw(frame) paints one frame of window.EP (built by build.py)
// World space is always the 1280x720 painted set (sets paint x -40..1320, y -40..760; feet near y 545-590).
// The frame is EP.W x EP.H (16:9 1280x720, 9:16 720x1280, 1:1 960x960, 4:5 864x1080). 16:9 draws exactly as the original.
// Other aspects: a camera of scale U*zoom (U = min(W,H)/720, x1.25 when tall) looks at the same world point; the set is
// continued above and below for tall frames; the cast of a wide shot is drawn closer together when the frame is too narrow,
// a close shot keeps the speaker's head in frame; HUD, labels, insets, names and subtitles are laid out for the frame.
const cv = document.getElementById('c'), X = cv.getContext('2d'); let EP, W, H, S, U = 1, NAT = true, CAM16 = true, TALL = false, Y0 = -40, Y1 = 760, AW = 1280, AH = 720, BG = {}, GH;
const ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const pop = k => k <= 0 ? 0 : k >= .4 ? 1 : 1 + 2.2 * Math.pow(k / .4 - 1, 3) + 1.2 * Math.pow(k / .4 - 1, 2); // back-out: peaks ~1.08
const COL = { white: '#f4f3ff', cream: '#f6dcae', gold: '#ffa51f', red: '#ff6257', green: '#2fe3a7', blue: '#9ab8ff', lilac: '#c9d2ff', pink: '#ff9fc4' };
const col = c => COL[c] || c || COL.white;
const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const SIZES = { '16:9': [1280, 720], '9:16': [720, 1280], '1:1': [960, 960], '4:5': [864, 1080] };
function blink(t, seed) { const P = 3.1 + hash(seed) * 1.4, u = (t + hash(seed + 5) * P) % P; return u < .13 ? 1 - Math.abs(u - .065) / .065 * .4 : 0; }
function design(id) { return EP.cast[id].d; }
const loadScript = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('cannot load ' + src)); document.head.append(s); });
async function init(ep) {
  EP = ep; S = EP.scale; const asp = EP.aspect || '16:9'; [W, H] = SIZES[asp] || SIZES['16:9']; [AW, AH] = SIZES[EP.authored] || SIZES['16:9'];
  CAM16 = asp === '16:9'; NAT = CAM16 && AW === W && AH === H; TALL = H / W > 1.4; U = CAM16 ? 1 : Math.min(W, H) / 720 * (TALL ? 1.25 : 1);
  if (!CAM16) { Y0 = -300; Y1 = 1020; }
  cv.width = W * S; cv.height = H * S; GH = new OffscreenCanvas(W * S, H * S);
  for (const c of Object.values(EP.cast)) c.d = { ...BASE, ...(c.ghost ? GHOST : {}), ...c.design };
  await Promise.all(['900 40px Kanit', '800 40px Kanit', '600 20px Kanit', '400 30px Bebas'].map(f => document.fonts.load(f, 'กAa1')));
  const used = new Set(EP.shots.map(s => s.set));
  for (const n of used) { const code = EP.sets?.[n]?.code; if (code) { window.place = def => { SETS[n] = def; }; await loadScript(code); if (!SETS[n]) throw new Error(`${code} did not call place({...})`); } }
  for (const n of used) {
    const im = EP.sets?.[n]?.image; if (!im && !SETS[n]) throw new Error(`unknown set '${n}': use a ready-made set or add "sets": {"${n}": {"code": "places/${n}.js"}}`);
    const K = 3, c = new OffscreenCanvas(1360 * K, (Y1 - Y0) * K), g = c.getContext('2d'); g.scale(K, K); g.translate(40, -Y0);
    if (im) { const i = new Image(); i.src = im; await i.decode(); const k = Math.max(1360 / i.width, 800 / i.height); g.drawImage(i, (1280 - i.width * k) / 2, (720 - i.height * k) / 2, i.width * k, i.height * k); } else { if (EP.sets?.[n]?.code) _r = 97; SETS[n].back(g, { top: Y0, bottom: Y1, W, H, aspect: asp }); }
    BG[n] = CAM16 ? c : extend(c, K);
  }
  return true;
}
// tall frames see past the painted rows: continue the top and bottom rows of the set and darken them (painted pixels stay on top)
function extend(c, K) {
  const E = new OffscreenCanvas(c.width, c.height), e = E.getContext('2d'), top = (-40 - Y0) * K, bot = (760 - Y0) * K;
  e.drawImage(c, 0, top + K, c.width, K, 0, 0, c.width, top + K); e.drawImage(c, 0, bot - 2 * K, c.width, K, 0, bot - K, c.width, c.height - bot + K);
  e.setTransform(K, 0, 0, K, 40 * K, -Y0 * K);
  let q = e.createLinearGradient(0, -40, 0, Y0); q.addColorStop(0, 'rgba(6,4,16,.2)'); q.addColorStop(1, 'rgba(6,4,16,.8)'); e.fillStyle = q; e.fillRect(-40, Y0, 1360, -40 - Y0 + 1);
  q = e.createLinearGradient(0, 760, 0, Y1); q.addColorStop(0, 'rgba(6,4,16,.15)'); q.addColorStop(1, 'rgba(6,4,16,.75)'); e.fillStyle = q; e.fillRect(-40, 759, 1360, Y1 - 759);
  e.setTransform(1, 0, 0, 1, 0, 0); e.drawImage(c, 0, 0); return E;
}
const GHOST = { ghost: true, ink: '#0b5b4b', skin: '#aef2d8', top: '#aef2d8', bottom: '#17a37c', shX: -27, poseH: 124, armLen: .93, taper: 1.06, belly: .45, dome: 24, bottomKind: 'shorts', outfit: 'bare', shoe: 'bare', hair: 'ghost', hairCol: '#0f6a55', wrap: '#dcfaee', wrapLine: '#25a583', wrapArms: true, headband: -.1, moustache: true, mouthV: .7, nose: true, sash: true, belt: '#dcfaee', brow: 1.9, browCol: '#0b5b4b', eyeWhite: '#e9fff7', eyeRy: .8, mouthIn: '#0f6a55', tongue: '#49c9a2', teeth: '#eafff7', hw: 42, hh: 49, torsoH: 90, legH: 158, tw: 56, arm: 23, leg: 27, handR: 16, eye: .2, browGap: -.09, browLen: .23, float: 48, footL: 44 };
function castState(sh, id, t) { // keyframed state inside a shot
  const b = sh.cast[id], tt = t - sh.t0; let cur = { ...b }, prev = null, at = -9;
  for (const k of sh.keys || []) if (k.id === id && tt >= k.at) { prev = { ...cur }; cur = { ...cur, ...k }; at = k.at; if (k.to != null) { const d = k.dur || 1, q = clamp((tt - k.at) / d); cur.x = lerp(prev.x, k.to, q); cur.moving = q < 1; cur.dist = Math.abs(cur.x - prev.x); cur.face = cur.face ?? Math.sign(k.to - prev.x); } }
  cur.posePrev = prev ? prev.pose : cur.pose; cur.poseT = ease((tt - at) / .22); if (b.enter) { const q = clamp(tt / b.enter.dur); if (q < 1) { cur.x = lerp(b.enter.from, b.x, q); cur.moving = true; cur.dist = Math.abs(cur.x - b.enter.from); } } return cur;
}
// ---- framing for frames other than 16:9 (computed once per shot)
const REACH = new Set(['point', 'accuse', 'reach', 'reach_keys', 'grab', 'fight']);
function extent(sh, id) { // world half widths behind/in front, head box, of one character in this shot
  const c = EP.cast[id], d = c.d, b = sh.cast[id], k = (b.k || 1) * (c.k || 1), poses = [b.pose, ...(sh.keys || []).filter(q => q.id === id && q.pose).map(q => q.pose)];
  const body = (d.tw * .5 + 34) * k, fwd = poses.some(p => REACH.has(p)) ? Math.max(body, (d.poseH || d.torsoH) * .95 * k) : body;
  return { back: body, fwd, face: b.face || 1, k, head: (d.hw * 1.3 + 8) * k, headY: (d.legH + d.torsoH + d.hh - 5 + (d.float || 0)) * k, headH: d.hh * 1.45 * k };
}
function framing(sh) {
  if (sh._fr) return sh._fr; const [z0, cx0] = sh.cam, z = Math.max(z0, .95), Vw = W / (U * z), m = 18, a = cx0 - 640 / z, b = cx0 + 640 / z, ids = Object.keys(sh.cast);
  const xs = id => [sh.cast[id].x, ...(sh.keys || []).filter(k => k.id === id && k.to != null).map(k => k.to)];
  const fr = sh._fr = { q: 1, mid: cx0, sm: 1, lo: -1e9, hi: 1e9, aim: 0, keepY: Math.max(-1e9, ...(sh.rings || []).map(r => r.y + 30)) };
  if (CAM16 || !ids.length) return fr;
  const box = (id, X) => { const e = extent(sh, id), x = xs(id).map(X); return [Math.min(...x) - (e.face > 0 ? e.back : e.fwd), Math.max(...x) + (e.face > 0 ? e.fwd : e.back)]; };
  if (z0 < 1.6) { // wide, medium, two-shot: everyone the 16:9 view shows stays in frame
    const subj = ids.filter(id => sh.cast[id].x >= a - 20 && sh.cast[id].x <= b + 20); if (!subj.length) return fr;
    const all = subj.flatMap(xs), lo = Math.min(...all), hi = Math.max(...all); fr.mid = (lo + hi) / 2;
    const ext = q => { const X = x => fr.mid + (x - fr.mid) * q, bs = subj.map(id => box(id, X)); return [Math.min(...bs.map(v => v[0])), Math.max(...bs.map(v => v[1]))]; };
    let [L, R] = ext(1);
    if (R - L > Vw - 2 * m && hi > lo) {
      const srt = [...subj].sort((p, q) => sh.cast[p].x - sh.cast[q].x); let qmin = .45;
      for (let i = 1; i < srt.length; i++) { const A = extent(sh, srt[i - 1]), B = extent(sh, srt[i]), dx = sh.cast[srt[i]].x - sh.cast[srt[i - 1]].x; if (dx > 1) qmin = Math.max(qmin, (A.back + B.back) * .8 / dx); }
      const bodies = (R - L) - (hi - lo); fr.q = clamp(Math.max(qmin, (Vw - 2 * m - bodies) / (hi - lo)), 0, 1); [L, R] = ext(fr.q);
      if (R - L > Vw - 2 * m) fr.sm = Math.max(.8, (Vw - 2 * m) / (R - L));
    }
    const hw = Vw / fr.sm / 2; fr.lo = R - hw + m; fr.hi = L + hw - m; fr.aim = (L + R) / 2 - cx0; // wide: the group is centred, the pan kept
  } else { // close shot: the speaker (or the one nearest the aim) keeps the whole head in frame
    const ln = EP.lines.find(l => l.who && sh.cast[l.who] && l.t0 >= sh.t0 - .05 && l.t0 < sh.t0 + sh.dur);
    const id = ln ? ln.who : ids.reduce((p, q) => Math.abs(sh.cast[q].x - cx0) < Math.abs(sh.cast[p].x - cx0) ? q : p), e = extent(sh, id), x = sh.cast[id].x + 4 * e.face * e.k;
    const hw = Vw / 2; fr.lo = x + e.head - hw + m; fr.hi = x - e.head + hw - m; fr.keepY = Math.max(fr.keepY, (sh.cast[id].y ?? 545) - e.headY + e.headH * .75);
    for (const o of ids) { if (o === id) continue; const f = extent(sh, o), ox = sh.cast[o].x + 4 * f.face * f.k, oL = ox - f.head, oR = ox + f.head, c = clamp(cx0, fr.lo, fr.hi); // nobody else's face cut in half by the edge
      if (oR < c - hw || oL > c + hw || (oL >= c - hw && oR <= c + hw)) continue;
      let lo = Math.max(fr.lo, oR - hw + m), hi = Math.min(fr.hi, oL + hw - m); if (lo <= hi) { fr.lo = lo; fr.hi = hi; continue; }
      if (ox < x) { lo = Math.max(fr.lo, oR + hw + 4); if (lo <= fr.hi) fr.lo = lo; } else { hi = Math.min(fr.hi, oL - hw - 4); if (hi >= fr.lo) fr.hi = hi; } }
  }
  return fr;
}
const MX = (sh, x) => { const f = framing(sh); return f.mid + (x - f.mid) * f.q; };
function view(sh, t) { // camera of the frame at time t: {s: screen px per world px, cx, cy}
  const u = clamp((t - sh.t0) / sh.dur), T = t - sh.t0;
  const [z0, cx0, cy0, z1 = z0 * (1 + .021 * sh.dur), cx1 = cx0, cy1 = cy0] = sh.cam; let z = lerp(z0, z1, u), cx = lerp(cx0, cx1, u), cy = lerp(cy0, cy1, u);
  if (CAM16) {
    z = Math.max(z, .95); cx = clamp(cx, W / 2 / z - 32, W + 32 - W / 2 / z); cy = clamp(cy, H / 2 / z - 32, H + 32 - H / 2 / z); // never show past the painted edge
    if (sh.shake) { const a = sh.shake * Math.exp(-T * 3.2) * 9; cx += Math.sin(t * 71) * a / z; cy += Math.cos(t * 59) * a / z; }
    return { s: z, cx, cy };
  }
  const f = framing(sh), s = U * Math.max(z, .95) * f.sm, hw = W / 2 / s, hh = H / 2 / s;
  cx += f.aim; cx = f.lo <= f.hi ? clamp(cx, f.lo, f.hi) : (f.lo + f.hi) / 2; cx = hw >= 672 ? 640 : clamp(cx, -32 + hw, 1312 - hw); cy = Math.max(cy, f.keepY - (subTop() - 16 * U - H / 2) / s); cy = clamp(cy, Y0 + 8 + hh, Y1 - 8 - hh); // chin and rings above the subtitles
  if (sh.shake) { const a = sh.shake * Math.exp(-T * 3.2) * 9 * U; cx += Math.sin(t * 71) * a / s; cy += Math.cos(t * 59) * a / s; }
  return { s, cx, cy };
}
function drawChar(g, sh, id, t, simple) {
  const c = EP.cast[id], d = c.d, s = castState(sh, id, t), seed = c.seed; const ln = EP.lines.find(l => l.who === id && l.lip && t >= l.t0 && t < l.t0 + l.lip.length / EP.fps);
  const q0 = simple || CAM16 ? 1 : framing(sh).q, x = q0 === 1 && (simple || CAM16) ? s.x : MX(sh, s.x);
  const st = { ...s, t, seed, open: ln ? ln.lip[Math.floor((t - ln.t0) * EP.fps)] : 0, blink: blink(t, seed), walk: s.moving ? s.dist * q0 / (d.legH * 1.28) : null };
  const y = s.y ?? 545, k = (s.k || 1) * (c.k || 1);
  const put = q => { q.save(); q.translate(x, y - (d.float || 0) + (d.ghost ? Math.sin(t * 1.7 + seed) * 4 : 0)); q.scale((s.face || 1) * k, k); puppet(q, d, st); q.restore(); };
  if (!simple) { g.save(); g.globalAlpha = d.ghost ? .3 : .42; g.fillStyle = d.ghost ? '#78a596' : SETS[sh.set]?.shadow || '#0a0610'; g.beginPath(); g.ellipse(x + (d.ghost ? 0 : 12), y - 1, d.ghost ? 82 : d.tw * 1.25 * k, 13, 0, 0, TAU); g.fill(); g.restore(); }
  if (!d.ghost) return put(g);
  const q = GH.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, GH.width, GH.height); q.setTransform(g.getTransform()); put(q);
  q.globalCompositeOperation = 'destination-out'; const a = q.createLinearGradient(0, y - 165, 0, y - 45); a.addColorStop(0, 'transparent'); a.addColorStop(1, 'rgba(0,0,0,.86)'); q.fillStyle = a; q.fillRect(x - 220, y - 165, 440, 200);
  const z = Math.hypot(g.getTransform().a, g.getTransform().b); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = .95; g.shadowColor = '#22e0a0'; g.shadowBlur = 13 * z; g.drawImage(GH, 0, 0); g.restore();
}
function text(g, s, x, y, size, c, o = {}) { g.font = `${o.w || 900} ${size}px ${o.f || 'Kanit'}`; g.textAlign = o.a || 'center'; g.lineJoin = 'round'; if (o.s) { g.lineWidth = o.s; g.strokeStyle = o.sc || '#12122b'; g.strokeText(s, x, y); } g.fillStyle = c; g.fillText(s, x, y); return g.measureText(s).width; }
// ---- layout of screen overlays for frames other than the story's own 16:9 (once per shot and item)
const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
function keepOut(sh, at, bodies) { // HUD, subtitle rows and every face (and body, head to hips) on screen at time `at` of the shot
  const r = [...(sh.hud ? hudLayout(X, sh.hud).rects : []), { x: 0, y: subTop(), w: W, h: H }], t = sh.t0 + at, v = view(sh, t);
  for (const id of Object.keys(sh.cast)) { const e = extent(sh, id), s = castState(sh, id, t), x = (CAM16 ? s.x : MX(sh, s.x)) + 4 * (s.face || 1) * e.k, y = (s.y ?? 545) - e.headY, px = W / 2 + (x - v.cx) * v.s, py = H / 2 + (y - v.cy) * v.s, hw = e.head * v.s, hh = e.headH * v.s; r.push({ x: px - hw, y: py - hh, w: hw * 2, h: hh * 2 }); if (bodies) { const f = s.face || 1, bk = e.back * .8 * v.s, fw = Math.max(e.back * .8, e.fwd) * v.s, x0 = f > 0 ? px - bk : px - fw; r.push({ x: x0, y: py - hh * .5, w: bk + fw, h: e.headY * v.s + hh * .5 }); } } // UltraAI: the body box runs head to feet and as far as a pointing arm, on the side the character faces
  return r;
}
function spot(sh, item, w, h, x, y, strict, bodiesOnly) { // nearest free spot for a w x h box centred near (x,y), inside the frame
  const m = 14 * U, safe = r => r.x >= m && r.y >= m && r.x + r.w <= W - m && r.y + r.h <= H - m;
  const taken = (sh._placed ||= []), st = 10 * U; let best = null, bd = 1e18;
  const want = { x: clamp(x - w / 2, m, Math.max(m, W - m - w)), y: clamp(y - h / 2, m, Math.max(m, H - m - h)) };
  for (const bodies of bodiesOnly ? [true] : [true, false]) { const ko = keepOut(sh, Math.max(0, item.at ?? .4) + .3, bodies);
    for (let dy = -H; dy <= H; dy += st) for (let dx = -W; dx <= W; dx += st) {
      const r = { x: want.x + dx, y: want.y + dy, w, h }, dd = dx * dx + dy * dy * 1.3; if (dd >= bd || !safe(r)) continue;
      if (ko.some(k => hit(r, k)) || taken.some(k => hit(r, k))) continue; best = r; bd = dd;
    }
    if (best) break; }
  if (!best && strict) return null; const r = best || { ...want, w, h }; taken.push(r); return { x: r.x + w / 2, y: r.y + h / 2 };
}
const mapPt = (x, y) => [x * W / AW, y * H / AH];
function layout(g, sh) { // every overlay of the shot at once, insets first, then labels and names by time: the same in stills and video
  sh._laid = true; const at = v => v.at ?? .4;
  for (const n of sh.insets || []) n._p = spot(sh, n, 86 * U * 2 + 8 * U, 86 * U * 2 + 8 * U, ...mapPt(n.x, n.y));
  const items = [...(sh.labels || []).map(l => ['l', l]), ...(sh.names || []).map(n => ['n', n])].sort((a, b) => at(a[1]) - at(b[1]));
  for (const [kind, l] of items) {
    if (kind === 'l') { const rows = l.text.split('\n'); let sz = (l.size || 48) * U; g.font = `900 ${sz}px Kanit`; let w = Math.max(...rows.map(r => g.measureText(r).width)) + sz * .66; const f = Math.min(1, (W - 40 * U) / (w * (l.slam ? 1.08 : 1))); sz *= f; w *= f; const h = l.slam ? sz * 1.15 : rows.length * sz * 1.17 + sz * .56; // a smaller label before one over a face
      // UltraAI: first a smaller label clear of every body and arm, only then one that may cover a body (never a face, as before)
      pass: for (const clear of [true, false]) for (const k of clear ? [1, .82, .68, .56, .46] : [1, .82, .68]) { const p = spot(sh, l, (w + 8 * U) * k, (h + 8 * U) * k, ...mapPt(l.x, l.y), clear || k > .7, clear); if (p) { l._p = { sz: sz * k, ...p }; break pass; } } }
    else { g.font = `900 ${46 * U}px Kanit`; const a = g.measureText(l.name).width; g.font = `800 ${24 * U}px Kanit`; const w = Math.max(a, g.measureText(l.sub || '').width) + 12 * U, h = 82 * U, [mx, my] = mapPt(l.x, l.y), p = spot(sh, l, w, h, mx + w / 2, my + h / 2 - 40 * U); l._p = { x: p.x - w / 2 + 6 * U, y: p.y - h / 2 + 40 * U }; }
  }
}
function label(g, l, t, sh) {
  const k = pop(t - l.at); if (k <= 0 || (l.end && t > l.end)) return; const rows = l.text.split('\n');
  if (NAT) {
    const sz = l.size || 48;
    if (l.slam) { const q = clamp((t - l.at) / .13); g.save(); g.translate(l.x, l.y); g.rotate((l.rot ?? -4) * Math.PI / 180); g.scale(2.1 - 1.1 * q, 2.1 - 1.1 * q); g.globalAlpha = q; text(g, l.text, 0, sz * .33, sz, col(l.color), { s: sz * .13 }); g.restore(); return; } g.font = `900 ${sz}px Kanit`; const w = Math.max(...rows.map(r => g.measureText(r).width)) + sz * .66, h = rows.length * sz * 1.17 + sz * .56, c = col(l.color);
    g.save(); g.translate(l.x, l.y); g.rotate((l.rot ?? -1.6) * Math.PI / 180); g.scale(k, k); g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, sz * .27); g.fillStyle = 'rgba(9,9,21,.95)'; g.fill(); g.strokeStyle = c; g.lineWidth = 4.6; g.stroke();
    rows.forEach((r, i) => text(g, r, 0, (i - (rows.length - 1) / 2) * sz * 1.17 + sz * .33, sz, l.fill ? c : '#fdf4e0')); g.restore(); return;
  }
  const { sz, x, y } = l._p;
  if (l.slam) { const q = clamp((t - l.at) / .13); g.save(); g.translate(x, y); g.rotate((l.rot ?? -4) * Math.PI / 180); g.scale(2.1 - 1.1 * q, 2.1 - 1.1 * q); g.globalAlpha = q; text(g, l.text, 0, sz * .33, sz, col(l.color), { s: sz * .13 }); g.restore(); return; } g.font = `900 ${sz}px Kanit`; const w = Math.max(...rows.map(r => g.measureText(r).width)) + sz * .66, h = rows.length * sz * 1.17 + sz * .56, c = col(l.color);
  g.save(); g.translate(x, y); g.rotate((l.rot ?? -1.6) * Math.PI / 180); g.scale(k, k); g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, sz * .27); g.fillStyle = 'rgba(9,9,21,.95)'; g.fill(); g.strokeStyle = c; g.lineWidth = 4.6 * U; g.stroke();
  rows.forEach((r, i) => text(g, r, 0, (i - (rows.length - 1) / 2) * sz * 1.17 + sz * .33, sz, l.fill ? c : '#fdf4e0')); g.restore();
}
function inset(g, n, t, sh) { const k = pop(t - n.at); if (k <= 0) return; const r = 86 * U, c = col(n.color); let x = n.x, y = n.y; if (!NAT) ({ x, y } = n._p);
  g.save(); g.translate(x, y); g.scale(k, k); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fillStyle = '#070817'; g.fill(); g.save(); g.clip();
  const off = n.off || [0, 0]; g.translate(off[0] * U, off[1] * U); g.scale((n.zoom || .5) * U, (n.zoom || .5) * U); drawChar(g, { ...sh, cast: { [n.id]: { x: 0, y: 300, ...n.st } }, keys: [] }, n.id, t, true); g.restore(); g.rotate(t * .12); g.setLineDash([16 * U, 9 * U]); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.strokeStyle = c; g.lineWidth = 5 * U; g.stroke(); g.restore(); }
function names(g, n, T, sh) { const k = pop(T - n.at); if (k <= 0) return; let x = n.x, y = n.y;
  if (!NAT) ({ x, y } = n._p);
  g.save(); g.translate(x, y); g.scale(k, k); text(g, n.name, 0, 0, 46 * U, col(n.color), { a: 'left', s: 9 * U }); text(g, n.sub, 2 * U, 34 * U, 24 * U, '#fff', { a: 'left', s: 7 * U, w: 800 }); g.restore(); }
function hud(g, h) {
  if (!CAM16) return hudLayout(g, h).draw();
  const f = '800 28px Kanit'; g.font = f; const a = g.measureText(h.place).width; g.font = '800 28px Kanit'; const m = /^(.*?)\s*([\d:]+)$/.exec(h.time) || [0, h.time, '']; const b = m[1] ? g.measureText(m[1]).width + 7 : 0; g.font = '400 33px Bebas'; const c = g.measureText(m[2]).width * .83, w = 20 + a + 15 + 13 + b + c + 21;
  g.beginPath(); g.roundRect(35, 30, w, 56, 11); g.fillStyle = 'rgba(9,10,24,.93)'; g.fill(); text(g, h.place, 54, 67, 28, '#fdf3dc', { a: 'left', w: 800 }); g.fillStyle = COL.gold; g.fillRect(54 + a + 13, 43, 3, 30); text(g, m[1], 54 + a + 28, 67, 28, COL.gold, { a: 'left', w: 800 }); g.save(); g.translate(54 + a + 28 + b, 69); g.scale(.83, 1); text(g, m[2], 0, 0, 33, COL.gold, { a: 'left', w: 400, f: 'Bebas' }); g.restore();
  if (h.tag) { g.font = f; const q = g.measureText(h.tag).width + 38; g.beginPath(); g.roundRect(1245 - q, 30, q, 54, 10); g.fillStyle = 'rgba(9,10,24,.93)'; g.fill(); g.strokeStyle = COL.gold; g.lineWidth = 3.4; g.stroke(); text(g, h.tag, 1245 - q / 2, 67, 28, COL.gold, { w: 800 }); } }
// place/time card top left (below the phone's top bar when tall), the tag beside it if it fits, else below it
function hudLayout(g, h) {
  const x0 = 35 * U, y0 = (TALL ? 90 : 30) * U, place = String(h.place || ''), time = String(h.time || ''), m = /^(.*?)\s*([\d:]+)$/.exec(time) || [0, time, ''];
  const meas = k => { g.font = `800 ${28 * k}px Kanit`; const a = g.measureText(place).width, b = m[1] ? g.measureText(m[1]).width + 7 * k : 0; g.font = `400 ${33 * k}px Bebas`; const c = g.measureText(m[2]).width * .83; return { a, b, c, w: 20 * k + a + (time ? 28 * k + b + c : 0) + 21 * k }; };
  let k = U, M = meas(k); if (M.w > W - 2 * x0) { k *= (W - 2 * x0) / M.w; M = meas(k); }
  g.font = `800 ${28 * k}px Kanit`; const tq = h.tag ? g.measureText(h.tag).width + 38 * k : 0, side = h.tag && x0 + M.w + 14 * U + tq <= W - x0;
  const card = { x: x0, y: y0, w: M.w, h: 56 * k }, tag = h.tag ? (side ? { x: W - x0 - tq, y: y0, w: tq, h: 54 * k } : { x: x0, y: y0 + 66 * k, w: tq, h: 54 * k }) : null;
  return { rects: tag ? [card, tag] : [card], draw() {
    const { a, b } = M, px = x0 + 19 * k; g.beginPath(); g.roundRect(card.x, card.y, card.w, card.h, 11 * k); g.fillStyle = 'rgba(9,10,24,.93)'; g.fill(); text(g, place, px, y0 + 37 * k, 28 * k, '#fdf3dc', { a: 'left', w: 800 });
    if (time) { g.fillStyle = COL.gold; g.fillRect(px + a + 13 * k, y0 + 13 * k, 3 * k, 30 * k); text(g, m[1], px + a + 28 * k, y0 + 37 * k, 28 * k, COL.gold, { a: 'left', w: 800 }); g.save(); g.translate(px + a + 28 * k + b, y0 + 39 * k); g.scale(.83, 1); text(g, m[2], 0, 0, 33 * k, COL.gold, { a: 'left', w: 400, f: 'Bebas' }); g.restore(); }
    if (tag) { g.beginPath(); g.roundRect(tag.x, tag.y, tag.w, tag.h, 10 * k); g.fillStyle = 'rgba(9,10,24,.93)'; g.fill(); g.strokeStyle = COL.gold; g.lineWidth = 3.4 * k; g.stroke(); text(g, h.tag, tag.x + tag.w / 2, tag.y + 37 * k, 28 * k, COL.gold, { w: 800 }); }
  } };
}
// subtitles for other frames: bottom row at subBase(), up to two rows split between Thai words, the speaker's name above
const subBase = () => TALL ? H * .85 : H - 46 * U, subTop = () => subBase() - 41 * U * 2.3 - 50 * U;
const SEG = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
function subRows(g, s, sz, max) {
  g.font = `900 ${sz}px Kanit`; if (g.measureText(s).width <= max) return [s];
  const parts = SEG ? [...SEG.segment(s)].map(p => p.segment) : [...s]; let best = [s], bw = 1e9, acc = '';
  for (let i = 1; i < parts.length; i++) { acc += parts[i - 1]; if (/^[ัิ-ฺ็-๎]/.test(parts[i])) continue; const a = acc.trim(), b = parts.slice(i).join('').trim(); if (!a || !b) continue; const w = Math.max(g.measureText(a).width, g.measureText(b).width) + (/\s$/.test(acc) ? 0 : 1); if (w < bw) { bw = w; best = [a, b]; } }
  return best;
}
// UltraAI: the user's subtitle setting (ULTRAAI_OPTIONS, through build.json "app"): size k, and a row base for top/middle
const APPSUB = () => EP.app?.subtitles || null, SUBK = () => ({ s: .78, m: 1, l: 1.28 }[APPSUB()?.size] || 1);
function subtitle(g, l) {
  const c = l.who ? col(EP.cast[l.who]?.sub) : COL.white, A = APPSUB();
  if (A?.on === false) return;
  if (CAM16 && !A?.size && !A?.position) { if (l.who && !l.thought) text(g, EP.cast[l.who].name, 640, 624, 22.5, c, { s: 7, w: 800 }); text(g, l.text, 640, 674, 41, c, { s: 9 }); return; }
  if (!l._sub) { const max = W - 60 * U; let sz = 41 * U * SUBK(), rows = subRows(g, l.text, sz, max); g.font = `900 ${sz}px Kanit`; const w = Math.max(...rows.map(r => g.measureText(r).width)); if (w > max) { sz *= max / w; } l._sub = { sz, rows }; }
  const { sz, rows } = l._sub, yb = A?.position === 'top' ? H * .1 + 80 * U + (rows.length - 1) * sz * 1.18 + sz : A?.position === 'middle' ? H * .6 : subBase(), lh = sz * 1.18, y1 = yb - (rows.length - 1) * lh;
  if (l.who && !l.thought) text(g, EP.cast[l.who].name, W / 2, y1 - 50 * U * sz / (41 * U), 22.5 * U, c, { s: 7 * U, w: 800 });
  rows.forEach((r, i) => text(g, r, W / 2, y1 + i * lh, sz, c, { s: 9 * U }));
}
function draw(f) {
  const t = f / EP.fps, g = X, sh = EP.shots.findLast(s => t >= s.t0 - 1e-6) || EP.shots[0], u = clamp((t - sh.t0) / sh.dur), T = t - sh.t0;
  const { s: z, cx, cy } = view(sh, t), mx = x => CAM16 ? x : MX(sh, x);
  const cam = q => { q.setTransform(S, 0, 0, S, 0, 0); q.translate(W / 2, H / 2); q.scale(z, z); q.translate(-cx, -cy); };
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height); cam(g); const set = SETS[sh.set] || {}, blur = sh.blur ?? 0;
  if (blur) g.filter = `blur(${blur * S}px)`; g.drawImage(BG[sh.set], -40, Y0, 1360, Y1 - Y0); set.live?.(g, { t, ...EP.setText }); for (const p of sh.props || []) set.props[p](g); g.filter = 'none';
  if (sh.dim) { g.setTransform(S, 0, 0, S, 0, 0); const q = g.createLinearGradient(0, 0, W, 0); q.addColorStop(0, `rgba(5,5,18,${sh.dim})`); q.addColorStop(1, `rgba(5,5,18,${sh.dim * .12})`); g.fillStyle = q; g.fillRect(0, 0, W, H); cam(g); }
  const ids = Object.keys(sh.cast).sort((a, b) => (sh.cast[a].z ?? 0) - (sh.cast[b].z ?? 0)); for (const id of ids) drawChar(g, sh, id, t);
  if (sh.over !== false) set.over?.(g);
  for (const s of sh.sparkles || []) for (let i = 0; i < 5; i++) { const a = Math.sin(t * 4 + i * 2.1); if (a < 0) continue; const x = mx(s[0]) + (hash(i + s[0]) - .5) * 110, y = s[1] + (hash(i * 3 + s[1]) - .5) * 150, r = 16 * a; g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fillStyle = '#fff3c4'; g.globalAlpha = .85; g.fill(); g.globalAlpha = 1; }
  for (const r of sh.rings || []) if (T > r.at) { const q = ((T - r.at) * 1.1) % 1; g.beginPath(); g.arc(mx(r.x), r.y, 14 + q * 24, 0, TAU); g.globalAlpha = (1 - q) * .8; g.strokeStyle = COL.gold; g.lineWidth = 2.4; g.stroke(); g.globalAlpha = 1; }
  g.setTransform(S, 0, 0, S, 0, 0); let q = g.createRadialGradient(W / 2, H * .46, Math.min(W, H) * .42, W / 2, H / 2, Math.max(W, H) * .66); q.addColorStop(0, 'rgba(6,3,14,0)'); q.addColorStop(1, `rgba(6,3,14,${sh.vignette ?? .42})`); g.fillStyle = q; g.fillRect(0, 0, W, H);
  if (sh.darken) { g.fillStyle = `rgba(4,3,12,${sh.darken * u})`; g.fillRect(0, 0, W, H); }
  if (sh.flash && T < .2) { g.globalAlpha = 1 - T / .2; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  if (!NAT && !sh._laid) layout(g, sh);
  for (const n of sh.insets || []) inset(g, n, T, sh); for (const l of sh.labels || []) label(g, l, T, sh);
  for (const n of sh.names || []) names(g, n, T, sh);
  if (sh.hud) hud(g, sh.hud);
  const l = EP.lines.find(l => t >= l.s0 && t < l.s1); if (l) subtitle(g, l);
}
