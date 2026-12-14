// Append-only JSONL. Nothing is ever edited in place: a correction is a new record that
// supersedes an older id, so the whole history of what the system believed stays readable.
import { appendFile, mkdir, readFile, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";

const FILES = { tasks: "tasks.jsonl", lessons: "lessons.jsonl", feedback: "feedback.jsonl", approvals: "approvals.jsonl" };

export class Store {
  constructor(root) {
    this.dir = join(root, ".state");
  }

  async init() {
    await mkdir(this.dir, { recursive: true });
  }

  async append(kind, record) {
    const file = FILES[kind];
    if (!file) throw new Error(`store: unknown record kind ${kind}`);
    await this.init();
    await appendFile(join(this.dir, file), `${JSON.stringify(record)}\n`, "utf-8");
    return record;
  }

  /** Append-only log, but readers want the current state: one row per id, last wins. */
  async latestUnique(kind) {
    const rows = await this.latest(kind);
    const map = new Map();
    for (const row of rows) map.set(row.id, row);
    return [...map.values()];
  }

  async all(kind) {
    const file = join(this.dir, FILES[kind]);
    if (!existsSync(file)) return [];
    const text = await readFile(file, "utf-8");
    return text
      .split("\n")
      .filter((line) => line.trim().length > 0)
      .map((line) => JSON.parse(line));
  }

  /** Latest record per id; later records supersede earlier ones. */
  async latest(kind) {
    const byId = new Map();
    for (const record of await this.all(kind)) {
      if (record.supersedes) byId.delete(record.supersedes);
      byId.set(record.id, record);
    }
    return [...byId.values()];
  }

  async get(kind, id) {
    const records = await this.latest(kind);
    return records.find((record) => record.id === id) ?? null;
  }
}

/** Per-day rollup: the number this whole system is judged by. */
export function metrics(tasks, feedback) {
  const byDay = new Map();
  for (const task of tasks) {
    const day = (task.created ?? "").slice(0, 10);
    if (!byDay.has(day)) byDay.set(day, { day, tasks: 0, firstPass: 0, violations: {} });
    const row = byDay.get(day);
    row.tasks += 1;
    if (task.status === "ok") row.firstPass += 1;
    for (const violation of task.violations ?? []) {
      row.violations[violation.skill] = (row.violations[violation.skill] ?? 0) + 1;
    }
  }
  const rows = [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day));
  for (const row of rows) row.firstPassRate = row.tasks === 0 ? null : row.firstPass / row.tasks;

  const scored = feedback.filter((record) => typeof record.score === "number");
  return {
    days: rows,
    tasks: tasks.length,
    firstPassRate: tasks.length === 0 ? null : tasks.filter((t) => t.status === "ok").length / tasks.length,
    meanScore: scored.length === 0 ? null : scored.reduce((sum, r) => sum + r.score, 0) / scored.length,
    feedbackCount: scored.length,
  };
}

export async function stateFiles(root) {
  const dir = join(root, ".state");
  return existsSync(dir) ? await readdir(dir) : [];
}
