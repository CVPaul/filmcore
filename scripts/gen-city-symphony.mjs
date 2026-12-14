// Generate film/sets/demo-city-symphony.pipe: one frame of a night city, held.
// City Symphony grammar: the city is a machine, time is the subject. A still cannot
// bend time, so the frame shows its residue - traffic melted into rivers of light,
// windows lit as a second, slower traffic. Sculta is Z-up: the city spreads in XY,
// height is Z. The boulevard runs along +Y, toward the camera.
import { writeFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
let seed = 0xc17c0;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const between = (a, b) => a + (b - a) * rnd();
const pick = (xs) => xs[Math.floor(rnd() * xs.length)];
const n = (x) => Number(x.toFixed(2));
const at = (p) => `(${n(p[0])}, ${n(p[1])}, ${n(p[2])})`;
const scl = (s) => `(${n(s[0])}, ${n(s[1])}, ${n(s[2])})`;
const B = (pts) => `[${pts.map(at).join(", ")}]`;
const S = (pts) => `[${pts.map(scl).join(", ")}]`;

// --- palette: blue night, warm-white windows, sodium as the only accent ---
const M = {
  asphalt: "color=(0.045,0.050,0.062), metallic=0, roughness=0.58",
  walk: "color=(0.085,0.088,0.100), metallic=0, roughness=0.86",
  tower: "color=(0.085,0.095,0.120), metallic=0, roughness=0.72",
  tower2: "color=(0.110,0.115,0.135), metallic=0, roughness=0.66",
  crown: "color=(0.90,0.48,0.20), metallic=0, roughness=0.45, emissive=(1.0,0.45,0.12), emissive_strength=2.2",
  win: "color=(1.0,0.88,0.66), metallic=0, roughness=0.42, emissive=(1.0,0.80,0.52), emissive_strength=2.0",
  sod: "color=(1.0,0.58,0.24), metallic=0, roughness=0.42, emissive=(1.0,0.46,0.13), emissive_strength=2.6",
  cool: "color=(0.62,0.76,1.0), metallic=0, roughness=0.42, emissive=(0.50,0.68,1.0), emissive_strength=1.3",
  head: "color=(1.0,0.95,0.84), metallic=0, roughness=0.4, emissive=(1.0,0.92,0.76), emissive_strength=2.4",
  tail: "color=(1.0,0.56,0.22), metallic=0, roughness=0.4, emissive=(1.0,0.44,0.12), emissive_strength=2.2",
  head_core: "color=(1.0,0.97,0.90), metallic=0, roughness=0.4, emissive=(1.0,0.96,0.86), emissive_strength=7.5",
  tail_core: "color=(1.0,0.62,0.28), metallic=0, roughness=0.4, emissive=(1.0,0.50,0.16), emissive_strength=7.0",
  fascia: "color=(0.09,0.085,0.09), metallic=0.05, roughness=0.6, emissive=(0.30,0.15,0.06), emissive_strength=0.35",
  lamp: "color=(1.0,0.60,0.24), metallic=0, roughness=0.4, emissive=(1.0,0.48,0.14), emissive_strength=6.0",
  wet_h: "color=(0.45,0.42,0.38), metallic=0, roughness=0.3, emissive=(0.55,0.45,0.30), emissive_strength=0.55",
  wet_s: "color=(0.45,0.30,0.18), metallic=0, roughness=0.3, emissive=(0.60,0.30,0.10), emissive_strength=0.55",
  shop_w: "color=(1.0,0.85,0.62), metallic=0, roughness=0.5, emissive=(1.0,0.74,0.42), emissive_strength=1.7",
  shop_s: "color=(1.0,0.55,0.22), metallic=0, roughness=0.5, emissive=(1.0,0.40,0.10), emissive_strength=2.1",
  ghost: "color=(0.90,0.72,0.50), metallic=0, roughness=0.6, emissive=(1.0,0.68,0.38), emissive_strength=1.6",
};

// --- building lots: a canyon along the boulevard, towers stepping back ---
const lots = [], tall = [];
const bands = [[-30, 16], [24, 80], [100, 156], [164, 226], [234, 296]];
const rows = [44, 82, 124, 170]; // distance from the boulevard centre
for (const side of [-1, 1]) {
  for (const [y0, y1] of bands) {
    for (let r = 0; r < rows.length; r++) {
      const nB = r === 0 ? 2 : 2;
      for (let i = 0; i < nB; i++) {
        const w = between(r === 0 ? 22 : 26, r === 0 ? 32 : 38);
        const d = between(18, 30);
        const x = side * (rows[r] + w / 2);
        const y = y0 + ((i + 0.5) / nB) * (y1 - y0) + between(-4, 4);
        let h = between(14, 38) + r * between(4, 11);
        if (rnd() < 0.16) h += between(24, 62);
        h = Math.min(h, 108);
        lots.push({ x, y, w, d, h, face: side, r });
        if (h > 62) tall.push({ x, y, h, w, d });
      }
    }
  }
}

// --- windows: only the facades turned toward the boulevard, mostly dark ---
const winWarm = [], winSod = [], winCool = [], shopsW = [], shopsS = [], roofTops = [];
for (const b of lots) {
  if (b.r > 1) continue;
  const fx = b.x - b.face * (b.w / 2 + 0.10); // outward face toward x = 0
  const rowsZ = Math.floor((b.h - 3) / 2.7);
  const colsY = Math.floor((b.d - 3) / 2.1);
  for (let iz = 0; iz < rowsZ; iz++) {
    for (let iy = 0; iy < colsY; iy++) {
      if (rnd() > 0.34) continue;
      const win = [fx, b.y - b.d / 2 + 1.6 + iy * 2.1, 2.2 + iz * 2.7];
      const roll = rnd();
      (roll < 0.64 ? winWarm : roll < 0.91 ? winSod : winCool).push(win);
    }
  }
  // shopfronts at street level: the one warm band a pedestrian would see
  for (let y = b.y - b.d / 2 + 3; y < b.y + b.d / 2 - 2; y += between(6, 10)) {
    (rnd() < 0.55 ? shopsW : shopsS).push({ p: [fx, y, 2.6], s: [0.2, between(3.2, 5.0), 2.6] });
  }
  if (b.h > 38) {
    const tw = b.w * between(0.42, 0.66), td = b.d * between(0.42, 0.66), th = between(3, 10);
    roofTops.push({ p: [b.x, b.y, b.h + th / 2], s: [tw, td, th] });
  }
}

// --- traffic: dashes of sodium and headlight white, frozen mid-streak ---
const trailHead = [], trailTail = [], crossHead = [], crossTail = [], wetH = [], wetS = [], glintH = [], glintS = [];
for (const lane of [-14, -10.2, -6.4]) {
  wetH.push({ p: [lane, 130, 0.06], s: [1.3, 340, 0.03] });
  for (let y = -30; y < 300;) {
    const len = between(18, 46);
    trailHead.push({ p: [lane + between(-0.3, 0.3), y + len / 2, 0.95], s: [between(0.34, 0.55), len, 0.16] });
    y += len + between(0.8, 3.2);
  }
  for (let y = -20; y < 300; y += between(7, 19)) {
    glintH.push({ p: [lane + between(-0.6, 0.6), y, 1.02], s: [between(0.5, 0.8), between(3.5, 9), 0.2] });
  }
}
for (const lane of [6.4, 10.2, 14]) {
  wetS.push({ p: [lane, 130, 0.06], s: [1.3, 340, 0.03] });
  for (let y = -30; y < 300;) {
    const len = between(16, 40);
    trailTail.push({ p: [lane + between(-0.3, 0.3), y + len / 2, 0.95], s: [between(0.34, 0.55), len, 0.16] });
    y += len + between(0.7, 2.8);
  }
  for (let y = -20; y < 300; y += between(8, 21)) {
    glintS.push({ p: [lane + between(-0.6, 0.6), y, 1.02], s: [between(0.5, 0.8), between(3.5, 9), 0.2] });
  }
}
for (const cy of [24, 94, 164, 234]) {
  for (const dir of [-1, 1]) {
    for (const off of [-3.4, 3.4]) {
      for (let x = 20; x < 172;) {
        const len = between(4, 12);
        const g = dir < 0 ? crossHead : crossTail;
        g.push({ p: [dir * (x + len / 2), cy + off, 0.95], s: [len, 0.42, 0.14] });
        x += len + between(2.0, 7);
      }
    }
  }
}

// --- a bridge at eye level, and the train that never stops crossing it ---
const train = [];
for (const x of [-150, -40, 70, 180]) {
  train.push({ p: [x, 90, 26.2], s: [74, 1.8, 0.4] });
}
const crosses = [];
for (let x = -18; x < 18; x += 2.7) {
  crosses.push({ p: [x, -18, 0.34], s: [1.05, 5.2, 0.03] });
}
// Long-exposure people: six warm vertical smears at the near crossing.
const ghosts = [];
for (let i = 0; i < 7; i++) {
  ghosts.push({ p: [between(-13, 13), between(-27, -20), 1.35], s: [between(0.32, 0.46), between(0.32, 0.46), between(2.2, 2.9)] });
}

// --- street lamps and roof beacons ---
const lamps = [], beacons = [];
for (let y = -30; y < 300; y += 26) {
  lamps.push({ p: [-19.0, y, 7.6], s: [0.52, 0.52, 0.52] });
  lamps.push({ p: [19.0, y + 13, 7.6], s: [0.52, 0.52, 0.52] });
}
for (const t of tall) {
  beacons.push({ p: [t.x, t.y, t.h + 0.6], s: [0.7, 0.7, 0.7] });
}

const lines = [];
lines.push("# City Symphony, frame 0: one held frame of a night city, light turned into rivers.");
lines.push("# Generated by scripts/gen-city-symphony.mjs. Sculta Z-up: ground XY, height Z, +Y toward camera.");
lines.push(`ground = box(420, 560, 0.4) | move(0, 130, -0.2) | mat("asphalt", ${M.asphalt})`);
lines.push(`walk_l = box(2.5, 560, 0.55) | move(-19.2, 130, 0.05) | mat("walk", ${M.walk})`);
lines.push(`walk_r = box(2.5, 560, 0.55) | move(19.2, 130, 0.05) | mat("walk", ${M.walk})`);
lines.push(`cross = box(420, 20, 0.46) | mat("asphalt", ${M.asphalt})`);
lines.push(`inst(cross, at=${B([[-0, 24, 0.02], [0, 94, 0.02], [0, 164, 0.02], [0, 234, 0.02]])}, name="cross_streets", group="street")`);
lines.push(`inst(box(1, 1, 1) | mat("tower", ${M.tower}), at=${B(lots.map((b) => [b.x, b.y, b.h / 2]))}, scale=${S(lots.map((b) => [b.w, b.d, b.h]))}, name="blocks", group="city")`);
lines.push(`inst(box(1, 1, 1) | mat("tower_lit", ${M.tower2}), at=${B(lots.filter((b) => b.r > 1).map((b) => [b.x, b.y, b.h / 2]))}, scale=${S(lots.filter((b) => b.r > 1).map((b) => [b.w, b.d, b.h]))}, name="blocks_far", group="city")`);
lines.push(`inst(box(0.16, 1, 0.55) | mat("win_warm", ${M.win}), at=${B(winWarm)}, scale=${S(winWarm.map(() => [between(0.8, 1.2), between(1.0, 1.4), between(1.0, 1.45)]))}, name="windows_warm", group="light")`);
lines.push(`inst(box(0.16, 1, 0.55) | mat("win_sodium", ${M.sod}), at=${B(winSod)}, scale=${S(winSod.map(() => [between(0.8, 1.2), between(1.0, 1.4), between(1.0, 1.45)]))}, name="windows_sodium", group="light")`);
lines.push(`inst(box(0.16, 1, 0.55) | mat("win_cool", ${M.cool}), at=${B(winCool)}, scale=${S(winCool.map(() => [between(0.8, 1.2), between(1.0, 1.4), between(1.0, 1.45)]))}, name="windows_cool", group="light")`);
lines.push(`inst(box(1, 1, 1) | mat("shop_warm", ${M.shop_w}), at=${B(shopsW.map((q) => q.p))}, scale=${S(shopsW.map((q) => q.s))}, name="shops_warm", group="light")`);
lines.push(`inst(box(1, 1, 1) | mat("shop_sodium", ${M.shop_s}), at=${B(shopsS.map((q) => q.p))}, scale=${S(shopsS.map((q) => q.s))}, name="shops_sodium", group="light")`);
lines.push(`inst(box(1, 1, 1) | mat("rooftop", ${M.tower2}), at=${B(roofTops.map((q) => q.p))}, scale=${S(roofTops.map((q) => q.s))}, name="rooftops", group="city")`);
lines.push(`inst(box(1, 1, 1) | mat("trail_head", ${M.head}), at=${B(trailHead.map((q) => q.p))}, scale=${S(trailHead.map((q) => q.s))}, name="traffic_head", group="traffic")`);
lines.push(`inst(box(1, 1, 1) | mat("trail_tail", ${M.tail}), at=${B(trailTail.map((q) => q.p))}, scale=${S(trailTail.map((q) => q.s))}, name="traffic_tail", group="traffic")`);
lines.push(`inst(box(1, 1, 1) | mat("glint_head", ${M.head_core}), at=${B(glintH.map((q) => q.p))}, scale=${S(glintH.map((q) => q.s))}, name="glint_head", group="traffic")`);
lines.push(`inst(box(1, 1, 1) | mat("glint_tail", ${M.tail_core}), at=${B(glintS.map((q) => q.p))}, scale=${S(glintS.map((q) => q.s))}, name="glint_tail", group="traffic")`);
lines.push(`inst(box(1, 1, 1) | mat("wet_head", ${M.wet_h}), at=${B(wetH.map((q) => q.p))}, scale=${S(wetH.map((q) => q.s))}, name="wet_head", group="traffic")`);
lines.push(`inst(box(1, 1, 1) | mat("wet_tail", ${M.wet_s}), at=${B(wetS.map((q) => q.p))}, scale=${S(wetS.map((q) => q.s))}, name="wet_tail", group="traffic")`);
lines.push(`inst(box(1, 1, 1) | mat("crosstrail_head", ${M.head}), at=${B(crossHead.map((q) => q.p))}, scale=${S(crossHead.map((q) => q.s))}, name="cross_head", group="traffic")`);
lines.push(`inst(box(1, 1, 1) | mat("crosstrail_tail", ${M.tail}), at=${B(crossTail.map((q) => q.p))}, scale=${S(crossTail.map((q) => q.s))}, name="cross_tail", group="traffic")`);
lines.push(`inst(box(1, 1, 1) | mat("lamp", ${M.lamp}), at=${B(lamps.map((q) => q.p))}, scale=${S(lamps.map((q) => q.s))}, name="lamps", group="light")`);
lines.push(`inst(box(1, 1, 1) | mat("beacon", ${M.crown}), at=${B(beacons.map((q) => q.p))}, scale=${S(beacons.map((q) => q.s))}, name="beacons", group="light")`);
lines.push(`inst(box(1, 1, 1) | mat("crosswalk", color=(0.80,0.78,0.72), metallic=0, roughness=0.55, emissive=(0.55,0.52,0.46), emissive_strength=0.10), at=${B(crosses.map((q) => q.p))}, scale=${S(crosses.map((q) => q.s))}, name="crosswalk", group="street")`);
// Bridge: one horizontal, sodium-underlit, cutting the vertical city.
lines.push(`bridge_deck = box(360, 16, 3.0) | move(0, 90, 23.0) | mat("bridge", ${M.fascia})`);
lines.push(`bridge_light = box(300, 0.8, 0.25) | move(0, 90, 21.3) | mat("bridge_light", ${M.lamp})`);
lines.push(`pier_l = box(3.2, 12, 21.5) | move(-24, 90, 10.75) | mat("pier", ${M.tower})`);
lines.push(`pier_r = box(3.2, 12, 21.5) | move(24, 90, 10.75) | mat("pier", ${M.tower})`);
lines.push(`inst(box(1, 1, 1) | mat("train", ${M.head}), at=${B(train.map((q) => q.p))}, scale=${S(train.map((q) => q.s))}, name="train", group="traffic")`);
lines.push(`inst(box(1, 1, 1) | mat("ghost", ${M.ghost}), at=${B(ghosts.map((q) => q.p))}, scale=${S(ghosts.map((q) => q.s))}, name="ghosts", group="crowd")`);
// One landmark, off the boulevard axis: a crown of sodium, not a tower with a name.
lines.push(`mark_a = box(16, 16, 74) | move(96, 250, 37) | mat("tower", ${M.tower})`);
lines.push(`mark_b = box(11, 11, 94) | move(96, 250, 121) | mat("tower_lit", ${M.tower2})`);
lines.push(`mark_crown = box(11.6, 11.6, 1.4) | move(96, 250, 169) | mat("crown", ${M.crown})`);

await writeFile(join(ROOT, "film", "sets", "demo-city-symphony.pipe"), `${lines.join("\n")}\n`, "utf-8");
console.log(`demo-city-symphony.pipe: ${lines.length} lines, ${lots.length} blocks, ${winWarm.length + winSod.length + winCool.length} windows, ${trailHead.length + trailTail.length + crossHead.length + crossTail.length} trail dashes`);
