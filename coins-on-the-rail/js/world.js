// The place: sky and woods, ground, track, stones, grass, light.
'use strict';
const T3 = THREE, GAUGE = .7535, TIE_TOP = -.205;          // rail centre from track centre, metres; rail top is y = 0
const SUN = new T3.Vector3(Math.cos(.593) * Math.cos(.663), Math.sin(.593), Math.cos(.593) * Math.sin(.663));
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sstep = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// straight-line haze instead of three's exponential-squared fog, to match the painted distance
T3.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, 1. - exp(-fogDensity * vFogDepth));
#endif`;

const bytes = k => { const s = atob(ASSETS[k]), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); delete ASSETS[k]; return a; };
async function tex(k, { srgb = false, wrap = true, aniso = 8, max = 0, type = 'image/jpeg', red = false } = {}) {
  let b = await createImageBitmap(new Blob([bytes(k)], { type }), { colorSpaceConversion: 'none' });
  if (max && b.width > max) { const c = document.createElement('canvas'); c.width = max; c.height = Math.round(b.height * max / b.width); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b = await createImageBitmap(c); }
  const t = new T3.Texture(b); t.flipY = false; t.generateMipmaps = true; t.minFilter = T3.LinearMipmapLinearFilter; t.anisotropy = aniso;
  if (wrap) t.wrapS = t.wrapT = T3.RepeatWrapping; if (srgb) t.colorSpace = T3.SRGBColorSpace; if (red) t.format = T3.RedFormat; t.needsUpdate = true; return t;
}
function noiseTexture() {              // tileable fractal noise, four independent channels
  const N = 256, r = rng(7), d = new Uint8Array(N * N * 4);
  for (let c = 0; c < 4; c++) {
    const f = new Float32Array(N * N);
    for (let o = 0, s = 4, a = 1; o < 6; o++, s *= 2, a *= .55) {
      const g = new Float32Array(s * s).map(() => r() - .5);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const u = x / N * s, v = y / N * s, i = u | 0, j = v | 0, p = u - i, q = v - j, P = p * p * (3 - 2 * p), Q = q * q * (3 - 2 * q), i1 = (i + 1) % s, j1 = (j + 1) % s;
        f[y * N + x] += a * lerp(lerp(g[j * s + i], g[j * s + i1], P), lerp(g[j1 * s + i], g[j1 * s + i1], P), Q);
      }
    }
    let lo = 9, hi = -9; for (const v of f) { lo = Math.min(lo, v); hi = Math.max(hi, v); } for (let i = 0; i < N * N; i++) d[i * 4 + c] = (f[i] - lo) / (hi - lo) * 255;
  }
  const t = new T3.DataTexture(d, N, N); t.wrapS = t.wrapT = T3.RepeatWrapping; t.magFilter = T3.LinearFilter; t.minFilter = T3.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

const U = {                             // uniforms shared by many materials
  uTime: { value: 0 }, uTrain: { value: new T3.Vector2(1e4, 1e4) }, uNoise: { value: null }, uFocus: { value: new T3.Vector3() }, uGust: { value: 0 }, uBlur: { value: 0 },
};
// everything under a passing train loses the sky
const UNDER = `float under = smoothstep(uTrain.x - .8, uTrain.x + .8, vWP.x) * (1. - smoothstep(uTrain.y - .8, uTrain.y + .8, vWP.x)) * (1. - smoothstep(.2, 2.1, abs(vWP.z)));`;
function patch(m, { vhead = '', vbody = '', fhead = '', color = '', normal = '', rough = '', metal = '', end = '', uniforms = {}, under = true, key }) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, uniforms); const uh = 'uniform float uTime,uGust; uniform vec2 uTrain; uniform sampler2D uNoise; uniform vec3 uFocus; varying vec3 vWP;\n';
    s.vertexShader = uh + vhead + '\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vbody)
      .replace('#include <project_vertex>', `#include <project_vertex>\n vec4 wp0 = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n wp0 = instanceMatrix * wp0;\n#endif\n vWP = (modelMatrix * wp0).xyz;`);
    s.fragmentShader = uh + fhead + '\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + color)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rough).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + metal)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + normal)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + (under ? UNDER + ' reflectedLight.indirectDiffuse *= 1. - .74 * under; reflectedLight.indirectSpecular *= 1. - .66 * under;\n' : ''))
      .replace('#include <opaque_fragment>', end + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => key; return m;
}

