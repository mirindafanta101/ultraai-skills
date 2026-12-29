// People and animals, drawn only from the design fields of cast. Local units: a head is 200 high, the feet stand on y = 0.
const MOODS = {   // smile, brow height, brow tilt (+ = worried), eyelids (1 = normal)
  calm: [0, 0, 0, 1], smile: [.75, .15, 0, .92], happy: [1, .4, 0, 1.05], sad: [-.65, .1, .75, .8], worried: [-.35, .35, .8, 1.08], scared: [-.25, 1, .6, 1.38],
  surprised: [0, 1, .1, 1.38], angry: [-.55, -.7, -.95, .88], sly: [.6, -.15, -.35, .6], tired: [-.15, -.1, .3, .55], asleep: [.1, 0, .1, 0],
}
// Hands from the middle of the shoulders: x, y of the wrist (l = left in the picture) and the shape of each hand
const POSES = {
  rest: { l: [-88, 246], r: [88, 246] }, hold: { l: [-52, 146], r: [52, 146], lh: 'fist', rh: 'fist' }, carry: { l: [-88, 246], r: [104, 118], rh: 'fist' },
  chin: { l: [-88, 246], r: [46, -8], rh: 'rest' }, mouth: { l: [-34, -42], r: [34, -42] }, wave: { l: [-88, 246], r: [186, -72], rh: 'open' },
  point: { l: [-88, 246], r: [188, 26], rh: 'point' }, reach: { l: [-88, 246], r: [168, 128], rh: 'open' }, give: { l: [-60, 150], r: [120, 126], lh: 'fist', rh: 'open' },
  hips: { l: [-72, 176], r: [72, 176], lh: 'fist', rh: 'fist' }, up: { l: [-172, -140], r: [172, -140], lh: 'open', rh: 'open' }, belly: { l: [-26, 160], r: [26, 172] },
}

const lineFor = g => { const m = g.getTransform(), s = Math.hypot(m.a, m.b); return Clip.clamp(2.5 + s * 1.25, 2.4, 6.6) / s }
// tubes with one common outline: [[points], width]
function tubes(g, list, fill, L) {
  const run = (extra, color) => list.forEach(([pts, w]) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.lineWidth = w + extra; g.strokeStyle = color; g.lineJoin = g.lineCap = 'round'; g.stroke() })
  if (L) run(L * 2, INK); run(0, fill)
}
// Fingers point to +x. kind: rest, open, fist, point
function hand(g, kind, skin, L, nails = shade(skin, .45)) {
  const f = { rest: [[-10, 42, -.12], [-4, 47, -.03], [3, 45, .07], [9, 38, .18]], open: [[-11, 42, -.42], [-4, 49, -.13], [4, 47, .13], [11, 39, .42]], point: [[-9, 52, -.06], [-2, 25, 0], [5, 24, 0], [11, 21, 0]], fist: [[-10, 25, 0], [-3, 27, 0], [4, 26, 0], [11, 22, 0]] }[kind] || []
  const tips = f.map(([y, l, a]) => [10 + Math.cos(a) * l, y + Math.sin(a) * l, y]), th = kind === 'fist' ? [[8, -14], [24, -13], [29, -2]] : kind === 'open' ? [[6, -12], [18, -28], [27, -36]] : [[6, -12], [20, -21], [31, -22]]
  tubes(g, [[[[0, 0], [10, 0]], 27], ...tips.map(p => [[[10, p[2]], [p[0], p[1]]], 9.4]), [th, 9.6]], skin, L)
  g.save(); g.globalAlpha = .55; for (let i = 0; i < 3; i++) { const a = tips[i], b = tips[i + 1], e = Math.min(a[0], b[0]); stroke(g, [[17, (a[2] + b[2]) / 2], [e, (a[1] + b[1]) / 2 + .4]], INK, L * .5) }
  for (let i = 0; i < 3; i++) stroke(g, [[-4, -7 + i * 6], [8, -7 + i * 6.6]], shade(skin, -.4), L * .3); g.restore()
  if (kind !== 'fist') tips.forEach((p, i) => { if (kind !== 'point' || !i) shape(g, oval(p[0] - .5, p[1], 3.6, 2.7), nails, L * .28, alpha(INK, .6)) })
}
// one arm from the shoulder to the wrist; o: skin, sleeve (colour), long, w, kind, elbow (+1 / -1), hold, reach (longer than usual)
function arm(g, sx, sy, wx, wy, o) {
  const k = o.k || 1, z = o.reach || 1, a = 132 * k * z, b = 126 * k * z, L = o.L; let dx = wx - sx, dy = wy - sy, d = Math.hypot(dx, dy) || 1
  const m = Math.min(d, (a + b) * .998); dx *= m / d; dy *= m / d; d = m; wx = sx + dx; wy = sy + dy
  const q = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - q * q)), s = o.elbow || 1
  // of the two possible elbows the one that hangs lower and farther out
  const rate = p => p[1] + p[0] * s * .35 - (o.k && s * (p[0] - sx) < -30 ? 1000 : 0)   // never across the chest
  let [ex, ey] = [1, -1].map(n => [sx + dx * q / d + n * dy / d * h, sy + dy * q / d - n * dx / d * h]).sort((a, b) => rate(b) - rate(a))[0]
  // a hand at the face: the arm points at the viewer, so it looks shorter and the elbow hangs low beside the chest
  const near = o.k ? Clip.clamp((135 * k - d) / (45 * k)) * Clip.clamp((sy + 60 * k - wy) / (45 * k)) : 0; ex = Clip.lerp(ex, sx + s * 20 * k, near); ey = Clip.lerp(ey, sy + 78 * k, near)
  const ang = Math.atan2(wy - ey, wx - ex), w = o.w || 34, skinW = w * .74, at = (p, z, u, v) => [p[0] + (z[0] - p[0]) * u, p[1] + (z[1] - p[1]) * u, v]
  const S = [sx, sy], E = [ex, ey], Wr = [wx, wy]
  const behind = o.hold && PROPS[o.hold.name || o.hold], thing = () => { g.save(); g.translate(wx + Math.cos(ang) * 22 + (o.hold.dx || 0), wy + Math.sin(ang) * 22 + (o.hold.dy || 0)); g.rotate((o.hold.along ? ang + Math.PI / 2 : 0) + (o.hold.rot || 0)); if (o.hold.size) g.scale(o.hold.size, o.hold.size); behind(g, typeof o.hold === 'object' ? o.hold : {}, 0, 0); g.restore() }
  tubes(g, [[[S, E, Wr], skinW]], o.skin, L)
  g.save(); g.globalAlpha = .3; tubes(g, [[[S, E, Wr].map(p => [p[0] - Math.sin(ang) * skinW * -.2 - 2, p[1]]), skinW * .34]], shade(o.skin, .35), 0); g.restore()
  if (behind) thing()
  g.save(); g.translate(wx, wy); g.rotate(ang); if (Math.cos(ang) * s < 0) g.scale(1, -1); hand(g, o.kind || 'rest', o.skin, L); g.restore()
  if (o.sleeve) {
    const end = o.long ? at(E, Wr, .9) : at(S, E, .72), path = o.long ? [S, E, end] : [S, end]; tubes(g, [[path, w]], o.sleeve, L)
    g.save(); g.globalAlpha = .3; tubes(g, [[path.map(p => [p[0] - w * .16, p[1]]), w * .3]], shade(o.sleeve, .5), 0); g.restore()
    const fold = (p, z, u, c) => { const x = p[0] + (z[0] - p[0]) * u, y = p[1] + (z[1] - p[1]) * u, n = Math.atan2(z[1] - p[1], z[0] - p[0]) + Math.PI / 2, r = w * .47; stroke(g, [[x + Math.cos(n) * r, y + Math.sin(n) * r], [x + Math.cos(n - Math.PI / 2) * w * c, y + Math.sin(n - Math.PI / 2) * w * c], [x - Math.cos(n) * r * .45, y - Math.sin(n) * r * .45]], alpha(shade(o.sleeve, -.7), .55), L * .55) }
    fold(S, E, .3, .16); fold(S, E, .52, .13); if (o.long) { fold(S, E, .8, .2); fold(E, end, .15, -.16); fold(E, end, .42, .14); fold(E, end, .66, .1) }
    const c = o.long ? [E, end] : [S, end], n = Math.atan2(c[1][1] - c[0][1], c[1][0] - c[0][0]), cx = end[0] + Math.cos(n) * w * .25, cy = end[1] + Math.sin(n) * w * .25
    g.save(); g.translate(cx, cy); g.rotate(n); shape(g, box(-w * .16, -w * .54, w * .32, w * 1.08, w * .12), shade(o.sleeve, .12), L); g.restore()
  }
}

