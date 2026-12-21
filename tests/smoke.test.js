const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

const html = fs.readFileSync("index.html", "utf8");
const app = fs.readFileSync("app.js", "utf8");
const css = fs.readFileSync("styles.css", "utf8");
const packageJson = JSON.parse(fs.readFileSync("package.json", "utf8"));

const requiredIds = [
  "globeViz", "countryList", "cameraList", "terminalForm",
  "terminalInput", "terminalOutput", "selectedName", "previewName", "previewCode",
  "multiviewBtn", "multiviewOverlay", "multiviewGrid", "closeMultiview",
  "cameraSearch", "densityToggle", "densitySummary", "openCameraManager", "cameraManagerOverlay", "cameraManagerForm", "managedCameraList"
];
for (const id of requiredIds) {
  assert.ok(html.includes('id="' + id + '"'), "Missing interface element: " + id);
}

for (const command of ["HELP", "COUNTRIES", "CITIES", "CAMERAS", "FAVORITES", "MULTIVIEW", "CLOSEVIEW", "STATUS", "HOME"]) {
  assert.ok(app.includes(command + ":"), "Missing terminal command: " + command);
}
for (const feature of ["selectCountry", "selectCity", "selectCamera", "pointOfView", "onPolygonClick", "onPointClick"]) {
  assert.ok(app.includes(feature), "Missing navigation feature: " + feature);
}
assert.ok(app.includes("./node_modules/world-atlas/countries-110m.json"), "Local country geometry source is not configured");
assert.ok(html.includes("./node_modules/globe.gl/dist/globe.gl.min.js"), "Globe.gl must load from the packaged local dependency");
assert.ok(html.includes("./node_modules/topojson-client/dist/topojson-client.min.js"), "TopoJSON must load from the packaged local dependency");
assert.ok(html.includes("./node_modules/@fontsource/vazirmatn/400.css"), "Persian font must load from a local package");
assert.ok(html.includes("./node_modules/@fontsource/space-mono/400.css"), "Monospace font must load from a local package");
assert.ok(!html.includes("fonts.googleapis.com"), "Fonts must not depend on Google Fonts at runtime");
assert.ok(!html.includes("https://unpkg.com/globe.gl"), "Globe.gl must not depend on a runtime CDN");
assert.ok(!app.includes("cdn.jsdelivr.net/npm/world-atlas"), "Country geometry must not depend on a runtime CDN");
assert.ok(app.includes("topojson.feature"), "TopoJSON conversion is not configured");
assert.ok(app.includes("worldview:favorites"), "Favorite persistence is missing");
assert.ok(app.includes("autocompleteIndex"), "Terminal autocomplete is missing");
assert.ok((app.match(/population:/g) || []).length >= 50, "Global city index must include at least 50 curated locations");
assert.ok(app.includes('name:"پکن", country:"China"') && app.includes('name:"بوئنوس آیرس", country:"Argentina"'), "Global city index is missing representative Asia and South America locations");
assert.ok(app.includes('population === "—" ? " · موقعیت شهری" : " · جمعیت "'), "Cities without verified population metadata must not display invented population values");
assert.ok(app.includes('data-camera-filter'), "Camera filters are missing");
assert.ok(app.includes("cameraQuery"), "Camera search state is missing");
assert.ok(app.includes("showDensity: false"), "Density display state is missing");
assert.ok(app.includes("hexBinPointsData(state.showDensity ? relevant : [])"), "H3 density bins must use only points in the active geographic scope");
assert.ok(app.includes(".hexBinResolution(5)") && app.includes(".hexBinPointWeight(()=>1)"), "Geographic density aggregation configuration is missing");
assert.ok(app.includes(".hexAltitude(d=>Math.min(.008+d.sumWeight*.004,.04))"), "Density bins must scale with registered point count");
assert.ok(app.includes(".onHexClick(hex=>"), "Density bins must support point selection");
assert.ok(app.includes("تراکم داده‌های نمونه و محلی"), "Density tooltips must disclose that displayed density is sample/local metadata");
assert.ok(app.includes('button.setAttribute("aria-pressed",String(state.showDensity))'), "Density toggle state must be accessible");
assert.ok(app.includes('row.setAttribute("aria-pressed",String(state.selectedCamera?.id === camera.id))'), "Camera list must expose selected state to assistive technology");
assert.ok(css.includes(".density-toolbar") && css.includes(".camera-row[aria-pressed=\"true\"]"), "Density and selected camera styling is missing");
assert.ok(app.includes("worldview:user-cameras"), "Local camera persistence is missing");
assert.ok(app.includes("saveManagedCamera"), "Camera create/update flow is missing");
assert.ok(app.includes("deleteManagedCamera"), "Camera delete flow is missing");
assert.ok(app.includes("camera.source === \"user\""), "Camera management must be limited to user-defined local points");
assert.ok(app.includes("lat < -90 || lat > 90") && app.includes("lng < -180 || lng > 180"), "Camera coordinate validation is missing");
assert.ok(html.includes("اتصال به استریم یا دوربین واقعی ندارد"), "Local-only camera scope must be disclosed in the UI");
assert.ok(app.includes("split(/\\s+/)"), "Terminal autocomplete must split arguments on whitespace");
assert.ok(app.includes("DEMO PREVIEW"), "Multi-view must label non-live previews clearly");
assert.ok(css.includes(".multiview-grid"), "Multi-view grid styling is missing");
assert.ok(css.includes("@media(max-width:760px)"), "Mobile layout breakpoint is missing");
assert.ok(css.includes("prefers-reduced-motion"), "Reduced-motion preference is missing");

