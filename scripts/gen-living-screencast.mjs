// Emits film/sets/demo-living-screencast.pipe: the physical counterpart of frame 0
// of the Mascot Screencast. The picture is a screen recording drawn 1:1 in
// web/stage.html (Canvas2D); this set declares the monitor and the app's real
// surfaces at true size, plus the mascot as an actual square-pixel grid.
// Sculta is Z-up: x across, z up, y out of the screen. 1280 px = 60 cm, 720 px = 33.75 cm.
import { writeFileSync } from "node:fs";
const n = (x) => Number(x.toFixed(3));
const V = (p) => `(${n(p[0])}, ${n(p[1])}, ${n(p[2])})`;
const N = (a) => `[${a.map(V).join(", ")}]`;
const C = (hex) => { const v = parseInt(hex.slice(1), 16); return `(${n(((v >> 16) & 255) / 255)}, ${n(((v >> 8) & 255) / 255)}, ${n((v & 255) / 255)})`; };
const mat = (name, hex, rough = 0.9) => `mat("${name}", color=${C(hex)}, metallic=0.0, roughness=${rough})`;

// The same 16x14 mask the stage draws at 5 px per cell. One character, one cube.
const MASK = [
  "................",
  ".....LLLLLL...PP",
  "...LLLLLLLLLL.PP",
  "..LLLLLLLLLLLLYY",
  "..LLWWWLLWWWLLYY",
  "..LLWKWLLWKWLLYY",
  "..LLLLLLLLLLLLYY",
  "..LLLDDDDDDLLLYY",
  "..LLLLLLLLLLLLYY",
  "...LLLLLLLLLL.TT",
  "....LL....LL..TT",
  "....FF....FF....",
  "................",
  "................",
];
const COLORS = { L: "#B7F04A", D: "#7FB52F", F: "#7FB52F", W: "#FFFFFF", K: "#12200A", Y: "#FFD166", P: "#FF8FA3", T: "#3A2A18" };
const CELL = 60 / 1280 * 5;                 // 5 screen px in centimetres
const X0 = (790 - 640) / 1280 * 60;         // mascot left, from its screen x
const Z0 = (656 - 340) / 720 * 33.75;       // feet on the top edge of the added line
const Y = -0.58;                            // in front of the window and its UI slabs

const groups = {};
for (let r = 0; r < MASK.length; r++) {
  for (let c = 0; c < MASK[r].length; c++) {
    const k = MASK[r][c];
    if (k === ".") continue;
    (groups[k] ??= []).push([X0 + c * CELL + CELL / 2, Y, Z0 + (MASK.length - 1 - r) * CELL]);
  }
}

const L = [
  "# Mascot Screencast, frame 0. The picture is a screen recording of a test runner,",
  "# drawn 1:1 in web/stage.html with Canvas2D. This set declares the same monitor",
  "# at true size (Z-up: x across, z up, y out of the screen), the floating window,",
  "# its UI surfaces, and the mascot as a real 16x14 square-pixel grid.",
  "# 1280 px -> 60 cm, 720 px -> 33.75 cm; window at screen 96..1184 x 64..656.",
  `screen = box(60, 0.6, 33.75) | align("z","min",0) | ${mat("bezel", "#0B0E13")}`,
  `glass = box(60, 0.08, 33.75) | align("z","min",0) | move(0, -0.34, 0) | ${mat("glass", "#0E141C", 0.7)}`,
  `window = box(51, 0.12, 27.75) | align("z","min",3.0) | move(0, -0.42, 0) | ${mat("window", "#161A20", 0.8)}`,
  `titlebar = box(51, 0.05, 1.875) | align("z","min",28.875) | move(0, -0.505, 0) | ${mat("titlebar", "#22272E", 0.8)}`,
  `sidebar = box(9.844, 0.04, 16.5) | align("z","min",12.375) | move(-20.578, -0.52, 0) | ${mat("sidebar", "#1B2027", 0.85)}`,
  `editor = box(41.156, 0.04, 16.5) | align("z","min",12.375) | move(4.922, -0.52, 0) | ${mat("editor", "#161A20", 0.85)}`,
  `terminal = box(51, 0.04, 8.25) | align("z","min",4.125) | move(0, -0.52, 0) | ${mat("terminal", "#0E1217", 0.85)}`,
  `status = box(51, 0.04, 1.125) | align("z","min",3.0) | move(0, -0.52, 0) | ${mat("status", "#1B2733", 0.85)}`,
  "# The mascot: one 0.234 cm cube per lit screen pixel, snapped to its half-pixel grid.",
];
for (const k of Object.keys(COLORS)) {
  if (!groups[k]) continue;
  L.push(`inst(box(${n(CELL)}, 0.04, ${n(CELL)}) | align("z","min",0) | ${mat("mascot_" + k, COLORS[k], 0.8)}, at=${N(groups[k])}, name="mascot_${k}")`);
}
writeFileSync("film/sets/demo-living-screencast.pipe", L.join("\n") + "\n");
console.log(`wrote film/sets/demo-living-screencast.pipe (${L.length} lines, ${Object.keys(groups).length} mascot colour groups)`);
