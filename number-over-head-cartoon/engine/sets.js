// Everything is painted from X0 to X0 + XW, so that the wide frames (4:5, 1:1, 16:9) never show an edge.
const X0 = -1200, XW = 3500
// Backgrounds (street, room, office, top) and foregrounds (cloth, desk, counter, bed, road). World is 1080x1920.
// layer(depth, f): deeper layers move and zoom less than the people. pan = pixels the world has scrolled left.
const NIGHT = { sky0: '#181F38', sky1: '#232B4D', far: '#141B31', near: '#1A213A', wood: '#4A372B', lit: ['#E3C46A', '#DDA050', '#B4BFE6'] }
function tiles(pan, w, f) { for (let x = -wrap(pan, w) - w * Math.ceil(-X0 / w); x < X0 + XW; x += w) withG(() => { g.translate(x, 0); f() }) }

function towers(seed, base, col, minH, maxH, t, winP) {
  const r = Clip.rng(seed); let x = 0
  while (x < 1296) {
    const w = 90 + r() * 110, h = minH + r() * (maxH - minH), W = Math.min(w, 1296 - x)
    rect(x, base - h, W + 1, h + 400, col)
    if (r() < .3) rect(x + W * .45, base - h - 50, 7, 52, col)
    for (let yy = base - h + 26; yy < base - 10; yy += 36) for (let xx = x + 16; xx < x + W - 22; xx += 30) {
      const a = r(), b = r(), fl = r()
      if (a < winP && (fl > .06 || Math.sin(t * 1.3 + fl * 900) > 0)) rect(xx, yy, 11, 16, NIGHT.lit[Math.floor(b * 3)])
    }
    x += w + (r() < .3 ? 24 : 0)
  }
}
function lanterns(t, d) {
  const cols = d.lanterns || ['#C24135', '#F6C244', '#EDE6D8']
  for (const [x0, x1, sag, y0] of [[-1520, -840, 44, 60], [-840, -160, 48, 60], [-160, 520, 40, 60], [520, 1240, 46, 60], [1240, 1920, 42, 60], [1920, 2600, 46, 60]]) {
    line(`M${x0} ${y0}Q${(x0 + x1) / 2} ${y0 + sag * 2} ${x1} ${y0}`, 5, '#0E1222')
    for (let i = 0; i < 6; i++) {
      const p = (i + .5) / 6, x = x0 + (x1 - x0) * p, y = y0 + 4 * sag * p * (1 - p), c = cols[i % cols.length]
      withG(() => {
        g.translate(x, y); g.rotate(Math.sin(t * 1.4 + x * .01) * .07); g.fillStyle = 'rgba(255,233,176,.16)'; g.fill(oval(0, 42, 54)); line('M0 0L0 14', 4, '#0E1222')
        shape(oval(0, 42, 31, 27), c, 5); line('M-12 18Q-20 42-12 66M12 18Q20 42 12 66', 3, dark(c, .3)); rect(-13, 11, 26, 7, INK); rect(-13, 66, 26, 6, INK)
      })
    }
  }
}
// elevated railway: the long light horizontal behind the heads
function train(t, d, pan) {
  const y = 1010
  if (d.train !== false) withG(() => {
    g.translate(-1250 + wrap(t * 330 + (d.trainAt || 0) * 330, 3400), y)
    for (let i = 0; i < 4; i++) { shape(rr(i * 300, -92, 292, 90, i === 3 ? [10, 50, 10, 10] : 10), '#C5CCD3', 4); rect(i * 300 + 4, -28, 284, 12, '#C24135'); for (let k = 0; k < 5; k++) rect(i * 300 + 24 + k * 52, -74, 36, 34, '#FFE9B0') }
  })
  rect(X0, y, XW, 62, '#2F3B50'); rect(X0, y - 4, XW, 9, '#C5CCD3'); rect(X0, y + 50, XW, 12, '#26304A')
  tiles(pan, 540, () => { rect(400, y + 62, 76, 300, '#26304A'); rect(384, y + 62, 108, 26, '#2F3B50') })
}
function woodWall(y, h, pan) {
  rect(X0, y, XW, h, NIGHT.wood); rect(X0, y, XW, 10, '#5D4636')
  tiles(pan, 1200, () => { const r = Clip.rng(4); for (let yy = y + 62; yy < y + h; yy += 62) { line(`M0 ${yy}H1200`, 3, '#3A2A21'); for (let i = 0; i < 3; i++) { const x = r() * 1150; line(`M${x} ${yy}V${yy + 62}`, 3, '#3A2A21') } } })
}
function shopfront(pan) {
  tiles(pan, 1200, () => {
    for (const [x, c] of [[40, '#C24135'], [640, '#6BA8A0']]) {
      shape(rr(x, 1180, 470, 420, 6), '#2B2230', 6); for (let y = 1290; y < 1580; y += 34) line(`M${x + 14} ${y}H${x + 456}`, 3, '#3D3244')
      for (let i = 0; i < 7; i++) shape(P(`M${x - 20 + i * 73} 1150h73v96a36 30 0 0 1-73 0Z`), i % 2 ? '#EDE6D8' : c, 5)
    }
  })
}
function neon(s, t) {
  const on = Math.sin(t * 23) * Math.sin(t * 3.1) > -.93, z = s.size || 74, w = textW(s.text, z, 'head') + 70
  withG(() => {
    g.translate(s.x, s.y); line(`M${-w / 2 + 40}-150V-72M${w / 2 - 40}-150V-72`, 6, '#0E1222'); shape(rr(-w / 2, -74, w, 116, 18), '#2B2230', 7)
    shape(rr(-w / 2 + 10, -64, w - 20, 96, 12), null, 4, on ? s.color || '#F58A7E' : '#5B4650'); text(s.text, 0, 14, z, on ? '#FFE9B0' : '#7A6A60', { font: 'head' })
  })
}
function skyWindow(x, y, w, h, sky, t, wall) {
  const c = { day: '#BDE1F1', evening: '#F0B07A', night: '#232B4D' }[sky] || '#BDE1F1', b = { day: '#9DB2C8', evening: '#B0705E', night: '#141B31' }[sky] || '#9DB2C8', frame = light(wall, .55)
  withG(() => {
    const p = rr(x, y, w, h, 4)
    withG(() => {
      g.clip(p); rect(x, y, w, h, c)
      if (sky === 'evening') { rect(x, y + h * .62, w, h, '#F6CB8E'); g.fillStyle = '#FFE9B0'; g.fill(oval(x + w * .7, y + h * .55, 58)) }
      g.fillStyle = sky === 'night' ? '#2E3860' : light(c, .5)
      for (let i = 0; i < 2; i++) { const cx = x + wrap(i * w * .6 + t * 9, w + 260) - 130; g.fill(rr(cx, y + 70 + i * 60, 170, 34, 17)); g.fill(rr(cx + 36, y + 48 + i * 60, 90, 50, 25)) }
      const r = Clip.rng(8)
      for (let xx = x - 10; xx < x + w; xx += 74) { const hh = h * (.2 + r() * .42); rect(xx, y + h - hh, 62, hh, b); for (let k = 0; k < 6; k++) if (r() < .7) rect(xx + 12 + (k % 2) * 24, y + h - hh + 20 + Math.floor(k / 2) * 38, 10, 14, sky === 'day' ? light(b, .6) : '#FFE9B0') }
    })
    shape(p, null, 18, frame); shape(rr(x - 9, y - 9, w + 18, h + 18, 6), null, 6); shape(rr(x + 9, y + 9, w - 18, h - 18, 2), null, 5); rect(x + w / 2 - 6, y + 9, 12, h - 18, frame)
  })
}
const SETS = {
  street(d, t, layer) {
    const pan = (d.scroll || 0) * t
    layer(.15, () => {
      const s = g.createLinearGradient(0, 0, 0, 1150); s.addColorStop(0, NIGHT.sky0); s.addColorStop(1, NIGHT.sky1); g.fillStyle = s; g.fillRect(X0, -300, XW, 2600)
      const r = Clip.rng(3), side = Clip.rng(9); for (let i = 0; i < 26; i++) { g.globalAlpha = .25 + .3 * Math.abs(Math.sin(t * .8 + i)); rect(r() * 1080, r() * 560, 5, 5, '#B4BFE6'); rect(X0 - side() * X0, side() * 560, 5, 5, '#B4BFE6'); rect(1080 + side() * 1200, side() * 560, 5, 5, '#B4BFE6') } g.globalAlpha = 1
    })
    layer(.3, () => tiles(pan * .15, 1296, () => towers(11, 1090, NIGHT.far, 260, 470, t, .3)))
    layer(.5, () => { tiles(pan * .3, 1296, () => towers(27, 1100, NIGHT.near, 90, 290, t, .42)); train(t, d, pan * .45) })
    layer(.8, () => { woodWall(1140, 900, pan); if (d.shops) shopfront(pan); if (d.sign) neon(d.sign, t) })
    if (!d.scroll) layer(.7, () => lanterns(t, d))
  },
  room(d, t, layer) {
    const wall = d.wall || '#E9DFCF', low = dark(wall, .22)
    layer(.6, () => {
      rect(X0, -300, XW, 2600, wall); for (let x = X0 - 20; x < X0 + XW; x += 120) rect(x, -300, 46, 1560, light(wall, .18))
      const cu = d.curtain || '#6BA8A0', sw = Math.sin(t * 1.1) * 6
      // the same window and poster again to both sides, seen only in wide frames
      for (const wx of [-1200, 0, 1200].map(o => (d.windowX ?? 560) + o)) {
        skyWindow(wx, 330, 400, 560, d.sky || 'evening', t, wall); line(`M${wx - 70} 296H${wx + 470}`, 14, '#5D4636')
        for (const q of [-1, 1]) {
          const a = wx + (q > 0 ? 400 : 0)
          shape(P(`M${a - q * 46} 300H${a + q * 58}L${a + q * 64 + sw} 960H${a - q * 6 + sw}Q${a + q * 10} 620 ${a - q * 46} 300Z`), cu, 6); line(`M${a + q * 10} 306Q${a + q * 26} 640 ${a + q * 24 + sw} 950`, 4, dark(cu, .25))
        }
        const px = (d.windowX ?? 560) > 400 ? wx - (d.windowX ?? 560) + 90 : wx - d.windowX + 720
        withG(() => { const art = rr(px + 22, 542, 166, 216, 0); shape(rr(px, 520, 210, 260, 4), '#FFFDF8', 7); g.clip(art); rect(px + 22, 542, 166, 216, d.poster || '#F6C244'); g.fillStyle = '#C24135'; g.fill(oval(px + 105, 670, 52)); rect(px + 22, 690, 166, 68, '#6BA8A0') })
      }
      rect(X0, 1190, XW, 1200, low); rect(X0, 1180, XW, 18, dark(low, .25))
    })
  },
  office(d, t, layer) {
    const wall = d.wall || '#EBE6DC'
    layer(.6, () => {
      rect(X0, -300, XW, 2600, wall); for (const o of [-1100, 0, 1100]) skyWindow(60 + o, 320, 960, 620, d.sky || 'day', t, wall); rect(X0, 1290, XW, 1200, '#B5AD94'); rect(X0, 1280, XW, 16, '#CFC8B0')
      withG(() => { g.translate(985, 1290); for (const a of [-60, -30, 4, 34, 62]) line(`M0-90Q${a * .6}-190 ${a * 1.4 + Math.sin(t * 1.2 + a) * 5} ${-230 + Math.abs(a)}`, 16, a % 4 ? '#75854F' : '#5E6E40'); shape(P('M-40 0L-52-100H52L40 0Z'), '#EDE6D8', 7) })
    })
  },
  // plan view: round table, people as capsules reaching into the pot
  top(d, t, layer, cast, unit) {
    layer(1, () => {
      rect(X0, -400, XW, 2800, NIGHT.wood); const r = Clip.rng(5), cx = 540, cy = 1170
      for (let y = -380; y < 2400; y += 96) { line(`M${X0} ${y}H${X0 + XW}`, 4, '#3A2A21'); for (let i = 0; i < 3; i++) { const x = r() * 1700 - 300; line(`M${x} ${y}V${y + 96}`, 4, '#3A2A21') } }
      const seats = d.seats || [], at = seats.map((id, i) => { const a = (i + .5) / seats.length * TAU - Math.PI / 2; return { a, c: { ...LOOK, ...cast[id] }, x: cx + Math.cos(a) * 420, y: cy + Math.sin(a) * 440 } })
      for (const s of at) withG(() => { g.translate(s.x, s.y); g.rotate(s.a + Math.PI / 2); g.fillStyle = 'rgba(10,9,14,.3)'; g.fill(oval(8, 16, 150, 84)); shape(rr(-124, -52, 248, 104, 52), s.c.top, 8) })
      g.fillStyle = 'rgba(10,9,14,.28)'; g.fill(oval(cx + 10, cy + 18, 316)); shape(oval(cx, cy, 310), '#F7F2E8', 9); shape(oval(cx, cy, 284), null, 4, '#D9D0BE')
      withG(() => { g.translate(cx, cy); hotpotTop(t) })
      at.forEach((s, i) => {
        const q = .5 - .5 * Math.cos((t * .95 + i * .29) * TAU), ux = Math.cos(s.a), uy = Math.sin(s.a)
        withG(() => { g.translate(cx + ux * 226 - uy * 50, cy + uy * 226 + ux * 50); shape(oval(0, 0, 50), '#fff', 6); shape(oval(0, 0, 32), ['#C24135', '#F6C244', '#75854F', '#DDA050'][i % 4], 4) })
        const sx = s.x + uy * 104, sy = s.y - ux * 104, rad = Clip.lerp(300, 205, q), hx = cx + ux * rad + uy * 46, hy = cy + uy * rad - ux * 46, el = joint([sx, sy], [hx, hy], 120, 120, -1)
        limb([[sx, sy], el, [hx, hy]], 40, ['hoodie', 'cardigan'].includes(s.c.wear) ? s.c.top : s.c.skin, 7)
        const an = Math.atan2(cy - hy, cx - hx); for (const o of [-7, 7]) line(`M${hx} ${hy}L${hx + Math.cos(an) * 118 - Math.sin(an) * o} ${hy + Math.sin(an) * 118 + Math.cos(an) * o}`, 8, '#DDA050')
        shape(oval(hx, hy, 25), s.c.skin, 7)
        withG(() => {
          const cap = s.c.style === 'cap', k = s.c.capColor || '#C24135'
          g.translate(s.x - ux * 8, s.y - uy * 8); g.rotate(s.a + Math.PI / 2 + Math.sin(t * 2 + i) * .08)
          if (cap) shape(P('M-56 50Q0 128 56 50Z'), dark(k, .2), 7)
          shape(oval(0, 0, 70, 76), cap ? k : s.c.hair, 8); line('M-34-26Q0-52 30-30M-38 4Q-10-16 26-4', 5, cap ? dark(k, .25) : light(s.c.hair, .28)); if (s.c.style === 'bun') shape(oval(0, -10, 36), s.c.hair, 7)
        })
      })
      if (d.number != null) for (const s of at) bubble({ x: s.x, y: s.y - 84, k: .74, ch: { number: d.number } }, t, unit)
    })
  },
}
const TOPS = { cloth: .845, desk: .85, bed: .85, counter: .85, road: .76 }
const FRONTS = {
  cloth(y) { rect(X0, y, XW, 1400, '#EDE6D8'); rect(X0, y, XW, 44, '#fff'); rect(X0, y - 4, XW, 7, INK); for (let i = -9; i < 21; i++) { const x = -200 + i * 118; line(`M${x} ${y + 46}Q${x + 16} ${y + 220} ${x + 4 + ((i + 9) % 3) * 7} ${y + 900}`, 4, '#D3CAB8') } },
  desk(y) { rect(X0, y, XW, 1400, '#D9C6A0'); rect(X0, y, XW, 40, '#C9B283'); rect(X0, y - 4, XW, 7, INK); rect(X0, y + 38, XW, 6, INK); for (const x of [-1020, -490, 40, 570, 1100, 1630]) { shape(rr(x, y + 78, 470, 330, 10), '#CDB88C', 5); shape(rr(x + 185, y + 118, 100, 24, 12), '#8C6B45', 5) } },
  counter(y) { rect(X0, y, XW, 1400, '#6BA8A0'); rect(X0, y, XW, 46, '#F7F2E8'); rect(X0, y - 4, XW, 7, INK); rect(X0, y + 44, XW, 6, INK); for (let x = X0; x < X0 + XW; x += 90) line(`M${x} ${y + 50}V${y + 900}`, 4, '#548880') },
  bed(y, d) {
    const c = d.blanket || '#8FA6D6'
    shaded(P(`M${X0} ${y + 10}H-300Q-100 ${y - 34} 120 ${y}T560 ${y - 8}T1000 ${y - 4}T1400 ${y + 6}H${X0 + XW}V2700H${X0}Z`), c, 8, () => { for (let i = -6; i < 14; i++) for (let k = 0; k < 6; k++) { g.fillStyle = light(c, .45); g.fill(oval(-120 + i * 170 + (k % 2) * 85, y + 110 + k * 110, 20)) } rect(X0, y - 50, XW, 92, light(c, .6)) })
    line(`M200 ${y + 60}Q260 ${y + 200} 210 ${y + 420}M800 ${y + 60}Q740 ${y + 190} 810 ${y + 400}`, 5, dark(c, .25))
  },
  road(y, d, t) {
    const pan = (d.scroll || 0) * t
    rect(X0, y, XW, 1400, '#B8A792'); rect(X0, y - 4, XW, 7, INK); tiles(pan, 240, () => line(`M200 ${y + 4}L110 ${y + 150}`, 4, '#836B5A')); rect(X0, y + 150, XW, 34, '#EDE6D8'); rect(X0, y + 184, XW, 1200, '#2B2D3B'); rect(X0, y + 182, XW, 6, INK)
    tiles(pan * 1.25, 360, () => shape(P(`M60 ${y + 290}h180l-26 26h-180Z`), '#F6C244', 0))
  },
}
