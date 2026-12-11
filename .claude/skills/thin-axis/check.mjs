// Reads the eval log rather than the pipe source: the log reports real bounding boxes
// after booleans and instancing, which is what actually renders.
export function parseParts(log) {
  const parts = [];
  for (const line of log.split(/\r?\n/)) {
    const at = /^-\s*([\w./]+):.*bbox=\[([-\d.]+),([-\d.]+),([-\d.]+)\]\.\.\[([-\d.]+),([-\d.]+),([-\d.]+)\]/.exec(line);
    if (!at) continue;
    const [, name, x0, y0, z0, x1, y1, z1] = at;
    parts.push({
      name,
      size: [Number(x1) - Number(x0), Number(y1) - Number(y0), Number(z1) - Number(z0)],
    });
  }
  return parts;
}

// A bounding box cannot tell a floor from a backdrop: both are wide plates thin in y.
// The first version of this check flagged every one of them, and a real impasto run was
// blocked by ten false positives (its canvas `board`, the `sun` disc, the reflection
// strips). Only a name carries intent, so only a name can distinguish the mistake.
const GROUND = /(^|[_\-])(floor|ground|pavement|deck|terrain|base|road|stage)([_\-]|$)/i;

export function check(ctx) {
  const parts = parseParts(ctx.evalLog ?? "");
  const walls = parts.filter((part) => {
    if (!GROUND.test(part.name)) return false;
    const [x, y, z] = part.size;
    return y > 0 && y < x / 4 && y < z / 4;
  });
  if (walls.length === 0) return null;
  const names = walls.map((w) => `${w.name} [${w.size.map((n) => n.toFixed(2)).join(", ")}]`).join("; ");
  return {
    message: `these parts are named like a ground plane but are wide plates thin in y, so they stand up as walls: ${names}`,
    fix: 'put the thin axis on z: box(60, 60, 0.3) and align("z", ...)',
  };
}
