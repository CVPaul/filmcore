// Emits film/sets/demo-neon-tubes.pipe. Sculta is Z-up; glTF export is [x, z, -y],
// so the street runs along +Y, the camera sits at low Y, and blade signs face -Y.
import { writeFileSync } from "node:fs";
const f = (n) => Number(n.toFixed(3));
const V = (p) => `(${f(p[0])},${f(p[1])},${f(p[2])})`;
const A = (arr) => `[${arr.map(V).join(", ")}]`;
const L = [];

// Round every corner like a bent glass tube.
function fillet(pts, rad = 0.07, seg = 4) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, pz] = pts[i], [ax, az] = pts[i - 1], [bx, bz] = pts[i + 1];
    const l1 = Math.hypot(ax - px, az - pz), l2 = Math.hypot(bx - px, bz - pz);
    const r = Math.min(rad, l1 * 0.45, l2 * 0.45);
    const p1 = [px + (ax - px) / l1 * r, pz + (az - pz) / l1 * r];
    const p2 = [px + (bx - px) / l2 * r, pz + (bz - pz) / l2 * r];
    for (let k = 0; k <= seg; k++) {
      const t = k / seg, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t;
      out.push([a * p1[0] + b * px + c * p2[0], a * p1[1] + b * pz + c * p2[1]]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
function arcPts(cx, cz, r, a0, a1, n = 40) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * i / n;
    out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
  }
  return out;
}
// A tube lies in the x-z plane of its board, y fixed; y is the side facing -Y.
function tubeLine(name, pts, y, mat, r = 0.009, strength = 3.2, ox = 0, oz = 0) {
  const pts3 = pts.map(([x, z]) => V([x + ox, y, z + oz]));
  L.push(`${name} = tube([${pts3.join(", ")}], r=${r}) | mat("${mat}", color=(0.035,0.04,0.045), metallic=0, roughness=0.16, emissive=${mat === "gas_turquoise" ? "(0.12,0.95,0.85)" : mat === "gas_pink" ? "(1.0,0.24,0.62)" : mat === "gas_red" ? "(1.0,0.22,0.07)" : mat === "gas_blue" ? "(0.15,0.36,1.0)" : mat === "glass_milky" ? "(0.55,0.56,0.60)" : "(0.35,1.0,0.45)"}, emissive_strength=${strength})`);
}
function boardLine(name, cx, cy, cz, w, h, mat, color) {
  L.push(`${name} = box(${w}, 0.12, ${h}) | move(${cx}, ${cy}, ${cz}) | mat("${mat}", color=(${color}), metallic=0, roughness=0.92)`);
}
function support(name, cx, cy, cz, w) {
  L.push(`${name} = box(${w}, 0.075, 0.075) | move(${cx}, ${cy}, ${cz}) | mat("iron", color=(0.055,0.055,0.06), metallic=0.6, roughness=0.55)`);
}

