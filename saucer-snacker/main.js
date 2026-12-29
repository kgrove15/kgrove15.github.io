'use strict';
// Page plumbing: sizes, touch, keys, the frame loop.
(() => {
  const c3 = document.getElementById('scene'), c2 = document.getElementById('ui'), ctx = c2.getContext('2d'), probe = document.getElementById('safe');
  renderer = window.makeRenderer ? window.makeRenderer(c3) : new THREE.WebGL1Renderer({ canvas: c3, antialias: true, powerPreference: 'high-performance' }); // WebGL 1 on purpose: it is what the test frames use, and every phone has it
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  let level = 0; const LEVELS = [[2, 1], [1.6, 1], [1.3, 1], [1.2, 0], [1, 0]];
  function size() {
    const W = Math.max(1, window.innerWidth), H = Math.max(1, window.innerHeight), real = window.devicePixelRatio || 1, d = Math.min(real, LEVELS[level][0]), d2 = Math.min(real, 2.5); UI.W = W; UI.H = H;
    renderer.setPixelRatio(d); renderer.setSize(W, H, false); c2.width = W * d2; c2.height = H * d2; ctx.setTransform(d2, 0, 0, d2, 0, 0); cam.aspect = W / H; quality.w = W * d; quality.h = H * d; quality.shadow = !!LEVELS[level][1]; mats.star.uniforms.px.value = d;
    if (probe) { const s = getComputedStyle(probe); UI.safe = [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map(v => parseFloat(v) || 0); }
    mats.line.uniforms.w.value = H < 500 ? .0046 : .0036;
  }
  window.addEventListener('resize', size); size();
  enter(0); UI.saved = loadSave();
  const hit = (x, y) => [...UI.btns].reverse().find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  let pid = null, pid2 = null; const keys = {};
  c2.addEventListener('pointerdown', e => { e.preventDefault(); snd.init(); snd.play(true); window.focus(); UI.focus = -1; const b = hit(e.clientX, e.clientY); if (b) { UI.hot = b.id; if (b.slide) { UI.slide = b; pid2 = e.pointerId; b.slide((e.clientX - b.sx) / b.sw); } return; } if (UI.panel || pid !== null) return; pid = e.pointerId; try { c2.setPointerCapture(pid); } catch (_) { } UI.stick = { x0: e.clientX, y0: e.clientY }; G.stick.x = G.stick.y = 0; });
  c2.addEventListener('pointermove', e => { if (UI.slide && e.pointerId === pid2) { UI.slide.slide((e.clientX - UI.slide.sx) / UI.slide.sw); return; } if (e.pointerId !== pid || !UI.stick) return; const s = UI.stick; let dx = e.clientX - s.x0, dy = e.clientY - s.y0; const L = Math.hypot(dx, dy); if (L > 52) { const over = L - 52; s.x0 += dx / L * over; s.y0 += dy / L * over; dx *= 52 / L; dy *= 52 / L; } const q = Math.hypot(dx, dy) / 52, g = q < .1 ? 0 : Math.min(1, q * 1.15) / q; G.stick.x = dx / 52 * g; G.stick.y = dy / 52 * g; });
  const up = e => { snd.init(); if (UI.slide && e.pointerId === pid2) { const b = UI.slide; UI.slide = UI.hot = pid2 = null; if (b.done) b.done(); return; } if (UI.hot) { const b = hit(e.clientX, e.clientY), id = UI.hot; UI.hot = null; if (b && b.id === id && e.type === 'pointerup') { snd.click(); b.fn(); } } if (e.pointerId === pid) { pid = null; UI.stick = null; G.stick.x = G.stick.y = 0; } };
  c2.addEventListener('pointerup', up); c2.addEventListener('pointercancel', up); c2.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  const KEY = { ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r', ArrowUp: 'u', w: 'u', W: 'u', ArrowDown: 'd', s: 'd', S: 'd' };
  const steer = () => { const x = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), y = (keys.d ? 1 : 0) - (keys.u ? 1 : 0), L = Math.hypot(x, y) || 1; if (pid === null) { G.stick.x = x / L; G.stick.y = y / L; } };
  window.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'f' || e.key === 'F') { if (!e.repeat) full.toggle(); return; } const menu = UI.panel || G.mode === 'title' || G.mode === 'end';
    if (menu) { const n = UI.btns.length; if (e.key === 'Tab' || KEY[e.key]) { e.preventDefault(); const back = e.shiftKey || KEY[e.key] === 'l' || KEY[e.key] === 'u'; UI.focus = UI.focus < 0 ? 0 : (UI.focus + (back ? n - 1 : 1)) % n; return; } if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const b = UI.btns[Math.max(0, UI.focus)]; if (b && (UI.panel !== 'pause' || UI.focus >= 0)) { snd.init(); snd.play(true); if (!b.slide) { snd.click(); if (!b.stay) UI.focus = -1; } b.fn(); } return; } }
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { if (UI.panel) { UI.panel = null; G.paused = false; } else if (G.mode === 'play') { G.paused = true; UI.panel = 'pause'; UI.focus = -1; } return; }
    if (e.key === 'm' || e.key === 'M') { snd.toggle(); return; }
    if (KEY[e.key]) { e.preventDefault(); keys[KEY[e.key]] = 1; steer(); }
  });
  window.addEventListener('keyup', e => { if (KEY[e.key]) { keys[KEY[e.key]] = 0; steer(); } });
  const away = () => { for (const k in keys) keys[k] = 0; G.stick.x = G.stick.y = 0; if (document.hidden && G.mode === 'play') { G.paused = true; UI.panel = 'pause'; } if (snd.ctx && snd.ctx.state !== 'closed') { if (document.hidden) snd.ctx.suspend(); else snd.ctx.resume(); } };
  document.addEventListener('visibilitychange', away); window.addEventListener('blur', () => { for (const k in keys) keys[k] = 0; if (pid === null) G.stick.x = G.stick.y = 0; });
  // keep the place on a page update
  const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ lv: G.lv, time: G.time, eaten: G.eaten, r: G.r, mode: G.mode })); if (hot && hot.ready) hot.ready(d => { if (d && d.mode === 'play' && d.lv >= 0) { UI.saved = { lv: d.lv, time: d.time || 0, eaten: d.eaten || 0 }; } });
  let lastT = 0, slow = 0, n = 0;
  function loop(t) {
    requestAnimationFrame(loop); const raw = lastT ? (t - lastT) / 1000 : .016; lastT = t; const dt = Math.min(.045, Math.max(.001, raw));
    if (G.mode === 'play' && !G.paused && raw < .25) { slow += raw; if (++n >= 90) { if (slow / n > .026 && level < LEVELS.length - 1) { level++; size(); } slow = n = 0; } }
    if (G.mode !== 'play' && (t | 0) % 3 === 0) snd.warm(); frame(dt); renderer.render(scene, cam); drawUI(ctx, dt);
  }
  window.stepOnce = dt => { frame(dt); renderer.render(scene, cam); drawUI(ctx, dt); };
  const go = () => { const l = document.getElementById('loading'); if (l) l.remove(); if (!window.noLoop) requestAnimationFrame(loop); };
  if (document.fonts && document.fonts.load) Promise.race([document.fonts.load('40px "Lilita One"'), new Promise(r => setTimeout(r, 1500))]).then(go, go); else go();
})();
