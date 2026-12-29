'use strict';
// Plays the sounds from voices.js over the tune picked from music.js.
// Two volume settings, music and sounds. When many things go in at once, each one gets quieter, so they never pile up.
const snd = (() => {
  let ac, out, fx, mus, duckG, wetM, wetF, on = true, song = 0, bar = 0, st = 0, nextT = 0, live = 0, lastThw = -9, lastQ = 0, lastVoice = -9, lastBig = -9, lastTing = -9; const bufs = {};
  const vol = { m: .6, s: .6 }, KEY = 'saucer-snacker-sound', TH = { hose: ['Soft hose', .6, [.3, .46, .68]], tube: ['Deep tube', .62, [.28, .44, .64]], gulp: ['Round gulp', .5, [.24, .38, .56]] }; let kind = 'tube';
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) { if (s.m >= 0 && s.m <= 1) vol.m = s.m; if (s.s >= 0 && s.s <= 1) vol.s = s.s; if (TH[s.th]) kind = s.th; } } catch (e) { }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ ...vol, th: kind, pick })); } catch (e) { } }, amp = v => (v / .6) ** 1.3;
  const off = [0, 2, -2, 3, 0, -3, 1, -1, 2], pent = i => [0, 2, 4, 7, 9][((i % 5) + 5) % 5] + 12 * Math.floor(i / 5);
  function init() {
    if (ac) { if (ac.state !== 'running' && ac.state !== 'closed' && ac.resume) ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC(); const G = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    out = G(on ? 1 : 0, ac.destination); const warmF = ac.createBiquadFilter(), warmM = ac.createBiquadFilter(); warmF.type = warmM.type = 'lowpass'; warmF.frequency.value = 3000; warmM.frequency.value = 5500; warmF.Q.value = warmM.Q.value = .4; warmF.connect(out); warmM.connect(out);
    fx = G(amp(vol.s), warmF); duckG = G(1, warmM); mus = G(amp(vol.m), duckG);
    const room = ac.createConvolver(), n = Math.floor(ac.sampleRate * 1.3), ir = ac.createBuffer(1, n, ac.sampleRate), d = new Float32Array(n); let lp = 0; for (let i = 0; i < n; i++) { lp += .25 * (Math.random() * 2 - 1 - lp); d[i] = lp * Math.exp(-i / n * 5.5); } ir.getChannelData(0).set(d); room.buffer = ir; room.connect(out);
    wetM = G(.3, room); duckG.connect(wetM); wetF = G(.12, room); fx.connect(wetF);
    if (ac.resume) ac.resume(); nextT = ac.currentTime + .25; setInterval(tick, 60);
  }
  function buf(n) { if (!bufs[n]) { const s = VOX.get(n), b = ac.createBuffer(1, s.length, VOX.SR); b.getChannelData(0).set(s); bufs[n] = b; } return bufs[n]; }
  function hitBuf(n, t, v, rate, bus, len = 0) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf(n); s.playbackRate.value = rate; g.gain.value = v; s.connect(g); g.connect(bus); t = Math.max(t, ac.currentTime); s.start(t); if (len) { g.gain.setValueAtTime(v, t + len); g.gain.setTargetAtTime(0, t + len, .035); s.stop(t + len + .3); } if (window.onSound) window.onSound(n, t, v * (bus === fx ? amp(vol.s) : amp(vol.m)), rate, bus === fx ? 'fx' : 'mus', len); return s; }
  function play(n, t, v, rate = 1) { const s = hitBuf(n, t, v / (1 + live * .22), rate, fx); live++; s.onended = () => { live--; }; }
  // ---- the tunes live in music.js; this only keeps time. A change of tune or place fades the old notes out
  let pick = 'auto', tune = MUSIC.places[0], tuneG = null; // pick: 'auto' plays each place's own tune, or the one tune to keep on
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && MUSIC.list[s.pick]) tune = pick = s.pick; } catch (e) { }
  function fresh() { bar = st = 0; if (!ac) return; const old = tuneG; if (old) { old.gain.setTargetAtTime(0, ac.currentTime, .25); setTimeout(() => { try { old.disconnect(); } catch (e) { } }, 3000); } tuneG = ac.createGain(); tuneG.gain.value = 1; tuneG.connect(mus); nextT = Math.max(ac.currentTime + (old ? .35 : .2), 0); }
  function drop(t, inst, m, v, dt = 0, len = 0) { if (!(v > 0)) return; const lv = v * MUSIC.list[tune].lvl; if (MUSIC.drums.includes(inst)) { hitBuf(inst, t + dt, lv, 1, tuneG); return; } m += off[song]; let b = null; for (const x of MUSIC.inst[inst]) if (!b || Math.abs(x[1] - m) < Math.abs(b[1] - m)) b = x; hitBuf(b[0], t + dt, lv, 2 ** ((m - b[1]) / 12), tuneG, len); }
  let playing = false;
  function tick() { if (!ac || ac.state !== 'running') return; if (!tuneG) fresh(); if (nextT < ac.currentTime - .3) nextT = ac.currentTime + .08; while (nextT < ac.currentTime + .25) { const T = MUSIC.list[tune], t = nextT; if (playing) T.play(bar, st, (inst, m, v, dt, len) => drop(t, inst, m, v, dt, len)); nextT += T.step * 2 * (st % 2 ? 1 - T.swing : T.swing); if (++st >= T.steps) { st = 0; if (++bar >= T.bars) bar = 0; } } }
  const T = () => ac.currentTime + .005, ok = () => ac && on, wob = (k = .06) => 1 + (Math.random() - .5) * 2 * k, root = () => 60 + off[song], ting = (m, t, v) => play('ting', t, v, 2 ** ((m - 72) / 12));
  const api = {
    init, tick, setSong(i) { if (i !== song || !tuneG) { song = i; if (pick === 'auto') tune = MUSIC.places[i]; fresh(); } }, play(p) { playing = p; }, get on() { return on; }, get ctx() { return ac; }, warm() { return VOX.warm(); }, vol, kinds: TH, get kind() { return kind; },
    setVol(k, v) { vol[k] = clamp(v); keep(); if (ac) (k === 'm' ? mus : fx).gain.setTargetAtTime(amp(vol[k]), ac.currentTime, .03); },
    setKind(k) { if (!TH[k]) return; kind = k; keep(); this.sample(); },
    tunes: MUSIC.list, get tune() { return tune; }, get pick() { return pick; }, setTune(k) { if (k !== 'auto' && !MUSIC.list[k]) return; pick = k; tune = k === 'auto' ? MUSIC.places[song] : k; keep(); playing = true; fresh(); },
    sample() { if (!ok()) return; play(kind + 'M', T(), .3, 1); ting(root() + 12, T() + TH[kind][2][1] * TH[kind][1], .07); },
    toggle(b = !on) { on = b; if (ac) out.gain.setTargetAtTime(on ? 1 : 0, ac.currentTime, .03); return on; }, duck(k) { if (ac) duckG.gain.setTargetAtTime(.5 + k * .5, ac.currentTime, .3); },
    // something starts to rise: its own little voice, then the thwoom, timed so the bump lands as the thing goes in. q: 0 tiny .. 1 barely fits
    slurp(q, t, dur, delay = 0) {
      if (!ok()) return; const now = T() + delay, [, IN, LEN] = TH[kind], z = q > .72 ? 2 : q > .4 ? 1 : 0, rate = (1.08 - q * .12) * wob(.05), start = Math.max(now, now + dur * .96 - LEN[z] * IN / rate);
      if (start - lastThw > (q < .4 ? .17 : .12) || (q > lastQ + .2 && start - lastThw > .05)) { play(kind + 'SML'[z], start, .13 + q * .15, rate); lastThw = start; lastQ = q; }
      const L = VOX.voiceOf(t), big = q > .4 || t.live; if (live < 10 && now - lastVoice > (big ? .14 : .24)) { lastVoice = now; play(L[Math.floor(Math.random() * L.length)], now + .01, .1 + Math.min(q, 1) * .1 + (t.live ? .03 : 0), wob(.06) * (t.live ? .98 : 1.02 - q * .12)); }
    },
    // the little ting as each thing goes in, climbing while you keep eating, in the key of the tune
    bite(q, combo) { if (!ok()) return; const t = T(); if (t - lastTing < .075) return; lastTing = t; const c = combo < 10 ? combo : 6 + (combo - 10) % 4; ting(root() + 12 + pent(c) - (q > .72 ? 12 : 0), t, .055 + q * .02); },
    tooBig() { if (ok() && T() - lastBig > 3) { lastBig = T(); play('boing', T(), .07, .8); } },
    level() { if (ok()) [0, 2, 4].forEach((n, i) => ting(root() + 12 + pent(n), T() + i * .1, .06)); }, click() { if (ok()) play('pop', T(), .12, 1); },
    rise() { if (ok()) play(kind + 'XL', T(), .36, 1); }, pops(n, d) { if (!ok()) return; const t = T(); for (let i = 0; i < n; i += 2) hitBuf('pop', t + i / n * d + Math.random() * .03, .035, .8 + i / n * .4, fx); },
    thump() { if (ok()) { play('boom', T(), .26); play('boing', T() + .06, .08, .9); } }, fanfare() { if (ok()) [0, 2, 3, 5].forEach((n, i) => { ting(root() + 12 + pent(n), T() + i * .14, .1); ting(root() + pent(n), T() + i * .14, .07); }); },
    burp() { if (ok()) { play('miniburp', T(), .4, .42); play('boom', T(), .12, .8); } }
  };
  for (const k of Object.keys(api)) { const d = Object.getOwnPropertyDescriptor(api, k); if (typeof d.value === 'function') { const f = d.value; api[k] = (...a) => { try { return f.apply(api, a); } catch (e) { console.warn('sound', k, e); } }; } } // a sound problem must never stop the game
  return api;
})();
