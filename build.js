const fs = require("fs");
const path = require("path");

const dirs = ["public/scram", "public/baremux", "public/libcurl"];
for (const dir of dirs) fs.mkdirSync(dir, { recursive: true });

function copyIfExists(src, dest) {
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    console.log(`Copied: ${path.basename(src)} -> ${dest}`);
  } else {
    console.warn(`WARN: Not found: ${src}`);
  }
}

function findPackageDir(name) {
  // Walk up from node_modules manually — avoids require.resolve ESM issues
  const base = path.join(__dirname, "node_modules", name);
  if (fs.existsSync(base)) return base;
  throw new Error(`Package not found: ${name}`);
}

// Scramjet
const scramjetDist = path.join(findPackageDir("@mercuryworkshop/scramjet"), "dist");
if (fs.existsSync(scramjetDist)) {
  for (const file of fs.readdirSync(scramjetDist)) {
    copyIfExists(path.join(scramjetDist, file), `public/scram/${file}`);
  }
} else {
  console.warn("WARN: scramjet dist not found at", scramjetDist);
}

// BareMux
const baremuxDist = path.join(findPackageDir("@mercuryworkshop/bare-mux"), "dist");
copyIfExists(path.join(baremuxDist, "worker.js"), "public/baremux/worker.js");

// libcurl
const libcurlDir = findPackageDir("@mercuryworkshop/libcurl-transport");
const libcurlDist = path.join(libcurlDir, "dist");
if (fs.existsSync(libcurlDist)) {
  for (const file of fs.readdirSync(libcurlDist)) {
    copyIfExists(path.join(libcurlDist, file), `public/libcurl/${file}`);
  }
}

console.log("\nBuild complete!");
