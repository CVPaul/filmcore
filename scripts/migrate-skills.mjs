// One-off: move skills to the layout Claude Code reads, and move the service's
// bookkeeping out of SKILL.md into .state/skills.json. SKILL.md belongs to the agent now.
import { mkdir, readFile, readdir, writeFile, cp, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const from = join(ROOT, "skills");
const to = join(ROOT, ".claude", "skills");
const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/;

const state = { skills: {} };

for (const entry of await readdir(from, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const source = await readFile(join(from, entry.name, "SKILL.md"), "utf-8");
  const match = FRONTMATTER.exec(source);
  if (!match) continue;
  const meta = Object.fromEntries(
    match[1].split(/\r?\n/).filter((l) => l.includes(":")).map((l) => {
      const at = l.indexOf(":");
      return [l.slice(0, at).trim(), l.slice(at + 1).trim()];
    }),
  );
  const body = match[2].trim();
  const firstLine = body.split(/\r?\n/).find((l) => l.trim().length > 0) ?? "";
  const description = `${meta.title}。${firstLine}`.slice(0, 300);

  await mkdir(join(to, entry.name), { recursive: true });
  await writeFile(
    join(to, entry.name, "SKILL.md"),
    `---\nname: ${entry.name}\ndescription: ${description}\n---\n\n${body}\n`,
    "utf-8",
  );
  if (existsSync(join(from, entry.name, "check.mjs"))) {
    await cp(join(from, entry.name, "check.mjs"), join(to, entry.name, "check.mjs"));
  }
  state.skills[entry.name] = {
    status: meta.status ?? "draft",
    applies: (meta.applies ?? "[*]").replace(/[[\]]/g, "").split(",").map((s) => s.trim()).filter(Boolean),
    title: meta.title ?? entry.name,
    fired: Number(meta.fired ?? 0),
    confirmed: Number(meta.confirmed ?? 0),
  };
  console.log(`migrated ${entry.name}`);
}

await mkdir(join(ROOT, ".state"), { recursive: true });
await writeFile(join(ROOT, ".state", "skills.json"), `${JSON.stringify(state, null, 2)}\n`, "utf-8");
await rm(from, { recursive: true, force: true });
console.log(`state: ${Object.keys(state.skills).length} skills`);