// --- street shell -----------------------------------------------------------
L.push(`# Neon tubes, frame 0. One street, signs lit, glass off. Sculta Z-up.`);
L.push(`sidewalk_l = box(0.8, 46, 0.14) | move(-3.82, 9, 0.07) | mat("wet_paving", color=(0.075,0.08,0.09), metallic=0, roughness=0.35)`);
L.push(`sidewalk_r = box(0.8, 46, 0.14) | move(3.82, 9, 0.07) | mat("wet_paving", color=(0.075,0.08,0.09), metallic=0, roughness=0.35)`);
L.push(`kerb_l = box(0.14, 46, 0.19) | move(-3.45, 9, 0.095) | mat("kerb", color=(0.11,0.11,0.12), metallic=0, roughness=0.5)`);
L.push(`kerb_r = box(0.14, 46, 0.19) | move(3.45, 9, 0.095) | mat("kerb", color=(0.11,0.11,0.12), metallic=0, roughness=0.5)`);
L.push(`wall_l = box(0.7, 46, 10.5) | move(-4.35, 9, 5.25) | mat("plaster", color=(0.145,0.135,0.125), metallic=0, roughness=0.9)`);
L.push(`wall_r = box(0.7, 46, 10.5) | move(4.35, 9, 5.25) | mat("plaster", color=(0.145,0.135,0.125), metallic=0, roughness=0.9)`);
// dark shopfront recesses and shutters give the walls a ground floor
L.push(`_shutter = box(0.09, 2.6, 2.5) | mat("shutter", color=(0.045,0.05,0.055), metallic=0.7, roughness=0.4)`);
L.push(`inst(_shutter, at=[(-3.96, 3.2, 1.3), (-3.96, 12.6, 1.3), (3.96, 7.2, 1.3), (3.96, 18.8, 1.3)], name="shutters")`);
L.push(`_lit_win = box(0.06, 0.9, 1.05) | mat("dim_interior", color=(0.07,0.05,0.035), metallic=0, roughness=0.8, emissive=(0.85,0.42,0.17), emissive_strength=0.03)`);
L.push(`inst(_lit_win, at=[(-3.92, 5.6, 1.55), (3.92, 14.2, 1.5), (-3.92, 20.4, 1.6), (3.92, 2.0, 1.5)], name="windows_warm")`);
L.push(`_dark_win = box(0.05, 1.0, 1.25) | mat("window", color=(0.02,0.022,0.028), metallic=0.2, roughness=0.45)`);
L.push(`winpos = [(-3.95,2.1,5.0),(-3.95,5.2,5.2),(-3.95,8.8,4.9),(-3.95,14.7,5.1),(-3.95,17.9,5.3),(-3.95,22.0,5.0),(3.95,3.4,5.1),(3.95,9.6,5.0),(3.95,13.0,5.2),(3.95,20.3,5.1),(3.95,24.1,4.9)]`);
L.push(`inst(_dark_win, at=winpos, name="windows_dark")`);
L.push(`_ac = box(0.5, 0.72, 0.55) | mat("ac", color=(0.14,0.145,0.15), metallic=0.5, roughness=0.6)`);
L.push(`inst(_ac, at=[(-3.7,6.4,4.4),(3.7,10.8,5.9),(-3.7,16.2,6.4),(3.7,22.0,4.5)], name="ac_units")`);
L.push(`_downpipe = cyl(0.05, 10.2) | mat("pipe", color=(0.08,0.075,0.07), metallic=0.55, roughness=0.45)`);
L.push(`inst(_downpipe, at=[(-3.93,1.1,5.1),(-3.93,10.8,5.1),(3.93,5.7,5.1),(3.93,17.4,5.1),(3.93,25.0,5.1)], name="downpipes")`);
L.push(`_cable = cyl(0.014, 46, axis=y) | mat("cable", color=(0.02,0.02,0.022), metallic=0, roughness=0.7)`);
L.push(`inst(_cable, at=[(-3.8,9,6.4),(3.8,9,6.9),(-1.2,9,7.6),(1.0,9,8.1)], name="cables")`);

L.push(`end_wall = box(9.4, 0.6, 9.5) | move(0, 30.5, 4.75) | mat("plaster", color=(0.145,0.135,0.125), metallic=0, roughness=0.9)`);
L.push(`end_window = box(0.62, 0.05, 0.5) | move(1.15, 30.16, 2.7) | mat("far_lamp", color=(0.06,0.045,0.03), metallic=0, roughness=0.7, emissive=(1.0,0.56,0.26), emissive_strength=0.55)`);

