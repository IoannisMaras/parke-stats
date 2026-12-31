// Η σκηνή: παρκέ, μπασκέτα, κερκίδα, παίκτης και οι κινήσεις κάθε στατιστικού.
// Κέντρο στεφανιού = (0, 3.05, 0). Διαστάσεις FIBA σε μέτρα, το γήπεδο εκτείνεται προς +z.
(function () {
'use strict';
const { V, M, Geo, Engine } = GL3;
const RIM = [0, 3.05, 0], BR = 0.12, BASE = -1.575, HALF = 12.425;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);
const rnd = (a, b) => a + Math.random() * (b - a);
const FONT = '"Fira Sans",sans-serif';
const cv2 = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

function isThree(x, z) { return (z < 1.415 && Math.abs(x) > 6.6) || (z >= 1.415 && Math.hypot(x, z) > 6.75); }

// ---------- Υφές
const FL = { x: 21, z: 21, z0: -5 };
function floorTex() {
  const S = 2048, [c, g] = cv2(S, S), k = S / FL.x, X = x => (x + FL.x / 2) * k, Z = z => (z - FL.z0) * k;
  g.fillStyle = '#0f5262'; g.fillRect(0, 0, S, S);
  const court = [X(-7.5), Z(BASE), 15 * k, (HALF - BASE) * k];
  const pw = 0.13 * k;
  for (let x = court[0], i = 0; x < court[0] + court[2]; x += pw, i++) {
    let y = court[1] - rnd(0, 150);
    while (y < S) {
      const h = rnd(90, 230), t = Math.random();
      g.fillStyle = `rgb(${206 + t * 24 | 0},${150 + t * 24 | 0},${88 + t * 22 | 0})`;
      const y0 = Math.max(y, court[1]); g.fillRect(x, y0, pw + 1, h);
      g.fillStyle = 'rgba(90,50,20,.32)'; g.fillRect(x, y0, pw, 1.2); g.fillRect(x, y0, 1, h); y += h;
    }
  }
  g.fillStyle = '#0f5262'; g.fillRect(0, 0, S, court[1]); g.fillRect(0, 0, court[0], S); g.fillRect(court[0] + court[2], 0, S, S);
  g.fillStyle = 'rgba(12,84,102,.93)'; g.fillRect(X(-2.45), Z(BASE), 4.9 * k, 5.8 * k);
  g.beginPath(); g.arc(X(0), Z(HALF), 1.8 * k, 0, 7); g.fill();
  g.fillStyle = '#0f5262'; // άλλο μισό: συνεχίζει το ξύλο
  g.strokeStyle = '#fbf6ea'; g.lineWidth = 0.06 * k; g.lineJoin = 'round';
  g.strokeRect(court[0], court[1], court[2], 40 * k);
  g.beginPath(); g.moveTo(X(-7.5), Z(HALF)); g.lineTo(X(7.5), Z(HALF)); g.stroke();
  g.beginPath(); g.arc(X(0), Z(HALF), 1.8 * k, 0, 7); g.stroke();
  g.strokeRect(X(-2.45), Z(BASE), 4.9 * k, 5.8 * k);
  g.beginPath(); g.arc(X(0), Z(4.225), 1.8 * k, 0, Math.PI); g.stroke();
  g.beginPath(); g.moveTo(X(-6.6), Z(BASE)); g.lineTo(X(-6.6), Z(1.415)); g.arc(X(0), Z(0), 6.75 * k, Math.PI - Math.atan2(1.415, 6.6), Math.atan2(1.415, 6.6), true); g.lineTo(X(6.6), Z(BASE)); g.stroke();
  g.beginPath(); g.moveTo(X(-1.25), Z(-.375)); g.lineTo(X(-1.25), Z(0)); g.arc(X(0), Z(0), 1.25 * k, Math.PI, 0, true); g.lineTo(X(1.25), Z(-.375)); g.stroke();
  for (const s of [-1, 1]) for (const z of [.175, 1.4, 2.25, 3.1]) { g.beginPath(); g.moveTo(X(s * 2.45), Z(z)); g.lineTo(X(s * 2.6), Z(z)); g.stroke(); }
  g.save(); g.translate(X(0), Z(-3.1)); g.fillStyle = 'rgba(251,246,234,.92)'; g.font = `900 ${1.25 * k}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ΠΑΡΚΕ', 0, 0); g.restore();
  return c;
}
function ballTex() {
  const w = 512, h = 256, [c, g] = cv2(w, h), d = g.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const f = Math.PI * (h - j) / h, t = -Math.PI + 2 * Math.PI * i / w, x = Math.sin(f) * Math.sin(t), y = -Math.cos(f), z = Math.sin(f) * Math.cos(t);
    const s = Math.min(Math.abs(y), Math.abs(z), Math.abs(Math.abs(x) - .7));
    const e = clamp((s - .022) / .02, 0, 1), n = 1 - .13 * (((i * 7 + j * 13) % 5) / 5) - Math.random() * .08, o = (j * w + i) * 4;
    d.data[o] = 40 + (232 * n - 40) * e; d.data[o + 1] = 22 + (112 * n - 22) * e; d.data[o + 2] = 16 + (38 * n - 16) * e; d.data[o + 3] = 255;
  }
  g.putImageData(d, 0, 0); return c;
}
function netTex() {
  const [c, g] = cv2(512, 256); g.strokeStyle = '#fff'; g.lineWidth = 7;
  for (let i = -12; i < 26; i++) { const x = i * 512 / 12; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 256, 256); g.stroke(); g.beginPath(); g.moveTo(x, 0); g.lineTo(x - 256, 256); g.stroke(); }
  return c;
}
const lum = h => { const c = hex(h); return c[0] * .3 + c[1] * .59 + c[2] * .11; };
function jerseyTex(look, c) {
  const g = c.getContext('2d'), w = 1024, h = 512, ink = lum(look.color) > .6 ? '#12303a' : '#fffaf0';
  g.fillStyle = look.color; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(w * .25 - 34, 0, 68, h); g.fillRect(w * .75 - 34, 0, 68, h);
  g.fillStyle = ink; g.fillRect(w * .25 - 40, 0, 7, h); g.fillRect(w * .25 + 33, 0, 7, h); g.fillRect(w * .75 - 40, 0, 7, h); g.fillRect(w * .75 + 33, 0, 7, h);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const put = (t, x, y, s, max) => { g.font = `900 ${s}px ${FONT}`; g.fillText(t, x, y, max); };
  const no = String(look.number || ''), strip = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  put(strip(look.team).slice(0, 14), w / 2, 190, 54, 250); put(no, w / 2, 320, 200, 270);
  for (const x of [0, w]) { put(strip((look.name || '').trim().split(/\s+/).pop()).slice(0, 14), x, 150, 60, 300); put(no, x, 305, 230, 300); }
  return c;
}
const LEDW = 2048;
function ledTex(text, bg, c) {
  const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, LEDW, 96); g.fillStyle = bg === '#fff3d6' ? '#0b3a47' : '#fffaf0';
  g.font = `900 72px ${FONT}`; g.textBaseline = 'middle'; const w = g.measureText(text).width + 90, n = Math.max(1, Math.floor(LEDW / w)), st = LEDW / n;
  g.textAlign = 'center'; for (let i = 0; i < n; i++) g.fillText(text, st * (i + .5), 52, st - 20); return c;
}
function markTex(ok) {
  const [c, g] = cv2(128, 128); g.lineCap = 'round';
  for (const [col, w] of [['#0a2a33', 30], [ok ? '#3fe09b' : '#ff6a55', 17]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); if (ok) g.arc(64, 64, 38, 0, 7); else { g.moveTo(32, 32); g.lineTo(96, 96); g.moveTo(96, 32); g.lineTo(32, 96); } g.stroke(); }
  return c;
}

// ---------- Πόζες (τοπικά: μπροστά = +z, δεξί χέρι = -x)
const P = o => Object.assign({ hip: .95, lean: .06, tw: 0, hr: [-.31, .93, .1], hl: [.31, .93, .1], fr: [-.13, 0, 0], fl: [.13, 0, 0], hd: 0 }, o);
const POSE = {
  stand: P({}),
  dribble: P({ hip: .8, lean: .34, tw: .15, hr: [-.36, .95, .34], hl: [.4, 1.0, .34], fr: [-.22, 0, -.16], fl: [.2, 0, .2], hd: -.25 }),
  gather: P({ hip: .72, lean: .3, hr: [-.13, 1.12, .34], hl: [.13, 1.1, .34], fr: [-.17, 0, -.05], fl: [.17, 0, .08], hd: -.35 }),
  set: P({ hip: .93, lean: 0, hr: [-.13, 1.86, .2], hl: [.1, 1.84, .24], hd: -.25 }),
  follow: P({ hip: .97, lean: .04, hr: [-.14, 2.12, .3], hl: [.2, 1.8, .3], fr: [-.12, 0, -.08], hd: -.3 }),
  reach: P({ hip: .97, lean: .02, hr: [-.14, 2.14, .16], hl: [.14, 2.14, .16], fr: [-.15, .08, -.14], fl: [.15, .02, -.08], hd: -.5 }),
  chin: P({ hip: .8, lean: .2, hr: [-.13, 1.36, .28], hl: [.13, 1.36, .28], fr: [-.25, 0, 0], fl: [.25, 0, .05] }),
  pass: P({ hip: .84, lean: .3, hr: [-.14, 1.36, .66], hl: [.14, 1.36, .66], fr: [-.14, 0, -.25], fl: [.14, 0, .3], hd: -.1 }),
  crouch: P({ hip: .68, lean: .45, hr: [-.6, .85, .4], hl: [.6, .85, .4], fr: [-.34, 0, 0], fl: [.34, 0, .05], hd: -.45 }),
  lunge: P({ hip: .62, lean: .75, tw: .35, hr: [-.1, .72, .95], hl: [.5, .8, .1], fr: [-.2, 0, .55], fl: [.25, 0, -.4], hd: -.6 }),
  swat0: P({ hip: .72, lean: .25, hr: [-.35, 1.2, .1], hl: [.35, 1.1, .2], fr: [-.2, 0, 0], fl: [.2, 0, .1], hd: -.6 }),
  swat: P({ hip: .98, lean: -.06, tw: -.2, hr: [-.2, 2.2, .12], hl: [.45, 1.35, .15], fr: [-.12, .02, -.2], fl: [.14, .1, .02], hd: -.6 }),
  swatEnd: P({ hip: .97, lean: .15, tw: .35, hr: [.05, 1.8, .55], hl: [.45, 1.2, .05], fr: [-.12, 0, -.2], fl: [.14, .05, .02], hd: -.3 }),
  headh: P({ hip: .92, lean: .1, hr: [-.17, 1.76, .1], hl: [.17, 1.76, .1], fr: [-.2, 0, 0], fl: [.2, 0, 0], hd: .35 }),
  arms: P({ hip: .9, lean: .1, hr: [-.62, 1.15, .3], hl: [.62, 1.15, .3], fr: [-.2, 0, 0], fl: [.2, 0, 0], hd: .1 }),
  handup: P({ lean: 0, hr: [-.3, 2.16, .05], hl: [.3, .93, .1] }),
  fist: P({ hip: .84, lean: .12, hr: [-.26, 1.32, .36], hl: [.32, 1.05, .18], fr: [-.22, 0, -.05], fl: [.2, 0, .1], hd: -.1 }),
  fist2: P({ hip: .9, lean: -.05, hr: [-.3, 1.95, .2], hl: [.34, 1.0, .12], fr: [-.2, 0, 0], fl: [.2, 0, .05], hd: -.25 }),
  fallb: P({ hip: .55, lean: -.6, hr: [-.55, .8, -.35], hl: [.55, .85, -.3], fr: [-.2, .1, .5], fl: [.2, 0, .45], hd: .5 }),
  proud: P({ hip: .95, lean: 0, hr: [-.36, 1.14, .16], hl: [.33, 1.0, .06], fr: [-.17, 0, 0], fl: [.17, 0, .04] }),
  clapA: P({ lean: .1, hr: [-.2, 1.25, .36], hl: [.2, 1.25, .36], fr: [-.17, 0, 0], fl: [.17, 0, 0] }),
  clapB: P({ lean: .12, hr: [-.04, 1.27, .38], hl: [.04, 1.27, .38], fr: [-.17, 0, 0], fl: [.17, 0, 0] })
};
function mixPose(a, b, t) {
  const o = {}; for (const k in a) o[k] = Array.isArray(a[k]) ? V.lerp(a[k], b[k], t) : a[k] + (b[k] - a[k]) * t; return o;
}

class Scene {
  constructor(cv, focusEl) {
    this.cv = cv; this.focusEl = focusEl; const e = this.e = new Engine(cv);
    this.m = {
      sphere: e.mesh(Geo.sphere(28, 18)), small: e.mesh(Geo.sphere(14, 9)), box: e.mesh(Geo.box()), plane: e.mesh(Geo.plane()), quad: e.mesh(Geo.quad()),
      limb: e.mesh(Geo.lathe([[.0, -.02], [.85, .0], [1.0, .08], [1.05, .3], [.92, .65], [.74, .95], [.6, 1.0], [0, 1.02]], 16)),
      sleeve: e.mesh(Geo.lathe([[.86, 0], [1, .25], [1.12, 1], [1.02, .98], [.8, .7]], 18)),
      torso: e.mesh(Geo.lathe([[.150, 0], [.158, .1], [.166, .24], [.182, .37], [.186, .44], [.170, .5], [.125, .555], [.075, .575], [.07, .57]], 36, 1.12, .74)),
      pelvis: e.mesh(Geo.lathe([[0, -.13], [.12, -.12], [.165, -.05], [.163, .04], [.155, .09]], 28, 1.1, .8)),
      cyl: e.mesh(Geo.lathe([[1, 0], [1, 1]], 18)), rim: e.mesh(Geo.torus(.225, .011, 40, 8)), hair: e.mesh(Geo.lathe([[1.0, -.05], [1.03, .2], [.93, .5], [.66, .82], [.3, 1.0], [0, 1.04]], 24))
    };
    this.t = { floor: e.tex(floorTex()), ball: e.tex(ballTex()), ok: e.tex(markTex(true)), no: e.tex(markTex(false)) };
    this.jc = cv2(1024, 512)[0]; this.t.jersey = e.tex(this.jc);
    this.lc = cv2(LEDW, 96)[0]; this.t.led = e.tex(ledTex('ΠΑΡΚΕ', '#0b4a5a', this.lc), null, true); this.pc = cv2(512, 256)[0]; this.t.pop = e.tex(this.pc);
    this.buildNet(); this.buildCrowd();
    this.look = { color: '#c8323c', number: '7', name: '', team: '', skin: '#c98d64', hair: 'short' }; this.setLook(this.look);
    this.pos = [0, 7.6]; this.yaw = Math.PI; this.y = 0; this.pose = POSE.dribble; this.ball = { p: [0, 1, 7], mode: 'dribble', v: [0, 0, 0], rot: 0, s: 1 };
    this.act = null; this.time = 0; this.on = true; this.excite = 0; this.net = { t: 9, k: 0 }; this.rimShake = 0; this.pops = []; this.conf = []; this.shots = []; this.view = 'home'; this.cam = { p: [0, 2, 7], l: [0, 1.2, 0], f: 40 }; this.camSnap = true; this.lastAct = 0; this.ledT = 0;
    this.fps = 60; this.scale = Math.min(window.devicePixelRatio || 1, 2); this.saver = false; this.slow = 0; this.resize();
    addEventListener('resize', () => { this.resize(); this.camSnap = true; });
    this.last = 0; const loop = ts => { requestAnimationFrame(loop); this.tick(ts); }; requestAnimationFrame(loop);
  }
  resize() { this.cv.width = Math.round(innerWidth * this.scale); this.cv.height = Math.round(innerHeight * this.scale); }
  setLook(l) { this.look = Object.assign({}, this.look, l); this.e.tex(jerseyTex(this.look, this.jc), this.t.jersey); }
  led(text, bg) { this.e.tex(ledTex(text, bg || '#0b4a5a', this.lc), this.t.led, true); this.ledT = bg ? 2.6 : 0; }
  buildNet() {
    const R = 8, S = 24; this.nr = R; this.ns = S; const g = { p: [], n: [], u: [], i: [] };
    for (let j = 0; j <= R; j++) for (let k = 0; k <= S; k++) { const t = k / S * Math.PI * 2; g.p.push(0, 0, 0); g.n.push(Math.cos(t), 0, Math.sin(t)); g.u.push(k / S, 1 - j / R); }
    for (let j = 0; j < R; j++) for (let k = 0; k < S; k++) { const a = j * (S + 1) + k; g.i.push(a, a + 1, a + S + 1, a + 1, a + S + 2, a + S + 1); }
    this.netA = new Float32Array(g.p.length); this.m.net = this.e.mesh(g, true); this.t.net = this.e.tex(netTex());
  }
  updNet(dt) {
    const n = this.net; n.t += dt; const pass = n.t / .28, flick = n.t > .2 ? Math.exp(-(n.t - .2) * 4.5) * Math.sin((n.t - .2) * 17) * n.k : 0, a = this.netA; let q = 0;
    for (let j = 0; j <= this.nr; j++) {
      const v = j / this.nr; let r = .225 - .1 * Math.pow(v, .75); if (n.t < .6) r += n.k * .05 * Math.exp(-Math.pow((v - pass) * 3.4, 2)); r += flick * v * .035;
      const y = -.44 * v + flick * .17 * v * v, sw = Math.sin(this.time * 1.3) * .006 * v + (this.rimShake > 0 ? Math.sin(this.time * 40) * this.rimShake * .03 * v : 0);
      for (let k = 0; k <= this.ns; k++) { const t = k / this.ns * Math.PI * 2; a[q++] = Math.cos(t) * r + sw; a[q++] = y; a[q++] = Math.sin(t) * r; }
    }
    this.e.setPos(this.m.net, a);
  }
  buildCrowd() {
    const g = { p: [], n: [], u: [], i: [] };
    const merge = (h, s, y, z, id) => { const o = g.p.length / 3; for (let i = 0; i < h.p.length; i += 3) { g.p.push(h.p[i] * s[0], h.p[i + 1] * s[1] + y, h.p[i + 2] * s[2] + z); const n = V.norm([h.n[i] / s[0], h.n[i + 1] / s[1], h.n[i + 2] / s[2]]); g.n.push(...n); g.u.push(0, id); } h.i.forEach(k => g.i.push(k + o)); };
    merge(Geo.sphere(8, 5), [.21, .33, .15], .3, 0, 0); merge(Geo.sphere(8, 5), [.105, .13, .115], .74, 0, 2); merge(Geo.sphere(7, 4), [.115, .11, .115], .79, -.025, 1);
    const cols = ['#e9e2d2', '#c8433f', '#e2a43b', '#2d7f91', '#47596a', '#7a3b52', '#d8d3c8', '#2f3f52'].map(hex), I = [];
    const add = (x, y, z, r) => { if (Math.random() < .1) return; const c = cols[Math.random() * cols.length | 0]; I.push(x + rnd(-.07, .07), y, z, r, c[0], c[1], c[2], Math.random()); };
    this.steps = [];
    for (let j = 0; j < 8; j++) {
      const y = .55 + j * .5, d = j * .8;
      for (let x = -11.5; x <= 11.5; x += .62) add(x, y, -6 - d, 0);
      for (let z = -4.5; z <= 14; z += .62) { add(-11.3 - d, y, z, Math.PI / 2); add(11.3 + d, y, z, -Math.PI / 2); }
      this.steps.push(M.ts([0, y / 2 - .12, -6 - d], [38, y, .8]), M.ts([-11.3 - d, y / 2 - .12, 5], [.8, y, 21]), M.ts([11.3 + d, y / 2 - .12, 5], [.8, y, 21]));
    }
    this.e.crowd(g, I);
  }

  // ---------- Κινήσεις
  spotFor(pts) {
    if (pts === 1) return [0, 4.4];
    const a = rnd(-.95, .95), r = pts === 3 ? rnd(7.0, 7.4) : rnd(2.6, 5.4); return [Math.sin(a) * r, Math.cos(a) * r];
  }
  run(a, to, sp) { const d = Math.hypot(to[0] - this.pos[0], to[1] - this.pos[1]); a.from = this.pos.slice(); a.to = to; a.mv = d < .15 ? .01 : clamp(d / (sp || 9), .25, .8); return a.mv; }
  face(x, z) { return Math.atan2(x - this.pos[0], z - this.pos[1]); }
  play(type, o = {}) {
    if (!this.on && type !== 'in' && type !== 'team' && type !== 'opp') this.on = true;
    const A = { type, t: 0, keys: [], fx: [], jump: null, pose0: this.pose, yaw0: this.yaw, yawT: null }, B = this.ball, K = (t, p) => A.keys.push([t, p]), F = (t, f) => A.fx.push([t, f]);
    const arc = (b, T, h) => () => { B.mode = 'arc'; B.a = B.p.slice(); B.b = b; B.T = T; B.t = 0; B.h = h; }, free = v => () => { B.mode = 'free'; B.v = v; };
    const hold = () => { B.mode = 'hold'; }, back = t => { F(t, () => { B.mode = 'arc'; B.a = B.p.slice(); B.b = null; B.T = .42; B.t = 0; B.h = .5; }); F(t + .42, () => { B.mode = 'dribble'; }); A.dur = t + .45; };
    const fwd = (r, y) => { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); return [this.pos[0] + s * r, y, this.pos[1] + c * r]; };
    B.s = 1;
    if (type === 'shot') {
      const { pts, made } = o, sp = o.at || this.spotFor(pts), m = this.run(A, sp), dist = Math.hypot(sp[0], sp[1]);
      const c = dist > 1 ? 1 : 1 / Math.max(dist, .3); if (dist < .7) A.to = [sp[0] * c || .5, Math.max(sp[1], .6)];
      A.yawT = () => this.face(0, 0); hold();
      K(m, POSE.gather); K(m + .16, POSE.gather); K(m + .42, POSE.set); K(m + .55, POSE.follow); K(m + 1.05, POSE.follow);
      A.jump = [m + .22, .7, pts === 1 ? .1 : .42]; const R = m + .54, T = .6 + dist * .055, H = R + T, side = Math.random() < .5 ? -1 : 1;
      F(m + .12, () => { A.camHoop = true; });
      if (made) {
        F(R, arc([0, 3.1, 0], T, 1.0 + dist * .13));
        F(H, () => { B.mode = 'free'; B.v = [0, -2.2, .15]; B.p = [0, 3.08, 0]; this.net.t = 0; this.net.k = 1; this.excite = Math.min(1, .45 + pts * .2); this.pop('+' + pts, '#3fe09b'); this.sparks(pts * 14); this.led(['ΒΟΛΗ ΜΕΣΑ', 'ΔΙΠΟΝΤΟ', 'ΤΡΙΠΟΝΤΟ'][pts - 1], pts === 3 ? '#e2632a' : '#168a5d'); });
        K(H + .15, pts === 1 ? POSE.stand : POSE.fist); K(H + .4, pts === 3 ? POSE.fist2 : pts === 1 ? POSE.stand : POSE.fist); K(H + .85, pts === 3 ? POSE.fist2 : POSE.fist); K(H + 1.25, POSE.dribble); back(H + .95);
      } else {
        const hit = [side * .235, 3.14, rnd(-.05, .2)];
        F(R, arc(hit, T, 1.0 + dist * .13));
        F(H, () => { this.rimShake = 1; B.mode = 'free'; B.v = [side * rnd(.9, 1.6), 2.6, rnd(.6, 1.4)]; this.led('ΑΣΤΟΧΟ', '#8f2f2b'); });
        K(H + .2, POSE.headh); K(H + .7, POSE.headh); K(H + 1.1, POSE.dribble); back(H + 1.0);
      }
    } else if (type === 'or' || type === 'dr') {
      const s = Math.random() < .5 ? -1 : 1, sp = type === 'or' ? [s * .9, 1.5] : [s * 1.1, 1.7], m = this.run(A, sp, 11); A.yawT = () => type === 'or' ? this.face(0, 0) : this.yawA; this.yawA = Math.atan2(s * .5, 1);
      B.p = [s * .1, 3.2, .1]; B.mode = 'free'; B.v = [0, 0, 0]; const cf = Math.max(m, .3);
      F(0, () => { B.mode = 'arc'; B.a = B.p.slice(); B.b = null; B.T = cf + .34; B.t = 0; B.h = .8; this.rimShake = .7; });
      K(m, POSE.gather); K(cf + .08, POSE.gather); K(cf + .28, POSE.reach); K(cf + .42, POSE.reach); K(cf + .75, POSE.chin); K(cf + 1.0, POSE.chin); K(cf + 1.3, POSE.dribble);
      A.jump = [cf + .1, .62, .5]; F(cf + .34, () => { hold(); this.excite = .35; this.pop(type === 'or' ? 'Επιθετικό' : 'Αμυντικό', '#ffd37a'); this.led('ΡΙΜΠΑΟΥΝΤ', '#0f6f86'); }); F(cf + 1.2, () => { B.mode = 'dribble'; }); A.dur = cf + 1.35; A.camHoop = true;
    } else if (type === 'as') {
      const m = this.run(A, [rnd(-3.5, 3.5), rnd(5.6, 7)], 10); A.yawT = () => this.face(0, 0); hold(); K(m, POSE.gather); K(m + .15, POSE.chin); K(m + .3, POSE.pass); K(m + .8, POSE.pass); A.camHoop = true;
      F(m + .28, arc([.8, 3.0, .9], .5, .5)); F(m + .78, arc([0, 3.1, 0], .4, .5)); const H = m + 1.18;
      F(H, () => { B.mode = 'free'; B.v = [0, -2.2, .1]; this.net.t = 0; this.net.k = 1; this.excite = .7; this.pop('Ασίστ', '#ffd37a'); this.sparks(16); this.led('ΑΣΙΣΤ', '#0f6f86'); });
      K(H + .15, POSE.fist2); K(H + .7, POSE.fist2); K(H + 1.1, POSE.dribble); back(H + .85);
    } else if (type === 'st') {
      const m = this.run(A, [rnd(-1.5, 1.5), 6.5], 10); A.yawT = () => 0.3; A.camFront = true; const s = 1;
      F(0, () => { const q = [A.to[0] + 2.2 * s, .9, A.to[1] + 1.7]; B.mode = 'arc'; B.p = q; B.a = q; B.b = null; B.T = m + .42; B.t = 0; B.h = -.35; });
      K(m, POSE.crouch); K(m + .22, POSE.crouch); K(m + .4, POSE.lunge); K(m + .58, POSE.lunge); K(m + .85, POSE.chin); K(m + 1.1, POSE.fist); K(m + 1.45, POSE.dribble);
      F(m + .42, () => { hold(); this.excite = .5; this.pop('Κλέψιμο', '#3fe09b'); this.led('ΚΛΕΨΙΜΟ', '#168a5d'); }); F(m + 1.35, () => { B.mode = 'dribble'; }); A.dur = m + 1.5;
    } else if (type === 'bl') {
      const m = this.run(A, [rnd(-.8, .8), 1.7], 11); A.yawT = () => 0; A.camFront = true;
      F(0, () => { const q = [A.to[0] + .2, 1.5, A.to[1] + 2.4]; B.p = q; B.mode = 'park'; }); const c = m + .52;
      F(m + .2, () => { const w = [A.to[0] - .16, 2.78, A.to[1] + .3]; arc(w, .32, .25)(); });
      K(m, POSE.swat0); K(m + .16, POSE.swat0); K(m + .42, POSE.swat); K(c, POSE.swat); K(c + .12, POSE.swatEnd); K(c + .4, POSE.fist); K(c + .9, POSE.fist2); K(c + 1.25, POSE.dribble); A.jump = [m + .2, .68, .52];
      F(c, () => { B.mode = 'free'; B.v = [3.4, 1.6, 4.2]; this.excite = .9; this.pop('Κόψιμο', '#3fe09b'); this.sparks(24, B.p); this.led('ΤΑΠΑ', '#e2632a'); }); back(c + 1.0);
    } else if (type === 'to') {
      const m = this.run(A, this.pos.slice()); A.camFront = false; const s = Math.random() < .5 ? -1 : 1; K(m + .1, POSE.dribble); K(m + .3, POSE.lunge); K(m + .6, POSE.arms); K(m + .95, POSE.headh); K(m + 1.5, POSE.headh); K(m + 1.8, POSE.dribble);
      F(m + .12, () => { const c = Math.cos(this.yaw), n = Math.sin(this.yaw); B.mode = 'free'; B.v = [n * 1.6 + c * s * 3, 1.4, c * 1.6 - n * s * 3]; this.pop('Λάθος', '#ff6a55'); this.led('ΛΑΘΟΣ', '#8f2f2b'); }); back(m + 1.4);
    } else if (type === 'pf') {
      const m = this.run(A, this.pos.slice()); A.yawT = () => 0; A.camFront = true; free([0, 0, 0])(); B.p = fwd(.6, .5); F(0, free([.6, 1, .8])); K(.12, POSE.arms); K(.4, POSE.handup); K(1.15, POSE.handup); K(1.55, POSE.dribble); F(.3, () => { this.pop('Φάουλ', '#ff6a55'); this.led('ΦΑΟΥΛ', '#8f2f2b'); }); back(1.15);
    } else if (type === 'fd') {
      this.run(A, [this.pos[0] * .7, Math.max(this.pos[1] * .8, 2.5)]); A.yawT = () => 0; A.camFront = true; const m = A.mv; hold(); K(m, POSE.chin); K(m + .22, POSE.fallb); K(m + .6, POSE.fallb); K(m + .95, POSE.crouch); K(m + 1.2, POSE.clapA); K(m + 1.32, POSE.clapB); K(m + 1.44, POSE.clapA); K(m + 1.56, POSE.clapB); K(m + 1.85, POSE.dribble); A.jump = [m + .02, .3, .1];
      F(m + .1, free([1, 2.4, 1.6])); F(m + .15, () => { this.excite = .4; this.pop('Κέρδισε φάουλ', '#3fe09b'); this.led('ΦΑΟΥΛ', '#168a5d'); }); back(m + 1.55);
    } else if (type === 'out') {
      this.run(A, [8.9, 5.2], 6); A.yawT = () => -Math.PI / 2; B.mode = 'free'; B.v = [-1.2, 1.5, -1]; K(A.mv, POSE.clapA); A.dur = A.mv + .2; F(A.dur - .02, () => { this.on = false; }); this.led('ΑΛΛΑΓΗ', '#0f6f86');
    } else if (type === 'in') {
      this.on = true; this.run(A, [0, 7.2], 7); K(A.mv, POSE.dribble); A.dur = A.mv + .1; hold(); F(A.dur - .02, () => { B.mode = 'dribble'; }); this.led('ΑΛΛΑΓΗ', '#0f6f86'); this.excite = .4;
    } else if (type === 'team' || type === 'opp') {
      const c = type === 'team'; this.led((c ? 'ΚΑΛΑΘΙ ' : 'ΚΑΛΑΘΙ ΑΝΤΙΠΑΛΟΥ ') + '+' + o.pts, c ? '#168a5d' : '#8f2f2b'); if (c) this.excite = .5; this.lastAct = this.time; return;
    }
    A.fx.sort((x, y) => x[0] - y[0]); this.act = A; this.lastAct = this.time; this.slow = 0;
  }
  celebrate(text) { setTimeout(() => { this.led(text, '#fff3d6'); this.ledT = 4; this.excite = 1.2; const c = ['#ffd37a', '#3fe09b', '#ff6a55', '#fffaf0', '#38b6d2'].map(hex); for (let i = 0; i < 170; i++) this.conf.push({ p: [rnd(-4, 4), rnd(4.5, 8), rnd(-1.5, 5)], v: [rnd(-.6, .6), rnd(-1.6, -.6), rnd(-.4, .4)], c: c[i % 5], s: rnd(.05, .1), l: rnd(3, 5), f: rnd(0, 6) }); }, 1500); }
  sparks(n, at) { const o = at || [0, 2.6, 0]; for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), r = rnd(.6, 2.4); this.conf.push({ p: o.slice(), v: [Math.cos(a) * r, rnd(0, 2.6), Math.sin(a) * r], c: i % 3 ? [1, .83, .48] : [1, .98, .92], s: rnd(.03, .06), l: rnd(.4, .9), g: 5, f: 0 }); } }
  pop(text, col) {
    const g = this.pc.getContext('2d'); g.clearRect(0, 0, 512, 256); g.textAlign = 'center'; g.textBaseline = 'middle'; const big = text.length < 3; g.font = `900 ${big ? 200 : 92}px ${FONT}`; g.lineJoin = 'round'; g.lineWidth = big ? 30 : 20; g.strokeStyle = '#08262f'; g.strokeText(text, 256, 136, 470); g.fillStyle = col; g.fillText(text, 256, 136, 470);
    this.e.tex(this.pc, this.t.pop); this.pops = [{ t: 0, big }];
  }
  // Σημείο του παρκέ κάτω από το δάχτυλο
  pick(px, py) {
    const c = this.cr; if (!c) return null; const nx = px / innerWidth * 2 - 1, ny = 1 - py / innerHeight * 2;
    const d = V.add(V.add(V.mul(c.x, (nx - c.sx) / c.px), V.mul(c.y, (ny - c.sy) / c.py)), V.mul(c.z, -1)); if (d[1] > -.01) return null;
    const t = -c.e[1] / d[1], x = c.e[0] + d[0] * t, z = c.e[2] + d[2] * t; if (Math.abs(x) > 7.9 || z < BASE - .4 || z > HALF + .6) return null; return [clamp(x, -7.45, 7.45), clamp(z, BASE + .1, HALF)];
  }

  // ---------- Καρέ
  tick(ts) {
    if (document.hidden) { this.last = ts; return; }
    const idle = this.time - this.lastAct, moving = this.act || this.conf.length || this.ledT > 0;
    const want = moving ? 60 : this.saver ? 4 : idle > 40 ? 20 : 30; if (ts - this.last < 1000 / want - 4) return;
    let dt = (ts - this.last) / 1000; this.last = ts; if (dt > .034 && moving) { if (dt < .3 && ++this.slow > 45 && this.scale > 1) { this.scale = Math.max(1, this.scale - .35); this.slow = 0; this.resize(); } } dt = Math.min(dt, this.saver && !moving ? .25 : .05);
    this.step(dt); this.draw();
  }
  step(dt) {
    this.time += dt; const T = this.time, A = this.act, B = this.ball; let pose, run = 0;
    this.excite *= Math.exp(-dt * .9); this.rimShake = Math.max(0, this.rimShake - dt * 1.8); if (this.ledT > 0 && (this.ledT -= dt) <= 0) this.led('ΠΑΡΚΕ');
    this.y = 0; const by = this.dribY();
    const idle = this.view === 'home' ? this.homePose() : this.on ? Object.assign({}, POSE.dribble, { hr: [-.37, Math.max(by + .13, .86), .36], hip: .8 + Math.sin(T * 8.4) * .012 }) : (T % 6 < 1.6 ? mixPose(POSE.clapA, POSE.clapB, .5 + .5 * Math.sin(T * 14)) : mixPose(POSE.proud, POSE.stand, .5 + .5 * Math.sin(T)));
    let yawT = this.view === 'home' ? Math.sin(T * .5) * .5 : this.on ? this.face(0, 0) : -Math.PI / 2;
    if (A) {
      A.t += dt; const t = A.t;
      if (A.to) { const u = clamp(t / A.mv, 0, 1), s = A.mv > .3 ? smooth(u) : u; const o = this.pos.slice(); this.pos = [A.from[0] + (A.to[0] - A.from[0]) * s, A.from[1] + (A.to[1] - A.from[1]) * s]; if (u < 1 && Math.hypot(A.to[0] - A.from[0], A.to[1] - A.from[1]) > .3) { run = 1; yawT = Math.atan2(A.to[0] - A.from[0], A.to[1] - A.from[1]); } }
      if (!run && A.yawT) yawT = A.yawT();
      let a = [0, A.pose0], b = null; for (const k of A.keys) { if (k[0] <= t) a = k; else { b = k; break; } }
      let pa = a[1]; if (a[1] === POSE.dribble && t > a[0]) pa = idle;
      pose = b ? mixPose(pa, b[1] === POSE.dribble ? idle : b[1], smooth((t - a[0]) / (b[0] - a[0]))) : (pa === POSE.dribble ? idle : pa);
      if (A.jump) { const u = (t - A.jump[0]) / A.jump[1]; if (u > 0 && u < 1) this.y = 4 * A.jump[2] * u * (1 - u); }
      while (A.fx.length && A.fx[0][0] <= t) A.fx.shift()[1]();
      if (t >= (A.dur || 2)) { this.act = null; if (this.on && B.mode !== 'dribble') B.mode = 'dribble'; }
    } else pose = idle;
    if (run) { const f = this.time * 15, s = Math.sin(f), c = Math.cos(f); pose = Object.assign({}, pose, { hip: .88 + Math.abs(c) * .04, lean: .3, fr: [-.1, Math.max(0, c) * .3, s * .42], fl: [.1, Math.max(0, -c) * .3, -s * .42] }); if (B.mode !== 'hold') { pose.hr = [-.3, 1.1 - s * .1, -s * .32]; pose.hl = [.3, 1.1 + s * .1, s * .32]; } }
    this.pose = A || !this.smoothP ? pose : mixPose(this.pose, pose, 1 - Math.exp(-dt * 14)); this.smoothP = true;
    let dy = (yawT - this.yaw) % (Math.PI * 2); if (dy > Math.PI) dy -= Math.PI * 2; if (dy < -Math.PI) dy += Math.PI * 2; this.yaw += dy * (1 - Math.exp(-dt * 13));
    this.body(); this.moveBall(dt);
    this.updNet(dt); for (const p of this.pops) p.t += dt; this.pops = this.pops.filter(p => p.t < 1.5);
    for (const c of this.conf) { c.l -= dt; c.v[1] -= (c.g || .3) * dt; c.p = V.add(c.p, V.mul(c.v, dt)); if (!c.g) c.p[0] += Math.sin(this.time * 3 + c.f) * dt * .5; } this.conf = this.conf.filter(c => c.l > 0 && c.p[1] > 0);
    this.camera(dt);
  }
  homePose() { const T = this.time; return Object.assign({}, POSE.proud, { hip: .95 + Math.sin(T * 1.8) * .006, hl: [.33, 1.0 + Math.sin(T * 1.8) * .01, .07], hr: [-.42, 1.32 + Math.sin(T * 1.8) * .012, .34], hd: Math.sin(T * .7) * .05 }); }
  dribY() { const u = (this.time * 1.35) % 1; return BR + .72 * (1 - Math.pow(2 * u - 1, 2)); }
  W(p) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw); return [this.pos[0] + c * p[0] + s * p[2], p[1] + this.y, this.pos[1] - s * p[0] + c * p[2]]; }
  moveBall(dt) {
    const B = this.ball, J = this.J; let tgt = null; const old = B.p; B.s += ((this.on || B.mode === 'free' ? 1 : 0) - B.s) * (1 - Math.exp(-dt * 8));
    const hand = () => V.add(V.mul(V.add(J.hr, J.hl), .5), V.mul(J.f, .06));
    if (this.view === 'home') tgt = V.add(J.hr, [0, .15, 0]);
    else if (B.mode === 'dribble') tgt = this.W([-.37, this.dribY(), .38]);
    else if (B.mode === 'hold') tgt = hand();
    else if (B.mode === 'arc') { B.t += dt; const u = clamp(B.t / B.T, 0, 1), b = B.b || hand(); B.p = V.lerp(B.a, b, u); B.p[1] += 4 * B.h * u * (1 - u); B.p[1] = Math.max(B.p[1], BR); }
    else if (B.mode === 'free') { B.v[1] -= 9.8 * dt; B.p = V.add(B.p, V.mul(B.v, dt)); if (B.p[1] < BR) { B.p[1] = BR; B.v[1] = Math.abs(B.v[1]) * .66; if (B.v[1] < .5) B.v[1] = 0; B.v[0] *= .92; B.v[2] *= .92; } if (B.p[2] < -4.4) B.v[2] = Math.abs(B.v[2]); }
    if (tgt) B.p = V.lerp(B.p, tgt, 1 - Math.exp(-dt * 30));
    const d = V.sub(B.p, old); B.rot += Math.min(V.len(d), .3) * 5 + (B.mode === 'arc' ? dt * 4 : 0);
  }
  ik(a, b, l1, l2, pole) {
    const d = V.sub(b, a), D = V.len(d), L = clamp(D, .08, l1 + l2 - .002), n = V.norm(d), c = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1);
    const q = V.norm(V.sub(pole, V.mul(n, V.dot(pole, n)))); return [V.add(V.add(a, V.mul(n, l1 * c)), V.mul(q, l1 * Math.sqrt(1 - c * c))), V.add(a, V.mul(n, L))];
  }
  body() {
    const p = this.pose, w = q => this.W(q), root = M.mul(M.t(this.pos[0], this.y, this.pos[1]), M.ry(this.yaw)), dir = q => V.sub(w(q), w([0, 0, 0]));
    const hipM = M.mul(root, M.t(0, p.hip, 0)), tor = M.mul(M.mul(hipM, M.rx(p.lean)), M.ry(p.tw)), J = this.J = { hipM: M.mul(hipM, M.rx(p.lean * .35)), tor, f: dir([0, 0, 1]) };
    J.head = M.mul(M.mul(tor, M.t(0, .585, .005)), M.rx(p.hd));
    for (const [k, s] of [['r', -1], ['l', 1]]) {
      const sh = M.pt(tor, [s * .205, .475, 0]), [el, ha] = this.ik(sh, w(p['h' + k]), .3, .29, dir([s * .55, -.8, -.45]));
      J['s' + k] = sh; J['e' + k] = el; J['h' + k] = ha;
      const h = M.pt(J.hipM, [s * .095, -.03, 0]), f = p['f' + k], [kn, an] = this.ik(h, w([f[0], f[1] + .1, f[2]]), .45, .45, dir([s * .18, .1, 1]));
      J['p' + k] = h; J['k' + k] = kn; J['a' + k] = an;
    }
  }
  camera(dt) {
    const A = this.act, x = this.pos[0], z = this.pos[1], h = V.norm([x, 0, z || .01]), side = [h[2], 0, -h[0]]; let p, l, f;
    const r = this.focusEl.getBoundingClientRect(), asp = r.width / Math.max(r.height, 1);
    if (this.view === 'home') { p = [Math.sin(this.time * .17) * .5 + .3, 1.5, z + 3.5]; l = [x, 1.08, z]; f = 38; if (asp < .8) f = 46; }
    else if (this.view === 'chart' || this.view === 'pick') { const wv = 16.4, hv = 15, F = 34, D = Math.max(hv / 2, wv / 2 / asp) / Math.tan(F * Math.PI / 360); p = [0, D * .97, 5.0 + D * .16]; l = [0, 0, 4.9]; f = F; }
    else if (!this.on && !A) { p = [4.6, 1.9, 7.4]; l = [8.6, 1.15, 5.1]; f = 42; }
    else if (A && A.camHoop) { const a = A.to || [x, z], d = Math.max(Math.hypot(a[0], a[1]), 2.4), n = V.norm([a[0], 0, a[1] || .01]), sd = [n[2], 0, -n[0]]; p = V.add(V.add(V.mul(n, d + 3.1), V.mul(sd, 1.5)), [0, 1.75, 0]); p[2] = Math.max(p[2], 1.6); l = V.add(V.mul(n, d * .38), [0, 2.05, 0]); f = 47; }
    else if (A && A.camFront) { const a = A.to || [x, z]; p = [a[0] + 1.7, 1.6, a[1] + 4.3]; l = [a[0] + .2, 1.45, a[1]]; f = 45; }
    else { p = V.add(V.add([x, 1.85, z], V.mul(h, 3.4)), V.mul(side, 1.25)); l = V.add([x, 1.5, z], V.mul(h, -1.6)); f = 45; }
    if (asp < 1 && this.view !== 'chart' && this.view !== 'pick' && this.view !== 'home') f = clamp(f / asp ** .5, f, 62);
    const c = this.cam, k = this.camSnap ? 1 : 1 - Math.exp(-dt * (this.view === 'play' ? 5.5 : 4.2)); this.camSnap = false; c.p = V.lerp(c.p, p, k); c.l = V.lerp(c.l, l, k); c.f += (f - c.f) * k; c.r = r;
  }
  draw() {
    const e = this.e, m = this.m, J = this.J, t = this.t, L = this.look, add = (a, b, c) => e.add(a, b, c);
    const skin = { c: hex(L.skin), spec: .25 }, jer = { c: [1, 1, 1], tex: t.jersey, spec: .12 }, sh = { c: hex(L.color), spec: .1 }, shoe = { c: [.96, .95, .92], spec: .5 }, sole = { c: hex(lum(L.color) > .75 ? '#1d5666' : L.color), spec: .4 }, hair = { c: [.09, .065, .055], spec: .35 }, white = { c: [.97, .95, .9], spec: .2 };
    const top = this.view === 'chart' || this.view === 'pick';
    if (!top) { // Παίκτης
    add(m.torso, J.tor, jer); add(m.pelvis, J.hipM, sh); add(m.limb, M.mul(J.tor, M.mul(M.t(0, .53, 0), M.s(.062, .13, .062))), skin);
    const H = (p, s) => M.mul(J.head, M.ts(p, s));
    add(m.sphere, H([0, .155, .012], [.098, .132, .116]), skin); add(m.sphere, H([0, .085, .035], [.07, .062, .075]), skin);
    for (const s of [-1, 1]) { add(m.small, H([s * .097, .14, .005], [.016, .03, .02]), skin); add(m.small, H([s * .036, .163, .113], [.0135, .016, .009]), { c: [.05, .04, .04], spec: .9, ns: 1 }); add(m.box, H([s * .037, .192, .117], [.034, .007, .01]), hair); }
    add(m.small, H([0, .13, .125], [.015, .021, .017]), skin); add(m.small, H([0, .088, .106], [.026, .0055, .008]), { c: [.36, .13, .12], ns: 1 });
    if (L.hair !== 'none') { add(m.hair, H([0, .185, -.006], [.106, .108, .12]), hair); add(m.sphere, H([0, .17, -.035], [.103, .115, .1]), hair); }
    if (L.hair === 'tail') { const a = M.pt(J.head, [0, .21, -.12]), sw = Math.sin(this.time * 8.4) * .02, b = M.pt(J.head, [sw, .02, -.23]); add(m.small, M.ts(a, [.035, .035, .035]), sole); add(m.limb, M.limb(a, b, .04), hair); }
    add(m.cyl, H([0, .195, .002], [.1075, .024, .1215]), white);
    for (const k of ['r', 'l']) {
      add(m.small, M.ts(J['s' + k], [.066, .062, .064]), skin); add(m.limb, M.limb(J['s' + k], J['e' + k], .052), skin); add(m.small, M.ts(J['e' + k], [.0345, .0345, .0345]), skin); add(m.limb, M.limb(J['e' + k], J['h' + k], .043), skin);
      const fd = V.norm(V.sub(J['h' + k], J['e' + k])), a = J['h' + k]; add(m.limb, M.limb(V.add(a, V.mul(fd, -.03)), V.add(a, V.mul(fd, .13)), .045, .028), skin); if (k === 'r') add(m.cyl, M.limb(V.add(a, V.mul(fd, -.075)), V.add(a, V.mul(fd, -.03)), .036), white);
      const p = J['p' + k], q = J['k' + k], n = J['a' + k]; add(m.limb, M.limb(p, q, .084), skin); add(m.sleeve, M.limb(p, V.lerp(p, q, .82), .108), sh); add(m.small, M.ts(q, [.053, .056, .055]), skin); add(m.limb, M.limb(q, n, .058), skin); add(m.cyl, M.limb(V.lerp(q, n, .62), n, .049), white);
      const R = M.mul(M.t(n[0], n[1], n[2]), M.mul(M.ry(this.yaw), M.rx(this.y > .04 ? .55 : 0))); add(m.sphere, M.mul(R, M.ts([0, -.035, .055], [.056, .055, .138])), shoe); add(m.sphere, M.mul(R, M.ts([0, -.072, .055], [.061, .024, .146])), sole); add(m.sphere, M.mul(R, M.ts([0, .0, -.005], [.052, .05, .062])), shoe);
    }
    const B = this.ball; if (B.s > .05) { const r = BR * B.s; add(m.sphere, M.mul(M.t(...B.p), M.mul(M.mul(M.ry(this.yaw + .5), M.rx(B.rot)), M.s(r, r, r))), { c: [1, 1, 1], tex: t.ball, spec: .35 }); }
    }
    // Μπασκέτα
    const rs = Math.sin(this.time * 42) * this.rimShake * .02, steel = { c: [.13, .3, .36], spec: .6 }, org = { c: [.93, .32, .1], spec: .6 };
    add(m.rim, M.mul(M.t(0, 3.05, 0), M.rx(rs)), org); add(m.box, M.ts([0, 3.02, -.29], [.16, .05, .16]), org);
    add(m.net, M.t(0, 3.04, 0), { c: [1, 1, 1], tex: t.net, blend: 1, em: .35, nm: 1, ns: 1 });
    add(m.box, M.ts([0, 3.425, -.39], [1.8, 1.05, .03]), { c: [.75, .93, .98], a: .17, spec: 1, ns: 1 });
    const wl = { c: [1, 1, 1], em: .55 }; for (const s of [-1, 1]) { add(m.box, M.ts([s * .9, 3.425, -.385], [.05, 1.1, .05]), wl); add(m.box, M.ts([0, 3.425 + s * .53, -.385], [1.8, .05, .05]), wl); add(m.box, M.ts([s * .295, 3.375, -.37], [.05, .45, .012]), wl); add(m.box, M.ts([0, 3.375 + s * .2, -.37], [.59, .05, .012]), wl); }
    add(m.box, M.ts([0, 2.85, -.42], [1.86, .07, .09]), sole); add(m.limb, M.limb([0, 2.6, -3.1], [0, 3.3, -.42], .1), steel); add(m.limb, M.limb([0, .2, -3.7], [0, 2.75, -3.0], .16), steel); add(m.box, M.ts([0, .32, -3.75], [1.3, .64, 1.5]), sole);
    // Φωτεινές πινακίδες, κερκίδες, προβολείς (μόνο στην αντανάκλαση)
    const sc = this.time * .02, led = u => ({ c: [1, 1, 1], tex: t.led, em: .72, ns: 1, uv: [u, 1, sc, 0] });
    add(m.quad, M.mul(M.t(0, .42, -5.1), M.s(20.4, .8, 1)), led(1.6)); add(m.quad, M.mul(M.mul(M.t(-10.35, .42, 5), M.ry(Math.PI / 2)), M.s(20.2, .8, 1)), led(1.6)); add(m.quad, M.mul(M.mul(M.t(10.35, .42, 5), M.ry(-Math.PI / 2)), M.s(20.2, .8, 1)), led(1.6));
    for (const s of this.steps) add(m.box, s, { c: [.1, .24, .29], ns: 1, nm: 1 });
    for (let i = -2; i <= 2; i++) add(m.box, M.ts([i * 3.2, 10.5, -1.5], [.5, .1, 9]), { c: [1, .97, .88], em: 1, mo: 1, ns: 1 });
    // Σουτ στο γήπεδο
    if (this.view === 'chart' || this.view === 'pick') {
      for (const s of this.shots) { const k = .95; add(m.plane, M.ts([s.x, .02, s.z], [k, 1, k]), { c: [1, 1, 1], tex: s.ok ? t.ok : t.no, blend: 1, em: 1, ns: 1, nm: 1 }); }
      if (this.view === 'chart') this.shots.forEach((s, i) => { if (!s.ok) return; const d = Math.hypot(s.x, s.z), a = 1 + d * .13; for (let j = 1; j < 26; j++) { const u = j / 26, on = (this.time * .7 + i * .13) % 1, b = Math.max(0, 1 - Math.abs(u - on) * 5); e.parts.push(s.x * (1 - u), .1 + 2.95 * u + 4 * a * u * (1 - u), s.z * (1 - u), .12 + b * .16, .16 + b * .84, .5 + b * .5, .36 + b * .5, .75 + b * .25); } });
      if (this.mark) { const k = 1.15 + Math.sin(this.time * 7) * .12; add(m.plane, M.ts([this.mark[0], .03, this.mark[1]], [k, 1, k]), { c: [1, .83, .48], tex: t.ok, blend: 1, em: 1, ns: 1, nm: 1 }); }
    }
    for (const c of this.conf) e.parts.push(...c.p, c.s, ...c.c, Math.min(1, c.l * 2.5));
    // Κάμερα
    const c = this.cam, r = c.r, W = innerWidth, Hh = innerHeight, f = 1 / Math.tan(c.f * Math.PI / 360), px = f * r.height / W, py = f * r.height / Hh, sx = (r.left + r.width / 2) / W * 2 - 1, sy = 1 - (r.top + r.height / 2) / Hh * 2;
    const view = M.look(c.p, c.l, [0, 1, 0]), VP = M.mul(M.persp(px, py, sx, sy, .2, 60), view);
    this.cr = { e: c.p, x: [view[0], view[4], view[8]], y: [view[1], view[5], view[9]], z: [view[2], view[6], view[10]], px, py, sx, sy };
    for (const p of this.pops) { const u = p.t / 1.5, s = (p.big ? 1.5 : 1.55) * (u < .15 ? smooth(u / .15) * 1.15 : 1.15 - .15 * smooth((u - .15) / .12)); const a = this.act && this.act.camFront ? V.add([this.pos[0], 2.35, this.pos[1]], [0, u * .3, 0]) : [0, 3.75 + u * .5, .4]; const q = this.cr; add(m.quad, M.basis(V.mul(q.x, s), V.mul(q.y, s / 2), q.z, a), { c: [1, 1, 1], tex: t.pop, em: .8, blend: 1, a: u > .7 ? (1 - u) / .3 : .999, nd: 1, ns: 1, nm: 1 }); }
    const fl = [{ mesh: m.plane, W: M.ts([0, 0, FL.z0 + FL.z / 2], [FL.x, 1, FL.z]), mat: { c: [1, 1, 1], tex: t.floor, spec: .55, a: this.view === 'chart' || this.view === 'pick' ? .97 : .83 } }];
    const near = this.view === 'chart' || this.view === 'pick' ? [0, 1, 4] : [this.pos[0] * .6, 1, this.pos[1] * .6];
    e.render({ VP, eye: c.p, focus: near, floor: fl, T: this.time, E: this.excite, fog: top ? 0 : 1, px: py * Hh * this.scale / 2 });
  }
}
window.Scene3D = Scene; window.Court = { isThree };
})();
