// Low-level flat-vector drawing: constant dark outline, flat fills, one darker flat shade per surface.
const INK = '#18161E'
let g = null                                   // current 2D context, set by index.html
const TAU = Math.PI * 2
const P = d => new Path2D(d)
const withG = f => { g.save(); f(); g.restore() }
function shape(path, fill, lw = 8, line = INK) {
  if (fill) { g.fillStyle = fill; g.fill(path) }
  if (lw) { g.lineWidth = lw; g.strokeStyle = line; g.lineJoin = g.lineCap = 'round'; g.stroke(path) }
}
// fill, then clip to the shape for flat shade blocks, then outline on top
function shaded(path, fill, lw, shade) {
  g.fillStyle = fill; g.fill(path)
  if (shade) withG(() => { g.clip(path); shade() })
  if (lw) shape(path, null, lw)
}
const line = (d, w, col = INK) => shape(P(d), null, w, col)
function rr(x, y, w, h, r) { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p }
function oval(x, y, rx, ry = rx, rot = 0) { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, TAU); return p }
const rect = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h) }
const wrap = (x, w) => ((x % w) + w) % w
function mix(a, b, p) {
  const n = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = n(a), B = n(b)
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * p).toString(16).padStart(2, '0')).join('')
}
const dark = (c, p = .2) => mix(c, '#18161E', p), light = (c, p = .2) => mix(c, '#FFFFFF', p)
// polyline drawn as an outlined capsule limb
function limb(pts, w, col, lw) {
  const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q))
  g.lineCap = g.lineJoin = 'round'
  g.lineWidth = w + lw * 2; g.strokeStyle = INK; g.stroke(p)
  g.lineWidth = w; g.strokeStyle = col; g.stroke(p)
}
// two-bone joint: elbow or knee position for a limb from a to b
function joint(a, b, l1, l2, bend) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.max(1, Math.min(Math.hypot(dx, dy), (l1 + l2) * .999))
  const k = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))), an = Math.atan2(dy, dx) + Math.acos(k) * bend
  return [a[0] + Math.cos(an) * l1, a[1] + Math.sin(an) * l1]
}
const FONT = { head: 'Head', num: 'Num', ui: 'Ui', talk: 'Talk' }
function text(s, x, y, size, col, { font = 'ui', align = 'center', outline = 0, max = 0, oc = '#0B0A10' } = {}) {
  g.textAlign = align; g.textBaseline = 'alphabetic'; g.font = `${size}px ${FONT[font]}`
  if (max) { const w = g.measureText(s).width; if (w > max) { size *= max / w; g.font = `${size}px ${FONT[font]}` } }
  if (outline) { g.lineJoin = 'round'; g.lineWidth = outline * 2; g.strokeStyle = oc; g.strokeText(s, x, y) }
  g.fillStyle = col; g.fillText(s, x, y)
}
const textW = (s, size, font = 'ui') => { g.font = `${size}px ${FONT[font]}`; return g.measureText(s).width }