// --- blade sign A: red-orange gas, a sun / eye mark -------------------------
const AY = 8.6, AZ = 3.95, AX = -2.9, AFACE = AY - 0.105;
boardLine("board_a", AX, AY, AZ, 1.9, 2.0, "oxblood", "0.075,0.028,0.032");
tubeLine("sun_ring", arcPts(0, 0, 0.6, 0.35, 6.05, 40), AFACE, "gas_red", 0.0095, 3.4, AX, AZ);
tubeLine("sun_bar", fillet([[-0.82, 0], [0.82, 0]], 0), AFACE, "gas_red", 0.0095, 3.4, AX, AZ);
tubeLine("sun_rays", fillet([[-0.42, 0.76], [-0.42, 0.95], [-0.2, 0.86], [0.0, 1.0], [0.2, 0.86], [0.42, 0.95], [0.42, 0.76]], 0.02), AFACE, "gas_red", 0.0085, 3.1, AX, AZ);
support("bracket_a1", AX, AY + 0.06, AZ + 0.95, 2.25);
support("bracket_a2", AX, AY + 0.06, AZ - 0.95, 2.25);
L.push(`transformer_a = box(0.32, 0.22, 0.42) | move(-3.75, ${AY + 0.02}, ${AZ - 1.3}) | mat("transformer", color=(0.05,0.05,0.055), metallic=0.5, roughness=0.55)`);

// --- blade sign B: the mascot, turquoise, pink eye, milky next pose ---------
const BY = 4.55, BZ = 4.15, BX = 2.95, BFACE = BY - 0.105;
boardLine("board_b", BX, BY, BZ, 1.8, 2.35, "aubergine", "0.06,0.03,0.065");
const cat = fillet([
  [0.30,-0.55],[0.62,-0.45],[0.84,0.00],[0.80,0.40],[0.60,0.62],[0.42,0.70],
  [0.35,0.96],[0.31,1.12],[0.22,1.26],[0.08,1.31],[0.01,1.53],[-0.13,1.36],
  [-0.28,1.56],[-0.43,1.38],[-0.55,1.22],[-0.69,1.10],[-0.62,0.97],[-0.50,0.92],
  [-0.48,0.72],[-0.53,0.50],[-0.53,0.12],[-0.38,0.02],[-0.32,0.46],[-0.10,0.52],
  [0.10,0.50],[0.23,0.40],[0.26,-0.50]
], 0.055);
tubeLine("mascot", cat.map(([u, v]) => [BX + (u - 0.075) * 0.86, BZ + (v - 0.505) * 0.86]), BFACE, "gas_turquoise", 0.0095, 3.6);
const eye = arcPts(BX + (-0.29 - 0.075) * 0.86, BZ + (1.10 - 0.505) * 0.86, 0.055, 0, 6.283, 24);
tubeLine("mascot_eye", eye, BFACE - 0.012, "gas_pink", 0.0075, 3.2);
tubeLine("whisker_hi", fillet([[BX + (-0.58 - 0.075) * 0.86, BZ + (1.04 - 0.505) * 0.86], [BX + (-0.76 - 0.075) * 0.86, BZ + (1.10 - 0.505) * 0.86]], 0), BFACE, "gas_turquoise", 0.005, 1.6);
tubeLine("whisker_lo", fillet([[BX + (-0.58 - 0.075) * 0.86, BZ + (0.98 - 0.505) * 0.86], [BX + (-0.76 - 0.075) * 0.86, BZ + (0.92 - 0.505) * 0.86]], 0), BFACE, "gas_turquoise", 0.005, 1.6);
// the next pose waits in unlit milky glass: the sign switches by lighting tubes
const walk = fillet([
  [0.38,-0.50],[0.58,-0.38],[0.70,0.02],[0.58,0.36],[0.44,0.62],[0.40,0.94],
  [0.24,1.18],[0.05,1.26],[0.00,1.48],[-0.13,1.30],[-0.27,1.44],[-0.38,1.25],
  [-0.52,1.10],[-0.50,0.95],[-0.36,0.88],[-0.34,0.70],[-0.46,0.42],[-0.48,0.18],
  [-0.36,0.08],[-0.28,0.34],[-0.14,0.44],[0.04,0.40],[0.18,0.26],[0.28,-0.28],
  [0.46,-0.48]
], 0.10);
tubeLine("mascot_next", arcPts(BX, BZ - 0.52, 0.34, 2.75, 6.65, 22), BFACE - 0.006, "glass_milky", 0.005, 0.06);
// black painted double-backs and electrode caps
L.push(`return_b = tube([${V([BX + 0.193, BFACE + 0.02, BZ - 0.468])}, ${V([BX + 0.193, BY - 0.01, BZ - 0.468])}, ${V([BX + 0.218, BY - 0.01, BZ - 0.468])}], r=0.007) | mat("black_paint", color=(0.015,0.015,0.018), metallic=0, roughness=0.7)`);
L.push(`_cap_b = cyl(0.021, 0.05, axis=y) | mat("electrode", color=(0.02,0.02,0.022), metallic=0.4, roughness=0.5)`);
L.push(`inst(_cap_b, at=[(${BX + 0.193}, ${BFACE}, ${BZ - 0.468}), (${BX + 0.218}, ${BFACE}, ${BZ - 0.468})], name="electrodes_b")`);
support("bracket_b1", BX, BY + 0.06, BZ + 1.1, 2.1);
support("bracket_b2", BX, BY + 0.06, BZ - 1.1, 2.1);
L.push(`transformer_b = box(0.3, 0.2, 0.4) | move(3.8, ${BY + 0.02}, ${BZ - 1.42}) | mat("transformer", color=(0.05,0.05,0.055), metallic=0.5, roughness=0.55)`);

