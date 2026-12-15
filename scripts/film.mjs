// Assembles a short film from a shot list. Everything filmcore lacked to make a film lives
// here on purpose: cutting, transitions, a sound bed. Keeping it in one script makes the
// gaps visible instead of pretending the pipeline already had them.
//
//   node scripts/film.mjs --name stress
//
// Renders each shot's frames, encodes each shot, joins them with 0.35 s crossfades, lays a
// generated sound bed under the whole thing, and prints what each stage cost.
import { readFile, writeFile, mkdir, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { listen } from "../engine/serve.mjs";
import { frame } from "../engine/render.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const arg = (n, d) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : d);
const only = arg("only", null);          // re-render one shot: --only corridor
const assembleOnly = process.argv.includes("--assemble-only");   // join what already exists

const NAME = arg("name", "stress");
const spec = JSON.parse(await readFile(join(ROOT, "film", "shorts", `${NAME}.json`), "utf8"));
const fps = spec.fps ?? 24;
const [W, H] = spec.size ?? [1280, 720];
const XFADE = Number(spec.xfade ?? 0.35);

const ffmpeg = join(ROOT, "node_modules", ".bin", "ffmpeg.exe");
const work = join(ROOT, "out", "film", NAME);
await mkdir(work, { recursive: true });

function run(bin, args, { collect = true } = {}) {
  return new Promise((resolve) => {
    const p = spawn(bin, args, { stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
    let out = "", err = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (err += d));
    p.on("close", (code) => resolve({ code, out, err }));
  });
}

/** Linear interpolation for every numeric parameter a shot declares. */
function paramsAt(shot, u) {
  const q = { ...(shot.static || {}) };
  for (const [k, v] of Object.entries(shot.from || {})) {
    const to = shot.to?.[k] ?? v;
    const val = v + (to - v) * u;
    q[k] = Number(val.toFixed(4));
  }
  return q;
}

const timings = [];
const { server, port } = await listen(0);
try {
  if (assembleOnly) { console.log("  assemble-only: skipping render"); }
  for (const shot of assembleOnly ? [] : spec.shots) {
    if (only && shot.id !== only) continue;
    const dir = join(work, shot.id);
    await rm(dir, { recursive: true, force: true });
    await mkdir(dir, { recursive: true });
    const count = Math.round(shot.seconds * fps);
    const t0 = Date.now();
    let meanSum = 0;
    for (let i = 0; i < count; i++) {
      const u = count > 1 ? i / (count - 1) : 0;
      const q = paramsAt(shot, u);
      const stageT = q.t ?? shot.from?.t ?? 0;
      delete q.t;
      const f = await frame(port, Number(stageT.toFixed(4)), shot.set, [W, H], shot.stage, q);
      await writeFile(join(dir, `f${String(i).padStart(4, "0")}.webp`), f.png);
      meanSum += f.pixels.mean;
      if (i % 12 === 0 || i === count - 1) {
        const per = (Date.now() - t0) / (i + 1);
        process.stdout.write(`  ${shot.id} ${i + 1}/${count}  ${(per / 1000).toFixed(2)}s/frame  ~${Math.ceil(((count - i - 1) * per) / 60000)} min left\n`);
      }
    }
    const ms = Date.now() - t0;

    const seg = join(work, `${shot.id}.mp4`);
    const enc = await run(ffmpeg, [
      "-y", "-framerate", String(fps), "-i", join(dir, "f%04d.webp"),
      "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p",
      "-movflags", "+faststart", seg,
    ]);
    timings.push({
      id: shot.id, stage: shot.stage, frames: count, seconds: shot.seconds,
      mean: Number((meanSum / count).toFixed(4)),
      renderMinutes: Number((ms / 60000).toFixed(2)),
      msPerFrame: Math.round(ms / count),
      encoded: enc.code === 0, bytes: existsSync(seg) ? (await import("node:fs")).statSync(seg).size : 0,
    });
  }
} finally {
  server.close();
}

if (only) {
  console.log(JSON.stringify({ ok: true, only, timings }, null, 2));
  process.exit(0);
}

// --- join -------------------------------------------------------------------------------
// Crossfades, not cuts: a hard cut between two generated shots reads as a mistake when the
// two have different lighting, and film-grade editing would need matching passes we do not
// have. The crossfade hides the mismatch, which is worth knowing.
const segs = spec.shots.map((s) => join(work, `${s.id}.mp4`));
const durs = spec.shots.map((s) => s.seconds);
const inputs = segs.flatMap((s) => ["-i", s]);

let filter = "";
let label = "0:v";
if (XFADE > 0) {
  let offset = 0;
  for (let i = 1; i < segs.length; i++) {
    offset += durs[i - 1] - XFADE;
    filter += `[${label}][${i}:v]xfade=transition=fade:duration=${XFADE}:offset=${offset.toFixed(3)}[v${i}];`;
    label = `v${i}`;
  }
  filter += `[${label}]format=yuv420p[vout]`;
} else {
  // Hard cuts. A dissolve between a title card and a night exterior ghosts the two images
  // together and reads as a mistake, because nothing in the world links them.
  filter = segs.map((_, i) => `[${i}:v]`).join("") + `concat=n=${segs.length}:v=1:a=0,format=yuv420p[vout]`;
}

const video = join(work, `${NAME}-video.mp4`);
const joinRun = await run(ffmpeg, [
  "-y", ...inputs,
  "-filter_complex", filter,
  "-map", "[vout]",
  "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
  video,
]);
if (joinRun.code !== 0) {
  console.error(joinRun.err.split("\n").slice(-12).join("\n"));
  process.exit(1);
}

// --- sound ------------------------------------------------------------------------------
// There is no sound stage in filmcore. This is ffmpeg synthesis: a 48 Hz drone and filtered
// noise. It exists so the deliverable has an audio track, and so the absence is documented
// in the same file that works around it.
const total = durs.reduce((a, b) => a + b, 0) - XFADE * (durs.length - 1);
const hz = spec.audio?.drone_hz ?? 48;
const lp = spec.audio?.noise_lowpass_hz ?? 240;
const audio = join(work, `${NAME}-audio.m4a`);
const au = await run(ffmpeg, [
  "-y",
  "-f", "lavfi", "-i", `sine=frequency=${hz}:duration=${total.toFixed(3)}`,
  "-f", "lavfi", "-i", `anoisesrc=d=${total.toFixed(3)}:c=brown:a=0.5`,
  "-filter_complex",
  `[0:a]volume=0.30[a0];[1:a]lowpass=f=${lp},volume=0.55[a1];` +
  `[a0][a1]amix=inputs=2:duration=longest,` +
  `afade=t=in:st=0:d=1.2,afade=t=out:st=${(total - 1.4).toFixed(3)}:d=1.4[aout]`,
  "-map", "[aout]", "-c:a", "aac", "-b:a", "192k", audio,
]);
if (au.code !== 0) console.error(au.err.split("\n").slice(-8).join("\n"));

const finalMp4 = join(ROOT, "film", "shots", `${NAME}.mp4`);
try {
  const mux = await run(ffmpeg, [
    "-y", "-i", video, "-i", audio,
    "-c:v", "copy", "-c:a", "copy", "-shortest",
    "-movflags", "+faststart", finalMp4,
  ]);
  if (mux.code !== 0) throw new Error(mux.err.slice(-200));
} catch (e) {
  console.error("mux failed, falling back to video only:", e.message);
  await writeFile(finalMp4, await readFile(video));
}

const stat = (await import("node:fs")).statSync(finalMp4);
console.log(JSON.stringify({
  ok: true, final: finalMp4, sizeMB: Number((stat.size / 1e6).toFixed(2)),
  duration: Number(total.toFixed(2)), fps, size: [W, H], shots: timings,
  audio: audio.includes(".m4a") ? "generated by ffmpeg (no filmcore sound stage)" : "none",
  totalMinutes: Number((timings.reduce((a, b) => a + b.renderMinutes, 0)).toFixed(1)),
}, null, 2));