function pattern(g, kind, color, x, y, w, h) {
  const r = Clip.rng(21); if (!kind || kind === 'plain') { for (let i = 0; i < w; i += 5) { g.fillStyle = alpha(shade(color, -.5), .07); g.fillRect(x + i, y, 1.6, h) } return }
  if (kind === 'stripes') for (let i = 0; i < w; i += 17) { g.fillStyle = alpha(shade(color, -.5), .45); g.fillRect(x + i, y, 5, h) }
  if (kind === 'check') { g.fillStyle = alpha(shade(color, -.55), .3); for (let i = 0; i < w; i += 24) g.fillRect(x + i, y, 10, h); for (let i = 0; i < h; i += 24) g.fillRect(x, y + i, w, 10) }
  if (kind === 'dots') for (let j = 0; j * 17 < h; j++) for (let i = 0; i * 20 < w; i++) shape(g, oval(x + i * 20 + (j % 2) * 10, y + j * 17, 3, 3), shade(color, .6), 0)
  if (kind === 'flowers') for (let i = 0; i < w * h / 1100; i++) { const a = x + r() * w, b = y + r() * h, c = ['#b8402c', '#e4b04a', '#f0e2b8'][i % 3]; for (let j = 0; j < 5; j++) shape(g, oval(a + Math.cos(j * 1.257) * 5, b + Math.sin(j * 1.257) * 5, 4, 4), c, 0); shape(g, oval(a, b, 2.6, 2.6), '#5d3a1c', 0) }
}

