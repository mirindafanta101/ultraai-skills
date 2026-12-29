// The house at night. Somebody washes a plate behind the lit window. The roof starts below 35% of the height: the title stands in the sky above it.
const low = draw => g => { g.save(); g.translate(960, 915); g.scale(.88, .88); g.translate(-960, -842); draw(g); g.restore() }
place({
  paint(g, shot, T, u, t, V) {
    V.layer('sky', .3, g => { skyBox(g, V.x0, V.y0, V.w, 900 - V.y0, 'night', 71); soft(g, 1480, 210, 260, '#cfe0e8', .45); shape(g, oval(1480, 210, 58, 58), '#e9ecd6', 0) })
    V.layer('trees', .5, g => { for (let i = 0; i < 9; i++) bush(g, V.x0 + (i + .5) * V.w / 9, 880, 360, 330 + (i * 53) % 170, '#1f3a38', 72 + i, 46) })
    V.layer('ground', .8, g => { g.fillStyle = vgrad(g, 850, V.y1, '#33463f', '#22302e'); g.fillRect(V.x0, 850, V.w, V.y1 - 850); const r = Clip.rng(80); shape(g, smooth([[905, 862], [1005, 862], [1075, 965], [1240, V.y1 + 60], [620, V.y1 + 60], [845, 965]]), '#6d6450', 3); for (let i = 0; i < 190; i++) { const x = V.x0 + r() * V.w, y = 862 + r() * (V.y1 - 862); stroke(g, [[x, y], [x + 4, y - 14 - r() * 12]], alpha(r() < .5 ? '#5f7f5c' : '#15211f', .8), 3) } })
    V.layer('house', .9, low(g => {
      for (const x of [590, 780, 1130, 1300]) board(g, x, 690, 34, 150, '#4b3524', x); g.fillStyle = '#0d1012'; g.fillRect(560, 690, 800, 60); shadow(g, 960, 842, 520, .7, 40)
      planks(g, 560, 420, 800, 282, '#5d6a62', 81, { dir: 'h', size: 40, peel: .3 }); shape(g, box(560, 420, 800, 282), null, 4); board(g, 540, 694, 840, 26, '#5a3c26', 82)
      planks(g, 1140, 470, 130, 224, '#4a3524', 83, { size: 44 }); shape(g, box(1140, 470, 130, 224), null, 5)
      tinRoof(g, [[640, 270], [1280, 270], [1430, 440], [490, 440]], '#74503f', 84); board(g, 1120, 716, 170, 16, '#5a3c26', 85); board(g, 1130, 756, 170, 16, '#5a3c26', 86); board(g, 1140, 800, 170, 16, '#5a3c26', 87)
      g.fillStyle = vgrad(g, 490, 650, '#fff0b0', '#f2bd5e'); g.fillRect(730, 490, 260, 160)
    }))
    V.live(.9, low(g => inside(g, box(730, 490, 260, 160), () => {   // the shadow in the window
      const w = Math.sin(t * 7) * 7, c = '#3a2114'; shape(g, smooth([[812, 660], [806, 596], [838, 572], [872, 580], [890, 612], [892, 660]]), c, 0); shape(g, oval(862, 548, 25, 29, .2), c, 0); shape(g, oval(842, 524, 14, 12), c, 0); shape(g, oval(936 + w * .3, 598, 29, 31), c, 0); stroke(g, [[872, 600], [902, 628], [932 + w, 606 + w * .7]], c, 17); shape(g, oval(936 + w * .3, 598, 20, 22), alpha('#f2bd5e', .25), 0)
    })))
    V.layer('win', .9, low(g => { for (const x of [856]) board(g, x, 490, 8, 160, '#4b3018', 88, 2); board(g, 714, 474, 292, 18, '#6b4526', 89); board(g, 714, 490, 16, 160, '#6b4526', 90); board(g, 990, 490, 16, 160, '#6b4526', 91); board(g, 704, 650, 312, 20, '#7a5030', 92); for (const s of [-1, 1]) planks(g, s < 0 ? 626 : 1010, 484, 84, 172, '#46605a', 93 + s, { size: 28 }) }))
    V.layer('yard', 1, g => { jar(g, 500, 950, 150, '#6d4a36'); jar(g, 1420, 940, 122, '#5d4a40'); bush(g, 1600, 980, 330, 210, '#2c4c3a', 94) })
    V.glow(872, 676, 430, '#ffcf78', .85, .9); V.glow(1480, 210, 420, '#a9d0ea', .4, .3)
  },
  over(g, shot, T, u, t, V) {
    V.layer('near', 1.5, g => { for (const [x, y, l, a] of [[150, 1130, 620, -1.25], [60, 1100, 640, -.8], [230, 1160, 560, -.55], [1800, 1130, 600, -1.9], [1890, 1100, 640, -2.4]]) leafBig(g, V.tall ? 960 + (x - 960) * .6 : x, V.tall ? y + 330 : y, l, a, '#29483a', 4) }, 3)
  },
})
