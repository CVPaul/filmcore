// Render frames. One headless Chrome per frame, one frame per process: the browser
// keeps no state between them, so frame 400 cannot differ from frame 400 re-run.
import { spawn } from "node:child_process";
import { writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { listen } from "./serve.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const CHROME = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
].find(existsSync);

function chrome(args) {
  return new Promise((resolve) => {
    const child = spawn(CHROME, args, { windowsHide: true });
    let out = "", err = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("close", (code) => resolve({ code, out, err }));
  });
}

/** Render one frame at time t, returning WebP (or PNG) bytes. */
export async function frame(port, t, set, size = [1280, 720], stage = "stage.html", extra = {}) {
  const q = new URLSearchParams({ t: String(t), set });
  for (const [k, v] of Object.entries(extra)) q.set(k, String(v));
  // Size is applied last and under its own names: every stage already has a parameter
  // called h - the elevator's is altitude in km - and a shared name silently made the
  // canvas 0.545 px tall.
  q.set("vw", String(size[0]));
  q.set("vh", String(size[1]));
  const url = `http://127.0.0.1:${port}/web/${stage}?${q.toString()}`;
  const profile = join(process.env.TEMP || "/tmp", `dailies-${process.pid}-${Math.random().toString(36).slice(2, 8)}`);
  const { out } = await chrome([
    "--headless=new", "--no-first-run", "--disable-extensions", "--hide-scrollbars",
    "--use-angle=default", "--enable-unsafe-swiftshader",
    `--user-data-dir=${profile}`,
    `--window-size=${size[0]},${size[1]}`,
    "--virtual-time-budget=20000",
    "--dump-dom", url,
  ]);
  // WebP or PNG: the stage picks, this only has to not care.
  const m = /<div id="frame">data:image\/(?:png|webp);base64,([A-Za-z0-9+/=]+)<\/div>/.exec(out);
  const fail = /<title>LOAD FAILED: ([^<]*)<\/title>/.exec(out);
  const title = (/<title>([^<]*)<\/title>/.exec(out) || [])[1] || "";
  if (fail) throw new Error(`stage failed: ${fail[1]}`);
  if (!m) throw new Error(`no frame in DOM (title: ${(/<title>([^<]*)<\/title>/.exec(out) || [])[1]})`);
  const pixels = {
    mean: Number((/mean:([\d.]+)/.exec(title) || [])[1] ?? NaN),
    clip: Number((/clip:([\d.]+)/.exec(title) || [])[1] ?? NaN),
    dark: Number((/dark:([\d.]+)/.exec(title) || [])[1] ?? NaN),
  };
  return { png: Buffer.from(m[1], "base64"), pixels, title };
}

if (process.argv[1] && process.argv[1].endsWith("render.mjs")) {
  const set = process.argv[2] || "/film/sets/hall.glb";
  const times = (process.argv[3] || "0,1.5,3,4.5,6").split(",").map(Number);
  const { server, port } = await listen(0);
  const dir = join(ROOT, "out", "frames");
  await mkdir(dir, { recursive: true });
  try {
    for (const t of times) {
      const started = Date.now();
      const { png, pixels } = await frame(port, t, set);
      const file = join(dir, `t${String(t).replace(".", "p")}.png`);
      await writeFile(file, png);
      console.log(`t=${t}  ${png.length} bytes  ${Date.now() - started} ms  mean=${pixels.mean} clip=${pixels.clip} dark=${pixels.dark}  ${file.replace(ROOT, "")}`);
    }
  } finally {
    server.close();
  }
}