// ---------- hair ----------
const strands = (g, n, f, color, L, seed = 3) => { const r = Clip.rng(seed); for (let i = 0; i < n; i++) stroke(g, f(i / (n - 1), r), alpha(shade(color, i % 3 ? -.55 : .38), i % 3 ? .6 : .5), L * (i % 3 ? .42 : .55)) }
const capPath = (x, y) => g => { g.moveTo(-77, 22); g.bezierCurveTo(-96, -62, -62, -119, 0, -119); g.bezierCurveTo(62, -119, 96, -62, 77, 22); g.quadraticCurveTo(70, 8, 67, -8); g.quadraticCurveTo(58, -48, x, y); g.quadraticCurveTo(-58, -48, -67, -8); g.quadraticCurveTo(-70, 8, -77, 22) }
function hairBack(g, h, t, L) {
  const c = h.color, sway = Math.sin(t * 1.5) * 2.5
  if (h.style === 'long' || h.style === 'bob') { const b = h.style === 'long' ? 205 : 88, p = smooth([[0, -112], [-80, -60], [-92, 20], [-94 + sway, b * .7], [-78 + sway, b], [0, b + 6], [78 + sway, b], [94 + sway, b * .7], [92, 20], [80, -60]]); shape(g, p, shade(c, -.2), L); inside(g, p, () => strands(g, 46, q => { const x = -92 + q * 184; return [[x * .8, -60], [x, 30], [x + sway, b + 8]] }, c, L)) }
  if (h.style === 'ponytail') { const s = h.side === 'l' ? -1 : 1, p = smooth([[s * 56, -58], [s * 104, -30], [s * (118 + sway), 60], [s * (100 + sway * 2), 158], [s * (78 + sway * 2), 100], [s * 74, 20]]); shape(g, p, c, L); inside(g, p, () => strands(g, 18, q => [[s * (56 + q * 20), -50], [s * (74 + q * 42 + sway), 40], [s * (84 + q * 20 + sway * 2), 160]], c, L)); shape(g, oval(s * 76, -38, 9, 17, s * -.5), h.tie || '#b8402c', L) }
  if (h.style === 'bun') { shape(g, oval(0, -124, 40, 33), c, L); inside(g, oval(0, -124, 40, 33), () => strands(g, 16, q => [[-40 + q * 60, -152], [-14 + q * 34, -128 + q * 10], [-34 + q * 74, -96]], c, L)); if (h.tie) stroke(g, [[-30, -106], [0, -112], [30, -106]], h.tie, 6) }
  if (h.style === 'curly') { const r = Clip.rng(5); tubes(g, Array.from({ length: 22 }, (_, i) => { const a = Math.PI * (.86 + 1.28 * i / 21); return [[[Math.cos(a) * 76, -28 + Math.sin(a) * 82], [Math.cos(a) * 76 + .1, -28 + Math.sin(a) * 82]], 40 + r() * 12] }), c, L) }
}
function hairFront(g, h, t, L) {
  const c = h.color, s0 = h.style
  if (s0 === 'bald') { for (const s of [-1, 1]) { const p = smooth([[s * 66, -22], [s * 82, -30], [s * 84, 10], [s * 72, 26]]); shape(g, p, c, L); inside(g, p, () => strands(g, 8, q => [[s * (64 + q * 20), -34], [s * (68 + q * 18), 30]], c, L)) } return }
  if (s0 === 'short' || s0 === 'crop') {
    const z = s0 === 'crop' ? 14 : 0, p = g => { g.moveTo(-76, 10); g.bezierCurveTo(-96, -66, -60, -120 + z * .4, 2, -120 + z * .4); g.bezierCurveTo(64, -120 + z * .4, 96, -62, 76, 10); g.lineTo(67, -14); g.lineTo(62, -44 - z); const n = 7; for (let i = 1; i <= n; i++) { const x = 62 - i * 124 / n; g.quadraticCurveTo(x + 11, -34 - z - (i % 3) * 5, x, -52 - z + (i % 2) * 5) } g.lineTo(-67, -14); g.closePath() }
    shape(g, p, vgrad(g, -120, 0, shade(c, .12), c), L); inside(g, p, () => strands(g, 54, (q, r) => { const x = -84 + q * 168; return [[8 + (q - .5) * 60, -121 + Math.abs(q - .5) * 14], [x * .72, -92 + r() * 8], [x, Math.abs(x) > 60 ? 8 : -36]] }, c, L)); return
  }
  if (s0 === 'curly') { const r = Clip.rng(8); for (let i = 0; i < 46; i++) { const a = Math.PI * (1 + r()), d = .58 + r() * .42, x = Math.cos(a) * 78 * d, y = -34 + Math.sin(a) * 82 * d; if (y > -50 && Math.abs(x) < 52) continue; shape(g, oval(x, y, 13, 12), shade(c, (r() - .4) * .3), L * .5, alpha(shade(c, -.7), .8)); stroke(g, [[x - 6, y + 2], [x, y - 6], [x + 5, y]], alpha(shade(c, .45), .5), L * .4) } return }
  const px = s0 === 'side' ? 34 : h.part || 0, py = s0 === 'side' ? -72 : -68, p = capPath(px, py)
  shape(g, p, vgrad(g, -120, 10, shade(c, .14), c, shade(c, -.2)), L)
  inside(g, p, () => { for (const s of [-1, 1]) strands(g, 30, q => [[px, -119 + q * 50], [px + s * (80 - q * 34 - s * px * .6), -116 + q * 58], [s * (88 - q * 20), -24 + q * 44]], c, L, 4) }); stroke(g, [[px, -118], [px, py]], alpha(shade(c, -.8), .9), L * .7)
  if (s0 === 'long') for (const s of [-1, 1]) { const w = Math.sin(t * 1.5 + s) * 2, q0 = smooth([[s * 66, -22], [s * 84, 10], [s * (92 + w), 110], [s * (80 + w), 196], [s * (58 + w), 190], [s * (66 + w), 100], [s * 70, 30]]); shape(g, q0, c, L); inside(g, q0, () => strands(g, 13, q => [[s * (64 + q * 22), -24], [s * (64 + q * 32 + w), 100], [s * (56 + q * 28 + w), 200]], c, L)) }
}

