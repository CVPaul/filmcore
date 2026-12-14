// The rule this check was written for is real: a metallic material with nothing to reflect
// renders black. But the declaration is not the outcome.
//
// 2026-12-12, archive-lighttable: the pipe declared metallic=0.85 on twelve aluminum
// parts, the stage had no scene.environment, and this check blocked it. The frame was
// fine. The stage was not lighting a 3D scene at all - it painted the whole light table
// on a canvas. Nothing in the source could have told us that; the picture could.
export function maxMetallic(pipe) {
  const values = [...(pipe ?? "").matchAll(/metallic\s*=\s*([\d.]+)/g)].map((m) => Number(m[1]));
  return values.length === 0 ? 0 : Math.max(...values);
}

export function hasEnvironment(stageHtml) {
  return /\bscene\.environment\s*=/.test(stageHtml ?? "");
}

export function check(ctx) {
  const metallic = maxMetallic(ctx.pipe);
  if (metallic <= 0.5) return null;
  if (hasEnvironment(ctx.stageHtml)) return null;

  // No environment is only a suspicion. A dark frame is the evidence.
  const pixels = (ctx.frames ?? [])[0]?.pixels ?? null;
  if (!pixels || pixels.mean >= 0.05) return null;

  return {
    message: `the set declares metallic=${metallic} with no scene.environment and the frame came out dark (mean ${pixels.mean})`,
    fix: "add a PMREM environment (RoomEnvironment) and set scene.environmentIntensity around 0.35",
  };
}
