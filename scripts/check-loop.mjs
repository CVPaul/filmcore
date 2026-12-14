// A loop is a claim about two specific frames, so measure them instead of trusting the maths.
// frame 0 and the frame after the last one are the same instant of the cycle; if the
// difference between f0000 and f0001 is the same size as the difference between f0239 and
// f0000, the seam is as small as any other frame step and cannot be seen.
import sharp from "sharp";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = join(ROOT, "out", "short", "frames", process.argv[2] || "rotunda");

async function raw(name) {
  const { data, info } = await sharp(join(dir, name)).raw().toBuffer({ resolveWithObject: true });
  return { data, info };
}
function diff(a, b) {
  let sum = 0;
  for (let i = 0; i < a.data.length; i += 3) {
    sum += Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]);
  }
  return sum / ((a.data.length / 3) * 3) / 255;
}

const files = (await sharp(join(dir, "f0000.webp")).stats().catch(() => null), null);
void files;

const f0 = await raw("f0000.webp");
const f1 = await raw("f0001.webp");
const fl = await raw("f0239.webp");
const fl1 = await raw("f0238.webp");

const step = diff(f0, f1);
const wrap = diff(fl, f0);
const prev = diff(fl1, fl);

console.log(JSON.stringify({
  size: `${f0.info.width}x${f0.info.height}`,
  "0 -> 1 (normal frame step)": Number(step.toFixed(5)),
  "238 -> 239 (normal frame step)": Number(prev.toFixed(5)),
  "239 -> 0 (the loop seam)": Number(wrap.toFixed(5)),
  verdict: wrap <= Math.max(step, prev) * 1.6 ? "seamless: the wrap is no bigger than a normal step" : "visible seam",
}, null, 2));
