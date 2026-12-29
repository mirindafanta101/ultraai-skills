// A dark bedroom seen through a door that stands ajar. The person looks out through the gap.
place({
  paint(g, shot, T, u, t, V) {
    V.layer('room', .7, g => {
      planks(g, V.x0, V.y0, V.w, V.h, '#4c6273', 61, { size: 90 }); shelf(g, 640, 300, 420, '#4a3626', 62); tin(g, 720, 300, 60, 74, '#6d4a3a'); tin(g, 800, 300, 60, 92, '#46605a'); bottle(g, 1010, 300, 110, '#3f5a4a')
      soft(g, 900, 500, 700, '#0a0f18', .55)
    })
    V.glow(900, 520, 520, '#c8dccc', .38)
  },
  front(g, shot, T, u, t, V) {
    V.layer('frame', 1.2, g => {
      planks(g, V.x0, V.y0, 560 - V.x0, V.h, '#4f6d78', 63, { size: 84, peel: .5, wood: '#6d5238' }); board(g, 540, V.y0, 84, V.h, '#5a3c26', 64, 4)
      g.fillStyle = hgrad(g, 624, 700, alpha('#05070c', .6), alpha('#05070c', 0)); g.fillRect(624, V.y0, 76, V.h)
    })
    V.live(1.25, g => { g.translate(-Clip.prog(T, .1, .9, 'inOut') * -90, 0); const x = 1110; planks(g, x, V.y0, V.x1 - x + 120, V.h, '#6b4a30', 65, { size: 130 }); board(g, x, V.y0, 46, V.h, '#7a5636', 66, 4); board(g, x + 46, 300, V.x1 - x, 70, '#5f3f28', 67); board(g, x + 46, 820, V.x1 - x, 70, '#5f3f28', 68); shape(g, oval(x + 86, 560, 20, 20), '#b58b3e', 3.5); shape(g, oval(x + 80, 553, 6, 6), '#f0dca0', 0) })
  },
})
