// Sound: loops for the train, one-shots for wheels, coins and horn. Everything follows the train's place and the slow motion.
'use strict';
const NOTES = [784, 880, 987.8, 1174.7, 1318.5, 1568, 1760], AIR = .20;      // G major pentatonic, so any mix of coins sounds sweet; level of the countryside
class Sound {
  constructor() { this.b = {}; this.vols = {}; this.nt = this.np = this.lp = 0; this.walk = 0; }
  async init() {
    if (this.x) return; const x = this.x = new (window.AudioContext || window.webkitAudioContext)(); if (x.state == 'suspended') x.resume(); this.out = x.createGain(); const c = x.createDynamicsCompressor(); c.threshold.value = -20; c.knee.value = 12; c.ratio.value = 6; c.attack.value = .006; c.release.value = .25; const mk = x.createGain(); mk.gain.value = .55; this.out.connect(c).connect(mk).connect(x.destination); this.bus = {}; for (const k of ['coins', 'train', 'steps', 'nature']) { this.bus[k] = x.createGain(); this.bus[k].gain.value = this.curve(this.vols[k]); this.bus[k].connect(this.out); }
    const wake = () => { if (x.state != 'running') x.resume().catch(() => {}); }; for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, wake, true); document.addEventListener('visibilitychange', () => { document.hidden ? x.suspend() : x.resume().catch(() => {}); });
    await Promise.allSettled(['air', 'roll', 'engine', 'whoosh', 'horn', 'swell', 'collect', 'clack3', ...[0, 1, 2].flatMap(i => ['clack' + i, 'ting' + i, 'plop' + i, 'place' + i]), ...[0, 1, 2, 3, 4, 5, 6].map(i => 'step' + i), ...[0, 1, 2, 3].map(i => 'grass' + i)].map(async k => { this.b[k] = await x.decodeAudioData(bytes(k).buffer); }));
    this.L = {}; for (const k of ['air', 'roll', 'engine', 'whoosh']) { if (!this.b[k]) this.b[k] = x.createBuffer(1, 40000, x.sampleRate); const s = x.createBufferSource(); s.buffer = this.seam(this.b[k]); s.loop = true; const g = x.createGain(), f = x.createBiquadFilter(), p = x.createStereoPanner ? x.createStereoPanner() : x.createGain(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 18000; s.connect(f).connect(g).connect(p).connect(this.bus[k == 'air' ? 'nature' : 'train']); s.start(0, Math.random()); this.L[k] = { s, g: g.gain, f: f.frequency, p: p.pan }; }
    this.set(this.L.air.g, AIR, 1.2); this.ready = true;
  }
  seam(b) { const n = b.length, m = Math.min(4000, n >> 3), cut = 1400, a = b.getChannelData(0), N = n - 2 * cut - m, o = this.x.createBuffer(1, N, b.sampleRate), d = o.getChannelData(0); for (let i = 0; i < N; i++) d[i] = a[cut + i]; for (let i = 0; i < m; i++) { const t = i / m; d[i] = a[cut + i] * Math.sqrt(t) + a[cut + N + i] * Math.sqrt(1 - t); } return o; }
  set(p, v, t = .05) { p && p.setTargetAtTime(v, this.x.currentTime, t); }
  shot(k, g = 1, rate = 1, pan = 0, lp = 0, when = 0) { if (!this.ready || !this.b[k]) return; const x = this.x, s = x.createBufferSource(), to = this.bus[/^(step|grass)/.test(k) ? 'steps' : /^(clack|horn)/.test(k) ? 'train' : 'coins']; s.buffer = this.b[k]; s.playbackRate.value = rate; const v = x.createGain(); v.gain.value = g; let n = s; if (lp) { const f = x.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; n.connect(f); n = f; } n.connect(v); if (x.createStereoPanner) { const p = x.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); v.connect(p).connect(to); } else v.connect(to); s.start(x.currentTime + when); return s; }
  curve(v = 50) { return Math.pow(v / 50, 1.6); }
  volume(k, v) { this.vols[k] = v; if (this.bus) this.set(this.bus[k].gain, this.curve(v), .03); }
  mute(m) { this.muted = m; if (this.x) this.set(this.out.gain, m ? 0 : 1, .05); }
  // train state each frame: ts = time scale, right = listener's right vector
  train(tr, cam, right, ts, dt) {
    if (!this.ready) return; const L = this.L, p = cam.position; if (!tr.on) { this.quiet(); return; }
    const u = U.uTrain.value, nx = clamp(p.x, u.x, u.y), dx = nx - p.x, D = Math.hypot(dx, p.z, p.y - .8), ex = tr.cars[0].x, dE = Math.hypot(ex - p.x, p.z), pan = q => clamp((q * right.x - p.z * right.z) / (Math.abs(q) + 5) * .9, -.9, .9), near = 1 / (1 + Math.pow(D / 11, 1.3)), ne = 1 / (1 + Math.pow(dE / 16, 1.25)), r = Math.max(.30, Math.pow(ts, .28)), ahead = tr.s < 0;
    this.set(L.roll.g, near * .20); this.set(L.roll.f, 250 + 4200 * near * (ts < .6 ? .10 : 1)); this.set(L.roll.p, pan(dx)); this.set(L.roll.s.playbackRate, r, .03);
    this.set(L.engine.g, ne * .20); this.set(L.engine.f, 250 + 3200 * ne * (ts < .6 ? .2 : 1)); this.set(L.engine.p, pan(ex - p.x)); this.set(L.engine.s.playbackRate, r * (ahead ? 1.05 : .95), .03);
    this.set(L.whoosh.g, U.uGust.value * .09 * (ts < .6 ? .4 : 1)); this.set(L.air.g, AIR * (1 - near * .6), .4);
    // wheels over the rail joints
    for (const a of tr.axles) { const x = tr.axleX(a), o = a.px; a.px = x; if (o === undefined || Math.abs(x - o) > 3) continue; for (const j of [-6.55, 5.35, -.6]) if ((o - j) * (x - j) <= 0) { const d = Math.hypot(j - p.x, p.z, p.y); this.shot('clack' + (Math.random() * 4 | 0), (j == -.6 ? .06 : .10) / (1 + d * .20) * (a.big ? 1.25 : 1), (a.big ? .88 : 1) * (.96 + Math.random() * .08) * r, pan(j - p.x), ts < .6 ? 700 : 2600); } }
  }
  // one chime. Notes wait their turn, so a long row of coins plays as a run of notes and never piles up into a crash
  ting(note, g, pan = 0, gap = .075) { if (!this.ready) return 0; const now = this.x.currentTime, at = Math.max(now, this.nt + gap); if (at - now > .6) return 0; this.nt = at; const f = NOTES[clamp(note, 0, NOTES.length - 1)], q = f < 960 ? 0 : f < 1360 ? 1 : 2; this.shot('ting' + q, g * (.88 + Math.random() * .2) * Math.pow(784 / f, .35), f / [784, 1174.7, 1568][q], pan, 0, at - now); return at - now; }
  plop(kind, g, pan = 0, wait = 0) { if (!this.ready) return; const now = this.x.currentTime, at = Math.max(now + wait, this.np + .13); if (at - now > .75) return; this.np = at; this.shot('plop' + (Math.random() * 3 | 0), g, [1.05, .97, 1.18, .88][kind] * (.96 + Math.random() * .08), pan, 0, at - now); }
  // wheel i meets a pile: a ting for the coin, a short run of notes for a stack, then a plop as it comes off the wheel
  squish(col, i, slow) {
    if (!this.ready || i > 2) return; const c = this.cam.position, d = Math.hypot(col.x - c.x, col.z - c.z, c.y), pan = clamp((col.x - c.x) * .25, -.6, .6), far = 1 / (1 + d * .16), base = [2, 1, 3, 0][col.coins[0].kind]; if (i) { if (this.nt < this.x.currentTime) this.ting(base + [0, 2, 4][i], .13 * far, pan); return; }
    const n = Math.min(5, col.coins.length), w = [0, 2, 1, 3, 2, 0, 3, 1][this.walk++ % 8]; for (let k = 0; k < n; k++) this.ting(base + (n > 1 ? k : w), (slow ? .85 : .62) * far * (k ? .6 : 1), pan, k ? .085 : .075); if (!slow) this.plop(col.coins[0].kind, .46 * far, pan, .15);
  }
  off(col) { const c = this.cam.position; this.plop(col.coins[0].kind, .5 / (1 + Math.hypot(col.x - c.x, col.z - c.z, c.y) * .16), 0, .02); }
  quiet() { if (this.ready) { for (const k of ['roll', 'engine', 'whoosh']) this.set(this.L[k].g, 0, .5); this.set(this.L.air.g, AIR, .8); } }
  step(grass, v) { let i; const n = grass ? 4 : 7; do i = Math.random() * n | 0; while (i == this.li); this.li = i; this.foot = -(this.foot || 1); this.shot((grass ? 'grass' : 'step') + i, (grass ? .075 : .095) * v * (.8 + Math.random() * .35), .92 + Math.random() * .16, this.foot * .12, 2200); }
  place(c) { if (!this.ready || this.x.currentTime - this.lp < .05) return; this.lp = this.x.currentTime; this.shot('place' + (Math.random() * 3 | 0), .20, [1.03, .95, 1.16, .88][c.kind] * (.97 + Math.random() * .06), 0, 5000); }
  // a thrown coin landing among the stones
  drop(l, v) { if (l.n != 1) return; const c = this.cam.position, g = v / (1 + l.p.distanceTo(c) * .2); this.plop(l.c.kind, .42 * g); this.ting([4, 3, 5, 2][l.c.kind], .16 * g); }
}
