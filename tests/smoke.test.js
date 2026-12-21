const fs = require("node:fs");
const assert = require("node:assert/strict");

const html = fs.readFileSync("index.html", "utf8");
const app = fs.readFileSync("app.js", "utf8");
const css = fs.readFileSync("styles.css", "utf8");

const requiredIds = [
  "globeViz", "countryList", "cameraList", "terminalForm",
  "terminalInput", "terminalOutput", "selectedName", "previewName"
];
for (const id of requiredIds) {
  assert.ok(html.includes('id="' + id + '"'), "Missing interface element: " + id);
}

for (const command of ["HELP", "COUNTRIES", "CITIES", "CAMERAS", "STATUS", "HOME"]) {
  assert.ok(app.includes(command + ":"), "Missing terminal command: " + command);
}
for (const feature of ["selectCountry", "selectCity", "selectCamera", "pointOfView", "onPolygonClick", "onPointClick"]) {
  assert.ok(app.includes(feature), "Missing navigation feature: " + feature);
}
assert.ok(app.includes("countries-110m.json"), "Country geometry source is not configured");
assert.ok(app.includes("topojson.feature"), "TopoJSON conversion is not configured");
assert.ok(css.includes("@media(max-width:760px)"), "Mobile layout breakpoint is missing");
assert.ok(css.includes("prefers-reduced-motion"), "Reduced-motion preference is missing");

console.log("WorldView smoke tests passed.");
