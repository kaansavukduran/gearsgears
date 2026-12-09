// Paket boyutu sınırı: ilk yükleme hafif kalmalı, Three.js yalnız 3B açılınca yüklenmeli.
// Kullanım: npm run build && node scripts/size-check.mjs
import { readFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join } from "node:path";

const DIST = "dist";
const KB = 1024;
const BUDGET = {
  entryJs: 140 * KB, // index-*.js, gzip (2026-12-09: 122 KB)
  css: 20 * KB, // index-*.css, gzip
  player: 110 * KB, // mount3d-*.js (Three.js çekirdeği dahil), gzip (2026-12-09: 93 KB)
};

const assets = readdirSync(join(DIST, "assets"));
const gz = (f) => gzipSync(readFileSync(join(DIST, "assets", f))).length;
const html = readFileSync(join(DIST, "index.html"), "utf8");
const entry = [...html.matchAll(/assets\/(index-[^"]+\.js)/g)].map((m) => m[1]);
const css = assets.filter((f) => f.startsWith("index-") && f.endsWith(".css"));
const player = assets.filter((f) => f.startsWith("mount3d-") && f.endsWith(".js"));

const fails = [];
const check = (name, files, budget) => {
  const total = files.reduce((a, f) => a + gz(f), 0);
  console.log(`${name.padEnd(9)} ${(total / KB).toFixed(1).padStart(7)} KB gzip (budget ${budget / KB} KB) ${files.join(", ")}`);
  if (!files.length) fails.push(`${name}: file not found`);
  if (total > budget) fails.push(`${name}: ${(total / KB).toFixed(1)} KB > ${budget / KB} KB`);
};
check("entry JS", entry, BUDGET.entryJs);
check("CSS", css, BUDGET.css);
check("3D player", player, BUDGET.player);
for (const f of entry) if (readFileSync(join(DIST, "assets", f), "utf8").includes("WebGLRenderer")) fails.push(`${f}: Three.js is in the entry chunk`);

if (fails.length) { console.error("size check FAILED\n- " + fails.join("\n- ")); process.exit(1); }
console.log("size check passed");
