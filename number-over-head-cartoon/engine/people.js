// The character kit. Local units: waist is (0,0), y grows down, chin at -335, top of skull about -805, feet at +LEG.
const LEG = 235
const LOOK = { skin: '#EFCDAB', hair: '#241C22', style: 'short', top: '#5B7FB8', wear: 'tee', inner: '#F4EEDF', pants: '#343A4C', shoes: '#F4EEDF', wide: 1 }
// b: brow [left lift, left tilt, right lift, right tilt] (tilt > 0 = inner end down), lid 0..1.25, arc = smiling eyes, curve = mouth corners, open = idle mouth
const MOODS = {
  neutral: { b: [0, 0, 0, 0], lid: .85, arc: 0, curve: .1 },
  happy: { b: [10, -6, 10, -6], lid: .9, arc: 1, curve: 1 },
  smile: { b: [6, -5, 6, -5], lid: .85, arc: 0, curve: .9 },
  smug: { b: [-8, 12, 22, -4], lid: .48, arc: 0, curve: .8 },
  worried: { b: [8, -20, 8, -20], lid: .95, arc: 0, curve: -.6 },
  panic: { b: [26, -20, 26, -20], lid: 1.15, arc: 0, curve: -.7, open: 'grit', pupil: .7 },
  shock: { b: [34, -8, 34, -8], lid: 1.25, arc: 0, curve: 0, open: 'round', pupil: .55 },
  sleepy: { b: [4, -8, 4, -8], lid: .28, arc: 0, curve: -.1 },
  bored: { b: [-4, 0, -4, 0], lid: .45, arc: 0, curve: -.25 },
  angry: { b: [-14, 24, -14, 24], lid: .7, arc: 0, curve: -.7 },
  sad: { b: [4, -24, 4, -24], lid: .6, arc: 0, curve: -.9 },
}
// hand targets for the screen-left arm; the right arm mirrors x
const POSES = {
  down: [-205, -10], hip: [-150, -40], table: [-120, -28], chest: [-60, -120], hold: [-190, -200], up: [-265, -470], wave: [-270, -480],
  cheek: [-158, -430], cheeks: [-158, -430], point: [-330, -215], shrug: [-300, -215], phone: [-110, -190], pray: [-20, -205], chin: [-70, -318], head: [-170, -520],
}
const HANDS = { wave: 'open', cheeks: 'open', shrug: 'open', head: 'open', point: 'point', pray: 'open' }

// ch.acts: keyframes in scene time [{at, dur, mood, look, lookY, tilt, armL, armR}]; everything not named keeps its last value
function moodState(ch, t) {
  let a = { mood: 'neutral', look: 0, lookY: 0, tilt: 0, armL: 'down', armR: 'down', ...ch }, b = a, p = 1
  for (const k of [...(ch.acts || [])].sort((x, y) => x.at - y.at)) if (t >= k.at) { a = b; b = { ...b, ...k }; p = Clip.prog(t, k.at, k.dur || .22, 'out') }
  const A = MOODS[a.mood] || MOODS.neutral, B = MOODS[b.mood] || MOODS.neutral, L = (x, y) => Clip.lerp(x, y, p)
  const arm = (s, side) => { const v = s[side ? 'armR' : 'armL']; if (Array.isArray(v)) return v; const q = POSES[v] || POSES.down; return [side ? -q[0] : q[0], q[1]] }
  const arms = [0, 1].map(i => { const x = arm(a, i), y = arm(b, i); return [L(x[0], y[0]), L(x[1], y[1])] })
  return { b: B.b.map((v, i) => L(A.b[i], v)), lid: L(A.lid, B.lid), arc: p > .5 ? B.arc : A.arc, curve: L(A.curve, B.curve), open: B.open, pupil: B.pupil || 1,
    look: L(a.look, b.look), lookY: L(a.lookY, b.lookY), tilt: L(a.tilt, b.tilt), arms, poses: [b.armL, b.armR], mood: b.mood }
}

