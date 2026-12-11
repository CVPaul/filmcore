// Static server for the stage, because ES modules will not load over file://.
// Serves web/ at /, node_modules/ at /node_modules/, film/ at /film/.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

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
    const file = join(ROOT, rel);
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
