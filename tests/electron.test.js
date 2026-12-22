const fs = require("node:fs");
const assert = require("node:assert/strict");

const main = fs.readFileSync("electron/main.cjs", "utf8");
const preload = fs.readFileSync("electron/preload.cjs", "utf8");
const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));

assert.equal(pkg.main, "electron/main.cjs", "Electron entry point is missing");
assert.equal(pkg.build.productName, "Pacawo", "Windows package product name must be Pacawo");
assert.equal(pkg.build.appId, "com.parsel.pacawo", "Desktop application ID must use the Pacawo namespace");
assert.equal(pkg.build.compression, "normal", "Keep the Windows package compression profile explicit.");
assert.equal(pkg.devDependencies.electron, "45.8.2", "Electron must remain on the current stable security line");
assert.equal(pkg.devDependencies["electron-builder"], "27.0.0-alpha.18", "electron-builder security-fixed candidate must remain pinned");
assert.equal(pkg.engines.node, ">=22.12.0", "Build runtime must satisfy electron-builder v27 Node requirements");
assert.equal(pkg.overrides["node-gyp"], "^13.2.0", "Node-gyp must use the tar-8-compatible security override");
assert.equal(pkg.build.nsis.publish, null, "NSIS builds must not infer an automatic update feed from Git metadata");
assert.equal(pkg.build.win.verifyUpdateCodeSignature, undefined, "Do not disable update code-signature verification");
assert.equal(pkg.build.updateManifest, undefined, "Do not emit unsigned update manifests");
assert.equal(pkg.build.publish, null, "Disable repository-inferred update publishing explicitly");
assert.ok(!main.includes("autoUpdater"), "Automatic updates must remain disabled until a signed update channel is configured");
assert.ok(main.includes('app.setAppUserModelId("com.parsel.pacawo")'), "Windows app user model identity is missing");
assert.ok(pkg.scripts.start.includes("electron ."), "Desktop start script is missing");
assert.ok(pkg.scripts["dist:win"].includes("electron-builder"), "Windows build script is missing");
assert.ok(main.includes("contextIsolation: true"), "Context isolation must be enabled");
assert.ok(main.includes("nodeIntegration: false"), "Node integration must be disabled");
assert.ok(main.includes("sandbox: true"), "Renderer sandbox must be enabled");
assert.ok(main.includes('url.split("#")[0] !== window.webContents.getURL().split("#")[0]'), "Renderer navigation must be restricted to the packaged app document");
assert.ok(!main.includes('!url.startsWith("file://")'), "Renderer must not be allowed to navigate to arbitrary local files");
assert.ok(fs.readFileSync("index.html", "utf8").includes("Content-Security-Policy"), "Renderer content security policy is missing");
assert.ok(main.includes('loadFile(path.join(__dirname, "..", "index.html"))'), "Packaged app must load the local UI");
assert.ok(preload.includes("contextBridge.exposeInMainWorld"), "Preload bridge is missing");
assert.ok(preload.includes('ipcRenderer.invoke("worldview:backend:connect"'), "Backend connect must use a narrow IPC method");
assert.ok(preload.includes('ipcRenderer.invoke("worldview:backend:sync"'), "Backend sync must use a narrow IPC method");
assert.ok(main.includes("safeStorage.encryptStringAsync") && main.includes("safeStorage.isAsyncEncryptionAvailable"), "Backend credentials must use asynchronous OS secure storage");
assert.ok(main.includes("safeStorage.decryptStringAsync"), "Backend credentials must be decrypted asynchronously only in the main process");
assert.ok(main.includes("assertTrustedSender(event)") && main.includes("event.senderFrame !== event.sender.mainFrame"), "Backend IPC must validate the top-level invoking frame and window");
assert.ok(main.includes("redirect: \"error\""), "Backend requests must reject redirects");
assert.ok(main.includes("parsed.protocol !== \"https:\" && !isLocalHttp"), "Remote backend connections must require HTTPS");
assert.ok(main.includes("TOKEN_PATTERN"), "Backend tokens must be format-validated");
assert.ok(!main.includes(".local-admin-token"), "Development token files must never be read by the packaged application");
const renderer = fs.readFileSync("app.js", "utf8");
assert.ok(renderer.includes("window.worldViewDesktop?.backend"), "Renderer must use the preload API bridge");
assert.ok(renderer.includes('tokenInput.type = "password"'), "Backend bearer tokens must be entered into a masked password field");
assert.ok(renderer.includes("tokenInput.value = \"\""), "Renderer must clear the token input immediately after submitting it to IPC");
assert.ok(!renderer.includes('window.prompt("Paste the API bearer token'), "Backend tokens must not be entered through an unmasked browser prompt");
assert.ok(renderer.includes("availableCountryFeatures()") && renderer.includes("state.backendConnected ? state.backendCities : cities"), "Navigation and search must switch to the active backend inventory source");
assert.ok(renderer.includes("applyBackendInventory"), "Backend inventory must be mapped into the WorldView state");
assert.ok(!renderer.includes("Authorization: \"Bearer"), "Renderer must never construct authenticated API requests");

