// Drawing helpers and the jointed people. Everything is a pure function of its arguments.
// Units of a person: hip = (0,0), feet about y 92, top of the hair about y -190. x grows to the right of the picture.
const INK = '#0E1423'
const rad = d => d * Math.PI / 180
const mixHex = (a, b, p) => { const n = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = n(a), B = n(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * p).toString(16).padStart(2, '0')).join('') }
const darker = (c, p = .2) => mixHex(c, '#0c1226', p), lighter = (c, p = .2) => mixHex(c, '#fff3dc', p)

// ---------- shapes: every one takes fill (colour, gradient or null) and lw (0 = no outline) ----------
function shape(g, fill, lw, build, ink = INK) {
  g.beginPath(); build(g)
  if (fill) { g.fillStyle = fill; g.fill() }
  if (lw) { g.lineWidth = lw; g.strokeStyle = ink; g.lineJoin = g.lineCap = 'round'; g.stroke() }
}
const box = (g, x, y, w, h, r, fill, lw = 0, ink) => shape(g, fill, lw, () => g.roundRect(x, y, w, h, r), ink)
const disc = (g, x, y, r, fill, lw = 0, ry = r, ink) => shape(g, fill, lw, () => g.ellipse(x, y, r, ry, 0, 0, Math.PI * 2), ink)
const poly = (g, pts, fill, lw = 0, ink) => shape(g, fill, lw, () => { pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath() }, ink)
const stroke = (g, pts, lw, ink = INK) => shape(g, null, lw, () => pts.forEach((p, i) => i ? (p.length > 2 ? g.quadraticCurveTo(...p) : g.lineTo(...p)) : g.moveTo(...p)), ink)
const cloud = (g, list, fill, lw) => { list.forEach(c => disc(g, c[0], c[1], c[2], null, lw * 2)); list.forEach(c => disc(g, c[0], c[1], c[2], fill)) }
const down = (g, y0, y1, a, b) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q }
function star(g, x, y, r, fill, lw = 0, n = 4, inner = .32) { poly(g, Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n - Math.PI / 2, q = i % 2 ? r * inner : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q] }), fill, lw) }

// ---------- poses ----------
// L and R: where the hand of the left and right side of the picture is, [outward from the middle, up is negative].
// lz, rz: 0 behind the body, 1 before the body, 2 before the face. fl, fr: foot [outward, lift]. drop: how far the hip sinks. lean, tilt: degrees.
const POSES = {
  stand: {}, proud: { L: [31, -22], R: [31, -22], lean: -2, tilt: -4 },
  wave: { R: [60, -132], rh: 'open', tilt: 4, wave: 1 }, cheer: { L: [52, -136], R: [52, -136], rh: 'fist', bounce: 1 },
  hush: { R: [3, -89], rh: 'up', rz: 2, tilt: 5 }, think: { R: [12, -92], rz: 2, L: [2, -46], lz: 1, tilt: 6 },
  sneak: { L: [24, -64], R: [34, -58], drop: 8, lean: 7 }, light: { R: [48, -58], L: [22, -40], drop: 5, lean: 5 },
  recoil: { L: [58, -122], R: [60, -116], lh: 'open', rh: 'open', lean: -13, tilt: -5, fl: [18, 0], fr: [36, 26], drop: 3 },
  hug: { L: [-10, -56], R: [-12, -48], lz: 1, rz: 1, tilt: 2 }, arms: { L: [-15, -46], R: [-17, -52], tilt: -2 },
  reach: { R: [84, -80], rh: 'open', lean: 6 }, point: { R: [94, -92], rh: 'point' }, give: { R: [58, -66], L: [40, -6] },
  hold: { R: [13, -33], L: [11, -30], rz: 2, lz: 1 }, eat: { R: [16, -79], L: [3, -31], rz: 2, eat: 1, tilt: 3 },
  facepalm: { R: [8, -124], rz: 2, rh: 'open', tilt: 9 }, wai: { L: [3, -65], R: [3, -65], lh: 'palm', rh: 'palm', lz: 2, rz: 2, tilt: 5 },
  shrug: { L: [58, -62], R: [58, -62], lh: 'open', rh: 'open', tilt: 6 }, slump: { L: [38, 4], R: [38, 4], drop: 4, lean: 4, tilt: 12 },
  scrub: { R: [14, -44], L: [18, -44], scrub: 1, tilt: 4 }, sit: { L: [22, -34], R: [22, -34], lz: 2, rz: 2, sit: 1 }, loom: { L: [36, 6], R: [36, 6], tilt: -7 },
}
const GAITS = { walk: { stride: 19, lift: 9, bob: 2 }, tiptoe: { stride: 15, lift: 20, bob: 4, drop: 7 }, run: { stride: 31, lift: 26, bob: 6, lean: 13 } }
const REST = { L: [39, -1], R: [39, -1], lz: 1, rz: 1, lh: 'fist', rh: 'fist', fl: [13, 0], fr: [13, 0], drop: 0, lean: 0, tilt: 0, wave: 0, eat: 0, scrub: 0, sit: 0, bounce: 0 }
const poseOf = p => ({ ...REST, ...(typeof p === 'object' ? { ...(POSES[p.base] || {}), ...p } : POSES[p] || die('pose', p, POSES)) })
function die(what, name, all) { throw new Error(`unknown ${what} '${name}' (${Object.keys(all).join(', ')})`) }
function blend(a, b, k) {
  const o = { ...b }; if (k >= 1) return o
  for (const f of ['drop', 'lean', 'tilt', 'wave', 'eat', 'scrub', 'bounce']) o[f] = a[f] + (b[f] - a[f]) * k
  for (const f of ['L', 'R', 'fl', 'fr']) o[f] = [0, 1].map(i => a[f][i] + (b[f][i] - a[f][i]) * k)
  return o
}

