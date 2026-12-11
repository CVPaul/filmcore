// Emits film/sets/demo-stained-glass.pipe.
// A dark stone hall, one lancet window, sun behind it. The glass artwork is a flat
// sheet and is painted in web/stage.html; this file is the room that gives it scale,
// a splayed embrasure, iron saddle bars and a flagstone floor to catch the colour.
// Sculta is Z-up: x = width, y = depth (room side is -y), z = height.
import { writeFileSync } from "node:fs";

const f = (n) => Number(n.toFixed(3));
const V = (p) => `(${f(p[0])}, ${f(p[1])}, ${f(p[2])})`;
const A = (a) => `[${a.map(V).join(", ")}]`;
const C = (hex) => {
  const v = parseInt(hex.slice(1), 16);
  return `(${f(((v >> 16) & 255) / 255)}, ${f(((v >> 8) & 255) / 255)}, ${f((v & 255) / 255)})`;
};
const mat = (name, hex, rough = 0.92, metal = 0) =>
  `mat("${name}", color=${C(hex)}, metallic=${metal}, roughness=${rough})`;

let seed = 0x51a1e5;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const rr = (a, b) => a + (b - a) * rnd();

const L = [
  "# Stained-glass window, frame 0. A dark stone hall; the sun is behind the glass.",
  "# Sculta Z-up: pane is thin in y, wall face at y=7.6, camera at y=-4.5.",
  "# Glass artwork lives in web/stage.html (a flat sheet); this file is the room.",
  `floor_base = box(16, 20, 0.30) | align("z","min",-0.305) | ${mat("mortar", "#131110", 0.96)}`,
  `wall_l = box(0.60, 14.4, 9.2) | move(-7.05, 1.2, 4.6) | ${mat("stone_dark", "#272420", 0.94)}`,
  `wall_r = box(0.60, 14.4, 9.2) | move(7.05, 1.2, 4.6) | ${mat("stone_dark", "#272420", 0.94)}`,
  `back_l = box(5.70, 0.80, 9.2) | move(-4.50, 8.00, 4.6) | ${mat("stone_dark", "#272420", 0.94)}`,
  `back_r = box(5.70, 0.80, 9.2) | move(4.50, 8.00, 4.6) | ${mat("stone_dark", "#272420", 0.94)}`,
  `back_t = box(3.30, 0.80, 2.9) | move(0, 8.00, 7.75) | ${mat("stone_dark", "#272420", 0.94)}`,
  `back_b = box(3.30, 0.80, 1.1) | move(0, 8.00, 0.55) | ${mat("stone_dark", "#272420", 0.94)}`,
  "# splayed embrasure: four tilted reveals, lighter stone, opening 3.3 x 5.2",
  `rev_l = box(0.16, 0.86, 5.30) | rot(0, 0, -37.6) | move(-1.90, 7.875, 3.70) | ${mat("embrasure", "#4a453d", 0.90)}`,
  `rev_r = box(0.16, 0.86, 5.30) | rot(0, 0, 37.6) | move(1.90, 7.875, 3.70) | ${mat("embrasure", "#4a453d", 0.90)}`,
  `rev_t = box(4.30, 0.86, 0.16) | rot(-40.3, 0, 0) | move(0, 7.875, 6.575) | ${mat("embrasure", "#4a453d", 0.90)}`,
  `rev_b = box(4.30, 0.86, 0.16) | rot(37.6, 0, 0) | move(0, 7.875, 0.825) | ${mat("embrasure", "#4a453d", 0.90)}`,
  `sill = box(4.10, 0.90, 0.18) | move(0, 7.55, 1.02) | ${mat("sill", "#575146", 0.88)}`,
  "# iron saddle bars: they cross the glass and cut the light into stripes",
  `bar1 = box(3.44, 0.048, 0.048) | move(0, 7.87, 2.20) | ${mat("iron", "#0c0c0e", 0.42, 0.7)}`,
  `bar2 = box(3.44, 0.048, 0.048) | move(0, 7.87, 3.70) | ${mat("iron", "#0c0c0e", 0.42, 0.7)}`,
  `bar3 = box(3.44, 0.048, 0.048) | move(0, 7.87, 5.20) | ${mat("iron", "#0c0c0e", 0.42, 0.7)}`,
  `pane = box(3.30, 0.05, 5.20) | move(0, 8.13, 3.70) | ${mat("glass", "#e8e6da", 0.55)}`,
  "# a dark pier close to the camera frames the right edge",
  `pier = box(1.45, 1.45, 9.2) | move(4.85, 3.90, 4.6) | ${mat("stone_dark", "#211f1c", 0.94)}`,
  `pier_base = box(1.80, 1.80, 0.50) | move(4.85, 3.90, 0.25) | ${mat("stone_dark", "#2c2925", 0.92)}`,
];

