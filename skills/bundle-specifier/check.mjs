export function check(ctx) {
  const { bundles = [], packageName } = ctx;
  if (!packageName) return null;
  const bad = bundles.filter((entry) => entry !== packageName && !entry.startsWith("@") && packageName.endsWith(`/${entry}`));
  if (bad.length === 0) return null;
  return {
    message: `bundle list contains ${bad.map((b) => `"${b}"`).join(", ")} but the package is "${packageName}"; dsh will skip it`,
    fix: `replace with "${packageName}" and verify with dsh --profile <name> --dump-config`,
  };
}
