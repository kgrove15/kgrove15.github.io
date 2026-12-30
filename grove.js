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
const heap = face => box(-19, 3, 38, 11, 5.500, "#6f4226") + box(-14.500, -5, 29, 11, 5.500, "#85522f") + box(-9.500, -12, 19, 10, 5, "#99633c")
  + shape("M-9 -9C-10 -16 2 -14 2 -19C2 -21 0 -22 -2.500 -21.500C1 -26 9.500 -23 9 -16C8.800 -13 9.500 -12 9 -9Z", "#99633c") + line("M-11 -1.500C-7 .5 6 .5 11 -1.500M-14 6.500C-8 8.500 8 8.500 14 6.500", "#5e371f", 1.300) + line("M-6 -8.500H-1", "#c08a5c", 1.800)
  + (face ? oval(-4.500, -1.500, 3.600, 3.300, "#fff") + oval(4.500, -1.500, 3.600, 3.300, "#fff") + disc(-3.400, -.8, 1.500, "#1d1512") + disc(5.600, -.8, 1.500, "#1d1512") + line("M-8.500 -4.200H-1M1 -4.200H8.500", "#4a2a17", 1.700) + line("M-3.500 5.500Q0 8 4 5", "#2f190d", 1.500) : "");
/* The bed from Who Pooped the Bed?, about 72 units wide and standing on 0,0 */
const bed = box(-34, -50, 68, 48, 6, "#6b3f28") + box(-28, -44, 56, 30, 4, "#8a5638") + disc(-33, -50, 4.500, "#e0ae42") + disc(33, -50, 4.500, "#e0ae42")
  + box(-27, -34, 25, 13, 6, "#fffaf0") + box(2, -34, 25, 13, 6, "#fffaf0") + shape("M-29 -25H29L35 -4H-35Z", "#efe6cd") + shape("M-34 -12C-16 -5 16 -5 34 -12L37 0H-37Z", "#9a2f3a") + line("M-34 -12C-16 -5 16 -5 34 -12", "#fff", 3.500) + at(0, -23, .85, heap(1));
/* The saucer from Saucer Snacker, about 60 units wide */
const ufo = shape("M-16 -3C-17 -31 17 -31 16 -3Z", "#b9f0ff") + oval(0, -9, 8, 9, "#7ed957") + disc(0, -13, 4, "#fff") + disc(0, -13, 2, "#2a1248") + line("M-12 -12C-11.500 -16 -9.500 -19 -7 -20.500", "#fff", 2)
  + oval(0, 2, 30, 10, "#7a2350") + oval(0, 0, 30, 9.500, "#ffd23f") + oval(0, -1.500, 23, 6.500, "#ff5c86") + [[-24, 1], [-13, 5.500], [0, 7.200], [13, 5.500], [24, 1]].map(([x, y]) => disc(x, y, 1.900, "#7a2350")).join("");
const beam = (h, w) => shape(`M-14 6H14L${w} ${h}H${-w}Z`, "#fff3a6", 'opacity=".6"') + oval(0, h, w, w * .2, "#fff3a6", 'opacity=".75"');
const planet = disc(0, 0, 9, "#8fe3ff") + shape("M-8.500 3A9 9 0 0 0 8.500 3C3 6 -3 6 -8.500 3Z", "#4fa9d6") + line("M-8.500 -2.500C-17 3 -13 6 0 2.500S17 -5 8.500 -4.500", "#ffd23f", 2.600);
const crayon = `<g transform="rotate(-40)">${box(-13, -4.500, 19, 9, 1.500, "#7ed957") + shape("M6 -4L13 -1.200V1.200L6 4Z", "#4f9f35") + box(-9, -4.500, 11, 9, 0, "#fff6e4") + line("M-6 0q2 -3 3.500 0t3 0", "#4f9f35", 1.500)}</g>`;
const burger = shape("M-12 -2C-12 -13 12 -13 12 -2Z", "#e39a45") + box(-13, -2.500, 26, 4, 2, "#7ed957") + box(-12, 1, 24, 4.500, 2, "#7a4327") + shape("M-12 5.500H12C12 10 9 11 6 11H-6C-9 11 -12 10 -12 5.500Z", "#e39a45") + line("M-5 -7.500h1M1 -8.500h1M6 -6.500h1", "#fff0c4", 1.800);
/* Coins, and the engine and track from Coins on the Rail. The engine is about 84 units long and stands on the rail at 0,0 */
const coin = c => disc(0, 0, 12.500, dark(c, .35)) + disc(0, 0, 11.300, c) + disc(0, 0, 8.800, "none", `stroke="${dark(c, .25)}" stroke-width="1.200"`)
  + shape("M-4.500 7C-4.500 3.500 -2 3.500 -2 1.500C-5 0 -5 -6.500 0 -6.500C4 -6.500 4.500 -3.500 4 -2L5.200 .3L3.800 .8C4 3 2.500 3 1.500 3C1.500 5 4 5 4.500 7Z", dark(c, .35)) + line("M-9 -5C-8 -7.500 -6 -9 -4 -9.700", "#fff", 1.800, 'opacity=".8"');
