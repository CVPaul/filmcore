// Emits film/sets/demo-memphis-diorama.pipe: a tabletop Memphis town. Z-up.
import { writeFileSync } from "node:fs";
const n = (x) => Number(x.toFixed(3));
const V = (p) => `(${n(p[0])}, ${n(p[1])}, ${n(p[2])})`;
const N = (a) => `[${a.map(V).join(", ")}]`;
const P2 = (p) => `(${n(p[0])}, ${n(p[1])})`;
const C = (hex) => {
  const v = parseInt(hex.slice(1), 16);
  return `(${n(((v >> 16) & 255) / 255)}, ${n(((v >> 8) & 255) / 255)}, ${n((v & 255) / 255)})`;
};
const mat = (name, hex) => `mat("${name}", color=${C(hex)}, metallic=0.0, roughness=1.0)`;
const INK = "#25214A", CREAM = "#FFF1D8", CORAL = "#E8563F", COBALT = "#2B54B8";
const MUSTARD = "#F2B23E", GREEN = "#4E9B52", MINT = "#9FD6BE", PINK = "#F2A2B4";
const LILAC = "#B49BDA", TERRA = "#C97B4A", TRUNK = "#A9713E";
const L = [];
const push = (s) => L.push(s);

push(`plinth = box(21, 15, 0.9, at=(0, 0, 0.45)) | bevel(vertical, 0.9, 4) | ${mat("plinth_terra", TERRA)}`);
push(`ground = box(20.2, 14.2, 0.16, at=(0, 0, 0.94)) | ${mat("ground_cream", CREAM)}`);
push(`backfield = box(19.8, 2.2, 0.08, at=(0, 6.0, 1.02)) | ${mat("field_green_stripe", GREEN)}`);
push(`leftfield = box(6.8, 2.0, 0.08, at=(-6.6, -5.2, 1.02)) | ${mat("field_mustard_dot", MUSTARD)}`);
push(`rightfield = box(6.8, 2.0, 0.08, at=(6.6, -5.2, 1.02)) | ${mat("field_pink_zig", PINK)}`);
push(`plaza = cyl(2.0, 0.08, at=(0.2, -4.4, 1.04)) | ${mat("plaza_mustard", MUSTARD)}`);
push(`road = box(20.0, 1.5, 0.08, at=(0, -1.8, 1.02)) | ${mat("road_lilac_road", LILAC)}`);

// River: a wavy band across the back, with a sand bank under it.
const top = [], bot = [];
for (let i = 0; i <= 40; i++) {
  const x = -10 + (20 * i) / 40, y = -6.95 + 0.16 * Math.sin(x * 0.45);
  top.push([x, y + 0.38]); bot.push([x, y - 0.38]);
}
const bankTop = top.map((p) => [p[0], p[1] + 0.17]);
const bankBot = bot.map((p) => [p[0], p[1] - 0.17]);
const poly = (a, b) => `${[...a, ...b.slice().reverse()].map(P2).join(", ")}`;
push(`bank = extrude2d([${poly(bankTop, bankBot)}], 0.96, 1.03) | ${mat("bank_sand", CREAM)}`);
push(`river = extrude2d([${poly(top, bot)}], 1.02, 1.09) | ${mat("river_blue_wave", COBALT)}`);