// ground height: flat between the rails, ballast shoulder, a gravel path, then rough grass
const groundY = (x, z) => { const d = Math.abs(z); return lerp(lerp(-.225, -.47, sstep(1.5, 2.45, d)), -.62, sstep(3.6, 6, d)) + .05 * Math.sin(x * .35 + z) * sstep(3, 6, d); };

function meshFrom(man, bin, k) {
  const e = man[k], g = new T3.BufferGeometry(), q = new Uint16Array(bin.buffer.slice(e.off, e.off + e.n * 6)), P = new Float32Array(e.n * 3);
  for (let i = 0; i < P.length; i++) P[i] = e.lo[i % 3] + q[i] / 65535 * (e.hi[i % 3] - e.lo[i % 3]);
  g.setAttribute('position', new T3.BufferAttribute(P, 3)); g.setAttribute('normal', new T3.BufferAttribute(new Int8Array(bin.buffer.slice(e.nor, e.nor + e.n * 4)), 4, true));
  g.setAttribute('uv', new T3.BufferAttribute(new Uint16Array(bin.buffer.slice(e.uv, e.uv + e.n * 4)), 2, true));
  const c = new T3.InterleavedBuffer(new Uint8Array(bin.buffer.slice(e.col, e.col + e.n * 8)), 8);
  g.setAttribute('aCol', new T3.InterleavedBufferAttribute(c, 4, 0, true)); g.setAttribute('aMat', new T3.InterleavedBufferAttribute(c, 4, 4, true));
  g.setIndex(new T3.BufferAttribute(new Uint32Array(bin.buffer.slice(e.idx, e.idx + e.i * 4)), 1)); g.computeBoundingSphere(); return g;
}

