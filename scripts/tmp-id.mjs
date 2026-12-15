import { listen } from "../engine/serve.mjs";
import { frame } from "../engine/render.mjs";
import { writeFile } from "node:fs/promises";
const { server, port } = await listen(0);
try {
  for (const [tag, q] of [
    ["withcar", { mode: "ride", h: 0.8, t: 0.5 }],
    ["nocar", { mode: "ride", h: 0.8, t: 0.5, nocar: 1 }],
    ["sun-behind", { mode: "ride", h: 0.8, t: 0.5, sx: -0.5, sy: 0.5, sz: -0.5 }],
  ]) {
    const f = await frame(port, 0, "/film/sets/climber.glb", [960, 540], "lift.html", q);
    await writeFile(`out/probe/id-${tag}.webp`, f.png);
    console.log(tag, "mean", f.pixels.mean.toFixed(4));
  }
} finally { server.close(); }