console.log("Pacawo smoke tests passed.");

assert.ok(app.includes('./assets/earth-night.jpg'), "Earth night texture must load from a bundled local asset");
assert.ok(app.includes('./assets/earth-topology.png'), "Earth bump texture must load from a bundled local asset");
assert.ok(!app.includes('https://unpkg.com/three-globe/example/img/'), "Earth textures must not depend on a runtime CDN");
assert.equal(packageJson.dependencies["three-globe"], "2.45.0", "three-globe texture package must be pinned");
assert.ok(packageJson.build.fileOptions.files.includes("assets/**/*"), "Electron bundle must include the local Earth texture directory");
assert.ok(!app.includes(".graticuleColor("), "Globe initialization must not call the unsupported graticuleColor API");
assert.ok(app.includes(".showGraticules(true)"), "Globe graticules must use the supported showGraticules API");
for (const asset of ["earth-night.jpg", "earth-topology.png"]) {
  const assetPath = path.join("assets", asset);
  assert.ok(fs.existsSync(assetPath), `Required local Earth texture is missing: ${assetPath}`);
}

assert.ok(app.includes("const flyTo = (target, duration, level)"), "Cinematic navigation controller is missing");
assert.ok(app.includes("navigationSequence"), "Navigation race protection is missing");
assert.ok(app.includes('flyTo({lat:center.lat,lng:center.lng,altitude:1.45},1900,"country")'), "Country fly-in is not using the navigation controller");
assert.ok(app.includes('flyTo({lat:city.lat,lng:city.lng,altitude:.42},2050,"city")'), "City fly-in is not using the navigation controller");
assert.ok(app.includes('flyTo({lat:camera.lat,lng:camera.lng,altitude:.16},1750,"camera")'), "Camera focus is not using the navigation controller");
assert.ok(app.includes('btn.dataset.level === "city"'), "City breadcrumb navigation is missing");
assert.ok(css.includes("@keyframes nav-orbit") && css.includes("@keyframes nav-lock"), "Navigation arrival animations are missing");

assert.ok(app.includes(".ringsData(state.selectedCamera && relevant.some(camera => camera.id === state.selectedCamera.id) ? [state.selectedCamera] : [])"), "Selected camera pulse ring must be limited to visible geographic results");
assert.ok(app.includes(".ringPropagationSpeed(1.8)"), "Camera ring animation is missing");
assert.ok(app.includes(".pointResolution(12)"), "High-resolution camera marker rendering is missing");
assert.ok(app.includes("onPointHover"), "Interactive globe marker hover is missing");
assert.ok(app.includes("camera-preview-selected"), "Selected camera inspector state is missing");
assert.ok(html.includes("preview-target-ring") && html.includes("POINT INSPECTOR"), "Camera point inspector visuals are missing");
assert.ok(css.includes(".globe-marker-tooltip") && css.includes("@keyframes target-pulse"), "Camera marker and inspector styling is missing");

