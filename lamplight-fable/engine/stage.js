// Camera, layers, acting, light, title and subtitles.
const BASE = { '16:9': 1, '9:16': 1.2, '1:1': .8, '4:5': .85 }   // pixels per world unit at zoom 1
const LIGHTS = {   // mul: colour laid over everything; glow: tint of the lit parts; vig: strength of the dark corners
  lamp: { mul: '#e4cba6', glow: '#ffd58a', vig: .88 }, cold: { mul: '#b3c4bf', glow: '#dff0e6', vig: .66 }, night: { mul: '#9fb2c3', glow: '#a9c8dc', vig: .72 },
  day: { mul: '#fbeed2', glow: '#fff2c4', vig: .42 }, morning: { mul: '#e6cba0', glow: '#ffeab0', vig: .64 }, none: { mul: '#ffffff', glow: '#fff2c4', vig: .3 },
}
const NEAR = .33   // share of the glows of a place that falls on people in close-ups and on hands: the skin keeps its own colour
const TIPS = { spoon: [0, -46], torch: [0, -50] }   // held things that point along the arm: their working end, measured from the grip
const Stage = {
  cache: new Map(), shot: -1, pads: {},
  pad(name) {   // an empty canvas as large as the picture
    const g = this.pads[name] ||= Object.assign(document.createElement('canvas'), { width: Clip.W, height: Clip.H }).getContext('2d')
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, Clip.W, Clip.H); return g
  },
  // shot fields for this picture shape: "tall" (9:16, 4:5) and "square" (1:1) change cam and people of the shot
  fit(s) {
    const o = Clip.aspect === '16:9' ? null : Clip.aspect === '1:1' ? s.square || s.tall : s.tall; if (!o) return s
    return { ...s, ...o, cam: { ...s.cam, ...o.cam }, people: (s.people || []).map(p => ({ ...p, ...(o.people || {})[p.id] })) }
  },
  view(s, T, u) {
    const c = s.cam || {}, W = Clip.W, H = Clip.H, S = BASE[Clip.aspect] * (c.z || 1), x = c.x ?? 960, y = c.y ?? 540, push = (c.push ?? .07) * s.dur, pan = c.pan || [0, 0]
    const at = (d, q) => { const z = S * (1 + push * q * d); return { z, x: x + pan[0] * q * d, y: y + pan[1] * q * d } }
    const world = (g, d = 1, q = u) => { const v = at(d, q); g.setTransform(v.z, 0, 0, v.z, W / 2 - v.x * v.z, H / 2 - v.y * v.z) }
    const bounds = d => { const e = [at(d, 0), at(d, 1)], m = 4; return [Math.min(...e.map(v => v.x - W / 2 / v.z)) - m, Math.min(...e.map(v => v.y - H / 2 / v.z)) - m, Math.max(...e.map(v => v.x + W / 2 / v.z)) + m, Math.max(...e.map(v => v.y + H / 2 / v.z)) + m] }
    const [x0, y0, x1, y1] = bounds(.4).map((v, i) => { const b = bounds(1.6)[i]; return i < 2 ? Math.min(v, b) : Math.max(v, b) })
    const V = { W, H, S, x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cx: x, cy: y, world, glows: [], aspect: Clip.aspect, tall: H > W,
      // Something that does not move: drawn once per shot, then only moved by the camera. depth 1 = where people stand, smaller = farther away.
      layer: (id, depth, draw, blur = 0) => {
        const key = id + '|' + depth; let k = Stage.cache.get(key)
        if (!k) {
          const b = bounds(depth), z = Math.max(at(depth, 0).z, at(depth, 1).z), cv = document.createElement('canvas'); cv.width = Math.ceil((b[2] - b[0]) * z); cv.height = Math.ceil((b[3] - b[1]) * z)
          const q = cv.getContext('2d'); q.setTransform(z, 0, 0, z, -b[0] * z, -b[1] * z); draw(q)
          let out = cv; const bl = blur || (depth <= 1 ? s.blur || 0 : 0); if (bl) { out = document.createElement('canvas'); out.width = cv.width; out.height = cv.height; const o = out.getContext('2d'); o.drawImage(cv, 0, 0); o.filter = `blur(${bl * H / 1080}px)`; o.drawImage(cv, 0, 0) }
          k = { cv: out, b }; Stage.cache.set(key, k)
        }
        V.g.save(); world(V.g, depth); V.g.imageSmoothingQuality = 'high'; V.g.drawImage(k.cv, k.b[0], k.b[1], k.b[2] - k.b[0], k.b[3] - k.b[1]); V.g.restore()
      },
      live: (depth, draw) => { V.g.save(); world(V.g, depth); draw(V.g); V.g.restore() },          // something that moves
      glow: (x, y, r, color, a = .5, depth = 1) => V.glows.push({ x, y, r, color, a, depth }),       // light that also falls on people
    }
    return V
  },
  // where a person stands: x, y (feet) and scale in world units, or close (head height as a share of the picture) with frame [across, down] of the face
  spot(p, c, V, s) {
    if (p.close == null) return { x: p.x ?? 960, y: p.y ?? 960, scale: p.scale ?? .68 }
    const z = V.S, f = p.frame || [.5, .47], unit = c.kind ? 170 : 200, scale = Math.min(p.close * V.H, p.close * V.W * (V.aspect === '4:5' ? 1.02 : 1.25)) / (unit * z), up = c.kind ? (p.pose === 'eat' ? -110 : -225) : faceY(c)
    return { x: V.cx + (f[0] - .5) * V.W / z, y: V.cy + (f[1] - .5) * V.H / z - up * scale, scale }
  },
  // The state of a person at T: the start values, then every act that has begun
  state(p, spot, T, who, animal) {
    const mood = m => { const v = MOODS[m]; if (!v) throw new Error(`${who}: unknown mood "${m}" (${Object.keys(MOODS).join(', ')})`); return { smile: v[0], browy: v[1], brow: v[2], lids: v[3] } }
    const pose = q => { const v = typeof q === 'string' ? POSES[q] || (['sit', 'eat', 'jump'].includes(q) ? {} : null) : q; if (!v) throw new Error(`${who}: unknown pose "${q}" (${Object.keys(POSES).join(', ')}, or {l:[x,y], r:[x,y], lh, rh})`); const r = {}; if (v.l) [r.lx, r.ly] = v.l; if (v.r) [r.rx, r.ry] = v.r; return [r, { ...(v.l || v.lh ? { lh: v.lh || 'rest' } : {}), ...(v.r || v.rh ? { rh: v.rh || 'rest' } : {}), ...(typeof q === 'string' ? { poseName: q } : {}) }] }
    const read = a => { const n = {}, d = {}; if (a.mood) Object.assign(n, mood(a.mood)); if (a.pose) { const [x, y] = pose(a.pose); Object.assign(n, x); Object.assign(d, y) } if (a.look) [n.lookx, n.looky] = a.look; for (const k of ['turn', 'tilt', 'lean', 'x', 'y', 'scale', 'smile', 'lids', 'jump', 'walkTo']) if (a[k] != null) n[k] = a[k]; if (a.hold !== undefined) d.hold = a.hold; if (a.hide !== undefined) d.hide = a.hide; return [n, d] }
    const st = { ...mood('calm'), lx: -88, ly: 246, rx: 88, ry: 246, lh: 'rest', rh: 'rest', lookx: 0, looky: 0, turn: 0, tilt: 0, lean: 0, step: 0, walk: 0, hop: 0, poseName: 'sit' }
    const [n0, d0] = read(p); Object.assign(st, n0, d0, spot)
    for (const a of [...(p.acts || [])].sort((a, b) => a.at - b.at)) {
      if (T < a.at) break
      const [n, d] = read(a), dur = a.dur ?? (a.walkTo != null ? 1.4 : a.mood && !a.pose ? .35 : .6), q = dur ? Clip.clamp((T - a.at) / dur) : 1, e = Clip.ease[a.ease || (n.walkTo != null || (animal && n.jump != null) ? 'linear' : 'inOut')](q)
      if (n.walkTo != null) { const d0 = n.walkTo - st.x; st.walk = Math.abs(d0) * q / (190 * st.scale); st.step = q < 1 ? Math.min(1, q * 6, (1 - q) * 6) : 0; st.x += d0 * q; delete n.walkTo }
      if (n.jump != null) {
        const dx = (n.x ?? st.x) - st.x, dy = (n.y ?? st.y) - st.y; st.hop = Math.sin(q * Math.PI) * n.jump
        if (q < 1) { st.air = q; st.dir = Math.sign(dx); st.pitch = Clip.clamp(Math.atan2(dy - Math.cos(q * Math.PI) * Math.PI * n.jump, Math.abs(dx) + 60), -.6, .6) } else { st.air = null; st.land = T - a.at - dur }   // in the air, or seconds since the landing
        delete n.jump
      }
      for (const k in n) st[k] = Clip.lerp(st[k] ?? n[k], n[k], e); if (q > .45) Object.assign(st, d)
    }
    return st
  },
  person(g, p, s, T, t, V) {
    const c = Clip.tl.cast[p.id]; if (!c) throw new Error(`shot ${s.id}: "${p.id}" is not in cast`)
    const st = this.state(p, this.spot(p, c, V, s), T, `shot ${s.id}, ${p.id}`, c.kind); if (st.hide) return
    const air = c.kind && st.air != null, face = air && st.dir ? -st.dir : p.flip ? -1 : 1, sq = c.kind && st.land < .13 ? Math.sin((st.land + .02) / .15 * Math.PI) : 0   // animals land with a short squash
    V.live(p.depth ?? (p.close != null ? 1.12 : 1), g => { g.translate(st.x, st.y - st.hop); g.scale(st.scale * face * (1 + sq * .12), st.scale * (1 - sq * .24)); (c.kind ? animal : person)(g, p.id, c, st, t) })
  },
  // An arm of somebody outside the picture: { who, from: [x, y], start: [x, y], hand, hold, scale, moves: [{ at, dur, touch | to: [x, y], rot, hold, hand, ease }] }
  // One single movement may be written without moves: { to: [x, y], at, dur }, and with back: true, backAt it returns.
  arm(p, s, T, V) {
    const c = Clip.tl.cast[p.who]; if (!c) throw new Error(`shot ${s.id}: hands: "${p.who}" is not in cast`)
    const k = p.scale || 2.4, f = p.from, home = p.start || f, moves = p.moves || [{ at: p.at || 0, dur: p.dur || .7, to: p.to }, ...(p.back != null ? [{ at: p.backAt ?? 1e9, dur: p.dur || .7, to: home }] : [])]
    // the wrist that brings the working end of the held thing to a point
    const grip = (at, rot, hold) => {
      const h = typeof hold === 'string' ? { name: hold } : hold || {}, an = Math.atan2(at[1] - f[1], at[0] - f[0]), n = TIPS[h.name] || [0, 0], z = h.size || 1, r = (TIPS[h.name] ? an + Math.PI / 2 : 0) + rot, c = Math.cos(r), i = Math.sin(r)
      return [at[0] - k * (Math.cos(an) * 22 + (h.dx || 0) + (n[0] * c - n[1] * i) * z), at[1] - k * (Math.sin(an) * 22 + (h.dy || 0) + (n[0] * i + n[1] * c) * z)]
    }
    let [x, y] = home, rot = p.rot || 0, hold = p.hold, kind = p.hand || 'fist'
    for (const m of [...moves].sort((a, b) => a.at - b.at)) {
      if (T < m.at) break
      if (m.hold !== undefined) hold = m.hold; if (m.hand) kind = m.hand
      const q = Clip.prog(T, m.at, m.dur ?? .4, m.ease || 'inOut'), r = m.rot ?? 0, to = m.touch ? grip(m.touch, r, hold) : m.to || [x, y]; x = Clip.lerp(x, to[0], q); y = Clip.lerp(y, to[1], q); rot = Clip.lerp(rot, r, q)
    }
    const held = hold && { ...(typeof hold === 'string' ? { name: hold } : hold) }; if (held) { held.along = !!TIPS[held.name]; held.rot = (held.rot || 0) + rot }
    V.live(1.05, g => {
      const an = Math.atan2(y - f[1], x - f[0]), reach = Math.max(1, Math.hypot(x - f[0], y - f[1]) / k / 256); g.translate(x, y); g.save(); g.translate(16, 26); soft(g, 0, 0, 70 * k * .6, '#0c0603', .35); g.restore(); g.scale(k, k); const L = lineFor(g)
      arm(g, -Math.cos(an) * 256 * reach, -Math.sin(an) * 256 * reach, 0, 0, { L, reach, skin: c.skin, sleeve: c.top?.color || '#b9a47a', long: p.long ?? true, w: 42, kind, hold: held, elbow: 1 })
    })
  },
  render(g, t) {
    const raw = Clip.shotAt(t), s = this.fit(raw), T = t - s.start, u = T / s.dur, { W, H } = Clip; if (this.shot !== s.index) { this.cache.clear(); this.shot = s.index }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#1b120a'; g.fillRect(0, 0, W, H)
    const V = this.view(s, T, u), place = Clip.places[s.scene] || PLAIN; V.g = g
    g.save()   // g itself is in picture pixels; V.layer and V.live switch to world units
    if (Clip.places[s.scene]) Clip.places[s.scene].paint(g, s, T, u, t, V); else PLAIN.paint(g, s, T, u, t, V)
    g.restore()
    const steps = [], add = (draw, near = false) => steps.push({ draw, near }), part = f => f && add(g => { g.save(); f.call(place, g, s, T, u, t, V); g.restore() })
    const cast = over => {
      for (const p of s.people || []) if (!!p.over === over) add(g => this.person(g, p, s, T, t, V), p.close != null)
      for (const p of s.props || []) if (!!p.over === over) {
        const f = place.props?.[p.name] || PROPS[p.name]; if (!f) throw new Error(`shot ${s.id}: unknown prop "${p.name}"`)
        const st = this.state(p, { x: p.x ?? 960, y: p.y ?? 700, scale: p.scale ?? 1 }, T, `shot ${s.id}, ${p.name}`)
        if (!st.hide) add(() => V.live(p.depth ?? 1, g => { g.translate(st.x, st.y - st.hop); g.scale(st.scale, st.scale); g.rotate(st.tilt); f(g, p, T, t) }))
      }
    }
    cast(false); part(place.front); cast(true); for (const p of s.hands || []) add(() => this.arm(p, s, T, V), true); part(place.over)
    steps.forEach(x => x.draw(g)); this.light(g, s, V, this.nearMask(steps, V)); this.title(g, s, T)
    const black = Math.max(s.fadeIn ? 1 - T / s.fadeIn : 0, s.fadeOut ? 1 - (s.dur - T - 1 / Clip.tl.fps) / s.fadeOut : 0); if (black > 0) { g.fillStyle = `rgba(6,4,3,${Math.min(1, black)})`; g.fillRect(0, 0, W, H) }
    this.captions(g, t)
  },
  // The visible part of close people and hands, as a picture with alpha; null when a shot has none
  nearMask(steps, V) {
    const first = steps.findIndex(x => x.near); if (first < 0 || !V.glows.length) return null
    const main = V.g, n = V.glows.length, m = this.pad('mask')
    for (const x of steps.slice(first)) {
      if (x.near) { V.g = m; x.draw(m); continue }
      const o = this.pad('work'); V.g = o; x.draw(o); m.save(); m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'destination-out'; m.drawImage(o.canvas, 0, 0); m.restore()   // what stands in front of them
    }
    V.g = main; V.glows.length = n; return m.canvas
  },
  light(g, s, V, mask) {
    const l = LIGHTS[s.light || 'lamp']; if (!l) throw new Error(`shot ${s.id}: unknown light "${s.light}" (${Object.keys(LIGHTS).join(', ')})`)
    const { W, H } = V; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = l.mul; g.fillRect(0, 0, W, H)
    const D = Math.hypot(W, H) / 2, f = s.focus || [.5, .46], q = g.createRadialGradient(W * f[0], H * f[1], D * .22, W * f[0], H * f[1], D * 1.08), v = s.vignette ?? l.vig; q.addColorStop(0, 'rgba(20,11,6,0)'); q.addColorStop(.55, `rgba(20,11,6,${v * .42})`); q.addColorStop(1, `rgba(14,7,4,${v})`); g.globalCompositeOperation = 'source-over'; g.fillStyle = q; g.fillRect(0, 0, W, H); g.restore()
    for (const o of V.glows) for (const [mode, r, a] of [['overlay', o.r, o.a], ['screen', o.r * .8, o.a * .3]]) {
      const q = mask ? this.pad('work') : g; q.save(); V.world(q, o.depth); if (!mask) q.globalCompositeOperation = mode; soft(q, o.x, o.y, r, o.color || l.glow, a); q.restore()
      if (mask) { q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'destination-out'; q.globalAlpha = 1 - NEAR; q.drawImage(mask, 0, 0); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = mode; g.drawImage(q.canvas, 0, 0); g.restore() }
    }
    const who = (s.people || []).find(p => p.close != null); if (mask && who) this.rim(g, V, mask, who.frame || [.5, .47])
  },
  // a thin light along the edge that faces the strongest glow
  rim(g, V, mask, f) {
    const o = V.glows.reduce((a, b) => b.a > a.a ? b : a), q = this.pad('work'); q.save(); V.world(q, o.depth); const m = q.getTransform(); q.restore(); q.setTransform(1, 0, 0, 1, 0, 0)
    const dx = m.a * o.x + m.e - f[0] * V.W, dy = m.d * o.y + m.f - f[1] * V.H, n = Math.hypot(dx, dy) || 1, d = Math.min(V.W, V.H) * .017
    q.drawImage(mask, 0, 0); q.globalCompositeOperation = 'destination-out'; q.globalAlpha = .45; for (const k of [.4, .6, .8, 1, 1.2]) q.drawImage(mask, -dx / n * d * k, -dy / n * d * k)
    q.globalAlpha = 1; q.globalCompositeOperation = 'source-in'; q.fillStyle = o.color || '#ffd58a'; q.fillRect(0, 0, V.W, V.H)
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'screen'; g.globalAlpha = Math.min(.5, o.a * .6); g.drawImage(q.canvas, 0, 0); g.restore()
  },
  // y = the middle of the letters, vowels and tone marks included. Never closer to the upper edge than 6% of the height.
  title(g, s, T) {
    const o = s.title && (typeof s.title === 'string' ? { text: s.title } : s.title); if (!o) return
    const a = Clip.prog(T, o.at ?? .3, .4, 'linear'), { W, H } = Clip, tall = H > W; if (a <= 0) return
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'alphabetic'
    let z = Math.min(H * .15, W * .17), m; const measure = () => { g.font = `${z}px Text`; m = g.measureText(o.text); return m.actualBoundingBoxAscent + m.actualBoundingBoxDescent }
    const high = measure(); z *= Math.min(1, W * (tall ? .84 : .7) / m.width, H * .22 / high); const h = measure(), top = Math.max(H * .06 + z * .05, H * (o.y ?? .2) - h / 2), y = top + m.actualBoundingBoxAscent
    g.lineJoin = 'round'; g.strokeStyle = 'rgba(20,11,6,.85)'; g.lineWidth = z * .1; g.shadowColor = 'rgba(8,4,2,.9)'; g.shadowBlur = z * .3; g.strokeText(o.text, W / 2, y); g.shadowBlur = 0; g.fillStyle = '#f3ead0'; g.fillText(o.text, W / 2, y); g.restore()
  },
  captions(g, t) {
    const { W, H } = Clip, tall = H > W, cap = Clip.captionAt(t), o = Clip.sub({ size: tall ? W * .062 : Math.min(H * .05, W * .055), y: H * (Clip.aspect === '9:16' ? .82 : tall ? .88 : .915), top: H * (tall ? .13 : .11) }, H); if (!cap || !o) return
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.font = `${o.size}px Text`; g.textAlign = 'center'; g.lineJoin = 'round'; const rows = Clip.rows(cap.words, W * .86, x => g.measureText(x).width).map(r => r.map(w => w.text).join('').trim()), lh = o.size * 1.42, y0 = Math.min(o.y, H * .96 - (rows.length - 1) * lh)
    rows.forEach((r, i) => { const y = y0 + i * lh; g.strokeStyle = 'rgba(24,13,8,.92)'; g.lineWidth = o.size * .2; g.strokeText(r, W / 2, y); g.fillStyle = '#f8efd6'; g.fillText(r, W / 2, y) }); g.restore()
  },
}
// used when shot.scene names no place of the story
const PLAIN = { paint(g, s, T, u, t, V) { V.layer('wall', .85, g => { planks(g, V.x0, V.y0, V.w, 800 - V.y0, '#7c7a55', 3, { peel: .5 }); floorBoards(g, V.x0, 800, V.w, V.y1 - 800, '#7a4a28', 4, 960) }); V.glow(960, 300, 700, '#ffd58a', .5) } }
