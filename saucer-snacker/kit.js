'use strict';
// Building kit: small shapes that merge into one mesh per object, with cartoon shading and ink outlines.
const PI = Math.PI, TAU = PI * 2;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeOut = t => 1 - (1 - t) ** 3;
const backOut = t => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed & 0xfffffff) / 0x10000000; };
const rr = (a, b) => a + rnd() * (b - a);
const pick = a => a[Math.floor(rnd() * a.length) % a.length];

const _c = new THREE.Color(), _m4 = new THREE.Matrix4(), _e = new THREE.Euler(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _w = new THREE.Vector3();

// Colour words: '#hex', '*#hex' = glows (no shading), 'T' or 'T.8' = takes the object's own tint (at that brightness)
function ink(c) {
  let glow = 0, tint = 0, k = 1;
  if (c[0] === '*') { glow = 1; c = c.slice(1); }
  if (c[0] === 'T') { tint = 1; k = c.length > 1 ? +c.slice(1) : 1; _c.setRGB(k, k, k); } else _c.set(c);
  return [_c.r, _c.g, _c.b, tint, glow];
}
const geoCache = {};
const base = (key, make) => geoCache[key] || (geoCache[key] = (g => g.index ? g.toNonIndexed() : g)(make()));

function part(g, c, x, y, z, rx, ry, rz, sx = 1, sy = 1, sz = 1) {
  const p = g.attributes.position.array, n = g.attributes.normal.array, N = p.length;
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  const nm = new THREE.Matrix3().getNormalMatrix(m);
  const P = new Float32Array(N), Q = new Float32Array(N);
  for (let i = 0; i < N; i += 3) {
    _v.set(p[i], p[i + 1], p[i + 2]).applyMatrix4(m); P[i] = _v.x; P[i + 1] = _v.y; P[i + 2] = _v.z;
    _v.set(n[i], n[i + 1], n[i + 2]).applyMatrix3(nm).normalize(); Q[i] = _v.x; Q[i + 1] = _v.y; Q[i + 2] = _v.z;
  }
  return { P, Q, c: ink(c) };
}
// Rounded box (y is the bottom), crisp box, cylinder, ball, ring, extruded outline
function B(w, h, d, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, rad = .22) {
  const r = Math.min(w, h, d) * rad, key = 'B' + [w, h, d, r].map(v => v.toFixed(3));
  const g = base(key, () => {
    const g = new THREE.BoxGeometry(2, 2, 2, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2];
    for (let i = 0; i < p.count; i++) {
      const v = [p.getX(i), p.getY(i), p.getZ(i)], q = [], o = [];
      for (let a = 0; a < 3; a++) { const s = Math.abs(v[a]) > .9 ? Math.sign(v[a]) : Math.sign(v[a]) * .999; const at = Math.abs(v[a]) > .9 ? H[a] : H[a] - r; q[a] = s < 0 ? -at : at; o[a] = clamp(q[a], -(H[a] - r), H[a] - r); }
      _v.set(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize();
      p.setXYZ(i, o[0] + _v.x * r, o[1] + _v.y * r, o[2] + _v.z * r); n.setXYZ(i, _v.x, _v.y, _v.z);
    }
    return g;
  });
  return part(g, c, x, y + h / 2, z, rx, ry, rz);
}
const K = (w, h, d, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => part(base('K', () => new THREE.BoxGeometry(1, 1, 1)), c, x, y + h / 2, z, rx, ry, rz, w, h, d);
const C = (r1, r2, h, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, seg = 12) => part(base('C' + (r2 / r1).toFixed(3) + '_' + seg, () => new THREE.CylinderGeometry(r2 / r1, 1, 1, seg)), c, x, y + h / 2, z, rx, ry, rz, r1, h, r1);
const S = (r, c, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, seg = 12, ry = 0, rz = 0) => part(base('S' + seg, () => new THREE.SphereGeometry(1, seg, Math.round(seg * .7))), c, x, y, z, 0, ry, rz, r * sx, r * sy, r * sz);
const D = (r, c, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => part(base('D', () => new THREE.IcosahedronGeometry(1, 0)), c, x, y, z, 0, x * 3, z, r * sx, r * sy, r * sz); // tiny ball
const O = (R, r, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sy = 1, seg = 18) => part(base('O' + (r / R).toFixed(3) + '_' + seg, () => new THREE.TorusGeometry(1, r / R, 5, seg).rotateX(PI / 2)), c, x, y, z, rx, ry, rz, R, R * sy, R);
function X(pts, h, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sideC) {
  const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1])));
  const tri = THREE.ShapeUtils.triangulateShape(sh.getPoints(), []), v = sh.getPoints(), P = [], N = [];
  const push = (a, n) => { P.push(...a); N.push(...n); };
  const top = [], cen = v.reduce((s, p) => [s[0] + p.x / v.length, s[1] + p.y / v.length], [0, 0]), be = .93;
  for (const p of v) top.push([lerp(cen[0], p.x, be), lerp(cen[1], p.y, be)]);
  for (const t of tri) { let [a, b, d] = t; const area = (v[b].x - v[a].x) * (v[d].y - v[a].y) - (v[d].x - v[a].x) * (v[b].y - v[a].y); if (area < 0) [b, d] = [d, b]; for (const i of [a, b, d]) push([top[i][0], h, -top[i][1]], [0, 1, 0]); }
  let A = 0; for (let i = 0; i < v.length; i++) { const a = v[i], b = v[(i + 1) % v.length]; A += a.x * b.y - b.x * a.y; }
  for (let i = 0; i < v.length; i++) {
    let a = i, b = (i + 1) % v.length; if (A < 0) [a, b] = [b, a];
    const dx = v[b].x - v[a].x, dy = v[b].y - v[a].y, L = Math.hypot(dx, dy) || 1, n = [dy / L * .8, .6, dx / L * .8];
    const lo = k => [v[k].x, 0, -v[k].y], hi = k => [top[k][0], h, -top[k][1]];
    for (const q of [lo(a), lo(b), hi(b), lo(a), hi(b), hi(a)]) push(q, n);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3));
  return part(g, c, x, y, z, rx, ry, rz);
}
const circ = (n, r, f = () => 1) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, k = r * f(i, a); return [Math.cos(a) * k, Math.sin(a) * k]; });
const starPts = (n, r, q = .5) => circ(n * 2, r, i => i % 2 ? q : 1);
// A cartoon face looking at the camera: two eyes, optional smile
const eyes = (x, y, z, s, gap = 1.1, mood = 1) => [
  S(s, '*#ffffff', x - s * gap, y, z, 1, 1.2, .6, 9), S(s, '*#ffffff', x + s * gap, y, z, 1, 1.2, .6, 9),
  S(s * .55, '*#1d1430', x - s * gap * .8, y - s * .05, z + s * .45, 1, 1.25, .5, 7), S(s * .55, '*#1d1430', x + s * gap * .8, y - s * .05, z + s * .45, 1, 1.25, .5, 7),
  ...(mood ? [part(base('smile', () => new THREE.TorusGeometry(1, .22, 6, 10, PI).rotateZ(PI)), '*#1d1430', x, y - s * 1.35, z + s * .25, -.15, 0, 0, s * .8, s * .55, s * .5)] : [])];

