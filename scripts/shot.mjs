// Render a shot and cut it into a file you can play.
//
// Two things make this a film rather than a pile of frames:
//   1. every frame is a function of t, so a re-render at the same t is identical;
//   2. the encoder is told the frame rate, so motion is what the stage intended.
// A dropped frame here is recoverable - that is the whole reason for (1).
import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { listen } from "../engine/serve.mjs";
import { frame } from "../engine/render.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : fallback;
};

const set = arg("set", "dolly.glb");
const stage = arg("stage", "shot.html");
const duration = Number(arg("duration", 8));
const fps = Number(arg("fps", 24));
const name = arg("name", "corridor");

const outDir = join(ROOT, "out", "short");
const framesDir = join(outDir, "frames", name);
await mkdir(framesDir, { recursive: true });

const ffmpeg = join(ROOT, "node_modules", ".bin", "ffmpeg.exe");
if (!existsSync(ffmpeg)) {
  console.error("no ffmpeg at", ffmpeg);
  process.exit(1);
}

const count = Math.round(duration * fps);
const { server, port } = await listen(0);
const started = Date.now();
const problems = [];

try {
  for (let i = 0; i < count; i++) {
    const t = i / fps;
    const { png, pixels } = await frame(port, Number(t.toFixed(4)), `/film/sets/${set}`, [1280, 720], stage);
    const file = join(framesDir, `f${String(i).padStart(4, "0")}.webp`);
    await writeFile(file, png);
    if (!Number.isFinite(pixels.mean) || pixels.mean < 0.02) problems.push(`f${i} mean ${pixels.mean}`);
    if (i % 24 === 0 || i === count - 1) {
      const done = i + 1;
      const per = (Date.now() - started) / done;
      const left = ((count - done) * per) / 1000;
      console.log(`  ${done}/${count}  ${(per / 1000).toFixed(2)} s/frame  ~${Math.ceil(left / 60)} min left`);
    }
  }
} finally {
  server.close();
}

// Encode. yuv420p + H.264 because that is what plays everywhere, including a browser.
const mp4 = join(outDir, `${name}.mp4`);
const args = [
  "-y", "-framerate", String(fps),
  "-i", join(framesDir, "f%04d.webp"),
  "-c:v", "libx264", "-preset", "slow", "-crf", "18",
  "-pix_fmt", "yuv420p", "-movflags", "+faststart",
  mp4,
];
// windowsHide matters here: this runs for minutes, and a console window appearing over
// whatever the person at the keyboard is doing is worse than the encode being slow.
const code = await new Promise((resolve) => {
  const p = spawn(ffmpeg, args, { stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
  let err = "";
  p.stderr.on("data", (d) => (err += d));
  p.on("close", (c) => {
    if (c !== 0) console.error(err.split("\n").slice(-12).join("\n"));
    resolve(c);
  });
});

console.log(JSON.stringify({
  ok: code === 0,
  frames: count,
  fps,
  duration,
  mp4,
  minutes: Number(((Date.now() - started) / 60000).toFixed(1)),
  suspicious: problems,
}, null, 2));
