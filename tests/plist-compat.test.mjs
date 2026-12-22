import assert from "node:assert/strict";
import plist from "plist";
assert.equal(typeof plist.parse, "function");
assert.equal(typeof plist.parseBinary, "function");
assert.equal(typeof plist.build, "function");
const parsed = plist.parse('<plist version="1.0"><string>Pacawo</string></plist>');
assert.equal(parsed, "Pacawo");
console.log("Pacawo plist compatibility test passed.");