const coinStack = n => Array.from({ length: n }, (_, i) => { const c = ["#c9723f", "#d5dadd", "#c9723f", "#b9bfc3"][i % 4], x = [0, 1, -1, .5][i % 4]; return box(x - 8, -3.600 * (i + 1), 16, 3.600, 1.200, c) + line(`M${x - 6.500} ${-3.600 * i - .6}h13`, dark(c, .4), .9); }).join("");
const track = (x1, x2) => Array.from({ length: Math.floor((x2 - x1) / 13) }, (_, i) => box(x1 + 3 + i * 13, 3, 7, 5, 1, "#5b3a26")).join("") + box(x1, 0, x2 - x1, 3.500, 1, "#8f989d") + box(x1, 0, x2 - x1, 1.200, .6, "#dfe6ea");
const engine = box(-40, -14, 82, 7, 2, "#2b3440") + shape("M-40 -14V-34H-20V-42H-2V-34H30C37 -34 42 -28 42 -14Z", "#d8402f") + shape("M-40 -23H40.500L42 -17H-40Z", "#ffd23f") + box(-17, -38, 12, 11, 1.500, "#cfe8ec") + box(-37, -31, 14, 2, 1, "#9a2b20") + box(4, -31, 20, 2, 1, "#9a2b20")
  + disc(36, -27, 2.800, "#fff6c9") + shape("M36 -8H46L42 -14H36Z", "#2b3440") + [-31, -18, 14, 27].map(x => disc(x, -6, 6, "#39434e") + disc(x, -6, 2.400, "#aab4ba")).join("");
