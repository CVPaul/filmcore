// Generate film/sets/demo-blueprint.pipe.
// Blueprint, frame 0. The sheet, line work and lettering are 2D and live in
// web/stage.html. The only 3D object is the one drawn part that has left the
// paper: a ratchet wheel, hovering above its own pale unexposed imprint.
// Sculta is Z-up; the sheet faces -Y, so the wheel lies in XZ with its axis on Y.
import { writeFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const n = (x) => Number(x.toFixed(3));
const P = (p) => `(${n(p[0])}, ${n(p[1])}, ${n(p[2])})`;
const R = (r) => `(${n(r[0])}, ${n(r[1])}, ${n(r[2])})`;

const M = {
  body: 'color=(0.84,0.90,0.99), metallic=0.55, roughness=0.38, emissive=(0.52,0.66,0.92), emissive_strength=0.06',
  hub:  'color=(0.92,0.96,1.0), metallic=0.72, roughness=0.28, emissive=(0.62,0.74,0.96), emissive_strength=0.08',
  axle: 'color=(0.50,0.62,0.84), metallic=0.85, roughness=0.34',
};

// 14 ratchet teeth. Radial boxes; the long axis points at the centre.
const teeth = [];
for (let i = 0; i < 14; i++) {
  const a = (i / 14) * Math.PI * 2;
  teeth.push({
    p: [Math.cos(a) * 0.505, 0, Math.sin(a) * 0.505],
    r: [0, (-a * 180) / Math.PI, 0],
  });
}
// 6 spokes between hub and ring.
const spokes = [];
for (let i = 0; i < 6; i++) {
  const a = (i / 6) * Math.PI * 2 + 0.26;
  spokes.push({
    p: [Math.cos(a) * 0.265, 0, Math.sin(a) * 0.265],
    r: [0, (-a * 180) / Math.PI, 0],
  });
}

const L = [];
L.push("# Blueprint, frame 0. The sheet and every line on it are drawn in web/stage.html.");
L.push("# This file is only the one real thing: part 4, a ratchet wheel that has left the sheet.");
L.push("# Built at the origin in XZ (sheet plane), axis on Y; web/stage.html lifts and tilts it.");
L.push(`ring = torus(0.44, 0.06) | rot(90, 0, 0) | mat("gear_body", ${M.body})`);
L.push(`inst(box(0.17, 0.09, 0.12) | mat("gear_teeth", ${M.body}), at=[${teeth.map((q) => P(q.p)).join(", ")}], rot=[${teeth.map((q) => R(q.r)).join(", ")}], name="teeth", group="part4")`);
L.push(`inst(box(0.23, 0.06, 0.05) | mat("gear_spoke", ${M.body}), at=[${spokes.map((q) => P(q.p)).join(", ")}], rot=[${spokes.map((q) => R(q.r)).join(", ")}], name="spokes", group="part4")`);
L.push(`hub = cyl(0.15, 0.20, axis=y) | move(0, -0.05, 0) | mat("gear_hub", ${M.hub})`);
L.push(`boss = cyl(0.09, 0.26, axis=y) | move(0, -0.08, 0) | mat("gear_boss", ${M.hub})`);
L.push(`axle = cyl(0.045, 0.30, axis=y) | move(0, -0.10, 0) | mat("gear_axle", ${M.axle})`);

await writeFile(join(ROOT, "film", "sets", "demo-blueprint.pipe"), `${L.join("\n")}\n`, "utf-8");
console.log(`demo-blueprint.pipe: ${L.length} lines, ${teeth.length} teeth, ${spokes.length} spokes`);