// --- blade sign C: argon blue, diamond and bars -----------------------------
const CY = 15.4, CZ = 4.35, CX = 2.85, CFACE = CY - 0.095;
boardLine("board_c", CX, CY, CZ, 1.45, 1.55, "navy", "0.025,0.04,0.085");
const dia = fillet([[0.05,-0.62],[0.62,0],[0,0.62],[-0.62,0],[-0.05,-0.62]], 0.05);
tubeLine("diamond", dia.map(([u, v]) => [CX + u, CZ + v]), CFACE, "gas_blue", 0.0085, 3.3);
tubeLine("bars_c", fillet([[CX - 0.2, CZ - 0.33], [CX - 0.2, CZ + 0.33]], 0), CFACE, "gas_blue", 0.0075, 3.0);
tubeLine("bars_c2", fillet([[CX + 0.2, CZ - 0.33], [CX + 0.2, CZ + 0.33]], 0), CFACE, "gas_blue", 0.0075, 3.0);
support("bracket_c", CX, CY + 0.06, CZ + 0.7, 1.7);
L.push(`transformer_c = box(0.28, 0.18, 0.34) | move(3.82, ${CY}, ${CZ - 0.95}) | mat("transformer", color=(0.05,0.05,0.055), metallic=0.5, roughness=0.55)`);

// --- blade sign D: green phosphor fan, far down the street ------------------
const DY = 22.6, DZ = 4.05, DX = -3.0, DFACE = DY - 0.09;
boardLine("board_d", DX, DY, DZ, 1.15, 1.3, "bottle_green", "0.03,0.065,0.05");
tubeLine("fan_d1", arcPts(0, -0.25, 0.5, 0.35, 2.79, 32), DFACE, "gas_green", 0.008, 3.0, DX, DZ);
tubeLine("fan_d2", arcPts(0, -0.25, 0.32, 0.35, 2.79, 32), DFACE, "gas_green", 0.007, 2.7, DX, DZ);
tubeLine("fan_bar", fillet([[-0.72, 0.3], [0.72, 0.3]], 0), DFACE, "gas_green", 0.0075, 2.9, DX, DZ);
support("bracket_d", DX, DY + 0.06, DZ + 0.58, 1.25);


// --- rain: thin lit threads falling through the alley -----------------------
let seed = 7;
const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const drops = [];
for (let i = 0; i < 80; i++) drops.push([(rnd() * 6.8 - 3.4), rnd() * 26 - 2, 0.25 + rnd() * 7.6]);
L.push(`_drop = cyl(0.0022, 0.55) | mat("rain", color=(0.42,0.47,0.56), metallic=0.75, roughness=0.18)`);
L.push(`inst(_drop, at=${A(drops.map(d => [d[0], d[1], d[2]]))}, name="rain_drops")`);

writeFileSync("film/sets/demo-neon-tubes.pipe", L.join("\n") + "\n");
console.log(`${L.length} pipe lines written`);