// Eight houses on a 3.0 x 2.4 footprint, one color+height per batch.
const houses = [
  { x: -7.6, y: 3.0, h: 2.4, wall: "coral", roof: "pink" },
  { x: -4.2, y: 3.0, h: 3.1, wall: "mustard", roof: "cobalt" },
  { x: 5.8, y: 3.0, h: 2.8, wall: "cobalt", roof: "pink" },
  { x: 8.6, y: 3.0, h: 3.0, wall: "lilac", roof: "pink" },
  { x: -7.8, y: -4.7, h: 2.8, wall: "cobalt", roof: "pink" },
  { x: -4.4, y: -4.7, h: 2.4, wall: "mint", roof: "cobalt" },
  { x: 4.6, y: -4.7, h: 2.4, wall: "coral", roof: "pink" },
  { x: 7.8, y: -4.7, h: 3.1, wall: "mustard", roof: "cobalt" },
];
const WALL = { coral: ["coral_dot", CORAL], mustard: ["mustard_stripe", MUSTARD], cobalt: ["cobalt_dot", COBALT], mint: ["mint_stripe", MINT], lilac: ["lilac_dot", LILAC] };
const ROOF = { pink: ["roof_pink_zig", PINK], cobalt: ["roof_cobalt_dot", COBALT] };
const byWall = (c) => houses.filter((h) => h.wall === c);
for (const c of ["coral", "mustard", "cobalt", "mint", "lilac"]) {
  const hs = byWall(c), h = hs[0].h, [name, hex] = WALL[c];
  const at = hs.map((q) => [q.x, q.y, 1.0 + h / 2]);
  push(`inst(box(3.0, 2.4, ${h}) | ${mat(name, hex)}, at=${N(at)}, name="walls_${c}")`);
}

// Gable roofs: two tilted slabs + a ridge, batched by roof color.
const roofGeom = (dir, hex, name) => `box(3.5, 1.75, 0.16) | rot(${dir * 33}, 0, 0) | move(0, ${dir * 0.63}, 0) | ${mat(name, hex)}`;
for (const rc of ["pink", "cobalt"]) {
  const hs = houses.filter((h) => h.roof === rc), [name, hex] = ROOF[rc];
  const at = hs.map((q) => [q.x, q.y, 1.0 + q.h + 0.40]);
  push(`inst(${roofGeom(1, hex, name)}, at=${N(at)}, name="roof_${rc}_a")`);
  push(`inst(${roofGeom(-1, hex, name)}, at=${N(at)}, name="roof_${rc}_b")`);
  push(`inst(box(3.6, 0.22, 0.2) | ${mat(name, hex)}, at=${N(hs.map((q) => [q.x, q.y, 1.0 + q.h + 0.83]))}, name="ridge_${rc}")`);
}

// Chimneys, windows, shutters, flower boxes, doors, awnings.
const frontY = (h) => h.y - 1.24;
const winAt = [], winRot = [], paneAt = [], paneRot = [], shutAt = [], shutRot = [];
const boxAt = [], boxRot = [], doorAt = [], stepAt = [], awnAt = [], portAt = [];
for (const h of houses) {
  for (const dx of [0.2, 1.05]) {
    winAt.push([h.x + dx, frontY(h), 2.45]); winRot.push([0, 0, 0]);
    paneAt.push([h.x + dx, frontY(h) - 0.03, 2.45]); paneRot.push([0, 0, 0]);
    for (const s of [-0.5, 0.5]) { shutAt.push([h.x + dx + s, frontY(h) - 0.01, 2.45]); shutRot.push([0, 0, 0]); }
    boxAt.push([h.x + dx, frontY(h) - 0.12, 2.0]); boxRot.push([0, 0, 0]);
  }
  winAt.push([h.x + 1.56, h.y + 0.3, 2.45]); winRot.push([0, 0, 90]);
  paneAt.push([h.x + 1.58, h.y + 0.3, 2.45]); paneRot.push([0, 0, 90]);
  for (const s of [-0.5, 0.5]) { shutAt.push([h.x + 1.56, h.y + 0.3 + s, 2.45]); shutRot.push([0, 0, 90]); }
  doorAt.push([h.x - 0.95, frontY(h) - 0.05, 1.55]);
  stepAt.push([h.x - 0.95, frontY(h) - 0.28, 1.06]);
  awnAt.push([h.x - 0.95, frontY(h) - 0.32, 2.72]);
  if (h.h >= 2.8) portAt.push([h.x + 0.55, frontY(h) - 0.02, 1.0 + h.h - 0.45]);
}
push(`inst(box(0.3, 0.3, 0.7) | ${mat("chimney_coral", CORAL)}, at=${N(houses.map((h) => [h.x + 0.8, h.y + 0.35, 1.0 + h.h + 1.02]))}, name="chimneys")`);
push(`inst(box(0.72, 0.12, 0.68) | ${mat("frames_ink", INK)}, at=${N(winAt)}, rot=[${winRot.map(V).join(", ")}], name="frames")`);
push(`inst(box(0.52, 0.17, 0.48) | ${mat("panes_cream", CREAM)}, at=${N(paneAt)}, rot=[${paneRot.map(V).join(", ")}], name="panes")`);
push(`inst(box(0.18, 0.1, 0.62) | ${mat("shutters_mint", MINT)}, at=${N(shutAt)}, rot=[${shutRot.map(V).join(", ")}], name="shutters")`);
push(`inst(box(0.8, 0.22, 0.18) | ${mat("boxes_coral", CORAL)}, at=${N(boxAt)}, rot=[${boxRot.map(V).join(", ")}], name="flowerboxes")`);
const flowerA = [], flowerB = [];
boxAt.forEach((p, i) => { flowerA.push([p[0] - 0.18, p[1], p[2] + 0.14]); flowerB.push([p[0] + 0.18, p[1], p[2] + 0.14]); });
push(`inst(sphere(0.1) | ${mat("flowers_yellow", MUSTARD)}, at=${N(flowerA)}, name="flowers_a")`);
push(`inst(sphere(0.09) | ${mat("flowers_pink", PINK)}, at=${N(flowerB)}, name="flowers_b")`);
push(`inst(box(0.58, 0.12, 1.1) | ${mat("doors_ink", INK)}, at=${N(doorAt)}, name="doors")`);
push(`inst(box(0.78, 0.38, 0.12) | ${mat("steps_cream", CREAM)}, at=${N(stepAt)}, name="steps")`);
push(`inst(box(1.25, 0.62, 0.08) | rot(18, 0, 0) | ${mat("awnings_mint_stripe", MINT)}, at=${N(awnAt)}, name="awnings")`);
push(`inst(cyl(0.3, 0.1, axis=y) | ${mat("port_disc", CREAM)}, at=${N(portAt)}, name="port_discs")`);
push(`inst(torus(0.3, 0.06) | rot(90, 0, 0) | ${mat("port_ring", INK)}, at=${N(portAt.map((p) => [p[0], p[1] - 0.03, p[2]]))}, name="port_rings")`);

