#!/usr/bin/env node
// Builds data/us-map.json: a lower-48 US outline (state borders) as SVG path
// strings, plus each stadium's x/y on that map, so the site can draw the
// stadium map with no map service, library or API key.
//
// One-time dev dependencies (not needed by the site):
//   npm i --no-save us-atlas@3 topojson-client@3 d3-geo@3
//   node scripts/build-map.js
//
// Map data: us-atlas (ISC licence), from the US Census Bureau's cartographic
// boundary files. Rerun when a stadium is added or moves (lat/lon live in
// data/teams.json).

const fs = require("fs");
const path = require("path");
const { feature, mesh } = require("topojson-client");
const { geoAlbers, geoPath } = require("d3-geo");

const root = path.join(__dirname, "..");
const us = require("us-atlas/states-10m.json");
const league = JSON.parse(fs.readFileSync(path.join(root, "data/teams.json"), "utf8"));

const W = 960, H = 600;
// Lower 48 only: Alaska (02), Hawaii (15) and territories have no stadiums.
const lower48 = (o) => !["02", "15", "60", "66", "69", "72", "78"].includes(o.id);
const states = { type: "GeometryCollection", geometries: us.objects.states.geometries.filter(lower48) };
const land = feature(us, states);
const projection = geoAlbers().fitExtent([[10, 10], [W - 10, H - 10]], land);
const round = (d) => d && d.replace(/(\d+\.\d)\d+/g, "$1");
const draw = geoPath(projection);

const out = {
  source: "us-atlas states-10m (US Census Bureau), Albers equal-area projection",
  width: W,
  height: H,
  land: round(draw(mesh(us, states, (a, b) => a === b))),
  borders: round(draw(mesh(us, states, (a, b) => a !== b))),
  stadiums: {},
};
for (const t of league.teams) {
  const [x, y] = projection([t.stadium.lon, t.stadium.lat]);
  out.stadiums[t.stadium.name] = [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
}
fs.writeFileSync(path.join(root, "data/us-map.json"), JSON.stringify(out) + "\n");
console.log(`✓ data/us-map.json: ${Object.keys(out.stadiums).length} stadiums, ${(JSON.stringify(out).length / 1024).toFixed(0)} KB`);