// ---------- face ----------
function eye(g, s, c, st, L, open) {
  const e = c.eyes || {}, z = (e.size || 1), far = Math.sign(st.turn) === s ? 1 - Math.abs(st.turn) * .2 : 1, w = 17 * z * far, x = s * 32 + st.turn * 15, y = 0, h = 9.4 * z * Math.min(1.45, Math.max(0, open))
  g.save(); g.translate(x, y); g.scale(s, 1)
  soft(g, 0, -4, 27, shade(c.skin, -.55), .34, 21)
  const p = g => { g.moveTo(-w, 2); g.quadraticCurveTo(-w * .1, -h * 2.05, w, -1.5); g.quadraticCurveTo(w * .1, h * 1.5, -w, 2) }
  const lash = (y0, up) => { if (e.lashes) for (let i = 0; i < 4; i++) stroke(g, [[w * (.98 - i * .22), y0(i)], [w * (1.28 - i * .22), y0(i) - up * (7 - i)]], INK, L * .6) }
  if (open < .12) { stroke(g, [[-w, 1], [0, 6], [w, 0]], INK, L * 1.15); lash(() => 2, -.8) } else {
    shape(g, p, '#f7eedb', 0)
    inside(g, p, () => {
      const r = 10.6 * z, ix = Clip.clamp(st.lookx, -1, 1) * 8 * z * s, iy = -1 + Clip.clamp(st.looky, -1, 1) * 4.5 * z, col = e.color || '#6b3d1c'
      shape(g, oval(ix, iy, r, r), col, L * .6); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; stroke(g, [[ix + Math.cos(a) * r * .45, iy + Math.sin(a) * r * .45], [ix + Math.cos(a) * r * .92, iy + Math.sin(a) * r * .92]], alpha(shade(col, i % 2 ? .4 : -.5), .6), L * .26) }
      shape(g, oval(ix, iy, r * .48, r * .48), '#1a0e08', 0); shape(g, oval(ix - r * .3 * s, iy - r * .36, r * .24, r * .24), '#fffaf0', 0); shape(g, oval(ix + r * .32 * s, iy + r * .32, r * .11, r * .11), alpha('#fffaf0', .85), 0)
      g.fillStyle = alpha(INK, .2); g.fillRect(-w, -h * 1.1, w * 2, h * .5)
    })
    stroke(g, [[-w, 2], [-w * .5, -h * .82], [0, -h * 1.02], [w * .5, -h * .84], [w, -1.5]], INK, L * 1.15); stroke(g, [[-w * .7, 2 + h * .3], [0, h * .76], [w * .8, h * .2]], alpha(INK, .55), L * .45); lash(i => -1.5 - h * [.05, .5, .78, .95][i], 1)
    stroke(g, [[-w * .8, -h * .75 - 3], [0, -h * 1.05 - 5.5], [w * .9, -h * .6 - 3]], alpha(shade(c.skin, -.65), .6), L * .45)
  }
  g.restore()
}
function mouthShape(g, c, st, L, m) {
  const x = st.turn * 14, y = 62, sm = st.smile, w = 19 + sm * 6 - m * 3, lip = c.lips || mixc(c.skin, '#a23a2c', .55); g.save(); g.translate(x, y); g.scale(1 - Math.abs(st.turn) * .1, 1)
  if (m < .1) {
    g.beginPath(); smooth([[-w, -sm * 6], [-w * .4, -3 + sm * 1.2], [0, -1.6 + sm * 2.4], [w * .4, -3 + sm * 1.2], [w, -sm * 6], [w * .5, 5 + sm * 3.4], [0, 7 + sm * 3.4], [-w * .5, 5 + sm * 3.4]])(g); g.fillStyle = alpha(lip, .75); g.fill()
    stroke(g, [[-w, -sm * 6], [-w * .4, 1 + sm * 2], [0, 2 + sm * 3.2], [w * .4, 1 + sm * 2], [w, -sm * 6]], INK, L * .8)
  } else {
    const h = 4 + m * 16, p = g => { g.moveTo(-w, -sm * 5); g.quadraticCurveTo(-w * .5, -h * .42 - 2, 0, -h * .26); g.quadraticCurveTo(w * .5, -h * .42 - 2, w, -sm * 5); g.quadraticCurveTo(w * .7, h, 0, h); g.quadraticCurveTo(-w * .7, h, -w, -sm * 5) }
    g.save(); g.scale(1.14, 1.16); g.beginPath(); p(g); g.fillStyle = lip; g.fill(); g.restore(); shape(g, p, '#3a120d', L * .7)
    inside(g, p, () => { shape(g, oval(0, h * 1.02, w * .66, h * .5), '#a8473d', 0); g.fillStyle = '#f5ecd8'; g.fillRect(-w * .72, -h, w * 1.44, h * .8 + 2) })
  }
  for (const s of [-1, 1]) stroke(g, [[s * (w + 2), -sm * 6 - 3], [s * (w + 4.5), -sm * 6 + 1]], alpha(shade(c.skin, -.6), .6), L * .5); stroke(g, [[-7, 15 + m * 9], [0, 17 + m * 9], [7, 15 + m * 9]], alpha(shade(c.skin, -.6), .45), L * .5); g.restore()
}
function head(g, c, st, t, L, m, seed) {
  const sk = c.skin, tn = st.turn, j = c.jaw || 1, F = smooth([[0, -99], [46, -88], [70, -44], [72, 6], [62 * (.5 + j / 2), 50], [34 * j, 87], [0, 99], [-34 * j, 87], [-62 * (.5 + j / 2), 50], [-72, 6], [-70, -44], [-46, -88]])
  for (const s of [-1, 1]) { const w = 13 * (1 - s * tn * .55), x = s * 74 - tn * 5; shape(g, oval(x, 8, w, 23, s * .1), shade(sk, -.08), L); stroke(g, [[x + s * w * .3, -4], [x + s * w * .5, 6], [x - s * w * .1, 14]], alpha(shade(sk, -.7), .7), L * .55); if (c.earring) shape(g, oval(x + s * 2, 34, 4.4, 6), c.earring, L * .5) }
  const q = g.createRadialGradient(-12, -20, 12, 0, 0, 122); q.addColorStop(0, shade(sk, .16)); q.addColorStop(.5, sk); q.addColorStop(1, shade(sk, -.36)); shape(g, F, q, L)
  inside(g, F, () => {
    for (const s of [-1, 1]) soft(g, s * 42 + tn * 12, 40, 27, c.blush || '#c0402c', .33, 20)
    if (c.stubble) soft(g, tn * 10, 78, 50, '#2c211c', .42, 30)
    const r = Clip.rng(seed * 7 + 1); if (c.marks === 'freckles') for (let i = 0; i < 22; i++) shape(g, oval((i % 2 ? 1 : -1) * (22 + r() * 34) + tn * 14, 24 + r() * 22, 1.8, 1.6), alpha(shade(sk, -.55), .65), 0)
    if (c.marks === 'mole') shape(g, oval(28 + tn * 14, 52, 3.2, 3.2), '#2c1710', 0)
    const old = c.wrinkles || 0; if (old) {
      const ln = (p, a = .6) => stroke(g, p.map(v => [v[0] + tn * 13, v[1]]), alpha(shade(sk, -.7), a * old), L * .55)
      for (let i = 0; i < 3; i++) ln([[-36 + i * 4, -46 + i * 9], [0, -50 + i * 9], [36 - i * 4, -46 + i * 9]], .5)
      for (const s of [-1, 1]) { ln([[s * 17, 40], [s * 30, 54], [s * 31, 72]]); ln([[s * 20, 14], [s * 32, 18], [s * 46, 13]]); ln([[s * 23, 20], [s * 33, 23], [s * 43, 19]], .4); for (let i = -1; i < 2; i++) ln([[s * 53, 2 + i * 3], [s * 63, 1 + i * 8]], .5); ln([[s * 50, 44], [s * 46, 62]], .35) }
    }
  })
  const lid = st.lids * (st.lids < .15 ? 1 : Clip.blink(t, seed)); eye(g, -1, c, st, L, lid); eye(g, 1, c, st, L, lid)
  soft(g, tn * 20 + 6, 26, 15, shade(sk, -.5), .3, 24); const nx = tn * 21; stroke(g, [[nx + 4 + tn * 4, 6], [nx + 6 + tn * 5, 24], [nx + 9 + tn * 3, 31]], alpha(shade(sk, -.75), .65), L * .65); for (const s of [-1, 1]) stroke(g, [[nx + s * 9, 34], [nx + s * 5, 37], [nx + s * 2, 35.5]], shade(sk, -.75), L * .85)
  const bc = c.brows?.color || c.hair?.color || '#2a1a12', bw = c.brows?.w || 1
  for (const s of [-1, 1]) { const x = s * 32 + tn * 15, y = -24 - st.browy * 9, k = st.brow * 7, a = [x - s * 17, y - k + 2], b = [x + s * 20, y + k + 1], mid = [x + s * 3, y - 5]; shape(g, smooth([a, mid, b, [mid[0], mid[1] + 5 * bw], [a[0], a[1] + 6 * bw]]), bc, 0); for (let i = 0; i < 9; i++) { const q0 = .06 + i / 10, bx = a[0] + (b[0] - a[0]) * q0, by = a[1] + (b[1] - a[1]) * q0 - Math.sin(q0 * 3.14) * 5; stroke(g, [[bx, by + 4 * bw], [bx + s * 4, by + .5]], shade(bc, i % 2 ? -.35 : .3), L * .3) } }
  mouthShape(g, c, st, L, m)
  if (c.moustache) for (const s of [-1, 1]) shape(g, smooth([[tn * 16, 47], [tn * 16 + s * 13, 45], [tn * 16 + s * 27, 55], [tn * 16 + s * 12, 53], [tn * 16, 52]]), c.moustache === true ? bc : c.moustache, L * .4)
  if (c.hair) hairFront(g, c.hair, t, L)
  if (c.glasses) { const gc = c.glasses === true ? '#3a2418' : c.glasses; for (const s of [-1, 1]) { shape(g, oval(s * 32 + tn * 15, 1, 25, 21), alpha('#e8f0e0', .13), L * 1.2, gc); stroke(g, [[s * 57 + tn * 14, -3], [s * 73, -6]], gc, L * 1.1) } stroke(g, [[-7 + tn * 15, -2], [tn * 15, -6], [7 + tn * 15, -2]], gc, L * 1.2) }
  if (c.hat) { const hc = c.hat.color || '#c79a4a'; if (c.hat.kind === 'cap') { shape(g, g => { g.moveTo(-82, -46); g.bezierCurveTo(-92, -154, 92, -154, 82, -46); g.quadraticCurveTo(0, -66, -82, -46) }, vgrad(g, -130, -46, shade(hc, .15), shade(hc, -.15)), L); shape(g, smooth([[-70, -54], [0, -66], [70, -54], [58, -36], [0, -44], [-58, -36]]), shade(hc, -.25), L) } else { shape(g, smooth([[-138, -50], [-60, -76], [0, -84], [60, -76], [138, -50], [0, -34]]), shade(hc, -.05), L); shape(g, g => { g.moveTo(-70, -66); g.quadraticCurveTo(-44, -146, 0, -148); g.quadraticCurveTo(44, -146, 70, -66); g.quadraticCurveTo(0, -84, -70, -66) }, vgrad(g, -148, -66, shade(hc, .2), hc), L); for (let i = 0; i < 9; i++) stroke(g, [[-60 + i * 15, -70], [(-60 + i * 15) * .5, -138]], alpha(shade(hc, -.6), .4), L * .4) } }
}