// Trees: a trunk plus five lobes, in two greens and one blossom pink.
const trees = [
  [-9.6, 0.0, 1], [-2.6, -5.4, 0.95], [1.4, 5.3, 1.05], [9.6, -0.4, 1],
  [-9.5, -4.6, 0.9], [2.6, -5.7, 0.95], [9.7, 5.9, 0.9],
];
const lobes = [[0, 0, 0.55], [0.52, 0.14, 0.28], [-0.5, 0.1, 0.22], [0.08, -0.45, 0.16], [-0.12, 0.5, 0.1]];
push(`inst(cone(0.18, 0.12, 1.5) | ${mat("trunks", TRUNK)}, at=${N(trees.map((t) => [t[0], t[1], 1.75]))}, name="trunks")`);
const gA = [], gB = [];
trees.forEach((t, i) => {
  const set = i % 2 === 0 ? gA : gB;
  for (const l of lobes) set.push([t[0] + l[0] * t[2], t[1] + l[1] * t[2], 1.0 + (1.5 + 1.55 + l[2]) * t[2]]);
});
push(`inst(sphere(0.55) | scale(1.2, 1.1, 0.88) | ${mat("crown_green", GREEN)}, at=${N(gA)}, name="crown_a")`);
push(`inst(sphere(0.55) | scale(1.2, 1.1, 0.88) | ${mat("crown_mint", MINT)}, at=${N(gB)}, name="crown_b")`);
push(`inst(sphere(0.55) | scale(1.15, 1.1, 0.9) | ${mat("crown_pink", PINK)}, at=${N(lobes.map((l) => [2.6 + l[0] * 0.95, -5.7 + l[1] * 0.95, 1.0 + (1.5 + 1.55 + l[2]) * 0.95]))}, name="crown_pink")`);
const bushes = [[-2.3, -2.9], [2.7, -2.9], [-2.3, -5.9], [2.7, -5.9], [-5.9, -3.4], [-2.9, -3.4], [3.5, -3.4], [6.4, -3.4]];
push(`inst(sphere(0.36) | scale(1.25, 1.2, 0.75) | ${mat("bushes_green", GREEN)}, at=${N(bushes.map((b) => [b[0], b[1], 1.22]))}, name="bushes")`);

