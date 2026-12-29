'use strict';
// The game: flying, slurping, growing and jumping from place to place.
const G = { mode: 'title', paused: false, lv: 0, r: 1, mass: 1, x: 0, z: 0, vx: 0, vz: 0, hover: 3, t: 0, time: 0, eaten: 0, combo: 0, comboT: 0, sq: 0, sqV: 0, beam: 1, big: 0, tilt: [0, 0], cam: { m: 1, x: 0, z: 0, y: 0 }, stick: { x: 0, y: 0 }, seen: new Set(), best: '', bestS: 0 };
const POW = 1.6, FIT = .96;
const LOOK = { fov: 38, pitch: 51 * PI / 180, dist: 15.5 };
// How big the UFO really is when each place starts and ends (metres)
const REAL = [.13, 1.6, 26, 520, 38e3, 4.2e6, 3.4e9, 1.3e17, 1.9e21, 8.8e26];
const placeK = i => PLACES[i].K;

/* ---------- a place with everything in it ---------- */
class World {
  constructor(i) { this.i = i; this.p = PLACES[i]; this.root = new THREE.Group(); this.objs = []; this.types = []; this.halos = []; this.done = false; }
  *build() {
    const p = this.p; seed = 1234 + this.i * 77;
    this.floor = new THREE.Group(); this.root.add(this.floor);
    if (p.space) this.floor.add(spaceFloor(p));
    if (p.ground) { const m = new THREE.Mesh(paint(p.ground), mats.flat); m.renderOrder = -20; m.frustumCulled = false; this.floor.add(m); }
    if (p.shadow) { const g = new THREE.PlaneGeometry(400, 400).rotateX(-PI / 2), m = new THREE.Mesh(g, mats.shade); m.receiveShadow = true; m.renderOrder = -15; m.frustumCulled = false; this.shade = m; this.root.add(m); }
    if (p.deco) { const parts = p.deco(); if (parts.length) { const g = mergeParts(parts, false), a = new THREE.Mesh(g, mats.toon), b = new THREE.Mesh(g, mats.line); a.frustumCulled = b.frustumCulled = false; a.receiveShadow = false; this.deco = new THREE.Group(); this.deco.add(a, b); this.root.add(this.deco); } }
    yield;
    const defs = [...p.items, ...(p.extra ? p.extra() : [])]; if (this.i && p.home) defs.push({ ...p.home, n: 1, at: [[0, 0, 0]], home: true });
    defs.sort((a, b) => (b.slab ? 99 : 0) - (a.slab ? 99 : 0) || (b.at ? 50 : 0) - (a.at ? 50 : 0) || b.s - a.s);
    for (const d of defs) { this.addType(d); yield; }
    for (const s of this.objs) if (s.t.slab) { s.kids = this.objs.filter(o => o !== s && !o.t.slab && !o.t.water && !o.t.y && inPoly(s.t.poly, o.x, o.z)); }
    this.haloN = this.objs.filter(o => o.t.halo).length;
    if (this.haloN) { this.halo = new THREE.InstancedMesh(haloGeo, mats.halo, this.haloN); this.halo.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.haloN * 3), 3); this.halo.frustumCulled = false; this.halo.renderOrder = -5; this.root.add(this.halo); }
    this.sizes = this.types.filter(t => !t.home).sort((a, b) => a.s - b.s); this.done = true;
  }
  finish() { const b = this.job || (this.job = this.build()); while (!b.next().done); return this; }
  slice(ms) { const b = this.job || (this.job = this.build()), t = performance.now(); while (!this.done && performance.now() - t < ms) b.next(); }
  addType(d) {
    const p = this.p, geo = mergeParts(d.make(), !d.exact), k = d.exact ? 1 : d.s * (d.vis || 1), max = d.n;
    const t = { ...d, geo, k, w: geo.userData.w * k, h: geo.userData.h * k, live: d.live, col: (d.tints || ['#ffffff']).map(c => { const q = new THREE.Color(c); return [q.r, q.g, q.b]; }) };
    t.f = flock(geo, max, !!p.shadow); this.root.add(t.f.g); this.types.push(t); t.list = [];
    const R = d.s < .9 ? .55 : .8; // small things may sit closer together
    for (let i = 0; i < d.n; i++) {
      let pos = d.at && d.at[i];
      if (!pos) pos = this.spot(t, R, i);
      if (!pos) continue;
      const o = { t, x: pos[0], z: pos[1], ry: pos[2] ?? rr(-.6, .6), y: 0, s: k, st: 0, a: 0, ph: rnd() * 9, wob: 0, hop: 0, c: t.col[Math.floor(rnd() * t.col.length)], m: new Float32Array(16), pop: 1, pd: 0, dirty: true, vx: 0, vz: 0 };
      this.setup(o); this.objs.push(o); t.list.push(o);
    }
  }
  setup(o) {
    const p = this.p, t = o.t;
    o.y0 = p.space ? -t.h * .72 - rnd() * .3 * o.s : (t.y || 0) + (t.home && t.slabY ? t.slabY : p.yOf ? p.yOf(o.x, o.z, t) : 0);
    if (t.mv === 'drive') { const L = LANES[p.id], l = L[Math.floor(rnd() * L.length)], dir = rnd() < .5 ? 1 : -1; o.lane = l; o.dir = dir; o.along = rr(-1, 1) * p.bounds[l.ax === 'x' ? 0 : 1] * 1.05; o.v = rr(3, 5) * (t.s > 1.2 ? 1 : .7); this.lane(o, 0); }
    if (t.mv === 'fly') { const a = rr(-.35, .35) + (rnd() < .5 ? PI : 0), v = rr(1.6, 3); o.vx = Math.cos(a) * v; o.vz = Math.sin(a) * v; o.ry = -a; }
    o.bx = o.x; o.bz = o.z;
  }
  lane(o, dt) { const l = o.lane, B = this.p.bounds[l.ax === 'x' ? 0 : 1] * 1.06; o.along += o.dir * o.v * dt; if (Math.abs(o.along) > B) { o.along = -o.dir * B; o.pop = 0; o.pd = 0; } const off = (l.w || 0) * o.dir, at = typeof l.at === 'function' ? l.at(o.along) : l.at; if (l.ax === 'x') { const d = typeof l.at === 'function' ? (l.at(o.along + 1) - at) : 0; o.x = o.along; o.z = at + off; o.ry = (o.dir > 0 ? 0 : PI) - Math.atan(d) * 1; } else { o.z = o.along; o.x = at - off; o.ry = o.dir > 0 ? -PI / 2 : PI / 2; } }
  inside(x, z, m = 0) { const [a, b] = this.p.bounds; return this.p.round ? Math.hypot(x, z) < a - m : Math.abs(x) < a - m && Math.abs(z) < b - m; }
  spot(t, R, i, near) {
    const p = this.p, foot = t.w * R, [A, Bz] = p.bounds;
    for (let k = 0; k < 90; k++) {
      let x, z;
      if (near) { const a = rnd() * TAU, d = near.r * rr(.55, 1.15); x = near.x + Math.cos(a) * d; z = near.z + Math.sin(a) * d * .8; }
      else if (t.s < .95 && i % 3 === 0 && k < 40) { const a = rnd() * TAU, d = 3 + 17 * Math.sqrt(rnd()); const st = p.start || [0, 0]; x = st[0] + Math.cos(a) * d; z = st[1] + Math.sin(a) * d; }
      else if (p.round) { const a = rnd() * TAU, d = A * Math.sqrt(rnd()); x = Math.cos(a) * d; z = Math.sin(a) * d; }
      else { x = rr(-A, A); z = rr(-Bz, Bz); }
      if (t.water && !this.i) continue;
      if (!t.water && !this.inside(x, z, foot * .9)) continue;
      if (p.ok && !t.y && !p.ok(x, z, t.w, t)) continue;
      if (t.zone && k < 70 && !t.zone(x, z)) continue;
      if (t.mv === 'drive' || t.y) return [x, z];
      let hit = false; for (const o of this.objs) { if (o.st === 2 || o.t.slab || o.t.y || o.t.mv === 'drive') continue; const m = foot + o.t.w * (o.t.s < .9 ? .55 : .8) + (this.i && o.t.home ? .8 : .1), dx = o.x - x, dz = o.z - z; if (dx * dx + dz * dz < m * m) { hit = true; break; } }
      if (!hit) return [x, z, t.live || t.s > 2 ? rr(-.35, .35) : rr(-.7, .7)];
    }
    return null;
  }
  // Put a taken thing back somewhere near, so there is always something small enough
  refill(near) {
    const r = G.r; let pool = this.objs.filter(o => o.st === 2 && !o.t.slab && !o.t.home && !o.t.at && o.t.s < r * .93 && o.t.s > r * .3 && o.t.n > 1);
    if (!pool.length) { pool = this.objs.filter(o => o.st === 2 && !o.t.slab && !o.t.home && !o.t.at && o.t.s < r * .93); pool.sort((a, b) => b.t.s - a.t.s); pool.length = Math.min(pool.length, 5); }
    if (!pool.length) return false; const o = pool[Math.floor(Math.random() * pool.length)], q = this.spot(o.t, .6, 1, near); if (!q) return false;
    o.x = q[0]; o.z = q[1]; o.ry = q[2] ?? 0; o.st = 0; o.a = 0; o.pop = 0; o.pd = 0; o.wob = 0; o.par = null; o.dirty = true; this.setup(o); return true;
  }
  mat(o, x, y, z, ry, sx, sy, sz, tx = 0, tz = 0) { _e.set(tx, ry, tz); _q.setFromEuler(_e); _v.set(x, y, z); _w.set(sx, sy, sz); _m4.compose(_v, _q, _w).toArray(o.m); }
  // Copy only what the camera can see into the instance buffers
  draw(cam) {
    if (!this.vp) this.vp = new THREE.Matrix4(); this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(this.root.matrixWorld);
    const e = this.vp.elements, sx = Math.hypot(e[0], e[4], e[8]), sy = Math.hypot(e[1], e[5], e[9]); let hn = 0, seen = 0;
    for (const t of this.types) {
      let n = 0; const M = t.f.body.instanceMatrix.array, Cc = t.f.body.instanceColor.array;
      for (const o of t.list) {
        if (o.st === 2 || o.pop <= 0) continue; const m = o.m, R = Math.max(t.w, t.h) * 1.2, x = m[12], y = m[13] + t.h / 2, z = m[14];
        const w = e[3] * x + e[7] * y + e[11] * z + e[15]; if (w < -R) continue;
        if (Math.abs(e[0] * x + e[4] * y + e[8] * z + e[12]) > w + R * sx || Math.abs(e[1] * x + e[5] * y + e[9] * z + e[13]) > w + R * sy * 1.4) continue;
        if (o.s * sy < w * .006) continue;
        M.set(m, n * 16); Cc.set(o.c, n * 3); n++; seen++;
        if (t.halo) { const h = this.halo.instanceMatrix.array, k = t.halo[1] * t.k * (1 + .06 * Math.sin(G.t * 3 + o.ph)) * clamp(o.pop) * (o.st === 1 ? 1 - o.a : 1), j = hn * 16, hy = t.halo[2] ? t.h * .75 : t.h * .5; h.fill(0, j, j + 16); h[j] = h[j + 5] = h[j + 10] = k; h[j + 15] = 1; h[j + 12] = x; h[j + 13] = m[13] + hy; h[j + 14] = z; if (!t.hc) { _c.set(t.halo[0]); t.hc = [_c.r, _c.g, _c.b]; } this.halo.instanceColor.array.set(t.hc, hn * 3); hn++; }
      }
      t.f.count(n); if (n) { t.f.body.instanceMatrix.needsUpdate = true; t.f.body.instanceColor.needsUpdate = true; }
    }
    if (this.halo) { this.halo.count = hn; this.halo.visible = hn > 0; this.halo.instanceMatrix.needsUpdate = true; this.halo.instanceColor.needsUpdate = true; }
    this.seen = seen;
  }
  dispose() { this.root.removeFromParent(); this.root.traverse(o => { if (o.geometry && o.geometry !== haloGeo) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); }
}
const haloGeo = new THREE.PlaneGeometry(2, 2).rotateX(-LOOK.pitch);
const LANES = {
  neighborhood: [{ ax: 'x', at: 9, w: 1.9 }, { ax: 'x', at: -26, w: 1.9 }, { ax: 'z', at: -27, w: 1.9 }, { ax: 'z', at: 28, w: 1.9 }],
  city: [-2, -1, 0, 1, 2].flatMap(i => [{ ax: 'x', at: i * 18, w: 1.1 }, { ax: 'z', at: i * 18, w: 1.1 }]),
  state: [{ ax: 'x', at: x => 20 + 4 * Math.sin(x * .06), w: 0 }]
};

