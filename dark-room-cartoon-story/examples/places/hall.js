// Upstairs hall: striped wallpaper, the sister's bedroom door with a moon sign, family pictures, a side table, a runner on the floor.
place({
  paint(g, s, T, u, t, V) {
    const { S, floor, lw } = V, dx = V.x(V.narrow ? .8 : .82)
    room(g, V, { wall: '#577784', floor: '#2B3548', stripe: '#6C8C94' })
    // panel under the wallpaper
    box(g, -S, floor - S * .2, V.W + S * 2, S * .18, 0, '#3E5664', lw); for (let x = -S * .5; x < V.W + S; x += S * .24) box(g, x, floor - S * .165, S * .2, S * .11, S * .008, '#466271', lw * .6)
    // runner carpet
    box(g, -S, floor + S * .07, V.W + S * 2, S * .12, 0, '#6B4152', lw * .8); for (const y of [.085, .172]) stroke(g, [[-S, floor + S * y], [V.W + S, floor + S * y]], lw * .7, '#C99A62')
    doorAt(g, V, dx, S * .3, S * .62, { color: '#6A4A5E', trim: '#8C6A58' })
    // sign on the door: a sleeping moon
    const sy = floor - S * .5; stroke(g, [[dx - S * .05, sy], [dx, sy - S * .05], [dx + S * .05, sy]], lw * .6); disc(g, dx, sy + S * .03, S * .055, '#33476B', lw * .8); disc(g, dx - S * .004, sy + S * .03, S * .034, '#F1E8C6'); disc(g, dx + S * .014, sy + S * .022, S * .029, '#33476B')
    // pictures
    const px = V.x(V.narrow ? .22 : .2)
    pictureAt(g, V, px, floor - S * .56, S * .17, S * .2, { back: '#A9C7C0', view(g, x, y, w, h) { poly(g, [[x - w, y + h * .5], [x - w * .1, y - h * .12], [x + w * .5, y + h * .5]], '#4F8A6B', lw * .5); disc(g, x + w * .2, y - h * .15, w * .08, '#F5C674') } })
    pictureAt(g, V, px + S * .23, floor - S * .5, S * .13, S * .13, { frame: '#46606C', back: '#D9C7A6', view(g, x, y, w, h) { for (const d of [-1, 1]) { disc(g, x + d * w * .15, y, w * .12, '#E8B98E', lw * .5); disc(g, x + d * w * .15, y + h * .36, w * .17, d > 0 ? '#D8796A' : '#5D7C97', lw * .5) } } })
    if (!V.narrow) {
      // side table with a plant
      const x = V.x(.56); plantAt(g, V, x, floor - S * .2, S * .17); box(g, x - S * .1, floor - S * .2, S * .2, S * .028, S * .006, '#8A5A48', lw); for (const d of [-1, 1]) stroke(g, [[x + d * S * .08, floor - S * .17], [x + d * S * .085, floor + S * .015]], lw * 2.2, '#5A3A38')
    }
  },
})
