// The style briefs are CC-BY-NC-4.0, so they do not live in this repository. Fetch them
// on demand; they land in demo/styles/ which is gitignored.
import { mkdir, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const run = promisify(execFile);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIR = join(ROOT, "demo", "styles");
const BASE = "https://raw.githubusercontent.com/lemomo-ai/lemo-opuscar/main/styles";
const PROXY = process.env.FILMCORE_PROXY ?? "http://127.0.0.1:8899";

const catalog = JSON.parse(await readFile(join(ROOT, "demo", "catalog.json"), "utf-8"));
const only = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1].split(",") : null;
const wanted = catalog.styles.filter((s) => (only ? only.includes(s.folder) : true));

await mkdir(DIR, { recursive: true });
let got = 0, skipped = 0, failed = [];

for (const style of wanted) {
  const file = join(DIR, `${style.folder}.md`);
  if (existsSync(file) && !process.argv.includes("--force")) {
    skipped += 1;
    continue;
  }
  const args = ["-s", "-o", file];
  if (PROXY) args.push("-x", PROXY);
  args.push(`${BASE}/${style.folder}/STYLE.md`);
  try {
    await run("curl.exe", args, { windowsHide: true });
    got += 1;
    process.stdout.write(".");
  } catch (error) {
    failed.push(style.folder);
  }
}

console.log(`\nfetched ${got}, already had ${skipped}${failed.length ? `, failed: ${failed.join(", ")}` : ""}`);
console.log("These are CC-BY-NC-4.0 material by Lemomo (LemoLab). See demo/NOTICE.md.");