// Space has no ground: glowing gas far below, with stars at different depths
function spaceFloor(p) {
  const g = new THREE.Group(), N = 26;
  const im = new THREE.InstancedMesh(haloGeo, mats.halo, N); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
  for (let i = 0; i < N; i++) { const s = rr(34, 80); _m4.makeScale(s, s * .7, s * .7).setPosition(rr(-170, 170), rr(-95, -60), rr(-150, 90)); im.setMatrixAt(i, _m4); _c.set(p.space[i % p.space.length]).multiplyScalar(rr(.35, .75)); im.instanceColor.setXYZ(i, _c.r, _c.g, _c.b); }
  im.renderOrder = -30; im.frustumCulled = false; g.add(im);
  const S1 = 900, P = new Float32Array(S1 * 3), Q = new Float32Array(S1 * 3), Z = new Float32Array(S1);
  for (let i = 0; i < S1; i++) { P.set([rr(-190, 190), rr(-90, -14), rr(-190, 130)], i * 3); _c.set(pick(['#ffffff', '#ffe9b0', '#a8d8ff', '#ffb8e0'])); Q.set([_c.r, _c.g, _c.b], i * 3); Z[i] = rnd() < .12 ? rr(3, 5) : rr(1.2, 2.6); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(P, 3)); sg.setAttribute('color', new THREE.BufferAttribute(Q, 3)); sg.setAttribute('z', new THREE.BufferAttribute(Z, 1));
  const st = new THREE.Points(sg, mats.star); st.renderOrder = -28; st.frustumCulled = false; g.add(st); return g;
}
mats.star = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexColors: true, uniforms: { px: { value: 1 }, t: { value: 0 } }, vertexShader: 'attribute float z; uniform float px,t; varying vec3 c; void main(){ c=color*(.75+.25*sin(t*2.+position.x*9.)); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize=z*px; }', fragmentShader: 'varying vec3 c; void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard; gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n }' });