const plane = shape("M-22 6L26 -18L4 18L-4 8Z", "#fff") + shape("M-4 8L26 -18L-8 5Z", "#cfc4ea") + shape("M-4 8L-6 20L4 14Z", "#a394c9");
const numbered = (c, n) => disc(0, 0, 12.500, c) + shape("M-11 5.900A12.500 12.500 0 0 0 12.100 3A14.500 14.500 0 0 1 -11 5.900Z", dark(c, .35)) + line("M3 -10.200C6 -9.500 8.500 -7.500 9.800 -4.500", "#fff", 1.800) + disc(0, 0, 7, "#fff") + `<text y="3.700" text-anchor="middle" font-family="National Park,system-ui,sans-serif" font-weight="800" font-size="10.500" fill="#2b1a3a">${n}</text>`;
const cube = c => shape("M0 -14L12 -7L0 0L-12 -7Z", light(c, .5)) + shape("M-12 -7L0 0V14L-12 7Z", c) + shape("M12 -7L0 0V14L12 7Z", dark(c, .28));
const bread = shape("M-12 1C-16 -9 -7 -12 0 -11C7 -12 16 -9 12 1L11 11H-11Z", "#c98a45") + shape("M-9 0C-12 -7 -6 -9 0 -8C6 -9 12 -7 9 0L8.500 8.500H-8.500Z", "#ffe2a8");
/* The peg pyramid from Pegfall: n by n columns under rows of pegs, u units to a column, standing on 0,0 */
const SHADES = ["#f6edd6", "#f4dc7e", "#f2a541", "#ea5f45", "#b32d5e"];
const pegs = (n, u) => {
  const m = n / 2, top = n * 1.9, at3 = (x, y, z) => [(x - y) * .87 * u, ((x + y - n) * .44 - z) * u].map(v => +v.toFixed(1)), join = (...q) => "M" + q.map(v => at3(...v).join(" ")).join("L");
  const block = (x, y, w, h, z, c) => shape(join([x, y + w, z + h], [x + w, y + w, z + h], [x + w, y + w, z], [x, y + w, z]) + "Z", dark(c, .12)) + shape(join([x + w, y, z + h], [x + w, y + w, z + h], [x + w, y + w, z], [x + w, y, z]) + "Z", dark(c, .3)) + shape(join([x, y, z + h], [x + w, y, z + h], [x + w, y + w, z + h], [x, y + w, z + h]) + "Z", c);
  let out = block(-.3, -.3, n + .6, .35, -.35, "#f6edd6");
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) {
    const far = Math.hypot(x + .5 - m, y + .5 - m) / (m * 1.42);
    out += block(x + .05, y + .05, .9, .25 + 1.15 * (1 - far) + (x * 5 + y * 3) % 4 * .1, 0, SHADES[Math.min(4, Math.floor(far * 5))]);
  }
  const low = n * .5, drops = ["#ff6b57", "#ffd23f", "#b48cf2", "#8fe3e0"];
  const glass = 'opacity=".8"', lines = [[0, 0], [n, 0], [n, n], [0, n]];
  out += line(lines.map(([x, y]) => join([x, y, low], [m + (x - m) * .16, m + (y - m) * .16, top])).join("") + join([0, 0, low], [n, 0, low], [n, n, low], [0, n, low]) + "Z", "#fff", Math.max(1, u * .07), glass);
  for (let k = n; k >= 1; k--) for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) {
    const [x, y] = at3(m + i - (k - 1) / 2, m + j - (k - 1) / 2, low + (n - k + .5) * (top - low) / (n + .4));
    if (i === k - 1 || j === k - 1) out += disc(x, y, u * .13, "#fff");
  }
  for (let i = 0; i < n + 2; i++) { const z = low + (top - low) * (.12 + .8 * i / (n + 2)), r = (1 - (z - low) / (top - low)) * m * .8, a = i * 2.4 + .6, [x, y] = at3(m + Math.cos(a) * r, m + Math.sin(a) * r, z); out += at(x, y, u * .024, ball(drops[i % 4])); }
  const [tx, ty] = at3(m, m, top);
  return out + shape(`M${tx - u * .95} ${ty - u * .95}L${tx} ${ty - u * .5}L${tx + u * .95} ${ty - u * .95}L${tx + u * .4} ${ty + u * .1}L${tx} ${ty + u * .3}L${tx - u * .4} ${ty + u * .1}Z`, "#ea5f45") + shape(`M${tx - u * .95} ${ty - u * .95}L${tx} ${ty - u * 1.4}L${tx + u * .95} ${ty - u * .95}L${tx} ${ty - u * .5}Z`, "#ffb39c") + shape(`M${tx - u * .62} ${ty - u * .95}L${tx} ${ty - u * 1.24}L${tx + u * .62} ${ty - u * .95}L${tx} ${ty - u * .66}Z`, "#a83c2b");
};
const score = (n, c) => cube(c) + `<text x="-6" y="7.500" transform="skewY(30) translate(0 3.500)" text-anchor="middle" font-size="9" font-weight="700" fill="#3a1a10">${n}</text>`;
const rack = [[0, -9], [-5, 0], [5, 0], [-10, 9], [0, 9], [10, 9]].map(([x, y]) => disc(x, y, 3.200, "#fff")).join("");
/* The storm and the things it plays, from Big Wind Band. The storm is about 60 units wide and 90 tall, standing on 0,0 */
const note = (c = "#5b3a6e") => oval(-4, 8, 5.500, 4.200, c, 'transform="rotate(-20 -4 8)"') + line("M.8 7V-11C2 -5 9 -5 8 2", c, 2.600);
const lantern = line("M0 -14V-9", "#6b4029", 2) + oval(0, 0, 11, 10, "#ffb84d") + oval(0, 0, 5.500, 10, "#ffe3a0") + line("M-9.500 -5C-4 -3.500 4 -3.500 9.500 -5M-9.500 5C-4 6.500 4 6.500 9.500 5", "#e08a2e", 1.200) + box(-5, -11.500, 10, 3, 1.200, "#6b4029") + box(-5, 8.500, 10, 3, 1.200, "#6b4029");
const chimes = box(-11, -12, 22, 4, 2, "#8a5433") + [[-8, 15], [-2.700, 19], [2.700, 17], [8, 13]].map(([x, h]) => line(`M${x} -8v3`, "#8a5433", 1) + box(x - 1.700, -5.500, 3.400, h, 1.500, "#e8eef0") + box(x + .3, -5.500, 1.400, h, .7, "#aebcc2")).join("");
const cow = shape("M-17 -5C-17 -12 -12 -13 -4 -13H12C17 -13 18 -9 18 -3V3H-15Z", "#fffaf0") + shape("M-10 -13H1C2 -6 -3 -3 -7 -5S-12 -10 -10 -13ZM8 -13C15 -14 18 -10 18 -4C13 -2 8 -6 8 -13Z", "#8a4a2f") + line("M18 -8C22 -6 21 0 22 4", "#fffaf0", 2)
  + [-13, -7, 9, 14].map(x => box(x, 1, 4, 10, 1.200, "#fffaf0") + box(x, 9, 4, 3, .8, "#4a3228")).join("") + oval(3, 3.500, 4.500, 2.800, "#ffb3b8") + shape("M-27 -14C-27 -19 -14 -19 -14 -14L-16 -3C-17 0 -24 0 -25 -3Z", "#fffaf0") + shape("M-20 -17.500C-15 -18 -14 -15 -14.500 -10C-18 -9 -20 -12 -20 -17.500Z", "#8a4a2f")
  + oval(-20.500, -2.500, 5, 3.300, "#ffb3b8") + oval(-28, -14, 3.500, 2, "#8a4a2f") + oval(-13, -14, 3.500, 2, "#8a4a2f") + disc(-23.500, -10, 1.200, "#2a2320") + disc(-17.500, -10, 1.200, "#2a2320") + line("M-25 -17.500l-1.500 -4M-16 -17.500l1.500 -4", "#e9d9a8", 1.800);