const HEAD = P('M-62-338Q0-324 62-338C122-352 150-446 156-560C164-724 112-806 0-806C-112-806-164-724-156-560C-150-446-122-352-62-338Z')
const CURLS = [[-150, -640, 52], [150, -642, 50], [-160, -720, 54], [158, -722, 54], [-112, -790, 60], [108, -792, 60], [-45, -828, 62], [35, -830, 62], [-70, -738, 52], [80, -736, 52], [5, -748, 52]]
const headTop = c => ({ bun: -965, curly: -900, bob: -868, long: -868, cap: -892, pony: -868, bald: -815, spiky: -905 }[c.style] || -865) - (c.acc.includes('rollers') ? 50 : 0) - (c.acc.includes('towel') ? 90 : 0)

function hairBack(c, lw, sway) {
  const h = c.hair
  if (c.style === 'bob') shape(P('M-186-640C-200-880 200-880 186-640L204-400Q150-352 96-372L-96-372Q-150-352-204-400Z'), dark(h, .35), lw)
  if (c.style === 'long') shape(P(`M-182-640C-196-880 196-880 182-640C196-440 ${200 + sway}-260 ${176 + sway}-120Q120-100 70-140L-70-140Q-120-100 ${-176 + sway}-120C${-200 + sway}-260-196-440-182-640Z`), dark(h, .35), lw)
  if (c.style === 'pony') shape(P(`M96-720C250-760 ${270 + sway}-560 ${226 + sway * 2}-330Q${205 + sway * 2}-300 ${190 + sway * 2}-340C${200 + sway}-500 180-600 110-640Z`), h, lw)
  if (c.style === 'bun') { shape(oval(sway * .3, -890, 74, 66), h, lw); line('M-34-905Q0-935 36-908M-40-878Q-6-900 30-880', 5, light(h, .25)) }
}
const CUTS = {
  short: 'M-168-590C-192-780-120-862 0-862C120-862 192-780 168-590L148-660Q120-720 60-728L20-694L-6-732L-52-692L-78-728Q-130-712-146-650Z',
  spiky: 'M-166-590C-186-720-172-760-176-800L-128-790L-120-862L-62-828L-20-905L26-836L92-878L104-812L166-816C176-740 184-700 166-590L146-664L96-716L56-680L14-724L-34-684L-78-722L-142-664Z',
  bob: 'M-186-500C-210-800-130-868 0-868C130-868 210-800 186-500Q168-480 152-512C156-600 150-650 132-676L-126-676C-150-650-156-600-152-512Q-168-480-186-500Z',
  long: 'M-184-470C-206-800-130-868 0-868C130-868 206-800 184-470Q164-460 154-520C150-620 110-720 24-786C-60-720-130-650-152-520Q-164-460-184-470Z',
  pony: 'M-170-560C-190-790-120-868 0-868C120-868 190-790 170-560L150-640C110-690 40-730-40-790C-60-730-120-690-150-620Z',
  bun: 'M-172-540C-190-780-124-862 0-862C124-862 190-780 172-540Q160-530 154-570C150-650 90-706-24-770C-40-700-120-680-154-570Q-160-530-172-540Z',
  cap: 'M-166-540L-172-690L172-690L166-540L146-600L146-680L-146-680L-146-600Z',
}
function hairFront(c, lw) {
  const h = c.hair, hi = light(h, .28)
  if (c.style === 'curly') {
    for (const [x, y, r] of CURLS) shape(oval(x, y, r), h, lw * 2)
    for (const [x, y, r] of CURLS) { g.fillStyle = h; g.fill(oval(x, y, r)) }
    for (const [x, y, r] of CURLS) line(`M${x - r * .4} ${y - r * .1}Q${x} ${y - r * .7} ${x + r * .4} ${y - r * .15}`, 5, hi)
    return
  }
  if (!CUTS[c.style]) return
  shaded(P(CUTS[c.style]), h, lw, () => { g.fillStyle = 'rgba(0,0,0,.22)'; g.fill(P('M60-880L200-880L200-440L140-440Z')) })
  if (c.style !== 'cap') line('M-118-790Q-80-830-30-838M-138-740Q-128-772-104-796M40-836Q92-826 122-784', 5, hi)
  if (c.style === 'bob') line('M-90-690L-86-740M-40-690L-38-752M12-690L12-756M64-690L60-748', 5, hi)
}
function capHat(c, lw) {
  const k = c.capColor || '#C24135'
  shaded(P('M-172-690C-176-830-100-880 0-880C100-880 176-830 172-690Q0-730-172-690Z'), k, lw, () => rect(70, -900, 150, 260, 'rgba(0,0,0,.18)'))
  line('M0-876L0-720', 5, dark(k, .3)); shape(oval(0, -882, 14, 9), k, lw * .7)
  shape(P('M-184-684Q0-746 184-684Q206-650 170-652Q0-694-170-652Q-206-650-184-684Z'), dark(k, .2), lw)
}

