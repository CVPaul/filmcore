// The renderer computes these from the drawing buffer and puts them in the page title,
// because a headless Chrome with --dump-dom has no other channel back.
export function check(ctx) {
  const frames = ctx.frames ?? [];
  if (frames.length === 0) return { message: "no frames were produced", fix: "check the render log" };
  const bad = frames.filter((f) => f.pixels && (f.pixels.clip > 0.04 || f.pixels.mean < 0.04 || f.pixels.dark > 0.85));
  if (bad.length === 0) return null;
  const worst = bad
    .map((f) => `t=${f.t} mean=${f.pixels.mean.toFixed(3)} clip=${(f.pixels.clip * 100).toFixed(1)}% dark=${(f.pixels.dark * 100).toFixed(0)}%`)
    .join("; ");
  return {
    message: `${bad.length} of ${frames.length} frames are clipped or black: ${worst}`,
    fix: "lower renderer.toneMappingExposure first, then the key light; a black frame is usually a missing environment for metals",
  };
}