// Civic tower, arch station, fountain, lamps, boats, birds.
push(`tbase = box(2.2, 2.2, 1.3, at=(2.7, 4.3, 1.65)) | ${mat("tower_base_mustard", MUSTARD)}`);
push(`tshaft = cyl(0.85, 2.8, at=(2.7, 4.3, 3.7)) | ${mat("tower_shaft_dot", CORAL)}`);
push(`tdisc = cyl(1.2, 0.3, at=(2.7, 4.3, 5.2)) | ${mat("tower_disc_mint", MINT)}`);
push(`tball = sphere(0.55, at=(2.7, 4.3, 5.85)) | ${mat("tower_ball_cobalt", COBALT)}`);
push(`station = box(3.6, 1.9, 2.6, at=(-0.9, 3.2, 2.3)) | cut(cyl(1.05, 2.3, axis=y, at=(-0.9, 3.2, 1.95))) | ${mat("station_mint_stripe", MINT)}`);
push(`sroof = box(4.1, 2.3, 0.18, at=(-0.9, 3.2, 3.72)) | ${mat("station_roof_cobalt", COBALT)}`);
push(`clockface = cyl(0.36, 0.1, axis=y, at=(-0.9, 2.23, 3.2)) | ${mat("clock_cream", CREAM)}`);
push(`clockring = torus(0.36, 0.07) | rot(90, 0, 0) | move(-0.9, 2.18, 3.2) | ${mat("clock_ink", INK)}`);
push(`fbasin = cyl(1.15, 0.34, at=(0.2, -4.4, 1.25)) | ${mat("fountain_cobalt", COBALT)}`);
push(`fwater = cyl(1.0, 0.06, at=(0.2, -4.4, 1.45)) | ${mat("fountain_water_wave", "#7EC8E8")}`);
push(`fstem = cyl(0.18, 0.9, at=(0.2, -4.4, 1.8)) | ${mat("fountain_stem", CREAM)}`);
push(`fbowl = torus(0.42, 0.12) | move(0.2, -4.4, 2.28) | ${mat("fountain_bowl", MUSTARD)}`);
push(`jets = tube([(0.2,-4.4,1.5),(0.0,-4.4,2.9),(0.2,-4.4,3.3),(0.4,-4.4,2.9),(0.2,-4.4,1.5)], r=0.035) | ${mat("fountain_jet", "#FFFDF4")}`);
push(`inst(cyl(0.07, 1.4) | ${mat("lamp_posts", INK)}, at=${N([[-1.9, -2.6], [2.1, -2.6], [-1.9, -6.1], [2.1, -6.1]].map((p) => [p[0], p[1], 1.7]))}, name="lamps")`);
push(`inst(sphere(0.17) | ${mat("lamp_glows", MUSTARD)}, at=${N([[-1.9, -2.6], [2.1, -2.6], [-1.9, -6.1], [2.1, -6.1]].map((p) => [p[0], p[1], 2.45]))}, name="lamp_glows")`);
push(`inst(box(0.8, 0.34, 0.2) | ${mat("boats_coral", CORAL)}, at=${N([[-4.5, -6.95, 1.2], [4.0, -6.9, 1.2]])}, name="boats")`);
push(`inst(cyl(0.04, 0.8) | ${mat("masts_ink", INK)}, at=${N([[-4.5, -6.95, 1.65], [4.0, -6.9, 1.65]])}, name="masts")`);
push(`inst(tube([(-0.3,0,0),(0,0.18,0),(0.3,0,0)], r=0.03) | ${mat("birds_ink", INK)}, at=${N([[-1.2, 1.5, 6.4], [-0.5, 1.9, 6.7], [0.3, 1.4, 6.5]])}, name="birds")`);

writeFileSync("film/sets/demo-memphis-diorama.pipe", L.join("\n") + "\n");
console.log(`${L.length} lines`);
