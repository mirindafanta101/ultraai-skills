// One shot: background, darkness with holes of light, tint, people, things, badge, card, caption.
const FONT = 'Clip', GOLD = '#F5C674', MINT = '#7FE3D2'
// amb: how dark the whole set gets; vig: how dark the corners get; tint: colour multiplied over the picture; dim: how much of the dark falls on people
const MOODS = {
  day: { amb: 0, vig: .8, dim: 0 }, proud: { amb: .04, vig: .74, tint: ['#E0B964', .42], dim: 0 }, cold: { amb: .3, vig: .85, tint: ['#5577BB', .62], dim: 0 },
  night: { amb: .52, vig: .88, dim: .07 }, dark: { amb: .74, vig: .95, dim: .12 },
}
const FRAMES = { wide: { k: 1, bg: 1 }, medium: { k: 1.8, bg: 1.12, head: .42 }, close: { k: 2.35, bg: 1.25, head: .5 } }
const alpha = (hex, a) => hex + Math.round(Clip.clamp(a) * 255).toString(16).padStart(2, '0')

// ---------- simple furniture for places (x, y in pixels, sizes in pixels) ----------
function room(g, V, o = {}) {
  const w = o.wall || '#5E808A', f = o.floor || '#26364A'
  g.fillStyle = down(g, 0, V.floor, darker(w, .12), w); g.fillRect(-V.W, -V.H, V.W * 3, V.floor + V.H)
  if (o.stripe) for (let x = -V.W; x < V.W * 2; x += V.S * .11) { g.fillStyle = alpha(o.stripe, .35); g.fillRect(x, -V.H, V.S * .045, V.floor + V.H) }
  g.fillStyle = down(g, V.floor, V.H, f, darker(f, .4)); g.fillRect(-V.W, V.floor, V.W * 3, V.H * 2)
  g.fillStyle = darker(f, .35); g.fillRect(-V.W, V.floor - V.S * .022, V.W * 3, V.S * .022); stroke(g, [[-V.W, V.floor], [V.W * 2, V.floor]], V.lw * .8)
}
function windowAt(g, V, x, y, w, h, o = {}) {
  const l = V.lw; box(g, x - w / 2 - l * 1.6, y - l * 1.6, w + l * 3.2, h + l * 3.2, l * 1.5, o.frame || '#3E5664', l)
  box(g, x - w / 2, y, w, h, l, down(g, y, y + h, o.sky || '#8FB9BE', o.low || '#F0DDB0')); g.save(); g.beginPath(); g.rect(x - w / 2, y, w, h); g.clip(); o.view?.(g, x, y, w, h); g.restore()
  stroke(g, [[x, y], [x, y + h]], l * .9); stroke(g, [[x - w / 2, y + h * .5], [x + w / 2, y + h * .5]], l * .9); box(g, x - w / 2, y, w, h, l, null, l)
}
function doorAt(g, V, x, w, h, o = {}) {
  const l = V.lw, c = o.color || '#6A4540', y = V.floor - h; box(g, x - w / 2 - w * .09, y - w * .09, w * 1.18, h + w * .09, l, o.trim || '#A06A48', l); box(g, x - w / 2, y, w, h, l * .5, o.open ? '#0A101C' : c, l)
  if (!o.open) { for (const [a, b] of [[.08, .4], [.55, .36]]) box(g, x - w * .33, y + h * a, w * .66, h * b, l, darker(c, .2), l * .6); disc(g, x + w * .39, y + h * .52, w * .045, GOLD, l * .6) }
}
function pictureAt(g, V, x, y, w, h, o = {}) { const l = V.lw; box(g, x - w / 2, y, w, h, l * .6, o.frame || '#A06A48', l); g.save(); g.beginPath(); g.rect(x - w * .38, y + h * .12, w * .76, h * .76); g.clip(); g.fillStyle = o.back || '#D9D2BC'; g.fillRect(x - w, y, w * 2, h); o.view?.(g, x, y + h / 2, w, h); g.restore(); box(g, x - w * .38, y + h * .12, w * .76, h * .76, 0, null, l * .6) }
function clockAt(g, V, x, y, r, hour, minute) { const l = V.lw; disc(g, x, y, r, '#E4DCC4', l); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; stroke(g, [[x + Math.cos(a) * r * .78, y + Math.sin(a) * r * .78], [x + Math.cos(a) * r * .87, y + Math.sin(a) * r * .87]], l * .5) } const h = (a, k, w, c) => stroke(g, [[x, y], [x + Math.sin(a) * r * k, y - Math.cos(a) * r * k]], w, c); h((hour + minute / 60) * Math.PI / 6, .48, l); h(minute * Math.PI / 30, .7, l * .7); h(Math.floor(V.t) * Math.PI / 30, .72, l * .4, '#C9635A'); disc(g, x, y, l * .7, INK) }
function plantAt(g, V, x, y, s, o = {}) { const l = V.lw * .8, q = Math.sin(V.t * 1.3) * 2; for (const a of [-52, -26, 0, 26, 52]) { g.save(); g.translate(x, y - s * .3); g.rotate(rad(a + q)); shape(g, a % 52 ? '#4F8A6B' : '#3F7560', l, () => { g.moveTo(0, 0); g.quadraticCurveTo(s * .17, -s * .4, 0, -s * .72); g.quadraticCurveTo(-s * .17, -s * .4, 0, 0) }); g.restore() } poly(g, [[x - s * .22, y - s * .34], [x + s * .22, y - s * .34], [x + s * .16, y], [x - s * .16, y]], o.pot || '#A06A48', l) }
// used when a story names no place of its own
const PLAIN = { paint(g, s, T, u, t, V) { room(g, V, s.room); windowAt(g, V, V.x(.24), V.floor - V.S * .5, V.S * .3, V.S * .32); pictureAt(g, V, V.x(.8), V.floor - V.S * .46, V.S * .16, V.S * .2) } }