class World {
  constructor(renderer, low) { this.r = renderer; this.low = low; this.scene = new T3.Scene(); }
  async build(step) {
    const S = this.scene, low = this.low, hv = .8 * .75; U.uNoise.value = noiseTexture();
    S.fog = new T3.FogExp2(0, 1 / 750); S.fog.color.setRGB(.60 * hv, .69 * hv, .80 * hv);
    await step('sky'); await this.dome();
    await step('ground'); await this.ground();
    await step('track'); const bin = bytes('mesh.bin'), man = JSON.parse(new TextDecoder().decode(bytes('mesh.json'))); this.geo = k => meshFrom(man, bin, k); await this.track();
    await step('stones and grass'); this.stones(); this.grass(); this.poles();
    const sun = this.sun = new T3.DirectionalLight(new T3.Color(1, .87, .70), 4.3); sun.castShadow = true; sun.shadow.mapSize.setScalar(low ? 1536 : 2048); sun.shadow.bias = -.0004; sun.shadow.camera.near = 1; sun.shadow.camera.far = 70; S.add(sun, sun.target); this.shadowBox(9, new T3.Vector3());
  }
  shadowBox(half, at) {
    const s = this.sun, c = s.shadow.camera; if (!this.sb || Math.abs(this.sb - half) > half * .04) { this.sb = half; c.left = c.bottom = -half; c.right = c.top = half; c.updateProjectionMatrix(); s.shadow.normalBias = half * .0022; }
    const q = half / 40; at = at.clone(); at.x = Math.round(at.x / q) * q; at.z = Math.round(at.z / q) * q; s.target.position.copy(at); s.position.copy(at).addScaledVector(SUN, 30);
  }
  async dome() {
    const low = this.low, pc = await tex('pano_c', { srgb: true, max: low ? 4096 : 0, aniso: 4 }), pa = await tex('pano_a', { max: low ? 4096 : 0, red: true, aniso: 4 }), sk = await tex('sky', { srgb: true, aniso: 2 });
    for (const t of [pc, pa, sk]) t.wrapT = T3.ClampToEdgeWrapping;
    const mat = env => new T3.ShaderMaterial({
      side: T3.BackSide, depthWrite: false, depthTest: !env, toneMapped: !env, uniforms: { pc: { value: pc }, pa: { value: pa }, sk: { value: sk }, uBlur: U.uBlur }, vertexShader: 'varying vec3 d; varying float u; attribute float lon; void main(){ d = position; u = lon; gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.); gl_Position.z = gl_Position.w * .99999; }',
      fragmentShader: `uniform sampler2D pc, pa, sk; uniform float uBlur; varying vec3 d; varying float u;
        void main(){ float el = degrees(asin(clamp(normalize(d).y, -1., 1.))); vec3 c = texture(sk, vec2(u, 1. - max(el, .3) / 90.), uBlur * .5).rgb / .75 * .75;
          float v = (34. - el) / 48.; if (v > 0.) { vec2 q = vec2(u, min(v, .995)); float a = texture(pa, q, uBlur).r; c = c * (1. - a) + texture(pc, q, uBlur).rgb; }
          ${env ? 'c = mix(c, vec3(.13,.12,.105), smoothstep(-6., -13., el)); c *= 1.25;' : ''}
          gl_FragColor = vec4(c, 1.); ${env ? '' : '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n'} }` });
    const g = new T3.SphereGeometry(100, 128, 90), p = g.attributes.position, lon = new Float32Array(p.count);
    for (let j = 0, i = 0; j <= 90; j++) for (let k = 0; k <= 128; k++, i++) { const a = (k / 128 - .5) * 2 * Math.PI, e = (90 - j * 2) * Math.PI / 180; p.setXYZ(i, 100 * Math.cos(e) * Math.sin(a), 100 * Math.sin(e), -100 * Math.cos(e) * Math.cos(a)); lon[i] = k / 128; }
    g.setAttribute('lon', new T3.BufferAttribute(lon, 1));
    const m = this.domeMesh = new T3.Mesh(g, mat(false)); m.material.side = T3.DoubleSide; m.frustumCulled = false; m.renderOrder = 5; this.scene.add(m);
    const es = new T3.Scene(), em = new T3.Mesh(g, mat(true)); em.material.side = T3.DoubleSide; em.frustumCulled = false; es.add(em);
    const pm = new T3.PMREMGenerator(this.r); this.scene.environment = pm.fromScene(es, 0, .1, 300).texture; this.scene.environmentIntensity = 1; pm.dispose();
  }
  async ground() {
    const X = [], Z = []; for (let i = -60; i <= 60; i++) { const t = i / 60; X.push(Math.sign(t) * (Math.abs(t) * 22 + Math.pow(Math.abs(t), 5) * 400)); }
    for (const z of [0, .4, .8, 1.2, 1.5, 1.65, 1.8, 1.95, 2.1, 2.25, 2.45, 2.8, 3.2, 3.6, 4, 4.5, 5, 5.5, 6, 7, 8.5, 10, 12, 15, 19, 24, 30, 38]) { Z.push(z); if (z) Z.unshift(-z); }
    const V = [], I = [], n = Z.length; X.forEach(x => Z.forEach(z => V.push(x, groundY(x, z), z))); for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j; I.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(V, 3)); g.setIndex(I); g.computeVertexNormals();
    const u = { bc: { value: await tex('bal_c', { srgb: true }) }, bn: { value: await tex('bal_n') }, gc: { value: await tex('gra_c', { srgb: true }) }, gn: { value: await tex('gra_n') } }; this.balU = u;
    const m = patch(new T3.MeshStandardMaterial({ roughness: .95, transparent: true }), { key: 'ground', uniforms: u, fhead: 'uniform sampler2D bc,bn,gc,gn; vec4 gm; float gAO; vec3 gNrm;\n',
      color: `{ vec2 p = vWP.xz; float d = abs(p.y); vec4 n = texture(uNoise, p * .043), n2 = texture(uNoise, p * .31); float r = length(p);
        float wB = 1. - smoothstep(2.35, 2.75, d + (n2.r - .5) * .7), wG = smoothstep(3.3, 4.5, d + (n2.g - .5) * 1.6 + (n.b - .5) * 1.6), wP = clamp(1. - wB - wG, 0., 1.);
        vec2 q = p * .5, q2 = mat2(.8, .6, -.6, .8) * p * .43 + .37; float k = smoothstep(.42, .58, n.r);
        vec3 cb = mix(texture(bc, q).rgb, texture(bc, q2).rgb, k), nb = mix(texture(bn, q).rgb, texture(bn, q2).rgb * vec3(1.), k);
        vec3 cp = texture(bc, p * 1.35).rgb * vec3(1.12, 1.0, .84) * (.62 + .5 * n2.b), np = texture(bn, p * 1.35).rgb; float mud = smoothstep(.40, .66, n2.a * .6 + n.g * .4); cp = mix(cp, vec3(.17, .13, .09) * (.7 + .6 * n2.r), mud * .75);
        vec3 cg = mix(texture(gc, p * .5).rgb, texture(gc, q2).rgb, k) * mix(vec3(.80, .92, .75), vec3(1.55, 1.18, .72), smoothstep(.35, .7, n.g)), ng = mix(texture(gn, p * .5).rgb, texture(gn, q2).rgb, k);
        float rail = exp(-pow((d - .7535) * 3.2, 2.)); cb = mix(cb, cb * vec3(1.05, .70, .50), rail * .55); cb *= mix(vec3(.60, .56, .52), vec3(.92, .90, .86), smoothstep(.2, 1.9, d) * .7 + .3 * n2.r);
        diffuseColor.rgb = cb * wB * .92 + cp * wP + cg * wG; vec3 nn = nb * wB + np * wP + ng * wG; gAO = nn.z; nn.xy = nn.xy * 2. - 1.; gNrm = vec3(nn.x, 0., -nn.y);
        diffuseColor.rgb *= .45 + .65 * gAO; diffuseColor.a = 1. - smoothstep(20., 36., length(vec2(p.x * .75, p.y))) * smoothstep(5.4, 7.5, d); if (diffuseColor.a < .01) discard; }`,
      normal: `{ vec3 wn = inverseTransformDirection(normal, viewMatrix); wn = normalize(wn + gNrm * 1.05 * (1. - .6 * smoothstep(6., 30., vViewPosition.z))); normal = normalize((viewMatrix * vec4(wn, 0.)).xyz); }` });
    const o = new T3.Mesh(g, m); o.receiveShadow = true; o.renderOrder = 6; this.scene.add(o); this.groundMesh = o;
  }
  async track() {
    const S = this.scene;
    // rail section: half profile from top centre to foot edge, with the texture's v for each point
    const pr = [[0, 0, 0], [.012, -.0004, .08], [.022, -.0014, .155], [.029, -.0036, .20], [.034, -.0085, .235], [.0365, -.0155, .27], [.0372, -.040, .37], [.0345, -.0465, .40], [.014, -.0535, .45], [.0092, -.066, .50], [.0088, -.115, .66], [.0125, -.142, .74], [.024, -.152, .79], [.074, -.1705, .95], [.0762, -.175, .97], [.0762, -.185, 1]];
    const full = [...pr.slice(1).reverse().map(([z, y, v]) => [-z, y, v]), ...pr], xs = [-420, -120, -40, -12, 12, 40, 120, 420], V = [], N = [], UV = [], I = [];
    const nr = full.map((p, i) => { const a = full[Math.max(0, i - 1)], b = full[Math.min(full.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    xs.forEach(x => full.forEach((p, i) => { V.push(x, p[1], p[0]); N.push(0, nr[i][1], nr[i][0]); UV.push(x / 1.6, p[2]); })); const n = full.length;
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j; I.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(UV, 2)); g.setIndex(I);
    const rc = await tex('rail_c', { srgb: true, aniso: 16 }), rn = await tex('rail_nr', { aniso: 16 }), rm = await tex('rail_m', { aniso: 16 }); for (const t of [rc, rn, rm]) t.wrapT = T3.ClampToEdgeWrapping; this.railNR = rn;
    const jx = this.joints = { near: [], far: [] }; for (let k = -34; k < 35; k++) { jx.near.push(-6.55 + 11.9 * k); jx.far.push(-.9 + 11.9 * k + .3); }
    const rail = (z, off) => {
      const m = patch(new T3.MeshStandardMaterial({ map: rc, roughness: 1, metalness: 1 }), { key: 'rail', uniforms: { rn: { value: rn }, rm: { value: rm }, jo: { value: off } }, vhead: 'varying vec3 vT;', vbody: 'vT = normalize(cross(normal, vec3(1., 0., 0.)));', fhead: 'uniform sampler2D rn, rm; uniform float jo; varying vec3 vT; vec3 rs; float gap;\n',
        color: `rs = texture(rn, vMapUv).rgb; float jj = mod(vWP.x - jo + 5.95, 11.9) - 5.95; gap = 1. - smoothstep(.0018, .0034, abs(jj)); float batter = exp(-abs(jj) * 40.); diffuseColor.rgb *= 1. - .97 * gap; float ln = texture(uNoise, vec2(vWP.x * .05, .3)).r; diffuseColor.rgb *= .84 + .32 * ln; float stl = texture(rm, vMapUv).r; diffuseColor.rgb *= mix(vec3(.60, .56, .56), vec3(.86, .82, .77), stl);`,
        end: 'outgoingLight = mix(vec3(dot(outgoingLight, vec3(.25, .6, .15))) * vec3(1.03, 1., .95), outgoingLight, mix(1., .30, stl));', rough: 'roughnessFactor = clamp(rs.b + .02 * stl + .10 * batter + .6 * gap, .05, 1.);', metal: 'metalnessFactor = .86 * texture(rm, vMapUv).r * (1. - gap);',
        normal: '{ vec2 q = (rs.xy * 2. - 1.) * 1.1; vec3 t = normalize((viewMatrix * vec4(1., 0., 0., 0.)).xyz), b = normalize((viewMatrix * vec4(vT, 0.)).xyz); normal = normalize(normal + t * q.x - b * q.y); }' });
      const o = new T3.Mesh(g, m); o.position.z = z; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; S.add(o); return o;
    };
    this.rails = [rail(GAUGE, -6.55), rail(-GAUGE, -.6)];
    // sleepers
    const tc = await tex('tie_c', { srgb: true }), tn = await tex('tie_n'), r = rng(5), M = new T3.Matrix4(), Q = new T3.Quaternion(), E = new T3.Euler();
    const L = 1.3, w = .114, h = .17, b = .012, sec = [[-w, -h], [-w, -b], [-w + b, 0], [w - b, 0], [w, -b], [w, -h]], tv = [], tu = [], ti = [], tnm = [];
    const quad = (a, b_, c, d, nn, uv) => { const k = tv.length / 3; tv.push(...a, ...b_, ...c, ...d); for (let i = 0; i < 4; i++) tnm.push(...nn); tu.push(...uv); ti.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    const uu = [0, .13, .16, .84, .87, 1]; for (let i = 0; i < 5; i++) { const [x0, y0] = sec[i], [x1, y1] = sec[i + 1], l = Math.hypot(x1 - x0, y1 - y0); quad([x0, y0, -L], [x0, y0, L], [x1, y1, L], [x1, y1, -L], [(y0 - y1) / -l * -1 * -1, (x1 - x0) / l, 0], [0, uu[i], 1, uu[i], 1, uu[i + 1], 0, uu[i + 1]]); }
    for (const s of [1, -1]) { const p = s > 0 ? [[-w, -h], [w, -h], [w, 0], [-w, 0]] : [[w, -h], [-w, -h], [-w, 0], [w, 0]]; quad(...p.map(q => [q[0], q[1], s * L]), [0, 0, s], [.0, .05, .09, .05, .09, .95, 0, .95]); }
    const tg = new T3.BufferGeometry(); tg.setAttribute('position', new T3.Float32BufferAttribute(tv, 3)); tg.setAttribute('normal', new T3.Float32BufferAttribute(tnm, 3)); tg.setAttribute('uv', new T3.Float32BufferAttribute(tu, 2)); tg.setIndex(ti);
    const tm = patch(new T3.MeshStandardMaterial({ map: tc, roughness: .88, side: T3.DoubleSide }), { key: 'tie', uniforms: { tn: { value: tn } }, vhead: 'varying vec3 vL;', vbody: 'vL = position; vMapUv.y = (vMapUv.y + mod(float(gl_InstanceID), 4.)) * .25;', fhead: 'uniform sampler2D tn; varying vec3 vL;\n',
      color: 'vec4 tz = texture(uNoise, vWP.xz * .7); diffuseColor.rgb *= .85 + .5 * tz.r; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.22,.20,.17), smoothstep(.55,.8,tz.g) * .35); diffuseColor.rgb *= mix(.35, 1., smoothstep(-.10, -.005, vL.y));',
      normal: '{ vec3 q = texture(tn, vMapUv).xyz * 2. - 1.; normal = normalize(normal + (viewMatrix * vec4(q.y * 1.4, 0., q.x * 1.4, 0.)).xyz); }' });
    const nt = 640, ties = new T3.InstancedMesh(tg, tm, nt); this.tieX = [];
    for (let i = 0; i < nt; i++) { const x = (i - nt / 2) * .5 + (r() - .5) * .035; this.tieX.push(x); M.compose(new T3.Vector3(x, TIE_TOP - r() * .006, (r() - .5) * .08), Q.setFromEuler(E.set((r() - .5) * .006, (r() - .5) * .035, 0)), new T3.Vector3(.94 + r() * .12, 1, 1)); ties.setMatrixAt(i, M); }
    ties.receiveShadow = ties.castShadow = true; ties.frustumCulled = false; S.add(ties);
    // plates, spikes, joint bars
    const pm = this.metalMat = patch(new T3.MeshStandardMaterial({ roughness: .85, metalness: .15 }), { key: 'plate', color: 'vec4 z1 = texture(uNoise, vWP.xz * 3.1 + vWP.y * 5.), z2 = texture(uNoise, vWP.zx * 13. + vWP.y * 9.); diffuseColor.rgb = mix(vec3(.045, .026, .019), vec3(.135, .070, .040), smoothstep(.3, .7, z1.r)) * (.7 + .6 * z2.g); ' });
    const near = this.tieX.map((x, i) => [x, i]).filter(([x]) => Math.abs(x) < 15.5), pg = this.geo('plate'), pl = new T3.InstancedMesh(pg, pm, near.length * 2); let c = 0;
    for (const [x] of near) for (const s of [1, -1]) pl.setMatrixAt(c++, M.compose(new T3.Vector3(x, TIE_TOP, s * GAUGE), Q.setFromEuler(E.set(0, r() < .5 ? Math.PI : 0, 0)), new T3.Vector3(1, 1, 1)));
    this.plates = pl; this.plateAll = Array.from({ length: c }, (_, i) => { const m4 = new T3.Matrix4(); pl.getMatrixAt(i, m4); return m4; }); pl.castShadow = pl.receiveShadow = true; pl.frustumCulled = false; S.add(pl);
    const js = [...jx.near.map(x => [x, GAUGE]), ...[-.6, 11.3, -12.5, 23.2].map(x => [x, -GAUGE])].filter(([x]) => Math.abs(x) < 26), jm = new T3.InstancedMesh(this.geo('joint'), pm, js.length); js.forEach(([x, z], i) => jm.setMatrixAt(i, M.makeTranslation(x, 0, z))); jm.castShadow = jm.receiveShadow = true; jm.frustumCulled = false; S.add(jm);
    this.jointX = [-6.55, 5.35, -.6];
  }
  stones() {
    const r = rng(21), low = this.low, C = this.rocks = [], E = new T3.Euler(), Q = new T3.Quaternion(), pal = [[.30, .29, .275], [.40, .385, .36], [.22, .215, .21], [.36, .31, .27], [.46, .43, .39], [.27, .275, .285], [.33, .32, .30]];
    const dens = 250, n = 32 * 5 * dens;
    for (let i = 0; i < n; i++) {
      const lod = r(), x = (r() - .5) * 32, z = (r() - .5) * 5, d = Math.abs(z), s = [.034, .042, .05, .058][r() * 4 | 0] * (.9 + r() * .25); if (d > 2.5 - r() * .35) continue;
      if (d < 1.36) { const q = Math.abs(((x + 160) % .5 + .5) % .5 - 0); const off = Math.min(q, .5 - q); if (off < .135 && r() > .035) continue; if (off < .135) { if (Math.abs(d - GAUGE) < .22) continue; } }
      if (Math.abs(d - GAUGE) < .10) continue;
      const on = d < 1.36 && Math.min(((x + 160) % .5), .5 - ((x + 160) % .5)) < .135, y = on ? TIE_TOP + s * .22 : groundY(x, z) + s * (.05 + r() * .30), m = new T3.Matrix4().compose(new T3.Vector3(x, y, z), Q.setFromEuler(E.set((r() - .5) * 1.1, r() * 6.28, (r() - .5) * 1.1)), new T3.Vector3(s, s, s)), p = pal[r() * pal.length | 0], k = .50 + r() * .34, ru = Math.exp(-Math.pow((d - GAUGE) * 3, 2)) * .5;
      C.push({ x, z, lod, m, k: i % 6, c: [p[0] * k, p[1] * k * (1 - ru * .3), p[2] * k * (1 - ru * .48)] });
    }
    const mat = patch(new T3.MeshStandardMaterial({ roughness: .93 }), { key: 'rock', vhead: 'varying vec3 vL, vLN; uniform float uR;', uniforms: { uR: this.uR = { value: 5 } }, vbody: 'vL = position + instanceMatrix[3].xyz * 7.; vLN = abs(normal); transformed *= smoothstep(uR, uR * .74, distance(instanceMatrix[3].xz, uFocus.xz));', fhead: 'varying vec3 vL, vLN; vec4 rk;\n',
      color: 'rk = texture(uNoise, (vLN.y > .6 ? vL.xz : vLN.x > vLN.z ? vL.zy : vL.xy) * .55); vec4 rk2 = texture(uNoise, vL.xz * 2.3 + vL.y); diffuseColor.rgb *= .62 + .62 * rk.r + .25 * (rk2.g - .5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12,.095,.07), smoothstep(.55,.85,rk.b) * .6);', normal: '{ vec2 q = vec2(rk.g - texture(uNoise, vL.xz * .55 + .01).g, rk.a - .5) * .5; normal = normalize(normal + vec3(q, 0.)); }' });
    this.rockMesh = Array.from({ length: 6 }, (_, k) => { const m = new T3.InstancedMesh(this.geo('rock' + k), mat, 1400); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.instanceColor = new T3.InstancedBufferAttribute(new Float32Array(1400 * 3), 3); m.count = 0; this.scene.add(m); return m; });
  }
  grass() {
    const r = rng(9), V = [], C = [], N = [], I = [];
    for (let b = 0; b < 17; b++) {
      const a = r() * 6.28, dx = Math.cos(a), dz = Math.sin(a), ox = (r() - .5) * .20, oz = (r() - .5) * .20, L = (b % 2 ? .28 : .5) + r() * .5, bend = (.25 + r() * .75) * L, w = .0045 + r() * .004, dry = r(), k = V.length / 3;
      [0, .38, .74, 1].forEach((t, i) => { const y = L * (t - .16 * t * t * bend / L) - .02, q = bend * t * t, ww = w * (1 - t * t * .8); for (const s of i < 3 ? [-1, 1] : [0]) { V.push(ox + dx * q - dz * ww * s, y, oz + dz * q + dx * ww * s); N.push(dx * .3 - dz * s * .35, .85, dz * .3 + dx * s * .35); C.push(t, dry, 0); } });
      I.push(k, k + 1, k + 3, k, k + 3, k + 2, k + 2, k + 3, k + 5, k + 2, k + 5, k + 4, k + 4, k + 5, k + 6);
    }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); g.setAttribute('aB', new T3.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const m = patch(new T3.MeshStandardMaterial({ roughness: .75, side: T3.DoubleSide }), { key: 'grass', vhead: 'attribute vec3 aB; varying vec4 vB;', fhead: 'varying vec4 vB;\n',
      vbody: `vec3 ip = instanceMatrix[3].xyz; float ph = ip.x * .7 + ip.z * .5; float wv = sin(uTime * 1.7 + ph) * .5 + sin(uTime * 3.1 + ph * 2.3) * .25; float pass = uGust * smoothstep(uTrain.x - 6., uTrain.x, ip.x) * (1. - smoothstep(uTrain.y, uTrain.y + 10., ip.x)) * exp(-(abs(ip.z) - 3.) * .22);
        transformed.x += aB.x * aB.x * (wv * .06 + pass * (.42 + .18 * sin(uTime * 17. + ph * 5.))); transformed.z += aB.x * aB.x * (wv * .03 + pass * .12 * sin(uTime * 13. + ph * 3.)); transformed.y -= aB.x * pass * .08; vB = vec4(aB, fract(ph * 3.7));`,
      color: 'vec4 gz = texture(uNoise, vWP.xz * .043); float dr = clamp(smoothstep(.35, .7, gz.g) * .9 + vB.w * .5 + (vB.y - .5) * .9 - .15, 0., 1.); vec3 lo = mix(vec3(.035,.055,.012), vec3(.13,.095,.04), dr), hi = mix(vec3(.17,.235,.055), vec3(.50,.40,.19), dr); diffuseColor.rgb = mix(lo, hi, smoothstep(0., .9, vB.x));',
      normal: 'normal = normalize(mix(normal, (viewMatrix * vec4(0., 1., 0., 0.)).xyz, .45));', end: 'outgoingLight += diffuseColor.rgb * vec3(1.,.9,.5) * .28 * vB.x;' });
    const Cs = this.tufts = [], E = new T3.Euler(), Q = new T3.Quaternion(), put = (x, z, s, sy) => Cs.push({ x, z, m: new T3.Matrix4().compose(new T3.Vector3(x, groundY(x, z), z), Q.setFromEuler(E.set(0, r() * 6.28, 0)), new T3.Vector3(s, s * sy, s)) });
    const nn = this.low ? 9000 : 15000; for (let i = 0; i < nn; i++) { const x = (r() - .5) * 40, z = (3.5 + Math.pow(r(), 1.5) * 13) * (r() < .5 ? 1 : -1), d = Math.abs(z), q = Math.sin(x * .9 + z) * Math.sin(z * 1.3 - x * .4) + (r() - .5) * 1.2; if (q < -.15 - (d - 4.2) * .5) continue; const s = (.28 + .42 * sstep(3.6, 7.5, d)) * (.7 + r() * .7) * (d > 8 ? 1.35 : 1); put(x, z, s, .8 + r() * .5); }
    for (let i = 0; i < 90; i++) { const x = (r() - .5) * 32, z = (1.75 + r() * 1.9) * (r() < .5 ? 1 : -1); for (let j = 0; j < 3; j++) put(x + (r() - .5) * .14, z + (r() - .5) * .14, .13 + r() * .16, .9); }
    const o = this.grassMesh = new T3.InstancedMesh(g, m, this.low ? 5200 : 9000); o.receiveShadow = true; o.frustumCulled = false; o.count = 0; this.scene.add(o);
  }
  poles() {                              // a line of old telegraph poles on the far side, for depth
    const g = [], wood = new T3.MeshStandardMaterial({ color: 0x4d463e, roughness: .95 }), P = new T3.CylinderGeometry(.11, .15, 8.4, 10), A = new T3.BoxGeometry(.1, .12, 2.2), I = new T3.CylinderGeometry(.03, .045, .12, 8), gl = new T3.MeshStandardMaterial({ color: 0x5f8f86, roughness: .15 }), wm = new T3.LineBasicMaterial({ color: 0x1b1a18, transparent: true, opacity: .75 });
    const xs = [-186, -146, -106, -66, -26, 14, 54, 94, 134, 174], zp = -10.5; xs.forEach((x, i) => { const p = new T3.Mesh(P, wood); p.position.set(x, 3.5, zp); p.rotation.z = Math.sin(i * 7) * .02; p.castShadow = Math.abs(x) < 30; g.push(p); for (const y of [7.1, 6.5]) { const a = new T3.Mesh(A, wood); a.position.set(x + .12, y, zp); g.push(a); for (const z of [-.95, -.45, .45, .95]) { const q = new T3.Mesh(I, gl); q.position.set(x + .12, y + .12, zp + z); g.push(q); } } });
    for (const y of [7.1, 6.5]) for (const z of [-.95, -.45, .45, .95]) { const pts = []; for (let i = 0; i < xs.length - 1; i++) for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push(new T3.Vector3(lerp(xs[i], xs[i + 1], t), y + .19 - .75 * 4 * t * (1 - t) * (.9 + .1 * z), zp + z)); } g.push(new T3.Line(new T3.BufferGeometry().setFromPoints(pts), wm)); }
    this.scene.add(...g);
  }
  // refill the instanced stones and grass around the viewer
  follow(p, fwd, near) {
    U.uFocus.value.copy(p).addScaledVector(fwd, near ? .7 : 1.6); if (this.near !== near) { this.near = near; this.last = null; this.uR.value = near ? 2.0 : this.low ? 3.9 : 5.2; } const f = U.uFocus.value; if (this.last && Math.hypot(f.x - this.last.x, f.z - this.last.z) < (near ? .15 : .35)) return; this.last = f.clone();
    const R = this.uR.value, L = near ? 1 : this.low ? .34 : .42, n = [0, 0, 0, 0, 0, 0]; for (const c of this.rocks) if (c.lod < L && Math.abs(c.x - f.x) < R && Math.hypot(c.x - f.x, c.z - f.z) < R && n[c.k] < 1400) { const m = this.rockMesh[c.k], i = n[c.k]++; c.m.toArray(m.instanceMatrix.array, i * 16); m.instanceColor.array.set(c.c, i * 3); }
    this.rockMesh.forEach((m, k) => { m.count = n[k]; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; });
    const G = this.grassMesh, max = G.instanceMatrix.count, rg = near ? 11 : this.low ? 16 : 18; let k = 0; for (const c of this.tufts) if (k < max && Math.hypot(c.x - p.x, c.z - p.z) < rg) c.m.toArray(G.instanceMatrix.array, k++ * 16); G.count = k; G.instanceMatrix.needsUpdate = true;
    let q = 0; for (const m of this.plateAll) if (Math.abs(m.elements[12] - p.x) < (this.low ? 5 : 8)) this.plates.setMatrixAt(q++, m); this.plates.count = q; this.plates.instanceMatrix.needsUpdate = true;
  }
}
