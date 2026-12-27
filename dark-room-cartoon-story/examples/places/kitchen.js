// Kitchen: tiled wall, counter with a sink, hanging pans, window, tall fridge on the right.
// Fields of the shot: "fridge": {"openAt": 0.3} opens the fridge and lets its light fall into the room; "morning": true = daylight window.
const at = V => ({ x: V.x(V.narrow ? .84 : .8), w: V.S * .33, h: V.S * .66 })
const open = (s, T) => s.fridge ? Clip.prog(T, s.fridge.openAt ?? 0, .45, 'back') : 0
place({
  lights(s, T, V) {
    const out = [], f = at(V), o = open(s, T), l = f.x - f.w / 2
    if (o > 0) out.push({ x: f.x - f.w * .2, y: V.floor - f.h * .55, r: V.S * .75 * o, power: .95, glow: '#FFE9B055' }, { poly: [[l, V.floor - f.h * .9], [l - V.S * .75 * o, V.H * 1.1], [f.x + f.w * 1.6, V.H * 1.1], [f.x + f.w * .5, V.floor]], power: .45, glow: '#FFF0C81c' })
    else if (!s.morning) out.push({ x: V.x(V.narrow ? .3 : .36), y: V.floor - V.S * .42, r: V.S * .3, power: .45 })
    return out
  },
  paint(g, s, T, u, t, V) {
    const { S, floor, lw } = V, cx = V.x(V.narrow ? .3 : .36), day = s.morning
    room(g, V, { wall: '#5B7F86', floor: '#2A3A4E' })
    // tiles behind the counter
    for (let r = 0; r < 4; r++) for (let x = -S; x < V.W + S; x += S * .085) box(g, x + (r % 2) * S * .0425, floor - S * .47 + r * S * .055, S * .08, S * .05, S * .006, r % 2 ? '#6B9096' : '#648A91')
    // window
    windowAt(g, V, cx, floor - S * .63, S * .36, S * .27, { frame: '#46606C', sky: day ? '#A9D3CF' : '#2C4668', low: day ? '#F6E3B2' : '#5D7C97', view(g, x, y, w, h) {
      if (!day) { disc(g, x + w * .24, y + h * .26, S * .03, '#F1E8C6'); disc(g, x + w * .28, y + h * .22, S * .025, '#38547a') }
      for (let i = 0; i < 5; i++) { const b = x - w * .5 + i * w * .23, k = h * [.3, .46, .26, .4, .34][i]; g.fillStyle = day ? '#7FA5A0' : '#1D2F49'; g.fillRect(b, y + h - k, w * .2, k); g.fillStyle = day ? '#DDE8CF' : '#F5C674'; if (i % 2) g.fillRect(b + w * .05, y + h - k * .7, w * .05, w * .05) }
    } })
    // pans on a rail sway a little
    const rx = V.x(V.narrow ? .02 : .1); stroke(g, [[rx - S * .12, floor - S * .6], [rx + S * .1, floor - S * .6]], lw * 1.2, '#2A3B48')
    for (const [i, c] of [[0, '#3E5664'], [1, '#8A5A48']]) { g.save(); g.translate(rx - S * .06 + i * S * .11, floor - S * .6); g.rotate(Math.sin(t * 1.4 + i) * .04); stroke(g, [[0, 0], [0, S * .07]], lw * 1.3, INK); disc(g, 0, S * .115, S * .045, c, lw); disc(g, 0, S * .115, S * .028, darker(c, .2)); g.restore() }
    // counter, doors, sink
    const y = floor - S * .24, L = -S * .4, R = at(V).x - at(V).w * .5 - S * .03
    box(g, L, y, R - L, S * .245, 0, '#3E5664', lw); for (let x = R - S * .2; x > L; x -= S * .2) { box(g, x, y + S * .05, S * .175, S * .165, S * .01, '#466271', lw * .7); stroke(g, [[x + S * .065, y + S * .078], [x + S * .11, y + S * .078]], lw * 1.1, '#D9D2BC') }
    box(g, L, y - S * .028, R - L + S * .015, S * .034, S * .008, '#C9C1A9', lw)
    shape(g, null, lw * 2.6, () => { g.moveTo(cx, y - S * .03); g.lineTo(cx, y - S * .1); g.quadraticCurveTo(cx, y - S * .14, cx + S * .035, y - S * .14); g.quadraticCurveTo(cx + S * .06, y - S * .14, cx + S * .06, y - S * .11) }); shape(g, null, lw * 1.2, () => { g.moveTo(cx, y - S * .03); g.lineTo(cx, y - S * .1); g.quadraticCurveTo(cx, y - S * .14, cx + S * .035, y - S * .14); g.quadraticCurveTo(cx + S * .06, y - S * .14, cx + S * .06, y - S * .11) }, '#B9D3D6')
    if (!day) for (const [i, c] of [[0, '#C9635A'], [1, '#7FB98C'], [2, '#E2B45E']]) { const x = R - S * .24 + i * S * .06; box(g, x, y - S * .1, S * .046, S * .072, S * .008, c, lw * .8); box(g, x + S * .004, y - S * .116, S * .038, S * .02, S * .004, '#D9D2BC', lw * .7) }
    // fridge
    const f = at(V), x = f.x - f.w / 2, top = floor - f.h, o = open(s, T), body = '#8FB1B4'
    box(g, x, top, f.w, f.h + S * .02, S * .03, down(g, top, floor, lighter(body, .12), darker(body, .12)), lw * 1.1); g.fillStyle = '#1b2a3a40'; g.fillRect(x + f.w * .8, top + S * .02, f.w * .17, f.h - S * .02)
    const split = top + f.h * .3
    if (o > .02) {
      box(g, x + S * .018, split, f.w - S * .036, f.h * .68, S * .012, '#FFF3CF', lw)
      for (let i = 1; i < 4; i++) { const yy = split + f.h * .68 * i / 4; stroke(g, [[x + S * .025, yy], [x + f.w - S * .025, yy]], lw * .8, '#9DB9B6'); for (let k = 0; k < 3; k++) box(g, x + S * (.045 + k * .083), yy - S * (.04 + (k * i) % 3 * .012), S * .055, S * (.036 + (k * i) % 3 * .012), S * .006, ['#7FB98C', '#C9635A', '#5D7C97', '#E2B45E'][(k + i) % 4], lw * .6) }
      // the door swings towards us and gets wider
      const dw = f.w * .62 * o; shape(g, down(g, split, floor, '#B7CFCE', '#7E9FA4'), lw * 1.1, () => { g.moveTo(x + f.w, split); g.lineTo(x + f.w + dw, split - S * .025 * o); g.lineTo(x + f.w + dw, floor + S * .05 * o); g.lineTo(x + f.w, floor); g.closePath() })
    } else { stroke(g, [[x, split], [x + f.w, split]], lw); for (const [a, b] of [[top + f.h * .1, top + f.h * .24], [split + f.h * .06, split + f.h * .26]]) stroke(g, [[x + f.w * .13, a], [x + f.w * .13, b]], lw * 2.2) }
    if (o <= .02) { box(g, x + f.w * .42, split + f.h * .08, S * .06, S * .06, 0, '#F1D77A', lw * .6); disc(g, x + f.w * .7, split + f.h * .16, S * .014, '#C9635A', lw * .6); disc(g, x + f.w * .5, top + f.h * .13, S * .014, '#5FBDB0', lw * .6) }
  },
})