// ---------- people of a shot at T ----------
function person(p, s, V, T, t) {
  const c = Clip.tl.cast[p.id] || die('person', p.id, Clip.tl.cast), F = FRAMES[p.frame || s.frame || 'wide'] || die('frame', p.frame || s.frame, FRAMES)
  const titled = !!s.card, k = F.k * (p.size || 1) * (titled && !p.size ? (V.narrow && Clip.aspect !== '9:16' ? .66 : .78) : 1), scale = V.S * .72 / 290 * k * (c.height || 1), lw = V.S / 1080 * 8.4 * Math.sqrt(k) / scale
  // what the person does now: the shot's start, then every change in "then"
  let now = { pose: 'stand', face: 'calm', ...p }, before = null, since = -9
  for (const n of p.then || []) if (T >= (n.at || 0)) { before = now; now = { ...now, ...n }; since = n.at || 0 }
  let pose = poseOf(now.pose); if (before) pose = blend(poseOf(before.pose), pose, Clip.prog(T, since, .2, 'back'))
  const m = p.move, a = m ? m.at || 0 : 0, b = m ? m.until ?? s.dur : 1, q = m ? Clip.clamp((T - a) / Math.max(.01, b - a)) : 0, going = m && T >= a && T < b
  const x0 = (p.x ?? .5), fx = m ? Clip.lerp(x0, m.x, q) : x0, flip = p.flip ?? (m ? m.x < x0 : false), sg = flip ? -1 : 1
  let y = F.head ? V.H * (F.head + (V.narrow && s.badge ? .1 : 0)) + 222 * scale * (c.height ? 1 : 1) : V.feet; y += (p.y || 0) * V.S
  const face = FACES[now.face], shake = (face?.shake ? 1 : 0) + (now.tremble || 0), jx = shake * Math.sin(t * 71) * 1.3, step = Math.floor(T / .9 + (p.x || 0) * 7), idle = [[0, 0], [.12, 0], [0, .05], [-.12, 0]][step % 4]
  const settle = 1 + .025 * Math.exp(-T * 9) * Math.cos(T * 26)   // a small settle after a cut
  const r = solve(c, { pose, gait: m?.gait || (m ? 'walk' : null), dist: m && (going || q >= 1) ? q * Math.abs(m.x - x0) * V.W / scale : m ? 0 : null, T: t + (p.x || 0) * 3, turn: (now.turn ?? (m ? .8 : 0)) })
  const hand = right => { const h = handAt(r, right); return [fx * V.W + (h[0] + jx) * scale * sg, y + h[1] * scale] }
  const st = { T: t, face: now.face, look: now.look ? [now.look[0] * sg, now.look[1]] : idle, mouth: Clip.mouth(t, p.id), hold: now.hold, holdLeft: now.holdLeft, shadow: !F.head && !p.noShadow, flip }
  st.blink = p.wink !== false && T < .1 ? 0 : Clip.blink(t, 1 + p.id.length + Math.round((p.x || 0) * 10)); if (T - since < .07 && before && before.face !== now.face) st.blink = 0
  let beam = null
  if (now.aim) { const to = now.aimTo ? now.aim.map((v, i) => Clip.lerp(v, now.aimTo[i], Clip.prog(T, 0, s.dur, 'inOut'))) : now.aim, h = hand(true), d = [to[0] * V.W - h[0], to[1] * V.H - h[1]]; st.aim = Math.atan2(d[1], d[0] * sg); const n = Math.hypot(...d) || 1; beam = { from: [h[0] + d[0] / n * 22 * scale, h[1] + d[1] / n * 22 * scale], to: [to[0] * V.W, to[1] * V.H], w0: 14 * scale, w1: (now.beam || .32) * V.S } }
  const draw = g => { g.save(); g.translate(fx * V.W + jx * scale, y); g.scale(scale * sg * (2 - settle), scale * settle); drawPerson(g, c, r, st, lw); g.restore() }
  return { p, draw, beam, dim: now.dim, x: fx * V.W, y, scale, eyes: now.glow, r, sg }
}

