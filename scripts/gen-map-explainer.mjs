// Generates film/sets/demo-map-explainer.pipe — a coastal relief map block.
// Sculta is Z-up: (x, y) is the map plane, z is up. One world unit = 1 km.
// Land relief is exaggerated x3 (stated on screen); bathymetry is real depth x1.15.
import { writeFileSync } from "node:fs";

const X0 = -34, X1 = 34, Y0 = -28, Y1 = 28, PITCH = 0.62, EXAG = 3.0, SEA_EXAG = 1.15;
const NX = Math.round((X1 - X0) / PITCH) + 1;
const NY = Math.round((Y1 - Y0) / PITCH) + 1;

// Deterministic value noise.
const hash = (i, j) => {
  let h = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return h - Math.floor(h);
};
const smooth = (t) => t * t * (3 - 2 * t);
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), fx = smooth(x - i), fy = smooth(y - j);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}
const fbm = (x, y) => 0.55 * noise(x, y) + 0.3 * noise(x * 2.03 + 5.2, y * 2.03 - 1.7) + 0.15 * noise(x * 4.1 - 3, y * 4.1 + 8);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smoothstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Mainland coast: land is north of this line.
const coast = (x) => 5.0 + 4.8 * Math.sin(0.075 * x + 0.5) + 1.9 * Math.sin(0.21 * x + 1.3) + 1.1 * Math.sin(0.045 * x - 0.3);

// Island: rotated ellipse around (17, -13).
function islandR(x, y) {
  const dx = x - 24, dy = y + 14, c = Math.cos(0.35), s = Math.sin(0.35);
  const u = (dx * c - dy * s) / 7, v = (dx * s + dy * c) / 5;
  return Math.sqrt(u * u + v * v);
}

// Real elevation in km (land > 0), or negative depth in km (sea).
function height(x, y) {
  const d = y - coast(x);              // km inland (negative offshore)
  const r = islandR(x, y);             // <1 is island land
  const isIsland = r < 1;
  const land = d > 0 || isIsland;

  if (!land) {
    const off = isIsland ? (r - 1) * 5 : -d;
    let depth = 0.03 + 1.55 * smoothstep(0, 20, off);
    // Deep channel threading the strait, south-west to north-east.
    const ch = Math.exp(-Math.pow(distToPolyline(x, y, [[-22, -28], [-8, -24], [4, -19], [12, -12], [15, -5], [14, 2], [11, 6]]) / 2.4, 2));
    depth += 1.15 * ch;
    depth *= 0.94 + 0.12 * noise(x * 0.4 + 11, y * 0.4 + 3);
    return -depth;
  }

  const inland = isIsland ? (1 - r) * 7 : d;
  let e = 0.07 + smoothstep(0, 6, inland) * 0.16;
  // Main mountain mass, north-west.
  e += 1.65 * Math.exp(-Math.pow((x + 20) / 10, 2) - Math.pow((y - 14) / 5.0, 2));
  e += 1.00 * Math.exp(-Math.pow((x + 4) / 8.5, 2) - Math.pow((y - 11) / 4.2, 2));
  e += 0.70 * Math.exp(-Math.pow((x + 32) / 6, 2) - Math.pow((y - 5) / 3.6, 2));
  // Distant ranges behind the plain: they close the top of the regional frame.
  e += 0.95 * Math.exp(-Math.pow((y - 33) / 7, 2)) * (0.55 + 0.45 * Math.sin(x * 0.075 + 0.8));
  e += 1.55 * Math.exp(-Math.pow((y - 46) / 11, 2)) * (0.5 + 0.5 * Math.sin(x * 0.045 - 2.1));
  // Island peak.
  e += 0.95 * Math.pow(1 - clamp(r, 0, 1), 1.7);
  // Roughness, stronger with altitude.
  e += (fbm(x * 0.22, y * 0.22) - 0.5) * (0.10 + e * 0.22);
  e += (fbm(x * 0.9 + 7, y * 0.9 - 2) - 0.5) * 0.045;
  e = Math.max(0.012, e) * smoothstep(0, 1.6, inland);
  return e;
}

function distToPolyline(x, y, pts) {
  let best = 1e9;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const vx = bx - ax, vy = by - ay, wx = x - ax, wy = y - ay;
    const t = clamp((wx * vx + wy * vy) / (vx * vx + vy * vy), 0, 1);
    best = Math.min(best, Math.hypot(x - (ax + vx * t), y - (ay + vy * t)));
  }
  return best;
}

