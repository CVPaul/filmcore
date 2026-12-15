// Measures the shots that were actually delivered, not the ones that were intended.
// Every number here is computed from the frames on disk, so the report cannot drift from
// what the film looks like.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const name = process.argv.includes("--name") ? process.argv[process.argv.indexOf("--name") + 1] : "stress";
const work = join(ROOT, "out", "film", name);

const dirs = (await readdir(work, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);

async function grey(path) {
  // Downscale before differencing: the question is "is there visible change", not "did a
  // subpixel move", and 1920x1080 diffs are slow.
  const { data } = await sharp(path).resize(320, 180, { fit: "fill" }).greyscale().raw().toBuffer({ resolveWithObject: true });
  return data;
}

const report = [];
for (const id of dirs) {
  const dir = join(work, id);
  const files = (await readdir(dir)).filter((f) => f.endsWith(".webp")).sort();
  if (!files.length) continue;
  const diffs = [];
  let prev = null;
  let meanLumSum = 0;
  let stdSum = 0;
  for (const f of files) {
    const g = await grey(join(dir, f));
    let s = 0;
    for (let i = 0; i < g.length; i++) s += g[i];
    meanLumSum += s / g.length;
    // variance, for "is this frame empty"
    let v = 0;
    for (let i = 0; i < g.length; i++) v += (g[i] - s / g.length) ** 2;
    stdSum += Math.sqrt(v / g.length);
    if (prev) {
      let d = 0;
      for (let i = 0; i < g.length; i++) d += Math.abs(g[i] - prev[i]);
      diffs.push(d / g.length);
    }
    prev = g;
  }
  diffs.sort((a, b) => a - b);
  const median = diffs[Math.floor(diffs.length / 2)] ?? 0;
  const max = diffs[diffs.length - 1] ?? 0;
  report.push({
    shot: id,
    frames: files.length,
    meanLum: Number((meanLumSum / files.length).toFixed(1)),     // 0..255
    meanStdDev: Number((stdSum / files.length).toFixed(1)),      // low = flat frame
    diffMedian: Number(median.toFixed(2)),                       // 0..255
    diffMax: Number(max.toFixed(2)),
    spikeRatio: Number((max / Math.max(0.01, median)).toFixed(1)),
  });
}

console.log(JSON.stringify(report, null, 1));
await writeFile(join(work, "analysis.json"), JSON.stringify(report, null, 2));
