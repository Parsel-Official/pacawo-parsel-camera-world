import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("production Compose keeps PostgreSQL private and publishes API on loopback only", async () => {
  const compose = await read("../compose.production.yaml");
  const postgres = compose.split("  api:")[0];
  const api = compose.split("  api:")[1];
  assert.doesNotMatch(postgres, /^\s+ports:/m);
  assert.match(postgres, /pacawo-private/);
  assert.match(postgres, /pacawo-production-postgres/);
  assert.match(api, /127\.0\.0\.1:\$\{API_PORT:-4317\}:4317/);
  assert.match(api, /condition: service_healthy/);
  assert.match(api, /read_only: true/);
  assert.match(api, /cap_drop:\s+- ALL/);
  assert.match(api, /no-new-privileges:true/);
});

test("production API image is non-root and excludes host secrets from build context", async () => {
  const dockerfile = await read("../Dockerfile");
  const dockerignore = await read("../.dockerignore");
  assert.match(dockerfile, /FROM public\.ecr\.aws\/docker\/library\/node:24-alpine/);
  assert.match(dockerfile, /npm ci --omit=dev/);
  assert.match(dockerfile, /USER node/);
  assert.match(dockerfile, /HEALTHCHECK/);
  assert.match(dockerignore, /^\.env\.\*$/m);
  assert.match(dockerignore, /^\.local-admin-token$/m);
});

test("production env template uses placeholders and proxy trust is opt-in", async () => {
  const env = await read("../.env.production.example");
  const server = await read("../src/server.js");
  const app = await read("../src/app.js");
  assert.match(env, /REPLACE_WITH_LONG_RANDOM_URL_SAFE_SECRET/);
  assert.match(env, /^DATABASE_SSL=false$/m);
  assert.match(server, /env\.TRUST_PROXY\?\.trim\(\) \|\| false/);
  assert.match(app, /trustProxy = false/);
});
