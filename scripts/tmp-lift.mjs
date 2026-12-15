import { listen } from "../engine/serve.mjs";
import { frame } from "../engine/render.mjs";
import { writeFile } from "node:fs/promises";

const cases = [
  ["base", { mode: "base", h: 0.004, t: 0 }],
  ["ride-low", { mode: "ride", h: 0.8, t: 0.5 }],
  ["ride-cloud", { mode: "ride", h: 2.6, t: 1.2 }],
  ["above", { mode: "above", h: 140, t: 0 }],
];

const { server, port } = await listen(0);
try {
  for (const [tag, q] of cases) {
    const f = await frame(port, 0, "/film/sets/climber.glb", [960, 540], "lift.html", q);
    await writeFile(`out/probe/lift-${tag}.webp`, f.png);
    console.log(tag.padEnd(11), "mean", f.pixels.mean.toFixed(3), "dark", f.pixels.dark.toFixed(3));
  }
} finally {
  server.close();
}
