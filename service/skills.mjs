// A skill is a predicate plus the paragraph that explains it. The paragraph is for the
// human reviewing the system; the predicate is what actually runs.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/;

export function parseSkill(source) {
  const match = FRONTMATTER.exec(source);
  if (!match) throw new Error("skill: missing frontmatter");
  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const at = line.indexOf(":");
    if (at < 0) continue;
    const key = line.slice(0, at).trim();
    let value = line.slice(at + 1).trim();
    if (value.startsWith("[") && value.endsWith("]")) {
      value = value.slice(1, -1).split(",").map((s) => s.trim()).filter(Boolean);
    }
    meta[key] = value;
  }
  return { meta, prose: match[2].trim() };
}

export function serializeSkill(meta, prose) {
  const lines = Object.entries(meta).map(([k, v]) => `${k}: ${Array.isArray(v) ? `[${v.join(", ")}]` : v}`);
  return `---\n${lines.join("\n")}\n---\n${prose}\n`;
}

export async function loadSkills(root) {
  const dir = join(root, "skills");
  if (!existsSync(dir)) return [];
  const entries = await readdir(dir, { withFileTypes: true });
  const skills = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const file = join(dir, entry.name, "SKILL.md");
    if (!existsSync(file)) continue;
    const { meta, prose } = parseSkill(await readFile(file, "utf-8"));
    const slug = meta.slug ?? entry.name;
    const applies = meta.applies ?? ["*"];
    const skill = {
      slug,
      title: meta.title ?? slug,
      status: meta.status ?? "draft",
      applies: Array.isArray(applies) ? applies : [applies],
      fired: Number(meta.fired ?? 0),
      confirmed: Number(meta.confirmed ?? 0),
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

/** Run every active check that applies to this task kind. Inactive skills never block. */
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

/** Persist counters back into the skill's frontmatter. */
export async function bumpSkill(skills, slug, patch) {
  const skill = skills.find((s) => s.slug === slug);
  if (!skill) return null;
  const meta = {
    slug: skill.slug,
    title: skill.title,
    status: patch.status ?? skill.status,
    applies: skill.applies,
    fired: (patch.fired ?? skill.fired) + (patch.addFired ?? 0),
    confirmed: (patch.confirmed ?? skill.confirmed) + (patch.addConfirmed ?? 0),
  };
  Object.assign(skill, { status: meta.status, fired: meta.fired, confirmed: meta.confirmed });
  await writeFile(skill.file, serializeSkill(meta, skill.prose), "utf-8");
  return skill;
}