// ---------- faces ----------
// eye: normal big shock happy closed star half; brow [angle, height]: a positive angle is angry; mouth: smile flat frown wavy smirk o grin gasp
const FACES = {
  calm: { eye: 'normal', brow: [0, 0], mouth: 'smile' }, happy: { eye: 'happy', brow: [-8, 3], mouth: 'grin', blush: 1, ticks: 1 }, proud: { eye: 'closed', brow: [8, 4], mouth: 'smirk', blush: 1 },
  sly: { eye: 'half', brow: [12, 1], mouth: 'smirk' }, worried: { eye: 'big', brow: [-16, 4], mouth: 'wavy', sweat: 1 }, terrified: { eye: 'shock', brow: [-20, 7], mouth: 'gasp', sweat: 2, gloom: 1, shake: 1 },
  surprised: { eye: 'shock', brow: [-4, 9], mouth: 'o', ticks: 1 }, dazzled: { eye: 'star', brow: [-6, 6], mouth: 'grin', blush: 1, sparkle: 1 }, angry: { eye: 'normal', brow: [22, -4], mouth: 'frown', vein: 1 },
  deadpan: { eye: 'half', brow: [0, 0], mouth: 'flat' }, sad: { eye: 'big', brow: [-18, 2], mouth: 'frown', tears: 1 }, awkward: { eye: 'normal', brow: [-12, 3], mouth: 'wavy', sweat: 1, blush: 1 }, sweet: { eye: 'happy', brow: [-4, 2], mouth: 'smile' },
}

// two-bone limb: returns the joint between a and b. side = which way it bends.
function joint(a, b, l1, l2, side) {
  let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || .01; const max = l1 + l2 - .5
  if (d > max) { b = [a[0] + dx * max / d, a[1] + dy * max / d]; dx = b[0] - a[0]; dy = b[1] - a[1]; d = max }
  const q = Math.max(d, Math.abs(l1 - l2) + .5), m = (l1 * l1 - l2 * l2 + q * q) / (2 * q), h = Math.sqrt(Math.max(0, l1 * l1 - m * m)) * side
  return [[a[0] + dx * m / d - dy * h / d, a[1] + dy * m / d + dx * h / d], b]
}

// Everything that moves, solved for one moment. s: { pose, gait, dist (units walked), T, turn, shake }
function solve(c, s) {
  const p = { ...s.pose }, w = c.build || 1, t = s.T, turn = s.turn || 0, side = 1 - .3 * Math.abs(turn)
  let L = [...p.L], R = [...p.R], fl = [-p.fl[0] * side, -p.fl[1]], fr = [p.fr[0] * side, -p.fr[1]], drop = p.drop, lean = p.lean, bob = Math.sin(t * 2.6) * .7
  if (p.wave) { const q = Math.sin(t * Math.PI * 2 / .45) * p.wave; R[0] += q * 11 - 1; R[1] += Math.abs(q) * 5 }
  if (p.eat) R[1] += (Math.sin(t * 7) * .5 + .5) * 18 * p.eat
  if (p.scrub) { R[0] += Math.sin(t * 13) * 9 * p.scrub; R[1] += Math.cos(t * 13) * 4 * p.scrub }
  if (p.bounce) drop += (Math.sin(t * 9) * .5 + .5) * 6 * p.bounce
  const G = s.gait && GAITS[s.gait]
  if (G && s.dist != null) {
    const f = q => { q -= Math.floor(q); if (q < .5) return [G.stride * (1 - 4 * q), 0]; const k = (q - .5) * 2; return [-G.stride * Math.cos(k * Math.PI), -Math.sin(k * Math.PI) * G.lift] }
    const q = s.dist / (4 * G.stride); fl = f(q); fr = f(q + .5); fl[0] -= 3; fr[0] += 3
    drop += (G.drop || 0) + 3 + Math.abs(Math.cos(q * Math.PI * 2)) * G.bob; lean += G.lean || 0
    if (p.L === REST.L || (p.L[0] === REST.L[0] && p.L[1] === REST.L[1])) { const a = Math.cos(q * Math.PI * 2) * (s.gait === 'run' ? 30 : 17), y = s.gait === 'run' ? -42 : -8; L = [a, y]; R = [a, y] }
  }
  const hip = [0, -94 + drop + bob * .4], sx = (31 * w - 5) * side, arm = 1
  const A = [-sx, -75], B = [sx, -75], [le, lh] = joint(A, [-L[0] * (L[0] > 30 ? Math.max(1, w) : 1), L[1] + bob], 36 * arm, 34 * arm, 1), [re, rh] = joint(B, [R[0] * (R[0] > 30 ? Math.max(1, w) : 1), R[1] + bob], 36 * arm, 34 * arm, -1)
  return { p, hip, lean, turn, side, w, bob, A, B, le, lh, re, rh, fl, fr, tilt: p.tilt + Math.sin(t * 1.7 + 1) * 1.3 }
}
// place of a hand on the picture's own scale, measured from the point between the feet
const handAt = (r, right = true) => { const h = right ? r.rh : r.lh, a = rad(r.lean); return [r.hip[0] + h[0] * Math.cos(a) - h[1] * Math.sin(a), r.hip[1] + h[0] * Math.sin(a) + h[1] * Math.cos(a)] }

function tube(g, pts, w, fill, lw, shade) {
  const path = () => { g.beginPath(); g.moveTo(...pts[0]); pts.slice(1).forEach(p => g.lineTo(...p)) }
  g.lineCap = g.lineJoin = 'round'
  path(); g.lineWidth = w + lw; g.strokeStyle = INK; g.stroke(); path(); g.lineWidth = w - lw; g.strokeStyle = fill; g.stroke()
  if (shade) { g.save(); g.translate(w * .2, w * .06); path(); g.lineWidth = w * .26; g.strokeStyle = shade; g.stroke(); g.restore() }
}
const along = (a, b, p) => [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p]