function eye(x, s, blink, side, lw, c) {
  const w = 34, lid = s.lid * blink, y = -556
  if (s.arc) { line(`M${x - 30} ${y + 8}Q${x} ${y - 32} ${x + 30} ${y + 8}`, lw * 1.05); return }
  if (lid < .12) { line(`M${x - 32} ${y + 2}Q${x} ${y + 14} ${x + 32} ${y + 2}`, lw); return }
  const up = 34 * Math.min(1.25, lid), dn = 22 * Math.min(1.1, .55 + lid * .5)
  const al = P(`M${x - w} ${y}Q${x} ${y - up * 1.5} ${x + w} ${y}Q${x} ${y + dn * 1.5} ${x - w} ${y}Z`)
  g.fillStyle = '#FFFDF8'; g.fill(al)
  withG(() => {
    g.clip(al); const r = 17 * s.pupil + 1, px = x + s.look * 15, py = y - 3 + s.lookY * 9
    g.fillStyle = INK; g.fill(oval(px, py, r)); g.fillStyle = '#fff'; g.fill(oval(px + 5, py - 6, 5 * s.pupil + 1))
  })
  line(`M${x - w} ${y}Q${x} ${y + dn * 1.5} ${x + w} ${y}`, lw * .4)
  line(`M${x - w - 3} ${y + 2}Q${x} ${y - up * 1.5} ${x + w + 3} ${y + 2}`, lw * 1.05)
  if (c.lashes) line(side < 0 ? `M${x - w - 2} ${y}L${x - w - 15} ${y - 11}` : `M${x + w + 2} ${y}L${x + w + 15} ${y - 11}`, lw * .8)
  if (s.lid < .5) line(`M${x - 24} ${y + 30}Q${x} ${y + 38} ${x + 24} ${y + 30}`, lw * .45, dark(c.skin, .3))
}
// five discrete mouths, as in limited animation
function mouth(kind, s, x, lw) {
  const y = -418, red = '#6B1F27', tongue = '#D5646A', white = '#FFFDF8', q = s.curve
  if (kind === 'line') { const k = q * 22, r = s.mood === 'smug' ? .95 : .45; line(`M${x - 34} ${y - k * .45}Q${x} ${y + k} ${x + 34} ${y - k * r}`, lw * .95); return }
  if (kind === 'flat') { shape(rr(x - 30, y - 7, 60, 15, 8), red, lw * .75); return }
  if (kind === 'grit') { shape(rr(x - 40, y - 16, 80, 34, 14), white, lw * .8); line(`M${x - 34} ${y + 1}H${x + 34}M${x - 13} ${y - 12}V${y + 14}M${x + 13} ${y - 12}V${y + 14}`, 3); return }
  if (kind === 'teeth') { shaded(rr(x - 36, y - 14, 72, 30, 12), white, lw * .8, () => rect(x - 50, y + 4, 100, 30, red)); return }
  if (kind === 'round') { shaded(oval(x, y + 4, 23, 31), red, lw * .8, () => { g.fillStyle = tongue; g.fill(oval(x, y + 32, 18, 14)) }); return }
  const p = P(`M${x - 44} ${y - 18}Q${x} ${y - 8} ${x + 44} ${y - 18}C${x + 40} ${y + 50} ${x - 40} ${y + 50} ${x - 44} ${y - 18}Z`)
  shaded(p, red, lw * .8, () => { rect(x - 50, y - 24, 100, 22, white); g.fillStyle = tongue; g.fill(oval(x, y + 38, 26, 17)) })
}
// mouth shape from the real voice level, held for about .12 s like drawn animation
function talkMouth(abs, id) {
  const l = Clip.lineAt(abs); if (!l || l.who !== id) return null
  const q = Math.floor(abs / .115) * .115, v = Clip.mouth(q + .03, id), r = Clip.rng(Math.round(q * 1000) + 17)()
  if (v < .1) return 'line'
  if (v < .3) return 'flat'
  return v > .7 ? (r < .7 ? 'wide' : 'round') : ['teeth', 'round', 'wide'][Math.floor(r * 3)]
}

