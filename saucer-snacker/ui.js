'use strict';
// Everything drawn over the game: size, growth bar, words, buttons, menus. One 2D canvas.
const UI = { W: 800, H: 360, u: 1, safe: [0, 0, 0, 0], btns: [], hot: null, focus: -1, t: 0, panel: null };
const INK = '#2b1840', CREAM = '#fff8e6', SUN = '#ffd23f', PINK = '#ff5a7a', MINT = '#6fe07a';
const FONT = '"Lilita One", "Baloo 2", "Arial Rounded MT Bold", system-ui, sans-serif';
let cx;
function txt(s, x, y, size, o = {}) {
  cx.font = `${size}px ${FONT}`; cx.textAlign = o.align || 'center'; cx.textBaseline = 'middle'; cx.lineJoin = 'round';
  if (o.max) { const w = cx.measureText(s).width; if (w > o.max) { size *= o.max / w; cx.font = `${size}px ${FONT}`; } }
  if (o.stroke !== 0) { cx.strokeStyle = o.sc || INK; cx.lineWidth = o.stroke || size * .26; if (o.drop !== 0) cx.strokeText(s, x, y + size * .07); cx.strokeText(s, x, y); }
  cx.fillStyle = o.fill || '#fff'; cx.fillText(s, x, y); return cx.measureText(s).width;
}
function box(x, y, w, h, r, fill, line = 3, sc = INK) { cx.beginPath(); cx.roundRect(x, y, w, h, Math.min(r, h / 2, w / 2)); if (fill) { cx.fillStyle = fill; cx.fill(); } if (line) { cx.lineWidth = line; cx.strokeStyle = sc; cx.stroke(); } }
function button(id, label, x, y, w, h, fill, fn, o = {}) {
  const i = UI.btns.length, down = UI.hot === id, foc = UI.focus === i, d = down ? 3 : 0;
  box(x, y + 4, w, h, 16, INK, 3); box(x, y + d, w, h, 16, fill, 3); cx.fillStyle = 'rgba(255,255,255,.35)'; cx.beginPath(); cx.roundRect(x + 6, y + d + 4, w - 12, h * .28, 8); cx.fill();
  if (foc) box(x - 5, y - 5, w + 10, h + 14, 20, null, 3, '#fff');
  if (o.icon) o.icon(x + w / 2, y + d + h / 2, Math.min(w, h) * .28); else txt(label, x + w / 2, y + d + h / 2 + 1, o.size || h * .46, { fill: o.ink || '#fff', max: w - 18, stroke: o.ink ? 0 : undefined });
  UI.btns.push({ id, x: x - 4, y: y - 4, w: w + 8, h: h + 12, fn });
}
const iconPause = (x, y, r) => { cx.fillStyle = INK; for (const k of [-1, 1]) { cx.beginPath(); cx.roundRect(x + k * r * .55 - r * .28, y - r, r * .56, r * 2, 2); cx.fill(); } };
const iconSound = (x, y, r) => { cx.fillStyle = cx.strokeStyle = INK; cx.beginPath(); cx.moveTo(x - r * 1.1, y - r * .4); cx.lineTo(x - r * .5, y - r * .4); cx.lineTo(x + r * .1, y - r); cx.lineTo(x + r * .1, y + r); cx.lineTo(x - r * .5, y + r * .4); cx.lineTo(x - r * 1.1, y + r * .4); cx.fill(); cx.lineWidth = r * .24; cx.lineCap = 'round'; if (snd.on) { for (const k of [.5, .95]) { cx.beginPath(); cx.arc(x + r * .15, y, r * k, -.8, .8); cx.stroke(); } } else { cx.beginPath(); cx.moveTo(x + r * .5, y - r * .4); cx.lineTo(x + r * 1.2, y + r * .4); cx.moveTo(x + r * 1.2, y - r * .4); cx.lineTo(x + r * .5, y + r * .4); cx.stroke(); } };
// full screen, where the browser has it (iPhone browsers don't)
const FS = document.documentElement, fsOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
const full = { ok: !!(document.fullscreenEnabled || document.webkitFullscreenEnabled), toggle() { if (!full.ok) return; const p = fsOn() ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : (FS.requestFullscreen || FS.webkitRequestFullscreen).call(FS, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => { full.ok = false; }); } };
const iconFull = (x, y, r) => { const a = r * (fsOn() ? .35 : .95), b = r * (fsOn() ? .95 : .35); cx.strokeStyle = INK; cx.lineWidth = r * .3; cx.lineCap = cx.lineJoin = 'round'; cx.beginPath(); for (const i of [-1, 1]) for (const j of [-1, 1]) { cx.moveTo(x + i * b, y + j * a); cx.lineTo(x + i * a, y + j * a); cx.lineTo(x + i * a, y + j * b); } cx.stroke(); };
const fullButton = (x, y) => { if (full.ok) button('full', '', x, y, 44, 40, CREAM, full.toggle, { icon: iconFull }); };
const comma = n => Math.round(n).toLocaleString('en-US');
function sizeText(m) {
  const inch = m / .0254; if (inch < 23.5) return `${Math.max(1, Math.round(inch))} inches`; const ft = m / .3048; if (ft < 5000) return `${ft < 10 ? ft.toFixed(1) : comma(ft < 200 ? ft : Math.round(ft / 10) * 10)} feet`;
  const mi = m / 1609.34, ly = m / 9.461e15, big = n => n < 10 ? n.toFixed(1) : comma(Number(n.toPrecision(3)));
  if (ly >= .5) { for (const [k, w] of [[1e9, ' billion'], [1e6, ' million']]) if (ly >= k) return big(ly / k) + w + ' light-years'; return big(ly) + ' light-years'; }
  for (const [k, w] of [[1e12, ' trillion'], [1e9, ' billion'], [1e6, ' million']]) if (mi >= k) return big(mi / k) + w + ' miles'; return big(mi) + ' miles';
}
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const project = (x, y, z) => { _v.set(x, y, z).project(cam); return [(_v.x + 1) / 2 * UI.W, (1 - _v.y) / 2 * UI.H]; };

