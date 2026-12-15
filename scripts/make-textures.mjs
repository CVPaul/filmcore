// Procedural material textures: colour, roughness, and a normal map derived from the same
// height field. The point is to hide how crude the geometry is - the car is a box, so the
// box has to carry panel seams, rivets, grime and specular break-up instead.
//
//   node scripts/make-textures.mjs
//
// Everything is written into film/textures/ and is deterministic: the same run produces the
// same bytes, which is the same promise the renderer makes.
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const OUT = "film/textures";
await mkdir(OUT, { recursive: true });
const S = 1024;

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

/** Value noise on a lattice, bilinearly interpolated, a few octaves deep. */
function noiseField(size, cell, seed) {
  const r = rng(seed);
  const n = Math.ceil(size / cell) + 2;
  const lat = new Float32Array(n * n);
  for (let i = 0; i < lat.length; i++) lat[i] = r();
  const out = new Float32Array(size * size);
  const at = (i, j) => lat[Math.min(n - 1, j) * n + Math.min(n - 1, i)];
  for (let y = 0; y < size; y++) {
    const fy = y / cell, j = Math.floor(fy), ty = fy - j;
    for (let x = 0; x < size; x++) {
      const fx = x / cell, i = Math.floor(fx), tx = fx - i;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const a = at(i, j) * (1 - sx) + at(i + 1, j) * sx;
      const b = at(i, j + 1) * (1 - sx) + at(i + 1, j + 1) * sx;
      out[y * size + x] = a * (1 - sy) + b * sy;
    }
  }
  return out;
}

function fbm(size, seed, octaves = 4, baseCell = 64) {
  const out = new Float32Array(size * size);
  let amp = 1, total = 0, cell = baseCell;
  for (let o = 0; o < octaves; o++) {
    const f = noiseField(size, Math.max(2, Math.round(cell)), seed + o * 7919);
    for (let i = 0; i < out.length; i++) out[i] += f[i] * amp;
    total += amp;
    amp *= 0.5;
    cell /= 2;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

/** The height field every other map is derived from. */
function steelHeight(size, seed) {
  const h = new Float32Array(size * size).fill(0.5);
  const panel = size / 4;                 // four panels across
  const seam = 5;

  // seam grooves
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = Math.min(x % panel, panel - (x % panel));
      const dy = Math.min(y % panel, panel - (y % panel));
      const d = Math.min(dx, dy);
      if (d < seam) h[y * size + x] -= 0.35 * (1 - d / seam);
    }
  }

  // rivets along the seams
  const r = rng(seed + 17);
  for (let py = 0; py < size / panel; py++) {
    for (let px = 0; px < size / panel; px++) {
      const bx = px * panel, by = py * panel;
      for (const [cx, cy] of [[bx + panel / 2, by], [bx, by + panel / 2]]) {
        for (let t = 0; t < 9; t++) {
          const ox = cx + (t - 4) * (panel / 10);
          const rad = 3.2;
          for (let y = Math.round(oy0(cy) - 4); y <= oy0(cy) + 4; y++) {
            for (let x = Math.round(ox - 4); x <= ox + 4; x++) {
              const dd = Math.hypot(x - ox, y - cy);
              if (dd < rad && x >= 0 && y >= 0 && x < size && y < size) {
                h[y * size + x] += 0.22 * (1 - dd / rad);
              }
            }
          }
        }
      }
    }
  }

  // fine brushed grain
  const grain = fbm(size, seed + 31, 4, 6);
  for (let i = 0; i < h.length; i++) h[i] += (grain[i] - 0.5) * 0.06;

  // scratches
  const rs = rng(seed + 99);
  for (let s = 0; s < 140; s++) {
    const x0 = rs() * size, y0 = rs() * size, len = 20 + rs() * 160, ang = (rs() - 0.5) * 0.9;
    for (let t = 0; t < len; t++) {
      const x = Math.round(x0 + Math.cos(ang) * t), y = Math.round(y0 + Math.sin(ang) * t);
      if (x < 0 || y < 0 || x >= size || y >= size) break;
      h[y * size + x] -= 0.08;
    }
  }
  return h;
}
function oy0(v) { return v; }

