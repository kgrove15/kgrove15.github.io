'use strict';
// The nine tunes, one for each place, all written for this game: light, a bit bouncy, never busy. `play` is asked for one step at a time and drops notes with
// n(instrument, midi note, volume, delay, length). Everything is in C or A minor here; sound.js moves it a little for each place, and the ting on each bite follows.
// `lvl` evens out how loud the tunes are (see test/tunes.js). The menu can keep any one of them on instead.
const MUSIC = (() => {
  const hum = k => Math.random() * k, soft = () => .88 + Math.random() * .24;
  const mel = (L, i, s, f) => { for (const [k, m, v = 1] of L[i % L.length] || []) if (k === s) f(m, v * soft()); };
  const beat = (str, s) => ({ X: 1, x: .6, o: .32 })[str[s]] || 0; // X loud, x medium, o a ghost, . nothing
  const bossa = {
    name: 'Saucer bossa', step: .238, steps: 8, swing: .5, bars: 32, lvl: .62,
    // [bass, fifth, guitar notes...]
    ch: { C: [48, 43, 59, 64, 67], Am: [45, 52, 60, 64, 67], D: [50, 45, 60, 64, 66], Dm: [50, 45, 60, 65, 69], G: [43, 50, 59, 64, 65], Gm: [43, 50, 58, 62, 65], F: [41, 48, 57, 60, 64], Em: [52, 47, 59, 62, 67] },
    go: ['C', 'Am', 'D', 'D', 'Dm', 'G', 'C', 'Gm', 'F', 'F', 'Em', 'Am', 'D', 'D', 'Dm', 'G'],
    m: [[[1, 76], [2, 79], [4, 76], [7, 74]], [[2, 72], [4, 74]], [[1, 74], [2, 78], [4, 76], [7, 74]], [[3, 69]], [[1, 74], [2, 77], [4, 76], [7, 72]], [[2, 71], [4, 74]], [[0, 76], [3, 79]], [[2, 77], [4, 74], [6, 70]], [[0, 69], [3, 72], [6, 76]], [[4, 74]], [[0, 74], [3, 71], [6, 74]], [[4, 72]], [[1, 78], [2, 76], [4, 74], [6, 69]], [], [[1, 77], [2, 76], [4, 74], [6, 72]], [[0, 71], [4, 74]]],
    play(b, s, n) {
      const c = this.ch[this.go[b % 16]], v = beat(b % 2 ? '..X..x..' : 'X..x..X.', s); if (v) c.slice(2).forEach((m, i) => n('nylon', m, .075 * v * soft(), i * .008, .34)); if (v) n('rim', 60, .035 * v * soft());
      if (s === 0 || s === 4) n('upright', c[s ? 1 : 0], s ? .12 : .15, 0, .4); if (s === 3 || s === 7) n('upright', c[s === 3 ? 1 : 0], .08, 0, .2); n('shk', 60, (s % 2 ? .032 : .05) * soft(), hum(.006)); if (s === 0) n('kick', 60, .1);
      if (b < 16) mel(this.m, b, s, (m, k) => n('vibe', m, .1 * k, hum(.01))); else if (b > 23) mel(this.m, b, s, (m, k) => n('mar', m, .13 * k, hum(.01)));
    }
  };
  const groove = {
    name: 'Moon groove', step: .146, steps: 16, swing: .56, bars: 32, lvl: .7,
    ch: { Am: [45, 10, 55, 60, 64], D: [50, 10, 54, 60, 64], F: [41, 12, 57, 60, 64], Em: [40, 10, 55, 59, 62], Dm: [50, 10, 57, 60, 65], G: [43, 10, 53, 59, 64] }, go: ['Am', 'D', 'Am', 'D', 'F', 'Em', 'Dm', 'G'],
    m: [[[2, 69], [3, 72], [6, 74], [8, 76]], [[6, 74], [8, 72], [11, 69]], [[2, 69], [3, 72], [6, 74], [8, 76]], [[4, 78], [6, 76], [10, 74]], [[0, 76], [6, 72], [8, 69]], [[4, 71], [6, 74], [10, 71]], [[2, 69], [3, 72], [6, 74], [8, 77]], [[0, 76], [6, 74]]],
    play(b, s, n) {
      const c = this.ch[this.go[b % 8]], r = c[0], bass = { 0: 0, 3: 0, 6: 7, 10: c[1], 11: 12, 14: 7 }[s]; if (bass !== undefined) n('sbass', r + bass, (s ? .1 : .15) * soft(), 0, s ? .15 : .3);
      n('kick', 60, .13 * beat('X......o..x.....', s)); n('snare', 60, .075 * beat('....X.......X..o', s) * soft()); n('hat', 60, .05 * beat('x.o.x.oox.o.x.o.', s) * soft());
      const e = beat(b % 2 ? '...X..x.......x.' : 'X.....x..x......', s); if (e) c.slice(2).forEach(m => n('ep', m, .075 * e * soft(), 0, s ? .14 : .38));
      if (Math.floor(b / 8) % 4 !== 2) mel(this.m, b, s, (m, k) => n(b > 23 ? 'vibe' : 'pluck', m, .085 * k, hum(.006)));
    }
  };
  const tiptoe = {
    name: 'Tiptoe alien', step: .262, steps: 8, swing: .64, bars: 32, lvl: .8,
    w: [[45, 48, 52, 54], [50, 54, 57, 54], [45, 52, 57, 52], [50, 57, 54, 50], [50, 53, 57, 53], [43, 47, 50, 47], [48, 52, 55, 52], [52, 55, 50, 47]], c: [[60, 64, 66], [60, 64, 66], [60, 64, 66], [60, 64, 66], [60, 65, 69], [59, 62, 65], [60, 64, 67], [59, 62, 67]],
    m: [[[0, 69], [1, 72], [2, 76], [5, 74]], [[1, 78], [2, 76], [5, 74]], [[0, 69], [1, 72], [2, 76], [5, 81]], [[0, 78], [3, 74]], [[0, 77], [1, 76], [2, 74], [5, 69]], [[0, 71], [1, 74], [2, 79]], [[0, 76], [3, 72], [5, 67]], [[2, 71], [3, 74], [5, 71]]],
    play(b, s, n) {
      const i = b % 8, part = Math.floor(b / 8); if (s % 2 === 0) n('pizz', this.w[i][s / 2], .17 * soft(), hum(.006)); if (s === 2 || s === 6) n('snap', 60, .05 * soft()); n('hat', 60, .04 * beat('x..ox..o', s) * soft()); if (s === 0) n('kick', 60, .08);
      if (s === 3 || (s === 7 && b % 2)) this.c[i].forEach(m => n('ep', m, .05 * soft(), 0, .12)); if (part !== 2) mel(this.m, b, s, (m, k) => n(part === 1 ? 'mar' : 'clar', m - (part === 1 ? 0 : 12), (part === 1 ? .12 : .08) * k, hum(.006), .17));
    }
  };
  const hopper = {
    name: 'Star hopper', step: .13, steps: 16, swing: .5, bars: 32, lvl: .72,
    ch: { F: [41, 57, 60, 65, 69], G: [43, 59, 62, 67, 71], Em: [40, 59, 64, 67, 71], Am: [45, 60, 64, 69, 72], C: [48, 60, 64, 67, 72], C7: [48, 58, 64, 67, 70] }, go: ['F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'C7'],
    m: [[[0, 69], [3, 72], [6, 76], [10, 74]], [[0, 74], [6, 71]], [[0, 71], [3, 74], [6, 79], [10, 76]], [[0, 76], [6, 72]], [[0, 77], [3, 76], [6, 72], [10, 69]], [[0, 71], [3, 74], [6, 79]], [[0, 76], [6, 79], [10, 76]], [[0, 74], [4, 72]]],
    play(b, s, n) {
      const c = this.ch[this.go[b % 8]], part = Math.floor(b / 8), bv = beat('X..x..x.X..x..x.', s); if (bv) n('sbass', c[0] + (s === 6 || s === 14 ? 12 : 0), .13 * bv * soft(), 0, .17);
      n('kick', 60, .12 * beat('X.......X.......', s)); n('snare', 60, .06 * beat('....X.......X...', s) * soft()); n('hat', 60, .046 * beat('..X...X...X...X.', s) * soft());
      if (s % 2 === 0) n('pluck', c[1 + [0, 2, 1, 3, 2, 1, 3, 2][s / 2]], .032 * soft(), 0, .16); if (part !== 2) mel(this.m, b, s, (m, k) => n(part === 3 ? 'vibe' : 'mar', m, (part === 3 ? .1 : .13) * k));
    }
  };
  const cows = {
    name: 'Cow patrol', step: .272, steps: 8, swing: .62, bars: 32, lvl: .8,
    ch: { C: [48, 43, 60, 64, 67], F: [41, 48, 60, 65, 69], Am: [45, 52, 60, 64, 69], D: [50, 45, 60, 62, 66], G: [43, 50, 59, 62, 67] }, go: ['C', 'C', 'F', 'C', 'C', 'Am', 'D', 'G', 'F', 'F', 'C', 'Am', 'F', 'G', 'C', 'C'],
    m: [[[0, 67], [1, 69], [2, 72], [4, 76], [5, 74], [6, 72]], [[0, 76], [4, 79]], [[0, 81], [3, 79], [4, 77]], [[0, 76], [3, 72]], [[0, 67], [1, 69], [2, 72], [4, 76], [5, 79]], [[0, 76], [4, 72]], [[0, 74], [2, 78], [4, 81], [6, 78]], [[0, 79], [4, 74]], [[0, 81], [3, 79], [4, 77], [6, 72]], [[0, 81], [4, 77]], [[0, 79], [2, 76], [4, 72]], [[0, 76], [4, 69]], [[0, 72], [2, 69], [4, 72], [6, 77]], [[0, 74], [2, 71], [4, 67]], [[0, 72]], [[4, 67], [5, 69], [6, 71]]],
    play(b, s, n) {
      const c = this.ch[this.go[b % 16]]; if (s === 0 || s === 4) { n('upright', c[s ? 1 : 0], .16, 0, .38); n('kick', 60, s ? .06 : .09); } if (s === 2 || s === 6 || s === 7) c.slice(2).forEach((m, i) => n('uke', m, (s === 7 ? .022 : .045) * soft(), i * .008)); n('brush', 60, .042 * beat('x.XxxoXx', s) * soft());
      if (b < 16 || b > 23) mel(this.m, b, s, (m, k) => n('nylon', m - (b > 23 ? 12 : 0), .15 * k, hum(.006))); else if (s % 2 === 0) n('mar', c[2 + (s / 2) % 3] + 12, .05 * soft());
    }
  };
  const disco = {
    name: 'Space disco', step: .134, steps: 16, swing: .53, bars: 32, lvl: .66,
    ch: { F: [41, 57, 60, 64, 67], Em: [40, 55, 59, 62, 67], Dm: [38, 53, 57, 60, 64], Am: [45, 55, 60, 64, 67], G: [43, 55, 59, 62, 64], C: [48, 55, 60, 62, 64] }, go: ['F', 'Em', 'Dm', 'Am', 'F', 'Em', 'Dm', 'Am', 'F', 'G', 'Am', 'C', 'F', 'G', 'Am', 'Am'],
    m: [[[0, 79], [6, 76]], [[2, 74], [6, 71]], [[0, 81], [6, 76], [10, 72]], [[0, 72], [6, 69]], [[0, 79], [6, 76]], [[2, 74], [6, 79]], [[0, 74], [6, 76], [10, 72]], [[0, 76]], [[0, 72], [3, 74], [6, 76]], [[0, 74], [6, 71]], [[0, 72], [3, 74], [6, 76]], [[0, 79], [6, 76]], [[0, 81], [6, 79], [10, 76]], [[0, 74], [6, 79]], [[0, 76]], []],
    play(b, s, n) {
      const c = this.ch[this.go[b % 16]]; n('kick', 60, .13 * beat('X...X...X...X...', s)); n('hat', 60, .052 * beat('..X...X...X...Xo', s) * soft()); n('snap', 60, .035 * beat('....X.......X...', s) * soft());
      if (s % 2 === 0 && s !== 8) n('sbass', c[0] + (s % 4 ? 12 : 0), (s % 4 ? .07 : .11) * soft(), 0, .13); const e = beat('...X..X...x.....', s); if (e) c.slice(1).forEach(m => n('ep', m, .06 * e * soft(), 0, s === 6 ? .4 : .16));
      if (b < 8 || b > 15) mel(this.m, b, s, (m, k) => n(b > 23 ? 'mar' : 'vibe', m, .095 * k, hum(.005))); else if (s % 4 === 2) n('pluck', c[1 + (s >> 2)], .045 * soft(), 0, .16);
    }
  };
  const strut = {
    name: 'City strut', step: .25, steps: 8, swing: .64, bars: 32, lvl: .66,
    w: [[48, 52, 55, 57], [45, 48, 52, 48], [50, 53, 57, 53], [43, 47, 50, 47], [52, 55, 59, 55], [45, 52, 48, 45], [50, 54, 57, 54], [43, 50, 47, 45]], c: [[60, 64, 69], [60, 64, 67], [60, 65, 69], [59, 62, 65], [59, 62, 67], [60, 64, 67], [60, 64, 66], [59, 62, 65]],
    m: [[[0, 79], [3, 76], [5, 72]], [[2, 69], [3, 72], [5, 76]], [[0, 77], [3, 74], [5, 69]], [[2, 71], [3, 74], [6, 79]], [[0, 79], [3, 76], [5, 74]], [[0, 72], [3, 76], [6, 69]], [[1, 78], [2, 76], [5, 74]], [[0, 71], [3, 67]]],
    play(b, s, n) {
      const i = b % 8, part = Math.floor(b / 8); if (s % 2 === 0) n('upright', this.w[i][s / 2], (s ? .12 : .15) * soft(), hum(.006), .24); n('brush', 60, .045 * beat('X.xoX.xo', s) * soft()); if (s === 2 || s === 6) n('snap', 60, .04 * soft()); if (s === 0) n('kick', 60, .1);
      const e = beat(b % 2 ? '..x....X' : 'x..X....', s); if (e) this.c[i].forEach(m => n('ep', m, .07 * e * soft(), 0, .15)); if (part !== 2) mel(this.m, b, s, (m, k) => { n('clar', m - 12, .06 * k, 0, .19); n('vibe', m, .07 * k, 0, .3); });
    }
  };
  const road = {
    name: 'Open road', step: .126, steps: 16, swing: .5, bars: 32, lvl: .68,
    ch: { C: [48, 60, 64, 67, 72], G: [43, 59, 62, 67, 71], Am: [45, 60, 64, 69, 72], F: [41, 57, 60, 65, 69] }, go: ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'F'],
    m: [[[0, 79], [6, 76], [10, 79]], [[0, 74], [6, 71]], [[0, 72], [3, 74], [6, 76]], [[0, 77], [6, 76], [10, 72]], [[0, 79], [6, 81], [10, 79]], [[0, 74], [6, 79]], [[0, 81], [6, 79], [10, 77]], [[0, 76], [4, 74], [8, 72]]],
    play(b, s, n) {
      const c = this.ch[this.go[b % 8]], part = Math.floor(b / 8), v = beat('X...x.x.X...x.x.', s); if (v) n('upright', c[0], .13 * v * soft(), 0, .2); n('kick', 60, .11 * beat('X.......X.......', s)); n('brush', 60, .045 * beat('x.o.X.o.x.o.X.oo', s) * soft());
      if (s % 2 === 0) n('nylon', c[1 + [0, 2, 1, 3, 2, 3, 1, 2][s / 2]], (s % 8 ? .05 : .07) * soft(), hum(.006), .3); if (part !== 2) mel(this.m, b, s, (m, k) => n(part === 1 ? 'mar' : 'vibe', m, .1 * k, hum(.006)));
    }
  };
  const parade = {
    name: 'Cosmic parade', step: .152, steps: 12, swing: .5, bars: 32, lvl: .73,
    ch: { F: [41, 48, 60, 65, 69], G: [43, 50, 59, 62, 67], C: [48, 43, 60, 64, 67], C7: [48, 43, 58, 64, 67], Am: [45, 52, 60, 64, 69], Em: [52, 47, 59, 64, 67], Dm: [50, 45, 60, 62, 65] }, go: ['F', 'G', 'C', 'Am', 'F', 'G', 'C', 'C7', 'F', 'G', 'Em', 'Am', 'Dm', 'G', 'C', 'G'],
    m: [[[0, 72], [3, 74], [5, 76], [6, 77]], [[0, 79], [6, 74]], [[0, 76], [3, 79], [5, 76], [6, 72]], [[0, 76], [6, 72]], [[0, 72], [3, 74], [5, 76], [6, 81]], [[0, 79], [6, 74]], [[0, 76], [6, 79]], [[0, 74], [6, 72]], [[0, 81], [5, 79], [6, 77]], [[0, 79], [5, 77], [6, 74]], [[0, 79], [5, 76], [6, 71]], [[0, 72], [6, 76]], [[0, 77], [3, 76], [5, 74], [6, 69]], [[0, 71], [3, 74], [6, 79]], [[0, 76], [6, 72]], [[6, 67], [9, 71]]],
    play(b, s, n) {
      const c = this.ch[this.go[b % 16]]; if (s === 0 || s === 6) { n('pizz', c[s ? 1 : 0], .17 * soft()); n('kick', 60, s ? .08 : .11); } if (s === 3 || s === 9) { c.slice(2).forEach(m => n('ep', m, .05 * soft(), 0, .16)); n('snare', 60, .045 * soft()); } n('hat', 60, .045 * beat('x.ox.ox.ox.o', s) * soft());
      if (b > 15 && s % 3 !== 1) n('pluck', c[2 + [0, 0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1][s]], .035 * soft(), 0, .15); mel(this.m, b, s, (m, k) => { n('mar', m, .12 * k); if (b > 15) n('vibe', m - 12, .055 * k); });
    }
  };
  // which recorded notes each instrument has; the nearest one is used. Drums have no pitch
  const inst = { ep: [['epL', 55], ['epH', 65]], vibe: [['vibe', 72]], mar: [['mar', 74]], uke: [['ukeL', 62], ['ukeH', 69]], nylon: [['nylon1', 55], ['nylon2', 62], ['nylon3', 69], ['nylon4', 77]], upright: [['upright', 48]], sbass: [['sbassL', 45], ['sbassH', 57]], pizz: [['pizz', 50]], pluck: [['pluckL', 62], ['pluckH', 74]], clar: [['clar', 62]] }, drums = ['kick', 'snare', 'hat', 'shk', 'rim', 'snap', 'brush'];
  // one tune for each place, in order: bedroom, neighborhood, city, state, country, planets, solar systems, galaxies, universe
  return { list: { bossa, tiptoe, strut, cows, road, groove, hopper, disco, parade }, places: ['bossa', 'tiptoe', 'strut', 'cows', 'road', 'groove', 'hopper', 'disco', 'parade'], inst, drums };
})();
