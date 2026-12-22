const fs = require("node:fs");
const path = require("node:path");
const entry = require.resolve("plist");
const packagePath = path.resolve(path.dirname(entry), "..", "package.json");
const metadata = JSON.parse(fs.readFileSync(packagePath, "utf8"));
if (metadata.version !== "5.0.1") throw new Error("Pacawo plist compatibility patch expects plist 5.0.1.");
const patched = [
'import { parse } from "./parse.js";',
'import { parseOpenStep } from "./parse-openstep.js";',
'import { parseBinary } from "./parse-binary.js";',
'import { build } from "./build.js";',
'import { buildBinary } from "./build-binary.js";',
'export { parse, parseOpenStep, parseBinary, build, buildBinary };',
'/* Pacawo compatibility: preserve the plist v3 default-import API. */',
'export default { parse, parseBinary, parseOpenStep, build, buildBinary };',
''
].join("\n");
if (fs.readFileSync(entry, "utf8") !== patched) fs.writeFileSync(entry, patched);
console.log("Applied Pacawo plist 5.0.1 default-import compatibility shim.");