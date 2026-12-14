// These tests fix the behaviour that matters: a check must fire on the real failure and
// stay quiet on the real fix. Both inputs are taken from set files that actually rendered.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseParts, check as thinAxis } from "../.claude/skills/thin-axis/check.mjs";
import { check as exposure } from "../.claude/skills/exposure/check.mjs";
import { check as metalEnv } from "../.claude/skills/metal-env/check.mjs";
import { check as bundleSpecifier } from "../.claude/skills/bundle-specifier/check.mjs";
import { parseSkill, serializeSkill } from "../service/skills.mjs";
import { metrics } from "../service/store.mjs";

const WALL_LOG = "- floor: V=8 F=6 WT=ok bbox=[-12.00,-0.15,-12.00]..[12.00,0.15,12.00] size=[24.00,0.30,24.00]";
const FLOOR_LOG = "- floor: V=8 F=6 WT=ok bbox=[-30.00,-30.00,-0.15]..[30.00,30.00,0.15] size=[60.00,60.00,0.30]";

test("parseParts reads real bounding boxes out of the eval log", () => {
  const [part] = parseParts(FLOOR_LOG);
  assert.equal(part.name, "floor");
  assert.deepEqual(part.size, [60, 60, 0.3]);
});

test("thin-axis fires on the wall-as-floor and stays quiet on the fix", () => {
  assert.match(thinAxis({ evalLog: WALL_LOG }).message, /walls: floor/);
  assert.equal(thinAxis({ evalLog: FLOOR_LOG }), null);
});

// A real impasto run produced these and the first version of the check blocked all of it.
test("thin-axis does not fire on a deliberate vertical plate", () => {
  const log = [
    "- board: V=8 F=6 WT=ok bbox=[-9.80,-0.30,0.00]..[9.80,0.30,11.20] size=[19.60,0.60,11.20]",
    "- sun: V=8 F=6 WT=ok bbox=[-0.50,-0.11,6.00]..[0.50,0.11,7.00] size=[1.00,0.22,1.00]",
    "- under_far: V=8 F=6 WT=ok bbox=[-9.80,-0.01,1.00]..[9.80,0.01,2.20] size=[19.60,0.02,1.20]",
  ].join("\n");
  assert.equal(thinAxis({ evalLog: log }), null);
});

test("thin-axis still catches a floor that was built as a wall", () => {
  const log = "- floor: V=8 F=6 WT=ok bbox=[-12.00,-0.15,-12.00]..[12.00,0.15,12.00] size=[24.00,0.30,24.00]";
  assert.match(thinAxis({ evalLog: log }).message, /floor/);
});

test("thin-axis leaves a tall pillar alone", () => {
  const pillar = "- mono: V=8 F=6 WT=ok bbox=[-0.55,-0.55,0.15]..[0.55,0.55,6.55] size=[1.10,1.10,6.40]";
  assert.equal(thinAxis({ evalLog: pillar }), null);
});

test("exposure fires on a clipped or black frame", () => {
  const clipped = exposure({ frames: [{ t: 0, pixels: { mean: 0.9, clip: 0.4, dark: 0 } }] });
  assert.match(clipped.message, /1 of 1 frames are clipped/);
  const black = exposure({ frames: [{ t: 0, pixels: { mean: 0.01, clip: 0, dark: 0.97 } }] });
  assert.ok(black);
  assert.equal(exposure({ frames: [{ t: 0, pixels: { mean: 0.14, clip: 0, dark: 0.49 } }] }), null);
});

test("metal-env needs both halves of the evidence", () => {
  const pipe = 'ring = cyl(2.6, 0.22) | mat("brass", metallic=0.95, roughness=0.22)';
  // No environment is a suspicion; a dark frame is the evidence.
  assert.equal(metalEnv({ pipe, stageHtml: "renderer.render(scene, camera)" }), null);
  assert.ok(metalEnv({ pipe, stageHtml: "", frames: [{ pixels: { mean: 0.02 } }] }));
  assert.equal(metalEnv({ pipe, stageHtml: "scene.environment = pmrem.fromScene(x).texture;" }), null);
  assert.equal(metalEnv({ pipe: 'floor = box(1,1,1) | mat("stone", metallic=0.0)', stageHtml: "" }), null);
});

test("bundle-specifier catches a scoped package listed by its short name", () => {
  const violation = bundleSpecifier({ bundles: ["mneme-guard", "filmcore"], packageName: "@xqli02/filmcore" });
  assert.match(violation.message, /"filmcore"/);
  assert.equal(bundleSpecifier({ bundles: ["@xqli02/filmcore"], packageName: "@xqli02/filmcore" }), null);
});

test("SKILL.md carries only what the agent needs, and counters stay out of it", () => {
  const source = "---\nname: x\ndescription: 什么时候用它\n---\n\n正文\n";
  const { meta, prose } = parseSkill(source);
  assert.equal(meta.description, "什么时候用它");
  assert.equal(prose, "正文");
  const again = serializeSkill({ name: "x", description: "y" }, "body");
  assert.equal(parseSkill(again).meta.name, "x");
  assert.ok(!again.includes("fired"));
});

test("metrics reports first-pass rate per day, not a fake percentage", () => {
  const tasks = [
    { created: "2026-12-11T10:00:00Z", status: "ok", violations: [] },
    { created: "2026-12-11T11:00:00Z", status: "violations", violations: [{ skill: "thin-axis" }] },
  ];
  const result = metrics(tasks, [{ score: 4 }, { score: 5 }]);
  assert.equal(result.days[0].firstPass, 1);
  assert.equal(result.days[0].tasks, 2);
  assert.equal(result.days[0].firstPassRate, 0.5);
  assert.equal(result.days[0].violations["thin-axis"], 1);
  assert.equal(result.meanScore, 4.5);
});
