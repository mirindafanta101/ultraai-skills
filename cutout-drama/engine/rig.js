// Cut-out puppet rig. Local space: feet at (0,0), y up is negative, always drawn facing right.
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const INK = '#0d0e1c';
const POSES = { // hand targets in torso heights from the shoulder centre (x forward, y down). hn/hf = hand kinds
  // The elbow is a hinge: it points back when the arm hangs and down when it reaches forward. Exceptions: low = the far hand crosses the chest, up = near hand on the head, elbow out behind
  idle:   { n: [-.5, .85], f: [.22, .72] },
  chest:  { n: [.45, .12], f: [.55, .98], hn: 'fist' },
  point:  { n: [1.0, .28], f: [.42, .92], hn: 'point' },
  keys:   { n: [.2, .45], f: [.47, .84], hn: 'keys' },
  reach:  { n: [.2, .45], f: [1.02, -.42] },
  reach_keys: { n: [.2, .45], f: [1.02, -.42], hn: 'keys' },
  folded: { n: [.12, .47], f: [.42, .48] },
  gasp:   { n: [.16, .07], f: [.41, .07] },
  gasp_phone: { n: [.16, .07], f: [.41, .07], hn: 'film' },
  guard:  { n: [.02, .85], f: [.5, .87] },
  slump:  { n: [-.38, .82], f: [.42, .82] },
  accuse: { n: [.98, -.1], f: [.5, .72], hn: 'point' },
  grab:   { n: [-.02, -.5], f: [1.0, .48], up: true },
  phone:  { n: [.62, -.02], f: [.3, .5], hn: 'phone' },
  mic:    { n: [.34, .1], f: [.5, .9], hn: 'mic' },
  fight:  { n: [.45, .1], f: [.75, .05], hn: 'fist', hf: 'fist' },
  cross:  { n: [.38, .4], f: [-.2, .42], low: true },
  wai:    { n: [.4, .1], f: [.42, .1], hn: 'fist' },
};
const SHADE = { '#aef2d8': '#72dcb6', '#17a37c': '#118263', '#dcfaee': '#a8ecd2' };
function shade(c, k) { if (k < 0 && SHADE[c]) return SHADE[c]; // k<0 darker, >0 lighter
  const n = parseInt(c.slice(1), 16), f = v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
  return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`;
}
function ink(g, d, w) { g.lineWidth = w || d.lw; g.strokeStyle = d.ink; g.stroke(); }
function poly(g, p, close = true) { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); close && g.closePath(); }
function ik(a, b, l1, l2, dir) {
  let dx = b[0] - a[0], dy = b[1] - a[1], D = Math.hypot(dx, dy) || 1, m = (l1 + l2) * .995;
  if (D > m) { b = [a[0] + dx / D * m, a[1] + dy / D * m]; dx = b[0] - a[0]; dy = b[1] - a[1]; D = m; }
  const min = Math.abs(l1 - l2) + 1; const d = Math.max(D, min);
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)) * dir;
  return [[a[0] + dx / D * x - dy / D * h, a[1] + dy / D * x + dx / D * h], b];
}
function limb(g, d, pts, w, col, opt = {}) { // rounded shoulder, mitred elbow, two-tone
  const path = () => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); };
  const [p, q, e] = pts, sharp = e && Math.cos(Math.atan2(p[1] - q[1], p[0] - q[0]) - Math.atan2(e[1] - q[1], e[0] - q[0])) > .42; // folded tighter than 65 degrees: a mitre would be cut open there
  g.lineJoin = d.roundJoint || sharp ? 'round' : 'miter'; g.miterLimit = 1.9; g.lineCap = opt.cap || 'round';
  path(); g.lineWidth = w + d.lw * 2; g.strokeStyle = d.ink; g.stroke();
  path(); g.lineWidth = w; g.strokeStyle = shade(col, -.2); g.stroke();
  g.save(); g.translate(opt.sx ?? w * .1, 0); path(); g.lineWidth = w * .78; g.strokeStyle = col; g.stroke(); g.restore();
  if (opt.stripe) for (const o of opt.stripe.off) { g.save(); g.translate(o, 0); path(); g.lineCap = 'butt'; g.lineWidth = opt.stripe.w; g.strokeStyle = opt.stripe.c; g.stroke(); g.restore(); }
  g.lineJoin = 'round'; g.lineCap = 'round';
}
function hand(g, d, p, kind, r, wrap, ang) {
  g.save(); g.translate(p[0], p[1]);
  const sk = wrap ? d.wrap : d.skin;
  if (kind === 'mic') { g.save(); g.rotate(-.35); g.beginPath(); g.roundRect(-4, -34, 8, 46, 3); g.fillStyle = '#23242e'; g.fill(); ink(g, d, d.lw * .7); g.beginPath(); g.arc(0, -38, 9.5, 0, TAU); g.fillStyle = '#8f92a3'; g.fill(); ink(g, d, d.lw * .8); g.restore(); }
  if (kind === 'point') { g.save(); g.rotate(ang); g.beginPath(); g.roundRect(r * .3, -r * .34, r * 1.55, r * .62, r * .3); g.fillStyle = wrap ? d.wrap : sk; g.fill(); ink(g, d); g.restore(); }
  g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fillStyle = shade(sk, -.16); g.fill();
  g.save(); g.clip(); g.beginPath(); g.arc(r * .25, -r * .2, r * .98, 0, TAU); g.fillStyle = sk; g.fill();
  if (wrap) { g.strokeStyle = d.wrapLine; g.lineWidth = r * .15; g.rotate(.5); for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(-r, i * r * .42); g.lineTo(r, i * r * .42); g.stroke(); } }
  g.restore(); g.beginPath(); g.arc(0, 0, r, 0, TAU); ink(g, d);
  g.lineCap = 'round';
  if (kind === 'fist') { for (const o of [0, .42]) { g.beginPath(); g.moveTo(r * (o - .1), -r * .82); g.lineTo(r * (o - .22), -r * .3); ink(g, d, d.lw * .8); } }
  else if (kind !== 'keys' && kind !== 'phone' && kind !== 'film' && kind !== 'mic') { g.beginPath(); g.arc(-r * .02, r * .02, r * .45, .3, 1.9); ink(g, d, d.lw * .75); }
  if (kind === 'keys') {
    g.translate(2, r * 1.15); g.lineWidth = 6.4; g.strokeStyle = d.ink; g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.stroke(); g.lineWidth = 3.4; g.strokeStyle = '#a9adc4'; g.stroke();
    for (const [a, c] of [[.35, '#a9adc4'], [-.05, '#a9adc4'], [-.42, '#d8b64a']]) { g.save(); g.translate(0, 9); g.rotate(a); g.beginPath(); g.roundRect(-2.8, 2, 5.6, 19, 1.5); g.fillStyle = c; g.fill(); ink(g, d, 1.7); g.restore(); }
    g.beginPath(); g.arc(0, 10, 4.4, 0, TAU); g.fillStyle = '#a9adc4'; g.fill(); ink(g, d, 1.8);
  }
  if (kind === 'phone' || kind === 'film') { if (kind === 'film') { g.translate(-15, 27); g.rotate(.62); g.translate(0, -17); } else g.rotate(-.1), g.translate(4, -30); g.beginPath(); g.roundRect(-10, -6, 21, 46, 4); g.fillStyle = '#d9d6c4'; g.fill(); g.save(); g.clip(); g.fillStyle = '#d9a932'; g.fillRect(-12, 29, 30, 14); g.restore(); g.beginPath(); g.roundRect(-10, -6, 21, 46, 4); ink(g, d); }
  g.restore();
}
// ───────── head (u,v normalised to the face half size, facing right)
function facePath(g, w, h, round) { const p = round || 2.6, n = 48; g.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a); const x = Math.sign(c) * Math.abs(c) ** (2 / p) * w, y = Math.sign(s) * Math.abs(s) ** (2 / p) * h; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); }
const EYES = { // l = lid 0..1 cover, look, arc/line kinds, brow [innerDy,outerDy], mouth default
  neutral: { lid: 0, brow: [0, 0], m: 'flat' }, worry: { lid: 0, brow: [-.1, .1], m: 'flat' }, smile: { arc: 1, brow: [0, 0], m: 'smile' },
  sly: { lid: .46, brow: [.05, -.03], m: 'smirk' }, cold: { lid: .46, brow: [.05, -.03], m: 'flat' }, angry: { lid: .12, brow: [.13, -.1], m: 'frown' },
  shock: { lid: 0, brow: [-.16, -.06], m: 'o' }, sad: { lid: .3, brow: [-.14, .12], m: 'frown' }, pain: { x: 1, brow: [.12, 0], m: 'grit' }, up: { lid: .2, brow: [0, 0], m: 'flat', look: [0, -.55] },
};
function mouth(g, d, kind, open, w, h) {
  const x = d.mouthU * w, y = d.mouthV * h, s = w * .27; g.lineCap = 'round';
  if (open > .12) {
    const H = h * (.1 + .36 * open), W = s * (1.18 - .25 * open), up = kind === 'smile' || kind === 'smirk';
    const shape = () => { g.beginPath();
    if (up) { g.moveTo(x - W, y - H * .42); g.quadraticCurveTo(x, y - H * .3, x + W, y - H * .5); g.quadraticCurveTo(x + W * .9, y + H * .75, x, y + H * .75); g.quadraticCurveTo(x - W * .9, y + H * .7, x - W, y - H * .42); }
    else g.ellipse(x, y, W * .86, H * .62, 0, 0, TAU);
    g.closePath(); }; shape(); g.fillStyle = d.mouthIn; g.fill(); g.save(); g.clip();
    g.fillStyle = d.tongue; g.beginPath(); g.ellipse(x + 1, y + H * .72, W * .7, H * .45, 0, 0, TAU); g.fill();
    if (up || kind === 'frown') { g.fillStyle = d.teeth; g.fillRect(x - W, y - H * .62, W * 2, H * .36); }
    g.restore(); shape(); ink(g, d, d.lw * .95); return;
  }
  g.beginPath();
  if (kind === 'smile') { g.moveTo(x - s, y - h * .05); g.quadraticCurveTo(x, y + h * .13, x + s, y - h * .06); }
  else if (kind === 'smirk') { g.moveTo(x - s * .8, y); g.quadraticCurveTo(x + s * .2, y + h * .07, x + s, y - h * .05); }
  else if (kind === 'frown') { g.moveTo(x - s * .9, y + h * .08); g.quadraticCurveTo(x, y - h * .08, x + s * .9, y + h * .08); }
  else if (kind === 'o') { g.ellipse(x, y, s * .72, h * .2, 0, 0, TAU); g.fillStyle = d.mouthIn; g.fill(); }
  else if (kind === 'grit') { g.roundRect(x - s, y - h * .08, s * 2, h * .16, 4); g.fillStyle = d.teeth; g.fill(); }
  else { g.moveTo(x - s * .5, y); g.lineTo(x + s * .5, y); }
  ink(g, d, d.lw * 1.25);
}
function bandaid(g, d, x, y, a, L, W) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.roundRect(-L / 2, -W / 2, L, W, W * .42); g.fillStyle = '#f3dcb4'; g.fill(); ink(g, d, d.lw * .75); g.fillStyle = '#dcb98a'; g.fillRect(-L * .14, -W * .28, L * .28, W * .56); g.restore(); }
function head(g, d, st) {
  const w = d.hw, h = d.hh, E = EYES[st.expr] || EYES.neutral, zig = p => p.map(q => [q[0] * w, q[1] * h]);
  const H = d.hair, hc = d.hairCol, hb = shade(hc, -.2);
  g.lineJoin = 'round';
  // back hair
  if (H === 'long') { g.beginPath(); g.moveTo(-.2 * w, -1.12 * h); g.bezierCurveTo(-1.35 * w, -1.1 * h, -1.25 * w, .4 * h, -1.12 * w, 1.75 * h); g.lineTo(-.2 * w, 1.7 * h); g.lineTo(.3 * w, 0); g.closePath(); g.fillStyle = hc; g.fill(); ink(g, d); }
  if (H === 'bun') { g.beginPath(); g.arc(-.55 * w, -1.05 * h, .38 * w, 0, TAU); g.fillStyle = hc; g.fill(); ink(g, d); }
  // outer band of hair behind the skull (the double contour typical of this style)
  if (['spiky', 'elder', 'swoosh'].includes(H)) {
    g.beginPath();
    if (H === 'swoosh') { g.moveTo(.35 * w, -1.12 * h); g.bezierCurveTo(-.4 * w, -1.38 * h, -1.02 * w, -1.05 * h, -1.02 * w, -.42 * h); g.lineTo(-.8 * w, -.42 * h); g.lineTo(-.1 * w, -.9 * h); }
    else { g.moveTo(.72 * w, -.86 * h); g.bezierCurveTo(.3 * w, -1.45 * h, -.95 * w, -1.35 * h, -1.13 * w, -.25 * h); g.lineTo(-1.17 * w, .24 * h); g.lineTo(-.9 * w, .24 * h); g.lineTo(-.4 * w, -.7 * h); }
    g.closePath(); g.fillStyle = hb; g.fill(); ink(g, d);
  }
  // face
  facePath(g, w, h, d.round); g.fillStyle = d.skin; g.fill();
  g.save(); g.clip();
  g.fillStyle = shade(d.skin, -.2); g.beginPath(); g.rect(-2 * w, -2 * h, 4 * w, 4 * h); g.ellipse(w * .2, -h * .12, w * 1.06, h * 1.03, 0, 0, TAU, true); g.fill('evenodd');
  if (d.stubble) { g.globalAlpha = .28; g.fillStyle = '#4a4145'; g.beginPath(); g.ellipse(w * .25, h * .95, w * 1.1, h * .62, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
  if (H === 'swoosh') { g.fillStyle = '#4a3b3c'; g.fillRect(-1.1 * w, -.5 * h, .72 * w, .5 * h); }
  // front hair
  const fr = {
    spiky: [[1.1, -.42], [.8, -.18], [.58, -.38], [.32, -.12], [.12, -.4], [-.3, -.2], [-.52, -.05], [-.66, .24], [-1.2, .24], [-1.2, -1.2], [1.1, -1.2]],
    elder: [[1.1, -.42], [.72, -.55], [.48, -.42], [.1, -.56], [-.36, -.34], [-1.2, -.34], [-1.2, -1.2], [1.1, -1.2]],
    short: [[1.1, -.6], [.6, -.52], [.25, -.44], [-.2, -.5], [-.42, -.12], [-.42, .3], [-1.2, .3], [-1.2, -1.2], [1.1, -1.2]],
    long: [[1.1, -.3], [.4, -.62], [-.3, -.3], [-.5, .5], [-1.2, 1], [-1.2, -1.2], [1.1, -1.2]],
    bun: [[1.1, -.35], [.5, -.62], [-.2, -.5], [-.6, .05], [-1.2, .1], [-1.2, -1.2], [1.1, -1.2]],
    swoosh: [[1.1, -.5], [.6, -.62], [.3, -.5], [-.2, -.66], [-1.1, -.52], [-1.1, -1.2], [1.1, -1.2]],
    ghost: [[1.1, -.5], [-1.2, -.42], [-1.2, -1.2], [1.1, -1.2]],
  }[H];
  if (fr) { poly(g, zig(fr)); g.fillStyle = hc; g.fill(); if (H === 'elder' || H === 'spiky') { g.save(); g.clip(); g.globalAlpha = .5; g.strokeStyle = shade(hc, H === 'elder' ? -.18 : .1); g.lineWidth = h * .09; g.beginPath(); g.arc(-w * .1, h * .1, h * .98, -2.5, -.7); g.stroke(); g.restore(); } poly(g, zig(fr)); ink(g, d); }
  g.restore();
  facePath(g, w, h, d.round); ink(g, d, d.lw * 1.1);
  if (H === 'spiky') { poly(g, zig([[-.02, -1.02], [-.52, -1.36], [-.66, -1.3], [-.5, -1.02]])); g.fillStyle = hc; g.fill(); ink(g, d); }
  if (H === 'swoosh') { g.beginPath(); g.moveTo(1.15 * w, -1.12 * h); g.quadraticCurveTo(.5 * w, -1.3 * h, .12 * w, -.76 * h); g.quadraticCurveTo(.6 * w, -.76 * h, 1.02 * w, -.55 * h); g.quadraticCurveTo(1.0 * w, -.85 * h, 1.15 * w, -1.12 * h); g.closePath(); g.fillStyle = hc; g.fill(); ink(g, d); }
  // ear
  if (!d.noEar) {
  g.beginPath(); g.ellipse(-.54 * w, .02 * h, .18 * w, .23 * h, 0, 0, TAU); g.fillStyle = d.skin; g.fill(); ink(g, d);
  if (!d.ghost) { g.beginPath(); g.arc(-.5 * w, .02 * h, .07 * w, 1.8, 4.6); ink(g, d, d.lw * .7); }
  }
  // nose
  if (d.nose) { poly(g, zig([[.4, -.02], [.5, .2], [.34, .26]]), false); ink(g, d, d.lw); }
  if (d.wrinkle) { g.globalAlpha = .45; g.beginPath(); g.arc(-.18 * w, .5 * h, .14 * w, 2, 4.6); g.strokeStyle = shade(d.skin, -.45); g.lineWidth = d.lw * .9; g.stroke(); g.beginPath(); g.arc(.72 * w, .48 * h, .13 * w, -1.4, 1.2); g.stroke(); g.globalAlpha = 1; }
  // eyes
  const bl = st.blink || 0, look = E.look || st.look || [.35, .05];
  for (const [u, big] of [[.02, 1], [.64, .94]]) {
    const ex = u * w, ey = d.eyeV * h, rx = d.eye * w * big, ry = d.eye * 1.36 * h * (d.eyeRy || 1);
    if (E.x) { poly(g, [[ex - rx, ey - ry * .5], [ex + rx * .6, ey], [ex - rx, ey + ry * .5]].map(p => u ? [2 * ex - p[0], p[1]] : p), false); ink(g, d, d.lw * 1.2); }
    else if (E.arc && !st.noArc) { g.beginPath(); g.arc(ex, ey + ry * .35, rx * 1.05, Math.PI * 1.12, Math.PI * 1.88); ink(g, d, d.lw * 1.35); }
    else {
      const lid = Math.max(E.lid || 0, bl);
      if (lid > .85) { g.beginPath(); g.moveTo(ex - rx, ey); g.quadraticCurveTo(ex, ey + ry * .18, ex + rx, ey); ink(g, d, d.lw * 1.4); }
      else {
        g.beginPath(); g.ellipse(ex, ey, rx, ry, 0, 0, TAU); g.fillStyle = d.eyeWhite; g.fill(); g.save(); g.clip();
        const px = ex + look[0] * rx * .95, py = ey + look[1] * ry + ry * lid * .25, pr = rx * .46;
        g.beginPath(); g.arc(px, py, pr, 0, TAU); g.fillStyle = d.ghost ? '#0d4a3c' : '#101018'; g.fill();
        g.beginPath(); g.arc(px + pr * .3, py - pr * .35, pr * .34, 0, TAU); g.fillStyle = '#fff'; g.fill();
        if (lid > 0) { g.fillStyle = shade(d.skin, -.1); g.fillRect(ex - rx * 1.2, ey - ry * 1.1, rx * 2.4, ry * 2 * lid + ry * .1); g.beginPath(); g.moveTo(ex - rx * 1.2, ey - ry + ry * 2 * lid); g.lineTo(ex + rx * 1.2, ey - ry + ry * 2 * lid); ink(g, d, d.lw); }
        if (d.brow && E.brow[0] - E.brow[1] > .15) { const s = u > .3 ? 1 : -1, by = ey - ry - h * d.browGap; poly(g, [[ex - s * rx * 1.6, by + E.brow[0] * h * 1.15], [ex + s * rx * 1.6, by + E.brow[1] * h * 1.15], [ex + s * rx * 1.6, ey - ry * 2], [ex - s * rx * 1.6, ey - ry * 2]]); g.fillStyle = d.skin; g.fill(); }
        g.restore(); if (!(E.brow[0] - E.brow[1] > .15)) { g.beginPath(); g.ellipse(ex, ey, rx, ry, 0, 0, TAU); ink(g, d, d.lw * .9); } else { const s = u > .3 ? 1 : -1; g.beginPath(); s > 0 ? g.ellipse(ex, ey, rx, ry, 0, -.55, Math.PI * 1.02) : g.ellipse(ex, ey, rx, ry, 0, -.02, Math.PI * 1.55 - 1.17); ink(g, d, d.lw * .9); }
      }
    }
    // brows: inner end is the one nearer the nose
    if (d.brow) { const by = ey - ry - h * d.browGap, L = w * d.browLen, s = u > .3 ? 1 : -1, a = E.brow; g.beginPath(); g.moveTo(ex - s * L, by + a[0] * h); g.lineTo(ex + s * L * .8, by + a[1] * h); g.lineCap = d.browFlat ? 'butt' : 'round'; g.lineWidth = d.lw * d.brow; g.strokeStyle = d.browCol; g.stroke(); g.lineCap = 'round'; }
  }
  if (d.moustache) { g.beginPath(); const mx = d.mouthU * w, my = (d.mouthV - .23) * h; g.moveTo(mx - w * .36, my + h * .13); g.quadraticCurveTo(mx - w * .2, my - h * .1, mx, my - h * .01); g.quadraticCurveTo(mx + w * .2, my - h * .1, mx + w * .34, my + h * .12); ink(g, d, d.lw * 1.6); }
  mouth(g, d, st.mouth || E.m, st.open || 0, w, h);
  if (d.scarBrow) { g.beginPath(); g.moveTo(.56 * w, -.42 * h); g.lineTo(.72 * w, -.08 * h); g.strokeStyle = '#c98a62'; g.lineWidth = d.lw * .9; g.stroke(); }
  if (d.bandaids) { bandaid(g, d, -.1 * w, .54 * h, d.bandaids * .45, w * .36, h * .2); bandaid(g, d, -.38 * w, -.26 * h, -.5 * d.bandaids, w * .42, h * .2); g.beginPath(); g.arc(.52 * w, -.6 * h, w * .1, 0, TAU); g.fillStyle = '#f7bd92'; g.fill(); ink(g, d, d.lw * .75); }
  if (d.noseTape) { bandaid(g, d, .44 * w, .22 * h, .03, w * .52, h * .22); g.save(); g.strokeStyle = '#4a1218'; g.lineWidth = 2.2; for (let i = 0; i < 6; i++) { const x = (-.34 + i * .07) * w, y = (.42 - i * .045) * h; g.beginPath(); g.moveTo(x - 2, y - 3); g.lineTo(x + 2, y + 3); g.moveTo(x + 3, y - 2); g.lineTo(x - 3, y + 2); g.stroke(); } g.restore(); }
  if (d.headband) { // mongkol
    g.save(); g.translate(0, -.6 * h); g.rotate(-d.headband);
    g.beginPath(); g.moveTo(-1.0 * w, -2); g.lineTo(-1.36 * w, .2 * h); ink(g, d, h * .2 + d.lw * 2); g.strokeStyle = d.wrap; g.lineWidth = h * .2; g.stroke();
    g.beginPath(); g.arc(-1.45 * w, .24 * h, h * .17, 0, TAU); g.fillStyle = d.wrap; g.fill(); ink(g, d);
    const bar = () => { g.beginPath(); g.moveTo(-1.08 * w, -h * .02); g.quadraticCurveTo(0, h * .2, 1.12 * w, h * .02); }; g.lineCap = 'round';
    bar(); g.lineWidth = h * .29 + d.lw * 2; g.strokeStyle = d.ink; g.stroke(); bar(); g.lineWidth = h * .29; g.strokeStyle = d.wrap; g.stroke();
    g.lineCap = 'butt'; g.strokeStyle = d.wrapLine; g.lineWidth = w * .055; for (const u of [-.78, -.68, -.4, -.3, -.02, .08, .34, .44, .7, .8, .9]) { const y = h * .1 * (1 - u * u); g.beginPath(); g.moveTo(u * w, y - h * .13); g.lineTo(u * w - 1, y + h * .13); g.stroke(); }
    g.restore();
  }
}
function torso(g, d, L) { // L: {sh, hip} y values
  const W = d.tw, a = L.sh, b = L.hip, wT = W * (d.taper ?? .84);
  const body = () => { g.beginPath(); g.moveTo(-wT / 2 + 8, a); g.lineTo(wT / 2 - 8, a); g.quadraticCurveTo(wT / 2, a, wT / 2 + 1, a + 14); g.quadraticCurveTo(W * (d.belly ?? .56), (a + b) / 2, W / 2, b); g.quadraticCurveTo(W * .46, b + d.dome, W * .12, b + d.dome); g.lineTo(-W * .12, b + d.dome); g.quadraticCurveTo(-W * .46, b + d.dome, -W / 2, b); g.quadraticCurveTo(-W * (d.belly ?? .56), (a + b) / 2, -wT / 2 - 1, a + 14); g.quadraticCurveTo(-wT / 2, a, -wT / 2 + 8, a); g.closePath(); };
  body(); g.fillStyle = d.top; g.fill(); g.save(); g.clip();
  g.fillStyle = shade(d.top, -.18); g.fillRect(-W, a, W * .72, b - a + 40); // back-side shade
  const T = b - a;
  if (d.outfit === 'jacket') { g.fillStyle = shade(d.top, .75); g.globalAlpha = .75; g.fillRect(-W, a + T * .42, W * 2, T * .09); g.globalAlpha = 1;  g.beginPath(); g.moveTo(W * .16, a); g.lineTo(W * .16, b); ink(g, d, 2.2); g.fillStyle = shade(d.top, -.26); g.beginPath(); g.roundRect(-W * .42, a - 4, W * .84, 20, 7); g.fill(); ink(g, d, 2.4); }
  if (d.outfit === 'shirt') { g.fillStyle = '#e8e6ea'; poly(g, [[-W * .1, a - 2], [W * .36, a - 2], [W * .13, a + T * .17]]); g.fill(); ink(g, d, 2.2); g.fillStyle = d.skin; poly(g, [[-W * .03, a - 4], [W * .29, a - 4], [W * .13, a + T * .11]]); g.fill(); ink(g, d, 1.8); poly(g, [[-W * .22, a], [W * .13, a + T * .21], [W * .44, a + 2]], false); ink(g, d, 2.4); g.beginPath(); g.moveTo(W * .13, a + T * .2); g.lineTo(W * .06, b); ink(g, d, 1.8); for (const k of [.52, .72]) { g.beginPath(); g.arc(W * .08, a + T * k, 3.6, 0, TAU); g.fillStyle = '#ead9d2'; g.fill(); ink(g, d, 1.5); }
    g.beginPath(); g.roundRect(W * .02, a + T * .2, 13, 17, 4); g.fillStyle = '#5b6266'; g.fill(); ink(g, d, 2.6); }
  if (d.outfit === 'track') { g.fillStyle = '#ddd9d6'; poly(g, [[0, a], [W * .34, a], [W * .3, b], [W * .02, b]]); g.fill(); ink(g, d, 2); g.strokeStyle = '#e6e6ea'; g.setLineDash([5, 3]); g.lineWidth = 3.4; g.beginPath(); g.moveTo(-W * .02, a); g.quadraticCurveTo(W * .15, a + T * .5, W * .36, a); g.stroke(); g.setLineDash([]); g.fillStyle = '#ddd9d6'; g.fillRect(-W, b - 5, W * 2, 5); }
  if (d.outfit === 'tank') { g.fillStyle = d.skin; g.fillRect(-W, a - 4, W * .3 + W * .32, 14); g.fillRect(-W, b - T * .1, W * 2, T * .1); g.beginPath(); g.moveTo(-W, b - T * .1); g.lineTo(W, b - T * .13); ink(g, d, 2.6); }
  if (d.outfit === 'apron') { g.fillStyle = '#efe4cf'; g.beginPath(); g.roundRect(-W * .12, a + T * .3, W * .6, T, 6); g.fill(); ink(g, d, 2); }
  if (d.outfit === 'open') { g.fillStyle = '#e9e8ee'; g.fillRect(-W * .08, a, W * .44, T); g.beginPath(); g.moveTo(-W * .08, a); g.lineTo(-W * .1, b); g.moveTo(W * .36, a); g.lineTo(W * .38, b); ink(g, d, 2.2); }
  if (d.outfit === 'bare') { g.fillStyle = shade(d.skin, -.22); g.beginPath(); g.ellipse(4, a, W * .42, T * .14, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-W * .3, a + T * .36); g.quadraticCurveTo(0, a + T * .5, W * .14, a + T * .4); g.quadraticCurveTo(W * .3, a + T * .5, W * .5, a + T * .36); ink(g, d, 2.2); g.beginPath(); g.moveTo(W * .12, a + T * .56); g.lineTo(W * .09, a + T * .76); ink(g, d, 2.2); }
  // pelvis
  const wc = d.waist || d.bottom; g.fillStyle = wc; g.fillRect(-W, b, W * 2, 60); g.fillStyle = shade(wc, -.2); g.fillRect(-W, b, W * .7, 60);
  if (d.belt) { g.fillStyle = d.belt; g.fillRect(-W, b - 8, W * 2, 12); g.beginPath(); g.moveTo(-W, b - 8); g.lineTo(W, b - 8); g.moveTo(-W, b + 4); g.lineTo(W, b + 4); ink(g, d, 2); } else { g.beginPath(); g.moveTo(-W, b); g.lineTo(W, b); ink(g, d, 2.2); }
  g.restore(); body(); ink(g, d);
  if (d.belt && !d.sash) { g.beginPath(); g.roundRect(W * .0, b - 10, 16, 15, 2); g.fillStyle = '#dcdce2'; g.fill(); ink(g, d, 2); }
  if (d.sash) { g.fillStyle = d.wrap; for (const s of [-1, 1]) { poly(g, [[W * .12, b], [W * .12 + s * 9 - 6, b + 32], [W * .12 + s * 9 + 8, b + 34 + s * 2]]); g.fill(); ink(g, d, 2.2); } g.beginPath(); g.arc(W * .12, b, 8, 0, TAU); g.fill(); ink(g, d, 2.4); }
}
function foot(g, d, x, y, L) {
  g.save(); g.translate(x, y);
  if (d.shoe === 'bare') { g.beginPath(); g.roundRect(-L * .3, -17, L, 17, [8, 12, 4, 4]); g.fillStyle = d.skin; g.fill(); ink(g, d); g.restore(); return; }
  if (d.shoe === 'flip') { g.beginPath(); g.roundRect(-L * .32, -16, L, 15, [6, 11, 3, 3]); g.fillStyle = d.skin; g.fill(); ink(g, d); g.beginPath(); g.roundRect(-L * .38, -4, L * 1.12, 6, 3); g.fillStyle = '#aab4c9'; g.fill(); ink(g, d, 2); g.beginPath(); g.moveTo(L * .22, -17); g.lineTo(L * .38, -3); ink(g, d, 7); g.strokeStyle = '#aab4c9'; g.lineWidth = 3.4; g.stroke(); g.restore(); return; }
  g.beginPath(); g.roundRect(-L * .34, -18, L, 18, [6, 10, 3, 3]); g.fillStyle = d.shoeCol; g.fill(); g.save(); g.clip(); g.fillStyle = d.sole; g.fillRect(-L, -5.5, L * 2, 8); g.fillStyle = shade(d.shoeCol, -.14); g.fillRect(-L * .34, -18, L * .34, 12.5); g.restore();
  g.beginPath(); g.moveTo(-L * .34, -5.5); g.lineTo(L * .66, -5.5); ink(g, d, 1.8); g.beginPath(); g.arc(L * .5, -8, L * .24, 3.3, 4.5); ink(g, d, 1.8);
  g.beginPath(); g.roundRect(-L * .34, -18, L, 18, [6, 10, 3, 3]); ink(g, d); g.restore();
}
// st: {pose, posePrev, poseT, expr, open, blink, look, t, walk(phase|null), lean, seed, tilt}
function puppet(g, d, st) {
  const t = st.t + st.seed * 1.7, br = Math.sin(t * 2.1) * 1.2, hip = -d.legH, sh = hip - d.torsoH + br * .6;
  const P = POSES[st.pose] || POSES.idle, Q = POSES[st.posePrev] || P, k = st.poseT ?? 1, bend = k > .5 ? P : Q,
    tx = (p, n) => n === 'f' && p.f[1] > .6 ? Math.max(p.f[0], d.tw * .5 / (d.poseH || d.torsoH)) : p[n][0], // a hanging far hand stays in sight in front of a wide body
    mix = n => [lerp(tx(Q, n), tx(P, n), k), lerp(Q[n][1], P[n][1], k)];
  const wk = st.walk; let bob = 0; g.lineCap = 'round'; g.lineJoin = 'round';
  // legs
  const legs = [[1, .5], [-1, 0]].map(([s, ph]) => {
    let fx = s * d.stance, fy = 0;
    if (wk != null) { const a = (wk + ph) * TAU; fx = Math.cos(a) * d.legH * .32; fy = -Math.max(0, Math.sin(a)) * 16; bob = -Math.abs(Math.sin(wk * TAU)) * 4; }
    if (d.ghost) { fx += Math.sin(t * 1.6 + s) * 3; fy += Math.cos(t * 1.6 + s) * 2; }
    const hp = [s * d.tw * .2, hip + 8 + bob], [kn, ft] = ik(hp, [fx, fy - 14], (d.legH - 22) * (d.ghost ? .53 : .507), (d.legH - 22) * (d.ghost ? .53 : .507), -1); return { hp, kn, ft, fx, fy };
  });
  for (const l of legs) {
    const bare = d.bottomKind === 'shorts', pts = [l.hp, l.kn, l.ft];
    foot(g, d, l.fx, l.fy, d.footL);
    limb(g, d, pts, d.leg, bare ? d.skin : d.bottom, { cap: 'butt', stripe: d.legStripe && { off: [d.leg * .28], w: 3, c: d.legStripe } });
    if (bare) { const m = [lerp(l.hp[0], l.kn[0], .78), lerp(l.hp[1], l.kn[1], .78)]; const a = Math.atan2(m[1] - l.hp[1], m[0] - l.hp[0]); g.save(); g.translate(...l.hp); g.rotate(a - Math.PI / 2); const D = Math.hypot(m[0] - l.hp[0], m[1] - l.hp[1]), w = d.leg * .5; poly(g, [[-w - 2, -6], [w + 2, -6], [w + 8, D], [-w - 7, D]]); g.fillStyle = l === legs[0] ? shade(d.bottom, -.14) : d.bottom; g.fill(); ink(g, d); g.restore(); }
  }
  g.save(); g.translate(0, hip + bob); g.rotate((st.lean || 0) + Math.sin(t * 1.3) * .006); g.translate(0, -hip);
  const pH = d.poseH || d.torsoH, sN = [d.shX ?? -d.tw * (d.taper ?? .84) / 2 + d.arm * .3, sh + d.arm * .52], sF = [d.tw * (d.taper ?? .84) / 2 - d.arm * .2, sh + d.arm * .55];
  const tgt = v => [v[0] * pH, sh + v[1] * pH + Math.sin(t * 2.1 + 1) * 1.4];
  const gst = (st.open || 0) * 3, swing = wk != null ? Math.sin(wk * TAU) * d.torsoH * .3 : 0;
  const N = tgt(mix('n')), F = tgt(mix('f')); N[1] -= gst; F[1] -= gst * .5; if (wk != null) { N[0] += swing; F[0] -= swing; }
  const al = pH * d.armLen, arm = (s, h, flip, kind, wrap) => { // one bending direction for every arm; flip only for poses marked low / up
    const [el, hd] = ik(s, h, al * .52, al * .48, flip ? -1 : 1);
    const ang = Math.atan2(hd[1] - el[1], hd[0] - el[0]), st2 = d.outfit === 'track' ? { off: [-3.2, 3.2], w: 2.6, c: '#ead9d6' } : null, sleeve = d.sleeve || d.top;
    const bare = d.outfit === 'bare' || d.outfit === 'tank';
    limb(g, d, [s, el, hd], d.arm, bare ? d.skin : sleeve, { stripe: st2 });
    if (d.shortSleeve) { const m = [lerp(s[0], el[0], .7), lerp(s[1], el[1], .7)]; limb(g, d, [s, m], d.arm + 2, d.top, { cap: 'round' }); }
    if (d.wrapArms) { const q = .42, m = [lerp(el[0], hd[0], q), lerp(el[1], hd[1], q)]; limb(g, d, [m, hd], d.arm * .86, d.wrap, { cap: 'butt' }); g.save(); g.translate(...m); g.rotate(ang); g.strokeStyle = d.wrapLine; g.lineWidth = 2.6; const D = Math.hypot(hd[0] - m[0], hd[1] - m[1]); for (let i = 1; i < D / 6; i++) { g.beginPath(); g.moveTo(i * 6 - 3, -d.arm * .42); g.lineTo(i * 6 + 2, d.arm * .42); g.stroke(); } g.restore();
      const b = [lerp(s[0], el[0], .62), lerp(s[1], el[1], .62)], a2 = Math.atan2(el[1] - s[1], el[0] - s[0]); g.save(); g.translate(...b); g.rotate(a2); g.beginPath(); g.rect(-4.5, -d.arm * .54, 9, d.arm * 1.08); g.fillStyle = d.wrap; g.fill(); ink(g, d, 2.2); g.restore(); }
    hand(g, d, hd, kind, wrap === 'glove' ? d.handR * 1.42 : d.handR, wrap, ang);
  };
  const wrapN = d.wrapArms || d.glove ? 'w' : null, wrapF = d.wrapArms ? 'w' : d.glove ? 'glove' : null;
  const farOver = ['folded', 'gasp', 'wai'].includes(st.pose);
  if (!farOver) arm(sF, F, bend.low, P.hf, wrapF);
  if (d.outfit === 'bare') { limb(g, d, [[0, sh - 10], [0, sh + 12]], d.tw * .42, d.skin, { cap: 'butt' }); }
  torso(g, d, { sh, hip: hip });
  if (farOver && st.pose !== 'gasp') arm(sF, F, bend.low, P.hf, wrapF);
  const nodY = Math.sin(t * 2.1 - .5) * .9 - (st.open || 0) * 1.5;
  const hd = () => { g.save(); g.translate(d.headX || 4, sh - d.hh + 5 + nodY); g.rotate((st.tilt || 0) + Math.sin(t * .9) * .018 + (st.open || 0) * -.012); head(g, d, st); g.restore(); };
  if (st.pose === 'gasp') { hd(); arm(sF, F, bend.low, P.hf, wrapF); arm(sN, N, false, P.hn, wrapN); }
  else if (P.up) { hd(); arm(sN, N, bend.up, P.hn, wrapN); }
  else { arm(sN, N, false, P.hn, wrapN); hd(); if (P.n[1] < .25) arm(sN, N, false, P.hn, wrapN); }
  g.restore();
}
const BASE = { ink: INK, lw: 3.1, skin: '#f0c9a0', hw: 52, hh: 50, round: 2.5, hair: 'short', hairCol: '#20233f', torsoH: 105, legH: 105, tw: 62, dome: 26, arm: 25, leg: 29, armLen: 1.02, handR: 14.5, footL: 54, stance: 23,
  top: '#6b88b8', bottom: '#2b3152', bottomKind: 'pants', outfit: 'tee', shoeCol: '#f1ece2', sole: '#f08a24', eye: .185, eyeV: .08, eyeWhite: '#fdfdff', mouthU: .33, mouthV: .64, mouthIn: '#5a1624', tongue: '#d9605e', teeth: '#fff', brow: 1.5, browCol: '#15162a', browLen: .2, browGap: .06, wrap: '#e6e6e4', wrapLine: '#a9abb0' };