function drawHand(g, at, ang, kind, skin, lw, side) {
  g.save(); g.translate(...at); g.rotate(ang); const n = lw * .9
  if (kind === 'open') { for (const a of [-.62, -.2, .22, .62]) tube(g, [[0, 0], [Math.sin(a) * 15, -Math.cos(a) * 16]], 6.4, skin, n); tube(g, [[0, 2], [-side * 12, -3]], 6.4, skin, n) }
  if (kind === 'point' || kind === 'up') tube(g, [[0, -2], [0, -19]], 6.8, skin, n)
  if (kind === 'palm') { box(g, -5.5, -21, 11, 26, 5.5, skin, n); g.restore(); return }
  disc(g, 0, 0, 9.6, skin, n)
  if (kind === 'open') disc(g, 0, -2, 8, skin)
  else for (const x of [-3, 1.5]) stroke(g, [[x, -7], [x + .6, -1.5]], lw * .5)
  g.restore()
}

function drawArm(g, c, r, right, lw, st) {
  const a = right ? r.B : r.A, e = right ? r.re : r.le, h = right ? r.rh : r.lh, top = c.top || {}, col = top.color || '#E8A13C', kind = right ? r.p.rh : r.p.lh, long = (top.sleeve || 'long') === 'long'
  const w = 16.5, ang = Math.atan2(h[1] - e[1], h[0] - e[0]) + Math.PI / 2, sh = darker(col, .22), skin = c.skin || '#F2C39A'
  const held = right ? st.hold : st.holdLeft
  if (!long) tube(g, [a, e, h], w - 2, skin, lw, darker(skin, .16))
  if (held && kind !== 'up') { g.save(); g.translate(...h); g.rotate(-rad(r.lean) + (st.aim || 0)); prop(held)(g, lw * .8, st.T); g.restore() }
  drawHand(g, h, kind === 'up' || kind === 'palm' ? 0 : ang, kind, skin, lw, right ? 1 : -1)
  if (long) {
    const c1 = along(e, h, .76); tube(g, [a, e, c1], w, col, lw, sh)
    if (top.trim) { tube(g, [along(e, h, .68), c1], w, top.trim, lw) }
  } else { const c1 = along(a, e, .72); tube(g, [a, c1], w + 3, col, lw, sh); if (top.trim) tube(g, [along(a, e, .6), c1], w + 3, top.trim, lw) }
  // the seam at the shoulder disappears under the colour of the body
  disc(g, a[0] - (right ? 1.5 : -1.5), a[1] + 1, w * .5 - lw * .4, col)
}

function drawLegs(g, c, r, lw) {
  const bot = c.bottom || {}, col = bot.color || '#34435C', type = bot.type || 'trousers', skin = c.skin || '#F2C39A', shoe = c.shoes || {}, w = 20 * Math.min(1.15, .5 + r.w * .5), hy = r.hip[1]
  const legs = [[-1, r.fl], [1, r.fr]]
  if (r.turn < 0) legs.reverse()
  for (const [s, f] of legs) {
    const top = r.p.sit ? [s * 19, -44] : [s * 13.5 * r.side * (.6 + r.w * .4), hy], foot = r.p.sit ? [s * 18, -7] : [f[0], f[1] - 7]
    const [k, b] = r.p.sit ? [along(top, foot, .5), foot] : joint(top, foot, 44, 45, r.turn ? (r.turn > 0 ? -1 : 1) : s * -1)
    const bare = type === 'trousers' ? 0 : 1
    if (bare) tube(g, [top, k, b], w - 5, skin, lw, darker(skin, .16))
    if (type === 'trousers') { tube(g, [top, k, along(k, b, .86)], w, col, lw, darker(col, .28)); if (bot.trim) tube(g, [along(k, b, .74), along(k, b, .86)], w, bot.trim, lw) }
    if (type === 'shorts') tube(g, [top, along(top, k, .8)], w + 3, col, lw, darker(col, .28))
    // shoes stand flat on the floor and tip a little while they are in the air
    g.save(); g.translate(b[0], b[1] + 7); g.rotate(f[1] < -2 && !r.p.sit ? .28 * (r.turn < 0 ? -1 : 1) : 0)
    const q = r.turn ? Math.sign(r.turn) : s, sc = shoe.color || '#D9D2BC'
    if (shoe.type === 'bare') shape(g, skin, lw, () => { g.moveTo(-q * 9, 0); g.quadraticCurveTo(-q * 10, -11, 0, -11); g.quadraticCurveTo(q * 19, -10, q * 19, 0); g.closePath() })
    else {
      shape(g, sc, lw, () => { g.moveTo(-q * 11, -1); g.quadraticCurveTo(-q * 12, -15, q * 1, -14); g.quadraticCurveTo(q * 20, -13, q * 21, -1); g.closePath() })
      stroke(g, [[-q * 10, -3.6], [q * 19, -3.6]], lw * .55); if (shoe.trim) disc(g, q * 9, -9, 3, shoe.trim)
      if (shoe.type === 'slippers') shape(g, lighter(sc, .35), lw * .6, () => g.ellipse(q * 6, -12, 8, 4.5, 0, 0, 7))
    }
    g.restore()
  }
}

