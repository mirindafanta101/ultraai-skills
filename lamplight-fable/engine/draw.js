// Line, colour and texture. Everything is drawn from seeds, so a frame always looks the same.
const INK = '#2a1a12', TAU = Math.PI * 2

const hex = c => { let s = String(c).replace('#', ''); if (s.length === 3) s = [...s].map(x => x + x).join(''); if (!/^[0-9a-f]{6}$/i.test(s)) throw new Error(`colour "${c}" must be written as #rrggbb`); return [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16)) }
const mixc = (a, b, p) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * p).toString(16).padStart(2, '0')).join('') }
const shade = (c, k) => k < 0 ? mixc(c, '#1b0f0a', -k) : mixc(c, '#fff1d0', k)
const alpha = (c, a) => `rgba(${hex(c).join(',')},${a})`

// path: a function that adds to the current path
function shape(g, path, fill, lw = 3.5, ink = INK) {
  g.beginPath(); path(g); if (fill) { g.fillStyle = fill; g.fill() }
  if (lw) { g.lineWidth = lw; g.strokeStyle = ink; g.lineJoin = g.lineCap = 'round'; g.stroke() }
}
function inside(g, path, draw) { g.save(); g.beginPath(); path(g); g.clip(); draw(g); g.restore() }
const box = (x, y, w, h, r = 0) => g => g.roundRect(x, y, w, h, r)
const oval = (x, y, rx, ry, rot = 0) => g => { g.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot)); g.ellipse(x, y, rx, ry, rot, 0, TAU) }
const poly = pts => g => { pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath() }
// a smooth curve through points
const smooth = (pts, closed = true) => g => {
  const n = pts.length, at = i => closed ? pts[(i + n) % n] : pts[Math.min(n - 1, Math.max(0, i))]
  g.moveTo(pts[0][0], pts[0][1])
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2)
    g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1])
  }
  if (closed) g.closePath()
}
function stroke(g, pts, color = INK, lw = 2) { g.beginPath(); smooth(pts, false)(g); g.strokeStyle = color; g.lineWidth = lw; g.lineCap = g.lineJoin = 'round'; g.stroke() }
const vgrad = (g, y0, y1, ...cs) => { const q = g.createLinearGradient(0, y0, 0, y1); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q }
const hgrad = (g, x0, x1, ...cs) => { const q = g.createLinearGradient(x0, 0, x1, 0); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q }
function soft(g, x, y, r, color, a = .5, ry = r) {
  g.save(); g.translate(x, y); g.scale(1, ry / r); const q = g.createRadialGradient(0, 0, 0, 0, 0, r)
  q.addColorStop(0, alpha(color, a)); q.addColorStop(.5, alpha(color, a * .45)); q.addColorStop(1, alpha(color, 0)); g.fillStyle = q; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore()
}

// fine speckle that keeps flat fills from looking flat
let _noise
function noise() {
  if (_noise) return _noise
  const c = _noise = document.createElement('canvas'), r = Clip.rng(77); c.width = c.height = 256
  const x = c.getContext('2d'), d = x.createImageData(256, 256)
  for (let i = 0; i < d.data.length; i += 4) { const v = r() < .5 ? 0 : 255; d.data[i] = v; d.data[i + 1] = v * .93; d.data[i + 2] = v * .8; d.data[i + 3] = r() * 26 }
  x.putImageData(d, 0, 0); return c
}
function speckle(g, x, y, w, h, a = 1) { g.save(); g.globalAlpha *= a; g.fillStyle = g.createPattern(noise(), 'repeat'); g.fillRect(x, y, w, h); g.restore() }

