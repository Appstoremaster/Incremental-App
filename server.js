import { resolve, extname, sep } from "node:path";

const root = resolve(import.meta.dir);
const port = Number(process.env.PORT || 5173);
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

Bun.serve({
  hostname: "127.0.0.1",
  port,
  fetch(req) {
    const url = new URL(req.url);
    let path = decodeURIComponent(url.pathname);
    if (path === "/") path = "/index.html";
    const file = resolve(root, "." + path);
    if (file !== root && !file.startsWith(root + sep)) {
      return new Response("Forbidden", { status: 403 });
    }
    if (file.startsWith(resolve(root, ".freebuff"))) {
      return new Response("Forbidden", { status: 403 });
    }
    const blob = Bun.file(file);
    if (!blob.size) return new Response("Not found", { status: 404 });
    return new Response(blob, {
      headers: {
        "Content-Type": mime[extname(file)] || "application/octet-stream",
        "Cache-Control": "no-store",
      },
    });
  },
});

console.log(`Mooswinkel läuft auf http://127.0.0.1:${port}`);
