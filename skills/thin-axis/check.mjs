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

export function check(ctx) {
  const parts = parseParts(ctx.evalLog ?? "");
  const walls = parts.filter((part) => {
    const [x, y, z] = part.size;
    return y > 0 && y < x / 4 && y < z / 4;
  });
  if (walls.length === 0) return null;
  const names = walls.map((w) => `${w.name} [${w.size.map((n) => n.toFixed(2)).join(", ")}]`).join("; ");
  return {
    message: `these parts are wide plates thin in y, so they stand up as walls: ${names}`,
    fix: 'put the thin axis on z: box(60, 60, 0.3) and align("z", ...)',
  };
}
