// Close picture inside the fridge: one pudding on a glass shelf with a warning note. Also adds the prop "pudding" for hands.
const pudding = (g, l, T = 0) => {   // about 40 wide, stands on y 14
  const q = Math.sin(T * 9) * .8
  shape(g, '#F6D98C', l, () => { g.moveTo(-13 + q, -12); g.quadraticCurveTo(0 + q, -19, 13 + q, -12); g.lineTo(17, 6); g.lineTo(-17, 6); g.closePath() })
  shape(g, '#8A4A2A', l, () => { g.moveTo(-14 + q, -12); g.quadraticCurveTo(q, -21, 14 + q, -12); g.quadraticCurveTo(14 + q, -4, 10, -6); g.quadraticCurveTo(6, 2, 1, -5); g.quadraticCurveTo(-5, -1, -8, -6); g.quadraticCurveTo(-15, -3, -14 + q, -12) })
  disc(g, q, -21, 4.4, '#D8493F', l * .8); stroke(g, [[q, -25], [q + 2, -31, q + 7, -32]], l * .7); stroke(g, [[-8 + q, -13], [-3 + q, -15]], l, '#FFE9C0')
  shape(g, '#CFE8E8', l, () => { g.moveTo(-20, 3); g.lineTo(20, 3); g.lineTo(15, 14); g.lineTo(-15, 14); g.closePath() })
}
place({
  props: { pudding: (g, l, T) => { g.translate(-10, -19); g.scale(1.2, 1.2); pudding(g, l / 1.2, T) } },
  lights: (s, T, V) => [{ x: V.x(.45), y: V.H * .42, r: V.S * .75, power: .9, glow: '#FFE9B050' }],
  paint(g, s, T, u, t, V) {
    const { S, W, H, lw } = V, y = H * (V.narrow ? .6 : .72), cx = V.x(.45)
    g.fillStyle = down(g, 0, H, '#C6DAD4', '#8FB0B2'); g.fillRect(-W, -H, W * 3, H * 3)
    for (let x = cx - S * 1.2; x < W + S; x += S * .3) stroke(g, [[x, -H], [x, H * 2]], lw * .7, '#7F9FA3')
    // neighbours on the shelf, cool and quiet
    const jar = (x, w, h, c, lid) => { box(g, x - w / 2, y - h, w, h, S * .018, down(g, y - h, y, lighter(c, .1), darker(c, .2)), lw); box(g, x - w * .42, y - h - S * .028, w * .84, S * .036, S * .008, lid, lw); box(g, x - w * .3, y - h * .7, w * .6, h * .36, S * .008, '#D9D2BC', lw * .6) }
    jar(cx - S * .5, S * .17, S * .34, '#5D8C7C', '#3E5664'); jar(cx - S * .7, S * .15, S * .25, '#7A6A86', '#D9D2BC'); jar(cx + S * .5, S * .2, S * .22, '#5D7C97', '#A06A48'); jar(cx + S * .74, S * .16, S * .4, '#4F7A86', '#3E5664')
    // shelf above and the glass shelf
    const y2 = y - S * .62; box(g, -W, y2, W * 3, S * .03, 0, '#DCEBE6', lw); for (const [x, c] of [[-.4, '#C9635A'], [-.1, '#7FB98C'], [.22, '#6B88A0'], [.5, '#B99A62']]) box(g, cx + x * S, y2 - S * .16, S * .19, S * .16, S * .02, c, lw)
    box(g, -W, y, W * 3, S * .034, 0, '#E3F0EC', lw); g.fillStyle = down(g, y + S * .04, H, '#6E9196', '#3E5664'); g.fillRect(-W, y + S * .037, W * 3, H)
    // the pudding and its note
    disc(g, cx, y, S * .2, '#2a434955', 0, S * .014)
    g.save(); g.translate(cx, y - S * .115); g.scale(S * .0085, S * .0085); pudding(g, lw * 1.1 / (S * .0085), T); g.restore()
    g.save(); g.translate(cx + S * .19, y - S * .36); g.rotate(.09 + Math.sin(t * 3) * .02); const n = S * .27
    box(g, -n / 2, -n * .36, n, n * .72, S * .006, '#F1D77A', lw * .9); box(g, -n * .16, -n * .43, n * .32, n * .13, 0, '#E8E2CEcc', lw * .5)
    g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${n * .22}px Clip`; g.fillText('ของปุ้ย', 0, -n * .1); g.font = `${n * .17}px Clip`; g.fillStyle = '#B8372F'; g.fillText('ห้ามแตะ!', 0, n * .17); g.restore()
    // cold mist drifts along the shelf
    for (let i = 0; i < 6; i++) { const x = ((i * .23 + t * .05) % 1.3 - .15) * W; disc(g, x, y + S * .02 + (i % 2) * S * .02, S * .15, '#F4FBF826', 0, S * .04) }
  },
})
