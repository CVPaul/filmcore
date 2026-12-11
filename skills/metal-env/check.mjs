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
  return {
    message: `the set declares metallic=${metallic} but the stage has no scene.environment, so that material renders black`,
    fix: "add a PMREM environment (RoomEnvironment) and set scene.environmentIntensity around 0.35",
  };
}
