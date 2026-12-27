// Skill Forge kit: helpers for the style. This file is replaced on every update, so put your own code in other files.
// Every picture must be a pure function of t: no Date.now, Math.random, CSS animation or setTimeout.
const Clip = {
  tl: null, places: {},
  // Reads build.json (the story with times) and the story's own places: sets.<id>.code calls place(painter) once.
  // A place file sees every top-level function and const of the style's scripts.
  async load() {
    this.tl = await (await fetch('/build.json')).json(); [this.W, this.H] = this.tl.size; this.aspect = this.tl.aspect
    for (const [id, s] of Object.entries(this.tl.sets || {})) if (s.code) {
      let got; new Function('place', await (await fetch(s.code)).text() + `\n//# sourceURL=${s.code}`)(p => { got = p })
      if (typeof got?.paint !== 'function') throw new Error(`sets.${id}: ${s.code} must call place({ paint(...) {} })`)
      this.places[id] = got
    }
    return this.tl
  },
  clamp: (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  lerp: (a, b, p) => a + (b - a) * p,
  ease: {
    linear: p => p, in: p => p * p * p, out: p => 1 - (1 - p) ** 3, inOut: p => p < .5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2,
    back: p => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2, elastic: p => p <= 0 ? 0 : p >= 1 ? 1 : 2 ** (-10 * p) * Math.sin((p * 10 - .75) * 2 * Math.PI / 3) + 1,
  },
  // progress 0..1 of a move that starts at `start` and lasts `dur`
  prog(t, start, dur, ease = 'out') { return this.ease[ease](this.clamp((t - start) / dur)) },
  rng(seed) { let s = seed >>> 0 || 1; return () => { s = s + 0x6D2B79F5 | 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296 } },
  shotAt(t) { const s = this.tl.shots; return s.find(x => t < x.end - 1e-6) || s[s.length - 1] },
  lineAt(t) { for (const l of this.shotAt(t).lines) if (t >= l.start && t < l.end) return l; return null },
  captionAt(t) { for (const l of this.shotAt(t).lines) for (const c of l.captions) if (t >= c.start - 1e-3 && t < c.end) return { ...c, who: l.who }; return null },
  // The user's subtitle setting. Give the style's own { size, y } (add top and middle when they differ from the defaults; y in any unit that
  // goes from 0 to `height`). Returns what to draw, or null when subtitles are off.
  sub(o, height = 1) {
    const a = this.tl.app?.subtitles || {}; if (a.on === false) return null
    const y = { top: o.top ?? height * .16, middle: o.middle ?? height * .55, bottom: o.y }[a.position] ?? o.y
    return { ...o, y, size: o.size * ({ s: .78, m: 1, l: 1.28 }[a.size] || 1) }
  },
  // size of a caption word at t: 0 before it is spoken, then it pops in
  pop(t, w) { const p = this.clamp((t - w.t0 + 1 / this.tl.fps) / .14); return p <= 0 ? 0 : .55 + .45 * this.ease.back(p) },
  // Breaks words into rows no wider than max. width(text) measures in the caption font.
  rows(words, max, width) {
    const out = [[]]; let s = ''
    for (const w of words) { if (s && width((s + w.text).trimEnd()) > max) { out.push([]); s = '' } out[out.length - 1].push(w); s += w.text }
    return out.filter(r => r.length)
  },
  // Draws one row centred on x, word by word. Every word has its final place from the start; paint(text, word) draws it centred on 0,0.
  wordRow(g, row, x, y, t, width, paint) {
    const all = row.map(w => w.text).join('').trimEnd(); let s = '', left = x - width(all) / 2
    row.forEach(w => {
      const a = width(s); s += w.text; const text = w.text.trimEnd(), k = this.pop(t, w); if (!k || !text) return
      g.save(); g.translate(left + a + width(text) / 2, y); g.scale(k, k); paint(text, w); g.restore()
    })
  },
  // mouth opening 0..1 from the loudness of the real voice, for lip sync
  mouth(t, who) { const l = this.lineAt(t); if (!l || (who && l.who !== who)) return 0; return l.env[Math.floor((t - l.start) * this.tl.fps)] || 0 },
  blink(t, seed = 1) { const p = 2.6 + (seed % 5) * .37, x = (t + seed * .71) % p; return x < .13 ? Math.abs(x / .065 - 1) : 1 },
  // an image next to story.json: Clip.image('/ep/NAME')
  image: src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('image not found: ' + src)); i.src = src }),
}
