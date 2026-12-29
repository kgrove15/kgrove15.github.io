'use strict';
// Every sound effect, drawn sample by sample. Nothing here glides up high: the thwoom stays low and the voices stay soft.
const VOX = (() => {
  const SR = 22050, W = Math.PI * 2; let sd = 5; const rn = () => { sd = (sd * 48271) % 2147483647; return sd / 1073741823.5 - 1; };
  const mk = d => new Float32Array(Math.ceil(d * SR)), at = (pts, u) => { for (let i = 1; i < pts.length; i++) if (u <= pts[i][0]) { const [a, x] = pts[i - 1], [b, y] = pts[i]; let k = (u - a) / (b - a || 1); k = k * k * (3 - 2 * k); return x + (y - x) * k; } return pts[pts.length - 1][1]; };
  const add = (o, s, t = 0, g = 1) => { const n = Math.floor(t * SR); for (let i = 0; i < s.length && n + i < o.length; i++) o[n + i] += s[i] * g; return o; };
  const seq = (d, ...L) => { const o = mk(d); for (const [s, t, g] of L) add(o, s, t, g); return o; };
  const fade = (o, a = .004, r = .02) => { const A = a * SR, R = r * SR, N = o.length; for (let i = 0; i < A; i++) o[i] *= i / A; for (let i = 0; i < R; i++) o[N - 1 - i] *= i / R; return o; };
  const norm = (o, p = .9) => { let m = 0; for (const v of o) m = Math.max(m, Math.abs(v)); if (m) for (let i = 0; i < o.length; i++) o[i] *= p / m; return o; };
  // tone: gliding pitch line, loudness line, a few overtones
  function tone(d, f, e, H = [1], vib = 0) { const o = mk(d), ph = H.map(() => 0); for (let i = 0; i < o.length; i++) { const u = i / o.length, t = i / SR, F = (typeof f === 'number' ? f : at(f, u)) * (1 + vib * Math.sin(W * 9 * t)), E = at(e, u); for (let k = 0; k < H.length; k++) { ph[k] += W * F * (k + 1) / SR; o[i] += Math.sin(ph[k]) * H[k] * E; } } return o; }
  // struck thing: overtones that die away
  function hit(d, parts) { const o = mk(d); for (const [f, g, dec] of parts) for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] += Math.sin(W * f * t) * g * Math.exp(-t / dec); } return fade(o, .0015, .02); }
  // soft air: noise through a moving two-pole band
  function air(d, f, e, q = 1.4) { const o = mk(d); let a = 0, b = 0; for (let i = 0; i < o.length; i++) { const u = i / o.length, F = Math.min(.9, 2 * Math.sin(Math.PI * at(f, u) / SR)); a += F * b; const h = rn() - a - b / q; b += F * h; o[i] = b * at(e, u); } return o; }
  // little singer: harmonics shaped by the mouth. mouth = [[time, F1, F2], ...]
  function sing(d, f, mouth, e, o2 = {}) {
    const o = mk(d), B1 = o2.b1 || 110, B2 = o2.b2 || 170, top = o2.top || 2600, M1 = mouth.map(m => [m[0], m[1]]), M2 = mouth.map(m => [m[0], m[2]]); let ph = 0; const G = new Float32Array(40);
    for (let i = 0; i < o.length; i++) {
      const u = i / o.length, t = i / SR, F = at(f, u) * (1 + (o2.vib ?? .012) * Math.sin(W * (o2.vr || 6) * t)); ph += F / SR;
      if (i % 48 === 0) { const a = at(M1, u), b = at(M2, u); for (let k = 1; k < 40; k++) { const q = k * F; G[k] = q > top ? 0 : (1 / (1 + ((q - a) / B1) ** 2) + .55 / (1 + ((q - b) / B2) ** 2) + .05) / k ** .55 * (1 - (q / top) ** 4); } }
      let s = 0; for (let k = 1; k < 40 && G[k]; k++) s += Math.sin(W * ph * k) * G[k]; o[i] = s * at(e, u);
    }
    if (o2.breath) add(o, air(d, [[0, 500], [1, 700]], e.map(x => [x[0], x[1] * o2.breath]), 2)); return o;
  }
  const pluck = [[0, 0], [.03, 1], [.3, .4], [1, 0]], E1 = [[0, 0], [.08, 1], [.5, .6], [1, 0]];
  const OO = [330, 800], AH = [720, 1150], EH = [520, 1500], MM = [240, 700], OH = [470, 880];
  // The vacuum, three ways. Each: air rushes in, the thing blocks the opening, the air cuts off, and a muffled bump goes up the hose.
  // p = where along the sound the thing goes in. lo = how deep (bigger things are deeper).
  const flutter = (o, k = .3) => { let a = 0; for (let i = 0; i < o.length; i++) { a += (rn() - a) * .004; o[i] *= 1 + a * k * 14; } return o; };
  const soften = (o, f) => { const c = 1 - Math.exp(-W * f / SR); let a = 0, b = 0; for (let i = 0; i < o.length; i++) { a += c * (o[i] - a); b += c * (a - b); o[i] = b; } return o; };
  const bump = [[0, 0], [.12, 1], [.7, .85], [1, 0]];
  function hose(d, lo) { // mostly air, like a real one
    const p = .6, o = mk(d + .16), rush = [[0, 0], [.3, .42], [p * .88, 1], [p, .95], [p + .05, .1], [1, 0]];
    add(o, norm(flutter(air(d, [[0, lo * 2.2], [p, lo * 5], [1, lo * 1.6]], rush, .8)), 1), 0, .95); add(o, norm(flutter(air(d, [[0, lo * 5], [p, lo * 10], [1, lo * 4]], rush, .9)), 1), 0, .5);
    add(o, norm(air(.3, [[0, lo * 4.6], [.3, lo * 2.4], [1, lo * 1.3]], [[0, 0], [.05, 1], [.4, .35], [1, 0]], 5), 1), d * p, .6); // the hose rings as it goes up
    add(o, tone(.15, [[0, lo * 1.5], [.3, lo * .85], [1, lo * .55]], [[0, 0], [.06, 1], [.4, .5], [1, 0]], [1, .3, .1]), d * p + .008, .62); return soften(fade(o, .02, .05), 1900);
  }
  function tube(d, lo) { // a hollow pipe: the same air, heard through a long tube
    const p = .62, x = norm(flutter(air(d, [[0, 500], [p, 900], [1, 400]], [[0, 0], [.3, .45], [p * .9, 1], [p, 1], [p + .04, .06], [1, 0]], .7)), 1), o = mk(d + .25); let y = 0;
    for (let i = 0; i < o.length; i++) { const u = i / x.length, D = SR / (2 * at([[0, lo * 1.25], [p, lo * 1.6], [p + .12, lo * .95], [1.6, lo * .8]], u)), q = i - D, k = Math.floor(q), v = q > 1 ? o[k] * (1 - q + k) + o[k + 1] * (q - k) : 0; y += .42 * (v - y); o[i] = (x[i] || 0) * .3 - y * (u < p ? .93 : .86); }
    norm(o, .8); add(o, tone(.17, [[0, lo * 1.3], [.25, lo * .8], [1, lo * .55]], [[0, 0], [.05, 1], [.4, .45], [1, 0]], [1, .35, .15]), d * p, .6); return soften(fade(o, .02, .08), 1500);
  }
  function gulpy(d, lo) { // the softest: a short breath, then one round swallow
    const p = .5, o = mk(d + .12); add(o, norm(air(d, [[0, lo * 2.4], [p, lo * 4], [1, lo * 2]], [[0, 0], [p * .5, .5], [p * .9, 1], [p, .6], [p + .06, 0], [1, 0]], 1.1), 1), 0, .7);
    add(o, tone(d * .55, [[0, lo * 1.1], [.3, lo * 2.3], [.55, lo * 1.5], [1, lo * .8]], [[0, 0], [.12, .8], [.3, 1], [.6, .5], [1, 0]], [1, .22, .06]), d * (p - .08), .9); return soften(fade(o, .015, .05), 1600);
  }
  const thw = (name, f, lens) => Object.fromEntries(['S', 'M', 'L', 'XL'].map((z, i) => [name + z, () => f(lens[i], [150, 118, 92, 74][i])]));
  // Instruments for the music
  const nylon = m => { const f = 440 * 2 ** ((m - 69) / 12), d = 1.7, n = SR / f, N = Math.floor(n), b = new Float32Array(N + 2), o = mk(d); let lp = 0; for (let i = 0; i < N; i++) { lp += .28 * (rn() - lp); b[i] = lp; } let mean = 0; for (let i = 0; i < N; i++) mean += b[i] / N; for (let i = 0; i < N; i++) o[i] = b[i] - mean; const fr = n - N; for (let i = N + 1; i < o.length; i++) { const a = o[i - N], c = o[i - N - 1]; o[i] = (a * (1 - fr * .5 - .24) + c * (fr * .5 + .24)) * .9965; } return soften(fade(o, .003, .25), 2400); };
  // struck or plucked strings and bars, one overtone at a time: [times the note, loudness, how long it rings]
  const ring = (m, d, parts, a = .005, trem = 0) => { const f = 440 * 2 ** ((m - 69) / 12), o = mk(d); for (const [k, g, dec] of parts) { if (f * k > 6000) continue; for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] += Math.sin(W * f * k * t) * g * Math.exp(-t / dec); } } if (trem) for (let i = 0; i < o.length; i++) o[i] *= 1 - trem * (.5 - .5 * Math.cos(W * 4.6 * i / SR)); return fade(o, a, Math.min(.5, d * .3)); };
  const ep = m => () => ring(m, 2.6, [[1, 1, 1.1], [1.003, .35, 1.2], [2, .28, .5], [3, .1, .25], [7, .035, .06]], .01, .14);
  const vibe = () => ring(72, 2.4, [[1, 1, .9], [3.98, .07, .12], [2, .06, .5]], .012, .3), mar = () => ring(74, 1, [[1, 1, .24], [3.93, .12, .05], [2, .05, .15]], .003);
  const uke = m => () => { const o = ring(m, .9, [[1, 1, .3], [2, .5, .2], [3, .28, .13], [4, .14, .08], [5, .07, .05]], .003); return o; };
  // soft drums: rounded kick, brushed snare, small hat, shaker, wooden rim, finger snap, brush
  const nz = (d, f, dec, q = .8, top = 7000) => { const o = mk(d); let a = 0, b = 0; for (let i = 0; i < o.length; i++) { const F = Math.min(1.1, 2 * Math.sin(Math.PI * f / SR)); a += F * b; const h = rn() - a - b / q; b += F * h; o[i] = b * Math.exp(-i / SR / dec); } return fade(soften(o, top), .002, .01); };
  const slow = (o, t) => { const A = t * SR; for (let i = 0; i < A; i++) o[i] *= i / A; return o; };
  const kick = () => add(tone(.24, [[0, 135], [.2, 72], [1, 54]], [[0, 0], [.03, 1], [.35, .45], [1, 0]], [1, .2]), nz(.02, 1200, .006), 0, .15), snare = () => add(nz(.16, 1700, .045, .7, 4500), hit(.12, [[195, 1, .035]]), 0, .12), tick = (d, dec) => { const o = mk(d); let lo = 0; for (let i = 0; i < o.length; i++) { const x = rn(); lo += .5 * (x - lo); o[i] = (x - lo) * Math.exp(-i / SR / dec); } return fade(soften(o, 4200), .001, .01); }, hat = () => tick(.07, .013), shk = () => slow(tick(.1, .028), .02);
  const rim = () => hit(.09, [[820, 1, .013], [1310, .4, .008], [410, .3, .02]]), snap = () => add(nz(.1, 1500, .016, 1.6, 4500), nz(.04, 2300, .006, 1.4, 4500), .009, .5), brush = () => slow(nz(.13, 2400, .035, .8, 4500), .012);
  // round synth bass, plucked strings, a soft square pluck and a little clarinet
  const sbass = m => () => ring(m, .8, [[1, 1, .5], [2, .55, .22], [3, .32, .12], [4, .18, .08], [5, .1, .05]], .005), pizz = () => ring(50, .7, [[1, 1, .16], [2, .6, .11], [3, .3, .07], [4, .16, .045], [5, .08, .03]], .003), pluck2 = m => () => ring(m, .7, [[1, 1, .2], [3, .3, .09], [5, .13, .05], [7, .06, .03]], .004);
  const clar = () => { const o = mk(.8); for (const [k, g] of [[1, 1], [2, .06], [3, .38], [5, .16], [7, .06]]) for (let i = 0; i < o.length; i++) o[i] += Math.sin(W * 293.66 * k * i / SR) * g; for (let i = 0; i < o.length; i++) o[i] *= at([[0, 0], [.03, 1], [.6, .7], [1, 0]], i / o.length); return o; };
  const smoothE = u => u < .28 ? .5 - .5 * Math.cos(Math.PI * u / .28) : .5 + .5 * Math.cos(Math.PI * (u - .28) / .72), pluckE = [[0, 0], [.03, 1], [.3, .4], [1, 0]];
  const upright = () => { const o = mk(1.1); for (const [k, g, dec] of [[1, 1, .5], [2, .5, .32], [3, .24, .18], [4, .08, .1]]) for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] += Math.sin(W * 130.81 * k * t) * g * Math.exp(-t / dec); } return fade(o, .012, .3); };
  const wood = (f, d = .09) => hit(d, [[f, 1, .022], [f * 2.42, .3, .01]]), bell = (f, d = .55) => hit(d, [[f, 1, .2], [f * 2, .28, .1], [f * 2.99, .1, .05]]), thud = (f, d = .2) => tone(d, [[0, f * 1.6], [.25, f], [1, f * .75]], [[0, 0], [.03, 1], [1, 0]], [1, .35, .1]);
  const pop = (f = 260) => tone(.075, [[0, f], [1, f * 2.1]], [[0, 0], [.12, 1], [1, 0]]);
  const nom = f => sing(.17, [[0, f], [.4, f * 1.1], [1, f * .85]], [[0, ...MM], [.4, ...AH], [.75, ...OH], [1, ...MM]], [[0, 0], [.15, .7], [.45, 1], [.8, .5], [1, 0]]);
  const pluckStr = (f, d) => { const n = Math.round(SR / f), b = Float32Array.from({ length: n }, rn), o = mk(d); for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) b[i] = (b[i] + b[(i + 1) % n]) / 2; const mean = b.reduce((x, y) => x + y, 0) / n; for (let i = 0; i < n; i++) b[i] -= mean; for (let i = 0, j = 0; i < o.length; i++, j = (j + 1) % n) { o[i] = b[j]; b[j] = (b[j] + b[(j + 1) % n]) * .498; } return o; };
  const crowd = (d, f, m, e) => { const o = mk(d); [.82, .94, 1, 1.12, 1.26, 1.5].forEach((k, i) => add(o, sing(d - .08, f.map(p => [p[0], p[1] * k]), m, e, { vr: 5 + i * .6, vib: .02 }), i * .014, .4)); return o; };
  const make = {
...thw('hose', hose, [.3, .46, .68, 1.7]), ...thw('tube', tube, [.28, .44, .64, 1.6]), ...thw('gulp', gulpy, [.24, .38, .56, 1.3]),
    ting: () => hit(.5, [[523.25, 1, .13], [1046.5, .1, .06], [2093, .16, .022]]), nylon1: () => nylon(55), nylon2: () => nylon(62), nylon3: () => nylon(69), nylon4: () => nylon(77), upright, epL: ep(55), epH: ep(65), vibe, mar, ukeL: uke(62), ukeH: uke(69), kick, snare, hat, shk, rim, snap, brush, sbassL: sbass(45), sbassH: sbass(57), pizz, pluckL: pluck2(62), pluckH: pluck2(74), clar,
    // animals and people
    moo: () => sing(.82, [[0, 172], [.25, 214], [.7, 200], [1, 158]], [[0, ...MM], [.2, 300, 760], [.5, 430, 900], [.8, 380, 820], [1, 300, 740]], [[0, 0], [.1, .55], [.3, 1], [.75, .85], [1, 0]], { vib: .016, vr: 5, breath: .1, top: 2200 }),
    moo2: () => sing(.62, [[0, 190], [.45, 200], [.8, 262], [1, 285]], [[0, ...MM], [.25, 320, 780], [.6, 440, 900], [1, 560, 1000]], [[0, 0], [.12, .6], [.35, 1], [.8, .9], [1, 0]], { vib: .014, vr: 5, breath: .08, top: 2200 }), // a surprised cow
    quack: () => seq(.34, ...[0, .17].map(t => [sing(.12, [[0, 210], [.4, 190], [1, 150]], [[0, 500, 1100], [.4, 760, 1350], [1, 500, 1000]], pluck, { breath: .3 }), t, 1])), // used only if the real quack does not load
    mew: () => sing(.4, [[0, 430], [.3, 540], [1, 380]], [[0, 300, 1500], [.35, 760, 1450], [1, 420, 900]], bump),
    woof: () => seq(.36, [sing(.13, [[0, 300], [.3, 330], [1, 190]], [[0, 400, 900], [.4, ...AH], [1, 350, 800]], pluck, { breath: .5 }), 0, 1], [sing(.13, [[0, 320], [.3, 350], [1, 200]], [[0, 400, 900], [.4, ...AH], [1, 350, 800]], pluck, { breath: .5 }), .18, .9]),
    whoa: () => sing(.42, [[0, 230], [.45, 370], [1, 240]], [[0, ...OO], [.45, ...OH], [1, ...AH]], bump),
    yay: () => sing(.36, [[0, 300], [.4, 400], [1, 330]], [[0, 330, 1500], [.4, ...AH], [1, ...EH]], bump),
    mip: () => sing(.15, [[0, 390], [.5, 470], [1, 420]], [[0, ...MM], [.5, ...EH], [1, ...MM]], pluck),
    whale: () => sing(.95, [[0, 150], [.4, 240], [.7, 200], [1, 130]], [[0, ...OO], [.5, 380, 700], [1, ...OO]], bump, { vib: .03, vr: 4, top: 1500 }),
    // planets, suns and other faces
    woo: () => sing(.44, [[0, 250], [.4, 390], [1, 300]], [[0, ...OO], [.5, 400, 950], [1, ...OO]], bump, { vib: .02 }),
    wah: () => sing(.36, [[0, 260], [.35, 340], [1, 250]], [[0, ...OO], [.35, ...AH], [1, ...OH]], bump),
    uhoh: () => seq(.46, [sing(.15, [[0, 330], [1, 320]], [[0, 560, 1100], [1, 560, 1100]], pluck), 0, 1], [sing(.26, [[0, 262], [1, 240]], [[0, ...OH], [1, ...OO]], bump), .19, 1]),
    giggle: () => seq(.44, ...[340, 380, 330, 300].map((f, i) => [sing(.085, [[0, f], [1, f * .9]], [[0, ...EH], [1, ...EH]], pluck, { breath: .4 }), i * .105, 1 - i * .12])),
    bigwoo: () => sing(.7, [[0, 130], [.4, 200], [1, 120]], [[0, ...OO], [.5, 460, 860], [1, ...OO]], bump, { vib: .025, top: 1900 }),
    crowd: () => crowd(.62, [[0, 220], [.45, 330], [1, 230]], [[0, ...OO], [.45, ...OH], [1, ...AH]], bump),
    miniburp: () => { const o = mk(.4); for (let t = .01, k = 0; t < .34; t += 1 / (54 - 40 * t + 5 * Math.sin(k++ * 1.7))) add(o, hit(.05, [[210 - 120 * t, 1, .012], [430, .5, .008]]), t, .7 + .3 * Math.sin(k)); return fade(o, .02, .06); },
    // food
    nom: () => seq(.4, [nom(230), 0, 1], [nom(205), .18, .9]),
    // things
    plink: () => hit(.22, [[784, 1, .05], [1570, .25, .02]]), coin: () => seq(.4, [bell(880, .3), 0, .7], [bell(1175, .32), .065, .8]),
    pop: () => pop(), bubbles: () => seq(.36, ...[220, 300, 250, 350, 290].map((f, i) => [pop(f), i * .062, .9 - i * .08])),
    boing: () => tone(.42, [[0, 130], [.1, 260], [1, 175]], [[0, 0], [.04, 1], [1, 0]], [1, .5, .2], .16), squish: () => seq(.3, [air(.26, [[0, 380], [1, 200]], E1, 1.4), 0, .9], [tone(.2, [[0, 240], [1, 150]], E1), .02, .6]),
    flap: () => seq(.34, ...[0, 1, 2, 3].map(i => [air(.07, [[0, 900], [1, 420]], pluck, 1), i * .068, 1 - i * .16])), knock: () => seq(.26, [wood(420), 0, 1], [wood(350), .1, .85]),
    clink: () => hit(.3, [[990, .8, .06], [1480, .45, .04], [520, .5, .03]]), clang: () => hit(.42, [[290, 1, .1], [655, .6, .09], [1010, .3, .06]]), ding: () => seq(.62, [bell(784, .4), 0, .8], [bell(784, .45), .13, .8]),
    doorbell: () => seq(.85, [bell(659, .5), 0, 1], [bell(523, .6), .22, 1]), strum: () => { const o = mk(.8); [165, 208, 247, 330, 415].forEach((f, i) => add(o, pluckStr(f, .75), i * .028, .7)); return o; },
    beep: () => seq(.3, [tone(.09, 523, bump, [1, 0, .25]), 0, 1], [tone(.13, 392, bump, [1, 0, .25]), .11, 1]), honk: () => { const h = d => add(tone(d, 330, bump, [1, .7, .5, .3, .15]), tone(d, 415, bump, [1, .7, .5, .3, .1])); return seq(.36, [h(.1), 0, 1], [h(.16), .14, 1]); },
    bike: () => seq(.4, ...[0, 1, 2].map(i => [bell(940, .3), i * .07, .8])), rustle: () => seq(.34, [air(.13, [[0, 700], [1, 1100]], bump, .9), 0, .8], [air(.17, [[0, 1000], [1, 500]], bump, .9), .1, .9], [pop(230), .2, .7]),
    splash: () => seq(.5, [air(.34, [[0, 500], [.3, 1000], [1, 400]], E1, .9), 0, .8], [pop(210), .12, .8], [pop(300), .2, .6], [pop(250), .29, .5]), toot: () => { const h = (d, f) => tone(d, f, bump, [1, .5, .3, .12]), k = d => add(add(h(d, 262), h(d, 330)), h(d, 392)); return seq(.62, [k(.16), 0, 1], [k(.36), .22, 1]); },
    jingle: () => seq(.9, ...[523, 659, 784, 659, 1047].map((f, i) => [bell(f, .34), i * .12, .8])), weewoo: () => tone(.6, [[0, 392], [.22, 523], [.45, 392], [.7, 523], [1, 392]], bump, [1, .3, .15]), rumble: () => seq(.62, ...[88, 104, 80, 96, 72].map((f, i) => [thud(f, .2), i * .095, 1 - i * .1])),
    tumble: () => seq(.55, ...[300, 240, 270, 200, 165].map((f, i) => [wood(f, .1), i * .075, .8]), [thud(92, .22), .3, 1]), boom: () => seq(.6, [thud(70, .55), 0, 1], [air(.4, [[0, 300], [1, 110]], E1, 1.2), 0, .8]), whoosh: () => air(.5, [[0, 260], [.45, 620], [1, 240]], bump, 2),
    chime: () => seq(.7, ...[523, 659, 784].map((f, i) => [bell(f, .55), i * .07, .7]))
  };
  // which thing says what
  const who = {}, say = (v, names) => names.split(',').forEach(n => { who[n.trim()] = v.split('|'); });
  say('moo|moo2|moo', 'Toy cow,Lost cow,City cow,Cow,Prize cow,Giant cow,Space cow,Cow moon,Cow planet,Milky cow,Cosmic cow'); say('quack', 'Rubber duck,Duck,Constellation duck'); say('mew', 'Cat,Baby universe'); say('woof', 'Dog,Dog house'); say('whoa|yay|uhoh', 'Neighbor,Astronaut,Garden gnome,Hero statue'); say('mip', 'Cosmic dust bunny,Teddy bear,Pinch of stars'); say('whale', 'Whale,Space whale,Giant space turtle,Jellyfish galaxy');
  say('woo|wah|giggle|uhoh', 'Moonlet,Moon,Pluto,Ice moon,Mercury,Mars,Venus,Jungle world,Cube world,Lone planet,Planet and moons,Baby star,Red dwarf,Your home planet,Egg galaxy,Baby galaxy,Bubble of nothing'); say('bigwoo|uhoh', 'Neptune,Uranus,Ringed world,Gas giant,Saturn,Jupiter,The Sun,Blue giant,Red giant,Giant ringed star,Monster galaxy,Hat galaxy,Yellow star,Water tower,Blimp,Volcano,The edge of everything'); say('giggle', 'Twin stars,Star nursery'); say('crowd', 'Little village,Small town,Farm town,Metropolis,Big city,Stadium,Ferris wheel,Theme park,Cinema,Cruise ship,Your whole neighborhood,Your whole city,Your whole state,Everywhere you have ever been'); say('miniburp', 'Black hole,Quasar');
  say('nom', 'Banana,Donut shop,Space donut,Donut world,Hot dog cart,Picnic table,Barbecue,Corn field,Highway diner'); say('coin', 'Coin'); say('plink', 'Marble,Button,Crayon,Satellite'); say('pop', 'Ping-pong ball,Flower,Galaxy'); say('boing', 'Soccer ball,Trampoline,Hot-air balloon,Dark matter jelly,Giant ball of yarn'); say('squish', 'Pillow,Bean bag,Lost sock,The missing sock,Backpack,Sneaker,Hay bale'); say('flap', 'Book,Newspaper,Pink flamingo,Billboard,Jumbo jet,Helicopter,Wind turbine'); say('knock', 'Toy block,Chair,Desk,Nightstand,Toy box,Skateboard,Cosmic dice,Shed'); say('tumble', 'Bookshelf,Dresser,Wardrobe,Bed,Tree house,Construction crane,Office block,Skyscraper,Twisty tower,Tallest tower,Museum,Gas station,Space rock,Asteroid belt'); say('clink', 'Mug,Table lamp,Space station,Lighthouse'); say('clang', 'Trash can,Fire hydrant,Mailbox,Big Dipper,Swing set'); say('ding', 'Alarm clock,Clock tower,School'); say('doorbell', 'House,Big house,Your own house,Townhouse,Apartments,Flower shop'); say('strum', 'Guitar'); say('beep', 'Robot toy,Game controller,Traffic light,Pulsar'); say('honk', 'Toy car,Parked car,Car,Taxi,City bus,School bus,Tractor'); say('bike', 'Bicycle'); say('rustle', 'Bush,Tree,Pine tree,Big oak,City tree,Forest,Woods,Barn'); say('splash', 'Swimming pool,Fountain,Pond,Big lake,Dam,Great lake,Island'); say('toot', 'Freight train'); say('jingle', 'Ice cream truck'); say('weewoo', 'Fire truck'); say('rumble', 'Hill,Mountain,Mountains,Mountain range,Canyon,Airport'); say('boom', 'Rocket,Rocket pad,Storm cloud,Lava moon,Supernova,Colliding galaxies'); say('whoosh', 'Comet,Tornado,Hurricane,Wormhole'); say('bubbles', 'Gas cloud,Little nebula'); say('chime', 'White dwarf,Star ball,Small solar system,Big solar system,Solar system,Your own solar system,Your own galaxy,Spiral galaxy,Ring galaxy,Barred galaxy,Pinwheel galaxy,Grand spiral,Galaxy cluster,Cosmic web,Supercluster');
  const cache = {};
  // The duck is one real quack (Freesound 418509, CC0), already softened for the duck game; it sits in quack.js
  const loadQuack = b => { const x = new Int16Array(b), cut = [[0, .2], [.2, .41]], o = mk(.4), put = ([a, z], t) => { const n = Math.floor((z - a) * SR); for (let i = 0; i < n; i++) { const q = (a + i / SR) * 16000, k = Math.floor(q), v = lerpS(x, k, q - k); o[Math.floor(t * SR) + i] += v; } }, lerpS = (x, k, f) => ((x[k] || 0) * (1 - f) + (x[k + 1] || 0) * f) / 32768; put(cut[0], 0); put(cut[1], .17); cache.quack = norm(fade(o)); };
  return { SR, make, loadQuack, warm() { for (const n in make) if (!cache[n]) { this.get(n); return true; } return false; }, who, names: Object.keys(make), get(n) { return cache[n] || (cache[n] = norm(fade(make[n](), .002, .015))); }, voiceOf(t) { return who[t.name] || (t.slab ? ['crowd'] : ['pop']); } };
})();
