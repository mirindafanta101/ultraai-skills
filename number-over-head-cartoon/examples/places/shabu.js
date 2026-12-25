// The hotpot restaurant of this story. Painted from X0 to X0 + XW and drawn with the helpers of engine/draw.js.
place({
  paint(g, shot, T, u, t, V) {
    V.layer(.6, () => {
      rect(X0, -300, XW, 2600, '#7A3B32')                                            // red wall
      for (let x = X0; x < X0 + XW; x += 180) rect(x, -300, 8, 1500, '#6A322B')
      rect(X0, 1130, XW, 1300, NIGHT.wood); rect(X0, 1118, XW, 18, '#5D4636')          // wood below
      for (let x = X0; x < X0 + XW; x += 240) line(`M${x} 1140V2300`, 5, '#3A2A21')
      for (const x of [-660, 540, 1740]) {                                            // round windows to the night street
        const hole = oval(x, 690, 230)
        withG(() => { g.clip(hole); rect(x - 240, 440, 480, 500, NIGHT.sky1); for (let i = 0; i < 6; i++) { rect(x - 230 + i * 80, 720 - (i * 37) % 90, 70, 300, NIGHT.far); rect(x - 210 + i * 80, 760, 12, 18, NIGHT.lit[i % 3]); rect(x - 188 + i * 80, 810, 12, 18, NIGHT.lit[(i + 1) % 3]) } })
        shape(hole, null, 26, '#4A372B'); line(`M${x} 460V920M${x - 230} 690H${x + 230}`, 12, '#4A372B')
      }
      for (const x of [-60, 1140, -1260, 2340]) {                                     // menu strips
        for (let i = 0; i < 3; i++) { shape(rr(x - 105 + i * 74, 560, 60, 250, 6), '#EDE6D8', 5); for (let k = 0; k < 5; k++) rect(x - 92 + i * 74, 590 + k * 42, 34 - (k * 7) % 16, 10, i === 1 ? '#C24135' : '#8C6B45') }
      }
    })
    V.layer(.75, () => {
      for (const [i, x] of [-880, -520, -160, 200, 880, 1240, 1600, 1960].entries()) withG(() => {   // hanging lamps
        g.translate(x, -20); g.rotate(Math.sin(t * 1.1 + i) * .025); line('M0 0V210', 6, '#2B2230')
        g.fillStyle = 'rgba(255,233,176,.13)'; g.fill(oval(0, 270, 170)); shape(P('M-78 268Q-70 196 0 196Q70 196 78 268Z'), '#C24135', 7); shape(oval(0, 272, 30, 18), '#FFE9B0', 5)
      })
    })
  },
})
