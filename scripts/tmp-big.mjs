import { listen } from "../engine/serve.mjs";
import { frame } from "../engine/render.mjs";
import { writeFile } from "node:fs/promises";
const { server, port } = await listen(0);
try {
  for (const [tag, passes] of [["r", "r"], ["rbl", "rbl"]]) {
    const f = await frame(port, 0, "/film/sets/climber2.glb", [1920, 804], "cinema.html", { mode: "pad", h: 60, t: 0, post: 1, passes });
    await writeFile(`out/probe/big-${tag}.webp`, f.png);
    console.log(tag.padEnd(4), "mean", f.pixels.mean.toFixed(4), "bytes", f.png.length);
  }
} finally { server.close(); }