function heightToNormal(h, size, strength = 2.2) {
  const buf = Buffer.alloc(size * size * 3);
  const H = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * strength;
      const dy = (H(x, y + 1) - H(x, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 3;
      buf[i] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      buf[i + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      buf[i + 2] = Math.round((1 / len) * 0.5 * 255 + 127);
    }
  }
  return buf;
}

async function png(name, buf, size, channels = 3) {
  await sharp(buf, { raw: { width: size, height: size, channels } }).png({ compressionLevel: 9 }).toFile(`${OUT}/${name}`);
}

// --- steel: colour, roughness, normal ---------------------------------------------------
{
  const h = steelHeight(S, 1234);
  const grime = fbm(S, 4242, 5, 96);
  const colour = Buffer.alloc(S * S * 3);
  const rough = Buffer.alloc(S * S * 3);
  // Per-panel tone variation: a wall of identical plates reads as plastic, a wall of plates
  // cut from different heats reads as steel.
  const rp = rng(20260101);
  const panelTone = [];
  for (let i = 0; i < 4 * 4; i++) panelTone.push(0.86 + rp() * 0.28);
  for (let i = 0; i < S * S; i++) {
    const hv = h[i];
    const dirt = Math.max(0, grime[i] - 0.44) * 2.6;
    const px = (i % S) / (S / 4), py = Math.floor(i / S) / (S / 4);
    const tone = panelTone[Math.min(15, Math.floor(py) * 4 + Math.floor(px))];
    let base = (0.52 + (hv - 0.5) * 0.62) * tone;
    base *= 1 - dirt * 0.45;
    const r = Math.max(0, Math.min(1, base * 1.02));
    const g = Math.max(0, Math.min(1, base * 1.0));
    const b = Math.max(0, Math.min(1, base * 0.97));
    colour[i * 3] = Math.round(r * 255);
    colour[i * 3 + 1] = Math.round(g * 255);
    colour[i * 3 + 2] = Math.round(b * 255);
    // rough where dirty, smoother on raised metal
    const rv = Math.max(0, Math.min(1, 0.55 + dirt * 0.5 - (hv - 0.5) * 0.4));
    rough[i * 3] = rough[i * 3 + 1] = rough[i * 3 + 2] = Math.round(rv * 255);
  }
  await png("steel.png", colour, S);
  await png("steel-rough.png", rough, S);
  await png("steel-normal.png", heightToNormal(h, S, 2.4), S);
}

// --- cable: a woven composite strand ----------------------------------------------------
{
  const size = 512;
  const buf = Buffer.alloc(size * size * 3);
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // diagonal weave
      const w = Math.sin((x + y) * 0.8) * 0.5 + Math.sin((x - y) * 0.8) * 0.5;
      const v = 0.55 + w * 0.22;
      h[y * size + x] = v;
      const i = (y * size + x) * 3;
      buf[i] = Math.round(v * 120);
      buf[i + 1] = Math.round(v * 128);
      buf[i + 2] = Math.round(v * 140);
    }
  }
  await png("cable.png", buf, size);
  await png("cable-normal.png", heightToNormal(h, size, 3.2), size);
}

// --- concrete pad -----------------------------------------------------------------------
{
  const size = 1024;
  const n1 = fbm(size, 777, 6, 128);
  const n2 = fbm(size, 888, 4, 12);
  const buf = Buffer.alloc(size * size * 3);
  for (let i = 0; i < size * size; i++) {
    const v = 0.42 + (n1[i] - 0.5) * 0.28 + (n2[i] - 0.5) * 0.12;
    const c = Math.max(0, Math.min(1, v));
    buf[i * 3] = Math.round(c * 255);
    buf[i * 3 + 1] = Math.round(c * 250);
    buf[i * 3 + 2] = Math.round(c * 240);
  }
  await png("concrete.png", buf, size);
}

console.log("textures written:", (await import("node:fs/promises")).readdir(OUT).then((f) => f.join(" ")));

// --- cloud sprite: soft-edged puff ------------------------------------------------------
// Built from noise rather than the NASA cloud map: that map is almost entirely transparent
// (mean alpha 7 of 255), so using it produced either nothing or hard-edged rectangles.
{
  const w = 512, hgt = 256;
  const n = fbm(512, 31337, 5, 46);
  const n2 = fbm(512, 5150, 4, 18);
  const out = Buffer.alloc(w * hgt * 4);
  for (let y = 0; y < hgt; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const dx = (x / w - 0.5) * 2, dy = (y / hgt - 0.5) * 2;
      const r = Math.min(1, Math.hypot(dx, dy) / 1.02);
      const fall = Math.pow(1 - r, 1.9);
      const puff = Math.min(1, Math.max(0, (n[i] * 0.75 + n2[i] * 0.45 - 0.42) * 3.1));
      const a = Math.min(1, fall * puff * 1.5);
      const k = i * 4;
      const shade = 0.86 + 0.14 * n2[i];
      out[k] = Math.round(238 * shade);
      out[k + 1] = Math.round(242 * shade);
      out[k + 2] = Math.round(250 * shade);
      out[k + 3] = Math.round(a * 255);
    }
  }
  await sharp(out, { raw: { width: w, height: hgt, channels: 4 } }).png({ compressionLevel: 9 })
    .toFile(`${OUT}/cloud-sprite.png`);
}