// Grain lines along the long side of a board
function grain(g, x, y, w, h, color, seed, a = .22) {
  const r = Clip.rng(seed), up = h > w, len = up ? h : w, wide = up ? w : h, n = Math.max(3, Math.round(wide / 7))
  inside(g, box(x, y, w, h), () => {
    for (let i = 0; i < n; i++) {
      const p = r() * wide, a0 = r() * len * .5, a1 = a0 + len * (.25 + r() * .7), k = () => (r() - .5) * 7
      const pts = [0, .33, .66, 1].map(q => { const l = a0 + (a1 - a0) * q, s = p + k(); return up ? [x + s, y + l] : [x + l, y + s] })
      stroke(g, pts, alpha(r() < .72 ? shade(color, -.75) : shade(color, .5), a * (.4 + r())), .8 + r() * 1.8)
    }
    if (r() < .4) {
      const l = r() * len, s = wide * (.3 + r() * .4), kx = up ? x + s : x + l, ky = up ? y + l : y + s
      for (let i = 1; i < 4; i++) shape(g, oval(kx, ky, up ? i * 2.4 : i * 5, up ? i * 5 : i * 2.4), i === 1 ? alpha(shade(color, -.7), .6) : null, 1.1, alpha(shade(color, -.7), .45))
    }
  })
}
function board(g, x, y, w, h, color, seed = 1, lw = 3) {
  const up = h > w, a = shade(color, .1), b = shade(color, -.22)
  g.fillStyle = up ? hgrad(g, x, x + w, a, color, b) : vgrad(g, y, y + h, a, color, b); g.fillRect(x, y, w, h)
  grain(g, x, y, w, h, color, seed); if (lw) shape(g, box(x, y, w, h, 2), null, lw)
}
// A wall of boards. o: size (board width), dir 'v'|'h', wood (colour under peeling paint), peel 0..1
function planks(g, x, y, w, h, color, seed = 1, o = {}) {
  if (w <= 0 || h <= 0) return
  const r = Clip.rng(seed), up = o.dir !== 'h', size = o.size || 78, len = up ? w : h
  for (let p = 0, i = 0; p < len; i++) {
    const s = Math.min(len - p, size * (.75 + r() * .5)), c = shade(color, (r() - .55) * .3), k = Math.floor(r() * 1e6)
    const [bx, by, bw, bh] = up ? [x + p, y, s, h] : [x, y + p, w, s]
    board(g, bx, by, bw, bh, c, k, 0)
    if (o.peel) inside(g, box(bx, by, bw, bh), () => {
      const q = Clip.rng(k + 5), n = Math.round(o.peel * 9 * q())
      for (let j = 0; j < n; j++) {
        const cx = bx + q() * bw, cy = by + q() * bh, rx = up ? 5 + q() * 15 : 20 + q() * 60, ry = up ? 25 + q() * 75 : 4 + q() * 10
        shape(g, smooth(Array.from({ length: 9 }, (_, m) => { const an = m / 9 * TAU, f = .6 + q() * .7; return [cx + Math.cos(an) * rx * f, cy + Math.sin(an) * ry * f] })), alpha(shade(o.wood || '#8a5a30', (q() - .5) * .3), .85), 1.4, alpha(INK, .45))
      }
    })
    g.strokeStyle = alpha('#140b07', .85); g.lineWidth = 3.2; g.beginPath(); up ? (g.moveTo(bx + s, y), g.lineTo(bx + s, y + h)) : (g.moveTo(x, by + s), g.lineTo(x + w, by + s)); g.stroke()
    g.strokeStyle = alpha('#fff0c8', .13); g.lineWidth = 1.6; g.beginPath(); up ? (g.moveTo(bx + 3, y), g.lineTo(bx + 3, y + h)) : (g.moveTo(x, by + 3), g.lineTo(x + w, by + 3)); g.stroke()
    p += s
  }
  speckle(g, x, y, w, h)
}
function plaster(g, x, y, w, h, color, seed = 1) {
  if (w <= 0 || h <= 0) return
  const r = Clip.rng(seed); g.fillStyle = vgrad(g, y, y + h, shade(color, .08), color, shade(color, -.25)); g.fillRect(x, y, w, h)
  inside(g, box(x, y, w, h), () => {
    for (let i = 0; i < w * h / 26000; i++) soft(g, x + r() * w, y + r() * h, 40 + r() * 130, shade(color, r() < .6 ? -.5 : .4), .2)
    for (let i = 0; i < w / 45; i++) { const sx = x + r() * w, sy = y + r() * h * .5; g.fillStyle = vgrad(g, sy, sy + 260, alpha(shade(color, -.6), .2), alpha(shade(color, -.6), 0)); g.fillRect(sx, sy, 3 + r() * 14, 260) }
    for (let i = 0; i < w / 420; i++) { let cx = x + r() * w, cy = y + r() * h; const pts = [[cx, cy]]; for (let j = 0; j < 6; j++) pts.push([cx += (r() - .5) * 60, cy += 12 + r() * 26]); g.beginPath(); pts.forEach((p, j) => j ? g.lineTo(...p) : g.moveTo(...p)); g.strokeStyle = alpha(INK, .5); g.lineWidth = 1.6; g.stroke() }
  })
  speckle(g, x, y, w, h)
}
// Floor boards that run to a vanishing point (vx, vy)
function floorBoards(g, x, y, w, h, color, seed = 1, vx = x + w / 2, vy = y - 420) {
  if (vy >= y) throw new Error('floorBoards: the vanishing point must be above the floor')
  if (w <= 0 || h <= 0) return   // the camera does not see the floor
  const r = Clip.rng(seed), bot = y + h, at = (px, yy) => vx + (px - vx) * (yy - vy) / (y - vy)
  inside(g, box(x, y, w, h), () => {
    for (let p = x - 60; p < x + w + 60;) {
      const s = 46 + r() * 30, c = shade(color, (r() - .5) * .3), q = [[p, y], [p + s, y], [at(p + s, bot), bot], [at(p, bot), bot]]
      shape(g, poly(q), vgrad(g, y, bot, shade(c, -.3), c, shade(c, -.12)), 2.6, alpha('#140b07', .9))
      inside(g, poly(q), () => {
        for (let i = 0; i < 9; i++) { const o = p + r() * s, a = y + r() * h * .6, b = a + h * (.15 + r() * .4); stroke(g, [[at(o, a), a], [at(o + 2, (a + b) / 2), (a + b) / 2], [at(o, b), b]], alpha(shade(c, r() < .7 ? -.7 : .5), .28), 1 + r() * 2) }
        const cut = y + h * (r() * r() * .9 + .05); g.strokeStyle = alpha('#140b07', .8); g.lineWidth = 2.6; g.beginPath(); g.moveTo(at(p, cut), cut); g.lineTo(at(p + s, cut), cut); g.stroke()
      })
      p += s
    }
  })
  speckle(g, x, y, w, h)
}
// text that always fits its width
function letter(g, text, x, y, size, color, max = 1e9, font = 'Sign', align = 'center') {
  g.font = `${size}px ${font}`; const w = g.measureText(text).width; if (w > max) g.font = `${size * max / w}px ${font}`
  g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillStyle = color; g.fillText(text, x, y)
}