// Merge parts, sit them on the ground and scale them so their biggest half-size is 1
function mergeParts(parts, fit = true, sit = true) {
  parts = parts.flat(Infinity); let n = 0; for (const p of parts) n += p.P.length / 3;
  const P = new Float32Array(n * 3), Q = new Float32Array(n * 3), H = new Float32Array(n * 3), Col = new Float32Array(n * 3), F = new Float32Array(n * 2);
  let o = 0;
  for (const p of parts) {
    const k = p.P.length / 3; P.set(p.P, o * 3); Q.set(p.Q, o * 3);
    const map = new Map(), key = i => Math.round(p.P[i * 3] * 500) + ',' + Math.round(p.P[i * 3 + 1] * 500) + ',' + Math.round(p.P[i * 3 + 2] * 500);
    for (let i = 0; i < k; i++) { const a = key(i); let s = map.get(a); if (!s) map.set(a, s = [0, 0, 0]); s[0] += p.Q[i * 3]; s[1] += p.Q[i * 3 + 1]; s[2] += p.Q[i * 3 + 2]; }
    for (let i = 0; i < k; i++) { const s = map.get(key(i)), L = Math.hypot(...s) || 1; H[(o + i) * 3] = s[0] / L; H[(o + i) * 3 + 1] = s[1] / L; H[(o + i) * 3 + 2] = s[2] / L; }
    for (let i = 0; i < k; i++) { Col[(o + i) * 3] = p.c[0]; Col[(o + i) * 3 + 1] = p.c[1]; Col[(o + i) * 3 + 2] = p.c[2]; F[(o + i) * 2] = p.c[3]; F[(o + i) * 2 + 1] = p.c[4]; }
    o += k;
  }
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < n * 3; i++) { const a = i % 3; if (P[i] < lo[a]) lo[a] = P[i]; if (P[i] > hi[a]) hi[a] = P[i]; }
  const cx = (lo[0] + hi[0]) / 2, cz = (lo[2] + hi[2]) / 2, half = Math.max((hi[0] - lo[0]) / 2, (hi[2] - lo[2]) / 2, (hi[1] - lo[1]) / 2), k = fit ? 1 / half : 1, y0 = sit ? lo[1] : 0;
  if (fit) for (let i = 0; i < n; i++) { P[i * 3] = (P[i * 3] - cx) * k; P[i * 3 + 1] = (P[i * 3 + 1] - y0) * k; P[i * 3 + 2] = (P[i * 3 + 2] - cz) * k; }
  const g = new THREE.BufferGeometry(), at = (nm, a, s) => g.setAttribute(nm, new THREE.BufferAttribute(a, s));
  at('position', P, 3); at('normal', Q, 3); at('sn', H, 3); at('color', Col, 3); at('fx', F, 2);
  g.userData = { h: (hi[1] - lo[1]) * k, w: Math.max(hi[0] - lo[0], hi[2] - lo[2]) / 2 * k, tris: n / 3 };
  return g;
}