// Things standing between the camera and the UFO open up around it
const peek = { uP: { value: new THREE.Vector3(0, 0, 1e9) }, uR: { value: 100 } };
(() => {
  const m = mats.toon, old = m.onBeforeCompile;
  m.onBeforeCompile = s => { old(s); Object.assign(s.uniforms, peek); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uP; uniform float uR;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if (vViewPosition.z < uP.z) { float pd = distance(gl_FragCoord.xy, uP.xy) / uR; if (pd < .8 || (pd < 1. && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.) < 1.)) discard; }'); };
  Object.assign(mats.line.uniforms, peek);
  mats.line.vertexShader = mats.line.vertexShader.replace('attribute vec3 sn;', 'attribute vec3 sn; varying float vz;').replace('gl_Position =', 'vz = -v.z; gl_Position =');
  mats.line.fragmentShader = mats.line.fragmentShader.replace('uniform vec3 c;', 'uniform vec3 c, uP; uniform float uR; varying float vz;').replace('gl_FragColor', 'if (vz < uP.z && distance(gl_FragCoord.xy, uP.xy) < uR) discard; gl_FragColor');
})();

/* ---------- the UFO ---------- */
const _c2 = new THREE.Color();
const ufo = (() => {
  const g = new THREE.Group(), body = new THREE.Group(), tm = toon(), lm = mats.line.clone(); lm.uniforms = { w: { value: .0052 }, c: { value: new THREE.Color('#2b1840') }, uP: { value: new THREE.Vector3(0, 0, -1) }, uR: { value: 1 } };
  const add = (parts, parent = body, fit = false) => { const q = mergeParts(parts, fit, false), a = new THREE.Mesh(q, tm), b = new THREE.Mesh(q, lm); a.castShadow = true; a.frustumCulled = b.frustumCulled = false; const h = new THREE.Group(); h.add(a, b); parent.add(h); return h; };
  const seg = 28, big = (R, y1, y2, r2, c) => part(new THREE.CylinderGeometry(r2, R, y2 - y1, seg).toNonIndexed(), c, 0, (y1 + y2) / 2, 0, 0, 0, 0);
  add([S(1, '#ff5a7a', 0, 0, 0, 1, .3, 1, 26), O(.98, .13, '#ffd23f', 0, 0, 0, 0, 0, 0, .8, 30), S(.76, '#fff4e2', 0, .1, 0, 1, .34, 1, 24), O(.5, .07, '#ff5a7a', 0, .33, 0, 0, 0, 0, 1, 22), big(.46, -.42, -.24, .6, '#fff4e2'), big(.4, -.44, -.4, .4, '*#fff6a0')]);
  const pilot = add([S(.27, '#6fe07a', 0, .5, 0, 1, 1.05, .95, 16), S(.135, '*#ffffff', 0, .56, .22, 1, 1.05, .6, 12), S(.07, '*#1d1430', 0, .56, .3, 1, 1.1, .5, 10), S(.022, '*#ffffff', .025, .59, .335, 1, 1, .5, 6), part(base('smile', () => new THREE.TorusGeometry(1, .22, 6, 10, PI).rotateZ(PI)), '*#1d1430', 0, .4, .245, -.2, 0, 0, .075, .06, .06), C(.02, .02, .16, '#6fe07a', -.11, .74, 0, 0, 0, .3), C(.02, .02, .16, '#6fe07a', .11, .74, 0, 0, 0, -.3), S(.05, '#ffd23f', -.14, .92, 0, 1, 1, 1, 8), S(.05, '#ffd23f', .14, .92, 0, 1, 1, 1, 8)]);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(.5, 24, 12, 0, TAU, 0, PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 n; varying vec3 v; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec3 n; varying vec3 v; void main(){ float f=1.-abs(dot(n,v)); float s=smoothstep(.93,.95,dot(n,normalize(vec3(-.45,.75,.6)))); gl_FragColor=vec4(mix(vec3(.62,.93,1.),vec3(1.),s), .2+.65*pow(f,2.)+s*.75); }' }));
  dome.position.y = .3; dome.scale.set(1, 1.42, 1); body.add(dome);
  const lights = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 7), new THREE.MeshBasicMaterial(), 9); lights.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(27).fill(1), 3); lights.frustumCulled = false; body.add(lights);
  const shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(1, 36).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#fff6a0', transparent: true, opacity: .26, depthWrite: false, depthTest: false }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(.93, 1, 48).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#fffbd0', transparent: true, opacity: .95, depthWrite: false, depthTest: false }));
  shadowDisc.renderOrder = -9; ring.renderOrder = -8;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.36, 1, 1, 40, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, k: { value: 1 }, c: { value: new THREE.Vector3(1, .9, .36) } }, vertexShader: 'varying float h; varying vec3 n; varying vec3 v; void main(){ h=position.y+.5; vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform float t,k; uniform vec3 c; varying float h; varying vec3 n; varying vec3 v; void main(){ float e=1.-abs(dot(n,v)); float w=smoothstep(.5,.62,abs(fract(h*3.-t*1.6)-.5)*2.); float a=(.1+.2*e*e+.13*w)*(.55+.45*h)*k; gl_FragColor=vec4(mix(c,vec3(1.,1.,.9),w*.6),a*1.25); }' }));
  beam.renderOrder = 5; dome.renderOrder = 6; g.add(body);
  return { g, body, pilot, dome, lights, beam, ring, disc: shadowDisc };
})();

