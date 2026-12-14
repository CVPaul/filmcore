// Turn the lemo-opuscar style index into a catalog filmcore can run.
// The index is generated from styles/*/style.json; the table is the stable machine view.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = process.argv[2] ?? join(ROOT, "out", "styles-index.md");
const text = await readFile(source, "utf-8");

const CATEGORY = /^## (.+)$/;
const ROW = /^\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*\[`([\w-]+)`\]\([^)]+\)\s*\|\s*([^|]*?)\s*\|\s*([^|]*?)\s*\|$/;

const rows = [];
let category = "";
for (const line of text.split(/\r?\n/)) {
  const cat = CATEGORY.exec(line);
  if (cat) {
    // "Edit & Documentary · 剪辑纪实" -> keep both halves
    const [en, zh] = cat[1].split("·").map((s) => s.trim());
    category = ` ${zh ?? en} ${en ?? ""}`.trim();
    continue;
  }
  if (!line.startsWith("|")) continue;
  const m = ROW.exec(line);
  if (!m) continue;
  const [, style, zh, folder, demo, formerly] = m;
  if (style === "Style") continue;
  rows.push({
    n: rows.length + 1,
    category,
    style: style.trim(),
    zh: zh.trim(),
    folder: folder.trim(),
    demo: demo.replace(/\*/g, "").trim(),
    formerly: formerly.trim() || null,
  });
}

// Which renderer can this style actually live in?
// `stage3d`: Sculta geometry + three.js, which is all filmcore has today.
// `flat2d`: typography, line art, screen graphics — needs a 2D layer we do not have.
const FLAT = new Set([
  "caption-news", "newsreel", "countdown", "telestrator", "news-package",
  "one-line", "whiteboard", "chalkboard", "sketchnote", "stick-explainer", "ipad-sketch",
  "marker-paper", "colored-pencil", "urban-sketch", "type-explainer", "data-viz",
]);
for (const row of rows) {
  row.renderer = FLAT.has(row.folder) ? "flat2d" : "stage3d";
}

const out = join(ROOT, "demo", "catalog.json");
await mkdir(dirname(out), { recursive: true });
await writeFile(out, `${JSON.stringify({ source: "lemo-opuscar/styles/README.md", count: rows.length, styles: rows }, null, 2)}\n`, "utf-8");

const byCategory = rows.reduce((acc, r) => ((acc[r.category] = (acc[r.category] ?? 0) + 1), acc), {});
console.log(`catalog: ${rows.length} styles`);
for (const [name, count] of Object.entries(byCategory)) console.log(`  ${count}\t${name}`);
console.log(`stage3d: ${rows.filter((r) => r.renderer === "stage3d").length}  flat2d: ${rows.filter((r) => r.renderer === "flat2d").length}`);
