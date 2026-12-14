// One task = produce artifacts + leave evidence. Nothing here judges quality; judgement
// belongs to checks (mechanical) and to feedback (human).
import { spawn } from "node:child_process";
import { statSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { listen } from "../engine/serve.mjs";
import { frame } from "../engine/render.mjs";

function scultaBin(root) {
  for (const candidate of ["sculta-3d.cmd", "sculta-3d"]) {
    for (const dir of [root, join(root, "..")]) {
      const file = join(dir, "node_modules", ".bin", candidate);
      try {
        if (statSync(file).isFile()) return file;
      } catch {
        // not here; keep looking
      }
    }
  }
  return null;
}

function run(cmd, args, cwd) {
  return new Promise((resolve) => {
    // Node 20+ refuses to spawn .cmd shims directly (EINVAL): go through the shell host.
    const child = /\.(cmd|bat)$/i.test(cmd)
      ? spawn(process.env.ComSpec ?? "cmd.exe", ["/c", cmd, ...args], { cwd, windowsHide: true })
      : spawn(cmd, args, { cwd, windowsHide: true });
    let out = "", err = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("close", (code) => resolve({ code, out, err }));
  });
}

/** Compile a pipe script into film/sets/<name>.glb and return the eval log. */
export async function compileSet(root, name, pipe) {
  await mkdir(join(root, "film", "sets"), { recursive: true });
  const source = join(root, "film", "sets", `${name}.pipe`);
  const out = join(root, "film", "sets", `${name}.glb`);
  await writeFile(source, pipe, "utf-8");
  const bin = scultaBin(root);
  if (!bin) return { ok: false, evalLog: "", error: "sculta-3d is not installed" };
  const res = await run(bin, ["eval", "--scene", "--out", out, source], root);
  const log = `${res.out}${res.err}`;
  return { ok: res.code === 0 && /OK \[/.test(log), evalLog: log, glb: out, error: res.code === 0 ? null : log };
}

/** Render frames and return per-frame pixel statistics. */
export async function renderFrames(root, set, times, stage = "stage.html") {
  const dir = join(root, "out", "frames");
  await mkdir(dir, { recursive: true });
  const { server, port } = await listen(0);
  const frames = [];
  try {
    for (const t of times) {
      const started = Date.now();
      const { png, pixels } = await frame(port, t, `/film/sets/${set}`, undefined, stage);
      const file = join(dir, `t${String(t).replace(".", "p")}.webp`);
      await writeFile(file, png);
      frames.push({ t, bytes: png.length, ms: Date.now() - started, pixels, file: file.replace(root, "") });
    }
  } finally {
    server.close();
  }
  return frames;
}

export async function readStage(root) {
  try {
    return await readFile(join(root, "web", "stage.html"), "utf-8");
  } catch {
    return "";
  }
}