/* ---------- puffs, sparks ---------- */
const puffs = (() => {
  const N = 260, geo = mergeParts([S(1, 'T', 0, 0, 0, 1, 1, 1, 8)], false, false); geo.attributes.fx.array.forEach((_, i, a) => { a[i] = 1; });
  const f = flock(geo, N, false, false); f.body.renderOrder = 4; const L = [];
  return {
    f, L, add(x, y, z, vx, vy, vz, s, life, c, grav = 0, grow = 0) { if (L.length < N) L.push({ x, y, z, vx, vy, vz, s, life, t: 0, c: typeof c === 'string' ? (_c.set(c), [_c.r, _c.g, _c.b]) : c, grav, grow }); },
    burst(x, y, z, n, sp, s, cols, life = .6, up = .6, grav = 0) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, u = Math.random(), v = sp * (.5 + Math.random() * .7); this.add(x, y, z, Math.cos(a) * v, sp * up * u, Math.sin(a) * v, s * (.6 + Math.random() * .7), life * (.7 + Math.random() * .6), cols[i % cols.length], grav); } },
    step(dt) { const M = f.body.instanceMatrix.array, Cc = f.body.instanceColor.array; let n = 0; for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.t += dt; if (p.t > p.life) { L[i] = L[L.length - 1]; L.pop(); } } for (const p of L) { p.vy -= p.grav * dt; const k = 1 - 2.2 * dt; p.vx *= k; p.vz *= k; if (!p.grav) p.vy *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const q = p.t / p.life, s = p.s * (q < .15 ? q / .15 : 1 - ((q - .15) / .85) ** 2); const j = n * 16; M.fill(0, j, j + 16); M[j] = M[j + 5] = M[j + 10] = Math.max(s, .0001); M[j + 12] = p.x; M[j + 13] = p.y; M[j + 14] = p.z; M[j + 15] = 1; Cc.set(p.c, n * 3); n++; } f.count(n); f.body.instanceMatrix.needsUpdate = f.body.instanceColor.needsUpdate = true; }
  };
})();

/* ---------- scene ---------- */
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(LOOK.fov, 2, .5, 900), hemi = new THREE.HemisphereLight('#fff', '#888', 1.6), sun = new THREE.DirectionalLight('#fff', 2);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0012; sun.shadow.radius = 1.5; scene.add(hemi, sun, sun.target, ufo.g, ufo.beam, ufo.ring, ufo.disc, puffs.f.g); scene.background = new THREE.Color('#000');
let world, next, old, renderer;
const toast = { words: [], chips: [], banner: null };
const say = (txt, o = {}) => toast.words.push({ txt, t: 0, life: o.life || 1.1, size: o.size || 26, col: o.col || '#ffffff', x: o.x, y: o.y, z: o.z, up: o.up ?? 1, rot: (Math.random() - .5) * .24 });

function light(a, b, k) { // blend the light and the sky colour from place a to place b
  const L = p => p.sky.concat(p.sun), A = L(a), Bb = L(b), c1 = new THREE.Color(), mix = (t, x, y) => t.set(x).lerp(c1.set(y), k);
  mix(hemi.color, A[0], Bb[0]); mix(hemi.groundColor, A[1], Bb[1]); hemi.intensity = lerp(A[2], Bb[2], k) * 1.25; mix(sun.color, A[3], Bb[3]); sun.intensity = lerp(A[4], Bb[4], k) * 1.05; mix(scene.background, a.bg, b.bg); G.sunDir = [0, 1, 2].map(i => lerp(A[5][i], Bb[5][i], k)); G.space = lerp(a.space ? 1 : 0, b.space ? 1 : 0, k);
  mats.line.uniforms.c.value.set(a.space ? '#140a34' : '#2b1840').lerp(c1.set(b.space ? '#140a34' : '#2b1840'), k);
}
const hoverFor = r => 1.5 + 1.75 * r;
const viewR = () => LOOK.dist * G.r ** .72 * .95;
const progress = () => clamp((G.mass - 1) / (placeK(G.lv) ** POW - 1));
const realSize = () => { const a = Math.log(REAL[G.lv]), b = Math.log(REAL[G.lv + 1]); return Math.exp(lerp(a, b, clamp(Math.log(G.r) / Math.log(placeK(G.lv)), 0, 1.02))); };

function enter(i, r = 1) { // go straight to a place
  for (const w of [world, next, old]) if (w) w.dispose(); next = old = null; puffs.L.length = 0;
  world = new World(i).finish(); scene.add(world.root); Object.assign(G, { lv: i, r, mass: r ** POW, x: i ? 0 : PLACES[0].start[0], z: i ? 0 : PLACES[0].start[1], vx: 0, vz: 0, hover: hoverFor(r), big: 0, refillT: 0, msg: 0, jt: 0 });
  G.cam.m = 1; G.cam.x = G.x; G.cam.z = G.z; light(world.p, world.p, 0); G.known = world.sizes.filter(t => t.s < r * FIT).length; toast.chips.length = 0; snd.setSong(i);
}
function banner(txt, sub, life = 2.4) { toast.banner = { txt, sub, t: 0, life }; }

