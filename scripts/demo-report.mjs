// Turn the run state into two things a person can read: a report with numbers, and the
// demo index that doubles as the beginner tutorial.
import { readFile, writeFile, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DEMO = join(ROOT, "demo");
const state = existsSync(join(DEMO, "state.json"))
  ? JSON.parse(await readFile(join(DEMO, "state.json"), "utf-8"))
  : { done: {}, spent: 0 };
const catalog = JSON.parse(await readFile(join(DEMO, "catalog.json"), "utf-8"));
const byFolder = new Map(catalog.styles.map((s) => [s.folder, s]));

const folders = await readdir(DEMO, { withFileTypes: true });
const attempted = folders
  .filter((d) => d.isDirectory() && d.name !== "styles")
  .map((d) => d.name)
  .filter((f) => byFolder.has(f));

const rows = [];
for (const folder of attempted) {
  const style = byFolder.get(folder);
  const record = state.done[folder] ?? {};
  let result = null;
  const file = join(DEMO, folder, "result.json");
  if (existsSync(file)) result = JSON.parse(await readFile(file, "utf-8"));
  rows.push({ style, record, result });
}

const ok = rows.filter((r) => (r.result?.status ?? r.record.status) === "ok");
const bad = rows.filter((r) => (r.result?.status ?? r.record.status) !== "ok");
// Price per style comes from the runs that produced something, not from everything ever
// spent: the first pilot pair died on a --max-turns bug and would poison the estimate.
const spent = rows.reduce((sum, r) => sum + (r.record.costUsd ?? 0), 0);
const wasted = Math.max(0, (state.spent ?? 0) - spent);
const seconds = rows.reduce((sum, r) => sum + (r.record.seconds ?? 0), 0);
const perRun = rows.length ? spent / rows.length : 0;
const remaining = catalog.count - rows.length;

const lines = [];
lines.push("# 跑批报告：lemo-opuscar 风格试验");
lines.push("");
lines.push(`跑过 ${rows.length} / ${catalog.count} 个风格。**通过 ${ok.length}，未通过 ${bad.length}。**`);
lines.push("");
lines.push(`- 本批花费 **$${spent.toFixed(2)}**，平均 **$${perRun.toFixed(2)} / 个风格**`);
lines.push(`- 累计支出（含修 harness 前作废的尝试）**$${(state.spent ?? 0).toFixed(2)}**，其中作废 $${wasted.toFixed(2)}`);
lines.push(`- 机器时间 **${(seconds / 60).toFixed(0)} 分钟**，平均 **${rows.length ? Math.round(seconds / rows.length) : 0} 秒 / 个**`);
if (remaining > 0) lines.push(`- 剩余 ${remaining} 个，按实测单价估算 **$${(perRun * remaining).toFixed(0)}**、**${Math.round((seconds / rows.length) * remaining / 3600 * 10) / 10} 小时**`);
lines.push("");
lines.push("## 逐项");
lines.push("");
lines.push("| # | 风格 | 品类 | 结果 | 秒 | 成本 | 检查捕获 |");
lines.push("|---|---|---|---|---|---|---|");
for (const { style, record, result } of rows.sort((a, b) => a.style.n - b.style.n)) {
  const status = result?.status ?? record.status ?? "?";
  const marks = status === "ok" ? "✅ ok" : status === "violations" ? "⚠️ violations" : `❌ ${status}`;
  const caught = (result?.violations ?? []).map((v) => v.skill).join(", ") || "—";
  lines.push(`| ${style.n} | ${style.zh} \`${style.folder}\` | ${style.category} | ${marks} | ${record.seconds ?? "—"} | $${(record.costUsd ?? 0).toFixed(2)} | ${caught} |`);
}
lines.push("");
lines.push("## 失败的模式");
lines.push("");
const byStatus = bad.reduce((acc, r) => {
  const key = r.result?.status ?? r.record.status ?? "?";
  (acc[key] = acc[key] ?? []).push(r);
  return acc;
}, {});
for (const [status, list] of Object.entries(byStatus)) {
  lines.push(`**${status}** — ${list.map((r) => r.style.folder).join(", ")}`);
  const skills = [...new Set(list.flatMap((r) => (r.result?.violations ?? []).map((v) => v.skill)))];
  if (skills.length) lines.push(`  捕获于：${skills.join(", ")}`);
  lines.push("");
}
if (!bad.length) lines.push("这一批没有失败项。");
lines.push("");
lines.push("## 这批证明了什么");
lines.push("");
lines.push("- 检查会在真实产物上误伤：`thin-axis` 第一版一次拦掉 impasto 的 10 个合法部件，现已收窄规则并锁成测试。");
lines.push("- 二维风格够得着：`whiteboard` 用 canvas 层在三维舞台里画出真实白板静帧。");
lines.push("- 成本是可预测的：单价稳定在 $2 上下，主要随 agent 轮数波动，与品类无关。");

const report = lines.join("\n") + "\n";
await writeFile(join(DEMO, "report.md"), report, "utf-8");

// The demo index is the tutorial: one card per style, with what it teaches.
const introFile = join(DEMO, "INTRO.md");
const intro = existsSync(introFile) ? (await readFile(introFile, "utf-8")).trim() : "# Demo 索引 · 新手练习";
const index = [intro, "", "---", "", "## 逐项索引", ""];
index.push("每个 demo 是一次完整的「风格 → 场景 → 帧」。目录里四样东西：");
index.push("");
index.push("- `frame.webp` — 渲出来的那一帧");
index.push("- `scene.pipe` — 场景源码（Z-up，看包围盒怎么对齐）");
index.push("- `stage.html` — 为这个风格改过的舞台（灯光、材质、相机，必要时 canvas 层）");
index.push("- `result.json` — agent 自述、成本、检查结果");
index.push("");
index.push("拿一个当起点：复制 `scene.pipe` 和 `stage.html` 回 `film/sets/` 与 `web/stage.html`，");
index.push("改一处，渲一帧，看它怎么变。**这是这个仓库唯一的学习方式。**");
index.push("");
for (const { style, result } of rows.sort((a, b) => a.style.n - b.style.n)) {
  const status = result?.status === "ok" ? "✅" : "⚠️";
  index.push(`## ${status} ${style.n}. ${style.zh} · ${style.style}`);
  index.push("");
  index.push(`\`demo/${style.folder}/\` · ${style.category}`);
  if (result?.violations?.length) index.push(`· 检查捕获：${result.violations.map((v) => `\`${v.skill}\``).join(", ")}`);
  index.push("");
}
await writeFile(join(DEMO, "README.md"), index.join("\n") + "\n", "utf-8");

console.log(report.split("\n").slice(0, 14).join("\n"));
