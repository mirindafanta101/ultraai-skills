// The table from above: her plate (blue rim, left) and the second plate (red rim, right) on a checked cloth.
// shot.serve = [{ at, food }]: what the hand puts on the second plate, and when.
place({
  paint(g, shot, T, u, t, V) {
    V.layer('cloth', .9, g => {
      planks(g, V.x0, V.y0, V.w, V.h, '#6d3f20', 51, { dir: 'h', size: 120 })
      const x = 200, w = 1520, y = V.y0, h = V.h; g.save(); shadow(g, 960, 540, 1000, .5, 900); g.fillStyle = '#dcd3aa'; g.fillRect(x, y, w, h)
      for (let i = 0; i * 118 < w; i++) { g.fillStyle = alpha('#7a9a80', .42); g.fillRect(x + 24 + i * 118, y, 48, h); g.fillStyle = alpha('#4c6e5c', .6); g.fillRect(x + 92 + i * 118, y, 5, h) }
      for (let i = Math.floor(y / 118); i * 118 < y + h; i++) { g.fillStyle = alpha('#7a9a80', .42); g.fillRect(x, 24 + i * 118, w, 48); g.fillStyle = alpha('#4c6e5c', .6); g.fillRect(x, 92 + i * 118, w, 5) }
      const r = Clip.rng(52); for (let i = 0; i < 9; i++) { const a = x + r() * w, b = y + r() * h; stroke(g, [[a, b], [a + 90, b + 30 * r()], [a + 200, b - 20]], alpha(INK, .1), 5) } speckle(g, x, y, w, h, 1.2); shape(g, box(x, y - 20, w, h + 40), null, 5); g.restore()
    })
    const up = V.tall ? [[960, 130], [960, 690]] : [[640, 540], [1290, 520]], food = served(shot.serve, T)
    V.layer('plates', 1, g => {
      plate(g, ...up[0], 270, 262, 'rice egg veg')
      const cup = V.tall ? [640, 410] : [965, 170]; shape(g, oval(...cup, 78, 76), hgrad(g, cup[0] - 80, cup[0] + 80, '#f6eed6', '#b9ad8c'), 5); shape(g, oval(...cup, 62, 60), '#8d4a1f', 3)
    })
    V.live(1, g => { plate(g, ...up[1], 270, 262, food, '#a5432c'); steam(g, up[0][0] - 30, up[0][1] - 60, t, 2, .16); steam(g, up[1][0] - 30, up[1][1] - 60, t + 1.3, 2, .16 * (food.rice || 0)) })
    V.glow(960, 420, 900, '#ffdc96', .55)
  },
})