/* ---------- playing ---------- */
function take(o, boost = 1, delay = 0) { if (o.st) return; o.st = 1; o.a = 0; o.delay = delay; o.dur = (.4 + .42 * Math.min(1.2, o.t.s / G.r)) / boost * (o.t.slow && boost === 1 ? o.t.slow : 1); o.sx = o.x; o.sz = o.z; o.sy = o.cy ?? o.y0; o.ang = Math.atan2(o.z - G.z, o.x - G.x); o.rad = Math.hypot(o.z - G.z, o.x - G.x); o.ry0 = o.ryN ?? o.ry; if (boost === 1) snd.slurp(clamp(o.t.s / G.r, 0, 1.1), o.t, o.dur, delay); if (o.kids) for (const k of o.kids) if (!k.st && Math.hypot(k.x - k.bx, k.z - k.bz) < 6) take(k, 1, Math.random() * .25); }
function swallow(o) {
  const q = clamp(o.t.s / G.r, 0, 1.1), t = o.t; o.st = 2; G.eaten++; G.combo = G.comboT > 0 ? G.combo + 1 : 0; G.comboT = 1.1; G.sqV -= 2.2 + q * 7; G.last = G.t;
  if (t.s > G.bestS || G.bestLv !== G.lv) { G.bestS = t.s; G.bestLv = G.lv; G.best = t.name; }
  if (G.mode === 'play') snd.bite(q, G.combo); const cols = [o.c.every(v => v === 1) ? '#fff6a0' : o.c, '#ffffff', '#ffd23f'];
  puffs.burst(G.x, G.hover - G.r * .4, G.z, 3 + Math.round(q * 9), G.r * (2 + q * 3), G.r * (.05 + q * .07), cols, .45, -.3);
  if (G.mode === 'play') {
    G.mass += PLACES[G.lv].gain * (t.home ? .6 : 1) * t.s ** POW * G.r ** .45 * (o.kidOf ? .5 : 1);
    if (!G.seen.has(t.name) || t.home || t.slab) { G.seen.add(t.name); say(t.name + '!', { x: G.x, y: G.hover + G.r * 1.3, z: G.z, size: 20 + q * 12, col: t.home ? '#ffe14a' : '#ffffff', life: t.home ? 2.4 : 1.2 }); }
    else if (q > .74 && Math.random() < .45) say(pick(['GULP!', 'SLURP!', 'YOINK!', 'ZWOOP!', 'YUM!', 'MUNCH!']), { x: G.x + G.r * .9, y: G.hover + G.r * .9, z: G.z, size: 26 + q * 12, col: pick(['#ffe14a', '#7ff0ff', '#ff9ad0']) });
  }
}
function move(dt) {
  const s = G.stick, L = Math.hypot(s.x, s.y), sp = 10.5 * G.r ** .72, k = 1 - Math.exp(-dt * 7);
  G.vx = lerp(G.vx, s.x * sp, k); G.vz = lerp(G.vz, s.y * sp, k); G.x += G.vx * dt; G.z += G.vz * dt;
  const p = world.p, [A, Bz] = p.bounds, m = p.space || G.lv ? 0 : G.r * .5;
  if (p.round) { const d = Math.hypot(G.x, G.z); if (d > A) { G.x *= A / d; G.z *= A / d; } } else { G.x = clamp(G.x, -A + m, A - m); G.z = clamp(G.z, -Bz + m, Bz - m); }
  G.tilt[0] = lerp(G.tilt[0], G.vz / sp * .3, k); G.tilt[1] = lerp(G.tilt[1], -G.vx / sp * .34, k); G.moving = L;
}
function stepWorld(w, dt, active) {
  const r = G.r, R = r * 1.25, near = 4 * r, space = w.p.space; let lift = hoverFor(r), food = 0, bigOne = null; const vr = viewR() * 1.35;
  for (const o of w.objs) {
    if (o.st === 2) continue; const t = o.t;
    if (o.pop < 1) { if (o.pd > 0) { o.pd -= dt; o.pop = 0; continue; } if (o.pop === 0) o.pop = .001; o.pop = Math.min(1, o.pop + dt * 2.6); o.dirty = true; }
    const pk = o.pop < 1 ? Math.max(.001, backOut(o.pop)) : 1;
    if (o.st === 1) {
      if (o.delay > 0) { o.delay -= dt; } else {
        o.a += dt / o.dur; const a = Math.min(1, o.a), e = a * a * (3 - 2 * a), hy = G.hover - r * .45, ang = o.ang + e * e * 5, rad = o.rad * (1 - e) ** 1.2, up = a ** 1.7, sh = 1 - smooth(.5, 1, a) * .96;
        const st = 1 + .55 * Math.sin(a * PI) * (1 - .4 * a); o.x = G.x + Math.cos(ang) * rad; o.z = G.z + Math.sin(ang) * rad;
        const cap = Math.min(1, lerp(1, r * .5 / Math.max(t.w, .001), a)); // squeeze to fit the hatch
        w.mat(o, o.x, lerp(o.sy, hy, up), o.z, o.ry0 + e * e * 9, o.s * sh * Math.min(1, cap * 1.3) / Math.sqrt(st), o.s * sh * st * Math.min(1, cap * 1.6), o.s * sh * Math.min(1, cap * 1.3) / Math.sqrt(st), Math.sin(a * 9) * .25 * a, Math.cos(a * 8) * .25 * a);
        if (o.a >= 1) swallow(o); continue;
      }
    }
    // everyday life
    if (t.mv && !G.freeze) {
      o.dirty = true; const dx = o.x - G.x, dz = o.z - G.z;
      if (t.mv === 'drive') w.lane(o, dt * (.8 + Math.min(1, t.s)));
      else if (t.mv === 'drift') { o.x = o.bx + Math.sin(G.t * .35 + o.ph) * (1 + t.s * .5); o.z = o.bz + Math.cos(G.t * .28 + o.ph * 2) * (.7 + t.s * .35); }
      else if (t.mv === 'fly') { o.x += o.vx * dt; o.z += o.vz * dt; if (!w.inside(o.x, o.z, -6)) { const [A, Bz] = w.p.bounds; o.x = -Math.sign(o.vx) * A; o.z = clamp(-o.z * .5, -Bz, Bz) * .8; o.pop = 0; } }
      else if (t.mv === 'wander') { o.x = o.bx + Math.sin(G.t * .3 + o.ph) * 5; o.z = o.bz + Math.sin(G.t * .43 + o.ph * 3) * 4; }
      else if (t.mv === 'flee') { const d = Math.hypot(dx, dz) || 1, scared = active && d < 3 * r + 3, v = scared ? 3.4 + t.s * 1.5 : 0; const tx = scared ? dx / d * v + Math.sin(G.t * 5 + o.ph) * 1.2 : Math.sin(G.t * .3 + o.ph) > .5 ? Math.sin(o.ph * 9 + Math.floor(G.t * .3)) * .9 : 0, tz = scared ? dz / d * v : tx * Math.cos(o.ph * 7); o.vx = lerp(o.vx, tx, dt * 6); o.vz = lerp(o.vz, tz, dt * 6); const nx = o.x + o.vx * dt, nz = o.z + o.vz * dt; if (w.inside(nx, nz, 1) && (w.p.id !== 'state' || inPoly(statePts, nx, nz))) { o.x = nx; o.z = nz; } const V = Math.hypot(o.vx, o.vz); if (V > .3) o.ry = Math.atan2(o.vx, o.vz) + (t.side ? -PI / 2 : 0); o.run = V; }
    }
    if (t.spin) { o.dirty = true; if (!space || t.spin > .55 && !t.halo) o.ry += t.spin * dt; }
    const dx = o.x - G.x, dz = o.z - G.z, d = Math.hypot(dx, dz), fits = t.s <= r * FIT;
    let hop = 0, tx = 0, tz = 0, sq = 1;
    if (active) {
      const cu = (o.cy ?? o.y0);
      if (fits) {
        if (d < vr) { if (t.s > r * .28) food++; }
        if (d < R + Math.min(t.w, r) * .35 && o.pop >= 1) { take(o); continue; }
        if (d < R * 1.9 && !t.slab) { const f = (1 - d / (R * 1.9)) * 9 * r ** .7 * dt / (d || 1); o.x -= dx * f; o.z -= dz * f; o.bx -= dx * f; o.bz -= dz * f; o.dirty = true; }
        if (d < near && !t.slab) { const n = 1 - d / near; hop = Math.abs(Math.sin(G.t * 13 + o.ph)) * n * Math.min(t.h * .3, .5 * r); tz = Math.sin(G.t * 17 + o.ph) * .13 * n; o.dirty = true; o.was = 1; } else if (o.was) { o.was = 0; o.dirty = true; }
      } else {
        const reach = Math.max(t.w * .85, .3); if (d < R + reach) { bigOne = !bigOne || t.s < bigOne.t.s ? o : bigOne; o.wob = Math.min(1, o.wob + dt * 5); }
        if (!space && !t.slab && !t.y && d < reach + r * .8) { const top = cu + t.h, need = top + r * .4; if (need < hoverFor(r) + 3 * r + 1) lift = Math.max(lift, need); else { const pen = reach + r * .8 - d; const f = Math.min(1, dt * 7) * pen / (d || 1); G.x -= dx * f; G.z -= dz * f; } }
      }
    }
    if (o.wob > 0) { o.wob = Math.max(0, o.wob - dt * 2.5); tz += Math.sin(G.t * 26 + o.ph) * .045 * o.wob; sq += Math.sin(G.t * 21) * .05 * o.wob; hop += .04 * o.s * o.wob; o.dirty = true; }
    if (o.jump > 0) { o.jump -= dt * 1.5; hop += Math.sin(clamp(o.jump) * PI) * Math.min(o.s * .6, r); o.dirty = true; }
    if (o.run > .3) hop += Math.abs(Math.sin(G.t * 12 + o.ph)) * .28 * o.s;
    if (space) o.dirty = true;
    if (o.dirty) { o.cy = o.y0 + (space ? Math.sin(G.t * .9 + o.ph) * .12 * o.s : 0); o.ryN = space && t.spin && !(t.spin > .55 && !t.halo) ? o.ry + Math.sin(G.t * (.4 + t.spin) + o.ph) * .5 : o.ry; w.mat(o, o.x, o.cy + hop, o.z, o.ryN, o.s * pk / Math.sqrt(sq), o.s * pk * sq, o.s * pk / Math.sqrt(sq), tx, tz + (space ? Math.sin(G.t * .7 + o.ph) * .05 : 0)); if (!t.mv && !t.spin && !space && pk === 1) o.dirty = false; }
  }
  if (!active) return;
  G.hover = lerp(G.hover, lift, 1 - Math.exp(-dt * 6)); G.food = food;
  G.big = bigOne ? Math.min(1, G.big + dt * 6) : Math.max(0, G.big - dt * 5);
  if (bigOne && !G.wasBig && !bigOne.t.home) { snd.tooBig(); if (G.msg < 4) { G.msg++; say('Too big!', { x: G.x, y: 0, z: G.z + R * 1.5, size: 24, col: '#ffb0a0', up: -.4 }); } } G.wasBig = !!bigOne;
  G.refillT = (G.refillT || 0) - dt; if (G.refillT < 0) { G.refillT = .22; if (food < 9) for (let i = 0; i < 2; i++) w.refill({ x: G.x, z: G.z, r: viewR() }); }
}
function grow(dt) {
  const K1 = placeK(G.lv), want = G.mass ** (1 / POW); G.rv = (G.rv || 0) + ((want - G.r) * 90 - (G.rv || 0) * 13) * dt; G.r = Math.max(.9, G.r + G.rv * dt);
  while (G.known < world.sizes.length && world.sizes[G.known].s < G.r * FIT) { const t = world.sizes[G.known++]; if (t.slab && toast.chips.some(c => c.slab)) continue; if (t.s > .95) { toast.chips.push({ txt: t.slab ? 'whole states' : t.name.toLowerCase().replace(/^the |^a /, ''), t: 0, slab: t.slab }); snd.level(); for (const o of t.list) if (!o.st) o.jump = 1; } }
  if (G.mass >= K1 ** POW) startJump();
}

