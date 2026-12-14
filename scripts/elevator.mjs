// Elevator ascent: every frame carries an altitude computed here, so the picture and the
// physics cannot disagree. The mapping is stated in the output and printed in the report.
//
//   10 s of video  =  100 km of climb  =  30 min of real time at 200 km/h
//   1 s of video   =  10 km  =  3 min real
//   1 frame @24fps =  0.4167 km  =  7.5 s real
import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { listen } from "../engine/serve.mjs";
import { frame } from "../engine/render.mjs";
import { SPEED, altitudeAt, layerOf, gravity, density, pressure, horizon, earthAngularRadius, skyFactor, hms } from "./elevator-physics.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const arg = (n, d) => process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : d;

const TOP = Number(arg("top", 100)) * 1000;   // metres
const FPS = Number(arg("fps", 24));
const SECONDS = Number(arg("duration", 10));
const name = arg("name", "elevator");

const outDir = join(ROOT, "out", "short");
const framesDir = join(outDir, "frames", name);
await mkdir(framesDir, { recursive: true });

const realSeconds = TOP / SPEED;
const count = Math.round(SECONDS * FPS);
const { server, port } = await listen(0);
const started = Date.now();
const table = [];

try {
  for (let i = 0; i < count; i++) {
    const tVideo = i / FPS;
    const realSecondsAt = (i / (count - 1)) * realSeconds;
    const hM = altitudeAt(realSecondsAt);
    const hKm = hM / 1000;
    const { png, pixels } = await frame(port, Number(tVideo.toFixed(4)), "/film/sets/climber.glb", [1280, 720], "elevator.html", { h: hKm.toFixed(4) });
    await writeFile(join(framesDir, `f${String(i).padStart(4, "0")}.webp`), png);
    table.push({
      frame: i, video_s: Number(tVideo.toFixed(3)), real_s: Math.round(realSecondsAt), altitude_km: Number(hKm.toFixed(3)),
      layer: layerOf(hM), g: Number(gravity(hM).toFixed(4)), density: Number(density(hM).toExponential(2)),
      pressure_hPa: Number((pressure(hM) / 100).toFixed(4)), horizon_km: Number(horizon(hM).toFixed(0)),
      earth_deg: Number(earthAngularRadius(hM).toFixed(1)), sky: Number(skyFactor(hM).toFixed(4)), mean: pixels.mean,
    });
    if (i % 24 === 0 || i === count - 1) {
      const done = i + 1;
      const per = (Date.now() - started) / done;
      console.log(`  ${done}/${count}  h=${hKm.toFixed(1)} km  ${layerOf(hM)}  ${(per / 1000).toFixed(2)} s/frame  ~${Math.ceil(((count - done) * per) / 60000)} min left`);
    }
  }
} finally {
  server.close();
}

const ffmpeg = join(ROOT, "node_modules", ".bin", "ffmpeg.exe");
const mp4 = join(outDir, `${name}.mp4`);
const code = await new Promise((resolve) => {
  const p = spawn(ffmpeg, ["-y", "-framerate", String(FPS), "-i", join(framesDir, "f%04d.webp"),
    "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", mp4],
    { stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
  let err = "";
  p.stderr.on("data", (d) => (err += d));
  p.on("close", (c) => { if (c !== 0) console.error(err.split("\n").slice(-10).join("\n")); resolve(c); });
});

// The table is the deliverable: it is the only thing that can be checked against reality.
const csv = ["frame,video_s,real_s,altitude_km,layer,g_m_s2,density_kg_m3,pressure_hPa,horizon_km,earth_deg,sky,mean"];
for (const r of table) csv.push(Object.values(r).join(","));
await writeFile(join(outDir, `${name}-table.csv`), csv.join("\n") + "\n");

console.log(JSON.stringify({
  ok: code === 0, mp4, frames: count,
  mapping: {
    video_seconds: SECONDS, real_seconds: Math.round(realSeconds), real_time: hms(realSeconds),
    top_km: TOP / 1000, speed_kmh: Number((SPEED * 3.6).toFixed(1)),
    compression: Number((realSeconds / SECONDS).toFixed(0)),
    per_frame_km: Number(((TOP / 1000) / count).toFixed(4)),
    per_frame_real_s: Number((realSeconds / count).toFixed(2)),
  },
  final: table[table.length - 1],
  minutes: Number(((Date.now() - started) / 60000).toFixed(1)),
}, null, 2));
