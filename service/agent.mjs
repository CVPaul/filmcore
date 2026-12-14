// The working agent is Claude Code, not something we wrote. It already has AGENTS.md
// handling, skills, subagents and permission modes; reimplementing those would be the
// same mistake as writing a memory layer before checking whether one existed.
import { spawn } from "node:child_process";
import { join } from "node:path";

// On Windows the npm shim is claude.cmd; spawning bare "claude" is ENOENT.
const CLAUDE =
  process.env.FILMCORE_CLAUDE ??
  (process.platform === "win32"
    // The .cmd shim has to go through cmd.exe, and cmd re-parses the whole line: a long
    // prompt swallows the flags after it and the bypass silently disappears. Talk to the
    // real executable instead.
    ? join(process.env.APPDATA ?? "", "npm", "node_modules", "@anthropic-ai", "claude-code", "bin", "claude.exe")
    : "claude");

function run(cmd, args, cwd, timeoutMs) {
  return new Promise((resolve) => {
    const child = /\.(cmd|bat|ps1)$/i.test(cmd)
      ? spawn(process.env.ComSpec ?? "cmd.exe", ["/c", cmd, ...args], { cwd, windowsHide: true })
      : spawn(cmd, args, { cwd, windowsHide: true });
    let out = "", err = "", timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGTERM");
    }, timeoutMs);
    child.on("error", (error) => {
      clearTimeout(timer);
      resolve({ code: -1, out, err: error.message, timedOut: false });
    });
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, out, err, timedOut });
    });
  });
}

function lastJson(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().startsWith("{"));
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    try {
      return JSON.parse(lines[i]);
    } catch {
      // not the result line
    }
  }
  return null;
}

/**
 * Ask the agent to do one task in the repository.
 * Returns the agent's own report plus what it cost, which the service records per task.
 */
export async function runAgent(root, { brief, timeoutMs = 1_200_000, model, maxTurns = 80, extraArgs = [] }) {
  const prompt = [
    brief,
    "",
    "按 AGENTS.md 工作。完成后在结果里写清楚：做了什么、你看到了什么、还有什么不满意。",
  ].join("\n");
  const args = [
    "-p", prompt,
    "--output-format", "json",
    // A headless run cannot answer a permission prompt, and accepting edits alone still
    // prompts. So the agent gets the repository. AGENTS.md is the contract and the human
    // reviews the diff; anything narrower has to be verified, not assumed.
    "--permission-mode", "bypassPermissions",
    "--dangerously-skip-permissions",
    // No --allowedTools: passing that list turns the session into an allow-list, and
    // anything outside it becomes a prompt nobody can answer.
    "--max-turns", String(maxTurns),
    ...(model ? ["--model", model] : []),
    ...extraArgs,
  ];
  const started = Date.now();
  const res = await run(CLAUDE, args, root, timeoutMs);
  const payload = lastJson(res.out);
  return {
    ok: res.code === 0 && payload !== null && payload.is_error !== true,
    timedOut: res.timedOut,
    ms: Date.now() - started,
    result: payload?.result ?? res.out.slice(-4000),
    costUsd: payload?.total_cost_usd ?? null,
    turns: payload?.num_turns ?? null,
    sessionId: payload?.session_id ?? null,
    stderr: res.err.slice(-2000),
  };
}

/**
 * Turn one violation into a proposed skill. The agent writes the prose; the service
 * decides nothing. A human approves before it ever runs as a check.
 */
export async function draftSkill(root, { violation, task, pipe }) {
  const brief = [
    "你在为 Filmcore 起草一个新技能，它会在以后的任务里拦截同一类错误。",
    "",
    `失败的任务：${task.id}（${task.kind ?? "render"}）`,
    `触发的检查：${violation.skill} — ${violation.message}`,
    `建议的修法：${violation.fix ?? "（没有给出）"}`,
    "",
    "场景源码（可能存在的上下文）：",
    "```",
    (pipe ?? "").slice(0, 4000),
    "```",
    "",
    "请只输出一个 JSON 对象，不要别的内容：",
    '{"slug":"kebab-case-英文标识","title":"一句中文标题",',
    ' "description":"一句话说明何时使用（中文）",',
    ' "prose":"技能正文，中文，说明：什么情况下会犯、为什么看起来对、怎么修、以及如何验证修好了。不要编造没有发生在这次任务里的事实。"}',
  ].join("\n");

  const res = await runAgent(root, { brief, timeoutMs: 300_000 });
  const json = extractObject(res.result);
  if (!json) return { ok: false, error: "the agent did not return a usable JSON object", raw: res.result };
  return { ok: true, draft: json, costUsd: res.costUsd };
}

function extractObject(text) {
  if (!text) return null;
  const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(text);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const value = JSON.parse(candidate.slice(start, end + 1));
    if (!value.slug || !value.title || !value.prose) return null;
    return value;
  } catch {
    return null;
  }
}
