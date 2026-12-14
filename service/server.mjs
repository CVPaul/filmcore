// Filmcore as a service. A task can be a brief (Claude Code does the work) or a direct
// pipe (the caller already wrote it). Either way the checks run, and a violation or a
// review note can become a proposed skill — which does nothing until a human approves it.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { Store, metrics } from "./store.mjs";
import { loadSkills, runChecks, bumpSkill, writeSkill } from "./skills.mjs";
import { compileSet, renderFrames, readStage } from "./runner.mjs";
import { runAgent, draftSkill } from "./agent.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const store = new Store(ROOT);
const now = () => new Date().toISOString();
const id = () => randomUUID().slice(0, 8);

async function propose(taskId, draft, reason) {
  const record = {
    id: id(),
    created: now(),
    taskId,
    reason,
    slug: draft.slug,
    title: draft.title,
    description: draft.description ?? draft.title,
    prose: draft.prose,
    applies: draft.applies ?? ["set", "render"],
    status: "pending",
  };
  await store.append("approvals", record);
  return record;
}

async function executeTask(task, presetId) {
  const record = { id: presetId ?? id(), created: now(), kind: task.kind ?? "render", ...task, violations: [], artifacts: {} };

  if (task.brief) {
    const agent = await runAgent(ROOT, { brief: task.brief, model: task.model, timeoutMs: task.timeoutMs, maxTurns: task.maxTurns });
    record.agent = {
      ok: agent.ok, timedOut: agent.timedOut, ms: agent.ms, turns: agent.turns,
      costUsd: agent.costUsd, sessionId: agent.sessionId, result: agent.result,
    };
    // Do not bail out here: whatever the agent left on disk is evidence, and a check that
    // fires on a half-finished attempt is worth more than a bare "it timed out".
    record.agentOk = agent.ok;
    if (!agent.ok) record.error = agent.timedOut ? "the agent timed out" : (agent.result || agent.stderr);
  }

  if (task.pipe) {
    const compiled = await compileSet(ROOT, task.set ?? `task-${record.id}`, task.pipe);
    record.artifacts.set = compiled.glb ?? null;
    record.artifacts.evalLog = compiled.evalLog ?? "";
    if (!compiled.ok) {
      record.status = "error";
      record.error = compiled.error ?? "sculta failed";
      return record;
    }
  }

  // An agent edits files directly, so the pipe never arrives in the request. Re-read it
  // and compile it ourselves: without the eval log, the geometry checks are blind.
  if (!task.pipe && task.set) {
    const source = await readFile(join(ROOT, "film", "sets", `${task.set}.pipe`), "utf-8").catch(() => null);
    if (source) {
      const compiled = await compileSet(ROOT, task.set, source);
      record.artifacts.evalLog = compiled.evalLog;
      if (!compiled.ok) {
        record.status = "error";
        record.error = compiled.error ?? "the agent left a set that does not compile";
        return record;
      }
    }
  }

  const set = task.set ? `${task.set}.glb` : "hall.glb";
  const times = task.times ?? (task.brief ? [] : [0]);
  let frames = [];
  if (times.length > 0) {
    try {
      frames = await renderFrames(ROOT, set, times);
      record.artifacts.frames = frames.map((f) => ({ t: f.t, file: f.file, pixels: f.pixels, bytes: f.bytes }));
    } catch (error) {
      record.status = "error";
      record.error = `render failed: ${error.message}`;
      return record;
    }
  }

  const stageHtml = await readStage(ROOT);
  const kinds = [task.kind ?? "render", ...(task.pipe || record.artifacts.evalLog ? ["set"] : [])];
  const ctx = { pipe: task.pipe ?? (await readFile(join(ROOT, "film", "sets", `${task.set}.pipe`), "utf-8").catch(() => "")), evalLog: record.artifacts.evalLog, frames: record.artifacts.frames ?? [], stageHtml };
  const { violations, ran } = await runChecks(await loadSkills(ROOT), kinds, ctx);
  record.checksRun = ran;
  record.violations = violations;
  // Judge the artifact, not the process. Two runs were marked failed after they had already
  // produced a good frame; the only thing missing was the closing report.
  const produced = (record.artifacts.frames ?? []).length > 0;
  record.truncated = record.agentOk === false;
  record.status = violations.length > 0 ? "violations" : produced ? "ok" : "error";

  for (const violation of violations) {
    await bumpSkill(ROOT, violation.skill, { addFired: 1 });
    await store.append("lessons", {
      id: id(), created: now(), taskId: record.id, skill: violation.skill,
      message: violation.message, fix: violation.fix ?? null,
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
  return text.trim() ? JSON.parse(text) : {};
}

const routes = [
  ["GET", /^\/health$/, async () => ({ status: "ok", root: ROOT })],

  ["GET", /^\/skills$/, async () => {
    const skills = await loadSkills(ROOT);
    return skills.map(({ slug, title, status, applies, fired, confirmed, description }) => ({ slug, title, description, status, applies, fired, confirmed }));
  }],

  ["GET", /^\/skills\/([\w-]+)$/, async ([slug]) => {
    const skill = (await loadSkills(ROOT)).find((s) => s.slug === slug);
    return skill ? { slug: skill.slug, title: skill.title, status: skill.status, fired: skill.fired, confirmed: skill.confirmed, prose: skill.prose } : null;
  }],

  ["POST", /^\/tasks$/, async (_params, body) => {
    // The UI cannot sit on a 100 s request, so a task can be queued: record it as running,
    // answer immediately, and let the log carry the result.
    if (body.async === true) {
      const { async: _ignored, ...task } = body;
      const taskId = id();
      await store.append("tasks", { id: taskId, created: now(), kind: "running", status: "running", brief: task.brief ?? null });
      executeTask(task, taskId)
        .then((record) => store.append("tasks", record))
        .catch((error) => store.append("tasks", { id: taskId, created: now(), status: "error", error: error.message }));
      return { id: taskId, status: "running" };
    }
    const record = await executeTask(body);
    await store.append("tasks", record);
    return record;
  }],

  ["GET", /^\/tasks$/, async () => (await store.latestUnique("tasks")).map((t) => ({
    id: t.id, created: t.created, kind: t.kind, status: t.status,
    costUsd: t.agent?.costUsd ?? null, violations: (t.violations ?? []).map((v) => v.skill),
  }))],

  ["GET", /^\/tasks\/([\w-]+)$/, async ([taskId]) => (await store.latestUnique("tasks")).find((t) => t.id === taskId) ?? null],

  ["POST", /^\/tasks\/([\w-]+)\/feedback$/, async ([taskId], body) => {
    const task = (await store.latestUnique("tasks")).find((t) => t.id === taskId);
    if (!task) return { error: "no such task" };
    const feedback = { id: id(), created: now(), taskId, score: body.score, verdict: body.verdict ?? "note", notes: body.notes ?? "" };
    await store.append("feedback", feedback);

    for (const slug of task.checksRun ?? []) {
      if (feedback.verdict === "accept" && Number(feedback.score) >= 4) await bumpSkill(ROOT, slug, { addConfirmed: 1 });
    }

    // A review note worth remembering becomes a *proposal*, never a live check.
    if (body.draft === true && feedback.notes) {
      const drafted = await draftSkill(ROOT, {
        violation: { skill: "(review note)", message: feedback.notes, fix: null },
        task,
        pipe: task.pipe,
      });
      if (drafted.ok) {
        const record = await propose(taskId, drafted.draft, "from a review note");
        feedback.proposal = record.id;
      } else {
        feedback.draftError = drafted.error;
      }
    }
    return feedback;
  }],

  ["POST", /^\/tasks\/([\w-]+)\/draft-skill$/, async ([taskId]) => {
    const task = (await store.latestUnique("tasks")).find((t) => t.id === taskId);
    if (!task) return { error: "no such task" };
    const violation = task.violations?.[0];
    if (!violation) return { error: "this task has no violation to learn from" };
    const drafted = await draftSkill(ROOT, { violation, task, pipe: task.pipe });
    if (!drafted.ok) return { error: drafted.error, raw: drafted.raw };
    return propose(taskId, drafted.draft, `from violation of ${violation.skill}`);
  }],

  ["GET", /^\/approvals$/, async () => (await store.latestUnique("approvals")).map((a) => ({
    id: a.id, created: a.created, taskId: a.taskId, reason: a.reason,
    slug: a.slug, title: a.title, status: a.status,
  }))],

  ["GET", /^\/approvals\/([\w-]+)$/, async ([approvalId]) => {
    const record = (await store.latestUnique("approvals")).find((a) => a.id === approvalId);
    return record ? { ...record } : null;
  }],

  ["POST", /^\/approvals\/([\w-]+)$/, async ([approvalId], body) => {
    const record = (await store.latestUnique("approvals")).find((a) => a.id === approvalId);
    if (!record) return { error: "no such proposal" };
    const approve = body.approve === true;
    await store.append("approvals", { ...record, supersedes: record.id, status: approve ? "approved" : "rejected", decided: now() });
    if (!approve) return { id: record.id, status: "rejected" };
    const written = await writeSkill(ROOT, {
      slug: record.slug, title: record.title, description: record.description,
      prose: record.prose, applies: record.applies, status: "active",
    });
    return { id: record.id, status: "approved", skill: written };
  }],

  ["GET", /^\/metrics$/, async () => {
    const tasks = await store.latestUnique("tasks");
    const feedback = await store.latest("feedback");
    const lessons = await store.latest("lessons");
    const approvals = await store.latestUnique("approvals");
    const cost = tasks.reduce((sum, t) => sum + (t.agent?.costUsd ?? 0), 0);
    const skills = await loadSkills(ROOT);
    return {
      ...metrics(tasks, feedback),
      lessons: lessons.length,
      costUsd: Number(cost.toFixed(4)),
      skills: {
        active: skills.filter((s) => s.status === "active").length,
        pending: approvals.filter((a) => a.status === "pending").length,
        approved: approvals.filter((a) => a.status === "approved").length,
        rejected: approvals.filter((a) => a.status === "rejected").length,
      },
    };
  }],
];

function sendFile(response, file, type) {
  readFile(file)
    .then((buffer) => {
      response.writeHead(200, { "content-type": type, "content-length": buffer.length, "cache-control": "no-store" });
      response.end(buffer);
    })
    .catch(() => send(response, 404, { error: "not found" }));
}

export function start(port = Number(process.env.FILMCORE_PORT ?? 4319)) {
  const server = createServer(async (request, response) => {
    const url = new URL(request.url ?? "/", "http://127.0.0.1");

    if (request.method === "GET" && (url.pathname === "/" || url.pathname === "/ui")) {
      return sendFile(response, join(ROOT, "service", "ui.html"), "text/html; charset=utf-8");
    }
    if (request.method === "GET" && url.pathname.startsWith("/frames/")) {
      const name = url.pathname.slice("/frames/".length);
      if (!/^[\w.-]+\.(png|webp)$/.test(name)) return send(response, 400, { error: "bad frame name" });
      return sendFile(response, join(ROOT, "out", "frames", name), "image/png");
    }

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
    console.log("  POST /tasks   GET /tasks/:id   POST /tasks/:id/feedback   POST /tasks/:id/draft-skill");
    console.log("  GET /approvals   POST /approvals/:id   GET /skills   GET /metrics");
  });
  return server;
}

if (process.argv[1] && process.argv[1].endsWith("server.mjs")) start();
