// Generate film/sets/demo-impasto.pipe: a knife-painted harvest field at last light.
// One instanced sheet prototype per colour: hundreds of real paint strokes, a pipe
// you can still read. Sculta is Z-up: the canvas is a wall in XZ, thin in Y, and
// every stroke is a slanted sheet whose ridge stands toward -Y (the camera).
import { writeFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
let seed = 0x51f15e;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const between = (a, b) => a + (b - a) * rnd();
const pick = (xs) => xs[Math.floor(rnd() * xs.length)];
const n = (x) => Number(x.toFixed(3));

// Palette: sRGB, value-planned. Cool sky, warm straw, one saturated viridian subject.
const C = {
  inside: [0.20, 0.13, 0.10],
  under_sky: [0.16, 0.20, 0.32], under_mid: [0.40, 0.40, 0.48],
  under_glow: [0.84, 0.61, 0.40], under_far: [0.58, 0.44, 0.25],
  under_near: [0.28, 0.18, 0.12],
  sky_deep: [0.13, 0.19, 0.36], sky_cobalt: [0.19, 0.29, 0.51],
  sky_blue: [0.30, 0.39, 0.59], sky_peri: [0.45, 0.46, 0.61],
  sky_rose: [0.68, 0.49, 0.48], sky_peach: [0.85, 0.61, 0.44],
  sky_gold: [0.96, 0.74, 0.43], sky_pale: [1.00, 0.88, 0.62],
  sun_cream: [1.00, 0.95, 0.78],
  field_far: [0.74, 0.60, 0.34], field_straw: [0.80, 0.62, 0.28],
  field_ochre: [0.61, 0.41, 0.18], field_sienna: [0.43, 0.26, 0.13],
  field_umber: [0.27, 0.17, 0.10], field_dark: [0.17, 0.11, 0.08],
  field_light: [0.86, 0.70, 0.38], field_shadow: [0.26, 0.16, 0.15],
  hill_violet: [0.31, 0.26, 0.35], hill_olive: [0.35, 0.31, 0.22],
  tree_dark: [0.15, 0.12, 0.12],
  vir_shadow: [0.04, 0.23, 0.20], viridian: [0.07, 0.42, 0.31],
  vir_light: [0.18, 0.58, 0.42], tire: [0.07, 0.07, 0.08],
  glass: [0.38, 0.52, 0.64], rim_gold: [1.00, 0.82, 0.55],
};
const ROUGH = {
  sky_pale: 0.46, sun_cream: 0.42, glass: 0.16, rim_gold: 0.34,
  tire: 0.72, viridian: 0.4, vir_light: 0.4, vir_shadow: 0.44,
};

// Stroke prototype: a flat knife plane, 2 x 1 units, with a low ridge and a
// lifted lip. Ends are barely tapered, so the silhouette is a plane, not a leaf.
const cols = [-1, -0.56, 0, 0.55, 1];
const ends = [0.68, 0.93, 1, 0.94, 0.64];
const rows = [-0.5, -0.18, 0.18, 0.5];
const ridge = [0.02, 0.95, 1, 0.25];
const press = [0.6, 0.92, 1, 0.94, 0.7];
const H = 0.15;
const pts = cols.map((x, i) =>
  rows.map((y, j) => `(${n(x)}, ${n(y * ends[i])}, ${n(H * ridge[j] * press[i])})`),
);
const sheet = `[${pts.map((col) => `[${col.join(", ")}]`).join(", ")}]`;

const G = new Map(); // colour -> instances
function put(color, u, v, len, wid, ang, relief = 1, y = -0.332) {
  if (!G.has(color)) G.set(color, []);
  G.get(color).push({ u, v, len, wid, ang, relief, y });
}
const ats = (g) => g.map((s) => `(${n(s.u)}, ${n(s.y)}, ${n(s.v)})`);
const rots = (g) => g.map((s) => `(0, ${n(s.ang)}, 0)`); // world Y is the canvas normal
const scales = (g) => g.map((s) => `(${n(s.len / 2)}, ${n(s.relief * 1.35)}, ${n(s.wid)})`);

// --- sky: wide calm planes, cool at the top, warm at the horizon ---
const skyBands = [
  [10.35, ["sky_deep", "sky_deep", "sky_cobalt"], 3.3, 1.0],
  [9.55, ["sky_deep", "sky_cobalt", "sky_cobalt", "sky_blue"], 3.4, 1.0],
  [8.75, ["sky_cobalt", "sky_cobalt", "sky_blue", "sky_blue"], 3.5, 0.98],
  [7.95, ["sky_blue", "sky_blue", "sky_cobalt", "sky_peri"], 3.5, 0.96],
  [7.15, ["sky_blue", "sky_peri", "sky_peri", "sky_rose"], 3.4, 0.94],
  [6.35, ["sky_peri", "sky_peri", "sky_rose", "sky_rose"], 3.3, 0.92],
  [5.55, ["sky_rose", "sky_rose", "sky_peach", "sky_peri"], 3.2, 0.9],
  [4.8, ["sky_peach", "sky_peach", "sky_gold", "sky_rose"], 3.1, 0.9],
  [4.1, ["sky_gold", "sky_gold", "sky_pale", "sky_peach"], 2.9, 0.88],
];
for (const [v0, colors, len0, wid0] of skyBands) {
  // A few broad calm planes first: value structure, not texture, carries the sky.
  for (let k = 0; k < 3; k++) {
    put(colors[0], between(-8.4, 8.4), v0 + between(-0.2, 0.2),
      between(4.6, 6.4), between(1.05, 1.35), between(-4, 4), between(0.6, 0.85));
  }
  for (const dv of [-0.31, 0.3]) {
    const len = len0 * between(0.86, 1.14);
    for (let u = -10.6; u < 10.6; u += len * 0.72) {
      const uu = u + between(-0.35, 0.35);
      put(pick(colors), uu, v0 + dv + between(-0.09, 0.09),
        len * between(0.85, 1.2), wid0 * between(0.9, 1.12),
        between(-5, 5), between(0.55, 0.9));
    }
  }
}
for (let i = 0; i < 12; i++) { // a thin, bright horizon line read from across the room
  const u = -10.4 + i * 1.85 + between(-0.4, 0.4);
  put(i % 3 ? "sky_pale" : "sky_gold", u, between(3.58, 3.8),
    between(1.6, 2.5), between(0.16, 0.26), between(-3, 3), between(0.7, 1.0));
}
// sun: one thick round dab of paint, not a cloud; the halo is broken knife strokes
for (let i = 0; i < 4; i++) { // the broken edge of the dab
  const a = (i / 4) * Math.PI * 2 + 0.4;
  put(i % 2 ? "sun_cream" : "sky_pale", 4.32 + Math.cos(a) * 0.56,
    4.55 + Math.sin(a) * 0.56, between(0.28, 0.46), between(0.11, 0.16),
    between(-16, 16), between(0.8, 1.1), -0.68);
}
for (let i = 0; i < 0; i++) { // broken halo
  const a = (i / 14) * Math.PI * 2;
  put("sky_pale", 4.32 + Math.cos(a) * between(0.6, 0.8),
    4.55 + Math.sin(a) * between(0.58, 0.78),
    between(0.34, 0.62), between(0.1, 0.16),
    (a * 180) / Math.PI + 90 + between(-10, 10), between(0.7, 1.0), -0.66);
}

// --- horizon: a low violet hill; the field is the only story here ---
for (let i = 0; i < 34; i++) {
  put(i % 3 ? "hill_violet" : "hill_olive", between(-9.8, 9.8), between(3.3, 3.52),
    between(0.6, 1.25), between(0.16, 0.26), between(-3, 3), between(0.6, 0.9));
}

// --- field: rows that grow and fan toward the viewer ---
const fieldRows = [3.18, 2.92, 2.66, 2.4, 2.14, 1.88, 1.6, 1.3, 1.0, 0.68, 0.34];
const bands = [
  [0.15, ["field_far", "field_far", "field_straw", "field_ochre"]],
  [0.35, ["field_straw", "field_straw", "field_ochre", "field_far"]],
  [0.60, ["field_ochre", "field_ochre", "field_sienna", "field_straw"]],
  [0.80, ["field_sienna", "field_sienna", "field_ochre", "field_umber"]],
  [1.01, ["field_umber", "field_sienna", "field_dark", "field_sienna"]],
];
fieldRows.forEach((v, r) => {
  const t = 1 - v / 3.45;
  const len = (1.0 + t * 2.6) * between(0.94, 1.06);
  const wid = 0.32 + t * 0.22;
  const row = bands.find(([lim]) => t < lim)[1];
  const base = pick(row);
  const highlight = [2, 5, 8].includes(r) && t > 0.18;
  for (let u = -10.8; u < 10.8; u += len * 0.55) {
    const uu = u + between(-0.2, 0.2);
    const color = highlight
      ? (rnd() < 0.62 ? "field_light" : (rnd() < 0.5 ? "field_straw" : "field_ochre"))
      : (rnd() < 0.82 ? base : pick(row));
    const fan = ((uu - 1.2) / 9.6) * 3.5;
    put(color, uu, v + between(-0.06, 0.06), len * between(0.9, 1.1),
      wid * between(0.94, 1.08), fan + between(-3, 3), between(0.32, 0.58));
  }
  // a second, shorter pass sits in the seam between rows: paint, not tiles
  if (t > 0.12) {
    for (let u = -10.4 + len * 0.28; u < 10.4; u += len * 0.58) {
      put(base, u + between(-0.2, 0.2), v + 0.15 + between(-0.03, 0.03),
        len * between(0.55, 0.8), wid * between(0.9, 1.02),
        between(-3, 3), between(0.3, 0.55));
    }
  }
});
// a flat pool of shadow under the machine: ground contact, not speed lines
for (let i = 0; i < 6; i++) {
  put(i % 2 ? "field_shadow" : "field_umber", between(-4.4, -0.8), between(1.32, 1.68),
    between(1.1, 1.8), between(0.3, 0.46), between(-6, 2), between(0.2, 0.35));
}

// --- the one viridian tractor: clean, hard-edged slabs, no ragged run-out ---
const lines = [];
const piece = (body, name, color, rough = 0.45) =>
  lines.push(`${name} = ${body} | mat("${name}", color=(${C[color].join(", ")}), metallic=0, roughness=${rough})`);
lines.push("# Impasto: harvest field at last light, one viridian tractor.");
lines.push("# Generated by scripts/gen-impasto.mjs. Sculta is Z-up; the canvas is XZ, thin in Y.");
lines.push(`board = box(19.6, 0.6, 11.2) | move(0, 0, 5.4) | mat("underpainting", color=(${C.inside.join(", ")}), metallic=0, roughness=0.92)`);
const uband = (name, color, z0, z1) =>
  lines.push(`${name} = box(19.6, 0.02, ${n(z1 - z0)}) | move(0, -0.312, ${n((z0 + z1) / 2)}) | mat("${name}", color=(${C[color].join(", ")}), metallic=0, roughness=0.9)`);
uband("under_sky", "under_sky", 7.0, 11.2);
uband("under_mid", "under_mid", 4.9, 7.5);
uband("under_glow", "under_glow", 3.0, 4.9);
uband("under_far", "under_far", 2.6, 3.8);
uband("under_near", "under_near", 0.0, 2.7);
lines.push(`sun_ring = cyl(0.66, 0.12) | rot(90, 0, 0) | move(4.32, -0.70, 4.55) | mat("sun_ring", color=(0.96, 0.74, 0.43), metallic=0, roughness=0.5)`);
lines.push(`sun = cyl(0.5, 0.22) | rot(90, 0, 0) | move(4.32, -0.72, 4.55) | mat("sun", color=(${C.sun_cream.join(", ")}), metallic=0, roughness=0.52, emissive=(${C.sun_cream.join(", ")}), emissive_strength=0.12)`);
// Three knife dabs laid over the disc, so the sun is paint, not a coin.
for (let i = 0; i < 3; i++) put(i % 2 ? "sun_cream" : "sky_pale", 4.32 + between(-0.2, 0.2), 4.55 + between(-0.2, 0.2), between(0.36, 0.58), between(0.2, 0.32), between(-12, 12), 0.9, -0.8);

for (const [color, g] of G) {
  const rough = ROUGH[color] ?? 0.42;
  lines.push(`inst(sheet(${sheet}, t=0.022) | rot(90, 0, 0) | mat("paint_${color}", color=(${C[color].join(", ")}), metallic=0, roughness=${rough}), at=[${ats(g).join(", ")}], rot=[${rots(g).join(", ")}], scale=[${scales(g).join(", ")}], name="paint_${color}", group="paint/${color}")`);
}

// tractor: side silhouette, built as thick paint slabs, y in front of the strokes
const Y = -0.62;
piece(`box(2.9, 0.34, 0.5) | move(-2.35, ${Y}, 2.5)`, "tractor_chassis", "vir_shadow");
piece(`box(1.15, 0.36, 0.55) | move(-3.2, ${Y}, 2.85)`, "tractor_hood", "viridian");
piece(`box(1.0, 0.4, 0.05) | move(-3.2, ${Y}, 3.145)`, "tractor_hood_lip", "vir_light", 0.4);
piece(`box(1.05, 0.36, 0.95) | move(-2.25, ${Y}, 3.55)`, "tractor_cab", "vir_shadow");
piece(`box(0.36, 0.06, 0.55) | move(-2.47, -0.82, 3.6)`, "tractor_glass_l", "glass", 0.2);
piece(`box(0.36, 0.06, 0.55) | move(-2.02, -0.82, 3.6)`, "tractor_glass_r", "glass", 0.2);
piece(`box(0.09, 0.08, 0.62) | move(-2.245, -0.83, 3.6)`, "tractor_mullion", "viridian");
piece(`box(1.22, 0.42, 0.12) | move(-2.25, ${Y}, 4.08)`, "tractor_roof", "viridian");
piece(`box(1.1, 0.44, 0.03) | move(-2.25, ${Y}, 4.155)`, "tractor_roof_lip", "vir_light", 0.4);
piece(`box(1.5, 0.1, 0.14) | move(-1.4, -0.8, 2.9)`, "tractor_fender", "vir_light", 0.4);
piece(`box(0.08, 0.08, 0.72) | move(-2.86, -0.86, 3.36)`, "tractor_exhaust", "tire", 0.6);
piece(`box(0.12, 0.1, 0.05) | move(-2.86, -0.86, 3.74)`, "tractor_exhaust_tip", "rim_gold", 0.35);
lines.push(`tractor_wheel_r = cyl(0.64, 0.36) | rot(90, 0, 0) | move(-1.35, ${Y}, 2.16) | mat("tractor_wheel_r", color=(${C.tire.join(", ")}), metallic=0, roughness=0.72)`);
lines.push(`tractor_hub_r = cyl(0.27, 0.4) | rot(90, 0, 0) | move(-1.35, ${Y}, 2.16) | mat("tractor_hub_r", color=(${C.vir_light.join(", ")}), metallic=0, roughness=0.4)`);
lines.push(`tractor_wheel_f = cyl(0.42, 0.32) | rot(90, 0, 0) | move(-3.72, ${Y}, 2.0) | mat("tractor_wheel_f", color=(${C.tire.join(", ")}), metallic=0, roughness=0.72)`);
lines.push(`tractor_hub_f = cyl(0.16, 0.36) | rot(90, 0, 0) | move(-3.72, ${Y}, 2.0) | mat("tractor_hub_f", color=(${C.vir_light.join(", ")}), metallic=0, roughness=0.4)`);
// last light catching the hard top edges of the machine
for (let i = 0; i < 4; i++) put("rim_gold", -3.62 + i * 0.34, 3.17, 0.46, 0.055, between(-2, 2), 0.8, -0.845);
for (let i = 0; i < 4; i++) put("rim_gold", -2.62 + i * 0.34, 4.16, 0.44, 0.05, between(-2, 2), 0.8, -0.85);
for (let i = 0; i < 3; i++) put("rim_gold", -1.7, 3.3 + i * 0.2, 0.38, 0.06, 90, 0.8, -0.845);
const rim = G.get("rim_gold");
lines.push(`inst(sheet(${sheet}, t=0.018) | rot(90, 0, 0) | mat("paint_rim_gold", color=(${C.rim_gold.join(", ")}), metallic=0, roughness=0.34), at=[${ats(rim).join(", ")}], rot=[${rots(rim).join(", ")}], scale=[${scales(rim).join(", ")}], name="paint_rim_gold", group="paint/glint")`);

await writeFile(join(ROOT, "film", "sets", "demo-impasto.pipe"), `${lines.join("\n")}\n`, "utf-8");
console.log(`demo-impasto.pipe: ${lines.length} lines, ${[...G.values()].reduce((a, g) => a + g.length, 0)} strokes, ${G.size} colour groups`);
