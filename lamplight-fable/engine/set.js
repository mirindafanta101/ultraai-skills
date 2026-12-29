// Things for places. Every function draws in world units (the 16:9 picture is 1920 x 1080 at zoom 1).
// x, y is the middle of the bottom edge unless the comment says otherwise.
function shadow(g, x, y, rx, a = .5, ry = rx * .16) { soft(g, x, y, rx, '#0c0603', a, ry) }

// shelf board; x, y = left end of its top edge
function shelf(g, x, y, w, color = '#7a4a26', seed = 3) {
  for (const bx of [x + w * .12, x + w * .88]) shape(g, g => { g.moveTo(bx - 7, y + 16); g.lineTo(bx + 7, y + 16); g.lineTo(bx + 7, y + 60); g.quadraticCurveTo(bx - 4, y + 44, bx - 7, y + 16) }, shade(color, -.3), 3)
  g.fillStyle = vgrad(g, y + 18, y + 70, alpha('#0c0603', .45), alpha('#0c0603', 0)); g.fillRect(x + 6, y + 18, w - 12, 52)
  board(g, x, y, w, 18, color, seed)
}
function table(g, x, y, w, h, color = '#7a4522', seed = 4) {   // x, y = left end of the top; h = height down to the floor
  shadow(g, x + w / 2, y + h, w * .6, .6, 46)
  for (const [lx, d] of [[x + w * .13, -.4], [x + w * .84, -.4], [x + w * .03, 0], [x + w * .93, 0]]) board(g, lx, y + 30, w * .04, h - 30 - (d ? 34 : 0), shade(color, d), seed + 2)
  board(g, x + w * .05, y + 40, w * .9, 34, shade(color, -.22), seed + 1); board(g, x, y, w, 40, color, seed)
}
// cloth over the front of a table; pattern 'check' or 'plain'
function cloth(g, x, y, w, h, color = '#d8d2ae', line = '#6f9a86', seed = 5) {
  const r = Clip.rng(seed), n = Math.round(w / 46), pts = Array.from({ length: n + 1 }, (_, i) => [x + w * i / n, y + h + (i % 2 ? 7 : -3) + r() * 4])
  const path = g => { g.moveTo(x, y); g.lineTo(x + w, y); pts.reverse().forEach(p => g.lineTo(p[0], p[1])); pts.reverse(); g.closePath() }
  shape(g, path, vgrad(g, y, y + h, shade(color, .12), color, shade(color, -.28)), 3.5)
  inside(g, path, () => {
    for (let i = 0; i < w / 58; i++) { g.fillStyle = alpha(line, .38); g.fillRect(x + 12 + i * 58, y, 22, h + 12); g.fillStyle = alpha(shade(line, -.2), .6); g.fillRect(x + 46 + i * 58, y, 2.5, h + 12) }
    for (let i = 0; i < h / 50 + 1; i++) { g.fillStyle = alpha(line, .38); g.fillRect(x, y + 10 + i * 50, w, 18) }
    for (let i = 0; i < n; i += 2) { g.fillStyle = hgrad(g, x + w * i / n, x + w * (i + 1) / n, alpha(INK, 0), alpha(INK, .2), alpha(INK, 0)); g.fillRect(x + w * i / n, y, w / n, h + 12) }
  })
}
function chair(g, x, y, s = 1, color = '#5d3218', seed = 6) {   // seen from behind
  g.save(); g.translate(x, y); g.scale(s, s); shadow(g, 0, 0, 110, .55)
  for (const lx of [-78, 60]) board(g, lx, -330, 20, 330, color, seed)
  for (const [ly, lh] of [[-318, 40], [-262, 26], [-214, 26]]) board(g, -60, ly, 122, lh, shade(color, .06), seed + ly)
  board(g, -72, -160, 146, 26, shade(color, .1), seed + 9); board(g, -60, -80, 122, 14, shade(color, -.2), seed + 8); g.restore()
}
// o: time 'day'|'evening'|'night'|'morning', open (shutters), bars
function windowFrame(g, x, y, w, h, o = {}) {   // x, y = top left
  const c = o.color || '#7a4a26', sky = { day: ['#7fbcc4', '#d6e2c4'], morning: ['#e8c98a', '#f7ecc2'], evening: ['#b4552f', '#f0b25a'], night: ['#16233c', '#33506a'] }[o.time || 'day']
  g.fillStyle = vgrad(g, y, y + h, ...sky); g.fillRect(x, y, w, h)
  inside(g, box(x, y, w, h), () => {
    if (o.time === 'night') { soft(g, x + w * .68, y + h * .3, w * .4, '#cfe0e8', .5); shape(g, oval(x + w * .68, y + h * .3, w * .1, w * .1), '#e9ecd6', 0) }
    const r = Clip.rng(31), leaf = o.time === 'night' ? '#14262a' : o.time === 'evening' ? '#4b4a24' : '#5d7f45'
    for (let i = 0; i < 15; i++) { const a = r() * TAU; shape(g, oval(x + r() * w, y + h * (.82 + r() * .25), 16 + r() * 34, 9 + r() * 10, a), shade(leaf, (r() - .5) * .35), 1.6, alpha(INK, .5)) }
  })
  for (let i = 1; i < (o.bars ?? 4); i++) board(g, x + w * i / (o.bars ?? 4) - 4, y, 8, h, shade(c, -.15), i, 2)
  if (o.open !== false) for (const s of [-1, 1]) {
    const a = s < 0 ? x - 14 : x + w + 14, b = a + s * w * .36, p = [[a, y - 6], [b, y - 24], [b, y + h + 24], [a, y + h + 6]]
    shape(g, poly(p), hgrad(g, a, b, shade(c, -.2), shade(c, .05)), 3.5)
    inside(g, poly(p), () => { for (let i = 1; i < 10; i++) stroke(g, [[a, y + h * i / 10], [b, y - 24 + (h + 48) * i / 10]], alpha(INK, .5), 2.4) })
  }
  board(g, x - 16, y - 18, w + 32, 20, c, 41); board(g, x - 16, y, 16, h, c, 42); board(g, x + w, y, 16, h, c, 43); board(g, x - 28, y + h, w + 56, 22, shade(c, .08), 44)
}
// Soft beam of light, for V.live. top = [left, right, y] just BELOW the opening the light comes through, bottom = [left, right, y] where it ends
function lightBeam(g, top, bottom, color = '#a9c8dc', a = .32, edge = 70) {
  const m = g.getTransform(), d = edge * .3; g.save(); g.globalCompositeOperation = 'screen'; g.filter = `blur(${edge * .32 * Math.hypot(m.a, m.b)}px)`   // one blurred shape: many thin ones would leave stripes
  g.fillStyle = vgrad(g, top[2], bottom[2], alpha(color, 0), alpha(color, a * 1.2), alpha(color, a * .8), alpha(color, a * .4), alpha(color, 0))
  g.beginPath(); poly([[top[0] + d, top[2]], [top[1] - d, top[2]], [bottom[1], bottom[2]], [bottom[0], bottom[2]]])(g); g.fill(); g.restore()
}
function hangingLamp(g, x, y, s = 1, on = true, color = '#4f7a68') {   // x, y = bottom of the bulb; the cord goes up
  g.save(); g.translate(x, y); g.scale(s, s); stroke(g, [[0, -70], [0, -1500]], '#1b110b', 4)
  if (on) soft(g, 0, 0, 190, '#fff0b8', .75)
  shape(g, oval(0, -8, 15, 18), on ? '#fffbe0' : '#8f8d78', 2.4)
  shape(g, g => { g.moveTo(-15, -68); g.quadraticCurveTo(-22, -46, -76, -20); g.quadraticCurveTo(0, -6, 76, -20); g.quadraticCurveTo(22, -46, 15, -68); g.closePath() }, vgrad(g, -68, -14, shade(color, -.1), shade(color, .3)), 3.4)
  shape(g, box(-11, -82, 22, 16, 4), '#4a3522', 3); g.restore()
}
// What lies on a plate at time T: list = [{ at, food, dur }], first = what is there from the start. Give the result to plate() as food, in V.live.
function served(list, T, first = '') {
  const o = {}, all = x => String(x).split(/[ ,]+/).filter(Boolean); for (const n of all(first)) o[n] = 1
  for (const a of list || []) for (const n of all(a.food)) o[n] = Math.max(o[n] || 0, Clip.prog(T, a.at, a.dur ?? .2)); return o
}
// plate seen at an angle: ry / rx sets the angle (1 = from above). food: rice, egg, fish, veg, '' (empty), or amounts 0..1 such as { rice: .5 }
function plate(g, x, y, rx, ry = rx * .3, food = '', rim = '#3f6d8c') {   // x, y = middle
  const k = ry / rx, lw = Clip.clamp(rx * .022, 2.4, 6); g.save(); g.translate(x, y); shadow(g, rx * .04, ry * .25 + rx * .05, rx * 1.15, .55, ry * 1.12 + 4)
  shape(g, oval(0, rx * .05 * (1 - k), rx, ry), '#a89f88', lw)
  shape(g, oval(0, 0, rx, ry), hgrad(g, -rx, rx, '#fffaea', '#efe7d0', '#cfc4a8'), lw)
  shape(g, oval(0, 0, rx * .95, ry * .95), null, rx * .045, rim); shape(g, oval(0, ry * .02, rx * .7, ry * .68), vgrad(g, -ry * .7, ry * .7, '#d9cfb4', '#f8f1dc'), lw * .5, alpha(INK, .45))
  const r = Clip.rng(12), up = rx * (1 - k) * .42
  const item = (n, cx, cy, draw) => { const q = typeof food === 'string' ? +food.includes(n) : food[n] || 0; if (q <= .02) return; g.save(); g.translate(cx, cy); g.scale(.35 + q * .65, .35 + q * .65); g.translate(-cx, -cy); g.globalAlpha *= Math.min(1, q * 4); draw(); g.restore() }
  const heap = (cx, cy, w, h, c) => { const p = smooth([[cx - w, cy], [cx - w * .7, cy - h * .62], [cx - w * .1, cy - h], [cx + w * .6, cy - h * .72], [cx + w, cy], [cx + w * .5, cy + w * .3 * (k + .2)], [cx - w * .5, cy + w * .3 * (k + .2)]]); shape(g, p, vgrad(g, cy - h, cy + w * .3, shade(c, .35), c, shade(c, -.18)), lw * .8); return p }
  item('rice', -rx * .1, ry * .12, () => {
    const h = up + ry * .5, p = heap(-rx * .1, ry * .12, rx * .52, h, '#efe6cd')
    inside(g, p, () => { for (let i = 0; i < 90; i++) { const a = r() * TAU, gx = -rx * .1 + (r() - .5) * rx * 1.05, gy = ry * .3 - r() * (h + ry * .3); stroke(g, [[gx, gy], [gx + Math.cos(a) * rx * .035, gy + Math.sin(a) * rx * .02]], alpha(r() < .5 ? '#a8977a' : '#fffdf2', .75), Math.max(1.2, rx * .012)) } })
  })
  item('egg', -rx * .04, -up * .72 - ry * .1, () => { const ex = -rx * .04, ey = -up * .72 - ry * .1; shape(g, smooth(Array.from({ length: 11 }, (_, i) => { const a = i / 11 * TAU, f = .84 + r() * .3; return [ex + Math.cos(a) * rx * .34 * f, ey + Math.sin(a) * rx * .34 * f * (k * .8 + .2)] })), '#fbf5e2', lw * .8, '#7a4d22'); shape(g, oval(ex, ey - rx * .02, rx * .125, rx * .125 * (k * .7 + .3)), '#f0a02c', lw * .6, '#a5601a'); shape(g, oval(ex - rx * .04, ey - rx * .05, rx * .035, rx * .02), alpha('#fff6d0', .9), 0) })
  item('veg', rx * .46, ry * .2, () => { for (let i = 0; i < 13; i++) { const a = r() * TAU, d = r() * .17; shape(g, oval(rx * (.46 + Math.cos(a) * d), ry * (.2 + Math.sin(a) * d * 1.6) - r() * up * .2, rx * .1, rx * .04, r() * 3), ['#5e8a3a', '#3f6c2e', '#c1432a', '#86a94d'][i % 4], lw * .5) } })
  item('fish', 0, -up * .15, () => { const fy = -up * .15; shape(g, smooth([[-rx * .62, fy], [-rx * .3, fy - rx * .16], [rx * .25, fy - rx * .1], [rx * .5, fy - rx * .02], [rx * .74, fy - rx * .16], [rx * .7, fy + rx * .12], [rx * .45, fy + rx * .05], [-rx * .2, fy + rx * .15]]), vgrad(g, fy - rx * .16, fy + rx * .15, '#d8944a', '#8f4a1d'), lw); for (let i = 0; i < 4; i++) stroke(g, [[rx * (-.25 + i * .15), fy - rx * .1], [rx * (-.3 + i * .15), fy + rx * .09]], '#4e260f', lw * 1.1); shape(g, oval(-rx * .46, fy - rx * .02, rx * .025, rx * .025), '#fff3d4', lw * .5) })
  g.restore()
}
function bowl(g, x, y, w, color = '#e9dfc4', rim = '#3f6d8c', soup = '') {
  shadow(g, x, y, w * .7, .5); shape(g, g => { g.moveTo(x - w / 2, y - w * .4); g.quadraticCurveTo(x - w * .4, y - w * .04, x - w * .18, y); g.lineTo(x + w * .18, y); g.quadraticCurveTo(x + w * .4, y - w * .04, x + w / 2, y - w * .4) }, hgrad(g, x - w / 2, x + w / 2, shade(color, .25), color, shade(color, -.3)), 3)
  stroke(g, [[x - w * .46, y - w * .28], [x, y - w * .22], [x + w * .46, y - w * .28]], rim, w * .035); shape(g, oval(x, y - w * .4, w / 2, w * .1), soup || shade(color, -.3), 3)
}
function pot(g, x, y, w, color = '#9aa09a', lid = true) {
  const h = w * .62; shadow(g, x, y, w * .7, .55); for (const s of [-1, 1]) shape(g, oval(x + s * w * .53, y - h * .62, w * .07, w * .09), null, 5)
  shape(g, g => { g.moveTo(x - w / 2, y - h); g.lineTo(x - w * .47, y - 10); g.quadraticCurveTo(x, y + 8, x + w * .47, y - 10); g.lineTo(x + w / 2, y - h); g.closePath() }, hgrad(g, x - w / 2, x + w / 2, shade(color, -.1), shade(color, .3), color, shade(color, -.45)), 3.5)
  for (let i = 0; i < 5; i++) stroke(g, [[x - w * .36 + i * w * .17, y - h * .8], [x - w * .37 + i * w * .17, y - h * (.2 + i % 3 * .15)]], alpha(INK, .18), 3)
  if (lid) { shape(g, g => { g.moveTo(x - w * .54, y - h); g.quadraticCurveTo(x, y - h * 1.42, x + w * .54, y - h); g.quadraticCurveTo(x, y - h * .88, x - w * .54, y - h) }, hgrad(g, x - w / 2, x + w / 2, color, shade(color, .4), shade(color, -.35)), 3.5); shape(g, box(x - 12, y - h * 1.33, 24, 14, 6), '#4a2c18', 3) } else shape(g, oval(x, y - h, w / 2, w * .1), shade(color, -.6), 3.5)
}
function jar(g, x, y, w, color = '#8a4a28', band = '#c79a4a') {   // big water jar
  const h = w * 1.12, p = smooth([[x - w * .3, y - h], [x - w * .48, y - h * .72], [x - w * .47, y - h * .4], [x - w * .27, y], [x + w * .27, y], [x + w * .47, y - h * .4], [x + w * .48, y - h * .72], [x + w * .3, y - h]])
  shadow(g, x, y, w * .7, .6); shape(g, p, hgrad(g, x - w / 2, x + w / 2, shade(color, -.2), shade(color, .22), color, shade(color, -.5)), 4)
  inside(g, p, () => { for (const q of [.78, .7, .3]) stroke(g, [[x - w * .55, y - h * q], [x, y - h * (q - .06)], [x + w * .55, y - h * q]], band, 4); stroke(g, Array.from({ length: 11 }, (_, i) => [x - w * .5 + w * i / 10, y - h * (.5 + (i % 2 ? .06 : -.04))]), band, 6) })
  shape(g, oval(x, y - h, w * .33, w * .07), shade(color, -.55), 4)
}
function bottle(g, x, y, h, color = '#4f7a4a', label = '') {
  const w = h * .3; shape(g, g => { g.moveTo(x - w / 2, y); g.lineTo(x - w / 2, y - h * .58); g.quadraticCurveTo(x - w * .2, y - h * .7, x - w * .17, y - h * .96); g.lineTo(x + w * .17, y - h * .96); g.quadraticCurveTo(x + w * .2, y - h * .7, x + w / 2, y - h * .58); g.lineTo(x + w / 2, y); g.closePath() }, hgrad(g, x - w / 2, x + w / 2, shade(color, .3), color, shade(color, -.4)), 3)
  shape(g, box(x - w * .22, y - h, w * .44, h * .08, 2), '#a5392a', 2.4); if (label) shape(g, box(x - w / 2, y - h * .46, w, h * .24), label, 2)
}
function tin(g, x, y, w, h, color = '#b0402c') { shape(g, box(x - w / 2, y - h, w, h, 4), hgrad(g, x - w / 2, x + w / 2, shade(color, .1), shade(color, .25), shade(color, -.4)), 3); g.fillStyle = '#e8d6a4'; g.fillRect(x - w / 2 + 2, y - h * .66, w - 4, h * .34); shape(g, oval(x, y - h * .49, w * .17, h * .1), shade(color, -.1), 0); shape(g, oval(x, y - h, w / 2, w * .09), shade(color, .35), 3) }
function cup(g, x, y, w, color = '#ded3b4') { shape(g, oval(x + w * .55, y - w * .45, w * .2, w * .24), null, 4); shape(g, box(x - w / 2, y - w * .9, w, w * .9, 5), hgrad(g, x - w / 2, x + w / 2, shade(color, .25), color, shade(color, -.35)), 3); g.fillStyle = '#3f6d8c'; g.fillRect(x - w / 2 + 2, y - w * .84, w - 4, 4) }
function clock(g, x, y, r, hour, minute, color = '#6b3a1c') {   // x, y = middle of the dial
  shape(g, box(x - r * .75, y + r * .7, r * 1.5, r * 1.5, 6), hgrad(g, x - r, x + r, color, shade(color, -.4)), 3.5); shape(g, box(x - r * .5, y + r * .95, r, r * 1.05, 4), '#22130b', 2.5); stroke(g, [[x, y + r], [x, y + r * 1.6]], '#caa04c', 3); shape(g, oval(x, y + r * 1.68, r * .17, r * .17), '#d9ae55', 2.4)
  shape(g, oval(x, y, r * 1.15, r * 1.15), color, 4); shape(g, oval(x, y, r * .92, r * .92), '#eee0b8', 2.6)
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; stroke(g, [[x + Math.sin(a) * r * .74, y - Math.cos(a) * r * .74], [x + Math.sin(a) * r * .84, y - Math.cos(a) * r * .84]], INK, i % 3 ? 2 : 4) }
  const hand = (a, l, w) => stroke(g, [[x, y], [x + Math.sin(a) * l, y - Math.cos(a) * l]], INK, w); hand((hour % 12 + minute / 60) / 12 * TAU, r * .45, 5); hand(minute / 60 * TAU, r * .7, 3); shape(g, oval(x, y, 4, 4), INK, 0)
}
// lines: [{ text, size, color }]. style 'board' (painted sign) or 'paper' (note with tape)
function sign(g, x, y, w, h, lines, style = 'board', tilt = 0) {   // x, y = middle
  g.save(); g.translate(x, y); g.rotate(tilt); shadow(g, 6, 10, w * .62, .5, h * .66)
  if (style === 'paper') {
    shape(g, poly([[-w / 2, -h / 2], [w / 2, -h / 2 + 2], [w / 2 - 2, h / 2 - h * .1], [w / 2 - w * .08, h / 2], [-w / 2 + 1, h / 2 - 1]]), vgrad(g, -h / 2, h / 2, '#f8edcc', '#e6d3a2'), 2.6); shape(g, poly([[w / 2 - 2, h / 2 - h * .1], [w / 2 - w * .08, h / 2], [w / 2 - w * .09, h / 2 - h * .11]]), '#c9b27e', 1.8)
    g.fillStyle = alpha('#8fa7b0', .3); for (let i = 1; i < 6; i++) g.fillRect(-w / 2 + 4, -h / 2 + h * i / 6, w - 10, 1.4); shape(g, poly([[-w * .14, -h / 2 - h * .07], [w * .14, -h / 2 - h * .05], [w * .13, -h / 2 + h * .07], [-w * .15, -h / 2 + h * .05]]), alpha('#d9b75e', .85), 1.4, alpha(INK, .4))
  } else { shape(g, box(-w / 2, -h / 2, w, h, 5), '#8c2c1c', 4); shape(g, box(-w / 2 + 8, -h / 2 + 8, w - 16, h - 16, 3), vgrad(g, -h / 2, h / 2, '#f8ecc0', '#e4cd92'), 2.4); shape(g, box(-w / 2 + 16, -h / 2 + 16, w - 32, h - 32, 2), null, 2.4, '#b8392c') }
  const all = lines.reduce((s, l) => s + l.size * 1.35, 0); let ly = -all / 2; for (const l of lines) { ly += l.size * 1.35; letter(g, l.text, 0, ly - l.size * .3, l.size, l.color || '#4a2a14', w * .84) }
  speckle(g, -w / 2, -h / 2, w, h, .8); g.restore()
}
// food cupboard with wire-mesh doors
function cupboard(g, x, y, w, h, color = '#56705a', seed = 8) {   // x, y = middle of the bottom edge
  const l = x - w / 2, t = y - h; shadow(g, x, y, w * .7, .6, 40); shape(g, box(l, t, w, h - 26), '#1d1610', 4)
  for (let i = 0; i < 3; i++) { const sy = t + h * (.24 + i * .2); g.fillStyle = '#3d2a1a'; g.fillRect(l + 20, sy, w - 40, 8); for (let j = 0; j < 4; j++) j % 2 ? cup(g, l + w * (.22 + j * .19), sy, w * .09, '#b9ad90') : bowl(g, l + w * (.22 + j * .19), sy, w * .17, '#c5b996') }
  g.strokeStyle = alpha('#a4ab90', .22); g.lineWidth = 1; g.beginPath(); for (let i = l; i < l + w; i += 9) { g.moveTo(i, t); g.lineTo(i, y - h * .28) } for (let i = t; i < y - h * .28; i += 9) { g.moveTo(l, i); g.lineTo(l + w, i) } g.stroke()
  for (const [bx, by, bw, bh] of [[l, t, w, 30], [l, t, 24, h], [l + w - 24, t, 24, h], [x - 16, t + 30, 32, h * .7], [l, y - h * .3, w, 26]]) board(g, bx, by, bw, bh, color, seed + bx + by)
  planks(g, l + 24, y - h * .3 + 26, w - 48, h * .3 - 54, shade(color, -.1), seed, { size: 60, peel: .4 }); board(g, l, y - 32, w, 14, color, seed + 4)
  for (const s of [-1, 1]) shape(g, oval(x + s * 9, t + h * .38, 4, 4), '#c9a24c', 2); board(g, l - 12, t - 16, w + 24, 18, shade(color, .1), seed + 5)
}
function leafBig(g, x, y, len, rot, color = '#3f6b34', lw = 3) {   // banana leaf growing from x, y
  g.save(); g.translate(x, y); g.rotate(rot); const w = len * .17, p = g => { g.moveTo(0, 0); g.bezierCurveTo(len * .25, -w * 1.5, len * .8, -w * 1.1, len, len * .05); g.bezierCurveTo(len * .75, w * .9, len * .25, w * 1.1, 0, 0) }
  shape(g, p, vgrad(g, -w, w, shade(color, .16), color, shade(color, -.4)), lw); inside(g, p, () => { for (let i = 1; i < 16; i++) { const q = len * i / 16; stroke(g, [[q, 0], [q + len * .06, -w * 1.2]], alpha(INK, .28), 1.8); stroke(g, [[q, 0], [q + len * .06, w * 1.2]], alpha(INK, .28), 1.8) } }); stroke(g, [[0, 0], [len * .5, -len * .012], [len, len * .05]], shade(color, .35), 4); g.restore()
}
function bush(g, x, y, w, h, color = '#33552c', seed = 9, n = 60) {   // x, y = middle of the bottom edge
  const r = Clip.rng(seed); for (let i = 0; i < n; i++) { const q = i / n, a = r() * Math.PI, d = Math.sqrt(r()), px = x + Math.cos(a) * d * w / 2, py = y - Math.sin(a) * d * h * (1 - q * .35), l = 16 + r() * 26, ro = r() * TAU; shape(g, oval(px, py, l, l * .42, ro), shade(color, (q - .6) * .4 + (r() - .5) * .16), 2, alpha(INK, .7)); stroke(g, [[px - Math.cos(ro) * l * .8, py - Math.sin(ro) * l * .8], [px + Math.cos(ro) * l * .8, py + Math.sin(ro) * l * .8]], alpha(shade(color, .4), .4), 1.4) }
}
function skyBox(g, x, y, w, h, time = 'day', seed = 10) {
  const c = { day: ['#6fb0bd', '#cfe0c8'], morning: ['#8fb8b4', '#f6dca0'], evening: ['#4b3f5c', '#d9793e'], night: ['#0e1830', '#2c4a63'] }[time], r = Clip.rng(seed); g.fillStyle = vgrad(g, y, y + h, ...c); g.fillRect(x, y, w, h)
  if (time === 'night') for (let i = 0; i < 90; i++) shape(g, oval(x + r() * w, y + r() * h * .8, 1 + r() * 1.8, 1 + r() * 1.8), alpha('#f3ead0', .25 + r() * .6), 0)
  for (let i = 0; i < 4; i++) { const cx = x + r() * w, cy = y + h * (.12 + r() * .45), s = 90 + r() * 120; for (let j = 0; j < 7; j++) soft(g, cx + (j - 3) * s * .38, cy + (r() - .5) * s * .2, s * .5, time === 'night' ? '#4d6b80' : '#fff4d8', time === 'night' ? .16 : .55, s * .26) }
}
function tinRoof(g, pts, color = '#8a4a30', seed = 11) {   // four corners: top left, top right, bottom right, bottom left
  const r = Clip.rng(seed), n = Math.round(Math.hypot(pts[2][0] - pts[3][0], pts[2][1] - pts[3][1]) / 26), on = (a, b, q) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]
  shape(g, poly(pts), color, 4); inside(g, poly(pts), () => { for (let i = 0; i < n; i++) { const a = on(pts[0], pts[1], i / n), b = on(pts[0], pts[1], (i + 1) / n), c = on(pts[3], pts[2], (i + 1) / n), d = on(pts[3], pts[2], i / n); shape(g, poly([a, b, c, d]), shade(r() < .3 ? '#7f8078' : color, (r() - .5) * .35), 1.6, alpha(INK, .6)); g.fillStyle = alpha('#fff0c8', .1); g.beginPath(); poly([a, on(a, b, .4), on(d, c, .4), d])(g); g.fill() } }); shape(g, poly(pts), null, 4)
}
// steam that rises from x, y; pass the time
function steam(g, x, y, t, s = 1, a = .28) { for (let i = 0; i < 4; i++) { const p = (t * .32 + i / 4) % 1; soft(g, x + Math.sin(p * 5 + i * 2) * 16 * s, y - p * 130 * s, (16 + p * 34) * s, '#fff3da', a * Math.sin(p * Math.PI)) } }