const piano = box(-19, -20, 38, 38, 2, "#8a4f2c") + box(-21, -22, 42, 5, 1.500, "#a5653c") + box(-15, -14, 30, 11, 1.500, "#6e3c20") + box(-7, -13, 14, 9, 1, "#fff6e4") + line("M-4.500 -10h9M-4.500 -7h9", "#8a7a6a", 1) + box(-22, 0, 44, 5, 1, "#a5653c") + box(-20, 1, 40, 5, .5, "#fffdf5")
  + line("M-15 1V6M-10 1V6M-5 1V6M0 1V6M5 1V6M10 1V6M15 1V6", "#b9ad98", .8) + line("M-12.500 1V4M-7.500 1V4M2.500 1V4M7.500 1V4M12.500 1V4", "#2a2320", 2) + box(-19, 6, 38, 10, 0, "#6e3c20") + box(-20, 14, 5, 6, 1, "#a5653c") + box(15, 14, 5, 6, 1, "#a5653c");
// back is the half of the storm behind the things it carries, and the other half goes in front of them
const storm = back => (back ? shape("M-3 0C-9 -26 -14 -52 -31 -86H31C15 -52 7 -26 5 0Z", "#c3cbd9", 'opacity=".5"') : "") + Array.from({ length: 9 }, (_, i) => {
  const t = i / 8, y = -4 - t * 82, w = 4 + 27 * t ** 1.350, x = Math.sin(i * 1.150) * 3.200, h = w * .27;
  return back ? oval(x, y, w, h, i % 2 ? "#c3cbd9" : "#aab4c6", 'opacity=".62"') + (i === 8 ? oval(x, y, w * .72, h * .6, "#7f8aa3") : "")
    : line(`M${(x - w).toFixed(1)} ${y.toFixed(1)}A${w.toFixed(1)} ${h.toFixed(1)} 0 0 0 ${(x + w).toFixed(1)} ${y.toFixed(1)}`, i % 2 ? "#ffffff" : "#e3e8f1", 1.500 + t * 1.500);
}).join("");
/* From Coffee Counter, in its cherry wood colors: a latte seen from above, beans, cherries, the steaming cup and the grinder with its big wheel */
const latte = disc(0, 0, 13, "#a8643c") + disc(0, 0, 12, "#fff6e4") + disc(0, 0, 9.500, "#8a4a26") + shape("M0 7.500C-10 1 -7.500 -7 -2.800 -5.500C-1 -5 0 -3 0 -2C0 -3 1 -5 2.800 -5.500C7.500 -7 10 1 0 7.500Z", "#ffe9c9") + line("M0 -1V5M-4 -2C-4 1 -2 3 0 4M4 -2C4 1 2 3 0 4", "#c98f5f", 1.100);
const beans = [[-5, -3, -30], [6, 4, 24]].map(([x, y, a]) => at(x, y, 1, oval(0, 0, 6, 8.500, "#5a2f1a") + line("M0 -8C2.500 -3 -2.500 3 0 8", "#a8703f", 1.800), a)).join("");
const cherries = line("M-5 3C-5 -6 0 -11 5 -13C6 -8 7 -4 6.500 3", "#7a4a2a", 1.800) + shape("M5 -13C10 -16 15 -13 16 -9C11 -7 7 -9 5 -13Z", "#8a9a4f") + disc(-5.500, 6, 6, "#a8322b") + disc(6.500, 6, 6, "#c0402f") + oval(-7.500, 4, 1.500, 2, "#fff", 'opacity=".7"') + oval(4.500, 4, 1.500, 2, "#fff", 'opacity=".7"');
const coffee = oval(0, -2, 27, 5, "#fff6e4") + oval(0, -2.500, 19, 3, "#d9b98c") + shape("M-18 -27H18C18 -12 12 -4 6 -3H-6C-12 -4 -18 -12 -18 -27Z", "#fff6e4") + shape("M8 -27H18C18 -12 12 -4 6 -3H1C7 -6 9 -14 8 -27Z", "#e6cfa6") + line("M17 -23C28 -26 28 -11 13 -11", "#fff6e4", 4) + line("M-17.500 -20C-6 -18.500 6 -18.500 17.500 -20M-16.500 -16.500C-6 -15 6 -15 16.500 -16.500", "#b5432f", 1.400)
  + oval(0, -27, 18, 4, "#e6cfa6") + oval(0, -26.600, 15.500, 3, "#7a4020") + line("M-5 -33C-9 -39 -1 -42 -5 -49M5 -33C1 -39 9 -42 5 -49", "#fff", 2.600, 'opacity=".85"');
