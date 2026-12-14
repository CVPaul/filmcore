// One-time conversion: the 99 demo frames were PNG at ~1 MB each, and PNG is lossless -
// it cannot compress a watercolour wash or pencil grain. WebP at 92 still keeps the
// texture and cuts most of it.
//
// The pipeline emits WebP directly from here on, so this only ever runs over old frames.
import sharp from "sharp";
import { readdir, stat, unlink, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DEMO = join(ROOT, "demo");
const quality = Number(process.argv.includes("--quality") ? process.argv[process.argv.indexOf("--quality") + 1] : 92);
const dry = process.argv.includes("--dry");

const dirs = (await readdir(DEMO, { withFileTypes: true }))
  .filter((d) => d.isDirectory() && d.name !== "styles")
  .map((d) => d.name);

let before = 0;
let after = 0;
const rows = [];

for (const name of dirs) {
  const png = join(DEMO, name, "frame.png");
  if (!existsSync(png)) continue;
  const webp = join(DEMO, name, "frame.webp");
  const a = (await stat(png)).size;
  const buffer = await sharp(png).webp({ quality, effort: 6 }).toBuffer();
  before += a;
  after += buffer.length;
  rows.push({ name, a, b: buffer.length });
  if (!dry) {
    await writeFile(webp, buffer);
    await unlink(png);
  }
}

rows.sort((x, y) => y.a - x.b);
console.log(`${rows.length} frames: ${(before / 1048576).toFixed(1)} MB -> ${(after / 1048576).toFixed(1)} MB  (${((1 - after / before) * 100).toFixed(0)}% smaller)`);
console.log("biggest savings:");
for (const r of rows.slice(0, 5)) console.log(`  ${r.name.padEnd(22)} ${(r.a / 1024).toFixed(0)} -> ${(r.b / 1024).toFixed(0)} KB`);
console.log("worst savings:");
for (const r of rows.slice(-3)) console.log(`  ${r.name.padEnd(22)} ${(r.a / 1024).toFixed(0)} -> ${(r.b / 1024).toFixed(0)} KB`);
