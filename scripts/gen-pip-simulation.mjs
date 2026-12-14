// Generate film/sets/demo-pip-simulation.pipe: frame 0 of a Blob-Simulation short.
// A deterministic agent-based run (fixed seed) on one paper lab board; the living
// pips stand in their team's printed census bar. Sculta is Z-up; the board is at z=0.
// The pipe stays short: every repeated part is one inst() line.
import { writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const n = (x) => Number(x.toFixed(3));
const P = (a) => `(${n(-a[0])}, ${n(a[1])}, ${n(a[2])})`; // screen x = -world x
const L = [];

// ---- palette (sRGB, straight from the brief) -------------------------------
const TEAM = ["#4A6FE3", "#8B67D6", "#E0607E", "#F2604A", "#F6BE45"];
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const rgb = (c) => `(${c.map((v) => n(v)).join(",")})`;
const mint = hex("#4FBF8F"), ink = hex("#262A3B"), spent = hex("#A69B89");
const board = hex("#ECE6DA"), gridA = hex("#E0D7C7"), gridB = hex("#D3C6B1");

// ---- deterministic simulation ---------------------------------------------
const rng = (() => { let a = 7; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
const N0 = 180, TICKS = 240, TOP = 0.6;
const agents = [];
for (let i = 0; i < N0; i++) agents.push({
  x: -11.4 + rng() * 9.6, y: -5.2 + rng() * 10.0, h: rng() * Math.PI * 2,
  team: Math.floor(rng() * 5), size: 0.9 + rng() * 0.22, e: 1.0, alive: true, fed: 0,
});
let food = [];
for (let i = 0; i < 150; i++) food.push({ x: -12 + rng() * 12.6, y: -6 + rng() * 11.6 });
const crowd = (a) => a.x > -12.6 && a.x < -0.4 && a.y > -6.4 && a.y < 5.8;
for (let t = 0; t < TICKS; t++) {
  for (const a of agents) {
    if (!a.alive) continue;
    a.h += (rng() - 0.5) * 0.55;
    const sp = 0.055;
    a.x += Math.sin(a.h) * sp; // heading 0 is +y: face the camera side
    a.y += Math.cos(a.h) * sp;
    if (!crowd(a)) { a.h += Math.PI * 0.7; a.x = Math.max(-12.6, Math.min(-0.5, a.x)); a.y = Math.max(-6.2, Math.min(5.6, a.y)); }
    a.e -= 0.0025;
    for (let f = 0; f < food.length; f++) {
      if (Math.hypot(food[f].x - a.x, food[f].y - a.y) < 0.5) { food.splice(f, 1); a.e += 0.45; a.fed++; break; }
    }
    if (a.e < 0.45) { a.alive = false; continue; }
    if (a.e > 1.55 && agents.length < 210) {
      a.e -= 0.75;
      agents.push({ x: a.x + (rng() - 0.5) * 0.8, y: a.y + (rng() - 0.5) * 0.8, h: a.h + (rng() - 0.5), team: a.team, size: a.size, e: 0.85, alive: true, fed: 0 });
    }
  }
}
const living = agents.filter((a) => a.alive);
const dead = agents.filter((a) => !a.alive);
const hero = living.slice().sort((a, b) => b.e - a.e)[0];

// ---- geometry helpers ------------------------------------------------------
const BOARD_W = 24, BOARD_D = 15;
const bodyProfile = "[(0,0),(0.34,0),(0.49,0.05),(0.53,0.16),(0.535,0.30),(0.515,0.46),(0.465,0.62),(0.36,0.77),(0.20,0.87),(0,0.90)]";
const foot = "sphere(0.105) | scale(1.35,1.45,0.42)";
const tuft = "cone(0.055,0.012,0.22) | rot(24,0,0) | align(\"z\",\"min\",0.78) | move(0.045,0,0)";
const body = `revolve(${bodyProfile},40) | add(${foot}, at=(0.225,0.40,0.055)) | add(${foot}, at=(-0.225,0.40,0.055)) | add(${tuft}) | smooth(40)`;
const flock = (name, c, rough = 0.9) => `mat("${name}", color=${rgb(c)}, metallic=0, roughness=${rough})`;
const eyeR = 0.072, glintR = 0.021;

// local face point -> world, heading h (rad) about z, scale s, at (x,y)
const face = (a, lx, ly, lz, s) => [a.x + (lx * Math.cos(a.h) - ly * Math.sin(a.h)) * s, a.y + (lx * Math.sin(a.h) + ly * Math.cos(a.h)) * s, TOP + lz * s];

// ---- census bars: every living pip stands in its team's printed column -----
// Five tracks on the right; 3 across, rows 0.72 apart, front baseline y=-3.7.
const colX = [1.45, 3.70, 5.95, 8.20, 10.45];
const shown = [], overflow = [];
const byTeam = TEAM.map((_, i) => living.filter((a) => a.team === i && a !== hero).sort((a, b) => b.e - a.e));
byTeam.forEach((list, i) => {
  list.slice(0, 18).forEach((a, k) => {
    a.x = colX[i] + ((k % 3) - 1) * 0.72;
    a.y = 3.45 - Math.floor(k / 3) * 0.78;
    a.h = 0; a.size = 0.82; // formation: all face the camera, one grid size smaller than the crowd
    shown.push(a);
  });
  overflow.push(...list.slice(18));
});
// the rest keep walking in, mid-board
for (const a of overflow) { a.x = -5.5 + (a.team - 2) * 0.8 + (rng() - 0.5) * 1.6; a.y = -0.8 + (shown.length % 5) * 0.5 + (rng() - 0.5) * 1.4; }
// faces are placed after the census so they land on the bodies that are actually drawn
const eyes = [], glints = [];
for (const a of living) {
  if (a === hero) continue;
  for (const sx of [-1, 1]) {
    eyes.push(face(a, sx * 0.165, 0.485, 0.585, a.size));
    glints.push(face(a, sx * 0.165 - 0.020, 0.545, 0.610, a.size));
  }
}

// ---- pipe ------------------------------------------------------------------
L.push("# Blob Simulation, frame 0. Paper lab board, flocked pips, a real seeded run:");
L.push(`# ${living.length} alive / ${dead.length} spent of ${agents.length}; the living stand in their team's census bar.`);
L.push(`board = box(${BOARD_W},${BOARD_D},0.6) | bevel(all,0.22,3) | smooth(35) | ${flock("paper", board, 0.96)} | align("z","min",0)`);

// printed grid: 1-unit fine, 5-unit heavy; drawn as thin slabs lying on the paper
const gpos = (pts, h) => pts.map(([x, y]) => P([x, y, TOP + h]));
const lineMat = (nm, c, h) => `box(0.009,${BOARD_D - 1.2},${h}) | ${flock(nm, c, 0.85)}`;
const fineXs = [], fineYs = [], heavyXs = [], heavyYs = [];
for (let x = -11; x <= 11; x++) (x % 5 === 0 ? heavyXs : fineXs).push([x, 0]);
for (let y = -6; y <= 6; y++) (y % 5 === 0 ? heavyYs : fineYs).push([0, y]);
L.push(`_lg = ${lineMat("grid_fine", gridA, 0.008)}`);
L.push(`inst(_lg, at=[${gpos(fineXs, 0.006).join(",")}], name="grid_fx", group="board")`);
L.push(`inst(box(${BOARD_W - 1.2},0.009,0.008) | ${flock("grid_fine", gridA, 0.85)}, at=[${fineYs.map(([x, y]) => P([x, y, TOP + 0.006])).join(",")}], name="grid_fy", group="board")`);
L.push(`inst(box(${BOARD_W - 1.2},0.013,0.010) | ${flock("grid_heavy", gridB, 0.85)}, at=[${heavyYs.map(([x, y]) => P([x, y, TOP + 0.007])).join(",")}], name="grid_hy", group="board")`);
L.push(`inst(box(0.013,${BOARD_D - 1.2},0.010) | ${flock("grid_heavy", gridB, 0.85)}, at=[${heavyXs.map(([x, y]) => P([x, y, TOP + 0.007])).join(",")}], name="grid_hx", group="board")`);

// bodies: one prototype per team per size bucket; repeats are instanced
for (let i = 0; i < 5; i++) for (let b = 0; b < 3; b++) {
  const lo = [0.75, 0.88, 1.0][b], hi = [0.88, 1.0, 1.12][b];
  const group = living.filter((a) => a.team === i && a.size >= lo && a.size < hi && a !== hero);
  if (!group.length) continue;
  L.push(`_body_${i}_${b} = ${body} | ${flock(`pip_${i}`, hex(TEAM[i]))}`);
  const at = group.map((a) => P([a.x, a.y, TOP]));
  const rot = group.map((a) => `(0,0,${n(a.h * 180 / Math.PI)})`);
  L.push(`inst(_body_${i}_${b}, at=[${at.join(",")}], rot=[${rot.join(",")}], name="pip_body_${i}_${b}", group="pips")`);
}
// spent pips: toppled, grey, on the back of the board
const deadLeft = dead.filter((a) => a.x < -2.0);
const lying = (deadLeft.length >= 12 ? deadLeft : dead).filter((_, k) => k % 2 === 0).slice(0, 18);
if (lying.length) {
  L.push(`_dead = ${body} | ${flock("spent", spent)}`);
  L.push(`inst(_dead, at=[${lying.map((a) => P([a.x, a.y, 0.54])).join(",")}], rot=[${lying.map((a) => `(${n(96 + (a.team * 4))},0,${n(a.h * 180 / Math.PI)})`).join(",")}], name="pip_spent", group="pips")`);
}
// eyes are ink beads; one instanced mesh holds two per visible pip
L.push(`_eye = sphere(${eyeR},24) | smooth(55) | mat("eye_ink", color=${rgb(ink)}, metallic=0, roughness=0.12)`);
L.push(`inst(_eye, at=[${eyes.map(P).join(",")}], name="pip_eyes", group="pips")`);
L.push(`_glint = sphere(${glintR},16) | smooth(45) | mat("glint", color=(0.99,0.99,0.97), metallic=0, roughness=0.18, emissive=(0.9,0.9,0.86), emissive_strength=0.25)`);
L.push(`inst(_glint, at=[${glints.map(P).join(",")}], name="pip_glints", group="pips")`);

// food that is still on the board
if (food.length) {
  L.push(`_food = sphere(0.085,20) | scale(1,1,0.55) | smooth(40) | mat("food", color=${rgb(mint)}, metallic=0, roughness=0.55, emissive=(0.12,0.35,0.24), emissive_strength=0.25)`);
  L.push(`inst(_food, at=[${food.slice(0, 40).map((f) => P([f.x, f.y, TOP + 0.045])).join(",")}], name="food", group="board")`);
}

// ---- hero: the fed pip in front, twice as large, looking at us -------------
const HS = 2.25, hx = -3.35, hy = 5.05;
const hp = (lx, ly, lz) => P([hx + lx * HS, hy + ly * HS, TOP + lz * HS]);
const heroCol = hex(TEAM[hero.team]);
const blush = heroCol.map((v, i) => v * 0.7 + hex("#FF9A8F")[i] * 0.3);
L.push(`hero = ${body} | scale(${HS},${HS},${HS}) | ${flock("hero_pip", heroCol)} | move(${n(-hx)},${n(hy)},${n(TOP)})`);
L.push(`_hero_eye = sphere(${n(eyeR * HS)},28) | smooth(55) | mat("eye_ink", color=${rgb(ink)}, metallic=0, roughness=0.12)`);
L.push(`inst(_hero_eye, at=[${hp(-0.165, 0.485, 0.585)},${hp(0.165, 0.485, 0.585)}], name="hero_eyes", group="hero")`);
L.push(`_hero_glint = sphere(${n(glintR * HS)},18) | smooth(45) | mat("glint", color=(0.99,0.99,0.97), metallic=0, roughness=0.18, emissive=(0.9,0.9,0.86), emissive_strength=0.25)`);
L.push(`inst(_hero_glint, at=[${hp(-0.192, 0.548, 0.612)},${hp(-0.020, 0.548, 0.612)},${hp(0.138, 0.548, 0.612)},${hp(0.192, 0.560, 0.600)}], name="hero_glints", group="hero")`);
L.push(`_blush = sphere(${n(0.10 * HS)},20) | scale(1.15,0.34,0.72) | smooth(40) | mat("blush", color=${rgb(blush)}, metallic=0, roughness=0.8)`);
L.push(`inst(_blush, at=[${hp(-0.315, 0.455, 0.455)},${hp(0.315, 0.455, 0.455)}], name="hero_blush", group="hero")`);
L.push(`_brow = box(${n(0.15 * HS)},${n(0.045 * HS)},${n(0.038 * HS)}) | bevel(all,${n(0.01 * HS)},1) | ${flock("brow", ink, 0.5)}`);
L.push(`inst(_brow, at=[${hp(-0.17, 0.408, 0.705)},${hp(0.17, 0.408, 0.705)}], rot=[(0,0,0),(0,0,0)], name="hero_brows", group="hero")`);
const MR = 0.088 * HS, mr = 0.020 * HS;
L.push(`hero_mouth = torus(${n(MR)},${n(mr)},32) | rot(90,0,0) | cut(box(${n(MR * 4)},${n(MR * 4)},${n(MR * 2)}), at=(0,0,${n(MR * 1.05)})) | ${flock("mouth", ink, 0.55)} | move(${n(hx)},${n(hy + 0.523 * HS)},${n(TOP + 0.405 * HS)})`);

// machine-readable census for the printed footer; hidden by the stage
L.push(`meta_stats_${living.length}_${shown.length}_${dead.length} = sphere(0.001,8) | mat("meta", color=(0,0,0)) | move(0,0,-4)`);

writeFileSync(join(ROOT, "film/sets/demo-pip-simulation.pipe"), L.join("\n") + "\n");
console.log(`wrote pipe: ${L.length} lines; alive=${living.length} spent=${dead.length} bars=${shown.length} overflow=${overflow.length} food=${food.length} heroE=${hero.e.toFixed(2)} team=${hero.team}`);
