// Things on the table, in hands, and information cards. Origin of a table prop is the point where it touches the table.
function steam(t, x, y, n = 3, h = 150) {
  for (let i = 0; i < n; i++) withG(() => { const q = wrap(t * .45 + i / n, 1), xx = x + (i - (n - 1) / 2) * 46 + Math.sin(q * 6 + i * 2) * 14; g.globalAlpha *= Math.sin(q * Math.PI) * .5; line(`M${xx} ${y - q * h}q-18-24 0-46t0-46`, 12, '#F7F2E8') })
}
function hotpotTop(t) {
  shape(oval(0, 0, 148), '#9AA3AD', 9); shape(oval(0, 0, 126), '#C5CCD3', 5); const soup = oval(0, 0, 112); shape(soup, '#D9703F', 6)
  withG(() => {
    g.clip(soup); g.fillStyle = '#F6CB8E'; g.fill(P('M0-130C70-60-70 60 0 130H-140V-130Z')); line('M0-130C70-60-70 60 0 130', 9)
    const r = Clip.rng(6); for (let i = 0; i < 9; i++) { const a = r() * TAU + t * .25, q = 26 + r() * 62, x = Math.cos(a) * q, y = Math.sin(a) * q; shape(i % 3 ? oval(x, y, 15) : rr(x - 14, y - 10, 28, 20, 5), ['#75854F', '#FFFDF8', '#C24135'][i % 3], 4) }
    for (let i = 0; i < 6; i++) { const p = wrap(t * 1.6 + i * .37, 1); g.globalAlpha = 1 - p; shape(oval(Math.sin(i * 7) * 74, Math.cos(i * 5) * 74, 4 + p * 10), null, 4, '#FFFDF8') }
  })
}
const SHADE = 'rgba(24,22,30,.15)'
const PROPS = {
  glass(p) { const lv = p.level ?? .75; shaded(P('M-34-120L-27 0Q0 8 27 0L34-120Z'), 'rgba(240,248,252,.75)', 5, () => rect(-40, -120 * lv, 80, 140, p.color || '#BDE1F1')); line('M-18-96L-15-34', 5, '#fff') },
  bowl(p, t) { if (p.steam) steam(t, 0, -60, 2, 90); shape(oval(0, -48, 62, 15), p.food || '#DDA050', 5); shaded(P('M-62-48Q-54 0-24 2H24Q54 0 62-48Q0-26-62-48Z'), p.color || '#FFFFFF', 5, () => rect(20, -50, 60, 60, SHADE)) },
  plate() { shape(oval(0, -6, 92, 20), '#fff', 5); shape(oval(0, -8, 56, 11), null, 3, '#C9C4BA') },
  hotpot(p, t) {
    steam(t, 0, -150, 4, 190); line('M-150-92q-40 0-36 30M150-92q40 0 36 30', 13); shaded(P('M-150-120Q-150-6-96 0H96Q150-6 150-120Z'), '#C5CCD3', 7, () => rect(50, -130, 120, 140, SHADE))
    shape(oval(0, -120, 152, 30), '#9AA3AD', 7); shape(oval(0, -120, 128, 20), '#D9703F', 4); for (let i = 0; i < 5; i++) { g.fillStyle = ['#75854F', '#FFFDF8', '#F6C244'][i % 3]; g.fill(oval(-84 + i * 42, -122 + Math.sin(t * 5 + i * 2) * 3, 17, 8)) }
  },
  chair(p) { const c = p.color || '#A87848'; shape(rr(-118, -430, 236, 470, 38), dark(c, .28), 8); shape(rr(-84, -392, 168, 420, 22), c, 0) },
  sign(p) { const w = textW(p.text, 46) + 60; shape(rr(-w / 2, -86, w, 86, 8), '#fff', 6); text(p.text, 0, -28, 46, INK) },
  coffee(p, t) { steam(t, 0, -80, 2, 80); shape(P('M40-62q42-2 36 26q-6 22-42 18'), null, 11); shaded(P('M-42-76H42L34 0H-34Z'), p.color || '#C24135', 6, () => rect(14, -80, 40, 90, SHADE)) },
  laptop() { shape(rr(-150, -190, 300, 186, 14), '#9AA3AD', 7); shape(oval(0, -98, 16), '#EDE6D8', 0); shape(rr(-172, -10, 344, 20, 8), '#C5CCD3', 6) },
  pillow(p) { shaded(P('M-250-210Q-270-240-220-240Q0-214 220-240Q270-240 250-210Q226-100 250 10Q0 40-250 10Q-226-100-250-210Z'), p.color || '#FFFDF8', 8, () => rect(120, -260, 180, 320, 'rgba(24,22,30,.08)')) },
  image(p) { const im = IMAGES[p.src]; if (im) { const w = p.w || im.width, h = w * im.height / im.width; g.drawImage(im, -w / 2, -h, w, h) } },
  // held in a hand: origin is the palm
  phone(p, t, lw = 7) { shape(rr(-44, -120, 88, 158, 16), '#2B2630', lw); rect(-34, -106, 68, 124, p.screen || '#BDE1F1'); shape(rr(-26, -92, 44, 20, 9), '#fff', 0); shape(rr(-12, -62, 40, 20, 9), '#75854F', 0) },
  dryer(p, t, lw = 7) {
    for (let i = 0; i < 3; i++) withG(() => { const q = wrap(t * 3 + i / 3, 1); g.globalAlpha *= 1 - q; line(`M${-136 - q * 40} ${-104 + i * 26}h-26`, 8, '#BDE1F1') })
    shape(rr(-22, -60, 40, 104, 14), '#C24135', lw); shape(P('M-108-112L20-122Q62-118 62-80Q62-42 20-40L-108-48Z'), '#D9703F', lw); shape(rr(-124, -116, 26, 72, 6), '#2B2630', lw); shape(oval(24, -80, 20), '#F6CB8E', lw * .6)
  },
  sticks() { const d = 'M-6 30L-40-170M14 30L-6-172'; line(d, 15); line(d, 7, '#DDA050') },
}
const IMAGES = {}
// information cards: x,y is the centre
const CARDS = {
  // chat card: typing dots, then the message, then the truth pops up in a red pill
  chat(p, t) {
    const w = 440, st = t - (p.statusAt ?? 1.2)
    shape(rr(-w / 2, -165, w, 330, 34), '#fff', 7); text(p.title || '', -w / 2 + 36, -104, 38, '#6E6A72', { align: 'left', max: 370 }); line(`M${-w / 2 + 30}-80H${w / 2 - 30}`, 3, '#DAD6CE')
    if (t < (p.textAt ?? .35)) for (let i = 0; i < 3; i++) { g.fillStyle = '#B8B4BC'; g.fill(oval(-40 + i * 40, -14 - Math.max(0, Math.sin(t * 9 - i)) * 14, 11)) }
    else text(p.text, 0, 6, 62, INK, { font: 'head', max: w - 60 })
    if (st >= 0 && p.status) withG(() => { const q = Clip.ease.back(Clip.clamp(st / .22 + .15)); g.translate(0, 92); g.scale(q, q); shape(rr(-w / 2 + 30, -40, w - 60, 80, 40), p.statusColor || '#C24135', 0); text(p.status, 0, 17, 46, '#fff', { max: w - 110 }) })
  },
  // paper slip: rows, then a held-back total
  paper(p, t) {
    const w = 700, rows = p.rows || [], h = 340 + rows.length * 104 + (p.foot ? 70 : 0); let y = -h / 2 + 84
    shape(rr(-w / 2 - 30, -h / 2 - 30, w + 60, h + 60, 18), INK, 0); rect(-w / 2, -h / 2, w, h, '#fff')
    const rule = () => line(`M${-w / 2 + 44} ${y}H${w / 2 - 44}`, 4, '#C9C4BA')
    text(p.title, 0, y, 54, INK, { max: w - 80 }); y += 34; rule()
    for (const [a, b] of rows) { y += 88; text(a, -w / 2 + 52, y, 48, INK, { align: 'left', max: 380 }); text(b, w / 2 - 52, y, 48, INK, { align: 'right', max: 240 }); y += 16 }
    y += 26; rule(); y += 122
    if (p.total) {
      const q = Clip.clamp((t - (p.totalAt ?? .9)) / .16), z = 1.35 - .35 * q; text(p.total[0], -w / 2 + 52, y - 6, 54, INK, { align: 'left' })
      if (q > 0) withG(() => { g.translate(w / 2 - 52, y); g.scale(z, z); g.globalAlpha *= q; text(p.total[1], 0, 0, 118, '#C24135', { font: 'num', align: 'right', max: 440 }) })
    }
    if (p.foot) text(p.foot, 0, h / 2 - 34, 36, '#8D8890', { max: w - 80 })
  },
  // bouncing arrow, tip at x,y
  arrow(p, t) { const y = Math.sin(t * 9) * 10, d = `M0 ${-120 + y}V${-8 + y}M-40 ${-48 + y}L0 ${-6 + y}L40 ${-48 + y}`; line(d, 34); line(d, 20, '#F6C244') },
  tag(p) { const w = textW(p.text, 58, 'num') + 60; shape(rr(-w / 2, -52, w, 104, 16), '#fff', 7); text(p.text, 0, 20, 58, p.color || '#C24135', { font: 'num' }) },
}