function torsoPath(g, r, extra = 0, wide = 0) {
  const s = 31 * r.w * r.side, h = (29 + wide) * r.w * r.side
  g.moveTo(-s, -74); g.quadraticCurveTo(-s, -87, -s + 13, -88); g.lineTo(s - 13, -88); g.quadraticCurveTo(s, -87, s, -74)
  g.lineTo(h, extra); g.quadraticCurveTo(h, 6 + extra, h - 7, 6 + extra); g.lineTo(-h + 7, 6 + extra); g.quadraticCurveTo(-h, 6 + extra, -h, extra); g.closePath()
}
function drawTorso(g, c, r, lw) {
  const top = c.top || {}, col = top.color || '#E8A13C', type = top.type || 'tee', s = 31 * r.w * r.side, dress = type === 'dress' || type === 'gown', skin = c.skin || '#F2C39A', x0 = r.turn * 8, n = lw * .6
  const ext = type === 'gown' ? 58 : dress ? 30 : 0, path = () => torsoPath(g, r, ext, dress ? 9 : 0)
  if (c.bottom?.type === 'skirt') shape(g, c.bottom.color || '#34435C', lw, () => { g.moveTo(-s * .8, -8); g.lineTo(s * .8, -8); g.lineTo(s * 1.18, 34); g.quadraticCurveTo(0, 41, -s * 1.18, 34); g.closePath() })
  shape(g, down(g, -88, 10, lighter(col, .08), col), lw, path)
  g.save(); g.beginPath(); path(); g.clip()
  const pat = top.pattern, pc = top.patternColor || lighter(col, .45)
  if (pat === 'stripes') for (let y = -70; y < ext + 8; y += 17) stroke(g, [[-60, y], [60, y]], 5.5, pc)
  if (pat === 'dots') for (let y = -78, i = 0; y < ext + 8; y += 13, i++) for (let x = -52 + i % 2 * 8; x < 60; x += 16) disc(g, x, y, 2.6, pc)
  if (pat === 'check') for (let k = -60; k < 80; k += 15) { stroke(g, [[-60, k], [60, k]], 2.5, pc); stroke(g, [[k, -90], [k, 90]], 2.5, pc) }
  g.fillStyle = darker(col, .5); g.globalAlpha = .3; g.fillRect(s * .52, -90, 60, 170); g.globalAlpha = 1
  if (top.trim) { g.fillStyle = top.trim; g.fillRect(-60, ext, 120, 8); stroke(g, [[-60, ext], [60, ext]], n) }
  g.restore(); shape(g, null, lw, path)
  // neck and collar
  box(g, x0 * .4 - 9, -97, 18, 15, 5, darker(skin, .16), lw)
  if (type === 'shirt' || type === 'pyjama') {
    const k = top.trim || lighter(col, .35); stroke(g, [[x0, -80], [x0, ext + 4]], n)
    for (let y = -66; y < ext; y += 18) disc(g, x0 + 4.5, y, 2, k, n * .5)
    for (const d of [-1, 1]) poly(g, [[x0, -78], [x0 + d * 19, -91], [x0 + d * 21, -78], [x0 + d * 10, -70]], k, n)
    if (type === 'pyjama') box(g, x0 - 23, -56, 15, 15, 3, null, n)
  } else if (type === 'hoodie') {
    shape(g, darker(col, .14), n, () => { g.moveTo(-23, -86); g.quadraticCurveTo(0, -66, 23, -86); g.quadraticCurveTo(0, -78, -23, -86) }); for (const d of [-1, 1]) stroke(g, [[x0 + d * 7, -76], [x0 + d * 8, -60]], n * 1.4, lighter(col, .6))
    shape(g, darker(col, .1), n, () => { g.moveTo(x0 - 18, -6); g.lineTo(x0 - 13, -28); g.lineTo(x0 + 13, -28); g.lineTo(x0 + 18, -6); g.closePath() })
  } else shape(g, top.trim || darker(col, .14), n, () => { g.moveTo(x0 * .5 - 16, -88); g.quadraticCurveTo(x0 * .5, -72, x0 * .5 + 16, -88); g.quadraticCurveTo(x0 * .5, -80, x0 * .5 - 16, -88) })
  if (c.apron) { shape(g, c.apron, lw * .8, () => { g.moveTo(x0 - 15, -68); g.lineTo(x0 + 15, -68); g.lineTo(x0 + 22, -38); g.lineTo(s * .86, -34); g.lineTo(s * .86, 16); g.lineTo(-s * .86, 16); g.lineTo(-s * .86, -34); g.lineTo(x0 - 22, -38); g.closePath() }); for (const d of [-1, 1]) stroke(g, [[x0 + d * 14, -68], [x0 + d * 17, -87]], n * 1.6); box(g, x0 - 13, -24, 26, 18, 4, null, n) }
  if (top.badge) disc(g, x0 + 15, -58, 5.5, top.badge, n)
  if (c.scarf) box(g, -23, -94, 46, 14, 7, c.scarf, lw * .8)
}

// ---------- head ----------
const FACE = { round: [41, 40, .92], square: [39, 41, .74], egg: [38, 43, 1.04], long: [35, 46, .9] }
function facePath(g, f) { const [w, h, k] = f; g.moveTo(-w, -8); g.bezierCurveTo(-w, -h * 1.12, w, -h * 1.12, w, -8); g.bezierCurveTo(w, h * k * .8, w * .62, h, 0, h); g.bezierCurveTo(-w * .62, h, -w, h * k * .8, -w, -8); g.closePath() }

