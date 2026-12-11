/**
 * filmcore — a DSH plugin, not an MCP server.
 *
 * The point of a plugin here is the loop, not the packaging: rendering a frame is a
 * two-second round trip, and a tool call is cheaper than shelling out. Everything
 * real lives in the repository (engine/, web/, film/); this is a thin door onto it.
 *
 * No imports from @deepseek-ai packages on purpose. A profile plugin cannot resolve
 * them (the profile's node_modules has no @deepseek-ai), and `defineTool` only
 * converts parameters and validates — so the registered object is built literally.
 */

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

// Resolve the package itself: engine/, web/ and a starter set ship beside this file.
const SELF = fileURLToPath(new URL(".", import.meta.url)).replace(/[\\/]$/, "");

export const name = "filmcore";
export const inject = ["tools"];


/** Find a dependency's bin shim, wherever the package manager put it. */
function findBin(root, name) {
  const names = [name + ".cmd", name + ".exe", name];
  let dir = root;
  for (; ;) {
    for (const candidate of names) {
      const file = join(dir, "node_modules", ".bin", candidate);
      if (existsSync(file)) return file;
    }
    const up = dirname(dir);
    if (up === dir) return null;
    dir = up;
  }
}
// render() must return content blocks, not the raw value: the harness calls .some() on it.
const PASS = {
  schema: { type: "object" },
  render: (args, value) => [
    { type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) },
  ],
};

function run(root, argv, timeout = 180_000) {
  const [head, ...rest] = argv;
  const isShim = /\.(cmd|bat)$/i.test(head);
  const res = spawnSync(isShim ? (process.env.ComSpec ?? "cmd.exe") : process.execPath, isShim ? ["/c", head, ...rest] : argv, {
    cwd: root,
    encoding: "utf-8",
    timeout,
    windowsHide: true,
  });
  if (res.error) throw new Error(`filmcore: ${res.error.message}`);
  if (res.status !== 0) {
    throw new Error(`filmcore: ${argv[0]} exited ${res.status}\n${(res.stderr || res.stdout || "").slice(-2000)}`);
  }
  return res.stdout || "";
}

export function apply(ctx, config = {}) {
  const root = config.root || SELF;
  const engine = join(root, "engine", "render.mjs");

  ctx.tools.register({
    name: "filmcore_frame",
    description:
      "Render frames of a code-built set with headless Chrome at the given times (seconds), " +
      "writing PNGs under out/frames/. Deterministic: the same time always yields the same frame.",
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        times: {
          type: "array",
          items: { type: "number" },
          description: "Times in seconds to render, e.g. [0, 1.5, 3].",
        },
        set: { type: "string", description: "Set path under film/sets, default hall.glb." },
      },
      required: ["times"],
    },
    output: PASS,
    async execute(args) {
      if (!existsSync(engine)) throw new Error(`filmcore: no engine at ${engine}`);
      const set = args.set || "hall.glb";
      const stdout = run(root, [engine, `/film/sets/${set}`, args.times.join(",")]);
      return { frames: stdout.trim().split("\n").filter(Boolean) };
    },
  });

  ctx.tools.register({
    name: "filmcore_set",
    description:
      "Compile a Sculta pipe script into a .glb set (and a technical preview), so the set can be " +
      "modelled in code instead of by hand. Writes film/sets/<name>.pipe and .glb.",
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        name: { type: "string", description: "Set name without extension." },
        pipe: { type: "string", description: "Sculta pipe source." },
      },
      required: ["name", "pipe"],
    },
    output: PASS,
    async execute(args) {
      const file = join(root, "film", "sets", `${args.name}.pipe`);
      const { writeFileSync } = await import("node:fs");
      // The .bin shim is not inside this package when pnpm hoists it to the profile root.
      const bin = findBin(root, "sculta-3d");
      if (!bin) throw new Error("filmcore: sculta-3d is not installed next to this package");
      writeFileSync(file, args.pipe, "utf-8");
      const stdout = run(root, [
        bin, "eval", "--scene",
        "--out", join(root, "film", "sets", `${args.name}.glb`),
        "--render", join(root, "out", `${args.name}-preview.png`),
        "--view", "iso", "--size", "900", file,
      ]);
      return { set: `${args.name}.glb`, log: stdout.trim().split("\n").slice(0, 6) };
    },
  });
}