function hand(p, ang, kind, col, lw) {
  withG(() => {
    g.translate(p[0], p[1]); g.rotate(ang)
    if (kind === 'open') { for (const a of [-.5, -.17, .17, .5]) limb([[12, a * 34], [44 * Math.cos(a), 52 * Math.sin(a)]], 15, col, lw * .7); limb([[0, -14], [16, -42]], 16, col, lw * .7) }
    if (kind === 'point') limb([[10, -12], [58, -12]], 17, col, lw * .7)
    shape(rr(-24, -27, 54, 54, 23), col, lw * .85)
    if (kind === 'open') rect(2, -17, 24, 34, col)
    else line('M14-10L27-10M14 5L27 5', lw * .5)
  })
}
function heldProp(p, h, t, lw) {
  withG(() => { g.translate(h[0] + (p.dx || 0), h[1] + (p.dy || 0)); g.rotate((p.rot || 0) * Math.PI / 180); g.scale(p.scale || 1, p.scale || 1); (PROPS[p.type] || PROPS.phone)(p, t, lw) })
}
function armDraw(c, side, target, pose, held, lw, t) {
  const S = side ? 1 : -1, a = [S * 142 * c.wide, -252], L1 = 158, L2 = 150
  // of the two possible elbows take the lower, more outward one
  const e = [1, -1].map(b => joint(a, target, L1, L2, b)).sort((u, v) => (v[1] + .7 * S * v[0]) - (u[1] + .7 * S * u[0]))[0]
  const ang = Math.atan2(target[1] - e[1], target[0] - e[0]), h = [e[0] + Math.cos(ang) * L2, e[1] + Math.sin(ang) * L2]
  const long = c.wear === 'hoodie' || c.wear === 'cardigan', col = dark(c.top, .05), on = p => [a[0] + (e[0] - a[0]) * p, a[1] + (e[1] - a[1]) * p]
  if (long) limb([a, e, [h[0] - Math.cos(ang) * 26, h[1] - Math.sin(ang) * 26]], 66, col, lw)
  else { limb([e, h], 44, c.skin, lw); limb([a, on(.8)], 78, col, lw) }
  // flat shade block on the sleeve
  g.lineCap = 'butt'; g.lineWidth = long ? 66 : 78; g.strokeStyle = 'rgba(24,22,30,.17)'; g.beginPath(); g.moveTo(...on(.35)); g.lineTo(...on(.75)); g.stroke()
  if (long) { const w = [h[0] - Math.cos(ang) * 30, h[1] - Math.sin(ang) * 30], n = [-Math.sin(ang) * 31, Math.cos(ang) * 31]; line(`M${w[0] + n[0]} ${w[1] + n[1]}L${w[0] - n[0]} ${w[1] - n[1]}`, lw * .8) }
  if (held) heldProp(held, h, t, lw)
  hand(h, ang, held ? 'fist' : HANDS[pose] || 'fist', c.skin, lw)
}

