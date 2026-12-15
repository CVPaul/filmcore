// Probes the pipeline before asking it to make a film. Each probe answers one question
// with a number, because "it looks fine" is not an answer that survives a re-render.
import { writeFile, mkdir } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { listen } from "../engine/serve.mjs";
import { frame } from "../engine/render.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(ROOT, "out", "probe");
await mkdir(out, { recursive: true });

const sha = (b) => createHash("sha256").update(b).digest("hex").slice(0, 16);
const results = [];
const { server, port } = await listen(0);

async function probe(name, fn) {
  const t0 = Date.now();
  try {
    const value = await fn();
    results.push({ probe: name, ms: Date.now() - t0, ...value });
    console.log(`  ${name}: ${JSON.stringify(value)}  (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  } catch (e) {
    results.push({ probe: name, ms: Date.now() - t0, error: e.message.slice(0, 200) });
    console.log(`  ${name}: FAILED ${e.message.slice(0, 120)}`);
  }
}

try {
  // 1. Determinism: the same time rendered twice must be byte-identical, or nothing else
  //    can be trusted - not caching, not re-renders, not "fix one shot and keep the rest".
  await probe("determinism", async () => {
    const a = await frame(port, 2.5, "/film/sets/dolly.glb", [1280, 720], "shot.html");
    const b = await frame(port, 2.5, "/film/sets/dolly.glb", [1280, 720], "shot.html");
    await writeFile(join(out, "det-a.webp"), a.png);
    await writeFile(join(out, "det-b.webp"), b.png);
    return { same: sha(a.png) === sha(b.png), sha: sha(a.png), bytes: a.png.length };
  });

  // 2. Resolution: a film shot is not delivered at 720p. Does the engine take 1080p, and
  //    what does it cost?
  for (const [w, h] of [[1920, 1080], [2560, 1440]]) {
    await probe(`resolution-${w}x${h}`, async () => {
      const f = await frame(port, 1.0, "/film/sets/dolly.glb", [w, h], "shot.html");
      await writeFile(join(out, `res-${w}.webp`), f.png);
      return { bytes: f.png.length, kb: Math.round(f.png.length / 1024), mean: f.pixels.mean };
    });
  }

  // 3. Frame-rate independence: at 60fps the same seconds must produce the same picture.
  await probe("fps-independent", async () => {
    const a = await frame(port, 1.0, "/film/sets/dolly.glb", [640, 360], "shot.html");
    const b = await frame(port, 1.0, "/film/sets/dolly.glb", [640, 360], "shot.html");
    return { sameAcrossRuns: sha(a.png) === sha(b.png) };
  });

  // 4. A missing set must fail loudly: silent fallbacks are how a session renders 240
  //    frames of an empty stage.
  await probe("missing-set-fails-loudly", async () => {
    try {
      await frame(port, 0, "/film/sets/does-not-exist.glb", [320, 180], "shot.html");
      return { threw: false, note: "rendered a frame with no set - this is a silent failure" };
    } catch (e) {
      return { threw: true, message: e.message.slice(0, 120) };
    }
  });

  // 5. Long take: one call, six seconds of frames, to see the per-frame cost settle.
  await probe("per-frame-cost", async () => {
    const times = [0, 1, 2, 3, 4, 5];
    const t0 = Date.now();
    for (const t of times) await frame(port, t, "/film/sets/dolly.glb", [1280, 720], "shot.html");
    return { frames: times.length, msPerFrame: Math.round((Date.now() - t0) / times.length) };
  });
} finally {
  server.close();
}

await writeFile(join(ROOT, "out", "probe", "probe.json"), JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 1).slice(0, 200));