// ---------- things people hold or that lie in a shot: PROPS[name](g, o, T, t), drawn around 0,0 = the grip ----------
const PROPS = {
  plate(g, o) { plate(g, 0, -4, o.r || 62, (o.r || 62) * (o.flat || .3), o.food ?? '', o.color || '#3f6d8c') },
  spoon(g, o) {   // load: what lies on it, 'rice' or 'egg'
    stroke(g, [[0, 26], [0, -34]], INK, 8); stroke(g, [[0, 26], [0, -34]], '#c9c6b4', 4.4); shape(g, oval(0, -46, 10, 15), hgrad(g, -10, 10, '#f3f0de', '#98958a'), 2.4)
    if (o.load === 'rice') { shape(g, smooth([[-13, -42], [-10, -56], [1, -63], [11, -56], [14, -43], [4, -34], [-7, -35]]), '#efe6cd', 1.8); for (const [x, y] of [[-5, -50], [3, -55], [6, -45], [-2, -42]]) stroke(g, [[x, y], [x + 3, y + 1.5]], '#a8977a', 1) }
    if (o.load === 'egg') { shape(g, smooth([[-22, -46], [-15, -61], [2, -66], [19, -58], [23, -43], [9, -31], [-12, -33]]), '#fbf5e2', 1.8, '#7a4d22'); shape(g, oval(1, -48, 8, 8), '#f0a02c', 1.4, '#a5601a') }
  },
  cup(g, o) { cup(g, 0, 26, 64, o.color || '#ded3b4') },
  bowl(g, o) { bowl(g, 0, 18, 84, o.color || '#e9dfc4', '#3f6d8c', o.food || '') },
  phone(g, o) { shape(g, box(-22, -70, 44, 86, 7), '#1c1c20', 2.6); shape(g, box(-17, -63, 34, 70, 2), o.color || '#9fd0d6', 0) },
  letter(g) { shape(g, box(-34, -40, 68, 50, 2), '#f2e6c4', 2.6); stroke(g, [[-34, -40], [0, -12], [34, -40]], alpha(INK, .7), 2) },
  torch(g) { shape(g, box(-10, -30, 20, 60, 4), '#8c2c1c', 2.8); shape(g, poly([[-10, -30], [10, -30], [17, -50], [-17, -50]]), '#c9c6b4', 2.8); soft(g, 0, -70, 80, '#fff0b8', .7) },
  bag(g, o) { shape(g, g => { g.moveTo(-30, 8); g.quadraticCurveTo(-44, 92, -30, 98); g.lineTo(30, 98); g.quadraticCurveTo(44, 92, 30, 8); g.closePath() }, vgrad(g, 8, 98, shade(o.color || '#b8644a', .2), shade(o.color || '#b8644a', -.2)), 2.8); shape(g, oval(0, 4, 18, 14), null, 3.4) },
}