assert.ok(html.includes('id="inspectorCoordinates"') && html.includes('id="inspectorCountry"'), "Expanded point inspector metadata fields are missing");
assert.ok(html.includes('id="clearCameraSelection"'), "Camera selection reset control is missing");
assert.ok(app.includes("const clearCameraSelection = () =>"), "Camera selection reset behavior is missing");
assert.ok(app.includes('camera.source === "user" ? "نقطه محلی کاربر"'), "Inspector must distinguish user points from demo data");
assert.ok(app.includes("بدون استریم"), "Inspector must clearly disclose that registered points have no live stream");
assert.ok(css.includes(".point-inspector-details"), "Expanded point inspector styling is missing");

assert.ok(html.includes("نمونه فعال (بدون استریم)") && html.includes("نقطه انتخاب‌شده"), "Map legend must distinguish demo and selected markers");
assert.ok(html.includes("PACA<span>WO</span>"), "Pacawo product branding must be visible in the application header");
assert.ok(html.includes('id="transitionToast" role="status" aria-live="polite"'), "Navigation notifications must be announced to assistive technology");
assert.ok(html.includes('id="cameraPreview" aria-live="polite"'), "Camera inspector updates must be announced to assistive technology");
assert.ok(app.includes('log("PACAWO:// "+raw)'), "Terminal prompt must use Pacawo product identity");
assert.ok(app.includes('if(!$("multiviewOverlay").classList.contains("hidden"))toggleMultiView(false);'), "Escape must dismiss the multi-view overlay");
assert.ok(html.includes('id="previewStatus"'), "Preview must expose an explicit no-live-feed state");
assert.ok(app.includes('$("previewStatus").textContent = "NO LIVE FEED"'), "Selected and cleared camera previews must not imply live video");
assert.ok(css.includes(".preview-status"), "Non-live preview status styling is missing");

assert.ok(html.includes('id="cameraCountryFilter"') && html.includes('id="cameraCityFilter"'), "Geographic camera filters are missing");
assert.ok(app.includes("geoCountryFilter") && app.includes("geoCityFilter"), "Geographic filter state is missing");
assert.ok(app.includes("const renderGeoFilters = () =>"), "Dynamic geographic filter options are missing");
assert.ok(app.includes('cameraCountry(camera) === state.geoCountryFilter'), "Country filtering is not applied to camera results");
assert.ok(app.includes('camera.city === state.geoCityFilter'), "City filtering is not applied to camera results");
assert.ok(app.includes('$("cameraCountryFilter").addEventListener("change"'), "Country filter change handler is missing");
assert.ok(app.includes('$("cameraCityFilter").addEventListener("change"'), "City filter change handler is missing");
assert.ok(css.includes(".camera-geo-filters"), "Geographic filter styling is missing");

assert.ok(html.includes('id="cameraScopeSummary"'), "Geographic coverage summary is missing");
assert.ok(app.includes('new Set(relevant.map(camera => camera.city)'), "Distinct city coverage count is missing");
assert.ok(app.includes('new Set(relevant.map(camera => cameraCountry(camera))'), "Distinct country coverage count is missing");
assert.ok(app.includes(".pointsData(state.showDensity ? [] : relevant)"), "Geographic filtering must also scope individual map markers when density mode is disabled");
assert.ok(app.includes(".hexBinPointsData(state.showDensity ? relevant : [])"), "Geographic filtering must also scope density bins");
assert.ok(app.includes("relevant.some(camera => camera.id === state.selectedCamera.id)"), "Selected pulse ring must be limited to visible geographic results");
assert.ok(app.includes('$("cameraCountryFilter").addEventListener("change"') && app.includes("selectCountry(country);") && app.includes("selectCity(city);"), "Geographic filters must synchronize with map navigation");
assert.ok(css.includes(".camera-scope-summary"), "Geographic coverage summary styling is missing");

assert.ok(app.includes('"FILTER COUNTRY <name> filter camera points by country"'), "Geographic FILTER command is missing from help");
assert.ok(app.includes('if (cmd==="FILTER")'), "Geographic FILTER command handler is missing");
assert.ok(app.includes('if (filterType==="COUNTRY" && filterValue)') && app.includes("selectCountry(country);"), "Terminal country filter navigation is missing");
assert.ok(app.includes('state.geoCountryFilter = city.country; state.geoCityFilter = city.name;'), "Terminal city filter is missing");
assert.ok(app.includes('state.geoCountryFilter = ""; state.geoCityFilter = "";'), "Terminal geographic filter reset is missing");
assert.ok(app.includes('else if (command==="FILTER") options='), "FILTER command autocomplete is missing");
