// Filmcore as a service: you submit a task, the service produces artifacts and runs every
// active check, you score the result. The score is what lets a lesson become a skill.
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { Store, metrics } from "./store.mjs";
import { loadSkills, runChecks, bumpSkill } from "./skills.mjs";
import { compileSet, renderFrames, readStage } from "./runner.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const store = new Store(ROOT);

const now = () => new Date().toISOString();

async function executeTask(task) {
  const skills = await loadSkills(ROOT);
  const record = { id: randomUUID().slice(0, 8), created: now(), ...task, violations: [], artifacts: {} };

  if (task.pipe) {
    const compiled = await compileSet(ROOT, task.set ?? "task", task.pipe);
    record.artifacts.set = compiled.glb ?? null;
    record.artifacts.evalLog = compiled.evalLog ?? "";
    if (!compiled.ok) {
      record.status = "error";
      record.error = compiled.error ?? "sculta failed";
      return record;
    }
  }

  const set = `${task.set ?? "task"}.glb`;
  const times = task.times ?? [0];
  let frames = [];
  try {
    frames = await renderFrames(ROOT, set, times);
    record.artifacts.frames = frames.map((f) => ({ t: f.t, file: f.file, pixels: f.pixels, bytes: f.bytes }));
  } catch (error) {
    record.status = "error";
    record.error = `render failed: ${error.message}`;
    return record;
  }

  const stageHtml = await readStage(ROOT);
  const ctx = { pipe: task.pipe ?? "", evalLog: record.artifacts.evalLog, frames, stageHtml, ...(task.ctx ?? {}) };
  // Checks follow the artifacts, not the label: a task with a pipe has a set to validate.
  const kinds = [task.kind ?? "render", ...(task.pipe ? ["set"] : [])];
  const { violations, ran } = await runChecks(skills, kinds, ctx);
  record.checksRun = ran;
  record.violations = violations;
  record.status = violations.length === 0 ? "ok" : "violations";

  for (const violation of violations) {
    await bumpSkill(skills, violation.skill, { addFired: 1 });
    await store.append("lessons", {
      id: randomUUID().slice(0, 8),
      created: now(),
      taskId: record.id,
      skill: violation.skill,
      message: violation.message,
      fix: violation.fix ?? null,
    });
  }
  return record;
}

function send(response, status, body) {
  const payload = JSON.stringify(body, null, 2);
  response.writeHead(status, { "content-type": "application/json; charset=utf-8", "content-length": Buffer.byteLength(payload) });
  response.end(payload);
}

async function readBody(request) {
  let text = "";
  for await (const chunk of request) text += chunk;
  if (text.trim().length === 0) return {};
  return JSON.parse(text);
}

const routes = [
  ["GET", /^\/health$/, async () => ({ status: "ok", root: ROOT })],

  ["GET", /^\/skills$/, async () => {
    const skills = await loadSkills(ROOT);
    return skills.map(({ slug, title, status, applies, fired, confirmed }) => ({ slug, title, status, applies, fired, confirmed }));
  }],

  ["GET", /^\/skills\/([\w-]+)$/, async ([slug]) => {
    const skills = await loadSkills(ROOT);
    const skill = skills.find((s) => s.slug === slug);
    return skill ? { slug: skill.slug, title: skill.title, status: skill.status, fired: skill.fired, confirmed: skill.confirmed, prose: skill.prose } : null;
  }],

  ["POST", /^\/tasks$/, async (_params, body) => {
    const record = await executeTask(body);
    await store.append("tasks", record);
    return record;
  }],

  ["GET", /^\/tasks$/, async () => (await store.latest("tasks")).map((t) => ({ id: t.id, created: t.created, kind: t.kind, status: t.status, violations: (t.violations ?? []).map((v) => v.skill) }))],

  ["GET", /^\/tasks\/([\w-]+)$/, async ([id]) => store.get("tasks", id)],

  ["POST", /^\/tasks\/([\w-]+)\/feedback$/, async ([id], body) => {
    const task = await store.get("tasks", id);
    if (!task) return { error: "no such task" };
    const feedback = {
      id: randomUUID().slice(0, 8),
      created: now(),
      taskId: id,
      score: body.score,
      verdict: body.verdict ?? "note",
      notes: body.notes ?? "",
    };
    await store.append("feedback", feedback);

    const skills = await loadSkills(ROOT);
    if (feedback.verdict === "accept" && Number(feedback.score) >= 4) {
      for (const slug of task.checksRun ?? []) await bumpSkill(skills, slug, { addConfirmed: 1 });
    }
    if (feedback.verdict === "revise" && feedback.notes) {
      await store.append("lessons", {
        id: randomUUID().slice(0, 8),
        created: now(),
        taskId: id,
        skill: null,
        signature: feedback.notes.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim().split(/\s+/).slice(0, 8).join(" "),
        message: feedback.notes,
        source: "feedback",
      });
    }
    return feedback;
  }],

  ["GET", /^\/metrics$/, async () => {
    const tasks = await store.latest("tasks");
    const feedback = await store.latest("feedback");
    const lessons = await store.latest("lessons");
    const bySignature = new Map();
    for (const lesson of lessons) {
      if (!lesson.signature) continue;
      bySignature.set(lesson.signature, (bySignature.get(lesson.signature) ?? 0) + 1);
    }
    const candidates = [...bySignature.entries()].filter(([, count]) => count >= 2).map(([signature, count]) => ({ signature, count }));
    return { ...metrics(tasks, feedback), lessons: lessons.length, skillCandidates: candidates };
  }],
];

export function start(port = Number(process.env.FILMCORE_PORT ?? 4319)) {
  const server = createServer(async (request, response) => {
    const url = new URL(request.url ?? "/", "http://127.0.0.1");
    for (const [method, pattern, handler] of routes) {
      if (request.method !== method) continue;
      const match = pattern.exec(url.pathname);
      if (!match) continue;
      try {
        const body = method === "POST" ? await readBody(request) : {};
        const result = await handler(match.slice(1), body);
        if (result === null) return send(response, 404, { error: "not found" });
        return send(response, 200, result);
      } catch (error) {
        return send(response, 500, { error: error.message });
      }
    }
    send(response, 404, { error: `no route for ${request.method} ${url.pathname}` });
  });
  server.listen(port, "127.0.0.1", () => {
    console.log(`filmcore service: http://127.0.0.1:${port}`);
    console.log(`  POST /tasks  GET /tasks  POST /tasks/:id/feedback  GET /skills  GET /metrics`);
  });
  return server;
}

if (process.argv[1] && process.argv[1].endsWith("server.mjs")) start();