// back = the part behind the head, front = the part over the forehead. Coordinates from the middle of the face; the face reaches x 40, y -42..42.
const HAIR = {
  bald: { front(g, c, l) { stroke(g, [[-20, -30], [-12, -37, -2, -37]], l * 1.3, '#ffffff66') } },
  crop: { front(g, c, l) { shape(g, c, l, () => { g.moveTo(-43, 0); g.bezierCurveTo(-52, -42, -34, -62, 2, -61); g.bezierCurveTo(38, -61, 51, -38, 43, 0); g.lineTo(37, -5); g.quadraticCurveTo(37, -24, 26, -29); g.quadraticCurveTo(4, -19, -16, -31); g.quadraticCurveTo(-35, -28, -37, -5); g.closePath() }) } },
  quiff: { front(g, c, l) { shape(g, c, l, () => { g.moveTo(-43, 0); g.lineTo(-44, -28); g.bezierCurveTo(-46, -62, -8, -80, 38, -71); g.quadraticCurveTo(31, -64, 34, -58); g.bezierCurveTo(47, -48, 45, -20, 43, 0); g.lineTo(37, -5); g.quadraticCurveTo(38, -26, 28, -31); g.quadraticCurveTo(0, -27, -30, -33); g.quadraticCurveTo(-37, -24, -37, -5); g.closePath() }) } },
  bob: {
    back(g, c, l) { shape(g, darker(c, .3), l, () => { g.moveTo(-50, 24); g.bezierCurveTo(-62, -40, -44, -64, 0, -64); g.bezierCurveTo(44, -64, 62, -40, 50, 24); g.quadraticCurveTo(44, 34, 30, 31); g.lineTo(-30, 31); g.quadraticCurveTo(-44, 34, -50, 24); g.closePath() }) },
    front(g, c, l) { shape(g, c, l, () => { g.moveTo(-50, 22); g.bezierCurveTo(-62, -38, -44, -64, 0, -64); g.bezierCurveTo(44, -64, 62, -38, 50, 22); g.quadraticCurveTo(43, 27, 37, 20); g.quadraticCurveTo(41, -6, 35, -21); g.quadraticCurveTo(20, -14, 8, -20); g.quadraticCurveTo(-4, -13, -15, -20); g.quadraticCurveTo(-26, -14, -35, -21); g.quadraticCurveTo(-41, -6, -37, 20); g.quadraticCurveTo(-43, 27, -50, 22); g.closePath() }) },
  },
  long: {
    back(g, c, l, q) { shape(g, darker(c, .25), l, () => { g.moveTo(-49, -10); g.bezierCurveTo(-56, -66, 56, -66, 49, -10); g.bezierCurveTo(60, 30, 50 + q, 70, 54 + q, 100); g.quadraticCurveTo(28 + q, 110, 0, 104); g.quadraticCurveTo(-28 + q, 110, -54 + q, 100); g.bezierCurveTo(-50 + q, 70, -60, 30, -49, -10); g.closePath() }) },
    front(g, c, l, q) { for (const d of [-1, 1]) shape(g, c, l, () => { g.moveTo(-d * 5, -59); g.bezierCurveTo(d * 38, -68, d * 58, -34, d * 50, 26); g.quadraticCurveTo(d * 50 + q, 56, d * 46 + q, 66); g.quadraticCurveTo(d * 36 + q, 50, d * 38, 24); g.quadraticCurveTo(d * 40, -14, d * 26, -24); g.quadraticCurveTo(d * 8, -32, -d * 5, -59); g.closePath() }) },
  },
  curly: {
    back(g, c, l) { cloud(g, [[-42, -14, 17], [42, -14, 17], [-46, 6, 12], [46, 6, 12]], darker(c, .25), l * .5) },
    front(g, c, l) { cloud(g, [[-36, -30, 15], [-22, -46, 17], [0, -53, 18], [22, -46, 17], [36, -30, 15], [-14, -32, 11], [10, -33, 12]], c, l * .5) },
  },
  topknot: {
    back(g, c, l, q) { disc(g, 2 + q * .5, -73, 17, c, l, 15); stroke(g, [[-7, -76], [2, -84, 10, -76]], l * .6) },
    front(g, c, l) { shape(g, c, l, () => { g.moveTo(-43, 8); g.bezierCurveTo(-53, -42, -34, -62, 0, -62); g.bezierCurveTo(34, -62, 53, -42, 43, 8); g.quadraticCurveTo(38, 4, 37, -8); g.quadraticCurveTo(34, -30, 8, -37); g.quadraticCurveTo(-6, -20, -32, -20); g.quadraticCurveTo(-37, -10, -37, -2); g.quadraticCurveTo(-39, 6, -43, 8); g.closePath() }) },
  },
  buns: { back(g, c, l, q) { for (const d of [-1, 1]) disc(g, d * 36 + q * .4, -55, 15, c, l) }, front(g, c, l) { HAIR.topknot.front(g, c, l) } },
  ponytail: {
    back(g, c, l, q) { shape(g, darker(c, .2), l, () => { g.moveTo(26, -46); g.bezierCurveTo(74, -62, 78 + q, 0, 62 + q * 2, 44); g.quadraticCurveTo(50 + q, 20, 40, -8); g.closePath() }) },
    front(g, c, l) { HAIR.crop.front(g, c, l) },
  },
  buzz: { front(g, c, l) { shape(g, c, l, () => { g.moveTo(-41, -8); g.bezierCurveTo(-43, -58, 43, -58, 41, -8); g.quadraticCurveTo(37, -28, 24, -31); g.lineTo(-24, -31); g.quadraticCurveTo(-37, -28, -41, -8); g.closePath() }) } },
}

function drawEye(g, x, y, kind, blink, look, side, c, lw, t) {
  const skin = c.mask ? '#E4ECE8' : c.skin || '#F2C39A', n = lw * .8
  if (kind === 'happy') return stroke(g, [[x - 9, y + 3], [x, y - 9, x + 9, y + 3]], lw * 1.15)
  if (kind === 'closed' || blink < .18) return stroke(g, [[x - 9, y], [x, y + 5, x + 9, y]], lw * 1.15)
  const r = { normal: 8.6, half: 9, big: 10.5, shock: 12.6, star: 12.6 }[kind] || 9
  if (kind === 'star') { disc(g, x, y, r, '#FFD95A', n); star(g, x, y, r * .78 * (1 + .1 * Math.sin(t * 8)), '#FFF6D0', lw * .5, 5, .5) }
  else {
    disc(g, x, y, r, '#FBF7EA', n); g.save(); g.beginPath(); g.arc(x, y, r - n * .3, 0, 7); g.clip()
    const p = kind === 'shock' ? 2.6 : r * .52, m = r - p - 1.5; disc(g, x + look[0] * m, y + look[1] * m, p, INK); if (kind !== 'shock') disc(g, x + look[0] * m + p * .35, y + look[1] * m - p * .4, p * .32, '#fff')
    g.restore()
  }
  const lid = Math.max(kind === 'half' ? .42 : 0, 1 - blink)
  if (lid > .04) { g.save(); g.beginPath(); g.arc(x, y, r + n * .5, 0, 7); g.clip(); g.fillStyle = darker(skin, .12); g.fillRect(x - r - 3, y - r - 3, r * 2 + 6, 3 + r * 2 * lid); stroke(g, [[x - r - 3, y - r + r * 2 * lid], [x + r + 3, y - r + r * 2 * lid]], lw); g.restore() }
  if (c.lashes) for (const a of [0, .45]) stroke(g, [[x + side * r * Math.cos(a), y - r * Math.sin(a) - 1], [x + side * (r * Math.cos(a) + 4.5), y - r * Math.sin(a) - 4.5]], n)
}