// Curved lines like the rings in cut wood
const grain = (x, y, w, h, c, gap = 9) => line(Array.from({ length: Math.floor(h / gap) }, (_, i) => { const v = y + gap * (i + .6), d = i % 3 - 1; return `M${x} ${v}C${x + w * .3} ${v - 5 + d * 3} ${x + w * .45} ${v + 6} ${x + w * .7} ${v + d * 2}S${x + w * .9} ${v - 3} ${x + w} ${v + 1}`; }).join(""), c, 1.500, 'opacity=".55"');
const grinder = box(-21, -22, 42, 22, 2, "#8f4a2a") + box(-24, -25, 48, 5, 2, "#b5673c") + box(-13, -16, 26, 12, 1.500, "#b5673c") + disc(0, -10, 2.200, "#f0d9b0") + shape("M-7 -25C-6 -34 -8 -38 -11 -42H11C8 -38 6 -34 7 -25Z", "#6b3a22") + shape("M-21 -62H21C20 -50 14 -43 9 -41H-9C-14 -43 -20 -50 -21 -62Z", "#f0d9b0") + shape("M-17.500 -55H17.500C15.500 -48 12 -44 8 -42.500H-8C-12 -44 -15.500 -48 -17.500 -55Z", "#5a2f1a") + oval(0, -62, 21, 4, "#d9b98c")
  + `<circle cx="7" cy="-31" r="14.500" fill="none" stroke="#b5432f" stroke-width="3.600"/>` + line([0, 60, 120].map(a => { const x = Math.cos(a * Math.PI / 180) * 13, y = Math.sin(a * Math.PI / 180) * 13; return `M${(7 - x).toFixed(1)} ${(-31 - y).toFixed(1)}L${(7 + x).toFixed(1)} ${(-31 + y).toFixed(1)}`; }).join(""), "#b5432f", 2.400) + disc(7, -31, 3.800, "#f0d9b0") + disc(19, -41, 3.600, "#8a3020");
const FRUIT = {
  balls: i => numbered(["#ff6b57", "#ffd23f", "#5fe0a0", "#ff9ed0", "#8fe3ff", "#ff8a3c"][i % 6], [1, 3, 6, 9, 14, 2][i % 6]),
  colors: i => cube(["#ff4d6d", "#ffd23f", "#38d39f", "#33c6ff", "#ff8a3c", "#f7f3ff"][i % 6]),
  stars: i => star(["#ffd84a", "#ffffff"][i % 2]),
  case: i => [lens, paw("#fff6e4"), ask][i % 3],
  saucer: i => [planet, burger, crayon][i % 3],
  coins: i => coin(["#d27a45", "#d9dee1", "#e9c04f"][i % 3]),
  pegs: i => [score(50, "#f2a541"), ball(["#ff6b57", "#ffd23f"][i % 2]), rack][i % 3],
  storm: i => [lantern, note(), chimes][i % 3],
  coffee: i => [cherries, latte, beans][i % 3],
  pets: i => [tennis, yarn("#b8564b"), paw("#fff6e4")][i % 3],
  ducks: () => bread
};