/* ---------- the jump to the next place ---------- */
function startJump() {
  G.mode = 'jump'; G.jt = 0; G.js = 0; G.fin = G.lv === 8; toast.chips.length = 0; snd.duck(.25); snd.rise(1.5); banner(G.lv < 8 ? `You outgrew ${world.p.name.toLowerCase()}!` : 'Nothing left but you!', '', 1.7);
  const R = viewR() * 1.7; let n = 0; for (const o of world.objs) if (!o.st) { const d = Math.hypot(o.x - G.x, o.z - G.z); if (d < R || G.lv === 8) { take(o, 1.1, d / R * .75); n++; } }
}
function jumpStep(dt) {
  G.jt += dt; const t = G.jt, last = G.fin; G.vx *= 1 - 4 * dt; G.vz *= 1 - 4 * dt; G.x += G.vx * dt; G.z += G.vz * dt; G.tilt[0] *= 1 - 5 * dt; G.tilt[1] *= 1 - 5 * dt; G.spinUp = smooth(0, 1.4, t) * (1 - smooth(3.4, 4.4, t));
  if (last) return finale(dt);
  if (next) next.slice(6);
  if (G.js === 0 && t > 1.62) { // swap: the old place becomes tiny inside the new one
    G.js = 1; const K1 = G.r; if (!next) next = new World(G.lv + 1); next.finish(); old = world; world = next; next = null; scene.add(world.root); puffs.L.length = 0;
    old.root.scale.setScalar(1 / K1); if (old.shade) old.shade.visible = false; old.floor.traverse(o => { if (o.isMesh) o.renderOrder += 6; }); if (old.p.space) old.floor.visible = false;
    G.x /= K1; G.z /= K1; G.vx = G.vz = 0; G.cam.x /= K1; G.cam.z /= K1; G.cam.y /= K1; for (const w of toast.words) { w.x /= K1; w.y /= K1; w.z /= K1; } G.hover = G.hover / K1; G.m0 = LOOK.dist * K1 ** .72 / K1 / LOOK.dist; G.lv++; G.r = 1; G.rv = 0; G.mass = 1; G.cam.m = G.m0; G.known = world.sizes.filter(q => q.s < FIT).length; G.msg = 0; snd.setSong(G.lv);
    for (const o of world.objs) { o.pop = 0; o.pd = o.t.home ? (old.p.space ? .32 : 1.28) : .3 + Math.hypot(o.x, o.z) * .021 + Math.random() * .12; } world.floor.scale.setScalar(world.p.space ? .7 : .05); G.freeze = true; if (world.deco) world.deco.visible = false; snd.pops(26, 1.5); save();
  }
  if (G.js >= 1) {
    const u = t - 1.62, far = 3.5; G.cam.m = u < 1.5 ? Math.exp(lerp(Math.log(G.m0), Math.log(far), smooth(0, 1.5, u))) : Math.exp(lerp(Math.log(far), 0, smooth(2.0, 3.3, u)));
    light(PLACES[G.lv - 1], PLACES[G.lv], smooth(.05, .8, u)); world.floor.scale.setScalar(world.p.space ? .7 + .3 * easeOut(clamp(u / 1.5)) : Math.max(.05, easeOut(clamp(u / .9)))); G.hover = lerp(G.hover, hoverFor(1) + 1.2 * Math.sin(clamp(u / 3.2) * PI) * 2, 1 - Math.exp(-dt * 5));
    if (old && u > 1.1) old.root.scale.y = old.root.scale.x * Math.max(.02, 1 - (u - 1.1) / .18);
    if (G.js === 1 && u > .8 && world.deco) { world.deco.visible = true; world.deco.scale.y = .01; } if (world.deco && world.deco.visible) world.deco.scale.y = Math.min(1, Math.max(.01, backOut(clamp((u - .8) * 1.8))));
    if (G.js === 1 && u > (old.p.space ? .32 : 1.28)) { G.js = 2; old.dispose(); old = null; const h = world.objs.find(o => o.t.home); snd.thump(); puffs.burst(0, 1, 0, 40, u < 1 ? 8 : 13, u < 1 ? .6 : 1.5, world.p.space ? ['#ffffff', '#ffe9a0', '#a8d8ff'] : ['#ffffff', '#fff6e0', '#ffe9c0'], .8, .35); }
    if (G.js === 2 && u > 1.75) { G.js = 3; snd.fanfare(); banner(world.p.name, G.lv === 5 ? 'Off the ground at last' : '', 2.6); }
    if (u > 2.9) { G.freeze = false; }
    if (u > 3.0) { G.mode = 'play'; snd.duck(1); G.jend = u; }
  }
}
function finale(dt) {
  const t = G.jt, p = world.p;
  if (t > 1.6) { const k = smooth(1.6, 2.6, t); scene.background.set(p.bg).lerp(_c.set('#05030c'), k); world.floor.scale.setScalar(Math.max(.001, 1 - k)); world.floor.visible = k < 1; G.cam.m = lerp(1, .8, smooth(1.8, 3, t)); }
  if (G.js === 0 && t > 3.0) { G.js = 1; banner('Uh oh...', '', 1.3); }
  if (G.js === 1 && t > 4.4) { G.js = 2; snd.burp(); say('BUUURP!', { x: G.x + G.r * 1.5, y: G.hover + G.r * 1.2, z: G.z, size: 58, col: '#a8ff8a', life: 1.6 }); G.sqV = 16; }
  if (G.js >= 2) { const u = t - 4.4; if (u < 1.2) G.shiver = 1 - u / 1.2; if (Math.random() < .9 && u < 1.6) for (let i = 0; i < 4; i++) { const a = Math.random() * TAU; puffs.add(G.x, G.hover, G.z, Math.cos(a) * rr(20, 70), rr(-20, 25), Math.sin(a) * rr(20, 70), rr(.3, 1.6), rr(1, 2.2), pick([...bright, '#ffffff'])); } }
  if (G.js === 2 && t > 5.3) { G.js = 3; snd.setSong(8); snd.fanfare(); }
  if (t > 5.2) { const k = easeOut(clamp((t - 5.2) / 1.6)); G.flash = 1 - clamp((t - 5.2) / .7); world.floor.scale.setScalar(.55 + .45 * k); world.floor.visible = true; scene.background.set('#05030c').lerp(_c.set('#2a1650'), k); G.cam.m = lerp(.8, 1.25, k); }
  if (t > 6.6 && G.mode !== 'end') { G.mode = 'end'; G.endT = 0; snd.duck(1); clearSave(); }
}