function drawMouth(g, x, y, kind, open, lw) {
  const up = kind === 'smile' || kind === 'grin' || kind === 'smirk', sad = kind === 'frown' || kind === 'wavy', wide = kind === 'grin' ? 17 : 12
  open = open < .12 ? 0 : open < .4 ? .35 : open < .7 ? .65 : 1   // a few clear shapes, not a smooth slide
  if (!open && kind === 'grin') open = .45
  if (!open && kind === 'gasp') open = .3
  if (!open) {
    if (kind === 'o') return disc(g, x, y, 4.5, '#5A1F2B', lw * .8, 5.5)
    return stroke(g, { smile: [[x - 9, y - 2], [x, y + 6, x + 9, y - 2]], flat: [[x - 9, y], [x + 9, y]], frown: [[x - 9, y + 3], [x, y - 5, x + 9, y + 3]], wavy: [[x - 11, y], [x - 6, y - 5, x - 2, y], [x + 3, y + 5, x + 10, y - 1]], smirk: [[x - 8, y + 1], [x + 4, y + 5, x + 11, y - 4]] }[kind] || [[x - 8, y], [x + 8, y]], lw)
  }
  const h = 5 + 15 * open, w = kind === 'gasp' || kind === 'o' ? 7 + 5 * open : wide - (up ? 0 : 3) * open, p = () => {
    if (up) { g.moveTo(x - w, y - 4); g.quadraticCurveTo(x, y - 1, x + w, y - 4); g.bezierCurveTo(x + w, y + h, x - w, y + h, x - w, y - 4) }
    else if (sad) { g.moveTo(x - w, y + h * .55); g.bezierCurveTo(x - w, y - h * .7, x + w, y - h * .7, x + w, y + h * .55); g.quadraticCurveTo(x, y + h * .35, x - w, y + h * .55) }
    else g.ellipse(x, y + h * .15, w, h * .6, 0, 0, 7)
    g.closePath()
  }
  shape(g, '#5A1F2B', 0, p); g.save(); g.beginPath(); p(); g.clip()
  disc(g, x, y + h * .85, w * .8, '#E0726C', 0, h * .42); if (up || open > .6) { g.fillStyle = '#FBF7EA'; g.fillRect(x - 20, y - (up ? 8 : h * .5), 40, up ? 8 : 4) }
  g.restore(); shape(g, null, lw * .9, p)
}

