// The freight train: one six-axle locomotive and seven cars, all sharing one weathered-paint material.
'use strict';
class Train {
  constructor(world) { this.w = world; this.on = false; this.s = -1e4; this.dir = 1; this.v = 17; }
  async build() {
    const W = this.w, ao = {}; for (const k of ['loco', 'hopper', 'boxcar', 'tank', 'gondola', 'truck2', 'truck3', 'wheel2', 'wheel3']) { ao[k] = await tex('ao_' + k, { wrap: false, aniso: 4 }); }
    this.lamp = { value: 1 };
    const mat = (k, spin) => patch(new T3.MeshStandardMaterial({ roughness: 1, metalness: 1 }), { key: 'train' + (spin ? 1 : 0), under: false, uniforms: { ao: { value: ao[k] }, lamp: this.lamp },
      vhead: 'attribute vec4 aCol, aMat; attribute vec2 uv1; varying vec4 vC, vMt; varying vec2 vA; varying vec3 vL, vN0; varying float vS;', vbody: `vC = aCol; vMt = aMat; vA = uv; vL = position; vN0 = abs(normal);\n#ifdef USE_INSTANCING\n vS = instanceMatrix[3].x * 0. + float(gl_InstanceID) * 1.7;\n#else\n vS = modelMatrix[3].y * 0. + ${k.length}.3;\n#endif`,
      fhead: 'uniform sampler2D ao; uniform float lamp; varying vec4 vC, vMt; varying vec2 vA; varying vec3 vL, vN0; varying float vS; float dirt, rst, aoV;\n',
      color: `{ vec3 base = pow(vC.rgb, vec3(2.2)); aoV = texture(ao, vA).r; vec2 p = vN0.y > .7 ? vL.xz : vN0.x > .75 ? vL.zy + 7. : vL.xy; p += vS;
        vec4 a = texture(uNoise, p * .11), b = texture(uNoise, p * .47), c = texture(uNoise, p * 1.9), st = texture(uNoise, vec2(p.x * .85, p.y * .035)); float w = vMt.b;
        ${spin ? 'float wr = length(vL.xy); float wa = atan(vL.y, vL.x); vec4 rs = texture(uNoise, vec2(wa * .9, wr * 3.)), rg = texture(uNoise, vec2(wa * .08, wr * 9.)); a = rs; aoV = mix(.45, 1., aoV); dirt = .30 * b.r + .35 * smoothstep(.45, .75, rs.g); base *= .75 + .55 * rg.r; if (vMt.g < .5) base = mix(base, vec3(.17, .10, .065), .45 * smoothstep(.4, .7, rg.b));' : 'dirt = w * clamp(smoothstep(2.6, .5, vL.y) * (.35 + .8 * a.r) + smoothstep(.55, .8, st.g) * .40 + (vN0.y > .7 ? .35 : 0.) * b.g, 0., .85);'}
        vec4 fn = texture(uNoise, p * 5.3); rst = w * step(.5, vC.a) * step(.8, w) * (smoothstep(.72, .80, b.b * .46 + c.g * .34 + fn.r * .16 + a.a * .20 + .06 * smoothstep(2., .9, vL.y)) + smoothstep(.76, .90, st.a) * .35);
        base *= (.80 + .40 * a.r) * (.90 + .20 * texture(uNoise, p * 7.).g); base = mix(base, vec3(dot(base, vec3(.33))) * 1.15 + .01, .18 * w); base = mix(base, vec3(.155, .125, .092) * (.7 + .6 * c.r), dirt * .62); base = mix(base, mix(vec3(.10, .040, .020), vec3(.22, .095, .04), c.b), clamp(rst, 0., 1.));
        diffuseColor.rgb = base * mix(1., aoV, .45); }`,
      rough: 'roughnessFactor = clamp(vMt.r + dirt * .42 + rst * .4 + (texture(uNoise, vL.xy * 2.7).r - .5) * .12, .04, 1.);', metal: 'metalnessFactor = vMt.g * (1. - .6 * dirt);',
      end: 'outgoingLight *= mix(.65, 1., aoV); outgoingLight = mix(outgoingLight, vec3(1., .93, .78) * 6. * lamp, vMt.a);' });
    this.mats = {}; for (const k in ao) this.mats[k] = mat(k, k[0] == 'w');
    // running order; half = half length over couplers, tr = truck offset from centre
    const T = { loco: { half: 10.96, tr: 6.8 }, hopper: { half: 8.84, tr: 5.75 }, boxcar: { half: 8.54, tr: 5.3 }, tank: { half: 8.44, tr: 5.2 }, gondola: { half: 8.34, tr: 5.1 } };
    const order = [['loco'], ['hopper'], ['boxcar'], ['tank'], ['gondola'], ['boxcar', [.62, .40, .05]], ['hopper', [.30, .33, .36]], ['tank', [.62, .62, .60]]];
    this.cars = []; this.axles = []; let s = 0; const geo = {}; for (const k in T) geo[k] = W.geo(k);
    order.forEach(([k, tint], ci) => {
      let g = geo[k]; if (tint) { g = g.clone(); const a = g.attributes.aCol, n = a.count, d = new Uint8Array(n * 4), tc = tint.map(v => Math.pow(v, 1 / 2.2) * 255); for (let i = 0; i < n; i++) { const f = a.getW(i) > .5; d[i * 4] = f ? tc[0] : a.getX(i) * 255; d[i * 4 + 1] = f ? tc[1] : a.getY(i) * 255; d[i * 4 + 2] = f ? tc[2] : a.getZ(i) * 255; d[i * 4 + 3] = f ? 255 : 0; } g.setAttribute('aCol', new T3.BufferAttribute(d, 4, true)); }
      const m = new T3.Mesh(g, this.mats[k]); m.castShadow = m.receiveShadow = true; const q = T[k], o = new T3.Group(); o.add(m); this.decals(k, ci, o); W.scene.add(o); const c = s + q.half; s += q.half * 2 - .10;
      const car = { k, o, c, half: q.half, tr: q.tr, seed: ci * 1.7 }; this.cars.push(car);
      for (const t of [1, -1]) for (const a of k == 'loco' ? [1.85, 0, -1.85] : [.89, -.89]) this.axles.push({ s: c - t * q.tr - a, R: k == 'loco' ? .53 : .457, big: k == 'loco', car, lift: 0 });
    });
    this.len = s; this.axles.sort((a, b) => a.s - b.s);
    const im = (k, n) => { const m = new T3.InstancedMesh(W.geo(k), this.mats[k], n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; W.scene.add(m); return m; };
    this.t3 = im('truck3', 2); this.t2 = im('truck2', (order.length - 1) * 2); this.w3 = im('wheel3', 6); this.w2 = im('wheel2', (order.length - 1) * 4);
    // lamp glare
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,250,235,1)'); g.addColorStop(.08, 'rgba(255,240,205,.75)'); g.addColorStop(.3, 'rgba(255,225,170,.16)'); g.addColorStop(1, 'rgba(255,215,150,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const gt = new T3.CanvasTexture(c); this.glare = [[10.75, 4.17, .13], [10.75, 4.17, -.13], [10.2, 1.74, .98], [10.2, 1.74, -.98]].map(p => { const q = new T3.Sprite(new T3.SpriteMaterial({ map: gt, blending: T3.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); q.position.set(...p); q.renderOrder = 20; this.cars[0].o.add(q); return q; });
    this.glare[0].position.x = this.glare[1].position.x = 8.75; this.show(false);
  }
  decals(k, ci, o) {
    const c = document.createElement('canvas'), W = 2048, H = 512; c.width = W; c.height = H; const x = c.getContext('2d'), P = [], put = (cx, cy, w, h, z, u) => P.push([cx, cy, w, h, z, u]);
    const txt = (s, px, py, size, col, font = '700', fam = '"Barlow Semi Condensed","Arial Narrow",Arial,sans-serif', al = 'left') => { x.font = `${font} ${size}px ${fam}`; x.fillStyle = col; x.textAlign = al; x.textBaseline = 'middle'; x.fillText(s, px, py); };
    const cream = '#e9d6a6', ink = '#efeee6', dk = '#1a1a1a'; let num = 4017;
    if (k == 'loco') {
      x.font = '700 250px Georgia,"Times New Roman",serif'; x.letterSpacing = '26px'; x.fillStyle = cream; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('CEDAR RIVER', 1024, 140); x.letterSpacing = '0px'; txt('4017', 20, 400, 200, cream, '700', 'Georgia,serif'); txt('4017', 700, 400, 150, dk, '700'); 
      put(-1.0, 2.72, 7.6, .95, .945, [0, 0, 1, .53]); put(6.6, 2.68, .95, .42, 1.426, [0, .58, .225, .98]); this.board = [.33, .60, .50, .96];
    } else {
      const n = 20140 + ci * 137, a = ink; txt(`CRRX`, 20, 80, 150, a); txt(String(n), 20, 220, 150, a); ['CAPY 200000 LB', 'LD LMT 202800 LB', 'LT WT 60200 LB'].forEach((s, i) => txt(s, 24, 330 + i * 60, 50, a, '600'));
      if (k == 'hopper') { txt('PRAIRIE GRAIN CO.', 700, 150, 190, ci == 6 ? ink : '#7a1d16'); x.fillStyle = ci == 6 ? ink : '#7a1d16'; x.fillRect(700, 270, 1240, 16); if (ci != 6) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#2b2a28'; x.fillRect(0, 0, 620, 512); x.globalCompositeOperation = 'source-over'; } put(-4.6, 2.55, 2.0, 1.65 * 512 / 620 * .98, 1.565, [0, 0, .303, 1]); put(1.6, 3.0, 6.2, 1.05, 1.60, [.335, .08, .96, .62]); }
      if (k == 'boxcar') { x.save(); x.fillStyle = ci == 5 ? '#23201c' : ink; x.beginPath(); x.arc(1000, 170, 130, 0, 7); x.lineWidth = 22; x.strokeStyle = x.fillStyle; x.stroke(); x.restore(); txt('CR', 1000, 178, 150, ci == 5 ? '#23201c' : ink, '700', 'Georgia,serif', 'center'); txt('Every Mile Matters', 1190, 170, 100, ci == 5 ? '#23201c' : ink, 'italic 600', 'Georgia,serif'); if (ci == 5) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#23201c'; x.fillRect(0, 0, 620, 512); x.globalCompositeOperation = 'source-over'; } put(-6.35, 2.55, 1.55, 1.3, 1.516, [0, 0, .303, 1]); put(4.75, 3.2, 5.4, 1.45, 1.516, [.41, .02, .98, .64]); }
      if (k == 'tank') { if (ci == 7) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#23201c'; x.fillRect(0, 0, 2048, 512); x.globalCompositeOperation = 'source-over'; } put(-4.4, 2.95, 1.6, 1.3, 1.475, [0, 0, .303, 1]); }
      if (k == 'gondola') { txt('CEDAR RIVER', 700, 140, 200, ink, '700', 'Georgia,serif'); put(-5.9, 2.15, 1.5, 1.25, 1.566, [0, 0, .303, 1]); put(1.4, 2.25, 6.6, 1.0, 1.566, [.335, .06, .96, .52]); }
    }
    const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 8; t.flipY = false; t.generateMipmaps = true;
    const V = [], N = [], UV = [], I = [], quad = (pts, n, u) => { const b = V.length / 3; pts.forEach(p => V.push(...p)); for (let i = 0; i < 4; i++) N.push(...n); UV.push(u[0], u[3], u[2], u[3], u[2], u[1], u[0], u[1]); I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    for (const [cx, cy, w, h, z, u] of P) for (const s of [1, -1]) quad([[cx - w / 2 * s, cy - h / 2, z * s], [cx + w / 2 * s, cy - h / 2, z * s], [cx + w / 2 * s, cy + h / 2, z * s], [cx - w / 2 * s, cy + h / 2, z * s]], [0, 0, s], u);
    if (this.board) { for (const z of [.62, -.62]) quad([[8.641, 4.075, z + .25], [8.641, 4.075, z - .25], [8.641, 4.265, z - .25], [8.641, 4.265, z + .25]], [1, 0, 0], this.board); this.board = null; }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(UV, 2)); g.setIndex(I);
    const m = patch(new T3.MeshStandardMaterial({ map: t, transparent: true, roughness: .55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, depthWrite: false }), { key: 'decal', under: false, vhead: 'varying vec3 vL;', vbody: 'vL = position;', fhead: 'varying vec3 vL;\n', color: 'vec4 dn = texture(uNoise, vL.xy * .9), ds = texture(uNoise, vec2(vL.x * .85, vL.y * .035)); diffuseColor.a *= vL.x > 8.62 ? .96 : .93 - .75 * smoothstep(.62, .75, dn.g) - .25 * ds.r; diffuseColor.rgb *= .75 + .3 * dn.r;' });
    const d = new T3.Mesh(g, m); d.receiveShadow = true; d.renderOrder = 2; o.add(d);
  }
  show(v) { this.on = v; for (const c of this.cars) c.o.visible = v; for (const m of [this.t3, this.t2, this.w3, this.w2]) m.visible = v; if (!v) U.uTrain.value.set(1e4, 1e4); }
  leave() {
    const g = new T3.Group(); for (const c of this.cars) g.add(c.o.clone()); for (const m of [this.t3, this.t2, this.w3, this.w2]) { const k = new T3.InstancedMesh(m.geometry, m.material, m.count); k.instanceMatrix.array.set(m.instanceMatrix.array); k.frustumCulled = false; k.castShadow = k.receiveShadow = true; g.add(k); } g.traverse(o => { if (o.isSprite) o.visible = false; });
    this.w.scene.add(g); if (this.old) this.drop(); this.old = { g, dir: this.dir, x: 0, end: 330 - (this.s - this.len) }; this.show(false);
  }
  drop() { this.w.scene.remove(this.old.g); this.old.g.traverse(o => o.isInstancedMesh && o.dispose()); this.old = null; }
  roll_(dt) { const o = this.old; if (!o) return; o.x += this.v * dt; o.g.position.x = o.dir * o.x; if (o.x > o.end) this.drop(); }
  start(dir, dist) { this.dir = dir; this.s = -dist; this.roll = 0; this.show(true); }
  // s = how far the front coupler is past x = 0, along the direction of travel
  axleX(a) { return this.dir * (this.s - a.s); }
  update(dt, cam) {
    if (!this.on) return; this.s += this.v * dt; this.roll += this.v * dt; const d = this.dir, M = new T3.Matrix4(), Q = new T3.Quaternion(), E = new T3.Euler(), P = new T3.Vector3(), one = new T3.Vector3(1, 1, 1); let i2 = 0, i3 = 0, k2 = 0, k3 = 0; const t = this.roll;
    for (const c of this.cars) {
      const x = d * (this.s - c.c), sw = Math.sin(t * .22 + c.seed) * .0045 + Math.sin(t * .61 + c.seed * 2) * .0018, bo = Math.sin(t * .37 + c.seed) * .008; c.o.position.set(x, bo, 0); c.o.rotation.set(sw * (d > 0 ? 1 : -1), d > 0 ? 0 : Math.PI, 0); c.x = x;
      for (const q of [1, -1]) { P.set(x + d * q * c.tr, 0, 0); Q.setFromEuler(E.set(0, d > 0 ? 0 : Math.PI, 0)); M.compose(P, Q, one); if (c.k == 'loco') this.t3.setMatrixAt(i3++, M); else this.t2.setMatrixAt(i2++, M); }
    }
    for (const a of this.axles) { Q.setFromEuler(E.set(0, 0, -d * this.roll / a.R + a.s)); M.compose(P.set(this.axleX(a), a.R + a.lift, 0), Q, one); a.lift = 0; if (a.big) this.w3.setMatrixAt(k3++, M); else this.w2.setMatrixAt(k2++, M); }
    for (const m of [this.t3, this.t2, this.w3, this.w2]) m.instanceMatrix.needsUpdate = true;
    const f = d * this.s, r = d * (this.s - this.len); U.uTrain.value.set(Math.min(f, r), Math.max(f, r));
    const L = this.cars[0].o, v = new T3.Vector3(); this.glare.forEach((g, i) => { L.updateMatrixWorld(); g.getWorldPosition(v); v.sub(cam.position); const D = v.length(), face = -v.x * d / D, s = face > .02 ? Math.pow(face, 3) * (i < 2 ? 1 : .8) * (.55 + D * .021) * (i > 1 && D < 160 ? .75 + .25 * Math.sin(this.roll * .45 + i * Math.PI) : 1) : 0; g.scale.setScalar(Math.max(.001, s * 1.7)); g.material.opacity = clamp(face * 1.2, 0, 1) * .9; });
  }
}
