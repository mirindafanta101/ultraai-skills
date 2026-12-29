// Grandmother's kitchen. shot.time: evening (lamp on), night (moon), morning. shot.dish: "one" = only her plate is on the table, "both", "none".
// Her plate has a blue rim and stands on the left, the second plate a red rim and stands on the right, the cup between them: the same in tabletop.js.
const RED = '#a5432c'
place({
  paint(g, shot, T, u, t, V) {
    const time = shot.time || 'evening', night = time === 'night', lamp = time === 'evening'
    V.layer('wall', .8, g => {
      planks(g, V.x0, V.y0, V.w, 560 - V.y0, '#8f8a5c', 11, { peel: .55, wood: '#9a6a38' })
      planks(g, V.x0, 560, V.w, 262, '#3f6664', 12, { peel: .7, wood: '#7a5230', size: 64 })
      board(g, V.x0, 548, V.w, 26, '#7a4522', 13)
      windowFrame(g, 1250, 190, 270, 290, { time })
      shelf(g, 400, 300, 400, '#7a4522', 5); shelf(g, 430, 460, 350, '#7a4522', 6)
      for (let i = 0; i < 4; i++) tin(g, 446 + i * 58, 300, 48, 62 + (i % 2) * 18, ['#b0402c', '#3f6d6a', '#c08a34', '#5a6b3a'][i])
      bottle(g, 700, 300, 92, '#4f6e3a', '#e8d6a4'); bottle(g, 742, 300, 78, '#7c4a22', '#d9c48c')
      for (let i = 0; i < 3; i++) bowl(g, 486 + i * 74, 460, 62, i % 2 ? '#c9b98c' : '#e4dabc', i % 2 ? '#a5432c' : '#3f6d8c')
      cup(g, 716, 460, 34); clock(g, 1080, 250, 44, night ? 2 : lamp ? 6 : 7, night ? 12 : lamp ? 5 : 20)
      floorBoards(g, V.x0, 820, V.w, V.y1 - 820, '#80502c', 14, 960, 380)
      g.fillStyle = vgrad(g, 820, 900, alpha('#0c0603', .55), alpha('#0c0603', 0)); g.fillRect(V.x0, 820, V.w, 80)
    })
    V.layer('mid', .9, g => {
      cupboard(g, 200, 860, 300, 560, '#5b7358', 21)
      sign(g, 200, 452, 158, 128, [{ text: 'กินแล้ว', size: 32, color: '#b8341f' }, { text: 'ล้างจานด้วยนะ', size: 23 }], 'paper', -.03)
      jar(g, 420, 880, 150, '#8a4a28'); table(g, 1190, 600, 640, 264, '#6d4222', 22)
      // dish rack with one clean plate, and the charcoal stove
      shadow(g, 1360, 602, 150, .5); shape(g, box(1232, 584, 250, 16, 4), '#8d9a90', 3)
      if (time === 'morning') { shape(g, oval(1352, 508, 66, 76), hgrad(g, 1286, 1418, '#fffaea', '#ece3ca', '#bfb498'), 3.4); shape(g, oval(1352, 508, 61, 71), null, 4.5, RED); shape(g, oval(1352, 510, 43, 51), '#e9dfc6', 2, alpha(INK, .5)); stroke(g, [[1322, 470], [1312, 500], [1318, 532]], '#ffffff', 6) }
      for (let i = 0; i < 9; i++) stroke(g, [[1246 + i * 28, 586], [1246 + i * 28, 540]], '#c4cbbd', 5); stroke(g, [[1240, 542], [1476, 542]], '#dfe3d2', 5)
      shape(g, poly([[1580, 600], [1562, 520], [1758, 520], [1740, 600]]), hgrad(g, 1560, 1760, '#a65a34', '#c4774a', '#6e3419'), 3.6); shape(g, box(1626, 552, 68, 34, 6), lamp ? '#f08a32' : '#1c100a', 3); pot(g, 1660, 524, 176, '#8d968f')
      for (const [x, y] of [[1560, 716], [1650, 716], [1740, 716]]) bottle(g, x, 860, 90 + (x % 4) * 6, x % 3 ? '#55703e' : '#7a4a26')
    })
    V.layer('beam', .95, g => {
      board(g, V.x0, 20, V.w, 46, '#5a3219', 31); if (V.y0 < -60) board(g, V.x0, -230, V.w, 40, '#4a2814', 32)
      for (const [x, l] of [[330, 70], [372, 96], [1160, 84], [1560, 96], [1604, 70]]) { stroke(g, [[x, 60], [x, 60 + l]], INK, 11); stroke(g, [[x, 60], [x, 60 + l]], '#8f8d7c', 5); shape(g, g => { g.moveTo(x - 25, 60 + l); g.quadraticCurveTo(x - 22, 92 + l, x, 92 + l); g.quadraticCurveTo(x + 22, 92 + l, x + 25, 60 + l); g.closePath() }, hgrad(g, x - 25, x + 25, '#b9b6a0', '#6f6c5c'), 3) }
      for (let j = 0; j < 7; j++) shape(g, oval(1700 + (j % 2) * 24, 88 + j * 17, 17, 14), shade('#e2d3b2', -.05 * j), 2.6); stroke(g, [[250, 62], [250, 176]], '#6d5a34', 4); for (let j = 0; j < 12; j++) { const s = j % 2 ? 1 : -1, y = 84 + j * 8; shape(g, smooth([[250, y], [250 + s * 14, y + 6], [250 + s * 25, y + 28], [250 + s * 9, y + 16]]), j % 5 ? '#a3341f' : '#5e7a34', 2.2) }
    })
    if (lamp) { V.live(.9, g => steam(g, 1660, 420, t, 1)); V.glow(1660, 570, 170, '#ff9a3c', .5, .9) }
    V.live(1, g => { g.translate(930, -40); g.rotate(Math.sin(t * 1.1) * .012); g.translate(0, 210); hangingLamp(g, 0, 0, 1, lamp, '#4f7a68') })
    if (lamp) { V.glow(930, 190, 760, '#ffd890', .8); V.glow(930, 640, 520, '#ffcf80', .35) }
    if (night) { V.live(.8, g => lightBeam(g, [1256, 1514, 504], [820, 1210, 1010], '#a9cfe4', .4)); V.glow(1390, 320, 420, '#a9d0ea', .6, .8); V.glow(1040, 690, 420, '#9cc4dd', .5) }
    if (time === 'morning') V.glow(1385, 380, 700, '#ffe8a8', .7, .8)
  },
  // in front of the people
  front(g, shot, T, u, t, V) {
    if (shot.table === false) return
    V.layer('table', 1, g => {
      table(g, 560, 716, 800, 250, '#7a4522', 41); cloth(g, 552, 706, 816, 84, '#d8cfa6', '#7a9a80', 42)
      shape(g, poly([[600, 680], [1320, 680], [1368, 710], [552, 710]]), vgrad(g, 680, 710, '#a9a27c', '#e2d9b2'), 3)
      if (shot.dish !== 'none') plate(g, 790, 690, 74, 17, 'rice egg veg'); if (shot.dish === 'both') plate(g, 1070, 690, 74, 17, 'rice egg', RED)
      cup(g, 926, 694, 34)
    })
    if (shot.dish !== 'none' && !shot.time) V.live(1, g => { steam(g, 790, 660, t, .7, .2) })
    V.layer('near', 1.35, g => { chair(g, 640, 1110, 1.05, '#4a2814', 43); chair(g, 1290, 1110, 1.05, '#4a2814', 44) }, 2)
  },
})