function drawHead(g, c, r, st, lw) {
  const f = FACE[c.face] || (c.face ? die('face shape', c.face, FACE) : FACE.round), F = typeof st.face === 'object' ? { ...FACES[st.face.base || 'calm'], ...st.face } : FACES[st.face] || die('face', st.face, FACES), skin = c.skin || '#F2C39A', t = st.T, turn = r.turn
  const H = c.hair || {}, hair = HAIR[H.style || 'crop'] || die('hair style', H.style, HAIR), hc = H.color || '#3A2A35', q = Math.sin(t * 2.1) * 2.5, dark = darker(hc, .45)
  g.save(); g.translate(turn * 5, -92); g.rotate(rad(r.tilt)); g.translate(0, -36)
  if (!H.inFront) hair.back?.(g, hc, lw, q)
  if (c.hat === 'towel') disc(g, 0, -34, 46, lighter(c.hatColor || '#CFE3DD', 0), lw, 38)
  for (const d of [-1, 1]) if (d * turn < .5) { const x = d * (f[0] + 3) - turn * 7; disc(g, x, 3, 9.5, skin, lw, 11.5); stroke(g, [[x + d * 3, -2], [x - d * 3, 1, x + d * 2, 7]], lw * .55); if (c.earrings) disc(g, x, 17, 3.2, c.earrings, lw * .5) }
  shape(g, down(g, -40, 42, lighter(skin, .1), skin), 0, () => facePath(g, f))
  g.save(); g.beginPath(); facePath(g, f); g.clip(); g.fillStyle = darker(skin, .17); g.beginPath(); g.rect(-60, -60, 120, 120); g.save(); g.translate(-9, -3); facePath(g, f); g.restore(); g.fill('evenodd')
  const x0 = turn * 13, blush = F.blush
  if (c.freckles) for (const d of [-1, 1]) for (const i of [0, 1, 2]) disc(g, x0 + d * (22 + i * 4.5) - d * 4, 13 + i % 2 * 4, 1.3, darker(skin, .35))
  if (c.wrinkles) for (const d of [-1, 1]) { stroke(g, [[x0 + d * 11, 14], [x0 + d * 17, 20, x0 + d * 15, 27]], lw * .5, darker(skin, .4)); stroke(g, [[x0 + d * 10, 12], [x0 + d * 17, 15, x0 + d * 24, 11]], lw * .4, darker(skin, .35)) }
  if (blush) for (const d of [-1, 1]) for (const i of [-1, 0, 1]) stroke(g, [[x0 + d * 27 + i * 4 + 1.5, 10], [x0 + d * 27 + i * 4 - 1.5, 16]], lw * .6, '#E07A5F')
  if (F.gloom) { g.fillStyle = down(g, -40, 6, '#33507acc', '#33507a00'); g.fillRect(-60, -50, 120, 60) }
  if (c.mask) { shape(g, '#E4ECE8', 0, () => { g.save(); g.scale(.95, .96); facePath(g, f); g.restore() }); g.fillStyle = '#9FB4B455'; g.beginPath(); g.rect(-60, -60, 120, 120); g.save(); g.translate(-9, -3); facePath(g, f); g.restore(); g.fill('evenodd'); for (const d of [-1, 1]) disc(g, x0 + d * 17, -2, 14, darker(skin, .1), lw * .5, 12.5); disc(g, x0, 23, 17, darker(skin, .1), lw * .5, 12); stroke(g, [[x0 - 12, 9], [x0, 14, x0 + 12, 9]], lw * .5, '#8FA5A6') }
  g.restore(); shape(g, null, lw, () => facePath(g, f))
  if (c.beard) shape(g, c.beard, lw * .7, () => { g.moveTo(-f[0], 4); g.quadraticCurveTo(-f[0] + 6, 13, x0 - 16, 12); g.quadraticCurveTo(x0, 5, x0 + 16, 12); g.quadraticCurveTo(f[0] - 6, 13, f[0], 4); g.bezierCurveTo(f[0], 38, 24, f[1] + 7, 0, f[1] + 7); g.bezierCurveTo(-24, f[1] + 7, -f[0], 38, -f[0], 4); g.closePath() })
  drawMouth(g, x0, 24, st.mouthShape || F.mouth, st.mouth, lw)
  if (c.moustache) shape(g, c.moustache, lw * .6, () => { g.moveTo(x0, 12); g.quadraticCurveTo(x0 + 14, 10, x0 + 21, 20); g.quadraticCurveTo(x0 + 8, 21, x0, 17); g.quadraticCurveTo(x0 - 8, 21, x0 - 21, 20); g.quadraticCurveTo(x0 - 14, 10, x0, 12) })
  shape(g, null, lw * .85, () => { g.moveTo(x0 + turn * 3 + 1, 3); g.quadraticCurveTo(x0 + turn * 3 + 7, 12, x0 + turn * 3 - 1, 12) })
  for (const d of [-1, 1]) drawEye(g, x0 + d * 17, -2, F.eye, st.blink, st.look, d, c, lw, t)
  hair.front?.(g, hc, lw, q)
  if ((H.style || 'crop') !== 'bald' && H.style !== 'buzz' && H.style !== 'curly') stroke(g, [[-33, -38], [-24, -53, -6, -55]], lw * 1.1, lighter(hc, .28))
  if (H.streak) stroke(g, [[12, -56], [30, -50, 35, -30]], lw * 2.2, H.streak)
  for (const d of [-1, 1]) { const x = x0 + d * 17, y = -19 - F.brow[1], a = Math.tan(rad(F.brow[0])) * 9; if (F.eye !== 'star') stroke(g, [[x - d * 9, y + a], [x, y - 2.5, x + d * 9, y - a]], (c.brows === 'thick' ? 5.4 : 3.8), dark) }
  if (c.glasses) { const k = c.glasses === true ? INK : c.glasses; for (const d of [-1, 1]) disc(g, x0 + d * 17, -1, 14.5, '#cfeef022', lw * .95, 13.5, k); stroke(g, [[x0 - 3, -3], [x0, -6, x0 + 3, -3]], lw * .95, k); if (turn < .4) stroke(g, [[x0 - 31, -4], [-f[0], -6]], lw * .9, k); if (turn > -.4) stroke(g, [[x0 + 31, -4], [f[0], -6]], lw * .9, k) }
  const hat = c.hatColor || '#4E8C86'
  if (c.hat === 'cap') { shape(g, hat, lw, () => { g.moveTo(-45, -22); g.bezierCurveTo(-46, -72, 46, -72, 45, -22); g.quadraticCurveTo(0, -34, -45, -22) }); shape(g, darker(hat, .25), lw, () => { g.moveTo(-34, -27); g.quadraticCurveTo(turn * 26, -45, 34, -27); g.quadraticCurveTo(turn * 40 + 4, -10, -34, -27) }) }
  if (c.hat === 'beanie') { shape(g, hat, lw, () => { g.moveTo(-44, -24); g.bezierCurveTo(-44, -76, 44, -76, 44, -24); g.closePath() }); box(g, -47, -33, 94, 14, 6, darker(hat, .2), lw) }
  if (c.hat === 'headband') shape(g, hat, lw * .9, () => { g.moveTo(-45, -26); g.quadraticCurveTo(0, -46, 45, -26); g.lineTo(46, -37); g.quadraticCurveTo(0, -58, -46, -37); g.closePath() })
  if (c.hat === 'towel') { shape(g, hat, lw, () => { g.moveTo(-45, -20); g.bezierCurveTo(-54, -78, 46, -88, 45, -20); g.quadraticCurveTo(0, -38, -45, -20) }); stroke(g, [[-30, -28], [-10, -60, 26, -62]], lw * .7); stroke(g, [[4, -31], [22, -44, 32, -44]], lw * .7) }
  if (c.hat === 'sleepmask') { box(g, -30, -44, 60, 19, 9, hat, lw); for (const d of [-1, 1]) stroke(g, [[d * 15 - 6, -36], [d * 15, -31, d * 15 + 6, -36]], lw * .6) }
  // signs of feeling around the head
  if (F.sweat) for (let i = 0; i < F.sweat; i++) { const k = (t * .55 + i * .5) % 1, d = i ? -1 : 1, x = d * (f[0] - 4), y = -18 + k * 26; g.globalAlpha = Clip.clamp((1 - k) * 4); shape(g, '#A6E4EE', lw * .6, () => { g.moveTo(x, y - 9); g.quadraticCurveTo(x + 7, y + 3, x, y + 5); g.quadraticCurveTo(x - 7, y + 3, x, y - 9) }); g.globalAlpha = 1 }
  if (F.tears) for (const d of [-1, 1]) { const k = (t * .8 + (d + 1) * .2) % 1; disc(g, x0 + d * 24, 8 + k * 22, 3.6, '#A6E4EE', lw * .5, 5) }
  if (F.ticks) { const k = .8 + .2 * Math.sin(t * 14); for (const d of [-1, 1]) for (const a of [-.15, .2, .55]) { const cx = Math.cos(a), sy = -Math.sin(a); stroke(g, [[d * 60 * cx, -30 + 52 * sy], [d * (60 + 11 * k) * cx, -30 + (52 + 11 * k) * sy]], lw * .9, '#F5C674') } }
  if (F.sparkle) for (const [x, y, s, o] of [[60, -44, 11, 0], [-62, -22, 8, 1.6], [70, -18, 6, 3]]) star(g, x, y, s * (.7 + .3 * Math.sin(t * 6 + o)), '#FFD95A', lw * .4)
  if (F.vein) { g.save(); g.translate(30, -34); g.scale(1 + .12 * Math.sin(t * 9), 1 + .12 * Math.sin(t * 9)); for (const a of [0, 1, 2, 3]) { g.save(); g.rotate(a * Math.PI / 2 + .3); stroke(g, [[2, -9], [3, -3, 9, -2]], lw, '#D8493F'); g.restore() } g.restore() }
  g.restore()
}

