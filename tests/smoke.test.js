const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

const html = fs.readFileSync("index.html", "utf8");
const app = fs.readFileSync("app.js", "utf8");
const css = fs.readFileSync("styles.css", "utf8");
const packageJson = JSON.parse(fs.readFileSync("package.json", "utf8"));
const geography = JSON.parse(fs.readFileSync("backend/data/geography.json", "utf8"));

const requiredIds = [
  "globeViz", "countryList", "cameraList", "terminalForm",
  "terminalInput", "terminalOutput", "selectedName", "previewName", "previewCode",
  "multiviewBtn", "multiviewOverlay", "multiviewGrid", "closeMultiview",
  "cameraSearch", "densityToggle", "densitySummary", "headerCameraViewBtn", "clearCameraSelection"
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
assert.ok(app.includes("hexBinPointsData(state.showDensity ? mappableCameras : [])") && app.includes("mappableCameras = relevant.filter(camera => Number.isFinite(camera.lat) && Number.isFinite(camera.lng))"), "H3 density bins must use only mappable organization and public partner points in the active geographic scope");
assert.ok(app.includes(".hexBinResolution(5)") && app.includes(".hexBinPointWeight(()=>1)"), "Geographic density aggregation configuration is missing");
assert.ok(app.includes(".hexAltitude(d=>Math.min(.008+d.sumWeight*.004,.04))"), "Density bins must scale with registered point count");
assert.ok(app.includes(".onHexClick(hex=>"), "Density bins must support point selection");
assert.ok(app.includes("ORGANIZATION + PUBLIC PARTNER LOCATIONS") && app.includes("PUBLIC PARTNER STREAM / PROVIDER PLAYER"), "Map tooltips must distinguish public partner streams from organization inventory");
assert.ok(app.includes('button.setAttribute("aria-pressed",String(state.showDensity))'), "Density toggle state must be accessible");
assert.ok(app.includes('row.setAttribute("aria-pressed",String(state.selectedCamera?.id === camera.id))'), "Camera list must expose selected state to assistive technology");
assert.ok(css.includes(".density-toolbar") && css.includes(".camera-row[aria-pressed=\"true\"]"), "Density and selected camera styling is missing");
assert.ok(app.includes("worldview:user-cameras"), "Local camera persistence is missing");
assert.ok(app.includes("camera.source === \"user\""), "Camera management must be limited to user-defined local points");
assert.ok(app.includes("نقطه محلی کاربر") && app.includes("بدون استریم"), "Locally stored points must remain clearly identified as non-live data");
assert.ok(app.includes("split(/\\s+/)"), "Terminal autocomplete must split arguments on whitespace");
assert.ok(app.includes("SIMULATED PREVIEW"), "Multi-view must label non-live previews clearly");
assert.ok(css.includes(".multiview-grid"), "Multi-view grid styling is missing");
assert.ok(css.includes("@media(max-width:760px)"), "Mobile layout breakpoint is missing");
assert.ok(css.includes("prefers-reduced-motion"), "Reduced-motion preference is missing");

assert.ok(app.includes("camera-empty-state"), "Connected empty camera scopes must have a dedicated explanatory state");
assert.ok(app.includes("backendScopeEmpty && state.backendCanWrite"), "Only authorized inventory writers may see the empty-state add action");
assert.ok(app.includes("backendManageButton") && app.includes("ADD CAMERA RECORD"), "The connected empty state must link to organization inventory management");
assert.ok(app.includes("const preferredCityId = state.selectedCity?.id"), "Inventory creation must inherit the selected city context when possible");
assert.ok(app.includes("state.backendCities.some(city => city.id === preferredCityId)"), "Inventory city preselection must validate against the active backend city list");

assert.ok(app.includes("const availableCountryFeatures = () => state.countries;"), "Global map country browsing must remain available after backend connection");
assert.ok(!app.includes("NO INVENTORY FOR COUNTRY:"), "Countries without organization inventory must still be selectable on the globe");
assert.ok(app.includes("camera.countryId === state.selectedCountry?.properties.iso_a2"), "Camera filtering must support ISO country IDs as well as backend IDs");
assert.ok(app.includes("const cameraCountry = (camera) => { const city = cameraCity(camera);"), "Camera country resolution must fall back to the connected backend country catalog");
assert.ok(app.includes("globeStage.dataset.cameraPointCount = String(mappableCameras.length)") && app.includes("globeStage.dataset.cameraPointIds"), "Globe must expose the exact number and IDs of rendered camera points for diagnostics");
assert.equal((app.match(/id:"PUBLIC-/g) || []).length, 11, "Public camera catalog must retain all eleven camera records");
assert.equal(geography.cities.find(city => city.id === "US-GLOUCESTER-POINT")?.display_names?.fa, "گلاستر پوینت", "Gloucester Point Persian display name must not be question marks");
assert.equal(geography.cities.find(city => city.id === "US-OYSTER-BAY")?.display_names?.fa, "اویستر بی", "Oyster Bay Persian display name must not be question marks");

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
assert.ok(app.includes('if (Number.isFinite(city.lat) && Number.isFinite(city.lng)) flyTo({lat:city.lat,lng:city.lng,altitude:.42},2050,"city")'), "City fly-in must use verified coordinates from the active inventory");
assert.ok(app.includes('flyTo({lat:camera.lat,lng:camera.lng,altitude:.58},1450,"camera")'), "Camera focus must preserve enough map context for country navigation");
assert.ok(app.includes('btn.dataset.level === "city"'), "City breadcrumb navigation is missing");
assert.ok(css.includes("@keyframes nav-orbit") && css.includes("@keyframes nav-lock"), "Navigation arrival animations are missing");

assert.ok(app.includes(".ringsData(state.selectedCamera && [...relevant, ...publicRelevant].some(camera => camera.id === state.selectedCamera.id && Number.isFinite(camera.lat) && Number.isFinite(camera.lng)) ? [state.selectedCamera] : [])"), "Selected camera pulse ring must be limited to visible, geocoded organization and public partner results");
assert.ok(app.includes(".ringPropagationSpeed(1.8)"), "Camera ring animation is missing");
assert.ok(app.includes(".pointResolution(12)"), "High-resolution camera marker rendering is missing");
assert.ok(app.includes("onPointHover"), "Interactive globe marker hover is missing");
assert.ok(app.includes("camera-preview-selected"), "Selected camera inspector state is missing");
assert.ok(html.includes("preview-target-ring") && html.includes("POINT INSPECTOR"), "Camera point inspector visuals are missing");
assert.ok(css.includes(".globe-marker-tooltip") && css.includes("@keyframes target-pulse"), "Camera marker and inspector styling is missing");

assert.ok(html.includes('id="inspectorCoordinates"') && html.includes('id="inspectorCountry"'), "Expanded point inspector metadata fields are missing");
assert.ok(html.includes('id="clearCameraSelection"') && html.includes("بستن پنجره پیش‌نمایش"), "Camera preview close control is missing");
assert.ok(app.includes("const clearCameraSelection = (options = {}) =>"), "Camera selection reset behavior is missing");
assert.ok(app.includes("row.dataset.cameraId = camera.id"), "Camera rows must have stable identity for active-state synchronization");
assert.ok(app.includes("row.blur(); selectCamera(camera)"), "Switching cameras must clear stale row focus");
assert.ok(app.includes("clearCameraSelection({render:false})"), "Geographic navigation must batch camera-selection reset and list rendering");
assert.ok(app.includes("stage.dataset.navigationLevel = \"world\"") && app.includes("state.globe.pointOfView({lat:18,lng:12,altitude:2.35},950)"), "Home must directly reset the globe and cancel stale navigation flights");
assert.ok(app.includes('camera.source === "user" ? "نقطه محلی کاربر"'), "Inspector must distinguish locally registered points from organization inventory");
assert.ok(app.includes("بدون استریم"), "Inspector must clearly disclose that registered points have no live stream");
assert.ok(css.includes(".point-inspector-details"), "Expanded point inspector styling is missing");

assert.ok(html.includes("REPORTED ONLINE / NO STREAM") && html.includes("OFFLINE / UNKNOWN") && html.includes("legend-dot selected"), "Map legend must distinguish reported connectivity and selected markers");
assert.ok(html.includes("BUILD 0.3.0 / MVP CANDIDATE"), "Packaged application footer must match the current MVP candidate version");
assert.ok(html.includes('id="backendLinkStatus"') && !html.includes("24 MS"), "The UI must not display fabricated network latency");
assert.ok(app.includes('status.connected ? "CONNECTED" : status.configured ? "OFFLINE" : "NOT CONFIGURED"'), "Backend link status must reflect the actual connection state");
assert.ok(html.includes("PACA<span>WO</span>"), "Pacawo product branding must be visible in the application header");
assert.ok(html.includes('id="transitionToast" role="status" aria-live="polite"'), "Navigation notifications must be announced to assistive technology");
assert.ok(html.includes('id="cameraPreview" aria-live="polite"'), "Camera inspector updates must be announced to assistive technology");
assert.ok(app.includes('log("PACAWO:// "+raw)'), "Terminal prompt must use Pacawo product identity");
assert.ok(app.includes('if(!$("multiviewOverlay").classList.contains("hidden"))toggleMultiView(false);'), "Escape must dismiss the multi-view overlay");
assert.ok(html.includes('id="previewStatus"'), "Preview must expose an explicit no-live-feed state");
assert.ok(app.includes('$("previewStatus").textContent = "NO LIVE FEED"'), "Selected and cleared camera previews must not imply live video");
assert.ok(css.includes(".preview-status"), "Non-live preview status styling is missing");
assert.ok(html.indexOf('class="camera-preview" id="cameraPreview"') < html.indexOf('class="sidebar right-panel"'), "Camera HUD must be mounted in the geospatial stage, not the camera list sidebar");
assert.ok(html.includes('class="feed-scene"') && html.includes('id="previewTelemetry"') && html.includes('id="previewFeedClock"'), "Camera HUD scene and live telemetry fields are missing");
assert.ok(app.includes('$("previewTelemetry").textContent') && app.includes('document.querySelector(".feed-channel")'), "Camera selection must populate HUD identity and coordinate telemetry");
assert.ok(css.includes(".globe-stage>.camera-preview.camera-preview-selected") && css.includes("@keyframes hud-deploy") && css.includes("@keyframes feed-scan"), "Floating camera HUD deploy and scanning animations are missing");
assert.ok(css.includes(".scene-block.block-a") && css.includes(".scene-target"), "Simulated camera scene must include layered urban context and a target reticle");

assert.ok(!html.includes('id="cameraCountryFilter"') && !html.includes('id="cameraCityFilter"'), "Country and city selectors must not be duplicated in the camera panel");
assert.ok(html.includes('id="locationBackButton"'), "Unified country/city navigation back action is missing");
assert.ok(app.includes("geoCountryFilter") && app.includes("geoCityFilter"), "Map-scoped geographic state is missing");
assert.ok(app.includes('cameraCountry(camera) === state.geoCountryFilter'), "Country scope is not applied to camera results");
assert.ok(app.includes('camera.city === state.geoCityFilter'), "City scope is not applied to camera results");
assert.ok(app.includes('$("locationBackButton").addEventListener("click"'), "Unified location navigation action is missing");

assert.ok(html.includes('id="cameraScopeSummary"'), "Geographic coverage summary is missing");
assert.ok(app.includes('new Set(relevant.map(camera => camera.city)'), "Distinct city coverage count is missing");
assert.ok(app.includes('new Set(relevant.map(camera => cameraCountry(camera))'), "Distinct country coverage count is missing");
assert.ok(app.includes(".pointsData(state.showDensity ? [] : mappableCameras)"), "Geographic filtering must also scope individual map markers when density mode is disabled");
assert.ok(app.includes(".hexBinPointsData(state.showDensity ? mappableCameras : [])"), "Geographic filtering must also scope density bins");
assert.ok(app.includes("[...relevant, ...publicRelevant].some(camera => camera.id === state.selectedCamera.id && Number.isFinite(camera.lat) && Number.isFinite(camera.lng))"), "Selected pulse ring must be limited to visible, geocoded organization and public partner results");
assert.ok(app.includes('$("locationBackButton").addEventListener("click"') && app.includes("selectCountry(country);") && app.includes("selectCity(city);"), "Unified location navigation must synchronize with map navigation");
assert.ok(css.includes(".camera-scope-summary"), "Geographic coverage summary styling is missing");

assert.ok(app.includes('"FILTER COUNTRY <name> filter camera points by country"'), "Geographic FILTER command is missing from help");
assert.ok(app.includes('if (cmd==="FILTER")'), "Geographic FILTER command handler is missing");
assert.ok(app.includes('if (filterType==="COUNTRY" && filterValue)') && app.includes("selectCountry(country);"), "Terminal country filter navigation is missing");
assert.ok(app.includes('state.geoCountryFilter = city.country; state.geoCityFilter = city.name;'), "Terminal city filter is missing");
assert.ok(app.includes('state.geoCountryFilter = ""; state.geoCityFilter = "";'), "Terminal geographic filter reset is missing");
assert.ok(app.includes('else if (command==="FILTER") options='), "FILTER command autocomplete is missing");
const cityCatalog = app.match(/let cities = \[([\s\S]*?)\n  \];/);
const canonicalCityCatalog = app.match(/const cityIdentity = \{([\s\S]*?)\n  \};/);
assert.ok(cityCatalog && canonicalCityCatalog, "Canonical geographic catalog is missing");
const displayCityCount = (cityCatalog[1].match(/\{ name:/g) || []).length;
const canonicalCityCount = (canonicalCityCatalog[1].match(/\["[A-Z]{2}","[^"]+"\]/g) || []).length;
assert.equal(canonicalCityCount, displayCityCount, "Every display city must have a canonical English identity");
assert.ok(app.includes("cityById.set(city.id, city)"), "Stable city ID index is missing");
assert.ok(app.includes("cityByCanonicalName.set(city.nameEn.toLowerCase(), city)"), "Canonical English city-name index is missing");
assert.ok(app.includes("const resolveCity = value =>"), "City resolver must accept stable IDs and canonical/display names");
assert.ok(app.includes("state.cameras = [];") && !app.includes("const cameraSeed = ["), "No fabricated sample cameras may be seeded into the inventory");
assert.ok(app.includes("BACKEND SYNC FAILED; ORGANIZATION INVENTORY CLEARED TO PREVENT STALE DATA"), "Failed backend synchronization must clear stale organization inventory");
assert.ok(app.includes('connectivityStatus:"unknown"'), "Locally stored points must not inherit a live connectivity state");
assert.ok(app.includes("savedCameras.filter(camera => camera && typeof camera.id === \"string\""), "Legacy local camera migration validation is missing");
assert.ok(app.includes("city.countryId = identity[0]"), "Country IDs must use stable ISO alpha-2 codes");
assert.ok(app.includes("const findCity = value =>"), "Canonical city lookup helper is missing");
assert.ok(app.includes('String(country.numeric_code || "").padStart(3, "0")'), "Backend countries must map to globe polygons through ISO numeric codes.");
assert.ok(app.includes("const flagForFeature = (feature) =>"), "Global country flags must be derived from backend ISO codes when no static flag exists.");
assert.ok(app.includes("const city = findCity(filterValue)") && app.includes("const city = findCity(arg)"), "Terminal city commands must accept canonical names and stable IDs");
assert.ok(app.includes('map(c=>c.nameEn+" / "+(state.backendConnected ? c.activeCount+" ACTIVE" : c.population))'), "Terminal city output must use canonical English names and backend active-camera counts");
assert.ok(app.includes('(c.cityName || c.city)'), "Terminal camera output must prefer canonical English city names");
assert.ok(app.includes("filtered.forEach(feature => {") && app.includes("const renderCountries = (query=\"\") =>"), "Country catalog must render the complete result set for in-panel scrolling");
assert.ok(css.includes(".left-panel .country-list") && css.includes("overflow-y:auto") && css.includes("scrollbar-color:#315563"), "Country list must provide a visible vertical scrollbar");
assert.ok(app.includes("backendDisplayNames?.en || name || \"Unknown\""), "Country labels must consistently use canonical English names");
assert.ok(!app.includes("filtered.slice(0,90)"), "Country browsing must not silently cap the visible catalog");
assert.ok(app.includes("c.nameEn.toLowerCase().includes(q)"), "City list search must support canonical English names");
assert.ok(app.includes("const visibleCameras = filtered.slice(state.cameraPage * pageSize, (state.cameraPage + 1) * pageSize)"), "Camera list must use viewport-fitted pagination");
assert.ok(app.includes("className = \"camera-pagination\"") && app.includes("state.cameraPage++; renderCameras()"), "Camera pagination controls are missing");
assert.ok(app.includes("state.cameraPage=0;renderCameras()"), "Camera search must reset pagination");
assert.ok(css.includes(".camera-pagination"), "Camera pagination styling is missing");
assert.ok(app.includes("const city = findCity(q)"), "Location search must resolve canonical English city names");
assert.ok(app.includes("command===\"CITY\") options=(state.backendConnected ? state.backendCities : cities).map(city=>city.nameEn)") && app.includes("parts[1]?.toUpperCase()===\"CITY\"?(state.backendConnected ? state.backendCities : cities).map(city=>city.nameEn)"), "Terminal autocomplete must suggest canonical English city names from the active source");
const cameraRowRender = app.slice(app.indexOf("visibleCameras.forEach"), app.indexOf("if (!filtered.length)", app.indexOf("visibleCameras.forEach")));
assert.ok(cameraRowRender.includes("name.textContent = camera.name"), "Camera names must be inserted as text, not parsed as HTML");
assert.ok(cameraRowRender.includes("meta.textContent = (camera.source ===") && cameraRowRender.includes("camera.areaCategory") && cameraRowRender.includes("camera.areaName"), "Camera metadata must be inserted as text with source and area/place details");
assert.ok(!cameraRowRender.includes("row.innerHTML"), "Camera list must not interpolate user-controlled metadata into HTML");

assert.ok(css.includes(".globe-stage{isolation:isolate;contain:paint;box-shadow:none"), "Globe visual effects must be clipped to the globe card");
assert.ok(css.includes(".globe-vignette{clip-path:inset(0)"), "Globe vignette must not spill into adjacent panels");
assert.ok(css.includes(".terminal-body{height:86px;max-height:86px;overflow-x:hidden;overflow-y:auto"), "Desktop terminal must have a larger scrollable output area");
assert.ok(css.includes("scrollbar-gutter:stable"), "Scrollable lists must reserve scrollbar space to prevent layout shift");
assert.ok(css.includes(".map-controls button{width:34px;height:34px}") && css.includes(".icon-btn{width:34px;height:34px}"), "Primary icon controls must meet the revised target size");

const selectCountryBlock = app.slice(app.indexOf("const selectCountry"), app.indexOf("const selectCity"));
assert.ok(selectCountryBlock.includes("renderCities()") && !selectCountryBlock.includes("renderCountries()"), "Selecting a country must reveal its cities instead of restoring the global country catalog");
assert.ok(app.includes('localeCompare(displayCountry(b.properties.name), "en")'), "Country catalog must be sorted alphabetically by English display name");

const resetWorldBlock = app.slice(app.indexOf("const resetWorld"), app.indexOf("const searchLocation"));
assert.ok(resetWorldBlock.includes('$("locationSearch").value = ""'), "Reset view must clear the search query and restore the full country catalog");

assert.ok(!html.includes('مدیریت نقاط +') && !html.includes('id="cameraManagerOverlay"') && !app.includes('const openCameraManager'), 'Low-value local point manager must be removed from the primary UI and runtime');
assert.ok(html.includes('id="headerCameraViewBtn"') && app.includes('$("headerCameraViewBtn").addEventListener("click",openCameraView)'), 'Header Full View action is missing');
assert.ok(app.includes('const closeCameraPreview = () =>') && app.includes('$("clearCameraSelection").addEventListener("click",closeCameraPreview)'), 'Closing the preview must not clear the selected camera');
assert.ok(app.includes("const syncHeaderCameraViewButton = () =>") && app.includes("button.disabled = !(state.selectedCountry || state.selectedCity || state.selectedCamera)") && app.includes("syncHeaderCameraViewButton(); closeCameraView();"), "Header Full View must be enabled from a selected geography or camera");
assert.ok(app.includes("const openCameraView = () =>") && app.includes("if (!state.selectedCountry && !state.selectedCity && !state.selectedCamera)"), "Full View must open for a selected public camera even from the global view");
assert.ok(app.includes("const cameraMatchesScope = (camera) =>") && app.includes("city?.id === state.selectedCity.id") && app.includes("cameraCountry(camera) === countryName"), "Split view must scope cameras robustly to the selected country or city");
assert.ok(app.includes("scopeType + \" MULTI-CAMERA VIEW\"") && app.includes("NO REGISTERED CAMERAS IN THIS AREA"), "Geographic multi-view must identify its scope and handle empty inventories");

assert.ok(app.includes("parseInventoryCsv") && app.includes("IMPORT CSV (MAX 100)"), "Organization inventory CSV import UI is missing");
assert.ok(app.includes("pacawo-camera-inventory-template.csv") && app.includes("city_id,area_id,name_en"), "Camera inventory CSV template is missing");
assert.ok(app.includes("state.backendAreas.some(area => area.id === record.area_id && area.city_id === cityId"), "CSV area references must be checked against the selected city");

assert.ok(app.includes("const publicCameras = [") && app.includes("PUBLIC-SMITHSONIAN-PANDA-CAM-1") && app.includes("PUBLIC-SMITHSONIAN-PANDA-CAM-2") && app.includes("PUBLIC-SMITHSONIAN-CHEETAH-CAM-1") && app.includes("PUBLIC-SMITHSONIAN-CHEETAH-CAM-2") && app.includes("PUBLIC-SMITHSONIAN-LION-CAM"), "Five official Smithsonian HLS nature cameras must be registered separately from organization inventory");
assert.ok(html.includes('id="cameraList"') && !html.includes('id="publicCameraList"'), "Public partner feeds must be integrated into the primary camera list, not isolated in a secondary list");
assert.ok(app.includes('const relevant = [...mapScoped, ...publicScoped].filter(camera => {') && app.includes('camera.source === "public" ? "PUBLIC FEED / " + camera.provider'), "Public partner feeds must render in the active primary camera list with a clear source label");
assert.ok(app.includes("const getOrganizationCameraRecords = () =>") && app.includes("[...state.backendAllCameras, ...state.cameras]"), "Global map inventory must merge all backend cameras with locally managed organization cameras");
assert.ok(app.includes("const getAllCameraRecords = () => [...getOrganizationCameraRecords(), ...publicCameras]"), "Global multi-view inventory must include organization and public partner cameras");
assert.ok(app.includes("const mapScoped = state.selectedCity || state.selectedCountry ? organizationCameras.filter(cameraMatchesScope) : organizationCameras"), "Global globe must render the complete camera inventory without requiring a country selection");
assert.ok(app.includes("String(organizationCameras.length + publicCameras.length).padStart(2,\"0\")"), "Total camera count must include all organization cameras and the separately tracked public partner catalog");
assert.ok(app.includes("const allCameras = getAllCameraRecords()") && app.includes("const scoped = state.selectedCity || state.selectedCountry ? allCameras.filter(cameraMatchesScope) : allCameras"), "Split view must use the complete global camera inventory when no geography is selected");
assert.ok(css.includes(".camera-view-panel{width:min(1920px,98vw);height:98vh") && css.includes(".camera-view-grid.split-9{grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:repeat(3,minmax(0,1fr))}") && css.includes(".camera-view-grid.split-4 .camera-view-meta,.camera-view-grid.split-9 .camera-view-meta{position:absolute"), "Split 4 and Split 9 must use the expanded viewport, balanced grids, and space-saving metadata overlays");
assert.ok(app.includes("video.controls = true"), "Public HLS player controls must remain available in dense split layouts");
assert.ok(html.includes("connect-src") && html.includes("nzp-wowza01.si.edu") && html.includes("media-src") && html.includes("frame-src") && html.includes("www.earthcam.com") && html.includes("www.earthcamtv.com"), "CSP must allow official HLS and EarthCam provider pages only");
assert.ok(app.includes("createPublicStreamFrame") && app.includes("PUBLIC PLAYER / PROVIDER STATUS NOT MONITORED"), "Public stream selection must use the official provider player without claiming verified connectivity");
const selectCameraBlock = app.slice(app.indexOf("const selectCamera ="), app.indexOf("const resetWorld ="));
assert.ok(selectCameraBlock.includes('previewScreen.querySelector(".preview-public-stream-frame")?.remove()') && !selectCameraBlock.includes("previewScreen.replaceChildren"), "Public camera switching must preserve the preview HUD and its telemetry nodes");
assert.ok(app.includes('source:"public"') && app.includes('connectivityStatus:"unknown"'), "Public partner streams must remain distinct from organization inventory and unverified connectivity");
assert.ok(app.includes("state.cameras = backendCameras;") && !app.includes("state.cameras = [...state.cameras, ...publicCameras]"), "Public partner cameras must not be inserted into organization-owned inventory");
assert.ok(css.includes(".preview-public-stream-frame") && css.includes(".camera-view-public-stream-frame"), "Public stream video layouts are missing");
const publicCameraBlock = app.slice(app.indexOf("const publicCameras = ["), app.indexOf("const previewScreenTemplate"));
assert.equal((publicCameraBlock.match(/id:"PUBLIC-/g) || []).length, 11, "Five nature feeds and six city camera records must be configured");
assert.ok(publicCameraBlock.includes("streamUrl:") && !publicCameraBlock.includes("youtube-nocookie"), "Public camera playback must use direct operator HLS streams, not YouTube embeds");
assert.ok(app.includes("window.Hls.isSupported()") && app.includes("video.autoplay = true") && app.includes("video.muted = true"), "Public HLS streams must autoplay muted in the in-app player");
assert.ok(publicCameraBlock.includes("areaName:") && publicCameraBlock.includes("areaCategory:"), "Every public nature camera must include area-level metadata");
assert.ok(publicCameraBlock.includes("US-WASHINGTON") && publicCameraBlock.includes("Smithsonian National Zoo"), "Smithsonian nature cameras must be linked to the canonical Washington city and zoo areas");
assert.ok(publicCameraBlock.includes("PUBLIC-EARTHCAM-TIMES-SQUARE-STREET") && publicCameraBlock.includes("PUBLIC-EARTHCAM-BROOKLYN-BRIDGE") && publicCameraBlock.includes("PUBLIC-EARTHCAM-WORLD-TRADE-CENTER") && publicCameraBlock.includes("PUBLIC-EARTHCAM-DUBLIN-TEMPLE-BAR") && publicCameraBlock.includes("PUBLIC-EARTHCAM-ABBEY-ROAD") && publicCameraBlock.includes("PUBLIC-EARTHCAM-RIO-COPACABANA"), "Public city and neighborhood camera records must be present across New York, Dublin, London, and Rio");
assert.ok(publicCameraBlock.includes("authorizationStatus:\"pending\"") && publicCameraBlock.includes("playbackMode:\"provider-page\""), "City camera playback must remain gated until written provider authorization is recorded");
assert.ok(app.includes("if (camera.authorizationStatus !== \"licensed-embed\")") && app.includes("frame.src = camera.playerUrl"), "Provider pages must not load in-app before written embed permission is granted");
assert.ok(publicCameraBlock.includes("BR-RIO-DE-JANEIRO") && app.includes("Rio de Janeiro"), "Rio camera must resolve through the new canonical Brazil city record");
assert.ok(app.includes("c.cityId === state.selectedCity.id"), "Public and organization cameras must resolve city scope using stable city IDs");
assert.ok(!/online:\s*true/.test(publicCameraBlock), "Public camera connectivity must not be assumed online");
assert.ok(publicCameraBlock.includes("sourceUrl:") && publicCameraBlock.includes("streamUrl:") && publicCameraBlock.includes("playerUrl:"), "Public cameras must retain official source references and their playback configuration");
const renderCitiesBlock = app.slice(app.indexOf("const renderCities ="), app.indexOf("const isFavorite"));
const emptyCityBranch = renderCitiesBlock.slice(renderCitiesBlock.indexOf("if (!filtered.length)"), renderCitiesBlock.indexOf("filtered.forEach(city"));
assert.ok(emptyCityBranch.includes("list.appendChild(empty)") && !emptyCityBranch.includes("list.innerHTML"), "Empty city results must preserve the change-country control");