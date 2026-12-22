import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const packageJson = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
assert.equal(packageJson.overrides?.plist, "5.0.1", "The patched plist version must remain pinned.");
const patchSource = fs.readFileSync(path.join(root, "scripts", "patch-plist-compat.cjs"), "utf8");
assert.match(patchSource, /export default \{ parse, parseBinary, parseOpenStep, build, buildBinary \}/);
let module;
try {
  module = await import("plist");
} catch (error) {
  if (error?.code === "ERR_MODULE_NOT_FOUND") {
    console.log("Pacawo plist dependency check deferred until dependencies are installed.");
    process.exit(0);
  }
  throw error;
}
const plist = module.default;
assert.equal(typeof plist?.parse, "function");
assert.equal(typeof plist?.parseBinary, "function");
assert.equal(typeof plist?.build, "function");
const parsed = plist.parse('<plist version="1.0"><string>Pacawo</string></plist>');
assert.equal(parsed, "Pacawo");
console.log("Pacawo plist compatibility test passed.");