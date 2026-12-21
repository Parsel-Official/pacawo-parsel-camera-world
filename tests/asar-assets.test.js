"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const asar = require("@electron/asar");

const archive = process.argv[2] || path.join("release", "win-unpacked", "resources", "app.asar");
const entries = new Set(
  asar.listPackage(archive).map(entry => entry.replace(/^[/\\]+/, "").replace(/\\/g, "/").toLowerCase())
);

const required = [
  "app.js",
  "index.html",
  "assets/earth-night.jpg",
  "assets/earth-topology.png",
  "node_modules/globe.gl/dist/globe.gl.min.js",
  "node_modules/topojson-client/dist/topojson-client.min.js",
  "node_modules/world-atlas/countries-110m.json"
];

for (const file of required) {
  assert.ok(entries.has(file.toLowerCase()), `Packaged application is missing: ${file}`);
}

console.log(`Pacawo ASAR asset checks passed (${required.length} required files verified).`);
