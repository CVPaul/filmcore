// Static server for the stage, because ES modules will not load over file://.
// Serves web/ at /, node_modules/ at /node_modules/, film/ at /film/.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
// pnpm may nest or hoist three, and "three/package.json" is not in its exports map:
// resolve the entry point, then walk up to the directory that holds build/.
function threeRoot() {
  let dir = dirname(require.resolve("three"));
  for (; ;) {
    if (existsSync(join(dir, "build", "three.module.js"))) return dir;
    const up = dirname(dir);
    if (up === dir) throw new Error("dailies: cannot locate the three package");
    dir = up;
  }
}
const THREE_DIR = threeRoot();

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".glb": "model/gltf-binary",
  ".png": "image/png",
  ".json": "application/json",
};

export function listen(port = 0) {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://x");
    // no traversal: normalize, then drop any leading ../
    const rel = normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, "");
    // normalize() turns / into \ on Windows, so match either separator.
    const file = /^three[\\/]/.test(rel) ? join(THREE_DIR, rel.slice(6)) : join(ROOT, rel);
    try {
      const body = await readFile(file);
      res.writeHead(200, {
        "content-type": TYPES[extname(file)] || "application/octet-stream",
        "cache-control": "no-store",
      });
      res.end(body);
    } catch {
      res.writeHead(404, { "content-type": "text/plain" });
      res.end(`not found: ${rel}`);
    }
  });
  return new Promise((resolve) => {
    server.listen(port, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

if (process.argv[1] && process.argv[1].endsWith("serve.mjs")) {
  const { port } = await listen(Number(process.env.PORT || 0));
  console.log(`serving on http://127.0.0.1:${port}/`);
}
