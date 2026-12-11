import { test } from "node:test";
import assert from "node:assert/strict";
import { apply } from "../plugin/index.js";

function harness(config) {
  const tools = [];
  apply({ tools: { register: (t) => tools.push(t) } }, config);
  return tools;
}

test("registers a frame tool and a set tool", () => {
  const tools = harness({ root: process.cwd() });
  assert.deepEqual(tools.map((t) => t.name).sort(), ["dailies_frame", "dailies_set"]);
  for (const t of tools) {
    assert.equal(typeof t.output.render, "function");
    assert.equal(t.parameters.type, "object");
  }
});

test("renders a frame through the tool", async () => {
  const tools = harness({ root: process.cwd() });
  const frame = tools.find((t) => t.name === "dailies_frame");
  const out = await frame.execute({ times: [1.5] });
  assert.equal(out.frames.length, 1);
  assert.match(out.frames[0], /t1p5\.png/);
});