function beamPath(g, b) { const dx = b.to[0] - b.from[0], dy = b.to[1] - b.from[1], n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n; g.beginPath(); g.moveTo(b.from[0] + nx * b.w0 / 2, b.from[1] + ny * b.w0 / 2); g.lineTo(b.to[0] + nx * b.w1 / 2, b.to[1] + ny * b.w1 / 2); g.lineTo(b.to[0] - nx * b.w1 / 2, b.to[1] - ny * b.w1 / 2); g.lineTo(b.from[0] - nx * b.w0 / 2, b.from[1] - ny * b.w0 / 2); g.closePath() }

function item(g, i, V, T) {
  if (T < (i.at || 0) || T > (i.until ?? 1e9)) return
  const m = i.move || {}, a = m.at ?? (i.at || 0), q = i.move ? Clip.prog(T, a, Math.max(.05, (m.until ?? a + .6) - a), m.ease || 'linear') : 0
  const x = Clip.lerp(i.x ?? .5, m.x ?? i.x ?? .5, q) * V.W, y0 = V.feet - (i.y || 0) * V.S, y1 = V.feet - (m.y ?? i.y ?? 0) * V.S, y = Clip.lerp(y0, y1, q) - Math.sin(q * Math.PI) * (m.arc || 0) * V.S
  const k = (i.size || .1) * V.S / 40 * (i.pop ? Clip.prog(T, i.at || 0, .25, 'back') : 1); if (k <= 0) return
  g.save(); g.translate(x, y); g.rotate(rad((i.angle || 0) + (m.spin || 0) * q)); g.scale(k, k); prop(i.prop)(g, V.lw / k, T); g.restore()
}

// a big arm that reaches in from the edge, for close pictures of things
function bigHand(g, h, V, T) {
  const c = Clip.tl.cast[h.who] || die('person', h.who, Clip.tl.cast), q = Clip.prog(T, h.at || 0, Math.max(.05, (h.until ?? (h.at || 0) + .7) - (h.at || 0)), 'inOut'), a = h.from || [1.2, .7], b = h.to || [.6, .5]
  const x = Clip.lerp(a[0], b[0], q) * V.W, y = Clip.lerp(a[1], b[1], q) * V.H + Math.sin(T * 5) * V.S * .003, k = V.S * .0058, top = c.top || {}, l = V.lw * 1.3 / k
  g.save(); g.translate(x, y); g.rotate(rad(h.angle ?? -80)); g.scale(k, k)
  tube(g, [[0, 6], [0, 60]], 17, c.skin || '#F2C39A', l, darker(c.skin || '#F2C39A', .16)); tube(g, [[0, 44], [0, 420]], 27, top.color || '#E8A13C', l, darker(top.color || '#E8A13C', .22)); if (top.trim) tube(g, [[0, 42], [0, 49]], 27, top.trim, l)
  g.scale(1.25, 1.25); if (h.hold) { g.save(); g.translate(0, -12); g.rotate(-rad(h.angle ?? -80)); prop(h.hold)(g, l * .8, T); g.restore() } drawHand(g, [0, 0], 0, h.kind || 'open', c.skin || '#F2C39A', l * .8, h.thumb || 1); g.restore()
}