/* ---------- trees, on a 160 by 200 sheet, standing at 80,192 ---------- */
const CROWN = {
  round: ['<circle cx="80" cy="76" r="60"/>', [[50, 62], [84, 38], [112, 70], [76, 82], [54, 106], [102, 110]]],
  cloud: ['<circle cx="46" cy="94" r="35"/><circle cx="114" cy="92" r="36"/><circle cx="80" cy="56" r="45"/><circle cx="80" cy="106" r="34"/>', [[56, 48], [98, 42], [36, 92], [78, 82], [122, 88], [80, 120]]],
  tall: ['<circle cx="80" cy="36" r="32"/><circle cx="54" cy="66" r="29"/><circle cx="108" cy="70" r="30"/><circle cx="48" cy="108" r="30"/><circle cx="112" cy="110" r="31"/><circle cx="80" cy="94" r="38"/><circle cx="80" cy="120" r="26"/>', [[80, 28], [54, 62], [104, 60], [80, 92], [44, 110], [116, 108]]],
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
  // What stands beside the tree. It stays the same size at every stage.
  const beside = {
    ducks: () => oval(80, 190, 74, 11, "#4cc3d9") + oval(86, 188, 58, 7, "#8fe3ec") + at(34, 180, .95, duck()) + at(122, 183, 1.1, duck(1)) + at(76, 190, .7, duck(1)),
    pets: () => at(32, 193, .72, cat()),
    colors: () => line("M6 190C18 190 26 184 32 176", "#fff", 2.500, 'stroke-dasharray=".1 6"') + at(48, 164, .72, plane),
    balls: () => [[22, 183, .95, "#ff6b57"], [44, 185, .75, "#ffd23f"], [34, 168, .7, "#8fe3ff"], [112, 185, .75, "#ff9ed0"], [134, 181, 1.1, "#5fe0a0"]].map(([x, y, r, k]) => at(x, y, r, ball(k))).join(""),
    saucer: () => at(28, 156, .8, beam(45, 24) + at(0, 27, .62, duck()) + ufo),
    coins: () => at(0, 187, 1, track(2, 158)) + at(116, 187, .82, engine) + at(30, 187, 1, coinStack(4)) + at(52, 187, 1, coinStack(2)),
    case: () => at(36, 191, .95, bed),
    pegs: () => at(32, 178, 1, pegs(3, 9.500)),
    storm: () => at(30, 193, .860, storm(1)) + at(20, 141, .540, cow, -10) + at(43, 157, .500, piano, 8) + at(30, 193, .860, storm(0)),
    coffee: () => at(24, 192, .9, grinder) + at(60, 197, .62, coffee)
  }[art]?.() || "";
  return shade + `<g transform="translate(80 192) scale(${s}) translate(-80 -192)">${trunk}<g class="sway">
    <clipPath id="${id}">${crown}</clipPath><g fill="${dark(c)}">${crown}</g>
    <g clip-path="url(#${id})"><g fill="${c}" transform="translate(13 -11)">${crown}</g><g fill="${light(c)}" transform="translate(38 -38)">${crown}</g></g>
    ${fruit.map(([x, y], i) => at(x, y, big ? 1.15 : 1, FRUIT[art](i), [-14, 10, 16, -6, 8, -12][i])).join("")}</g></g>` + beside;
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
      + at(108, 82, 1.55, plane)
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
      + line("M203 108C182 108 182 124 172 134C156 144 154 176 168 182H232C246 176 244 144 228 134C222 124 224 108 203 108Z", "#fff", 2.500, 'stroke-dasharray="7 6" opacity=".9"') + at(200, 152, 1.500, heap(1))
      + at(334, 176, 2.300, lens) + at(56, 96, 1.700, ask, -10) + at(350, 88, 1.300, ask, 12);
  },
  saucer(c) {
    return box(0, 0, 400, 236, 0, "#e9a468") + line("M0 40H400M0 92H400M0 144H400M70 0V40M250 40V92M110 92V144M330 0V40M30 144V236", "#cf8a50", 2.500)
      + oval(210, 210, 230, 96, "#5b7ee0") + oval(210, 210, 192, 78, "#ffe2a8") + oval(210, 210, 152, 60, c)
      + at(210, 82, 2.300, beam(56, 34) + at(-1, 37, .8, duck()) + ufo)
      + at(66, 178, 1.900, burger, -10) + at(346, 176, 2, crayon, 14) + at(62, 62, 1.500, crayon, 70) + at(342, 58, 1.700, planet) + at(120, 214, 1.500, ball("#ffd23f")) + at(300, 216, 1.300, star("#ffd84a"));
  },
  coins() {
    const stones = Array.from({ length: 70 }, (_, i) => oval(i * 47 % 400, 190 + i * 29 % 46, 5 + i % 4, 3.500 + i % 3, ["#8b8378", "#a19889", "#756d63"][i % 3])).join("");
    return box(0, 0, 400, 236, 0, "#f3cfa0") + disc(300, 62, 34, "#fff0c4") + shape("M0 128V84C20 60 40 92 62 70S104 86 128 64S176 92 200 72S250 90 276 74S330 92 352 70S388 80 400 70V128Z", "#4f7d57") + box(0, 122, 400, 60, 0, "#c9b061")
      + shape("M0 176H400V236H0Z", "#92897c") + stones + at(0, 184, 1, `<g transform="scale(2.200)">${track(-4, 190)}</g>`)
      + at(290, 184, 2.350, engine) + at(56, 184, 2.200, coinStack(6)) + at(110, 184, 2.200, coinStack(3)) + at(150, 184, 2.200, coinStack(1)) + at(58, 62, 1.900, coin("#d27a45"), -12) + at(116, 46, 1.500, coin("#d9dee1"), 10);
  },
  pegs() {
    return box(0, 0, 400, 236, 0, "#24777d") + disc(200, 120, 150, "#2f8a8f") + disc(200, 120, 104, "#3a9a9d") + oval(212, 204, 96, 22, "#0f4a50", 'opacity=".45"') + at(200, 182, 1, pegs(5, 16))
      + [[48, 60, 1.700, "#ffd23f"], [92, 122, 1.200, "#ff6b57"], [38, 168, 1.400, "#b48cf2"], [352, 52, 1.300, "#8fe3e0"], [320, 112, 1.700, "#ff9ed0"], [364, 172, 1.200, "#ffd23f"]].map(([x, y, s, k]) => at(x, y, s, ball(k))).join("");
  },
  storm() {
    const light = (x, y) => box(x, y, 15, 19, 1.500, "#ffd978") + line(`M${x + 7.500} ${y}v19M${x} ${y + 9}h15`, "#fff6e4", 1.800);
    const fence = Array.from({ length: 15 }, (_, i) => box(i * 28 + 2, 190, 6, 28, 2, "#7b5a45")).join("") + box(0, 195, 400, 4.500, 1, "#8d6a52") + box(0, 206, 400, 4.500, 1, "#8d6a52");
    const wheat = [[14, 232], [30, 236], [372, 234], [390, 230]].map(([x, y]) => line(`M${x} ${y}q-1 -18 -5 -28M${x} ${y}q1 -18 5 -30M${x} ${y}v-34`, "#e0b04c", 3.500)).join("");
    return box(0, 0, 400, 236, 0, "#453a78") + shape("M0 74C90 58 180 88 280 68S370 60 400 70V236H0Z", "#8a4f8f") + shape("M0 108C110 94 190 122 290 102S370 98 400 106V236H0Z", "#e07a6a") + shape("M0 138C120 128 220 150 400 134V236H0Z", "#ffb469")
      + [[30, 26], [84, 50], [128, 18], [286, 24], [330, 52], [378, 22], [352, 14]].map(([x, y], i) => disc(x, y, 1.300 + i % 3 * .4, "#fff", 'opacity=".85"')).join("")
      + shape("M0 166C40 142 70 158 104 150S170 160 210 150S300 158 330 146S380 150 400 158V236H0Z", "#3f6b58") + shape("M0 184C100 172 300 172 400 184V236H0Z", "#5f9a55")
      + shape("M26 188V140L38 122L62 112L86 122L98 140V188Z", "#c0392f") + line("M24 142L38 122L62 112L86 122L100 142", "#fff1df", 4) + box(46, 156, 32, 32, 0, "#8f241d") + line("M46 156H78V188H46ZM46 156L78 188M78 156L46 188", "#fff1df", 2.500) + box(55, 130, 14, 14, 1, "#ffd978")
      + shape("M296 188V142H372V188Z", "#f4ecdc") + shape("M288 146L308 116H360L380 146Z", "#5b7083") + light(306, 154) + light(346, 154) + box(328, 154, 13, 34, 1, "#a8483f")
      + fence + oval(204, 222, 46, 8, "#2f5a3a", 'opacity=".55"') + at(204, 224, 2.400, storm(1)) + at(150, 104, 1.050, cow, -12) + at(238, 122, 1.150, piano, 9) + at(170, 48, 1.150, chimes, 14) + at(204, 224, 2.400, storm(0))
      + at(102, 82, 1.800, note("#fff6e4"), -8) + at(302, 82, 1.500, note("#ffe07a"), 10) + at(284, 40, 1.300, note("#fff6e4"), -6) + at(56, 74, 1.200, note("#ffe07a"), 8) + at(334, 96, 1.300, lantern) + at(366, 98, 1.300, lantern) + wheat;
  },
  coffee() {
    const pane = (x, w) => box(x, 20, w, 104, 0, "#5b3a2c") + [[8, 50, 24], [34, 34, 30], [66, 56, 22]].filter(([d, , k]) => d + k <= w).map(([d, t, k]) => box(x + d, 20 + t, k, 104 - t, 0, "#3f271e") + box(x + d + 5, 28 + t, 5, 7, 0, "#ffd98a") + box(x + d + 13, 42 + t, 5, 7, 0, "#ffd98a")).join("");
    const rain = Array.from({ length: 26 }, (_, i) => `M${70 + i * 37 % 184} ${24 + i * 23 % 84}l-3 10`).join("");
    const lamp = x => line(`M${x} 0V14`, "#5a2f1a", 2.500) + shape(`M${x - 25} 32C${x - 22} 18 ${x - 10} 13 ${x} 13S${x + 22} 18 ${x + 25} 32Z`, "#b5432f") + oval(x, 32, 25, 4, "#ffe2a0") + shape(`M${x - 25} 33L${x - 52} 150H${x + 52}L${x + 25} 33Z`, "#ffe2a0", 'opacity=".16"');
    const press = box(-30, -14, 60, 14, 3, "#8f4a2a") + box(-26, -20, 52, 7, 2, "#3f271e") + box(8, -96, 24, 78, 5, "#d9a860") + box(24, -96, 8, 78, 4, "#b98444") + box(5, -100, 30, 8, 3, "#f0d9b0") + box(5, -52, 30, 5, 2, "#f0d9b0") + box(-20, -92, 22, 34, 4, "#d9a860") + box(-6, -92, 8, 34, 3, "#b98444") + box(-22, -60, 26, 7, 2, "#f0d9b0") + box(0, -82, 12, 8, 1, "#b98444")
      + line("M-9 -92L-34 -122", "#3f271e", 4.500) + line("M-29 -116L-40 -129", "#b5432f", 9) + line("M-20 -56L-42 -48", "#8a3020", 7) + disc(20, -72, 6.500, "#fff6e4") + line("M20 -72l3 -4", "#b5432f", 1.600) + line("M-9 -53V-40", "#5a2f1a", 2.500);
    return box(0, 0, 400, 236, 0, "#e3bd86") + grain(0, 0, 400, 150, "#c4935c", 10) + box(0, 128, 400, 34, 0, "#8a3020") + grain(0, 128, 400, 34, "#6b2418", 8)
      + box(58, 12, 208, 120, 3, "#a35a34") + pane(66, 92) + pane(166, 92) + line(rain, "#e8d3ae", 1.600, 'opacity=".7"') + box(54, 126, 216, 8, 2, "#b5673c")
      + box(290, 26, 40, 34, 1, "#8f4a2a") + box(294, 30, 32, 26, 0, "#fff1d6") + at(310, 53, .5, coffee) + lamp(112) + lamp(222)
      + box(0, 160, 400, 76, 0, "#a8562f") + box(0, 158, 400, 8, 0, "#d08a55") + grain(0, 168, 400, 68, "#7a3a1e", 8)
      + oval(92, 216, 48, 7, "#4a2214", 'opacity=".45"') + at(90, 216, 2, grinder) + oval(318, 208, 56, 7, "#4a2214", 'opacity=".45"') + at(322, 208, 1.500, press) + oval(204, 219, 56, 8, "#4a2214", 'opacity=".45"') + at(200, 221, 1.800, coffee)
      + at(268, 224, 1.150, beans, 10) + at(148, 226, .8, beans, 70) + at(30, 215, 1.200, cherries, -8);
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

// As many trees in a row as fit, with the rows kept even.
const n = Math.max(1, list.length), across = most => { const rows = Math.ceil(n / most), c = Math.ceil(n / rows); return [c, rows]; };
const [phone, tablet, wide] = [across(3), across(n > 8 ? 5 : n > 6 ? 4 : 6), across(8)];
// On a phone, a last tree that would stand alone gets a neighbor from the row above.
if (phone[1] > 1 && n % phone[0] === 1) $("grove").children[n - 2].insertAdjacentHTML("beforebegin", '<li class="gap" aria-hidden="true"></li>');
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