/* ---------- every frame ---------- */
function frame(dt) {
  G.t += dt; mats.star.uniforms.t.value = G.t; if (G.comboT > 0) G.comboT -= dt;
  const live = G.mode === 'play' && !G.paused;
  if (!G.paused) {
    if (G.mode === 'play') { G.time += dt; move(dt); if (G.jend) { G.jend += dt; const u = G.jend; G.cam.m = Math.exp(lerp(Math.log(3.5), 0, smooth(2.0, 3.3, u))); if (u > 3.3) { G.jend = 0; G.cam.m = 1; light(world.p, world.p, 0); } } }
    if (G.mode === 'jump' || G.mode === 'end') { if (G.mode === 'jump') G.time += dt; jumpStep(dt); }
    stepWorld(world, dt, live); if (old) stepWorld(old, dt, false);
    if (live) { grow(dt); if (G.mode === 'play' && G.lv < 8 && progress() > .55) { if (!next) next = new World(G.lv + 1); if (!next.done) next.slice(2); } }
    puffs.step(dt);
  }
  G.sqV += (-G.sq * 260 - G.sqV * 13) * dt; G.sq += G.sqV * dt; G.sq = clamp(G.sq, -.4, .5);
  place(dt);
}
function place(dt) {
  const r = G.r, asp = cam.aspect, D1 = LOOK.dist * r ** .72 * G.cam.m * (asp < 1.4 ? Math.min(1.9, 1.4 / asp) : 1), k = 1 - Math.exp(-dt * 6);
  G.cam.x = lerp(G.cam.x, G.x + G.vx * .12, k); G.cam.z = lerp(G.cam.z, G.z + G.vz * .1, k); const ty = G.hover * .7 - (G.mode === 'end' ? D1 * .1 : 0); G.cam.y = lerp(G.cam.y, ty, k * .8);
  const title = G.mode === 'title' ? 1 : 0; G.cam.tt = lerp(G.cam.tt ?? title, title, k * .5); const D = D1 * (1 - .32 * G.cam.tt);
  cam.position.set(G.cam.x - D * .0 * G.cam.tt, G.cam.y + D * Math.sin(LOOK.pitch), G.cam.z + D * Math.cos(LOOK.pitch)); cam.lookAt(G.cam.x, G.cam.y, G.cam.z); cam.near = D * .06; cam.far = D * 5 + 260; if (G.cam.tt > .001) cam.setViewOffset(1000 * asp, 1000, asp > 1.15 ? -230 * asp * G.cam.tt : 0, asp > 1.15 ? 20 * G.cam.tt : -40 * G.cam.tt, 1000 * asp, 1000); else if (cam.view) cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  // UFO
  const bob = Math.sin(G.t * 2.4) * .09 * r, y = G.hover + bob, sh = G.big * .05 + (G.shiver || 0) * .12, j = (Math.random() - .5) * sh * r;
  ufo.g.position.set(G.x + j, y, G.z + j * .6); ufo.g.scale.set(r * (1 - G.sq * .5), r * (1 + G.sq), r * (1 - G.sq * .5)); ufo.body.rotation.set(G.tilt[0] + Math.sin(G.t * 1.7) * .03, 0, G.tilt[1] + Math.cos(G.t * 1.3) * .03);
  ufo.pilot.rotation.set(clamp(G.tilt[0] * .6, -.3, .3) + (G.big ? Math.sin(G.t * 30) * .05 : 0), clamp(-G.tilt[1] * 2.4, -.8, .8), 0); ufo.pilot.position.y = Math.max(0, -G.sq) * .1;
  G.spin = (G.spin || 0) + dt * (1.2 + (G.moving || 0) * 1.6 + (G.comboT > 0 ? 3 : 0) + (G.spinUp || 0) * 22);
  for (let i = 0; i < 9; i++) { const a = G.spin + i * TAU / 9, on = i <= G.lv || G.mode === 'end'; _m4.makeScale(.115, .1, .115).setPosition(Math.cos(a) * 1.0, .1, Math.sin(a) * 1.0); ufo.lights.setMatrixAt(i, _m4); _c.set(on ? '#ffffff' : '#8a3a5a'); if (on) _c.lerp(_c2.set(['#ff4d8a', '#3ad0ff', '#5cf08a'][i % 3]), .55 + .45 * Math.sin(G.t * 7 + i * 2)); ufo.lights.instanceColor.setXYZ(i, _c.r, _c.g, _c.b); } ufo.lights.instanceMatrix.needsUpdate = ufo.lights.instanceColor.needsUpdate = true;
  const base0 = world.p.space ? -r * .55 : world.p.id === 'country' && onLand(G.x, G.z) ? 1.15 : .02, R = r * 1.25 * (1 + .02 * Math.sin(G.t * 8)) * G.beam, H = Math.max(.1, y - r * .42 - base0); const off = G.mode === 'end' || (G.fin && G.mode === 'jump' && G.jt > 2);
  ufo.beam.visible = ufo.ring.visible = ufo.disc.visible = !off; ufo.beam.position.set(G.x + j, base0 + H / 2, G.z); ufo.beam.scale.set(R, H, R); ufo.beam.material.uniforms.t.value = G.t * (1 + (G.spinUp || 0)); ufo.beam.material.uniforms.k.value = (G.comboT > 0 ? 1.5 : 1.15) + G.big * .5; ufo.ring.position.set(G.x, base0 + .01, G.z); ufo.ring.scale.setScalar(R); ufo.disc.position.set(G.x, base0, G.z); ufo.disc.scale.setScalar(R); ufo.ring.material.color.set(G.big > .5 ? '#ffb0a0' : '#fffbd0');
  const gs = G.space || 0; ufo.beam.material.uniforms.c.value.set(lerp(1, .3, gs), lerp(.9, .95, gs), lerp(.36, 1, gs)); ufo.disc.material.color.set('#fff6a0').lerp(_c2.set('#4af0ff'), gs);
  // sun follows the view
  const sd = G.sunDir, sr = D * .95; sun.target.position.set(G.cam.x, 0, G.cam.z); sun.target.updateMatrixWorld(); sun.position.set(G.cam.x + sd[0] * sr * 1.6, sd[1] * sr * 1.6 + 6, G.cam.z + sd[2] * sr * 1.6); const sc = sun.shadow.camera; sc.left = -sr * 1.15; sc.right = sr * 1.15; sc.top = sr; sc.bottom = -sr; sc.near = .1; sc.far = sr * 5 + 40; sc.updateProjectionMatrix(); sun.castShadow = !!world.p.shadow && quality.shadow; if (world.shade) { world.shade.position.set(G.cam.x, .01, G.cam.z); world.shade.visible = quality.shadow; }
  scene.updateMatrixWorld(); world.draw(cam); if (old) old.draw(cam);
  _v.set(G.x, y, G.z).project(cam); peek.uP.value.set((_v.x + 1) / 2 * quality.w, (_v.y + 1) / 2 * quality.h, D * .82); _w.set(G.x + r, y, G.z).project(cam); peek.uR.value = Math.abs(_w.x - _v.x) / 2 * quality.w * 1.9; if (world.p.space || G.mode !== 'play') peek.uP.value.z = -1;
}
const quality = { shadow: true, w: 1, h: 1, dpr: 2 };
const SAVE = 'saucer-snacker-1';
function save() { try { localStorage.setItem(SAVE, JSON.stringify({ lv: G.lv, time: G.time, eaten: G.eaten })); } catch (e) { } }
function loadSave() { try { const s = JSON.parse(localStorage.getItem(SAVE)); return s && s.lv > 0 && s.lv < 9 ? s : null; } catch (e) { return null; } }
function clearSave() { try { localStorage.removeItem(SAVE); } catch (e) { } }
function startGame(lv = 0, s) { snd.init(); snd.play(true); if (world.i !== lv || G.r !== 1 || G.mode !== 'title') enter(lv); Object.assign(G, { mode: 'play', paused: false, time: s ? s.time : 0, eaten: s ? s.eaten : 0, bestS: 0, best: '', jend: 0, freeze: false, spinUp: 0, shiver: 0, fin: false, flash: 0 }); if (!s) G.seen.clear(); snd.setSong(lv); snd.duck(1); banner(world.p.name, lv === 0 ? 'Drag anywhere to fly' : '', 2.6); }