// --- ashlar: hand-set blocks on the room faces, joints left as shadow ----------
const ashA = [], ashB = [], ashC = [];
for (let r = 0; r < 14; r++) {
  const z = 0.31 + r * 0.62;
  const off = r % 2 ? 0.62 : 0;
  for (let c = 0; c < 12; c++) {
    const x = -6.4 + off + c * 1.24;
    if (x > 6.45) continue;
    if (Math.abs(x) < 2.55 && z < 7.15 && z > 0.15) continue;
    const k = Math.floor(rnd() * 3);
    (k === 0 ? ashA : k === 1 ? ashB : ashC).push([x, 7.555, z]);
  }
}
const sideA = [], sideB = [], sideR = [];
for (let r = 0; r < 10; r++) {
  const z = 0.31 + r * 0.62;
  const off = r % 2 ? 0.62 : 0;
  for (let c = 0; c < 11; c++) {
    const y = -5.2 + off + c * 1.24;
    if (y > 8.3) continue;
    (c % 2 ? sideA : sideB).push([-6.71, y, z]);
    (c % 2 ? sideB : sideA).push([6.71, y, z]);
  }
}
L.push(`_ash_a = box(1.16, 0.07, 0.56) | ${mat("ashlar_a", "#4b463e", 0.93)}`);
L.push(`_ash_b = box(1.16, 0.07, 0.56) | ${mat("ashlar_b", "#3f3a34", 0.93)}`);
L.push(`_ash_c = box(1.16, 0.07, 0.56) | ${mat("ashlar_c", "#554f46", 0.93)}`);
L.push(`inst(_ash_a, at=${A(ashA)}, name="ashlar_a")`);
L.push(`inst(_ash_b, at=${A(ashB)}, name="ashlar_b")`);
L.push(`inst(_ash_c, at=${A(ashC)}, name="ashlar_c")`);
L.push(`_sash_a = box(0.07, 1.16, 0.56) | ${mat("ashlar_b", "#3f3a34", 0.93)}`);
L.push(`_sash_b = box(0.07, 1.16, 0.56) | ${mat("ashlar_c", "#554f46", 0.93)}`);
L.push(`inst(_sash_a, at=${A(sideA)}, name="side_ashlar_a")`);
L.push(`inst(_sash_b, at=${A(sideB)}, name="side_ashlar_b")`);

// --- flagstones: large, irregular, never running bond --------------------------
const flagA = [], flagB = [], flagC = [];
for (let r = 0; r < 7; r++) {
  for (let c = 0; c < 7; c++) {
    const x = -6.3 + c * 2.15 + rr(-0.05, 0.05);
    const y = -4.8 + r * 1.95 + rr(-0.05, 0.05);
    const k = Math.floor(rnd() * 3);
    (k === 0 ? flagA : k === 1 ? flagB : flagC).push([x, y, 0.035]);
  }
}
const rots = (n) => `[${Array.from({ length: n }, () => `(0, 0, ${f(rr(-2.2, 2.2))})`).join(", ")}]`;
L.push(`_flag_a = box(2.00, 1.80, 0.07) | ${mat("flag_a", "#4d4840", 0.95)}`);
L.push(`_flag_b = box(1.72, 1.52, 0.07) | ${mat("flag_b", "#413d36", 0.95)}`);
L.push(`_flag_c = box(1.42, 1.24, 0.07) | ${mat("flag_c", "#37342f", 0.95)}`);
L.push(`inst(_flag_a, at=${A(flagA)}, rot=${rots(flagA.length)}, name="flagstones_a")`);
L.push(`inst(_flag_b, at=${A(flagB)}, rot=${rots(flagB.length)}, name="flagstones_b")`);
L.push(`inst(_flag_c, at=${A(flagC)}, rot=${rots(flagC.length)}, name="flagstones_c")`);

writeFileSync(new URL("../film/sets/demo-stained-glass.pipe", import.meta.url), `${L.join("\n")}\n`);
console.log(`demo-stained-glass.pipe: ${L.length} lines, ${ashA.length + ashB.length + ashC.length} wall blocks, ${sideA.length + sideB.length} side blocks, ${flagA.length + flagB.length + flagC.length} flagstones`);