const landBands = [
  { name: "shore", max: 0.05, color: [0.64, 0.62, 0.53] },
  { name: "lowland", max: 0.24, color: [0.41, 0.44, 0.36] },
  { name: "scrub", max: 0.58, color: [0.33, 0.38, 0.31] },
  { name: "rock", max: 1.05, color: [0.44, 0.45, 0.43] },
  { name: "highrock", max: 1.55, color: [0.58, 0.59, 0.57] },
  { name: "snow", max: 99, color: [0.84, 0.84, 0.82] },
];
const seaBands = [
  { name: "shelf_sand", max: 0.12, color: [0.54, 0.48, 0.34] },
  { name: "shelf_teal", max: 0.34, color: [0.23, 0.36, 0.32] },
  { name: "slope", max: 0.75, color: [0.09, 0.21, 0.23] },
  { name: "deep", max: 1.45, color: [0.035, 0.095, 0.135] },
  { name: "abyss", max: 99, color: [0.014, 0.038, 0.068] },
];

const cells = [];
for (let iy = 0; iy < NY; iy++) {
  for (let ix = 0; ix < NX; ix++) {
    const x = X0 + ix * PITCH, y = Y0 + iy * PITCH;
    const h = height(x, y);
    const land = h > 0;
    const z = land ? h * EXAG : h * SEA_EXAG;
    const bands = land ? landBands : seaBands;
    const key = land ? h : -h;
    const band = bands.find((b) => key < b.max) ?? bands[bands.length - 1];
    cells.push({ x, y, z, band: band.name, land });
  }
}

const fmt = (v) => Number(v.toFixed(3));
function instLine(cells, band, proto, name) {
  const at = cells.map((c) => `(${fmt(c.x)},${fmt(c.y)},${fmt(c.z)})`).join(",");
  return `inst(${proto}, at=[${at}], name="${name}")`;
}

let pipe = `# Coastal relief map, frame 0. Generated by scripts/gen-map-explainer.mjs.
# Sculta Z-up. One unit = 1 km; land relief x3, bathymetry x1.15. Grid ${NX}x${NY}.
`;
// Terrain columns. Each prototype's top sits at local z=0; the instance z is the ground height.
for (const b of landBands) {
  const list = cells.filter((c) => c.land && c.band === b.name);
  if (!list.length) continue;
  pipe += `_t_${b.name} = box(${PITCH}, ${PITCH}, 9.0) | align("z", "max", 0) | mat("${b.name}", color=(${b.color.join(",")}), metallic=0.0, roughness=0.95)\n`;
  pipe += instLine(list, b, `_t_${b.name}`, `terrain_${b.name}`) + "\n";
}
for (const b of seaBands) {
  const list = cells.filter((c) => !c.land && c.band === b.name);
  if (!list.length) continue;
  pipe += `_t_${b.name} = box(${PITCH}, ${PITCH}, 9.0) | align("z", "max", 0) | mat("${b.name}", color=(${b.color.join(",")}), metallic=0.0, roughness=0.92)\n`;
  pipe += instLine(list, b, `_t_${b.name}`, `terrain_${b.name}`) + "\n";
}

// Coarse outer ring: the region continues past the frame; it is lowered and
// tucked under the fine grid so the seam never reads as an edge.
const CX0 = -130, CX1 = 130, CY0 = -130, CY1 = 130, CP = 2.6;
const coarse = [];
for (let y = CY0; y <= CY1; y += CP) {
  for (let x = CX0; x <= CX1; x += CP) {
    const h = height(x, y);
    const land = h > 0;
    const z = (land ? h * EXAG : h * SEA_EXAG) - 0.05;
    const bands = land ? landBands : seaBands;
    const band = bands.find((b) => (land ? h : -h) < b.max) ?? bands[bands.length - 1];
    coarse.push({ x, y, z, band: band.name, land });
  }
}
for (const b of [...landBands, ...seaBands]) {
  const list = coarse.filter((c) => c.band === b.name);
  if (!list.length) continue;
  pipe += `_c_${b.name} = box(${CP}, ${CP}, 9.0) | align("z", "max", 0) | mat("${b.name}", color=(${b.color.join(",")}), metallic=0.0, roughness=0.95)\n`;
  pipe += instLine(list, b, `_c_${b.name}`, `terrain_coarse_${b.name}`) + "\n";
}