// ---------- the shot ----------
let layer, layer2
const clean = (cv, V) => { cv.width = V.W; cv.height = V.H; return cv.getContext('2d') }
function drawShot(g, shot, t) {
  const W = Clip.W, H = Clip.H, narrow = W <= H, s = narrow && shot.narrow ? { ...shot, ...shot.narrow } : shot, T = t - s.start, u = T / s.dur
  const S = Math.min(H, W * 1.25), feet = H * (Clip.aspect === '9:16' ? .7 : .83), V = { W, H, S, narrow, feet, floor: feet - .125 * S, lw: S * .0066, x: f => W * f, t, T }
  layer ||= document.createElement('canvas'); layer2 ||= document.createElement('canvas')
  const M = typeof s.mood === 'object' ? { ...MOODS[s.mood.base || 'day'], ...s.mood } : MOODS[s.mood || 'day'] || die('mood', s.mood, MOODS), place = Clip.places[s.scene] || PLAIN
  const people = (s.people || []).map(p => person(narrow && p.narrow ? { ...p, ...p.narrow } : narrow && s.card && s.people.length === 1 ? { ...p, x: .5 } : p, s, V, T, t))
  // camera: zoom and shift from "cam" to "camTo" over the shot, plus a short shake
  const ca = { zoom: 1, x: 0, y: 0, ...s.cam }, cb = { ...ca, ...s.camTo }, e = Clip.ease[s.camEase || 'linear'](Clip.clamp(u)), z = Clip.lerp(ca.zoom, cb.zoom, e), cx = Clip.lerp(ca.x, cb.x, e) * W, cy = Clip.lerp(ca.y, cb.y, e) * H
  const sh = s.shake && T >= (s.shake.at || 0) ? Math.exp(-(T - (s.shake.at || 0)) * 7) * (s.shake.amount || .012) * S : 0, shx = Math.sin(T * 61) * sh, shy = Math.cos(T * 53) * sh
  const bgk = s.bgZoom || FRAMES[s.frame || 'wide'].bg, look = (c, par, k = 1) => { c.setTransform(1, 0, 0, 1, 0, 0); c.translate(W / 2 + shx, H * .48 + shy); c.scale(1 + (z - 1) * par, 1 + (z - 1) * par); c.scale(k, k); c.translate(-W / 2 - cx * par, -H * .48 - cy * par) }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#060D19'; g.fillRect(0, 0, W, H)
  g.save(); look(g, .8, bgk); if (Clip.places[s.scene]) Clip.places[s.scene].paint(g, s, T, u, t, V); else PLAIN.paint(g, s, T, u, t, V); g.restore()
  // darkness with holes: a soft pool behind the subject, the lamps of the place, the beams of torches
  const d = clean(layer, V), main = people.find(p => !p.dim) || { x: W / 2 }, L = { x: Clip.clamp(main.x / W, .2, .8), y: narrow ? .46 : .44, r: .62, ...s.light }, lights = place.lights?.(s, T, V) || []
  d.fillStyle = alpha('#060D1B', M.amb); d.fillRect(0, 0, W, H)
  const R = Math.max(W, H) * L.r, v = d.createRadialGradient(0, 0, R * .22, 0, 0, R * 1.12); v.addColorStop(0, alpha('#050B16', 0)); v.addColorStop(.5, alpha('#050B16', M.vig * .3)); v.addColorStop(1, alpha('#050B16', M.vig))
  d.save(); d.translate(L.x * W, L.y * H); d.scale(W > H ? 1.05 : .82, W > H ? .72 : 1); d.fillStyle = v; d.fillRect(-W * 3, -H * 3, W * 6, H * 6); d.restore()
  d.globalCompositeOperation = 'destination-out'
  const pool = (x, y, r, a) => { const q = d.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(0,0,0,${a})`); q.addColorStop(.45, `rgba(0,0,0,${a * .6})`); q.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = q; d.beginPath(); d.arc(x, y, r, 0, 7); d.fill() }
  if (M.amb > .5) pool(L.x * W, L.y * H, S * .62, L.power ?? .72)
  look(d, 1); for (const p of people) if (p.beam) { beamPath(d, p.beam); d.fillStyle = 'rgba(0,0,0,.62)'; d.fill(); pool(...p.beam.to, p.beam.w1 * .62, .5) }
  look(d, .8, bgk); for (const l of lights) if (l.poly) { d.beginPath(); l.poly.forEach((p, i) => i ? d.lineTo(...p) : d.moveTo(...p)); d.fillStyle = `rgba(0,0,0,${l.power ?? .7})`; d.fill() } else pool(l.x, l.y, l.r, l.power ?? .8)
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(layer, 0, 0)
  g.save(); look(g, .8, bgk); for (const l of lights) if (l.glow) { if (l.poly) { g.beginPath(); l.poly.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.fillStyle = l.glow; g.fill() } else { const q = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r); q.addColorStop(0, l.glow); q.addColorStop(1, l.glow.slice(0, 7) + '00'); g.fillStyle = q; g.beginPath(); g.arc(l.x, l.y, l.r, 0, 7); g.fill() } } g.restore()
  g.save(); look(g, 1); for (const p of people) if (p.beam) { beamPath(g, p.beam); g.fillStyle = '#F3E3B42e'; g.fill() }
  for (const i of s.items || []) if (!i.front) item(g, i, V, T)
  for (const p of people) {
    const dim = p.dim ?? M.dim
    if (dim > .02) { const q = clean(layer2, V); look(q, 1); p.draw(q); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = alpha('#0A1428', dim); q.fillRect(0, 0, W, H); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(layer2, 0, 0); g.restore() } else p.draw(g)
    if (p.beam) { const [x, y] = p.beam.from, q = g.createRadialGradient(x, y, 0, x, y, 40 * p.scale); q.addColorStop(0, '#FFD98AB0'); q.addColorStop(1, '#FFD98A00'); g.fillStyle = q; g.beginPath(); g.arc(x, y, 40 * p.scale, 0, 7); g.fill() }
  }
  for (const i of s.items || []) if (i.front) item(g, i, V, T)
  for (const h of s.hands || []) bigHand(g, h, V, T)
  g.restore()
  if (place.front) { g.save(); look(g, 1.35, bgk); place.front(g, s, T, u, t, V); g.restore() }
  if (M.tint) { g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = alpha(M.tint[0], M.tint[1]); g.fillRect(0, 0, W, H); g.restore() }
  if (s.card) drawCard(g, s.card, V, T); if (s.badge) drawBadge(g, s.badge, s, V, T)
}

// ---------- text ----------
const typeset = (g, text, size, max) => { g.font = `${size}px ${FONT}`; const w = g.measureText(text).width; if (w > max) { size *= max / w; g.font = `${size}px ${FONT}` } return size }
const beat = (T, a, b) => T > a && T < b ? Math.sin((T - a) / (b - a) * Math.PI) : 0
function drawCard(g, c, V, T) {
  const { W, H, S, narrow } = V, tall = Clip.aspect === '9:16', w = narrow ? W * .84 : W * .48, h = S * (narrow ? .215 : .37), x = narrow ? W * .5 : W * (c.x ?? .69), y = narrow ? (tall ? H * .2 : H * .165) : H * (c.y ?? .39), l = V.lw * .5
  g.save(); g.translate(x, y); g.textAlign = 'center'; g.textBaseline = 'middle'
  box(g, -w / 2, -h / 2, w, h, S * .024, '#0E1423F0', l, '#54727D')
  const k = 1 + .06 * beat(T, .5, 1.25), room = w * .86, big = typeset(g, c.head, S * (narrow ? .064 : .074), room / 1.06)
  g.save(); g.translate(0, c.sub ? -h * .13 : 0); g.scale(k, k); g.fillStyle = GOLD; g.fillText(c.head, 0, 0); g.restore()
  if (c.sub) { typeset(g, c.sub, Math.min(big * .8, S * .05), room); g.fillStyle = '#fff'; g.fillText(c.sub, 0, h * .22) }
  if (c.chip) { const z = typeset(g, c.chip, S * .036, w * .5), cw = g.measureText(c.chip).width + z * 1.5; box(g, -w / 2 + w * .05, -h / 2 - z * .95, cw, z * 1.8, z * .35, '#24494D', l, '#54727D'); g.fillStyle = MINT; g.fillText(c.chip, -w / 2 + w * .05 + cw / 2, -h / 2 - z * .02) }
  g.restore()
}
function drawBadge(g, b, s, V, T) {
  const at = b.at || 0, k0 = at ? Clip.prog(T, at, .22, 'back') : 1; if (T < at) return
  const { W, H, S, narrow } = V, col = b.color === 'mint' ? MINT : GOLD, tall = Clip.aspect === '9:16'
  let x = b.x, y = b.y; if (x == null) x = narrow ? .5 : s.card ? .27 : .73; if (y == null) y = s.card ? (tall ? .59 : narrow ? .74 : .69) : narrow ? (tall ? .17 : .075) : .38
  const p = b.pulseAt ?? at + .45, k = k0 * (1 + .15 * beat(T, p, p + .7) + (T > p + .7 ? .035 * Math.max(0, Math.sin((T - p - .7) * 4)) : 0)), size = S * (b.size || (narrow && !tall ? .06 : .074))
  g.save(); g.translate(x * W, y * H); g.scale(k, k); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px ${FONT}`; const w = Math.min(W * .8, g.measureText(b.text).width + size * 1.1), h = size * 1.75
  box(g, -w / 2, -h / 2, w, h, size * .26, '#0B1220F2', V.lw * .7, col); typeset(g, b.text, size, w - size * .8); g.fillStyle = col; g.fillText(b.text, 0, size * .03)
  if (col === GOLD) for (const [dx, dy, r, o] of [[-w / 2 - size * .3, -h * .1, .32, 0], [-w / 2 - size * .02, h * .6, .17, 2], [w / 2 + size * .1, -h * .55, .22, 4]]) star(g, dx, dy, size * r * (.75 + .25 * Math.sin(T * 7 + o)), '#FFD95A')
  g.restore()
}
// rows of a caption: as few as fit, about equally long, ended where a phrase ends ("gap" from build.py: 0 space ... 3 inside a phrase). A word is never cut, and the first word after a space is not left alone at the end of a row.
function captionRows(words, max, width) {
  const N = words.length, n = Clip.rows(words, max, width).length, wide = (a, b) => width(words.slice(a, b).map(w => w.text).join('').trim()), ideal = wide(0, N) / n
  let best = [[0, []]]
  for (let r = 1; r <= n; r++) {
    const next = []
    for (let b = r; b <= N; b++) for (let a = r - 1; a < b; a++) if (best[a]) {
      const w = wide(a, b), c = best[a][0] + Math.max(0, w / max - 1) * 50 + ((w - ideal) / max) ** 2 + (b < N ? [0, .05, .15, .5][words[b - 1].gap ?? 2] + (b - a > 1 && words[b - 2].gap === 0 ? .25 : 0) : 0)
      if (!next[b] || c < next[b][0]) next[b] = [c, [...best[a][1], words.slice(a, b)]]
    }
    best = next
  }
  return best[N][1]
}
const SPOKEN = '#FFD84A' // the word being spoken; "highlight": false in story.json (or in the app's subtitle setting) keeps every word white
function drawCaption(g, t) {
  const W = Clip.W, H = Clip.H, narrow = W <= H, cap = Clip.captionAt(t), o = Clip.sub({ size: narrow ? W * .056 : H * .05, y: H * (Clip.aspect === '9:16' ? .815 : .92) }, H); if (!cap || !o) return
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.font = `${o.size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'
  const width = x => g.measureText(x).width, rows = captionRows(cap.words, W * (narrow ? .86 : .82), width), text = r => r.map(w => w.text).join('').trim()
  const lh = o.size * 1.42, low = o.y > H * .7, top = low ? o.y - (rows.length - 1) * lh : o.y - (rows.length - 1) * lh / 2, y0 = top - lh * 1.6, y1 = low ? H : top + rows.length * lh + lh * .6
  const q = g.createLinearGradient(0, y0, 0, y1), m = low ? Clip.clamp((o.y - y0) / (y1 - y0)) : .5; q.addColorStop(0, '#050B1600'); q.addColorStop(m * .75, '#050B16B0'); q.addColorStop(low ? 1 : .7, low ? '#050B16D8' : '#050B16B0'); if (!low) q.addColorStop(1, '#050B1600'); g.fillStyle = q; g.fillRect(0, y0, W, y1 - y0)
  const off = Clip.tl.highlight === false || Clip.tl.app?.subtitles?.highlight === false, now = off ? null : cap.words.findLast(w => t >= w.t0 - 1e-3 && t < w.t1 + .15)
  rows.forEach((r, i) => {
    const y = top + i * lh, all = text(r), k = r.indexOf(now); g.textAlign = 'center'; g.lineWidth = o.size * .17; g.strokeStyle = INK; g.strokeText(all, W / 2, y); g.fillStyle = '#fff'; if (k < 0) return g.fillText(all, W / 2, y)
    const before = r.slice(0, k).map(w => w.text).join('').trimStart(), word = now.text.trim(), x = W / 2 - width(all) / 2; g.textAlign = 'left'
    g.fillText(before, x, y); g.fillText(all.slice(before.length + word.length), x + width(before + word), y); g.fillStyle = SPOKEN; g.fillText(word, x + width(before), y)
  }); g.restore()
}
