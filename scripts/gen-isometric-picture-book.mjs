// Generates film/sets/demo-isometric-picture-book.pipe — the Sculta description of the
// metro platform drawn 1:1 in web/stage.html. One place, full bleed: platform, safety
// line, a cut-away canopy, a train at the far edge, a queue. Z-up; platform top is z=0.
import { writeFileSync } from "node:fs";

const L = [];
const part = (name, geom, move, col, rough = 0.92) =>
  L.push(`${name} = ${geom} | move(${move.join(", ")}) | mat("${name}", color=(${col.map((v) => v.toFixed(3)).join(", ")}), metallic=0.0, roughness=${rough})`);

// ground and platform (huge, so the ground runs off every edge of frame)
part("earth", "box(120, 120, 4)", [0, 30, -2.2], [0.46, 0.42, 0.34]);
part("platform", "box(48, 14, 4)", [0, 7, -2], [0.902, 0.875, 0.788]);
part("trackbed", "box(60, 5, 0.5)", [0, -2.7, -1.15], [0.51, 0.47, 0.40]);
part("safetyline", "box(48, 0.16, 0.02)", [0, 1.05, 0.01], [0.851, 0.647, 0.259]);
part("tactile", "box(48, 0.42, 0.02)", [0, 1.85, 0.01], [0.886, 0.792, 0.545]);

// train along the far edge; body and roof run off both sides of frame
part("train", "box(34, 2.9, 3.05)", [0, -1.95, 1.525], [0.243, 0.420, 0.369]);
part("trainroof", "box(34.3, 3.15, 0.22)", [0, -1.95, 3.08], [0.725, 0.757, 0.690]);
part("trainband", "box(34.02, 0.06, 0.34)", [0, -0.485, 1.34], [0.753, 0.671, 0.478]);
for (let i = 0; i < 6; i++) part(`win${i}`, "box(1.55, 0.06, 1.0)", [-13.6 + i * 4.9, -0.47, 2.05], [0.16, 0.23, 0.26]);
part("doorframe", "box(1.5, 0.07, 2.5)", [3.5, -0.46, 1.28], [0.13, 0.19, 0.21]);
part("doorleft", "box(1.28, 0.05, 2.3)", [3.5, -0.43, 1.22], [0.29, 0.42, 0.40]);
part("doorglass", "box(1.0, 0.03, 0.9)", [3.5, -0.40, 1.85], [0.18, 0.27, 0.29]);

// cut-away canopy: far posts keep their height, the near edge is cut low and the roof
// flap is hinged on the far edge so it lifts away from the camera
part("canopyroof", "box(8, 3, 0.14)", [-6, 7.5, 3.0], [0.706, 0.663, 0.549]);
part("canopyface", "box(8.2, 3.15, 0.06)", [-6, 7.5, 2.9], [0.769, 0.725, 0.612]);
part("postA", "box(0.14, 0.14, 3.0)", [-9.7, 9, 1.5], [0.294, 0.322, 0.290]);
part("postB", "box(0.14, 0.14, 3.0)", [-2.3, 9, 1.5], [0.294, 0.322, 0.290]);
part("cutpostA", "box(0.14, 0.14, 0.8)", [-9.7, 6.1, 0.4], [0.294, 0.322, 0.290]);
part("cutpostB", "box(0.14, 0.14, 0.8)", [-2.3, 6.1, 0.4], [0.294, 0.322, 0.290]);

// bench, bin, wayfinding sign, queue posts
part("benchseat", "box(3.0, 0.55, 0.12)", [9, 5, 0.46], [0.616, 0.478, 0.333]);
part("benchback", "box(3.0, 0.12, 0.52)", [9, 5.25, 0.88], [0.616, 0.478, 0.333]);
part("benchlegA", "box(0.1, 0.44, 0.4)", [7.7, 5, 0.2], [0.243, 0.235, 0.208]);
part("benchlegB", "box(0.1, 0.44, 0.4)", [10.3, 5, 0.2], [0.243, 0.235, 0.208]);
part("bin", "box(0.5, 0.5, 0.9)", [5.6, 4.3, 0.45], [0.451, 0.522, 0.396]);
part("signpost", "box(0.1, 0.1, 2.5)", [7.2, 5.6, 1.25], [0.243, 0.235, 0.208]);
part("signpanel", "box(1.3, 0.1, 0.62)", [7.2, 5.6, 2.2], [0.945, 0.910, 0.827]);
part("qpostA", "box(0.08, 0.08, 0.9)", [-2.3, 3.05, 0.45], [0.243, 0.235, 0.208]);
part("qpostB", "box(0.08, 0.08, 0.9)", [2.5, 3.05, 0.45], [0.243, 0.235, 0.208]);
part("case", "box(0.4, 0.26, 0.56)", [-2.35, 3.7, 0.28], [0.318, 0.278, 0.243]);

writeFileSync(new URL("../film/sets/demo-isometric-picture-book.pipe", import.meta.url), L.join("\n") + "\n");
console.log(`${L.length} parts written`);
