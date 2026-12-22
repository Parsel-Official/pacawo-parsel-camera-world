import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { buildApp } from "../src/app.js";

const ORG_ID = "11111111-1111-4111-8111-111111111111";
const USER_ID = "22222222-2222-4222-8222-222222222222";
const TOKEN = "T".repeat(40);

function fakePool({ fail = false, rows = [] } = {}) {
  const calls = [];
  return {
    calls,
    async query(sql, params = []) {
      calls.push({ sql, params });
      if (fail) throw new Error("database unavailable");
      if (sql.includes("FROM api_tokens")) {
        return {
          rowCount: 1,
          rows: [{ user_id: USER_ID, organization_id: ORG_ID, permission_key: "inventory:read" }]
        };
      }
      return { rowCount: rows.length, rows };
    }
  };
}

const authHeaders = { authorization: `Bearer ${TOKEN}` };

test("liveness endpoint does not depend on PostgreSQL", async () => {
  const app = await buildApp({ pool: fakePool({ fail: true }), logger: false });
  const response = await app.inject({ method: "GET", url: "/health/live" });
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json(), { status: "ok" });
  await app.close();
});

test("readiness endpoint reports unavailable database without leaking details", async () => {
  const app = await buildApp({ pool: fakePool({ fail: true }), logger: false });
  const response = await app.inject({ method: "GET", url: "/health/ready" });
  assert.equal(response.statusCode, 503);
  assert.equal(response.json().error.code, "DEPENDENCY_UNAVAILABLE");
  assert.equal(JSON.stringify(response.json()).includes("database unavailable"), false);
  await app.close();
});

test("inventory endpoints reject missing credentials", async () => {
  const app = await buildApp({ pool: fakePool(), logger: false });
  const response = await app.inject({ method: "GET", url: "/api/v1/countries" });
  assert.equal(response.statusCode, 401);
  assert.equal(response.json().error.code, "UNAUTHENTICATED");
  await app.close();
});

test("country listing uses bounded cursor pagination", async () => {
  const pool = fakePool({ rows: [
    { id: "IR", name_en: "Iran", display_names: {}, status: "active" },
    { id: "US", name_en: "United States", display_names: {}, status: "active" }
  ] });
  const app = await buildApp({ pool, logger: false });
  const response = await app.inject({
    method: "GET", url: "/api/v1/countries?limit=1", headers: authHeaders
  });
  assert.equal(response.statusCode, 200);
  assert.equal(response.json().data.length, 1);
  assert.equal(response.json().data[0].id, "IR");
  assert.ok(response.json().page.next_cursor);
  assert.equal(pool.calls[1].params[2], ORG_ID);
  await app.close();
});

test("malformed cursors are rejected before inventory query", async () => {
  const pool = fakePool();
  const app = await buildApp({ pool, logger: false });
  const response = await app.inject({
    method: "GET", url: "/api/v1/countries?cursor=not-valid", headers: authHeaders
  });
  assert.equal(response.statusCode, 400);
  assert.equal(response.json().error.code, "VALIDATION_ERROR");
  assert.equal(pool.calls.length, 1);
  await app.close();
});

test("camera list defaults to operationally active records and is organization-scoped", async () => {
  const pool = fakePool();
  const app = await buildApp({ pool, logger: false });
  const response = await app.inject({
    method: "GET", url: "/api/v1/cities/IR-TEHRAN/cameras", headers: authHeaders
  });
  assert.equal(response.statusCode, 200);
  assert.equal(pool.calls[1].params[1], ORG_ID);
  assert.equal(pool.calls[1].params[2], "active");
  await app.close();
});

test("invalid camera identifiers are rejected before database lookup", async () => {
  const pool = fakePool();
  const app = await buildApp({ pool, logger: false });
  const response = await app.inject({
    method: "GET", url: "/api/v1/cameras/not-a-uuid", headers: authHeaders
  });
  assert.equal(response.statusCode, 400);
  assert.equal(response.json().error.code, "VALIDATION_ERROR");
  assert.equal(pool.calls.length, 1);
  await app.close();
});

test("security headers are present on API responses", async () => {
  const app = await buildApp({ pool: fakePool(), logger: false });
  const response = await app.inject({ method: "GET", url: "/health/live" });
  assert.equal(response.headers["x-frame-options"], "SAMEORIGIN");
  assert.equal(response.headers["x-content-type-options"], "nosniff");
  assert.equal(response.headers["cache-control"], "no-store");
  await app.close();
});

test("rate limiting returns the documented error envelope", async () => {
  const app = await buildApp({ pool: fakePool(), logger: false });
  let response;
  for (let index = 0; index < 121; index += 1) {
    response = await app.inject({ method: "GET", url: "/health/live" });
  }
  assert.equal(response.statusCode, 429);
  assert.equal(response.json().error.code, "RATE_LIMITED");
  await app.close();
});

test("initial schema enforces organization, role, status and geographic integrity", async () => {
  const sql = await readFile(new URL("../migrations/001_initial_schema.sql", import.meta.url), "utf8");
  assert.match(sql, /CREATE TABLE organizations/);
  assert.match(sql, /CREATE TABLE organization_memberships/);
  assert.match(sql, /CREATE TABLE api_tokens/);
  assert.match(sql, /token_hash char\(64\)/);
  assert.match(sql, /FOREIGN KEY \(area_id, city_id\) REFERENCES areas\(id, city_id\)/);
  assert.match(sql, /connectivity_status IN \('online','offline','unknown'\)/);
  assert.match(sql, /latitude BETWEEN -90 AND 90/);
  const locationMigration = await readFile(new URL("../migrations/002_camera_location_permission.sql", import.meta.url), "utf8");
  assert.match(locationMigration, /inventory:read:location/);
  assert.match(locationMigration, /IN \('operator', 'administrator'\)/);
});
