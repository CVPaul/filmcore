import { listen } from "../engine/serve.mjs";
import { frame } from "../engine/render.mjs";
import { writeFile } from "node:fs/promises";
const { server, port } = await listen(0);
try {
  for (const [tag, extra] of [
    ["a-flat", { mode: "pad", h: 60, t: 0 }],
    ["b-post", { mode: "pad", h: 60, t: 0, post: 1 }],
  ]) {
    const f = await frame(port, 0, "/film/sets/climber2.glb", [1920, 804], "cinema.html", extra);
    await writeFile(`out/probe/cmp-${tag}.webp`, f.png);
    console.log(tag, "mean", f.pixels.mean.toFixed(3), f.attempts + " attempts");
  }
} finally { server.close(); }