// Flat painting on the ground: drawn in order, no depth, exact colours
function paint(list) {
  const P = [], Col = [];
  const tri = (a, b, c, k) => { for (const p of [a, b, c]) { P.push(p[0], 0, p[1]); Col.push(...k); } };
  const api = {
    poly(pts, c) { const k = ink(c).slice(0, 3); let A = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; A += p[0] * q[1] - q[0] * p[1]; }); if (A > 0) pts = pts.slice().reverse(); const f = THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(p[0], p[1])), []); for (const t of f) { let [a, b, d] = t; const ar = (pts[b][0] - pts[a][0]) * (pts[d][1] - pts[a][1]) - (pts[d][0] - pts[a][0]) * (pts[b][1] - pts[a][1]); if (ar > 0) [b, d] = [d, b]; tri(pts[a], pts[b], pts[d], k); } },
    rect(x, z, w, h, c, a = 0) { const q = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(p => [x + p[0] * Math.cos(a) - p[1] * Math.sin(a), z + p[0] * Math.sin(a) + p[1] * Math.cos(a)]); api.poly(q, c); },
    rrect(x, z, w, h, r, c) { const p = []; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, PI / 2], [-1, -1, PI], [1, -1, PI * 1.5]]) for (let i = 0; i <= 5; i++) { const a = a0 + i / 5 * PI / 2; p.push([x + sx * (w / 2 - r) + Math.cos(a) * r, z + sz * (h / 2 - r) + Math.sin(a) * r]); } api.poly(p, c); },
    disc(x, z, r, c, rz = r, n = 40, f) { api.poly(circ(n, 1, f).map(p => [x + p[0] * r, z + p[1] * rz]), c); },
    blob(x, z, r, c, rough = .14, rz = r) { const a = rnd() * 9, b = rnd() * 9; api.disc(x, z, r, c, rz, 36, (i, t) => 1 + rough * Math.sin(t * 3 + a) + rough * .6 * Math.sin(t * 5 + b)); },
    line(pts, w, c) { for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); api.rect((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, L, w, c, Math.atan2(b[1] - a[1], b[0] - a[0])); if (i) api.disc(a[0], a[1], w / 2, c, w / 2, 14); } }
  };
  list(api);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(Col), 3));
  return g;
}

// Materials
const toonSteps = (() => { const v = [150, 205, 255, 255], a = new Uint8Array(16); v.forEach((k, i) => a.set([k, k, k, 255], i * 4)); const t = new THREE.DataTexture(a, 4, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
function toon() {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonSteps });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 fx; varying float vGlow;')
      .replace('#include <color_vertex>', 'vColor = color; vGlow = fx.y;\n#ifdef USE_INSTANCING_COLOR\n vColor.rgb = mix(vColor.rgb, vColor.rgb * instanceColor, fx.x);\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;')
      .replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, diffuseColor.rgb, vGlow);\n#include <opaque_fragment>');
  };
  return m;
}
const mats = {
  toon: toon(),
  line: new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { w: { value: .004 }, c: { value: new THREE.Color('#2b1840') } },
    vertexShader: `attribute vec3 sn; uniform float w; void main(){ mat4 m = modelMatrix;
      #ifdef USE_INSTANCING
      m = m * instanceMatrix;
      #endif
      vec4 v = viewMatrix * m * vec4(position,1.); float k = length(m[0].xyz);
      vec3 n = normalize(mat3(viewMatrix) * (mat3(m) * sn)); v.xyz += n * min(w * -v.z, k * .055); gl_Position = projectionMatrix * v; }`,
    fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor = vec4(c,1.); \n#include <colorspace_fragment>\n }'
  }),
  flat: new THREE.MeshBasicMaterial({ vertexColors: true, depthTest: false, depthWrite: false }),
  shade: new THREE.ShadowMaterial({ opacity: .26, color: '#1c0f3a', depthTest: false, depthWrite: false }),
  halo: new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 u; varying vec3 c; void main(){ u = uv * 2. - 1.; c = vec3(1.);
      #ifdef USE_INSTANCING_COLOR
      c = instanceColor;
      #endif
      gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position,1.); }`,
    fragmentShader: 'varying vec2 u; varying vec3 c; void main(){ float d = clamp(1.-length(u),0.,1.); gl_FragColor = vec4(c * d * d * .85, 1.); }'
  })
};
// One mesh pair (body + ink outline) for many copies of an object
function flock(geo, max, shadows, outline = true) {
  const g = new THREE.Group(), body = new THREE.InstancedMesh(geo, mats.toon, max);
  body.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  body.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); body.instanceColor.setUsage(THREE.DynamicDrawUsage);
  body.castShadow = shadows; body.receiveShadow = false; body.frustumCulled = false; body.count = 0; g.add(body);
  let line = null;
  if (outline) { line = new THREE.InstancedMesh(geo, mats.line, 1); line.instanceMatrix = body.instanceMatrix; line.frustumCulled = false; line.count = 0; g.add(line); }
  return { g, body, line, count(n) { body.count = n; if (line) line.count = n; g.visible = n > 0; } };
}
