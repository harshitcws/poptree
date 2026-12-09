const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const root = fs.realpathSync(path.resolve(process.argv[2] || "dist"));
const port = Number(process.argv[3] ?? 8088);
const types = { ".html": "text/html", ".js": "application/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".ttf": "font/ttf", ".woff2": "font/woff2", ".ico": "image/x-icon" };
const server = http.createServer((req, res) => {
  if (!["GET", "HEAD"].includes(req.method)) { res.writeHead(405); return res.end(); }
  let route;
  try { route = decodeURIComponent(new URL(req.url, "http://localhost").pathname); } catch { res.writeHead(400); return res.end(); }
  let file = path.resolve(root, "." + route);
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
  if (!fs.existsSync(file) && ["/demo", "/demo/", "/delete-account", "/delete-account/"].includes(route)) file = path.join(root, "index.html");
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end(); }
  res.setHeader("Content-Type", types[path.extname(file)] || "application/octet-stream");
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "HEAD") return res.end();
  fs.createReadStream(file).pipe(res);
});
server.listen(port, "127.0.0.1", () => console.log(`PopTree local preview: http://127.0.0.1:${server.address().port}`));