// Sea surface: a wide slab. Stage replaces it with a single plane and shades it.
pipe += `sea_surface = box(260, 260, 0.04) | align("z", "min", -0.02) | mat("sea", color=(0.012,0.032,0.055), metallic=0.0, roughness=0.10, alpha=0.84)\n`;

// --- Routes -----------------------------------------------------------------
const landPath = [[-24, 16], [-19, 14.4], [-14, 12.8], [-8.5, 11.6], [-3, 10.4], [2.5, 9.6], [7.5, 9.1], [12, 8.6]];
const lanePath = [[0.5, -36], [2.6, -30], [5.0, -24], [7.6, -18], [9.8, -12], [11.4, -6], [11.8, 0], [11, 6.4]];

const t3 = (x, y) => Math.max(0.14, height(x, y) * EXAG + 0.14);
const landPts = landPath.map(([x, y]) => [x, y, t3(x, y)]);
const routeGlowPts = landPts.map(([x, y, z]) => `(${x},${y},${fmt(z + 0.16)})`).join(",");
const routeCasePts = landPts.map(([x, y, z]) => `(${x},${y},${fmt(z + 0.01)})`).join(",");
pipe += `route_casing = tube([${routeCasePts}], r=0.145) | mat("route_casing", color=(0.045,0.045,0.05), metallic=0.05, roughness=0.75)\n`;
pipe += `route_glow = tube([${routeGlowPts}], r=0.048) | mat("glow_route", color=(1.0,0.55,0.20), emissive=(1.0,0.48,0.16), emissive_strength=3.2, roughness=0.4)\n`;

// Ribbon polygon from a centreline and a width (xy only).
function ribbon(pts, w) {
  const left = [], right = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
    left.push([pts[i][0] - dy * w / 2, pts[i][1] + dx * w / 2]);
    right.push([pts[i][0] + dy * w / 2, pts[i][1] - dx * w / 2]);
  }
  return [...left, ...right.reverse()];
}
const lanePoly = ribbon(lanePath, 0.34);
pipe += `lane_ribbon = extrude2d([${lanePoly.map((p) => `(${fmt(p[0])},${fmt(p[1])})`).join(",")}], z0=0.02, z1=0.075) | mat("glow_lane_ribbon", color=(0.95,0.62,0.30), emissive=(0.9,0.55,0.22), emissive_strength=0.22, metallic=0.0, roughness=0.5, alpha=0.42)\n`;
const laneGlowPts = lanePath.map(([x, y]) => `(${x},${y},0.10)`).join(",");
pipe += `lane_center = tube([${laneGlowPts}], r=0.055) | mat("glow_lane", color=(1.0,0.86,0.62), emissive=(1.0,0.82,0.55), emissive_strength=1.6, roughness=0.4)\n`;

// Travelling head near the strait + tapered wake.
const head = [5.0, -24];
const wakePts = [[0.5, -36], [2.6, -30], [3.8, -27], head];
const wakeLeft = [], wakeRight = [];
for (let i = 0; i < wakePts.length; i++) {
  const a = wakePts[Math.max(0, i - 1)], b = wakePts[Math.min(wakePts.length - 1, i + 1)];
  let dx = b[0] - a[0], dy = b[1] - a[1]; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
  const w = 0.05 + 0.85 * (i / (wakePts.length - 1));
  wakeLeft.push([wakePts[i][0] - dy * w, wakePts[i][1] + dx * w]);
  wakeRight.push([wakePts[i][0] + dy * w, wakePts[i][1] - dx * w]);
}
const wakePoly = [...wakeLeft, ...wakeRight.reverse()];
pipe += `lane_wake = extrude2d([${wakePoly.map((p) => `(${fmt(p[0])},${fmt(p[1])})`).join(",")}], z0=0.085, z1=0.10) | mat("glow_wake", color=(1.0,0.78,0.5), emissive=(1.0,0.7,0.4), emissive_strength=1.4, roughness=0.4, alpha=0.5)\n`;
pipe += `lane_head = sphere(0.22) | scale(1.0, 1.0, 0.38) | move(${head[0]}, ${head[1]}, 0.16) | mat("glow_head", color=(1.0,0.9,0.7), emissive=(1.0,0.88,0.62), emissive_strength=6.0, roughness=0.3)\n`;

writeFileSync(new URL("../film/sets/demo-map-explainer.pipe", import.meta.url), pipe);
console.log(`wrote pipe: ${pipe.split("\n").length} lines, ${cells.length} terrain columns, ${NX}x${NY}`);
