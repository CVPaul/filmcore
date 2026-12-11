// Failures are the product. This walks the failed demos and asks the agent to write a
// skill draft for each one, then stops: a draft is not a check until a human approves it.
//
// Costs money per draft, so it is opt-in and budgeted.
import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SERVICE = process.env.FILMCORE_SERVICE ?? "http://127.0.0.1:4319";
const DEMO = join(ROOT, "demo");
const DRAFTS = join(DEMO, "drafts.json");

const argv = process.argv.slice(2);
const arg = (name, fallback) => {
  const at = argv.indexOf(`--${name}`);
  return at >= 0 ? argv[at + 1] : fallback;
};
const limit = Number(arg("limit", 3));

const state = existsSync(join(DEMO, "state.json"))
  ? JSON.parse(await readFile(join(DEMO, "state.json"), "utf-8"))
  : { done: {} };
const done = existsSync(DRAFTS) ? JSON.parse(await readFile(DRAFTS, "utf-8")) : {};

const failed = Object.entries(state.done).filter(([, d]) => d.status !== "ok" && d.taskId);

console.log(`failed runs: ${failed.length}, already drafted: ${Object.keys(done).length}`);

let made = 0;
for (const [folder, run] of failed) {
  if (done[folder]) continue;
  if (made >= limit) {
    console.log(`\nlimit ${limit} reached`);
    break;
  }
  process.stdout.write(`${folder.padEnd(22)} drafting... `);
  try {
    const response = await fetch(`${SERVICE}/tasks/${run.taskId}/draft-skill`, { method: "POST" });
    const proposal = await response.json();
    if (proposal.id) {
      done[folder] = { proposalId: proposal.id, slug: proposal.slug, title: proposal.title };
      await writeFile(DRAFTS, `${JSON.stringify(done, null, 2)}\n`, "utf-8");
      made += 1;
      console.log(`proposal ${proposal.id} -> ${proposal.slug}`);
    } else {
      console.log(`no draft: ${proposal.error}`);
      done[folder] = { error: proposal.error };
      await writeFile(DRAFTS, `${JSON.stringify(done, null, 2)}\n`, "utf-8");
    }
  } catch (error) {
    console.log(`failed: ${error.message}`);
  }
}

console.log(`\nnew proposals: ${made}. They are waiting at GET /approvals - nothing runs until a human approves.`);
