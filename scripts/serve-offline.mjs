/**
 * Serve a pasta dist só em 127.0.0.1.
 * Uso: npm run build && npm run start:offline
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../dist");
const port = Number(process.env.PORT || 4173);
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
};

if (!fs.existsSync(root)) {
  console.error("Pasta dist não encontrada. Rode npm run build antes.");
  process.exit(1);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || "/", "http://127.0.0.1");
  let pathname = decodeURIComponent(url.pathname);
  if (pathname.includes("\0") || pathname.includes("..")) {
    res.writeHead(400);
    res.end("caminho inválido");
    return;
  }
  let file = path.join(root, pathname);
  if (!file.startsWith(root)) {
    res.writeHead(400);
    res.end("caminho inválido");
    return;
  }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) file = path.join(root, "index.html");
  const data = fs.readFileSync(file);
  res.writeHead(200, {
    "Content-Type": types[path.extname(file)] || "application/octet-stream",
    "Cache-Control": "no-cache",
    "Content-Length": data.length,
  });
  res.end(data);
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Ordem no Caos offline em http://127.0.0.1:${port}`);
});
