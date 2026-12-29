// Coins: placing, stacking, pressing under each wheel, and flying off into the stones.
'use strict';
const KIND = [   // radius, thickness (m), fresh and worn colour, colour of the metal inside
  { n: 'Penny', r: .00953, t: .00152, col: [.62, .27, .145], fresh: [.86, .40, .24], core: [.62, .62, .63] }, { n: 'Nickel', r: .0106, t: .00195, col: [.52, .485, .43], fresh: [.74, .69, .60], core: [.74, .70, .64] },
  { n: 'Dime', r: .00896, t: .00135, col: [.58, .575, .56], fresh: [.78, .765, .73], core: [.80, .40, .25] }, { n: 'Quarter', r: .01213, t: .00175, col: [.58, .575, .56], fresh: [.78, .765, .73], core: [.80, .40, .25] }];
const stretch = (f, seed) => 1 + f * (.78 + .5 * seed), THIN = .30, thinAt = f => Math.max(.12, lerp(1, THIN, f)), rad = c => c.R || KIND[c.kind].r, thick = (c, f) => (c.T || KIND[c.kind].t) * thinAt(f);
// a stack the train has pressed into one piece: every coin keeps its own patch, laid out from the coins' own seeds
const PARTS = 24, ROWS = 768, WIDE = 33, mix2 = s => { const x = Math.sin(s * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
function shapePiece(p) {
  const n = p.cnt.reduce((a, b) => a + b, 0), m = p.parts.length, top = Math.max(...p.parts.map(q => KIND[q[0]].r)), T = Math.max(...p.parts.map(q => KIND[q[0]].t)); p.R = top * Math.min(2.2, Math.pow(n, .27)); p.T = T * Math.min(2.6, Math.pow(n, .4));
  const a0 = mix2(p.seed) * 6.283, S = p.parts.map((q, i) => { const j = mix2(q[1] + i), r = m == 2 ? .43 : m == 3 ? .50 : Math.sqrt((m - i - .45) / m) * .80, a = m == 2 ? (j - .5) * .7 + Math.PI * i + (mix2(p.seed + .3) - .5) * 1.0 : m == 3 ? a0 + i * 2.094 + (j - .5) * .5 : a0 + i * 2.39996 + (j - .5) * .35; return [r * Math.cos(a), r * Math.sin(a)]; });
  const D = p.data = new Float32Array(WIDE * 4); D.set([m, p.R, 0, 0]); p.parts.forEach((q, i) => D.set([q[0] + 4 * q[2] + 8 * Math.floor(q[1] * 4095), q[3], S[i][0], S[i][1]], 4 + i * 4));
  for (let i = 0; i < 32; i++) { const a = i / 32 * 6.2831853, c = Math.cos(a), s = Math.sin(a); let e = 0; for (const [x, y] of S) { const l = Math.hypot(x, y), rho = Math.max(1.03 - l, .34), d = x * c + y * s, q = rho * rho - l * l + d * d; if (q > 0 && l > .3) e += Math.exp(13 * (d + Math.sqrt(q))); } D[(1 + PARTS) * 4 + i] = lerp(1, clamp(Math.log(Math.max(e, 1e-3)) / 13, .72, 1.1), m == 2 ? .62 : .72); }
  return p;
}
const isPiece = c => !!c.parts, bare = c => isPiece(c) ? c.parts : [[c.kind, c.seed, c.face, c.turn]];
// the pressing itself, on the graphics chip: ahead of the wheel the coin keeps its shape, behind it the metal is thin and long
const COIN_FN = `attribute vec4 iA, iB, iC;   // iA kind,face,seed,turn  iB f0,f1,contact,dir  iC radius,thickness,base,wheel
  uniform sampler2D pT; float Th(float f){ return max(.12, mix(1., ${THIN}, f)); }
  float lobe(float a){ if (iA.x < 3.5) return 1.; int row = int(iA.x - 3.5); float x = fract(a / 6.2831853) * 32.; int i = int(x) % 32, j = (i + 1) % 32; return mix(texelFetch(pT, ivec2(25 + i / 4, row), 0)[i % 4], texelFetch(pT, ivec2(25 + j / 4, row), 0)[j % 4], fract(x)); }
  float ns(float a, float s){ return sin(a * 2. + s * 40.) * .45 + sin(a * 3. - s * 23.) * .3 + sin(a * 5. + s * 71.) * .22 + sin(a * 9. + s * 13.) * .06 + sin(a * 17. - s * 31.) * .02; }
        float St(float f){ return 1. + f * (.78 + .5 * iA.z); }
`, COIN_POS = `float r = position.x, a = position.y, top = position.z; float dirn = sign(iB.w); vec2 p = r * vec2(cos(a), sin(a)); float s = p.x * dirn * iC.x;       // s runs the way the train goes
          float S0 = St(iB.x), S1 = St(iB.y), H0 = iC.w > 0. ? iC.z * 0. + iC.y : iC.y; float xc = iB.z; bool act = iC.w > 0.; float f = iB.x, sp = s * S0, k = 1.;
          if (act) { float fr = xc / S0; if (s < fr) { sp = xc - (fr - s) * S1; f = iB.y; k = Th(iB.y) / Th(iB.x); } else { float g = sp - xc; k = Th(iB.y) / Th(iB.x); k = min(1., k + g * g / (2. * .5 * iC.w)); f = mix(iB.x, iB.y, clamp((1. - k) * .6, 0., 1.)); } }
          float e = ns(a, iA.z), er = 1. + f * .095 * e * r * r + f * f * r * r * (-.16 * max(0., sin(a * 3. + iA.z * 50.) * sin(a * 7. - iA.z * 31.) - .55) + .012 * sin(a * 23. + iA.z * 90.) * sin(a * 9. + iA.z * 17.)); er *= mix(1., lobe(a), r * r); float zz = p.y * iC.x * er * (1. + .17 * f), xx = sp * mix(1., er, .6) * dirn; xx += f * zz * zz * (iA.z - .5) * 26.; zz += f * xx * (fract(iA.z * 7.3) - .5) * .10;
          float cs = iC.w < 0. ? -iC.w : iA.z, lone = iC.w < 0. ? 0. : 1.; float curl = act ? 0. : f * f * (.0006 + .0014 * fract(cs * 3.7)) * min(1.5, pow(abs(xx + iB.z) / .016, 2.2)); float th = iC.y * k * (1. - .35 * f * r * r * r * r); float bump = lone * f * .10 * iC.y * k * sin(xx * 900. + iA.z * 9.) * sin(zz * 700.) * (1. - r);
          transformed = vec3(xx, iC.z * k + curl + (top > .5 ? iC.y * k * .5 + th * .5 : iC.y * k * .5 - th * .5) + bump, zz);
`;
class Coins {
  constructor(world, sound) { this.owner = []; this.rowN = 0; this.pd = new Float32Array(WIDE * 4 * ROWS); const t = this.pt = new T3.DataTexture(this.pd, WIDE, ROWS, T3.RGBAFormat, T3.FloatType); t.minFilter = t.magFilter = T3.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; this.w = world; this.snd = sound; this.cols = []; this.loose = []; this.drops = []; this.max = 600; this.n = 0; this.parts = []; }
  async build() {
    const nk = await tex('coin_nk', { wrap: false, aniso: 16 }), geo = (seg, rings) => {        // unit disc, both faces and the rim; aP = (radius, angle, side)
      const P = [], N = [], I = []; for (const s of [1, 0]) { const b = P.length / 3; P.push(0, 0, s); N.push(0, s ? 1 : -1, 0); rings.forEach(r => { for (let i = 0; i < seg; i++) { P.push(r, i / seg * 6.2831853, s); N.push(0, s ? 1 : -1, 0); } }); const at = (k, i) => b + 1 + k * seg + (i % seg);
        for (let i = 0; i < seg; i++) { s ? I.push(b, at(0, i + 1), at(0, i)) : I.push(b, at(0, i), at(0, i + 1)); for (let k = 0; k < rings.length - 1; k++) { const q = [at(k, i), at(k, i + 1), at(k + 1, i + 1), at(k + 1, i)]; s ? I.push(q[0], q[1], q[2], q[0], q[2], q[3]) : I.push(q[0], q[2], q[1], q[0], q[3], q[2]); } } }
      const b = P.length / 3; for (let i = 0; i <= seg; i++) for (const s of [0, 1]) { const a = i / seg * 6.2831853; P.push(1, a, s); N.push(Math.cos(a), 0, Math.sin(a)); } for (let i = 0; i < seg; i++) { const a = b + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const g = new T3.InstancedBufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; };
    const mat = this.mat = patch(new T3.MeshStandardMaterial({ roughness: 1, metalness: 1, side: T3.DoubleSide }), { key: 'coin', uniforms: { pT: { value: this.pt }, nk: { value: nk }, sn: { value: this.w.railNR }, cA: { value: KIND.map(k => new T3.Vector3(...k.col)) }, cB: { value: KIND.map(k => new T3.Vector3(...k.fresh)) }, cC: { value: KIND.map(k => new T3.Vector3(...k.core)) } },
      vhead: COIN_FN + 'varying vec4 vA; varying vec3 vQ; varying vec4 vF; varying vec3 vTx, vTz; varying float vK;\n', vbody: '{' + COIN_POS + `vA = iA; vK = -1.; if (abs(iB.w) > 1.5) { float fr = iB.z / St(iB.x); vK = abs(iB.w) < 2.5 ? fr - s : s - fr; } vQ = vec3(p, top); vF = vec4(f, abs(normal.y), r, a);
          vec3 on = normal; if (abs(on.y) < .5) on = normalize(vec3(on.x / St(f), 0., on.z)); else on = normalize(vec3(-sign(on.y) * 0. - (curl < f * f * (.0006 + .0014 * fract(cs * 3.7)) * 1.49 ? 2.2 * curl / max(abs(xx + iB.z), .002) * sign(xx + iB.z) : 0.), on.y, 0.));
          mat3 im = mat3(instanceMatrix); vNormal = normalize((viewMatrix * vec4(im * on, 0.)).xyz); vTx = (viewMatrix * vec4(im * vec3(1.,0.,0.), 0.)).xyz; vTz = (viewMatrix * vec4(im * vec3(0.,0.,1.), 0.)).xyz; }`,
      fhead: `uniform sampler2D nk, sn; uniform vec3 cA[4], cB[4], cC[4]; varying vec4 vA; varying vec3 vQ; varying vec4 vF; varying vec3 vTx, vTz; varying float vK; uniform sampler2D pT; vec3 ck; vec3 sk; float isF, rimF, seam; vec4 melt; vec4 A; vec2 L, sdir;\n`,
      color: `if (vK > 0.) discard; A = vA; L = vQ.xy; seam = 1.; melt = vec4(0.); sdir = vec2(0.); vec2 gx = dFdx(vQ.xy), gy = dFdy(vQ.xy), hx = gx, hy = gy; float inC = 1.;
          if (vA.x > 3.5) { int row = int(vA.x - 3.5); vec4 h = texelFetch(pT, ivec2(0, row), 0); int n = int(h.x + .5); vec2 q = vQ.xy + (texture(uNoise, vQ.xy * .11 + vA.z * 5.).rg - .5) * .42 + (texture(uNoise, vQ.xy * .5 + vA.z * 3.).rg - .5) * .13; float d1 = 9., d2 = 9.; vec4 b = vec4(0.), b2 = vec4(0.);
            for (int i = 0; i < ${PARTS}; i++) { if (i >= n) break; vec4 t = texelFetch(pT, ivec2(1 + i, row), 0); float d = length(q - t.zw); if (d < d1) { d2 = d1; b2 = b; d1 = d; b = t; } else if (d < d2) { d2 = d; b2 = t; } }
            int code = int(b.x + .5); A = vec4(float(code & 3), float((code >> 2) & 1), float(code >> 3) / 4096., b.y); float gp = d2 - d1; seam = smoothstep(.0, .11, gp); vec3 other = cB[int(b2.x + .5) & 3]; melt = vec4(other, .5 * smoothstep(.10, 0., gp) * smoothstep(.35, .65, texture(uNoise, vQ.xy * vec2(.35, 1.5) + vA.z).b)); sdir = normalize(b2.zw - b.zw + 1e-4); float ks = h.y / vec4(.00953, .0106, .00896, .01213)[code & 3]; L = (vQ.xy - b.zw * .92) * ks; gx *= ks; gy *= ks; inC = smoothstep(1., .93, length(L)); }
          { int k = int(A.x + .5); float f = vF.x; isF = step(.5, vF.y); float c = cos(A.w), s = sin(A.w); mat2 mr = mat2(c, -s, s, c); vec2 q = mr * L; float tp = vQ.z > .5 ? 1. : -1.; q.y *= tp; gx = mr * gx; gy = mr * gy; float face = mod(A.y + (tp < 0. ? 1. : 0.), 2.);
          vec2 uv = (vec2(q.x, q.y) * .985 * .5 + .5 + vec2(A.x, face)) * vec2(.25, .5); ck = mix(vec3(.5, .5, .42), textureGrad(nk, uv, gx * vec2(.123, .246), gy * vec2(.123, .246)).rgb, inC); sk = textureGrad(sn, vec2(vQ.x * .02 + A.z * 7., .02 + .10 * fract(A.z * 5.) + vQ.y * .035), hx * vec2(.02, .035), hy * vec2(.02, .035)).rgb;
          float worn = .45 + .55 * fract(A.z * 9.1); vec4 nz = texture(uNoise, vQ.xy * .22 + vA.z * 5.); vec3 old = cA[k] * mix(1., .62 + .5 * nz.r, worn) * mix(.42, 1.12, smoothstep(.15, .6, ck.b)); vec3 nw = cB[k] * (.86 + .14 * smoothstep(.2, .5, ck.b)) * (.93 + .12 * nz.g);
          vec3 col = mix(old, nw, smoothstep(.05, .75, f)); rimF = 0.; if (isF < .5) { col = mix(cA[k] * .8, cB[k], f); if (k > 1) col = mix(col, cC[k] * .8, smoothstep(.2, .3, vQ.z) * smoothstep(.8, .7, vQ.z)); col *= .75; }
          float ed = smoothstep(.80, .99, vF.z + (nz.b - .5) * .22) * smoothstep(.35, .9, f); col = mix(col, cC[k], ed * (k == 1 ? 0. : .8)); col *= mix(1., .62 + .75 * smoothstep(.35, .62, texture(sn, vec2(vQ.x * .008 + vA.z * 3., .03 + .07 * fract(vA.z * 5.) + vQ.y * .05)).g), f * isF); if (vA.x > 3.5) { col = mix(col, melt.rgb * .9, melt.a * f); col *= .86 + .26 * fract(A.z * 13.7); vec3 sc = k > 1 ? mix(col, cC[k], .7) : col; col = mix(col, sc * .80, (1. - seam) * .75 * f); } diffuseColor.rgb = col; }`,
      rough: 'roughnessFactor = mix(.30 + .22 * (1. - smoothstep(.2, .6, ck.b)) + .10 * fract(A.z * 9.1), .13 + .5 * abs(sk.b - .24), smoothstep(0., .8, vF.x)); if (isF < .5) roughnessFactor = .42;', metal: 'metalnessFactor = mix(.62, .93, smoothstep(0., .8, vF.x));', end: '{ float w = dot(diffuseColor.rgb, vec3(.25, .6, .15)), l = dot(outgoingLight, vec3(.25, .6, .15)); outgoingLight = mix(outgoingLight, diffuseColor.rgb / max(w, .02) * l, .72 - .5 * smoothstep(.9, 2.2, l)); outgoingLight *= mix(1., clamp(1.15 * pow(l / .30, .55), 1.05, 2.), vF.x * isF * .85); }',
      normal: `{ vec3 X = normalize(vTx), Z = normalize(vTz); float f = vF.x; if (isF > .5) { float c = cos(A.w), s = sin(A.w), tp = vQ.z > .5 ? 1. : -1.; vec2 n2 = (ck.xy * 2. - 1.); n2.y = -n2.y; n2.y *= tp; n2 = mat2(c, s, -s, c) * n2; float S = 1. + f * 1.03; n2 *= mix(1., .30, smoothstep(0., .9, f)); n2.x /= S;
          vec2 st = (sk.xy * 2. - 1.) * f * .85; n2 += vec2(st.x * .4, -st.y); vec4 w = texture(uNoise, vQ.xy * .09 + vA.z * 3.); n2 += (w.rg - .5) * .16 * f; if (vA.x > 3.5) { n2 = n2 * 1.25 + vec2(sdir.x / S, sdir.y) * (1. - seam) * .34 * f * smoothstep(.10, .03, length(fwidth(vQ.xy))); } normal = normalize(normal + X * n2.x + Z * n2.y); }
          else if (A.x > 1.5) { float t = sin(vF.w * 119.); normal = normalize(normal + (X * -sin(vF.w) + Z * cos(vF.w)) * t * .55 * (1. - f)); } }` });
    this.mat = mat; const mk = this.make = (g, n, scene = this.w.scene) => { for (const k of ['iA', 'iB', 'iC']) { const a = new T3.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(T3.DynamicDrawUsage); g.setAttribute(k, a); } const m = new T3.InstancedMesh(g, mat, n); m.instanceMatrix.setUsage(T3.DynamicDrawUsage); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.customDepthMaterial = this.depth; scene.add(m); return m; };
    // shadows need the same bending, so give the depth pass the same vertex code
    const dm = new T3.MeshDepthMaterial({ depthPacking: T3.RGBADepthPacking, side: T3.DoubleSide }); dm.onBeforeCompile = s => { s.uniforms.pT = { value: this.pt }; s.vertexShader = COIN_FN + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{' + COIN_POS + '}'); };
    dm.customProgramCacheKey = () => 'coindepth';
    this.depth = dm; this.fine = () => geo(72, [.16, .32, .48, .62, .74, .84, .91, .96, 1]); this.hi = mk(geo(72, [.16, .32, .48, .62, .74, .84, .91, .96, 1]), 90); this.lo = mk(geo(26, [.6, 1]), 1500); this.hi.customDepthMaterial = this.lo.customDepthMaterial = dm;
    // rings that show where the pressed coins lie, drawn over everything
    const rg = new T3.BufferGeometry(); rg.setAttribute('position', new T3.BufferAttribute(new Float32Array(700 * 3), 3)); rg.setAttribute('px', new T3.BufferAttribute(new Float32Array(700 * 2), 2)); this.rings = new T3.Points(rg, new T3.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uTime: U.uTime, k: { value: 1 } }, vertexShader: 'attribute vec2 px; uniform float uTime, k; varying float a, w; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); float p = fract(uTime * .55 + px.y * .13); gl_PointSize = px.x * k; a = p; w = 2.4 * k / gl_PointSize; }',
      fragmentShader: 'uniform float uTime; varying float a, w; void main(){ float r = length(gl_PointCoord - .5) * 2.; float fix_ = smoothstep(w * 1.6, 0., abs(r - .60)); float mov = smoothstep(w * 2.2, 0., abs(r - (.60 + .36 * a))) * (1. - a); float al = max(fix_ * .95, mov * .8); float dk = smoothstep(w * 4., 0., abs(r - .60)) * .35; gl_FragColor = vec4(mix(vec3(.05,.03,.02), vec3(1., .80, .60), step(.12, al)), max(al, dk)); }' })); this.rings.frustumCulled = false; this.rings.renderOrder = 40; this.rings.visible = false; this.w.scene.add(this.rings);
    // sparks and dust
    const N = 260, pg = new T3.BufferGeometry(); pg.setAttribute('position', new T3.BufferAttribute(new Float32Array(N * 3), 3)); pg.setAttribute('color', new T3.BufferAttribute(new Float32Array(N * 3), 3)); this.pg = pg;
    this.sparks = new T3.LineSegments(new T3.BufferGeometry(), new T3.LineBasicMaterial({ vertexColors: true, blending: T3.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); this.sparks.geometry.setAttribute('position', new T3.BufferAttribute(new Float32Array(N * 6), 3)); this.sparks.geometry.setAttribute('color', new T3.BufferAttribute(new Float32Array(N * 6), 3)); this.sparks.frustumCulled = false; this.sparks.renderOrder = 21; this.NS = N; this.w.scene.add(this.sparks);
  }
  half(c) { return rad(c) * stretch(c.f, c.seed); }
  // what the graphics chip needs to know about one coin; a merged piece points at its row in the parts texture
  code(c) { if (!c.parts) return c.kind; if (this.owner[c.row] !== c) { const r = c.row = this.rowN++ % ROWS; this.owner[r] = c; if (!c.data) shapePiece(c); this.pd.set(c.data, r * WIDE * 4); this.pt.needsUpdate = true; } return 4 + c.row; }
  // the one piece a stack will become
  fuse(col) {
    const key = col.coins.map(c => c.id).join(); if (col.mk == key) return col.m; let parts = col.coins.flatMap(bare); const cnt = [0, 0, 0, 0], B = col.coins[0]; for (const c of col.coins) (c.cnt || [0, 0, 0, 0].map((_, k) => +(k == c.kind))).forEach((n, k) => cnt[k] += n);
    if (parts.length > PARTS) { const all = parts; parts = Array.from({ length: PARTS }, (_, i) => all[Math.round(i * (all.length - 1) / (PARTS - 1))]); } col.mk = key; return col.m = shapePiece({ kind: cnt.lastIndexOf(Math.max(...cnt)), seed: Math.random(), face: B.face, turn: 0, f: 0, cap: .985, dx: 0, dz: 0, fall: 0, id: ++this.n, parts, cnt });
  }
  width(col) { return Math.max(...col.coins.map(c => this.half(c)), col.coins.length > 1 ? this.fuse(col).R : 0); }
  height(col) { return col.coins.reduce((h, c) => h + thick(c, c.f), 0); }
  // set a coin down on rail z0 near (x, z); returns the column it joined
  place(kind, x, z, z0) {                                       // kind is a number for a new coin, or a pressed coin being put back
    const K = { r: kind.id ? this.half(kind) : KIND[kind].r }, lim = Math.max(.005, .0335 - (kind.id ? rad(kind) : K.r) * .55); z = z0 + clamp(z - z0, -lim, lim); const same = this.cols.filter(c => c.z0 == z0); let col = null;
    const near = same.map(c => { const hx = Math.max(...c.coins.map(q => this.half(q))); return { c, d: Math.hypot((x - c.x) * (rad(c.coins[0]) / hx), z - c.z), hx }; }).sort((a, b) => a.d - b.d)[0];
    if (near && near.d < rad(near.c.coins[0]) * .85) col = near.c;
    else for (let it = 0; it < 12; it++) { let hit = null; for (const c of same) { const hx = Math.max(...c.coins.map(q => this.half(q))), need = 1 - Math.pow((z - c.z) / ((kind.id ? rad(kind) : K.r) + rad(c.coins[0]) * 1.1), 2); if (need > 0 && Math.abs(x - c.x) < (hx + K.r) * Math.sqrt(need) - 1e-5) hit = [c, (hx + K.r) * Math.sqrt(need)]; } if (!hit) break; if (it == 11) { col = hit[0]; break; } x = hit[0].x + (x >= hit[0].x ? 1 : -1) * (hit[1] + .0003); }
    return this.add(kind, col || { x, z, z0, coins: [], hit: -1, base: 0, id: this.n, cs: .05 + .9 * Math.random() });
  }
  add(kind, col) {
    if (!this.cols.includes(col)) this.cols.push(col); const j = col.coins.length ? .0011 : 0, c = kind.id ? Object.assign(kind, { dx: 0, dz: 0, fall: .07, id: ++this.n }) : { kind, seed: Math.random(), face: Math.random() < .5 ? 0 : 1, turn: Math.random() * 6.283, f: 0, dx: (Math.random() - .5) * 2 * j, dz: (Math.random() - .5) * 2 * j, fall: 0, id: ++this.n }; if (kind.id) col.again = true; col.coins.push(c); this.drops.push({ c, t: 0 }); return { col, c };
  }
  removeCoin(c) { for (const col of this.cols) { const i = col.coins.indexOf(c); if (i >= 0) { col.coins.splice(i, 1); if (!col.coins.length) this.cols.splice(this.cols.indexOf(col), 1); return; } } const i = this.loose.findIndex(l => l.c == c); if (i >= 0) this.loose.splice(i, 1); }
  clear() { this.cols = []; this.loose = []; this.drops = []; }
  // every pressed coin, as { c, p } where p is where it lies; one entry per pile when piles is true
  pressed(piles) {
    const o = []; for (const q of this.cols) { let y = q.base || 0, top = null; for (const c of q.coins) { y += thick(c, c.f); if (c.f > .3) { const e = { c, p: new T3.Vector3(q.x + c.dx, y, q.z + c.dz) }; if (piles) top = e; else o.push(e); } } if (top) o.push(top); }
    for (const l of this.loose) if (l.rest && l.c.f > .1) o.push({ c: l.c, p: l.p.clone() }); return o;
  }
  // send them all to the hand; done(c) is called as each arrives
  gather(target, done) { const a = this.pressed().sort((x, y) => x.p.x - y.p.x), gap = Math.min(.07, 1.3 / a.length); this.fly = a.map(({ c, p }, i) => { const l = this.loose.find(l => l.c == c), q = l ? l.q.clone() : new T3.Quaternion(); this.removeCoin(c); return { c, p, q, t: -i * gap }; }); this.flyTo = target; this.flyDone = done; return a.length; }
  get count() { return this.cols.reduce((n, c) => n + c.coins.length, 0) + this.loose.length; }
  colOf(c) { return this.cols.find(q => q.coins.includes(c)); }
  worldPos(c, v) { const l = this.loose.find(l => l.c == c); if (l) return v.copy(l.p); const col = this.colOf(c); if (!col) return null; let y = col.base || 0; for (const q of col.coins) { y += thick(q, q.f); if (q == c) break; } return v.set(col.x + c.dx, y, col.z + c.dz); }
  spark(x, y, z, n, dir) { for (let i = 0; i < n && this.parts.length < this.NS; i++) { const a = (Math.random() - .5) * 2.4, v = .6 + Math.random() * 2.6; this.parts.push({ p: [x, y, z], v: [dir * v * Math.cos(a) * (Math.random() < .3 ? -1 : 1), .3 + Math.random() * 1.7, v * Math.sin(a)], t: 0, l: .16 + Math.random() * .34 }); } }
  fling(col, c, dir) {
    const v = new T3.Vector3(); this.worldPos(c, v); col.coins.splice(col.coins.indexOf(c), 1); if (!col.coins.length) this.cols.splice(this.cols.indexOf(col), 1);
    const side = (this.side || 1) * (Math.random() < .7 ? 1 : -1); this.loose.push({ c, p: v.clone().setY(v.y + .004), v: new T3.Vector3(dir * (.5 + Math.random() * 1.8), .9 + Math.random() * 1.1, side * (.35 + Math.random() * .75)), q: new T3.Quaternion(), w: new T3.Vector3(Math.random() * 30 - 15, Math.random() * 14 - 7, Math.random() * 50 - 25), rest: false, n: 0 });
  }
  // wheels: every axle that has crossed a column since the last frame presses it
  press(tr, slow) {
    if (!tr.on) return; const d = tr.dir; this.active = null;
    for (const col of [...this.cols]) {
      const pos = d * col.x, hx = this.width(col); col.act = null; if (col.run !== tr.runId) { col.run = tr.runId; col.hit = -1; while (col.hit + 1 < tr.axles.length && tr.s - tr.axles[col.hit + 1].s - pos > -hx - .16) col.hit++; for (const c of col.coins) c.cap = c.f > .9 ? Math.min(1.3, (c.cap || .985) + .08) : .985; }
      const M = col.coins.length > 1 ? this.fuse(col) : null;     // a stack goes under the first wheel and comes out as one piece
      for (let i = col.hit + 1; i < tr.axles.length; i++) {
        const a = tr.axles[i], xc = tr.s - a.s - pos; if (xc < -hx - .16) break;                                     // wheel still short of it
        const lead = M || col.coins[0], qk = i == 0 ? .40 : .55, f1 = lead.cap - (lead.cap - lead.f) * qk, H = this.height(col); 
        if (xc < hx * 1.0) { col.act = { xc, f1, H, i, M, h1: thick(lead, f1) }; if (!col.said && xc > -hx) { col.said = true; this.hitSound(col, i, slow); if (i < 2) this.spark(col.x, H * .5, col.z, i ? 5 : 16, d); }
          const h1 = thick(lead, f1); a.lift = Math.max(a.lift, Math.abs(xc) < Math.sqrt(2 * a.R * H) + hx ? Math.max(0, xc < -hx ? H - (xc + hx) * (xc + hx) / (2 * a.R) : h1) * .5 : 0); break; }
        if (!col.said) { this.hitSound(col, i, slow); if (i < 2) this.spark(col.x, H * .5, col.z, i ? 4 : 14, d); } col.said = false; col.hit = i; if (i == 0 && slow && this.snd) this.snd.off(col);
        if (M) { col.coins = [M]; col.m = col.mk = null; } col.again = false; const n = i; const S0 = col.coins.map(c => stretch(c.f, c.seed)); col.coins.forEach((c, k) => { const give = Math.max(0, 1 - c.f); c.f = c.cap - (c.cap - c.f) * qk; const S1 = stretch(c.f, c.seed); c.dx += d * rad(c) * (S0[k] - S1); c.dx += d * Math.pow(k, .8) * .0021 * give * (.6 + .8 * c.seed) / (1 + col.coins.length * .02); c.dz += (Math.random() - .5) * .0016 * give * Math.min(k, 6) * .4; });
        const m = col.coins.reduce((s, c) => s + c.dx, 0) / col.coins.length; col.x += m; for (const c of col.coins) c.dx -= m; this.layer();
        if (i > 3 && Math.random() < .010 + .0012 * Math.min(10, col.coins.length) && !slow) { this.fling(col, col.coins[col.coins.length - 1], d); if (!col.coins.length) break; }
      }
    }
  }
  // pressed coins grow longer: each one shoves the next along the rail, the way the train is going
  layer() {
    const d = this.dir || 1, w = c => Math.max(...c.coins.map(q => this.half(q) + Math.abs(q.dx) * .5)); for (const z0 of [GAUGE, -GAUGE]) { let far = null; for (const c of this.cols.filter(c => c.z0 == z0).sort((a, b) => d * (a.x - b.x))) { if (far && (far.coins[0].f > .15 || c.coins[0].f > .15)) { const need = (w(far) + w(c)) * Math.sqrt(Math.max(0, 1 - Math.pow((c.z - far.z) / .023, 2))) * .985, gap = d * (c.x - far.x); if (gap < need) c.x = far.x + d * need; } far = c; } }
  }
  hitSound(col, i, slow) { this.snd && this.snd.squish(col, i, slow); }
  update(dt, cam, real = dt) {
    // falling into place
    for (const q of this.drops) { q.t += real / .17; if (q.t >= 1) { q.c.fall = 0; q.done = true; this.snd && this.snd.place(q.c); } else { q.c.fall = (1 - q.t * q.t) * .07; } } this.drops = this.drops.filter(q => !q.done);
    // loose coins: simple bouncing body
    const G = 9.8, e = new T3.Quaternion(); for (const l of this.loose) if (!l.rest) { l.v.y -= G * dt; l.p.addScaledVector(l.v, dt); const w = l.w.length(); if (w > .01) { e.setFromAxisAngle(l.w.clone().divideScalar(w), w * dt); l.q.premultiply(e); }
      const dz = Math.abs(Math.abs(l.p.z) - GAUGE); let gy = groundY(l.p.x, l.p.z) + .047; const on = Math.abs(((l.p.x + 160.25) % .5) - .25) < .115 && Math.abs(l.p.z) < 1.3; if (on) gy = TIE_TOP + .001; if (dz < .085) gy = Math.max(gy, -.150); if (dz < .04 && l.p.y > -.02) gy = 0;
      if (l.p.y < gy && l.v.y < 0) { l.p.y = gy; l.n++; this.snd && l.n < 5 && this.snd.drop(l, Math.min(1, -l.v.y / 2.5)); l.v.y *= -(.38 - .05 * l.n); l.v.x *= .55; l.v.z *= .55; if (gy == 0) { l.v.z += Math.sign(l.p.z - Math.sign(l.p.z) * GAUGE || 1) * .5; l.v.y = .3; } l.w.multiplyScalar(.5); if (l.n > 4 || Math.abs(l.v.y) < .12) { l.rest = true; const yaw = Math.random() * 6.283, t = on ? .02 : .30; l.q1 = new T3.Quaternion().setFromEuler(new T3.Euler((Math.random() - .5) * t * 2, yaw, (Math.random() - .5) * t * 2)); if (Math.random() < .5) l.c.face ^= 1; l.k = 0; } } }
      else if (l.k < 1) { l.k = Math.min(1, l.k + dt * 9); l.q.slerp(l.q1, l.k); }
    // write the instances: near ones in full detail
    const M = new T3.Matrix4(), P = new T3.Vector3(), one = new T3.Vector3(1, 1, 1), I = new T3.Quaternion(); let nh = 0, nl = 0; const cp = cam.position, zoom = Math.tan(cam.fov * Math.PI / 360); 
    const put = (c, m4, f0, f1, xc, dir, T, base, H) => { const D = Math.hypot(m4.elements[12] - cp.x, m4.elements[13] - cp.y, m4.elements[14] - cp.z) * zoom, hi = D < 1.2 && nh < 90, m = hi ? this.hi : this.lo, i = hi ? nh++ : nl++; if (i >= m.instanceMatrix.count) { hi ? nh-- : nl--; return; } m4.toArray(m.instanceMatrix.array, i * 16); const g = m.geometry.attributes, k = i * 4; g.iA.array.set([this.code(c), c.face, c.seed, c.turn], k); g.iB.array.set([f0, f1, xc, dir], k); g.iC.array.set([rad(c), T, base, H], k); };
    const bz = this.buzz || 0;
    for (const col of this.cols) { let y = col.base || 0; const a = col.act, d = this.dir || 1; if (a) { const H = a.H; for (const c of col.coins) { const T = thick(c, c.f); put(c, M.compose(P.set(col.x + c.dx, col.base || 0, col.z + c.dz), I, one), c.f, a.M ? (1 - a.h1 / H * thinAt(c.f)) / (1 - THIN) : a.f1, a.xc - d * c.dx, a.M ? d * 2 : d, T, y - (col.base || 0), H); y += T; } if (a.M) put(a.M, M.compose(P.set(col.x, col.base || 0, col.z), I, one), 0, a.f1, a.xc, d * 3, thick(a.M, 0), 0, H); }
      else for (const c of col.coins) { const T = thick(c, c.f), jy = bz * Math.random() * .0006 * Math.max(0, 1 - c.f), jx = bz * (Math.random() - .5) * .0005 * Math.max(0, 1 - c.f); put(c, M.compose(P.set(col.x + c.dx + jx, y + c.fall + jy + .00004, col.z + c.dz), I, one), c.f, c.f, col.coins.length > 1 ? c.dx : 0, 1, T, 0, col.coins.length > 1 ? -col.cs : 0); y += T; } }
    if (this.fly) { const to = this.flyTo(), e = new T3.Quaternion(); for (const f of this.fly) { f.t += real / .55; const k = clamp(f.t, 0, 1), s = k * k * (3 - 2 * k); P.lerpVectors(f.p, to, s); P.y += Math.sin(Math.PI * k) * .05 * f.p.distanceTo(to); e.setFromAxisAngle(f.ax || (f.ax = new T3.Vector3(Math.random() - .5, .3, Math.random() - .5).normalize()), s * 7); M.compose(P, e.multiply(f.q), one); if (f.t >= 1) { f.done = true; this.flyDone(f.c); } else put(f.c, M, f.c.f, f.c.f, 0, 1, thick(f.c, f.c.f), 0, 0); } this.fly = this.fly.filter(f => !f.done); if (!this.fly.length) { this.fly = null; this.flyDone(null); } }
    if (this.held) { const h = this.held; put(h.c, M.compose(h.p, h.q, one), h.c.f, h.c.f, 0, 1, thick(h.c, h.c.f), 0, 0); }
    for (const l of this.loose) put(l.c, M.compose(l.p, l.q, one), l.c.f, l.c.f, 0, 1, thick(l.c, l.c.f), 0, 0);
    for (const [m, n] of [[this.hi, nh], [this.lo, nl]]) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; for (const k of ['iA', 'iB', 'iC']) m.geometry.attributes[k].needsUpdate = true; }
    if (this.rings.visible) { const a = this.rings.geometry.attributes, L = this.pressed(true); let n = 0; for (const { c, p } of L) { if (n >= 700) break; const D = p.distanceTo(cp), r = this.half(c) / (D * zoom) * innerHeight / 2; if (r > Math.min(innerWidth, innerHeight) * .17) continue; a.position.setXYZ(n, p.x, p.y, p.z); a.px.setXY(n, Math.max(30, r * 4.2), c.id % 13); n++; } this.rings.geometry.setDrawRange(0, n); a.position.needsUpdate = a.px.needsUpdate = true; this.rings.material.uniforms.k.value = this.dpr || 1; }
    const pa = this.sparks.geometry.attributes.position.array, ca = this.sparks.geometry.attributes.color.array; let k = 0; for (const s of this.parts) { s.t += dt; s.v[1] -= 6 * dt; for (let i = 0; i < 3; i++) s.p[i] += s.v[i] * dt; if (s.p[1] < -.2) s.t = 9; const b = Math.max(0, 1 - s.t / s.l), L = .006; for (let i = 0; i < 3; i++) { pa[k * 6 + i] = s.p[i]; pa[k * 6 + 3 + i] = s.p[i] - s.v[i] * L; const cc = [1.5, .72, .2][i] * b; ca[k * 6 + i] = cc; ca[k * 6 + 3 + i] = cc * .2; } k++; } this.parts = this.parts.filter(s => s.t < s.l); this.sparks.geometry.setDrawRange(0, k * 2); this.sparks.visible = k > 0; this.sparks.geometry.attributes.position.needsUpdate = this.sparks.geometry.attributes.color.needsUpdate = true;
  }
}