const bodyScale = c => ((c.heads || 4.7) - 1) * 200 / 740
const faceY = c => -740 * bodyScale(c) - 90   // middle of the face above the feet

function person(g, id, c, st, t) {
  if (!c.skin) throw new Error(`cast.${id}: "skin" is missing`)
  const L = lineFor(g), k = bodyScale(c), B = c.build || 1, seed = [...id].reduce((s, x) => s + x.charCodeAt(0), 0) % 23 + 1, m = Clip.mouth(t, id), top = c.top || {}, bot = c.bottom || {}, tc = top.color || '#b9a47a', bc = bot.color || '#4a4038'
  const br = Math.sin(t * 1.8 + seed) * 1.6, shY = -688 * k + br, hip = -420 * k, talk = Clip.lineAt(t)?.who === id ? Math.sin(t * 5.2 + seed) * .016 + m * .012 : 0, tilt = st.tilt * .1 + talk + Math.sin(t * .9 + seed) * .006
  shadow(g, 0, 2, 120 * B, .6, 18)
  const hd = draw => { g.save(); g.translate(st.lean * 40, 0); g.translate(0, -738 * k + br); g.rotate(tilt); g.translate(0, -92 - m * 1.6); draw(); g.restore() }
  g.save()
  hd(() => c.hair && hairBack(g, c.hair, t, L))
  // legs
  const ph = st.walk * TAU, legs = [-1, 1].map(s => { const sw = st.step * Math.sin(ph + (s > 0 ? Math.PI : 0)), up = st.step * Math.max(0, Math.cos(ph + (s > 0 ? Math.PI : 0))), fx = s * 29 * B + sw * 62 * k, fy = -12 - up * 30 * k; return { s, h: [s * 28 * B, hip], n: [(s * 28 * B + fx) / 2 + st.step * Math.sign(st.turn || 1) * 10, (hip + fy) / 2 - up * 10], f: [fx, fy] } })
  for (const l of legs) {
    shape(g, smooth([[l.f[0] - 19, 6 + l.f[1]], [l.f[0] - 17, -12 + l.f[1]], [l.f[0], -20 + l.f[1]], [l.f[0] + 17, -12 + l.f[1]], [l.f[0] + 19 + st.turn * 12, 6 + l.f[1]], [l.f[0], 12 + l.f[1]]]), c.shoes || '#3a2418', L)
    if (bot.kind === 'trousers' || !bot.kind) { tubes(g, [[[l.h, l.n, [l.f[0], l.f[1] - 22]], 50 * B]], bc, L); g.save(); g.globalAlpha = .3; tubes(g, [[[l.h, l.n, [l.f[0], l.f[1] - 22]].map(p => [p[0] - 8, p[1]]), 13]], shade(bc, .4), 0); g.restore() } else { tubes(g, [[[l.h, l.n, [l.f[0], l.f[1] - 14]], 27 * B]], c.skin, L); if (bot.kind === 'shorts') tubes(g, [[[l.h, [(l.h[0] + l.n[0]) / 2, (l.h[1] + l.n[1]) / 2 + 20]], 60 * B]], bc, L) }
  }
  if (bot.kind === 'skirt' || bot.kind === 'sarong') {
    const y = bot.kind === 'skirt' ? -170 * k : -76 * k, w = (bot.kind === 'skirt' ? 92 : 74) * B, sw = Math.sin(ph) * st.step * 14, p = g => { g.moveTo(-58 * B, hip - 60 * k); g.lineTo(58 * B, hip - 60 * k); g.quadraticCurveTo(w, hip + 40, w + sw, y); g.quadraticCurveTo(0, y + 14, -w + sw, y); g.quadraticCurveTo(-w, hip + 40, -58 * B, hip - 60 * k) }
    shape(g, p, vgrad(g, hip, y, bc, shade(bc, -.2)), L); inside(g, p, () => { pattern(g, bot.pattern, bc, -110, hip - 70, 220, 420); if (bot.kind === 'sarong') { g.fillStyle = alpha(bot.hem || shade(bc, .4), .8); g.fillRect(-130, y - 40, 260, 22); for (let i = -120; i < 130; i += 18) shape(g, poly([[i, y - 40], [i + 9, y - 58], [i + 18, y - 40]]), bot.hem || shade(bc, .4), 0) } for (let i = -3; i < 4; i++) stroke(g, [[i * 16, hip - 30], [i * 25, y + 8]], alpha(shade(bc, -.7), .4), L * .5) })
  }
  // body
  g.translate(st.lean * 20, 0)
  const n = [[-24, -716 * k], [-52 * B, -706 * k], [-74 * B, -684 * k], [-67 * B, -560 * k], [-64 * B, -480 * k], [-68 * B, hip + 14], [0, hip + 22], [68 * B, hip + 14], [64 * B, -480 * k], [67 * B, -560 * k], [74 * B, -684 * k], [52 * B, -706 * k], [24, -716 * k], [0, -706 * k]].map(p => [p[0], p[1] + br]), body = smooth(n)
  const al = 'rest', side = s => ({ s, x: st[s < 0 ? 'lx' : 'rx'] * k, y: shY + st[s < 0 ? 'ly' : 'ry'] * k, kind: st[s < 0 ? 'lh' : 'rh'] || al, hold: (st.hold || {})[s < 0 ? 'l' : 'r'] })
  const drawArm = a => arm(g, a.s * 70 * B, shY + 14, a.x, a.y, { k, L, skin: c.skin, sleeve: top.kind === 'none' ? null : tc, long: top.sleeve === 'long', w: 38 * Math.sqrt(B), kind: a.kind, hold: a.hold, elbow: a.s }), arms = [side(-1), side(1)], high = a => a.y < shY + 60 * k
  shape(g, body, vgrad(g, -716 * k, hip, shade(tc, .12), tc, shade(tc, -.2)), L)
  inside(g, body, () => {
    pattern(g, top.pattern, tc, -100, -740 * k, 200, 360); for (const s of [-1, 1]) { stroke(g, [[s * 62, -600 * k], [s * 40, -585 * k], [s * 26, -590 * k]], alpha(shade(tc, -.7), .4), L * .6); stroke(g, [[s * 66, -500 * k], [s * 36, -484 * k], [s * 12, -488 * k]], alpha(shade(tc, -.7), .45), L * .6); stroke(g, [[s * 66, -465 * k], [s * 44, -455 * k]], alpha(shade(tc, -.7), .4), L * .6); g.fillStyle = hgrad(g, s * 40, s * 76, alpha(INK, 0), alpha(INK, .3)); g.fillRect(Math.min(s * 40, s * 78), -740 * k, 38, 360) }
    if (/shirt|blouse|polo/.test(top.kind || 'shirt')) { stroke(g, [[0, -700 * k], [0, hip + 30]], alpha(INK, .75), L * .7); for (let i = 0; i < (top.kind === 'polo' ? 2 : 6); i++) shape(g, oval(6, -668 * k + i * 44 * k + br, 3.8, 3.8), shade(tc, .5), L * .5) }
    if (top.trim) stroke(g, [[-80, hip + 6], [0, hip + 14], [80, hip + 6]], top.trim, 7)
  })
  // neck and collar
  const nk = [[-21, -700 * k], [-20, -760 * k], [20, -760 * k], [21, -700 * k], [0, -678 * k]].map(p => [p[0] + (p[1] < -720 * k ? st.lean * 20 : 0), p[1] + br]); shape(g, poly(nk), shade(c.skin, -.16), L); inside(g, poly(nk), () => soft(g, 0, -738 * k, 46, '#2a120a', .6, 26)); if (c.wrinkles) for (const s of [-1, 1]) stroke(g, [[s * 9, -728 * k], [s * 5, -696 * k]], alpha(shade(c.skin, -.7), .4), L * .5)
  if (/shirt|blouse|polo/.test(top.kind || 'shirt')) for (const s of [-1, 1]) shape(g, top.kind === 'blouse' ? smooth([[s * 2, -680 * k + br], [s * 25, -722 * k + br], [s * 48, -700 * k + br], [s * 36, -664 * k + br]]) : poly([[s * 1, -682 * k + br], [s * 24, -728 * k + br], [s * 47, -704 * k + br], [s * 27, -654 * k + br]]), top.collar || shade(tc, .22), L); else stroke(g, [[-29, -712 * k + br], [-15, -684 * k + br], [0, -677 * k + br], [15, -684 * k + br], [29, -712 * k + br]], top.collar || shade(tc, -.3), 7)
  if (c.apron) { const a = c.apron, p = smooth([[-34, -640 * k], [34, -640 * k], [60 * B, -520 * k], [72 * B, hip], [66 * B, -230 * k], [-66 * B, -230 * k], [-72 * B, hip], [-60 * B, -520 * k]]); for (const s of [-1, 1]) stroke(g, [[s * 32, -636 * k], [s * 36, -704 * k]], shade(a, -.1), 8); shape(g, p, vgrad(g, -640 * k, -230 * k, shade(a, .1), shade(a, -.2)), L); inside(g, p, () => pattern(g, 'plain', a, -90, -650 * k, 180, 440 * k)); shape(g, box(-34, hip - 20, 68, 62, 8), shade(a, -.08), L * .7) }
  arms.filter(a => !high(a)).forEach(drawArm)
  if (top.kind === 'tee' || c.scarf) c.scarf && shape(g, smooth([[-44, -716 * k], [0, -690 * k], [44, -716 * k], [40, -682 * k], [0, -654 * k], [-40, -682 * k]]), c.scarf, L)
  g.translate(-st.lean * 20, 0); hd(() => { g.scale(c.headSize || 1, c.headSize || 1); head(g, c, st, t, L, m, seed) }); g.translate(st.lean * 20, 0)
  arms.filter(high).forEach(drawArm)
  g.restore()
}

