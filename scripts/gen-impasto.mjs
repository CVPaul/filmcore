// Generate film/sets/demo-impasto.pipe: a knife-painted harvest field at last light.
// One instanced knife sheet per colour. Sculta is Z-up: the canvas is the X-Z plane,
// thin in Y, with the paint ridge standing toward -Y (the camera side).
import { writeFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
let seed = 0x1a2b3c;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const between = (a, b) => a + (b - a) * rnd();
const pick = (xs) => xs[Math.floor(rnd() * xs.length)];
const n = (x) => Number(x.toFixed(3));

// Palette, value-planned: cool sky, warm straw, one saturated viridian subject.
const C = {
  board: [0.16, 0.11, 0.09],
  under_hi: [0.24, 0.26, 0.40], under_lo: [0.62, 0.47, 0.40], under_field: [0.52, 0.38, 0.20], under_near: [0.24, 0.16, 0.11],
  sky_deep: [0.10, 0.15, 0.30], sky_cobalt: [0.15, 0.24, 0.44],
  sky_blue: [0.25, 0.35, 0.55], sky_peri: [0.42, 0.44, 0.60],
  sky_rose: [0.68, 0.48, 0.47], sky_peach: [0.88, 0.60, 0.42],
  sky_gold: [0.97, 0.74, 0.40], sky_pale: [1.00, 0.90, 0.66],
  sun_cream: [1.00, 0.96, 0.80],
  field_far: [0.78, 0.64, 0.36], field_straw: [0.83, 0.64, 0.30],
  field_light: [0.93, 0.78, 0.46], field_ochre: [0.68, 0.45, 0.19],
  field_sienna: [0.48, 0.28, 0.13], field_umber: [0.30, 0.18, 0.11],
  field_dark: [0.18, 0.11, 0.08], field_shadow: [0.24, 0.15, 0.16],
  hill_violet: [0.30, 0.24, 0.34], hill_olive: [0.34, 0.30, 0.20],
  tree_dark: [0.12, 0.10, 0.11],
  vir_shadow: [0.03, 0.17, 0.16], viridian: [0.06, 0.36, 0.28],
  vir_light: [0.16, 0.52, 0.40], tire: [0.06, 0.06, 0.07],
  glass: [0.42, 0.55, 0.66], rim_gold: [1.00, 0.84, 0.58],
  headlight: [1.00, 0.94, 0.74],
};
const ROUGH = {
  sky_pale: 0.38, sun_cream: 0.4, rim_gold: 0.3, glass: 0.14,
  tire: 0.66, viridian: 0.36, vir_light: 0.34, vir_shadow: 0.4,
  headlight: 0.3, field_shadow: 0.5,
};

// Knife stroke: a flat plane with one crease. Long edges taper and are cut
// diagonally; `flat()` keeps facets so the blade plane reads as a plane.
const cols = [-1, -0.55, 0.35, 1];
const ends = [0.78, 1, 1, 0.82];
const shifts = [-0.09, 0, 0, 0.08];
const zmul = [0.42, 1, 1, 0.5];
const rows = [-0.5, -0.18, 0.12, 0.5];
const zprof = [0.015, 0.135, 0.14, 0.04];
const sheet = `[${cols.map((x, i) =>
  `[${rows.map((y, j) => `(${n(x)}, ${n(y * ends[i] + shifts[i])}, ${n(zprof[j] * zmul[i])})`).join(", ")}]`,
).join(", ")}]`;

const G = new Map(); // colour -> strokes
function put(color, u, v, len, wid, ang, relief = 1, depth = 0) {
  if (!G.has(color)) G.set(color, []);
  G.get(color).push({ u, v, len, wid, ang, relief, y: -0.34 - depth });
}
const ats = (g) => g.map((s) => `(${n(s.u)}, ${n(s.y)}, ${n(s.v)})`);
const rots = (g) => g.map((s) => `(0, ${n(s.ang)}, 0)`); // in-plane turn about the canvas normal
const scales = (g) => g.map((s) => `(${n(s.len / 2)}, ${n(s.relief * 0.85)}, ${n(s.wid)})`);

// --- sky: nine calm bands, big planes first, broken colour on top ---
const skyBands = [
  [10.45, ["sky_deep", "sky_deep", "sky_cobalt"], 6.6, 1.35],
  [9.65, ["sky_deep", "sky_cobalt", "sky_cobalt", "sky_blue"], 6.4, 1.3],
  [8.85, ["sky_cobalt", "sky_cobalt", "sky_blue", "sky_blue"], 6.2, 1.25],
  [8.05, ["sky_blue", "sky_blue", "sky_cobalt", "sky_peri"], 6.0, 1.2],
  [7.25, ["sky_blue", "sky_peri", "sky_peri", "sky_rose"], 5.8, 1.15],
  [6.45, ["sky_peri", "sky_peri", "sky_rose", "sky_rose"], 5.6, 1.1],
  [5.65, ["sky_rose", "sky_rose", "sky_peach", "sky_peri"], 5.4, 1.05],
  [4.85, ["sky_peach", "sky_peach", "sky_gold", "sky_rose"], 5.2, 1.0],
  [4.05, ["sky_gold", "sky_gold", "sky_pale", "sky_peach"], 5.0, 0.95],
];
for (const [v0, colors, len0, wid0] of skyBands) {
  for (let k = 0; k < 4; k++) {
    put(colors[k % colors.length], between(-8.8, 8.8), v0 + between(-0.1, 0.1),
      len0 * between(0.92, 1.08), wid0 * between(1.1, 1.45), between(-3.5, 3.5), between(0.5, 0.72));
  }
  for (let u = -9.75; u < 9.8; u += 3.8) {
    put(rnd() < 0.72 ? colors[0] : pick(colors), u + between(-0.5, 0.5), v0 + between(-0.32, 0.32),
      len0 * between(0.55, 0.8), wid0 * between(0.85, 1.1), between(-5, 5), between(0.45, 0.72));
  }
}
for (let i = 0; i < 13; i++) { // the thin, bright line where the land meets the sky
  put(i % 3 ? "sky_pale" : "sky_gold", -9.4 + i * 1.55 + between(-0.3, 0.3),
    between(3.66, 3.82), between(1.5, 2.4), between(0.15, 0.24), between(-3, 3), between(0.7, 1.0));
}

// --- sun: broken cream dabs, no coin, with a halo of short tangential knives ---
const SX = 4.3, SV = 4.02;

// --- horizon: a dark violet band and two low tree masses, the value hinge ---
for (let i = 0; i < 30; i++) {
  put(i % 3 ? "hill_violet" : "hill_olive", between(-9.6, 9.6), between(3.4, 3.6),
    between(0.8, 1.5), between(0.16, 0.26), between(-3, 3), between(0.55, 0.85));
}
for (const [bx, bw] of [[-8.6, 1.5], [-6.9, 1.0], [8.3, 1.8]]) {
  for (let i = 0; i < 5; i++) {
    put("tree_dark", bx + between(-bw / 2, bw / 2), between(3.5, 3.5 + bw * 0.55),
      between(0.28, 0.5), between(0.3, 0.46), between(-8, 8), between(0.5, 0.8));
  }
}

// --- field: rows that fan toward the viewer; value darkens as it comes forward ---
const rowsV = [3.18, 2.92, 2.64, 2.34, 2.04, 1.74, 1.42, 1.08, 0.72, 0.36];
const rowCols = [
  ["field_far", "field_far", "field_straw"],
  ["field_straw", "field_far", "field_straw", "field_ochre"],
  ["field_straw", "field_straw", "field_light", "field_ochre"],
  ["field_ochre", "field_straw", "field_ochre", "field_sienna"],
  ["field_ochre", "field_ochre", "field_light", "field_sienna"],
  ["field_sienna", "field_ochre", "field_sienna", "field_straw"],
  ["field_sienna", "field_sienna", "field_umber", "field_ochre"],
  ["field_umber", "field_sienna", "field_umber", "field_dark"],
  ["field_umber", "field_umber", "field_dark", "field_sienna"],
  ["field_dark", "field_umber", "field_dark", "field_umber"],
];
rowsV.forEach((v, r) => {
  const t = 1 - v / 3.4;
  const len = 1.5 + t * 1.65;
  const wid = 0.30 + t * 0.28;
  const colsHere = rowCols[r];
  const lit = r === 2 || r === 4;
  for (let u = -10.9; u < 10.9; u += len * 0.58) {
    const uu = u + between(-0.22, 0.22);
    const color = lit && rnd() < 0.3 ? "field_light" : (rnd() < 0.72 ? colsHere[0] : pick(colsHere));
    const fan = (Math.atan2(uu - 0.8, 9.5) * 180) / Math.PI * 0.28;
    put(color, uu, v + between(-0.05, 0.05), len * between(0.88, 1.12),
      wid * between(0.92, 1.08), fan + between(-3.5, 3.5), between(0.28, 0.52));
  }
  if (t > 0.35) { // a short second pass in the seam: paint, not tiles
    for (let u = -10.2 + len * 0.3; u < 10.2; u += len * 0.62) {
      put(colsHere[2], u + between(-0.22, 0.22), v + 0.16 + between(-0.03, 0.03),
        len * between(0.45, 0.7), wid * between(0.85, 0.98),
        between(-4, 4), between(0.26, 0.45));
    }
  }
});
// ground contact under the machine: a flat pool of shadow, not speed lines
for (let i = 0; i < 9; i++) {
  put(i % 2 ? "field_shadow" : "field_umber", between(-4.5, -0.7),
    between(1.28, 1.62), between(1.1, 1.9), between(0.3, 0.46), between(-7, 1), between(0.2, 0.34));
}

// --- type: the one viridian tractor, clean hard slabs, warm rim on top edges ---
const lines = [];
const Y = -0.62;
const piece = (body, name, color, rough = 0.36) =>
  lines.push(`${name} = ${body} | mat("${name}", color=(${C[color].join(", ")}), metallic=0, roughness=${rough})`);
lines.push("# Impasto: harvest field at last light, one viridian tractor.");
lines.push("# Generated by scripts/gen-impasto.mjs. Sculta is Z-up; the canvas is the X-Z plane, thin in Y.");
lines.push(`board = box(19.6, 0.6, 11.2) | move(0, 0, 5.4) | mat("underpainting", color=(${C.board.join(", ")}), metallic=0, roughness=0.9)`);
const uband = (name, color, v0, v1) =>
  lines.push(`${name} = box(19.6, 0.02, ${n(v1 - v0)}) | move(0, -0.312, ${n((v0 + v1) / 2)}) | mat("${name}", color=(${C[color].join(", ")}), metallic=0, roughness=0.85)`);
uband("under_hi", "under_hi", 6.6, 11.2);
uband("under_lo", "under_lo", 3.5, 6.8);
uband("under_field", "under_field", 1.6, 3.7);
uband("under_near", "under_near", 0.0, 1.7);
for (let i = 0; i < 0; i++) {}

piece(`box(2.9, 0.34, 0.5) | move(-2.35, ${Y}, 2.5)`, "tractor_chassis", "vir_shadow", 0.4);
piece(`box(1.15, 0.36, 0.55) | move(-3.2, ${Y}, 2.85)`, "tractor_hood", "viridian");
piece(`box(1.0, 0.4, 0.05) | move(-3.2, ${Y}, 3.145)`, "tractor_hood_lip", "vir_light", 0.34);
piece(`box(1.05, 0.36, 0.95) | move(-2.25, ${Y}, 3.55)`, "tractor_cab", "vir_shadow", 0.4);
piece(`box(0.36, 0.06, 0.55) | move(-2.47, -0.82, 3.6)`, "tractor_glass_l", "glass", 0.14);
piece(`box(0.36, 0.06, 0.55) | move(-2.02, -0.82, 3.6)`, "tractor_glass_r", "glass", 0.14);
piece(`box(0.09, 0.08, 0.62) | move(-2.245, -0.83, 3.6)`, "tractor_mullion", "viridian");
piece(`box(1.22, 0.42, 0.12) | move(-2.25, ${Y}, 4.08)`, "tractor_roof", "viridian");
piece(`box(1.1, 0.44, 0.03) | move(-2.25, ${Y}, 4.155)`, "tractor_roof_lip", "vir_light", 0.34);
piece(`box(1.5, 0.1, 0.14) | move(-1.4, -0.8, 2.9)`, "tractor_fender", "vir_light", 0.34);
piece(`box(0.08, 0.08, 0.72) | move(-2.86, -0.86, 3.36)`, "tractor_exhaust", "tire", 0.62);
piece(`box(0.12, 0.1, 0.05) | move(-2.86, -0.86, 3.74)`, "tractor_exhaust_tip", "rim_gold", 0.32);
piece(`box(0.16, 0.07, 0.14) | move(-3.80, -0.72, 2.78)`, "tractor_lamp", "headlight", 0.28);
lines.push(`tractor_wheel_r = cyl(0.64, 0.36) | rot(90, 0, 0) | move(-1.35, ${Y}, 2.16) | mat("tractor_wheel_r", color=(${C.tire.join(", ")}), metallic=0, roughness=0.66)`);
lines.push(`tractor_hub_r = cyl(0.27, 0.4) | rot(90, 0, 0) | move(-1.35, ${Y}, 2.16) | mat("tractor_hub_r", color=(${C.vir_light.join(", ")}), metallic=0, roughness=0.34)`);
lines.push(`tractor_wheel_f = cyl(0.42, 0.32) | rot(90, 0, 0) | move(-3.72, ${Y}, 2.0) | mat("tractor_wheel_f", color=(${C.tire.join(", ")}), metallic=0, roughness=0.66)`);
lines.push(`tractor_hub_f = cyl(0.16, 0.36) | rot(90, 0, 0) | move(-3.72, ${Y}, 2.0) | mat("tractor_hub_f", color=(${C.vir_light.join(", ")}), metallic=0, roughness=0.34)`);
// last light catching the hard top edges: gold knives laid on the machine
for (let i = 0; i < 4; i++) put("rim_gold", -3.62 + i * 0.34, 3.17, 0.46, 0.055, between(-2, 2), 0.8, 0.51);
for (let i = 0; i < 4; i++) put("rim_gold", -2.62 + i * 0.34, 4.16, 0.44, 0.05, between(-2, 2), 0.8, 0.515);
for (let i = 0; i < 3; i++) put("rim_gold", -1.72, 3.3 + i * 0.2, 0.38, 0.06, 90, 0.8, 0.51);

lines.push(`sun = cyl(0.62, 0.16) | rot(90, 0, 0) | move(${SX}, -0.70, ${SV}) | mat("sun", color=(1, 0.86, 0.55), metallic=0, roughness=0.52, emissive=(1, 0.7, 0.35), emissive_strength=0.12)`);
for (const [color, g] of G) {
  const rough = ROUGH[color] ?? 0.33;
  lines.push(`inst(sheet(${sheet}, t=0.02) | rot(90, 0, 0) | flat() | mat("paint_${color}", color=(${C[color].join(", ")}), metallic=0, roughness=${rough}), at=[${ats(g).join(", ")}], rot=[${rots(g).join(", ")}], scale=[${scales(g).join(", ")}], name="paint_${color}", group="paint/${color}")`);
}

await writeFile(join(ROOT, "film", "sets", "demo-impasto.pipe"), `${lines.join("\n")}\n`, "utf-8");
console.log(`demo-impasto.pipe: ${lines.length} lines, ${[...G.values()].reduce((a, g) => a + g.length, 0)} strokes, ${G.size} colour groups`);