// Draws one person. g: 0,0 = the floor between the feet, 1 = one unit. st: T, face, look, mouth, blink, hold, holdLeft, flip, shadow.
function drawPerson(g, c, r, st, lw) {
  if (st.shadow !== false) disc(g, 4, 1, 46 * r.w, '#04091266', 0, 6.5)
  const body = f => { g.save(); g.translate(r.hip[0], r.hip[1] + (r.p.sit ? 58 : 0)); g.rotate(rad(r.lean)); g.scale(1, 1 + r.bob * .004); f(); g.restore() }
  const arms = z => { if (r.p.lz === z) drawArm(g, c, r, false, lw, st); if (r.p.rz === z) drawArm(g, c, r, true, lw, st) }
  const H = HAIR[c.hair?.style]
  if (c.hair?.style === 'long') body(() => { g.save(); g.translate(r.turn * 5, -92); g.rotate(rad(r.tilt)); g.translate(0, -36); H.back(g, c.hair.color || '#3A2A35', lw, Math.sin(st.T * 2.1) * 2.5); g.restore() })
  body(() => arms(0)); if (!r.p.sit) drawLegs(g, c, r, lw)
  body(() => { drawTorso(g, c, r, lw); arms(1) })
  body(() => drawHead(g, c.hair?.style === 'long' ? { ...c, hair: { ...c.hair, inFront: 1 } } : c, r, st, lw))
  if (r.p.sit) drawLegs(g, c, r, lw)
  body(() => arms(2))
}

// ---------- things to hold or to put into a picture ----------
// Each is drawn around 0,0 (the place of the hand), about 40 units large. A place file may add more: props: { name(g, lw, T) {} }
const PROPS = {
  phone(g, l) { box(g, -9, -24, 18, 33, 4, '#26324A', l); box(g, -6.5, -20, 13, 24, 2, '#BFE9E4') },
  torch(g, l) { box(g, -14, -6, 26, 12, 4, '#3E5664', l); poly(g, [[10, -7], [21, -11], [21, 11], [10, 7]], '#D9D2BC', l); disc(g, 22, 0, 4, '#FFF1C2', l * .7, 11) },
  spoon(g, l) { g.rotate(-.5); box(g, -2, -24, 4, 30, 2, '#D9D2BC', l * .8); disc(g, 0, -29, 6, '#D9D2BC', l * .8, 8) },
  mug(g, l) { shape(g, null, l * 2.4, () => g.arc(14, -9, 8, -1.4, 1.4)); box(g, -13, -22, 26, 28, 5, '#5FBDB0', l) },
  plate(g, l) { disc(g, 0, -4, 25, '#E8E2CE', l, 25); disc(g, 0, -4, 15, null, l * .7, 15) },
  book(g, l) { box(g, -16, -26, 32, 38, 3, '#7A4E68', l); box(g, -9, -18, 18, 8, 2, '#D9D2BC', l * .6) },
  money(g, l) { for (const a of [-.35, 0, .35]) { g.save(); g.rotate(a); box(g, -9, -36, 18, 34, 2, '#7FB98C', l * .8); disc(g, 0, -19, 5, '#D7EBCB', l * .5); g.restore() } },
  bag(g, l) { shape(g, null, l * 1.6, () => g.arc(0, 6, 9, Math.PI, 0)); shape(g, '#D9D2BC', l, () => { g.moveTo(-17, 6); g.lineTo(17, 6); g.lineTo(21, 44); g.lineTo(-21, 44); g.closePath() }) },
  broom(g, l) { box(g, -2.5, -60, 5, 120, 2, '#A06A48', l); poly(g, [[-8, 58], [8, 58], [17, 86], [-17, 86]], '#E2B45E', l) },
  box(g, l) { box(g, -24, -30, 48, 36, 3, '#B98B5E', l); box(g, -5, -30, 10, 36, 0, '#D9C08C', l * .6) },
  basin(g, l) { shape(g, down(g, -20, 14, '#8FB4BE', '#5E8390'), l, () => { g.moveTo(-32, -14); g.lineTo(32, -14); g.quadraticCurveTo(28, 14, 18, 14); g.lineTo(-18, 14); g.quadraticCurveTo(-28, 14, -32, -14) }); disc(g, 0, -14, 34, '#B9D3D6', l, 6) },
  ball(g, l) { disc(g, 0, 0, 15, '#C9635A', l); stroke(g, [[-14, -4], [0, 6, 14, -4]], l * .7) },
  bang(g, l, T) { g.save(); g.rotate(T * .6); star(g, 0, 0, 34, '#F5C674', l, 9, .58); g.restore(); star(g, 0, 0, 18, '#FFF1C2', 0, 9, .6) },
}
function prop(name) {
  for (const p of Object.values(Clip.places)) if (p.props?.[name]) return p.props[name]
  return PROPS[name] || die('prop', name, PROPS)
}
