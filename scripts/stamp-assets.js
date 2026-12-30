#!/usr/bin/env node
// Stamps index.html with a short content hash for every CSS and JS file, so a
// browser never mixes a cached old file with a new one after an update.
//
// The stylesheet and entry script get ?v=<hash>, and an import map sends each
// module import (./data.js, ./view.js, ...) to its own ?v=<hash> URL too.
//
//   node scripts/stamp-assets.js          rewrite index.html
//   node scripts/stamp-assets.js --check  exit 1 if index.html is out of date
//
// Run it after changing anything in css/ or js/. Node standard library only.

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const root = path.join(__dirname, "..");
const indexPath = path.join(root, "index.html");
const hash = (rel) => crypto.createHash("sha256").update(fs.readFileSync(path.join(root, rel))).digest("hex").slice(0, 10);

const js = fs.readdirSync(path.join(root, "js")).filter((f) => f.endsWith(".js")).sort().map((f) => `js/${f}`);
// These JSON files change together with the historical UI. An older unversioned
// response can otherwise pair a new postponement notice with an obsolete pin.
const venueFiles = ["sites", "stadium-history", "playback-index", "game-stories", "venue-news"].map(name => "data/history/" + name + ".json");
const map = Object.fromEntries([...js, ...venueFiles].map((f) => [`./${f}`, `./${f}?v=${hash(f)}`]));
const styles = ["css/style.css", "css/history-venue.css", "css/league-atlas.css", "css/match-card.css", "css/era-atlas.css", "css/range-results.css", "css/playoff-tree.css", "css/rotation.css"];
const block = [
  "<!-- assets:start (written by scripts/stamp-assets.js, do not edit by hand) -->",
  ...styles.map(file => `  <link rel="stylesheet" href="${file}?v=${hash(file)}">`),
  `  <script type="importmap">${JSON.stringify({ imports: map })}</script>`,
  `  <script type="module" src="${map["./js/app.js"].slice(2)}"></script>`,
  "  <!-- assets:end -->",
].join("\n");

const html = fs.readFileSync(indexPath, "utf8");
const re = /<!-- assets:start[\s\S]*?<!-- assets:end -->/;
if (!re.test(html)) {
  console.error("index.html has no <!-- assets:start --> ... <!-- assets:end --> block");
  process.exit(1);
}
const next = html.replace(re, block);
if (process.argv.includes("--check")) {
  if (next !== html) {
    console.error("✗ index.html asset versions are out of date: run node scripts/stamp-assets.js");
    process.exit(1);
  }
  console.log("✓ index.html asset versions are current");
} else {
  fs.writeFileSync(indexPath, next);
  console.log(`✓ stamped ${js.length + venueFiles.length + styles.length} files into index.html`);
}
