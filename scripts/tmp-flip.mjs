import { listen } from "../engine/serve.mjs";
import { frame } from "../engine/render.mjs";
import { writeFile } from "node:fs/promises";
const { server, port } = await listen(0);
try {
  for (const [tag, q] of [
    ["a-normal", { mode: "ride", h: 0.8, t: 0.5 }],
    ["b-flipped", { mode: "ride", h: 0.8, t: 0.5, flipnormals: 1 }],
  ]) {
    const f = await frame(port, 0, "/film/sets/climber.glb", [960, 540], "lift.html", q);
    await writeFile(`out/probe/flip-${tag}.webp`, f.png);
    console.log(tag, "mean", f.pixels.mean.toFixed(4));
  }
} finally { server.close(); }
