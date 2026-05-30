const http = require("http");
const fs = require("fs");
const path = require("path");
const { createWispServer } = require("@mercuryworkshop/wisp-js/server");

const PORT = process.env.PORT || 8080;
const PUBLIC_DIR = path.join(__dirname, "public");

const MIME_TYPES = {
  ".html": "text/html",
  ".js":   "application/javascript",
  ".mjs":  "application/javascript",
  ".css":  "text/css",
  ".wasm": "application/wasm",
  ".json": "application/json",
  ".ico":  "image/x-icon",
  ".png":  "image/png",
  ".svg":  "image/svg+xml",
};

const server = http.createServer((req, res) => {
  // Serve static files from /public
  let filePath = path.join(PUBLIC_DIR, req.url === "/" ? "/index.html" : req.url);

  // Prevent directory traversal
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  fs.stat(filePath, (err, stat) => {
    if (err || stat.isDirectory()) {
      // Try index.html inside directory
      const indexPath = path.join(filePath, "index.html");
      if (!err && stat.isDirectory() && fs.existsSync(indexPath)) {
        filePath = indexPath;
      } else {
        res.writeHead(404, { "Content-Type": "text/plain" });
        return res.end("404 Not Found");
      }
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";

    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(500);
        return res.end("Internal Server Error");
      }
      res.writeHead(200, { "Content-Type": contentType });
      res.end(data);
    });
  });
});

// Attach Wisp WebSocket server at /wisp/
createWispServer({ server, prefix: "/wisp/" });

server.listen(PORT, () => {
  console.log(`Scramjet proxy running at http://localhost:${PORT}`);
});