console.log("Pacawo Electron packaging tests passed.");

assert.ok(main.includes('method: options.method || "GET"'), "Backend IPC must support controlled metadata write methods");
assert.ok(main.includes('"/api/v1/session"'), "Desktop sync must retrieve the authenticated permission set");
assert.ok(main.includes('"/api/v1/geography"'), "Desktop sync must retrieve the geography hierarchy in one request.");
assert.ok(main.includes('"/api/v1/cameras?operational_status=active"'), "Desktop sync must use the organization-wide paginated camera collection.");
assert.ok(preload.includes('ipcRenderer.invoke("worldview:backend:create-camera"'), "Camera creation must use the narrow preload bridge");
assert.ok(preload.includes('ipcRenderer.invoke("worldview:backend:update-camera"'), "Camera updates must use the narrow preload bridge");
assert.ok(preload.includes('ipcRenderer.invoke("worldview:backend:deactivate-camera"'), "Camera deactivation must use the narrow preload bridge");

const rendererUi = fs.readFileSync("app.js", "utf8");
assert.ok(rendererUi.includes('id = "backendManageButton"'), "Organization inventory manager control must be present");
assert.ok(rendererUi.includes('state.backendCanWrite = payload.permissions?.includes("inventory:write") === true'), "Inventory manager visibility must use the API permission set");
assert.ok(rendererUi.includes('bridge.createCamera(input)'), "Inventory UI must create cameras through the preload bridge");
assert.ok(rendererUi.includes('bridge.updateCamera(editingCameraId, input)'), "Inventory UI must update cameras through the preload bridge");
assert.ok(rendererUi.includes('bridge.deactivateCamera(camera.id)'), "Inventory UI must soft-deactivate cameras through the preload bridge");
assert.ok(rendererUi.includes('managerOverlay.hidden = false'), "Inventory manager must expose an accessible dialog");
assert.ok(rendererUi.includes('area_id: managerArea.value || null'), "Inventory manager must preserve the selected area relationship");

assert.ok(main.includes('operational_status=inactive') && main.includes('operational_status=maintenance'), "Backend sync must retrieve non-active records for inventory administration");
assert.ok(main.includes('const separator = endpoint.includes("?") ? "&" : "?"'), "Filtered collection pagination must preserve existing query parameters");
assert.ok(renderer.includes("state.backendAllCameras = backendAllCameras"), "All operational states must remain available to the management panel");
assert.ok(renderer.includes('state.backendAllCameras.filter(camera => camera.source === "backend")'), "Inventory manager must list inactive and maintenance records as well as active records");
assert.ok(renderer.includes('document.querySelector(".backend-inventory-overlay:not([hidden])")'), "Escape must close the organization inventory dialog");

assert.equal(pkg.scripts["dist:win"], "electron-builder --win --publish never", "Windows build must honor both configured targets");
assert.equal(pkg.build.nsis.differentialPackage, false, "Use a non-differential NSIS package when ZIP payloads are selected");
assert.equal(pkg.build.nsis.useZip, true, "Installer packaging must avoid high-memory 7-Zip LZMA compression");
assert.equal(pkg.build.portable.useZip, true, "Portable packaging must avoid high-memory 7-Zip LZMA compression");

assert.ok(preload.includes('ipcRenderer.invoke("worldview:backend:import-cameras"'), "Bulk camera import must use a narrow preload bridge");
assert.ok(main.includes('"/api/v1/cameras/bulk"') && main.includes("items.length > 100"), "Main process must enforce a bounded authenticated bulk-import request");
assert.ok(rendererUi.includes("parseInventoryCsv") && rendererUi.includes("DOWNLOAD CSV TEMPLATE"), "Inventory admin must provide CSV template and parser");
assert.ok(rendererUi.includes("bridge.importCameras(items)") && rendererUi.includes("All rows are validated together"), "CSV import must use the secure bridge and confirm all-or-nothing import");