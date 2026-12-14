// Skills live where Claude Code reads them (`.claude/skills/<slug>/`), so the working
// agent gets them for free. This module is the other consumer: it runs the `check.mjs`
// next to each SKILL.md, and keeps its bookkeeping in .state so SKILL.md stays clean.
import { readdir, readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

export function parseSkill(source) {
  const match = FRONTMATTER.exec(source);
  if (!match) throw new Error("skill: missing frontmatter");
  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const at = line.indexOf(":");
    if (at < 0) continue;
    meta[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  }
  return { meta, prose: match[2].trim() };
}

export function serializeSkill(meta, prose) {
  const lines = Object.entries(meta).map(([key, value]) => `${key}: ${value}`);
  return `---\n${lines.join("\n")}\n---\n\n${prose}\n`;
}

const stateFile = (root) => join(root, ".state", "skills.json");

export async function loadState(root) {
  const file = stateFile(root);
  if (!existsSync(file)) return { skills: {} };
  return JSON.parse(await readFile(file, "utf-8"));
}

export async function saveState(root, state) {
  await mkdir(join(root, ".state"), { recursive: true });
  await writeFile(stateFile(root), `${JSON.stringify(state, null, 2)}\n`, "utf-8");
}

export async function loadSkills(root) {
  const dir = join(root, ".claude", "skills");
  if (!existsSync(dir)) return [];
  const state = await loadState(root);
  const skills = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const file = join(dir, entry.name, "SKILL.md");
    if (!existsSync(file)) continue;
    const { meta, prose } = parseSkill(await readFile(file, "utf-8"));
    const book = state.skills[entry.name] ?? {};
    const skill = {
      slug: entry.name,
      title: book.title ?? meta.name ?? entry.name,
      description: meta.description ?? "",
      status: book.status ?? "active",
      applies: book.applies ?? ["*"],
      fired: book.fired ?? 0,
      confirmed: book.confirmed ?? 0,
      prose,
      dir: join(dir, entry.name),
      file,
    };
    const checkFile = join(skill.dir, "check.mjs");
    if (existsSync(checkFile)) {
      const module = await import(`${pathToFileURL(checkFile).href}?v=${Date.now()}`);
      skill.check = module.check;
    }
    skills.push(skill);
  }
  return skills.sort((a, b) => a.slug.localeCompare(b.slug));
}

/** Run every active check that applies to these artifact kinds. */
export async function runChecks(skills, kinds, ctx) {
  const wanted = Array.isArray(kinds) ? kinds : [kinds];
  const violations = [];
  const ran = [];
  for (const skill of skills) {
    if (skill.status !== "active" || typeof skill.check !== "function") continue;
    if (!wanted.some((kind) => skill.applies.includes(kind)) && !skill.applies.includes("*")) continue;
    ran.push(skill.slug);
    let violation;
    try {
      violation = await skill.check(ctx);
    } catch (error) {
      violation = { message: `check threw: ${error.message}`, fix: "fix the check itself" };
    }
    if (violation) violations.push({ skill: skill.slug, title: skill.title, ...violation });
  }
  return { violations, ran };
}

/** Bookkeeping only: SKILL.md is the agent's file, counters are the service's. */
export async function bumpSkill(root, slug, patch) {
  const state = await loadState(root);
  const book = state.skills[slug] ?? { status: "active", applies: ["*"], fired: 0, confirmed: 0 };
  const next = {
    ...book,
    fired: (book.fired ?? 0) + (patch.addFired ?? 0),
    confirmed: (book.confirmed ?? 0) + (patch.addConfirmed ?? 0),
  };
  if (patch.status) next.status = patch.status;
  state.skills[slug] = next;
  await saveState(root, state);
  return next;
}

/** Write a new skill into the agent's directory and register it with the service. */
export async function writeSkill(root, { slug, title, description, prose, applies = ["set", "render"], status = "draft" }) {
  const dir = join(root, ".claude", "skills", slug);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, "SKILL.md"), serializeSkill({ name: slug, description }, prose), "utf-8");
  const state = await loadState(root);
  state.skills[slug] = { status, applies, title, fired: 0, confirmed: 0 };
  await saveState(root, state);
  return { slug, title, status, dir };
}

/** Remove a rejected draft from the agent's directory. */
export async function dropSkill(root, slug) {
  const dir = join(root, ".claude", "skills", slug);
  const { rm } = await import("node:fs/promises");
  await rm(dir, { recursive: true, force: true });
  const state = await loadState(root);
  delete state.skills[slug];
  await saveState(root, state);
  return { slug, removed: true };
}