// ---------- cat and dog: cast.<id>.kind = "cat" | "dog". pose: sit, eat; jump is used by itself while an act with "jump" runs ----------
function animal(g, id, c, st, t) {
  const L = lineFor(g), f = c.fur || '#c98a44', f2 = c.fur2 || shade(f, .5), dark = c.stripes || shade(f, -.45), dog = c.kind === 'dog', fly = st.air != null || st.poseName === 'jump', eat = !fly && st.poseName === 'eat', m = Clip.mouth(t, id), sw = Math.sin(t * 2.1), chew = eat ? Math.sin(t * 9) : 0
  if (fly) { g.translate(50, -95); g.rotate(-(st.pitch || 0)); g.translate(-50, 95) } else shadow(g, eat ? 40 : 0, 0, 150, .55, 18)
  const tail = fly ? [[176, -112], [232, -142], [290, -146 + sw * 6], [338, -122 + sw * 8]] : eat ? [[168, -40], [226, -46 + sw * 8], [252, -100 + sw * 14], [232, -146 + sw * 18]] : [[62, -22], [128, -14], [164, -56 + sw * 10], [142, -112 + sw * 16]]
  const curve = (w, col) => stroke(g, tail, col, w); curve(28 + L * 2, INK); curve(28, f); if (!dog || c.stripes) for (let i = 1; i < 4; i++) { const a = tail[i], b = tail[i - 1]; stroke(g, [[(a[0] + b[0]) / 2 - 9, (a[1] + b[1]) / 2 - 7], [(a[0] + b[0]) / 2 + 9, (a[1] + b[1]) / 2 + 7]], alpha(dark, .8), 7) }
  // in the air: hind legs stretched back, fore legs reaching forward (the far leg of each pair is darker and behind the body)
  const paw = (pts, w, col) => { const e = pts[pts.length - 1], d = pts[pts.length - 2], n = Math.atan2(e[1] - d[1], e[0] - d[0]); tubes(g, [[pts, w]], col, L); shape(g, oval(e[0] + Math.cos(n) * 8, e[1] + Math.sin(n) * 8, 20, 12, n), f2, L) }
  if (fly) { paw([[150, -92], [206, -92], [262, -74]], 27, shade(f, -.22)); paw([[-40, -92], [-98, -84], [-156, -98]], 25, shade(f, -.22)) }
  const body = fly ? smooth([[-74, -128], [-10, -146], [80, -142], [160, -134], [192, -104], [166, -70], [90, -72], [10, -60], [-54, -66], [-84, -96]]) : eat ? smooth([[-40, -108], [30, -132], [120, -134], [184, -92], [190, -30], [168, -2], [-10, -2], [-52, -34]]) : smooth([[-34, -190], [34, -190], [66, -120], [86, -46], [72, -4], [0, 2], [-72, -4], [-86, -46], [-66, -120]])
  shape(g, body, vgrad(g, -190, 0, shade(f, .1), f, shade(f, -.25)), L)
  inside(g, body, () => {
    if (!dog || c.stripes) for (let i = 0; i < 5; i++) eat || fly ? stroke(g, [[40 + i * 30, -140], [48 + i * 30, -104], [40 + i * 30, -76]], alpha(dark, .75), 9) : [-1, 1].forEach(s => stroke(g, [[s * 90, -150 + i * 30], [s * 58, -142 + i * 30], [s * 44, -148 + i * 30]], alpha(dark, .75), 8))
    if (!eat && !fly) shape(g, oval(0, -110, 34, 66), f2, 0); const r = Clip.rng(4); for (let i = 0; i < 120; i++) { const x = -90 + r() * 280, y = -190 * r(); stroke(g, [[x, y], [x + 3, y + 10]], alpha(shade(f, r() < .5 ? -.5 : .5), .35), L * .4) }
  })
  if (fly) { paw([[142, -88], [198, -66], [250, -32]], 31, f); paw([[-34, -84], [-88, -60], [-146, -52]], 27, f) } else if (eat) { shape(g, smooth([[96, -8], [104, -66], [146, -80], [178, -44], [170, -4]]), shade(f, -.04), L); for (const x of [-34, 6]) shape(g, smooth([[x - 18, 0], [x - 16, -40], [x + 14, -44], [x + 18, 0]]), f, L); for (const x of [-38, 2, 118]) shape(g, oval(x, -4, 26, 12), f2, L) } else for (const s of [-1, 1]) { tubes(g, [[[[s * 21, -96], [s * 23, -14]], 30]], f, L); shape(g, oval(s * 24, -6, 23, 13), f2, L); for (const q of [-7, 1, 9]) stroke(g, [[s * 24 + q, -4], [s * 24 + q, 4]], INK, L * .5) }
  if (c.collar) stroke(g, fly ? [[-74, -72], [-52, -84], [-44, -112]] : eat ? [[-62, -80], [-40, -62], [-10, -70]] : [[-38, -176], [0, -160], [38, -176]], c.collar, 13)
  g.save(); g.translate(fly ? -92 : eat ? -48 : 0, fly ? -138 : eat ? -104 + chew * 3 + st.tilt * -26 : -232 - m * 2); g.rotate(st.tilt * .12 + (eat ? .06 * chew : sw * .012)); if (eat || fly) g.scale(.94, .94)
  for (const s of [-1, 1]) if (dog) shape(g, smooth([[s * 44, -58], [s * 88, -44], [s * 98, 16], [s * 78, 34], [s * 58, -6]]), dark, L); else { shape(g, poly([[s * 22, -56], [s * 62, -106], [s * 76, -26]]), f, L); shape(g, poly([[s * 38, -56], [s * 59, -88], [s * 65, -40]]), '#c47d68', L * .5) }
  const H = smooth([[0, -66], [48, -56], [80, -14], [74, 32], [40, 60], [0, 66], [-40, 60], [-74, 32], [-80, -14], [-48, -56]]), q = g.createRadialGradient(-10, -14, 10, 0, 0, 96); q.addColorStop(0, shade(f, .22)); q.addColorStop(1, shade(f, -.2)); shape(g, H, q, L)
  inside(g, H, () => { if (!dog) { for (const x of [-18, 0, 18]) stroke(g, [[x * 1.2, -70], [x, -36]], dark, 8); for (const s of [-1, 1]) for (const y of [4, 24]) stroke(g, [[s * 84, y - 4], [s * 58, y]], dark, 7) } shape(g, oval(-17, 36, 28, 23), f2, 0); shape(g, oval(17, 36, 28, 23), f2, 0) })
  const o = st.lids < .15 ? 0 : st.lids * Clip.blink(t, id.length + 2) * (eat ? .8 : 1), night = c.glow || '#d8c04a'
  for (const s of [-1, 1]) { const x = s * 35; if (o < .15) stroke(g, [[x - 17, 0], [x, 7], [x + 17, 0]], INK, L * 1.2); else { const p = oval(x, -2, 18.5, 18 * Math.min(1.25, o)); shape(g, p, dog ? '#5b3218' : night, L * 1.1); inside(g, p, () => { const ix = x + st.lookx * 6, iy = -2 + st.looky * 5; shape(g, oval(ix, iy, dog ? 11 : 7.5, dog ? 11 : 15), '#140c08', 0); shape(g, oval(ix - 5, iy - 7, 4.4, 4.4), '#fffbe8', 0) }) } }
  shape(g, smooth([[-9, 17], [9, 17], [0, 27]]), dog ? '#241712' : '#b5604f', L * .7); if (m > .1) shape(g, oval(0, 42, 12, 4 + m * 12), '#4a1712', L * .7); else { stroke(g, [[0, 27], [-7, 38], [-19, 37]], INK, L * .8); stroke(g, [[0, 27], [7, 38], [19, 37]], INK, L * .8) }
  if (!dog) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) stroke(g, [[s * 34, 34 + i * 6], [s * 74, 26 + i * 10], [s * 108, 22 + i * 17 + sw]], alpha('#fff6dc', .85), L * .5)
  g.restore()
}
