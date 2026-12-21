const fs = require("node:fs");
const assert = require("node:assert/strict");

const main = fs.readFileSync("electron/main.cjs", "utf8");
const preload = fs.readFileSync("electron/preload.cjs", "utf8");
const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));

assert.equal(pkg.main, "electron/main.cjs", "Electron entry point is missing");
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

console.log("Pacawo Electron packaging tests passed.");