function torso(c, lw) {
  const x = v => v * c.wide
  const body = P(`M-46-322C${x(-110)}-306 ${x(-176)}-296 ${x(-184)}-232L${x(-168)} 10Q0 26 ${x(168)} 10L${x(184)}-232C${x(176)}-296 ${x(110)}-306 46-322Q0-292-46-322Z`)
  shaded(body, c.top, lw, () => {
    if (c.wear === 'cardigan') { g.fillStyle = c.inner; g.fill(P('M-50-340L50-340L58 40L-58 40Z')) }
    if (c.wear === 'stripe') for (let y = -270; y < 20; y += 62) rect(-250, y, 500, 26, c.inner)
    rect(x(62), -340, 200, 400, 'rgba(24,22,30,.16)')
  })
  if (c.wear === 'cardigan') { line('M-50-318Q-66-150-58 14M50-318Q66-150 58 14', lw * .8); for (const y of [-120, -50]) shape(oval(-76, y, 8), c.inner, lw * .4) }
  if (c.wear === 'hoodie') { shape(P('M-66-330Q-112-296-80-262Q0-206 80-262Q112-296 66-330Q0-276-66-330Z'), dark(c.top, .14), lw); line('M-28-236L-34-150M28-236L32-164', lw * .8, '#F4EEDF'); line('M-92 4L-70-88L70-88L92 4', lw * .7) }
  if (c.wear === 'collar') { line('M0-300L0 12', lw * .6); for (const y of [-190, -120, -50]) shape(oval(-14, y, 6), '#FFFDF8', 0); shape(P('M-52-330L-88-286L-40-238L0-300L40-238L88-286L52-330L0-300Z'), dark(c.top, .08), lw * .85) }
  if (c.wear === 'tee' || c.wear === 'stripe') line('M-54-318Q0-268 54-318', lw * .8)
  if (c.wear === 'apron') { shape(P('M-86-230L86-230L112 14L-112 14Z'), c.inner, lw * .8); line('M-86-230L-60-312M86-230L60-312', lw) }
}
function legs(c, lw, gait, ph) {
  const run = gait > 1, st = run ? 105 : 62
  for (const i of [1, 0]) {
    const S = i ? 1 : -1, f = ph + i * Math.PI, hip = [S * 62, -2]
    const foot = gait ? [S * 26 + Math.cos(f) * st, LEG - 24 - Math.max(0, Math.sin(f)) * (run ? 96 : 44)] : [S * 66, LEG - 24]
    const k = joint(hip, foot, 118, 118, gait ? -1 : S * -.4), kick = gait ? Math.max(0, Math.sin(f)) * .7 : 0
    limb([hip, k, foot], 74, i ? dark(c.pants, .22) : c.pants, lw)
    withG(() => { g.translate(...foot); g.rotate(kick); shape(P('M-34-20L26-20Q74-8 72 24L-36 24Q-44 0-34-20Z'), c.shoes, lw) })
  }
}
function headDraw(c, s, lw, abs, i, tm, tl, gait) {
  const f = s.look * 12, acc = c.acc
  for (const S of [-1, 1]) { shape(oval(S * 160, -548, 22, 36), c.skin, lw); line(`M${S * 160}-562Q${S * 170}-548 ${S * 158}-536`, lw * .45, dark(c.skin, .4)) }
  shaded(HEAD, c.skin, lw, () => {
    if (c.stubble) { g.fillStyle = mix(c.skin, '#3A3038', .28); g.fill(P('M-170-470Q-110-440-70-446Q0-472 70-446Q110-440 170-470L170-300L-170-300Z')) }
    g.fillStyle = 'rgba(90,40,25,.2)'; g.fill(P('M118-820L200-820L200-320L30-320C100-360 128-470 128-560Z'))
    if (c.blush) { g.fillStyle = 'rgba(232,104,96,.28)'; g.fill(oval(-92 + f, -492, 34, 20)); g.fill(oval(92 + f, -492, 34, 20)) }
  })
  if (acc.includes('earrings')) for (const S of [-1, 1]) shape(oval(S * 164, -496, 11), '#F6C244', lw * .6)
  const bl = Clip.blink(abs, i * 3 + (c.seed || 1)), ex = 68
  eye(-ex + f, s, bl, -1, lw, c); eye(ex + f, s, bl, 1, lw, c)
  const brow = (X, lift, tilt, S) => withG(() => { g.translate(X + f, -626 - lift - tl * 6); g.rotate(-S * tilt * Math.PI / 180); line('M-34 5Q0-10 34 4', c.brow || 17, dark(c.hair, .3)) })
  brow(-ex, s.b[0], s.b[1], -1); brow(ex, s.b[2], s.b[3], 1)
  line(`M${4 + f}-540Q${22 + f * 1.4}-492 ${14 + f * 1.4}-480Q${2 + f}-472 ${-10 + f}-480`, lw * .75)
  if (acc.includes('glasses')) {
    for (const S of [-1, 1]) { const o = oval(S * ex + f, -553, 54, 52); g.fillStyle = 'rgba(255,255,255,.14)'; g.fill(o); shape(o, null, lw * .85, '#2B2630') }
    line(`M${-14 + f}-560Q${f}-570 ${14 + f}-560M${-122 + f}-562L-156-572M${122 + f}-562L156-572`, lw * .85, '#2B2630')
  }
  mouth(tm || s.open || 'line', s, f, lw)
  if (acc.includes('moustache')) shape(P(`M${f}-454Q${-30 + f}-474 ${-62 + f}-440Q${-30 + f}-432 ${f}-440Q${30 + f}-432 ${62 + f}-440Q${30 + f}-474 ${f}-454Z`), dark(c.hair, .2), lw * .4)
  hairFront(c, lw)
  if (c.style === 'cap') capHat(c, lw)
  if (acc.includes('hairband')) { const d = 'M-170-730Q-110-800 0-802Q110-800 170-730'; line(d, 34); line(d, 34 - lw * 1.6, c.accColor || '#F6C244') }
  if (acc.includes('rollers')) for (const [X, Y, R] of [[-104, -826, -.5], [104, -826, .5], [0, -868, 0]]) withG(() => { g.translate(X, Y); g.rotate(R); shape(rr(-46, -34, 92, 68, 26), '#E29AB4', lw); line('M-20-28L-20 28M2-28L2 28M24-28L24 28', lw * .5) })
  if (acc.includes('towel')) {
    shaded(P('M-184-650C-210-850-110-930 0-930C130-930 210-850 184-650Q90-740 0-742Q-90-740-184-650Z'), '#F4EEDF', lw, () => rect(80, -940, 140, 320, 'rgba(24,22,30,.13)'))
    line('M-60-750Q-40-850 40-915M20-742Q80-800 110-880', lw * .6)
  }
  if (s.mood === 'panic' || c.sweat) withG(() => { const q = (abs * 1.1) % 1; g.globalAlpha = 1 - q * .8; shape(P(`M-196 ${-690 + q * 70}q-18 34 0 42q18-8 0-42Z`), '#BDE1F1', lw * .5) })
}

