/* Draws the trees, the cards and the sky. You don't need to edit this to add a project: see projects.js. */
{
const STAGES = ["Planning", "Building", "Testing", "Ready"];
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const stageOf = p => Math.min(4, Math.max(1, Math.round(p.stage) || 1));
const colorOf = p => /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : "#57ab74";
const mix = (hex, to, t) => "#" + [1, 3, 5].map(i => {
  const a = parseInt(hex.slice(i, i + 2), 16), b = parseInt(to.slice(i, i + 2), 16);
  return Math.round(a + (b - a) * t).toString(16).padStart(2, "0");
}).join("");
const dark = (c, t = .22) => mix(c, "#12243a", t), light = (c, t = .28) => mix(c, "#fff6c9", t);
const at = (x, y, s, art, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${art}</g>`;
const disc = (x, y, r, c, more = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${more}/>`;
const oval = (x, y, rx, ry, c, more = "") => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" ${more}/>`;
const box = (x, y, w, h, r, c, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" ${more}/>`;
const shape = (d, c, more = "") => `<path d="${d}" fill="${c}" ${more}/>`;
const line = (d, c, w = 2, more = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
let uid = 0;

/* ---------- small things, each about 26 units wide and centered on 0,0 ---------- */
const starPath = "M0 -13L3.8 -4.6L12.9 -3.8L6 2.3L8.1 11.2L0 6.5L-8.1 11.2L-6 2.3L-12.9 -3.8L-3.8 -4.6Z";
const star = c => shape(starPath, c, `stroke="${c}" stroke-width="3" stroke-linejoin="round"`);
const ball = c => disc(0, 0, 12, c) + shape("M-10.6 5.6A12 12 0 0 0 11.6 3A14 14 0 0 1 -10.6 5.6Z", dark(c, .35)) + oval(4, -5.5, 4, 2.6, "#fff", 'opacity=".75" transform="rotate(35 4 -5.5)"');
const duck = (flip, c = "#ffd84a") => `<g transform="scale(${flip ? -1 : 1} 1)">`
  + shape("M-15 -4C-12 -3 -9 -3 -6 -3.500C-2 -4 3 -3 6 -5C11 -5 13 0 11 4C9 9 3 10 -3 10C-10 10 -14 5 -15 -4Z", c)
  + shape("M-14 1C-11 7 -2 8 3 7C8 6.500 11 4 11.600 1.500C11 8 4 10 -3 10C-9 10 -13 6 -14 1Z", dark(c, .16))
  + disc(7.500, -8.500, 6, c) + shape("M12.300 -10C16 -9.800 18 -8.500 18.500 -7.200C17 -6 14.500 -5.600 12.200 -5.800Z", "#ff8a3c")
  + disc(9.200, -9.800, 1.150, "#26313a") + line("M-7 2C-4 5 1 5 4 1.500", dark(c, .28), 1.500) + "</g>";
const yarn = c => disc(0, 0, 12, c) + line("M-9 -7C-3 -9 5 -6 9 -1M-11.500 -1C-4 -4 4 0 7 7M-9 6C-5 3 -1 5 1 10M-4 -11C3 -10 9 -5 11.500 2", dark(c, .3), 1.800);
const tennis = disc(0, 0, 12, "#c9d64a") + line("M-10.500 -5C-4 -4 -2 3 -5.500 10.500M10.500 5C4 4 2 -3 5.500 -10.500", "#f7f9dc", 2);
const paw = c => oval(0, 4.500, 7.500, 6, c) + oval(-9, -2.500, 2.900, 4, c, 'transform="rotate(-24 -9 -2.500)"') + oval(-3.400, -8, 3, 4.300, c) + oval(3.400, -8, 3, 4.300, c) + oval(9, -2.500, 2.900, 4, c, 'transform="rotate(24 9 -2.500)"');
/* A cat and a dog, sitting, about 80 units tall and standing on 0,0 */
const cat = (c = "#8b9096", chest = "#f4efe4") => line("M15 -5C32 0 38 -10 33 -20", dark(c, .25), 7) + shape("M-19 0C-27 -16 -17 -42 0 -44C17 -42 27 -16 19 0Z", c)
  + shape("M-8 -40C-11 -26 -8 -17 0 -15C8 -17 11 -26 8 -40Z", chest) + box(-10, -20, 8.500, 20, 4, c) + box(1.500, -20, 8.500, 20, 4, c) + oval(-5.700, -2, 5, 3, chest) + oval(5.700, -2, 5, 3, chest)
  + line("M-20 -14L-13 -16M-21 -21L-14 -23M20 -14L13 -16M21 -21L14 -23", dark(c, .4), 2.400)
  + shape("M-16 -55L-15 -77L-3 -67Z", c) + shape("M16 -55L15 -77L3 -67Z", c) + shape("M-13 -62L-12.500 -71L-6.500 -66Z", "#d8a29a") + shape("M13 -62L12.500 -71L6.500 -66Z", "#d8a29a")
  + oval(0, -55, 17.500, 14.500, c) + line("M0 -68V-61M-5 -67L-4 -61M5 -67L4 -61M-16.500 -54L-12 -53M16.500 -54L12 -53", dark(c, .4), 2.200)
  + oval(-3.500, -48, 5, 4, chest) + oval(3.500, -48, 5, 4, chest) + oval(-7, -56, 2.600, 2.900, "#a9bf6a") + oval(7, -56, 2.600, 2.900, "#a9bf6a") + oval(-7, -56, 1.100, 2.500, "#22282c") + oval(7, -56, 1.100, 2.500, "#22282c")
  + shape("M-2.200 -52.500H2.200L0 -50Z", "#b5716a") + line("M0 -50V-48.500M-3 -47C-2 -46 -.6 -46.500 0 -48.500C.6 -46.500 2 -46 3 -47", "#5b4a44", 1.100);
const dog = (c = "#cf9550", chest = "#ecc88d") => line("M18 -6C32 -8 38 -18 38 -27", c, 8) + shape("M-23 0C-31 -20 -18 -50 0 -52C18 -50 31 -20 23 0Z", c) + shape("M-10 -48C-14 -30 -9 -18 0 -16C9 -18 14 -30 10 -48Z", chest)
  + box(-13, -25, 11, 25, 5, c) + box(2, -25, 11, 25, 5, c) + oval(-7.500, -2.500, 7, 3.600, chest) + oval(7.500, -2.500, 7, 3.600, chest)
  + oval(0, -67, 18, 17, c) + shape("M-14 -80C-25 -80 -27 -62 -22 -51C-15 -52 -13 -64 -11 -74Z", dark(c, .28)) + shape("M14 -80C25 -80 27 -62 22 -51C15 -52 13 -64 11 -74Z", dark(c, .28))
  + oval(0, -59, 9.500, 7.500, chest) + disc(-7, -70, 2.100, "#2a2320") + disc(7, -70, 2.100, "#2a2320") + oval(0, -63, 4, 2.800, "#2a2320") + line("M0 -60.500V-57M-4.500 -55.500C-3 -54.500 -.8 -55 0 -57C.8 -55 3 -54.500 4.500 -55.500", "#5b4030", 1.300);
const lens = line("M7 7L14 14", "#5b3722", 5) + disc(-1, -1, 10, "#cfe8ec") + disc(-1, -1, 10, "none", 'stroke="#f0c04a" stroke-width="3"') + line("M-6 -3C-5 -6 -3 -7 0 -7", "#fff", 2);
const ask = line("M-5.500 -6C-5 -13 7 -13 6.500 -5.500C6 -1 0 -1 0 4.500", "#fff6e4", 4.500) + disc(0, 11.500, 2.700, "#fff6e4");
const heap = face => box(-15, 4, 30, 9, 4.500, "#7a4a2b") + box(-11, -4, 22, 9.500, 4.500, "#8a5733") + shape("M-7 -3C-9 -9 1 -8 1 -15C7 -12 9 -8 7 -3Z", "#99633c") + line("M-10.500 10.500H10M-7 3.500H7", "#5e371f", 1.300)
  + (face ? oval(-4, .5, 2.900, 2.600, "#fff") + oval(4, .5, 2.900, 2.600, "#fff") + disc(-3.200, 1.200, 1.200, "#1d1512") + disc(4.800, 1.200, 1.200, "#1d1512") + line("M-7.300 -1.600H-1M1 -1.600H7.300", "#4a2a17", 1.500) + line("M-3 7.500Q0 5.800 3 7.500", "#3d2212", 1.300) : "");
const cube = c => shape("M0 -14L12 -7L0 0L-12 -7Z", light(c, .5)) + shape("M-12 -7L0 0V14L-12 7Z", c) + shape("M12 -7L0 0V14L12 7Z", dark(c, .28));
const bread = shape("M-12 1C-16 -9 -7 -12 0 -11C7 -12 16 -9 12 1L11 11H-11Z", "#c98a45") + shape("M-9 0C-12 -7 -6 -9 0 -8C6 -9 12 -7 9 0L8.500 8.500H-8.500Z", "#ffe2a8");
const FRUIT = {
  balls: i => ball(["#ff6b57", "#ffd23f", "#5fe0a0", "#ff9ed0", "#8fe3ff"][i % 5]),
  colors: i => cube(["#ff4d6d", "#ffd23f", "#38d39f", "#33c6ff", "#ff8a3c", "#f7f3ff"][i % 6]),
  stars: i => star(["#ffd84a", "#ffffff"][i % 2]),
  case: i => [lens, heap(), ask][i % 3],
  pets: i => [tennis, yarn("#b8564b"), paw("#fff6e4")][i % 3],
  ducks: () => bread
};

/* ---------- trees, on a 160 by 200 sheet, standing at 80,192 ---------- */
const CROWN = {
  round: ['<circle cx="80" cy="76" r="60"/>', [[50, 62], [84, 38], [112, 70], [76, 82], [54, 106], [102, 110]]],
  cloud: ['<circle cx="46" cy="94" r="35"/><circle cx="114" cy="92" r="36"/><circle cx="80" cy="56" r="45"/><circle cx="80" cy="106" r="34"/>', [[56, 48], [98, 42], [36, 92], [78, 82], [122, 88], [80, 120]]],
  tall: ['<path d="M80 2C112 34 126 76 122 108C119 136 102 144 80 144C58 144 41 136 38 108C34 76 48 34 80 2Z"/>', [[80, 34], [62, 66], [97, 72], [76, 98], [54, 114], [104, 116]]],
  wide: ['<ellipse cx="80" cy="66" rx="70" ry="38"/><ellipse cx="44" cy="88" rx="38" ry="24"/><ellipse cx="116" cy="88" rx="38" ry="24"/>', [[48, 56], [88, 46], [122, 66], [30, 88], [74, 82], [116, 98]]],
  pine: ['<path d="M80 4C90 26 100 40 112 52C104 56 102 56 98 56C106 72 116 82 128 92C118 97 112 97 106 96C114 110 124 120 138 130C112 142 48 142 22 130C36 120 46 110 54 96C48 97 42 97 32 92C44 82 54 72 62 56C58 56 56 56 48 52C60 40 70 26 80 4Z"/>', [[80, 42], [66, 78], [96, 82], [48, 122], [82, 114], [112, 124]]]
};
const sprout = (x, y, s = 1) => at(x, y, s, line("M0 0C-1 -14 1 -24 0 -36", "#4f9a48", 5)
  + shape("M0 -30C-6 -48 -26 -52 -38 -46C-34 -30 -18 -22 0 -30Z", "#6cc05a") + shape("M0 -34C4 -54 24 -62 38 -56C36 -38 20 -26 0 -34Z", "#93d96b")
  + line("M-4 -32C-12 -38 -20 -42 -29 -43M4 -37C12 -43 20 -49 29 -51", "#3f8a44", 1.8));
function tree(p, big) {
  const stage = stageOf(p), c = colorOf(p), art = FRUIT[p.art] ? p.art : "stars";
  const shade = oval(74, 192, 18 + stage * 11, 6, "#052019", 'opacity=".28"');
  if (stage === 1) return shade + shape("M44 193C52 176 108 176 116 193Z", "#6b4029") + `<g class="sway">${sprout(80, 184, .95)}</g>`;
  const [crown, spots] = CROWN[p.tree] || CROWN.round, id = "crown" + uid++, s = [0, 0, .58, .79, 1][stage];
  const fruit = stage === 2 ? spots.slice(1, 4) : spots;
  const trunk = shape("M62 193C71 186 74 170 74 92L86 92C86 170 89 186 99 193Z", "#8a5433") + shape("M62 193C71 186 74 170 74 92L79 92C79 170 77 187 73 193Z", "#643921")
    + line("M80 142C90 134 96 128 100 116", "#8a5433", 5);
  const pond = art === "ducks" ? oval(80, 190, 74, 11, "#4cc3d9") + oval(86, 188, 58, 7, "#8fe3ec") + at(34, 180, .95, duck()) + at(122, 183, 1.1, duck(1)) + at(76, 190, .7, duck(1)) : art === "pets" ? at(32, 193, .72, cat()) : "";
  return shade + `<g transform="translate(80 192) scale(${s}) translate(-80 -192)">${trunk}<g class="sway">
    <clipPath id="${id}">${crown}</clipPath><g fill="${dark(c)}">${crown}</g>
    <g clip-path="url(#${id})"><g fill="${c}" transform="translate(13 -11)">${crown}</g><g fill="${light(c)}" transform="translate(38 -38)">${crown}</g></g>
    ${fruit.map(([x, y], i) => at(x, y, big ? 1.15 : 1, FRUIT[art](i), [-14, 10, 16, -6, 8, -12][i])).join("")}</g></g>` + pond;
}
const treeSvg = (p, big) => `<svg viewBox="0 0 160 200" aria-hidden="true">${tree(p, big)}</svg>`;

/* ---------- card pictures, on a 400 by 236 sheet ---------- */
const sparkle = (x, y, s, c = "#fff") => at(x, y, s, shape("M0 -10C1.500 -2.500 2.500 -1.500 10 0C2.500 1.500 1.500 2.500 0 10C-1.500 2.500 -2.500 1.500 -10 0C-2.500 -1.500 -1.500 -2.500 0 -10Z", c));
const SCENE = {
  balls(c) {
    const k = ["#ff6b57", "#ffd23f", "#5fe0a0", "#ff9ed0", "#8fe3ff", "#ffffff"];
    const pile = [[18, 214, 30], [72, 222, 26], [118, 210, 32], [276, 216, 30], [330, 208, 32], [386, 214, 30], [44, 168, 22], [90, 172, 20], [312, 160, 21], [360, 164, 24], [8, 172, 16], [398, 170, 14], [172, 226, 24], [232, 228, 22], [66, 134, 14], [340, 128, 13]];
    return shape("M0 236V120C60 96 120 130 200 116S340 100 400 124V236Z", dark(c, .4)) + pile.map(([x, y, r], i) => at(x, y, r / 12, ball(k[i % 6]))).join("")
      + disc(202, 146, 74, "#fff", 'opacity=".14"') + at(202, 146, 5.200, ball("#ff6b57")) + at(202, 146, 2.300, star("#ffe07a"))
      + at(88, 52, 1.500, ball("#ffd23f")) + at(306, 60, 1.900, ball("#5fe0a0")) + at(248, 30, 1, ball("#ff9ed0")) + line("M88 8V24M306 6V28M248 2V12", "#fff", 4, 'opacity=".5"');
  },
  ducks(c) {
    const wave = (x, y, w) => line(`M${x} ${y}q${w / 4} -6 ${w / 2} 0t${w / 2} 0`, "#fff", 3, 'opacity=".55"');
    return box(0, 0, 400, 80, 0, "#c9f1e4") + shape("M0 80V52C40 34 90 58 140 46S250 30 300 50S370 40 400 52V80Z", "#58b27a") + box(0, 78, 400, 158, 0, c) + shape("M0 78H400V96C300 88 120 104 0 92Z", light(c, .4))
      + wave(24, 118, 60) + wave(250, 112, 48) + wave(150, 150, 60) + wave(320, 172, 60) + wave(26, 188, 50)
      + [[92, 118, 1.5, 0], [214, 112, 1.300, 0], [150, 174, 2.900, 0], [54, 158, 1.700, 0], [262, 190, 2.100, 1], [196, 214, 1.100, 0]].map(([x, y, s, f]) => oval(x, y + 9 * s, 17 * s, 4 * s, dark(c, .25), 'opacity=".5"') + at(x, y, s, duck(f))).join("")
      + at(330, 124, 1, shape("M-30 4C-42 -22 -16 -30 0 -26C18 -32 42 -20 30 4L27 26H-27Z", "#c98a45", 'transform="rotate(14)"') + shape("M-24 4C-34 -16 -14 -23 0 -20C16 -25 34 -15 24 4L21 21H-21Z", "#ffe2a8", 'transform="rotate(14)"'));
  },
  colors(c) {
    // Real screen colors, each placed where it sits in CIELAB, the shape you fly through in the game.
    const lin = v => v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92, f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
    const N = 9, place = rgb => {
      const [r, g, b] = rgb.map(v => lin(v / N));
      const x = f((.4124 * r + .3576 * g + .1805 * b) / .9505), y = f(.2126 * r + .7152 * g + .0722 * b), z = f((.0193 * r + .1192 * g + .9505 * b) / 1.089);
      const L = 116 * y - 66, A = 500 * (x - y), B = 200 * (y - z);
      const turn = .12, side = A * Math.cos(turn) + B * Math.sin(turn), near = B * Math.cos(turn) - A * Math.sin(turn);
      return [236 + side * 1.3, 124 + (near * .36 - L * .93) * 1.75, near * .93 + L * .36];
    };
    const tiles = [];
    for (let axis = 0; axis < 3; axis++) for (const side of [0, N]) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const corner = (u, v) => { const c = [u, v]; c.splice(axis, 0, side); return c; };
      const q = [corner(i, j), corner(i + 1, j), corner(i + 1, j + 1), corner(i, j + 1)].map(place);
      const hue = "#" + corner(i + .5, j + .5).map(v => Math.round(v / N * 255).toString(16).padStart(2, "0")).join("");
      tiles.push([q.reduce((t, p) => t + p[2], 0), `<path d="M${q.map(p => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L")}Z" fill="${hue}" stroke="${hue}" stroke-width=".8"/>`]);
    }
    tiles.sort((p, q) => p[0] - q[0]);
    const night = mix(c, "#120b2b", .86);
    return box(0, 0, 400, 236, 0, night) + disc(206, 116, 150, c, 'opacity=".18"') + disc(206, 116, 112, c, 'opacity=".2"')
      + [[30, 40], [66, 96], [24, 150], [92, 28], [352, 60], [380, 128], [318, 26], [364, 196], [58, 206], [388, 24]].map(([x, y], i) => disc(x, y, 1.3 + i % 3 * .5, "#fff", 'opacity=".8"')).join("")
      + tiles.map(t => t[1]).join("")
      + line("M22 176C34 142 48 124 70 108", "#fff", 3, 'stroke-dasharray="1 9" opacity=".8"')
      + at(108, 82, 1.55, shape("M-22 6L26 -18L4 18L-4 8Z", "#fff") + shape("M-4 8L26 -18L-8 5Z", "#cfc4ea") + shape("M-4 8L-6 20L4 14Z", "#a394c9"))
      + sparkle(338, 74, 1.2) + sparkle(62, 56, .9);
  },
  pets(c) {
    const planks = Array.from({ length: 13 }, (_, i) => `M${i * 33 + 10} 0V122`).join("");
    const pond = disc(270, 24, 12, "#fff3b8") + shape("M196 62C222 46 246 56 268 48S310 46 330 56V90H196Z", "#7fb58a") + box(196, 74, 134, 34, 0, "#6fb7c4") + at(238, 88, .8, duck(0, "#f4efe4")) + at(294, 94, .65, duck(1, "#b98a56")) + line("M210 98h22M262 82h20M304 104h16", "#fff", 2, 'opacity=".6"');
    return box(0, 0, 400, 126, 0, "#ddd6c1") + line(planks, "#cbc2a8", 2) + box(188, 6, 150, 110, 6, "#8a6a4a") + box(196, 14, 134, 94, 2, "#cfe8ec") + pond + box(260, 14, 6, 94, 0, "#8a6a4a") + box(180, 112, 166, 9, 4, "#75573b")
      + box(0, 122, 400, 10, 0, "#93704d") + box(0, 132, 400, 104, 0, "#c79a68") + line("M0 158H400M0 190H400M90 132V158M250 132V158M40 158V190M330 158V190", "#ad8152", 2)
      + oval(200, 214, 176, 46, "#7f9d8c") + oval(200, 214, 150, 38, "#e4d7b4") + oval(200, 214, 118, 29, "#bd7f63") + oval(200, 214, 88, 21, "#e4d7b4")
      + oval(128, 212, 38, 7, "#3b2a1c", 'opacity=".3"') + oval(246, 214, 34, 6, "#3b2a1c", 'opacity=".3"') + at(124, 212, 1.450, dog()) + at(242, 214, 1.250, cat())
      + oval(186, 222, 15, 4, "#3b2a1c", 'opacity=".3"') + at(184, 211, 1.050, tennis) + oval(320, 206, 16, 4, "#3b2a1c", 'opacity=".3"') + line("M326 203C346 214 356 196 378 208", "#a8483f", 2.200) + at(318, 195, 1.050, yarn("#b8564b"));
  },
  case(c) {
    const bricks = [0, 1, 2, 3, 4, 5].map(r => `M0 ${r * 30 + 8}H400` + [0, 1, 2, 3, 4, 5].map(i => `M${i * 72 + (r % 2) * 36 + 10} ${r * 30 + 8}v30`).join("")).join("");
    return box(0, 0, 400, 236, 0, "#24352f") + line(bricks, "#1b2925", 2) + shape("M200 34L20 236H380Z", "#f6e7a4", 'opacity=".2"') + shape("M200 34L84 236H316Z", "#f6e7a4", 'opacity=".22"')
      + line("M200 0V22", "#0f1715", 3) + shape("M200 14L232 38H168Z", "#3c4a44") + disc(200, 40, 9, "#fff6c9")
      + box(96, 84, 208, 100, 12, "#6b3f28") + box(108, 96, 184, 80, 7, "#84513a") + disc(98, 84, 9, "#e0ae42") + disc(302, 84, 9, "#e0ae42")
      + box(116, 124, 78, 34, 15, "#f1ead6") + box(206, 124, 78, 34, 15, "#f1ead6") + shape("M108 150H292L312 236H88Z", "#e2d9bf") + shape("M88 196C140 218 260 218 312 196L324 236H76Z", "#8a2f38") + line("M88 196C140 218 260 218 312 196", "#c9c3b2", 9)
      + line("M200 116C178 124 176 142 164 150C146 160 144 186 160 192H240C256 186 254 160 236 150C224 142 222 124 200 116Z", "#fff", 2.500, 'stroke-dasharray="7 6" opacity=".9"') + at(200, 162, 2.050, heap(1))
      + at(334, 176, 2.300, lens) + at(56, 96, 1.700, ask, -10) + at(350, 88, 1.300, ask, 12);
  },
  stars(c, p) {
    return disc(200, 210, 150, light(c, .3)) + shape("M0 188C100 160 300 160 400 188V236H0Z", dark(c, .4)) + at(112, 8, 1.050, tree({ ...p, stage: 3, art: "stars" }, 1)) + sparkle(70, 70, 1.700) + sparkle(330, 84, 2) + sparkle(296, 36, 1.100);
  }
};
const leaves = n => `<svg viewBox="0 0 92 20" aria-hidden="true">${[0, 1, 2, 3].map(i => `<path d="M${i * 23 + 2} 17C${i * 23} 6 ${i * 23 + 8} 1 ${i * 23 + 20} 2C${i * 23 + 21} 13 ${i * 23 + 13} 19 ${i * 23 + 2} 17Z" fill="var(--leaf${i < n ? "on" : "off"})"/>`).join("")}</svg>`;

/* ---------- put it on the page ---------- */
const list = typeof PROJECTS === "undefined" ? [] : PROJECTS;
$("grove").innerHTML = list.map(p => `<li><a href="#${esc(p.id)}">${treeSvg(p)}<span>${esc(p.name)}</span></a></li>`).join("");
$("cards").innerHTML = list.map(p => {
  const n = stageOf(p), c = colorOf(p), link = String(p.link || "").trim();
  return `<article id="${esc(p.id)}"${link ? ' class="play"' : ""}><div class="pic" style="background:${c}"><svg viewBox="0 0 400 236" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${(SCENE[p.art] || SCENE.stars)(c, p)}</svg></div>
  <div class="info"><h3>${esc(p.name)}</h3><p class="kind">${esc(p.kind)}</p><p class="text">${esc(p.text)}</p><p class="stage">${leaves(n)}${STAGES[n - 1]}</p>${link && !/^\s*javascript:/i.test(link) ? `<a class="go" href="${esc(link)}">${esc(p.button || "Open it")}</a>` : ""}</div></article>`;
}).join("");
// The four sizes stand on one ground line, with their names underneath.
$("sizes").innerHTML = STAGES.map((s, i) => `<div>${treeSvg({ stage: i + 1, color: "#8fcf6a", tree: "cloud", art: "stars" })}</div>`).join("");
$("stages").innerHTML = STAGES.map((s, i) => `<li><b>${s}</b></li>`).join("");
// With very large text, all four names shrink by the same amount so each stays on one line.
const fitNames = () => {
  const names = $("stages");
  names.style.removeProperty("--fit");
  const fit = Math.min(...[...names.querySelectorAll("b")].map(b => b.clientWidth / b.scrollWidth));
  if (fit < 1) names.style.setProperty("--fit", (fit * .99).toFixed(3));
};
fitNames();
addEventListener("resize", fitNames);
document.fonts?.ready.then(fitNames);

const n = Math.max(1, list.length), across = most => { const c = Math.min(most, n); return [c, Math.ceil(n / c)]; };
const [phone, tablet, wide] = [across(3), across(n > 6 ? 4 : 6), across(8)];
const few = n <= 3;
document.querySelector("header").classList.toggle("few", few);
if (n === 3) { document.querySelector("header").classList.add("three"); $("cards").className = "three"; }
document.querySelector("header").style.cssText = `--c1:${phone[0]};--r1:${phone[1]};--c2:${tablet[0]};--r2:${tablet[1]};--c3:${wide[0]};--r3:${wide[1]}`;
const hill = (cls, d, c) => `<svg class="${cls}" viewBox="0 0 1200 200" preserveAspectRatio="none"><path d="${d}" fill="${c}"/></svg>`;
// With only a few projects, a quiet wood and a meadow fill in around their trees.
const woods = () => {
  const pine = (h, c) => shape(`M0 ${-h}L${h * .2} ${-h * .62}H${h * .11}L${h * .27} ${-h * .32}H${h * .15}L${h * .32} 0V60H${-h * .32}V0L${-h * .15} ${-h * .32}H${-h * .27}L${-h * .11} ${-h * .62}H${-h * .2}Z`, c);
  const leafy = (h, c) => box(-3, -h * .4, 6, h * .4 + 60, 0, c) + oval(0, -h * .62, h * .3, h * .38, c);
  return `<svg class="woods" viewBox="0 0 1200 120" preserveAspectRatio="xMidYMax slice">${Array.from({ length: 34 }, (_, i) => {
    const h = 44 + rnd(i + 11) * 46;
    return `<g transform="translate(${(i * 36 + rnd(i + 70) * 20).toFixed(0)} 112)">${(i * 7 % 5 < 3 ? pine : leafy)(h, `var(--wood${i % 2 + 1})`)}</g>`;
  }).join("")}</svg>`;
};
const meadow = () => {
  const flower = (x, y, c) => line(`M${x} ${y}v-15`, "var(--stem)", 2.500) + [0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-4.500" rx="2.900" ry="4.300" fill="${c}" transform="translate(${x} ${y - 17}) rotate(${a})"/>`).join("") + disc(x, y - 17, 2.400, "#ffd84a");
  const tuft = (x, y) => line(`M${x} ${y}q-1 -9 -8 -14M${x} ${y}v-18M${x} ${y}q1 -9 8 -13`, "var(--stem)", 2.500);
  const colors = ["#ffffff", "#ff9ec4", "#ffb27a", "#c9b0ff"];
  return `<svg class="meadow" viewBox="0 0 1200 130" preserveAspectRatio="xMidYMax slice">${Array.from({ length: 30 }, (_, i) => {
    const x = Math.round(18 + i * 40 + rnd(i + 31) * 18), y = Math.round(70 + rnd(i + 77) * 52);
    return i % 3 ? flower(x, y, colors[i % 4]) : tuft(x, y);
  }).join("")}</svg>`;
};
const rnd = i => { const v = Math.sin(i * 127.1 + 3) * 43758.5453; return v - Math.floor(v); };
$("sky").innerHTML = `<svg class="stars" viewBox="0 0 1200 420" preserveAspectRatio="xMidYMid slice">${Array.from({ length: 90 }, (_, i) => disc((rnd(i) * 1200).toFixed(0), (rnd(i + 200) * 420).toFixed(0), (1 + rnd(i + 400) * 1.8).toFixed(1), "#fff", `opacity="${(.35 + rnd(i + 600) * .6).toFixed(2)}"`)).join("")}</svg>
  <svg class="orb" viewBox="0 0 200 200">${disc(100, 100, 98, "var(--halo)", 'opacity=".35"')}${disc(100, 100, 76, "var(--halo)", 'opacity=".6"')}${disc(100, 100, 52, "var(--orb)")}</svg>
  <svg class="clouds" viewBox="0 0 1200 160">${[[800, 62, 1], [1010, 124, .6], [640, 140, .55]].map(([x, y, s]) => at(x, y, s, shape("M0 0C-26 0 -26 -30 2 -30C6 -58 52 -60 62 -34C84 -46 108 -26 100 -8C120 -8 118 0 108 0Z", "#fff", 'opacity=".8"'))).join("")}</svg>`
  + hill("far", "M0 90C140 20 260 30 400 80S640 110 780 50S1040 10 1200 70V200H0Z", "var(--far)")
  + (few ? woods() : "")
  + hill("mid", "M0 40C200 0 360 12 560 34S960 60 1200 8V200H0Z", "var(--mid)")
  + hill("front", "M0 40C160 70 340 74 560 44S980 6 1200 44V200H0Z", "var(--front)")
  + (few ? meadow() : "")
  + `<svg class="flies" style="bottom:0" viewBox="0 0 1200 420" preserveAspectRatio="xMidYMid slice">${Array.from({ length: 26 }, (_, i) => `<circle class="fly" cx="${(rnd(i + 50) * 1200).toFixed(0)}" cy="${(80 + rnd(i + 90) * 330).toFixed(0)}" r="3.200" fill="#ffe97a"/>`).join("")}</svg>`;
}
