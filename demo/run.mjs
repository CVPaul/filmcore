// Run the lemo-opuscar styles through filmcore, one at a time, and keep the receipts.
//
// What this is for: 99 styles are 99 different ways to break the pipeline. Each run either
// produces a frame or produces a failure, and a failure is the useful half - it becomes a
// check or a skill proposal.
//
// Cost is real ($0.5-1 per style), so the runner is resumable and refuses to exceed a
// budget. Stop it any time; state survives in demo/state.json.
import { readFile, writeFile, copyFile, mkdir, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SERVICE = process.env.FILMCORE_SERVICE ?? "http://127.0.0.1:4319";
const STATE_FILE = join(ROOT, "demo", "state.json");
const TEMPLATE = join(ROOT, "demo", "stage.template.html");

const argv = process.argv.slice(2);
const arg = (name, fallback) => {
  const at = argv.indexOf(`--${name}`);
  return at >= 0 ? argv[at + 1] : fallback;
};
const only = arg("only", null);
const from = Number(arg("from", 0));
const limit = Number(arg("limit", Infinity));
const budget = Number(arg("budget", 5));
const times = (arg("times", "0")).split(",").map(Number);
const force = argv.includes("--force");

const catalog = JSON.parse(await readFile(join(ROOT, "demo", "catalog.json"), "utf-8"));
let state = existsSync(STATE_FILE) ? JSON.parse(await readFile(STATE_FILE, "utf-8")) : { done: {}, spent: 0 };
await mkdir(join(ROOT, "demo"), { recursive: true });

if (!existsSync(TEMPLATE)) {
  await copyFile(join(ROOT, "web", "stage.html"), TEMPLATE);
  console.log("stage template saved from the current stage.html");
}

// 12 KB of style prose per run is most of the input cost, and the last four sections are
// about motion and editing - we render one still. Keep the summary and the look.
function trimStyle(doc) {
  const lines = doc.split(/\r?\n/);
  const head = lines.filter((l) => l.startsWith(">")).slice(0, 4).join("\n");
  const start = lines.findIndex((l) => /^## 1[.\s]/.test(l));
  const end = lines.findIndex((l) => /^## 5[.\s]/.test(l));
  const body = start >= 0 ? lines.slice(start, end > start ? end : start + 90).join("\n") : doc;
  return `${head}\n\n${body}`.slice(0, 5200);
}

const BRIEF = (style, doc) => `做一支短片的第 ${times[0]} 秒静帧，风格：${style.zh}（${style.style}）。
只用 Sculta 几何 + three.js 舞台，没有贴图素材，没有二维素材库。

照这份风格依据的材料、光影和色彩逻辑做，但不要复制它的具体构图、角色或台词。

--- 风格依据 ---
${trimStyle(doc)}
--- 风格依据结束 ---

硬性约束（上一轮失败就是因为没守住这些）：
1. 场景只写 film/sets/demo-${style.folder}.pipe，**最多 60 行**。需要成百上千个重复部件时，
   写一个生成脚本 scripts/gen-${style.folder}.mjs 跑出 pipe，绝不把几百个部件手写进 pipe。
2. **如果这个风格本质是二维的**（文字、线稿、表格、屏幕），就在 web/stage.html 里用
   canvas 或 DOM 直接画，正交相机铺满画面。不要为了用三维而硬造三维。三维只用来做真三维的东西。
3. 只做一帧静帧，不做运动、不做剪辑、不做声音。
4. 做完必须真的渲出图并看过它：
   npx sculta eval --scene --out film/sets/demo-${style.folder}.glb film/sets/demo-${style.folder}.pipe
   node engine/render.mjs /film/sets/demo-${style.folder}.glb ${times.join(",")}
5. 只改上面两个文件（和可选的生成脚本），不要动 hall.pipe、其它 demo、check.mjs。
6. 时间有限：15 分钟内收工。做不完就在报告里写清楚卡在哪一步、还差什么。

报告里写：做了什么、看图是什么感觉、离这个风格还差什么。`;

async function post(path, body) {
  const response = await fetch(`${SERVICE}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return response.json();
}

// A run now takes 4-8 minutes, and the default HTTP client gives up on response headers
// after 300 s. Submit the task, then poll: the connection never has to stay open.
async function runTask(body, { pollMs = 5000, maxMs = 20 * 60_000 } = {}) {
  const queued = await post("/tasks", { ...body, async: true });
  if (!queued.id) throw new Error(`submit failed: ${JSON.stringify(queued).slice(0, 200)}`);
  const deadline = Date.now() + maxMs;
  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, pollMs));
    const task = await fetch(`${SERVICE}/tasks/${queued.id}`).then((r) => r.json());
    if (["ok", "violations", "agent-failed", "error"].includes(task.status)) return task;
  }
  throw new Error(`task ${queued.id} did not finish in ${Math.round(maxMs / 60000)} min`);
}

async function save(style, result) {
  const dir = join(ROOT, "demo", style.folder);
  await mkdir(dir, { recursive: true });
  const frame = result.artifacts?.frames?.find((f) => f.file);
  if (frame) {
    const name = frame.file.split(/[\\/]/).pop();
    await copyFile(join(ROOT, "out", "frames", name), join(dir, "frame.webp"));
  }
  await copyFile(join(ROOT, "web", "stage.html"), join(dir, "stage.html"));
  const pipe = join(ROOT, "film", "sets", `demo-${style.folder}.pipe`);
  if (existsSync(pipe)) await copyFile(pipe, join(dir, "scene.pipe"));
  await writeFile(join(dir, "result.json"), `${JSON.stringify({
    style: style.style, zh: style.zh, category: style.category,
    taskId: result.id, status: result.status, costUsd: result.agent?.costUsd ?? 0,
    turns: result.agent?.turns ?? null, ms: result.agent?.ms ?? null,
    violations: (result.violations ?? []).map((v) => ({ skill: v.skill, message: v.message })),
    frames: (result.artifacts?.frames ?? []).map((f) => ({ t: f.t, pixels: f.pixels })),
    report: result.agent?.result ?? result.error ?? null,
  }, null, 2)}\n`, "utf-8");
}

const queue = catalog.styles
  .filter((s) => (only ? only.split(",").includes(s.folder) : true))
  .filter((s) => s.n >= from)
  .slice(0, limit === Infinity ? undefined : limit)
  .filter((s) => force || !state.done[s.folder]);

console.log(`queue: ${queue.length} styles, budget $${budget}, spent so far $${state.spent.toFixed(2)}`);

let ran = 0;
for (const style of queue) {
  if (state.spent >= budget) {
    console.log(`\nbudget reached ($${state.spent.toFixed(2)} / $${budget}) - stopping cleanly`);
    break;
  }
  const styleFile = join(ROOT, "demo", "styles", `${style.folder}.md`);
  if (!existsSync(styleFile)) {
    console.log(`\nmissing style brief for ${style.folder} - run: node scripts/fetch-styles.mjs`);
    console.log("the briefs are CC-BY-NC-4.0 material and are not in this repository (see demo/NOTICE.md)");
    break;
  }
  const doc = await readFile(styleFile, "utf-8");
  // Every demo starts from the same stage, otherwise demo 47 inherits demo 46's lighting.
  await copyFile(TEMPLATE, join(ROOT, "web", "stage.html"));

  const started = Date.now();
  process.stdout.write(`[${style.n}/99] ${style.folder.padEnd(26)} `);
  let result;
  try {
    result = await runTask({ brief: BRIEF(style, doc), set: `demo-${style.folder}`, times, maxTurns: 90, timeoutMs: 1_200_000 });
  } catch (error) {
    console.log(`SERVICE ERROR ${error.message}`);
    continue;
  }
  const seconds = Math.round((Date.now() - started) / 1000);
  const cost = result.agent?.costUsd ?? 0;
  state.spent += cost;
  state.done[style.folder] = {
    status: result.status, taskId: result.id, costUsd: cost, seconds,
    violations: (result.violations ?? []).map((v) => v.skill), at: new Date().toISOString(),
  };
  await writeFile(STATE_FILE, `${JSON.stringify(state, null, 2)}\n`, "utf-8");
  await save(style, result);
  ran += 1;

  const marks = result.status === "ok" ? "ok    " : result.status.padEnd(6);
  console.log(`${marks} ${String(seconds).padStart(3)}s  $${cost.toFixed(2)}  spent $${state.spent.toFixed(2)}`);
}

const ok = Object.values(state.done).filter((d) => d.status === "ok").length;
const bad = Object.values(state.done).filter((d) => d.status !== "ok").length;
console.log(`\nthis run: ${ran}   total: ${ok} ok / ${bad} failed   spent $${state.spent.toFixed(2)}`);
const failures = Object.entries(state.done).filter(([, d]) => d.status !== "ok");
if (failures.length) {
  console.log("\nfailures:");
  for (const [folder, d] of failures) console.log(`  ${folder.padEnd(26)} ${d.status} ${d.violations?.join(",") ?? ""}`);
}