// One person. ch: scene entry merged over the cast entry. Returns where the number bubble goes.
function person(ch, t, st, i) {
  const c = { ...LOOK, ...ch, acc: ch.acc || [] }, k = c.scale || 1, lw = 8.6 / k ** .35, s = moodState(c, t), abs = st + t
  let x = c.x ?? 540, gait = c.move === 'run' ? 2 : c.move === 'walk' ? 1 : 0
  if (c.enter) { const e = c.enter, q = Clip.clamp((t - (e.at || 0)) / (e.dur || .8)); x += e.dx * (1 - q) ** 1.6; if (q < 1) gait = e.run ? 2 : 1 }
  const run = gait > 1, ph = -(t * (run ? 2.7 : 1.9) + i * .37) * TAU, sw = Math.sin(ph), bob = gait ? -Math.abs(sw) * (run ? 34 : 14) : 0
  const breath = Math.sin(abs * 1.9 + i * 1.7), tm = talkMouth(abs, c.id), tl = tm ? Clip.mouth(abs, c.id) : 0
  const held = j => (c.hideHeldAt != null && t >= c.hideHeldAt) ? null : c.hold && c.hold[j]
  if (gait) { s.arms = [[-150 - sw * 120, -150 - Math.max(0, sw) * 60], [150 - sw * 120, -150 - Math.max(0, -sw) * 60]].map((v, j) => held(j) ? s.arms[j] : v); if (run) s.tilt += sw * 2 }
  else s.arms = s.arms.map((v, j) => { const pz = s.poses[j]; return pz === 'wave' ? [v[0] + Math.sin(abs * 13) * 34, v[1]] : [v[0], v[1] + breath * 3 + (tm && pz === 'shrug' ? Math.sin(abs * 7) * 10 : 0)] })
  withG(() => {
    g.translate(x, c.y); g.scale(k, k)
    if (c.floor) { g.fillStyle = 'rgba(10,9,14,.28)'; g.fill(oval(10, LEG + 4, 150 + bob, 20)) }
    if (run) g.rotate(.09)
    g.translate(0, bob)
    legs(c, lw, gait, ph)
    const rot = (s.tilt + Math.sin(abs * .9 + i * 2) * .7) * Math.PI / 180, nod = breath * 1.6 - tl * 5
    const inHead = f => withG(() => { g.translate(0, -330 + nod); g.rotate(rot); g.translate(0, 330); f() })
    inHead(() => hairBack(c, lw, Math.sin(abs * 1.6 + i) * 5 + (gait ? sw * 16 : 0)))
    shaded(P('M-44-370L-46-300Q0-262 46-300L44-370Z'), c.skin, lw, () => rect(-60, -372, 120, 46, 'rgba(80,30,20,.25)'))
    torso(c, lw)
    inHead(() => headDraw(c, s, lw, abs, i, tm, tl, gait))
    for (const j of [0, 1]) armDraw(c, j, s.arms[j], s.poses[j], held(j), lw, abs)
  })
  const lean = Math.sin(s.tilt * Math.PI / 180) * 500 * k + (run ? 70 * k : 0)
  return { x: x + lean, y: c.y + (headTop(c) + bob) * k, k, ch: c }
}
// number bubble: white pill with a small tail, follows the head and stays upright
function bubble(at, t, unit) {
  const c = at.ch; if (c.number == null || (c.numberAt && t < c.numberAt)) return
  let n = c.number, pop = c.numberAt ? Clip.ease.back(Clip.clamp((t - c.numberAt) / .2)) : 1
  for (const r of c.count || []) if (t >= r.at) {
    const d = r.dur || .5, q = Clip.prog(t, r.at, d, 'inOut'); n = typeof n === 'number' ? Math.round(Clip.lerp(n, r.to, q)) : r.to
    if (q >= 1) pop = 1 + .16 * Math.max(0, 1 - (t - r.at - d) / .2)
  }
  const u = c.unit ?? unit ?? '', k = Clip.clamp(at.k * 1.02, .56, 1) * pop, s = typeof n === 'number' ? n.toLocaleString('en-US') : String(n)
  withG(() => {
    g.translate(at.x + (c.bubbleDx || 0), at.y - 14 + (c.bubbleDy || 0)); g.scale(k, k)
    const wn = textW(s, 80, 'num'), wu = u ? textW(u, 42) + 14 : 0, w = Math.max(130, wn + wu + 66), col = c.numberColor || INK
    shape(P(`M${-w / 2 + 54}-130H${w / 2 - 54}a54 54 0 0 1 0 108H20L0 0L-20-22H${-w / 2 + 54}a54 54 0 0 1 0-108Z`), '#fff', 8 / Math.max(.75, k))
    text(s, -(wn + wu) / 2, -47, 80, col, { font: 'num', align: 'left' }); if (u) text(u, (wn + wu) / 2, -50, 42, col, { align: 'right' })
  })
}