function drawUI(ctx, dt) {
  cx = ctx; const { W, H } = UI, [st, sr, sb, sl] = UI.safe, small = Math.min(W, H) < 430, k = clamp(Math.min(W / 760, H / 360), .72, 1.5); UI.t += dt; UI.btns = []; cx.clearRect(0, 0, W, H);
  const play = G.mode === 'play' || G.mode === 'jump';
  // words that pop out of the UFO
  for (const w of toast.words) { w.t += dt; const [x, y] = project(w.x, w.y, w.z), q = w.t / w.life, s = w.size * k * (q < .14 ? backOut(q / .14) : 1), a = q > .72 ? 1 - (q - .72) / .28 : 1; cx.font = `${w.size * k}px ${FONT}`; const hw = cx.measureText(w.txt).width / 2 + 14; cx.save(); cx.globalAlpha = clamp(a); cx.translate(hw * 2 > W ? W / 2 : clamp(x, hw, W - hw), clamp(y - 16 - 46 * easeOut(clamp(q)) * w.up, 62, H - 20)); cx.rotate(w.rot); txt(w.txt, 0, 0, Math.max(1, s), { fill: w.col }); cx.restore(); }
  toast.words = toast.words.filter(w => w.t < w.life).slice(-7);
  if (play) {
    const top = 10 + st, left = 12 + sl, right = W - 12 - sr, slim = W < 620;
    // size, top left
    const s = sizeText(realSize()); txt(s, left + 2, top + 15 * k, 23 * k, { align: 'left', fill: '#fff' }); txt(world.p.name, left + 2, top + 38 * k, 14 * k, { align: 'left', fill: SUN });
    // growth bar, top middle
    const bw = slim ? W - 28 : Math.min(W * .36, 380 * k), bh = 18 * k, bx = W / 2 - bw / 2, by = top + (slim ? 56 : 6 * k); UI.pg = lerp(UI.pg || 0, G.mode === 'jump' && G.js === 0 ? 1 : progress(), 1 - Math.exp(-dt * 9));
    box(bx - 2, by - 2, bw + 4, bh + 4, 14, 'rgba(255,248,230,.9)', 0); box(bx, by, bw, bh, 12, '#4a3568', 3); const fw = Math.max(bh - 4, (bw - 4) * UI.pg); cx.beginPath(); cx.roundRect(bx + 2, by + 2, fw, bh - 4, 10); cx.fillStyle = UI.pg > .985 ? '#fff27a' : PINK; cx.fill(); cx.beginPath(); cx.roundRect(bx + 7, by + 4, Math.max(2, fw - 10), bh * .24, 4); cx.fillStyle = 'rgba(255,255,255,.5)'; cx.fill();
    if (G.lv < 8) txt('Next: ' + PLACES[G.lv + 1].name.toLowerCase(), W / 2, by + bh + 11 * k, 12.5 * k, { fill: '#fff' });
    // chips: what you can take now
    const c = toast.chips[0]; if (c && G.mode === 'play') { c.t += dt * (toast.chips.length > 2 ? 1.9 : 1); const q = c.t / 2.1, y = by + bh + 40 * k, z = q < .1 ? backOut(q / .1) : q > .88 ? 1 - (q - .88) / .12 : 1, label = 'Big enough for: ' + c.txt; cx.font = `${15 * k}px ${FONT}`; const w = cx.measureText(label).width + 28 * k; cx.save(); cx.translate(W / 2, y); cx.scale(Math.max(.01, z), Math.max(.01, z)); box(-w / 2, -13 * k, w, 26 * k, 14, SUN, 3); txt(label, 0, 1, 15 * k, { fill: INK, stroke: 0 }); cx.restore(); if (q >= 1) toast.chips.shift(); if (toast.chips.length > 4) toast.chips.splice(1, 1); }
    const b = 44; button('pause', '', right - b, top, b, b - 4, CREAM, () => { G.paused = true; UI.panel = 'pause'; UI.focus = -1; }, { icon: iconPause }); button('sound', '', right - b * 2 - 10, top, b, b - 4, CREAM, () => { snd.toggle(); snd.click(); }, { icon: iconSound }); fullButton(right - b * 3 - 20, top);
  }
  if (G.flash > 0) { cx.fillStyle = `rgba(255,250,235,${G.flash * .85})`; cx.fillRect(0, 0, W, H); }
  // thumb stick, only while touching
  if (UI.stick && G.mode === 'play' && !G.paused) { const s = UI.stick; cx.globalAlpha = .5; cx.beginPath(); cx.arc(s.x0, s.y0, 52, 0, TAU); cx.lineWidth = 4; cx.strokeStyle = '#fff'; cx.stroke(); cx.fillStyle = 'rgba(43,24,64,.25)'; cx.fill(); cx.globalAlpha = .85; cx.beginPath(); cx.arc(s.x0 + G.stick.x * 52, s.y0 + G.stick.y * 52, 22, 0, TAU); cx.fillStyle = '#fff'; cx.fill(); cx.lineWidth = 3; cx.strokeStyle = INK; cx.stroke(); cx.globalAlpha = 1; }
  // place name
  const bn = toast.banner; if (bn) { bn.t += dt; const q = bn.t / bn.life, z = bn.t < .22 ? backOut(bn.t / .22) : q > .86 ? 1 - (q - .86) / .14 : 1; if (z > .01) { cx.save(); cx.translate(W / 2, H * (bn.sub === undefined ? .3 : .3)); cx.scale(z, z); cx.rotate(-.03); txt(bn.txt, 0, 0, 54 * k, { fill: SUN, max: W * .84 }); if (bn.sub) txt(bn.sub, 0, 42 * k, 20 * k, { fill: '#fff' }); cx.restore(); } if (q >= 1) toast.banner = null; }
  if (G.mode === 'title') title(k); if (G.mode === 'end') ending(dt, k); if (!play) fullButton(W - 56 - sr, 10 + st); if (UI.panel === 'pause') pauseMenu(k);
}
function title(k) {
  const { W, H } = UI, wide = W > H * 1.15, x = wide ? Math.max(W * .3, 180 * k + UI.safe[3]) : W / 2, y = wide ? H * .27 : H * .15, s = (wide ? Math.min(66 * k, W * .1) : W * .15), sv = UI.saved, bob = Math.sin(UI.t * 2) * 3;
  cx.save(); cx.translate(x, y + bob); cx.rotate(-.05); txt('Saucer', 0, -s * .42, s, { fill: '#ffffff' }); txt('Snacker', s * .18, s * .5, s * 1.08, { fill: SUN }); cx.restore();
  const by = wide ? H * .56 : H * .68, bw = Math.min(260 * k, W * .8), bh = 54 * k;
  if (sv) { button('go', 'Keep going', x - bw / 2, by, bw, bh, PINK, () => startGame(sv.lv, sv)); txt('from ' + PLACES[sv.lv].name.toLowerCase(), x, by + bh + 19 * k, 15 * k); button('new', 'Start over', x - bw * .34, by + bh + 34 * k, bw * .68, 40 * k, CREAM, () => { clearSave(); UI.saved = null; startGame(0); }, { ink: INK }); }
  else { button('go', 'Play', x - bw / 2, by, bw, bh, PINK, () => startGame(0)); txt('Suck up small things. Grow. Eat the universe.', x, by + bh + 26 * k, 16 * k, { max: W * (wide ? .5 : .9) }); txt('Drag to fly, or use the arrow keys.', x, by + bh + 48 * k, 14 * k, { fill: SUN, max: W * (wide ? .5 : .9) }); }
}
function slider(id, label, x, y, w, h, key, k) {
  const v = snd.vol[key], sx = x + 82 * k, sw = w - 82 * k - 14, cy = y + h / 2, i = UI.btns.length, set = f => snd.setVol(key, Math.round(clamp(f) * 20) / 20), done = () => { if (key === 's') snd.sample(); };
  txt(label, x + 2, cy + 1, 18 * k, { align: 'left' }); box(sx, cy - 6, sw, 12, 6, '#3d2a86', 3); if (v > .01) box(sx, cy - 6, Math.max(12, sw * v), 12, 6, SUN, 3); cx.beginPath(); cx.arc(sx + sw * v, cy, 13, 0, TAU); cx.fillStyle = CREAM; cx.fill(); cx.lineWidth = 3; cx.strokeStyle = INK; cx.stroke(); if (UI.focus === i) box(x - 5, y, w + 10, h, 14, null, 3, '#fff');
  UI.btns.push({ id, x: sx - 16, y, w: sw + 32, h, sx, sw, slide: set, done, fn: () => { set(v >= .99 ? 0 : v + .2); done(); } });
}
function pauseMenu(k) {
  const { W, H } = UI; cx.fillStyle = 'rgba(30,14,54,.62)'; cx.fillRect(0, 0, W, H); const wide = W > 600, q = wide ? Math.min(k, H / 372) : Math.min(W / 390, H / 690, 1.4), pw = wide ? Math.min(W - 20, 900 * q) : W - 20, ph = wide ? Math.min(H - 14, 346 * q) : 672 * q, x = (W - pw) / 2, y = (H - ph) / 2, pad = (wide ? 16 : 18) * q, gap = 10 * q;
  box(x, y + 6, pw, ph, 26, INK, 0); box(x, y, pw, ph, 26, '#6a4fd0', 4);
  // a phone held sideways gets three columns, one held upright gets one
  const close = f => () => { UI.panel = null; G.paused = false; UI.focus = -1; f && f(); }, cw = wide ? (pw - pad * 4) / 3 : pw - pad * 2, col = i => x + pad + (wide ? i * (cw + pad) : 0), per = wide ? 2 : 3, bw = (cw - gap * (per - 1)) / per, top = y + 50 * q; let ty = top; const bh = 42 * q;
  txt('Paused', col(0) + cw / 2, y + 27 * q, 28 * q, { fill: SUN });
  const grid = (title, L, gx, h) => { txt(title, gx + cw / 2, ty + 2 * q, 16 * q); ty += 17 * q; let c = 0; for (const [id, label, me, fn, stay, full] of L) { button(id, label, gx + c * (bw + gap), ty, full ? cw : bw, h, me ? SUN : '#8f78ea', fn, { size: 16.5 * q, ink: me ? INK : undefined }); UI.btns[UI.btns.length - 1].stay = stay; c = full ? per : c + 1; if (c >= per) { c = 0; ty += h + 8 * q; } } if (c) ty += h + 8 * q; ty += 13 * q; };
  button('resume', 'Resume', col(0), ty, (cw - gap) / 2, bh, PINK, close(), { size: 21 * q }); button('over', 'Start over', col(0) + (cw + gap) / 2, ty, (cw - gap) / 2, bh, CREAM, close(() => { clearSave(); startGame(0); }), { ink: INK, size: 19 * q }); ty += bh + 12 * q;
  const music = () => grid('Music: tap to hear and pick', [['mauto', 'Match each place', snd.pick === 'auto', () => snd.setTune('auto'), true, true], ...Object.keys(snd.tunes).map((id, i, A) => ['m' + id, snd.tunes[id].name, id === snd.pick, () => snd.setTune(id), true, wide && i === A.length - 1])], col(1), bh);
  slider('vm', 'Music', col(0), ty, cw, 44 * q, 'm', q); ty += 46 * q; if (!wide) { ty += 12 * q; music(); ty -= 14 * q; } slider('vs', 'Sounds', col(0), ty, cw, 44 * q, 's', q); ty += 58 * q;
  grid('Thwoom: tap to pick', Object.keys(snd.kinds).map((id, i) => ['t' + i, snd.kinds[id][0], id === snd.kind, () => snd.setKind(id), true]), col(0), bh);
  if (wide) { ty = y + 24 * q; music(); ty = y + 24 * q; }
  grid('Jump to any place', PLACES.map((p, i) => ['p' + i, p.name.replace('The ', '').replace(/^./, c => c.toUpperCase()), i === G.lv, close(() => startGame(i)), false, wide && i === 8]), col(2), wide ? 42 * q : 36 * q);
}
function ending(dt, k) {
  const { W, H } = UI; G.endT = (G.endT || 0) + dt; const z = backOut(clamp(G.endT / .4)), pw = Math.min(W - 24, 430 * k), ph = 172 * k, x = -pw / 2; txt('You ate the universe!', W / 2, H * (W > H ? .11 : .17), 40 * k * Math.max(.02, z), { fill: SUN, max: W * .92 });
  cx.save(); const y = Math.min(H * .52, H - ph - 14 - UI.safe[2]); cx.translate(W / 2, 0); box(x, y + 6, pw, ph, 24, INK, 0); box(x, y, pw, ph, 24, '#6a4fd0', 4);
  const row = [['Time', clock(G.time)], ['Things eaten', comma(G.eaten)]]; row.forEach(([a, b], i) => { const cxp = x + pw * (.28 + i * .44); txt(a, cxp, y + 26 * k, 16 * k, { fill: '#e6dcff' }); txt(b, cxp, y + 58 * k, 34 * k, { fill: '#fff' }); }); cx.restore();
  button('again', 'Burp, and start again', W / 2 - pw * .42, y + ph - 70 * k, pw * .84, 52 * k, PINK, () => { G.mode = 'title'; G.seen.clear(); startGame(0); }, { size: 23 * k });
}
