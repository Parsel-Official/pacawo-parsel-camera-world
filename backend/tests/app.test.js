import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { buildApp } from "../src/app.js";

const ORG_ID = "11111111-1111-4111-8111-111111111111";
const USER_ID = "22222222-2222-4222-8222-222222222222";
const TOKEN = "T".repeat(40);

function fakePool({ fail = false, rows = [], permissions = ["inventory:read"] } = {}) {
  const calls = [];
  return {
    calls,
    async query(sql, params = []) {
      calls.push({ sql, params });
      if (fail) throw new Error("database unavailable");
      if (sql.includes("FROM api_tokens")) {
        return {
          rowCount: permissions.length,
          rows: permissions.map((permission_key) => ({
            user_id: USER_ID, organization_id: ORG_ID, permission_key
          }))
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
  assert.equal(pool.calls[1].params[2], 2);
  await app.close();
});

test("geography endpoint returns the active global hierarchy in one authenticated response", async () => {
  const calls = [];
  const pool = {
    calls,
    async query(sql, params = []) {
      calls.push({ sql, params });
      if (sql.includes("FROM api_tokens")) return { rowCount: 1, rows: [{ user_id: USER_ID, organization_id: ORG_ID, permission_key: "inventory:read" }] };
      if (sql.includes("FROM countries WHERE")) return { rowCount: 1, rows: [{ id: "IR", numeric_code: "364", name_en: "Iran", display_names: { fa: "ایران" }, status: "active" }] };
      if (sql.includes("FROM cities ci")) return { rowCount: 1, rows: [{ id: "IR-TEHRAN", country_id: "IR", country_name_en: "Iran", name_en: "Tehran", latitude: 35.6892, longitude: 51.389, camera_count: 0, active_count: 0 }] };
      if (sql.includes("FROM areas")) return { rowCount: 1, rows: [{ id: "33333333-3333-4333-8333-333333333333", city_id: "IR-TEHRAN", category: "landmark", name_en: "Milad Tower" }] };
      return { rowCount: 0, rows: [] };
    }
  };
  const app = await buildApp({ pool, logger: false });
  const response = await app.inject({ method: "GET", url: "/api/v1/geography", headers: authHeaders });
  assert.equal(response.statusCode, 200);
  assert.equal(response.json().data.countries[0].numeric_code, "364");
  assert.equal(response.json().data.cities[0].country_id, "IR");
  assert.equal(response.json().data.areas[0].name_en, "Milad Tower");
  assert.equal(calls.length, 4);
  assert.equal(calls[2].params[0], ORG_ID);
  await app.close();
});

test("organization camera collection is paginated, status-filtered and hides precise coordinates from readers", async () => {
  const pool = fakePool({ rows: [{ id: "33333333-3333-4333-8333-333333333333", city_id: "IR-TEHRAN",
    area_id: null, name_en: "Camera", display_names: {}, latitude: 35.7, longitude: 51.4,
    operational_status: "inactive", connectivity_status: "offline", source_type: "managed" }] });
  const app = await buildApp({ pool, logger: false });
  const response = await app.inject({ method: "GET", url: "/api/v1/cameras?operational_status=inactive&limit=1", headers: authHeaders });
  assert.equal(response.statusCode, 200);
  assert.equal(response.json().data.length, 1);
  assert.equal(response.json().data[0].operational_status, "inactive");
  assert.equal(Object.hasOwn(response.json().data[0], "latitude"), false);
  assert.equal(pool.calls[1].params[0], ORG_ID);
  assert.equal(pool.calls[1].params[1], "inactive");
  assert.equal(pool.calls[1].params[3], 2);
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

test("inventory reader cannot create cameras", async () => {
  const pool = fakePool();
  const app = await buildApp({ pool, logger: false });
  const response = await app.inject({
    method: "POST", url: "/api/v1/cameras", headers: authHeaders,
    payload: { city_id: "IR-TEHRAN", name_en: "Test Camera",
      source_type: "managed", source_reference: "inventory-record-1" }
  });
  assert.equal(response.statusCode, 403);
  assert.equal(response.json().error.code, "FORBIDDEN");
  assert.equal(pool.calls.length, 1);
  await app.close();
});

test("camera write validation rejects malformed coordinates before database access", async () => {
  const pool = fakePool({ permissions: ["inventory:read", "inventory:write"] });
  const app = await buildApp({ pool, logger: false });
  const response = await app.inject({
    method: "POST", url: "/api/v1/cameras", headers: authHeaders,
    payload: { city_id: "IR-TEHRAN", name_en: "Test Camera",
      source_type: "managed", source_reference: "inventory-record-1",
      latitude: 45 }
  });
  assert.equal(response.statusCode, 400);
  assert.equal(response.json().error.code, "VALIDATION_ERROR");
  assert.equal(pool.calls.length, 1);
  await app.close();
});

test("bulk camera import rejects duplicate source references before opening a transaction", async () => {
  const pool = fakePool({ permissions: ["inventory:read", "inventory:write"] });
  const app = await buildApp({ pool, logger: false });
  const item = { city_id: "IR-TEHRAN", name_en: "Bulk Camera", source_type: "managed", source_reference: "provider-001" };
  const response = await app.inject({ method: "POST", url: "/api/v1/cameras/bulk", headers: authHeaders, payload: { items: [item, { ...item, name_en: "Second Camera" }] } });
  assert.equal(response.statusCode, 409);
  assert.equal(response.json().error.code, "DUPLICATE_SOURCE_REFERENCE");
  assert.equal(pool.calls.length, 1, "Duplicate payloads must be rejected before database writes.");
  await app.close();
});

test("bulk camera import validates coordinate pairs before database writes", async () => {
  const pool = fakePool({ permissions: ["inventory:read", "inventory:write"] });
  const app = await buildApp({ pool, logger: false });
  const response = await app.inject({ method: "POST", url: "/api/v1/cameras/bulk", headers: authHeaders, payload: { items: [{ city_id: "IR-TEHRAN", name_en: "Bulk Camera", source_type: "managed", source_reference: "provider-002", latitude: 35.7 }] } });
  assert.equal(response.statusCode, 400);
  assert.equal(response.json().error.code, "VALIDATION_ERROR");
  assert.equal(pool.calls.length, 1, "Invalid coordinate pairs must be rejected before database writes.");
  await app.close();
});

test("bulk camera import enforces the 100-record request limit", async () => {
  const pool = fakePool({ permissions: ["inventory:read", "inventory:write"] });
  const app = await buildApp({ pool, logger: false });
  const item = { city_id: "IR-TEHRAN", name_en: "Bulk Camera", source_type: "managed", source_reference: "provider-" };
  const items = Array.from({ length: 101 }, (_, index) => ({ ...item, source_reference: item.source_reference + index }));
  const response = await app.inject({ method: "POST", url: "/api/v1/cameras/bulk", headers: authHeaders, payload: { items } });
  assert.equal(response.statusCode, 400);
  assert.equal(pool.calls.length, 0, "Oversized imports must be rejected before authentication or database access.");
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

test("schema migrations enforce organization, role, geographic integrity and write audit", async () => {
  const sql = await readFile(new URL("../migrations/001_initial_schema.sql", import.meta.url), "utf8");
  assert.match(sql, /CREATE TABLE organizations/);
  assert.match(sql, /CREATE TABLE organization_memberships/);
  assert.match(sql, /CREATE TABLE api_tokens/);
  assert.match(sql, /token_hash char\(64\)/);
  assert.match(sql, /FOREIGN KEY \(area_id, city_id\) REFERENCES areas\(id, city_id\)/);
  assert.match(sql, /connectivity_status IN \('online','offline','unknown'\)/);
  assert.match(sql, /latitude BETWEEN -90 AND 90/);
  const geographyMigration = await readFile(new URL("../migrations/004_country_numeric_codes.sql", import.meta.url), "utf8");
  assert.match(geographyMigration, /ADD COLUMN numeric_code char\(3\)/);
  assert.match(geographyMigration, /countries_numeric_code_unique_idx/);
  const locationMigration = await readFile(new URL("../migrations/002_camera_location_permission.sql", import.meta.url), "utf8");
  assert.match(locationMigration, /inventory:read:location/);
  assert.match(locationMigration, /IN \('operator', 'administrator'\)/);
  const auditMigration = await readFile(new URL("../migrations/003_inventory_audit_events.sql", import.meta.url), "utf8");
  assert.match(auditMigration, /CREATE TABLE inventory_audit_events/);
  assert.match(auditMigration, /camera\.created/);
  assert.match(auditMigration, /request_id text NOT NULL/);
  const sourceReferenceMigration = await readFile(new URL("../migrations/005_camera_source_reference_unique.sql", import.meta.url), "utf8");
  assert.match(sourceReferenceMigration, /CREATE UNIQUE INDEX cameras_org_source_reference_unique_idx/);
});


test("operator can create, update and soft-deactivate a camera with audit records", async () => {
  const cameraId = "33333333-3333-4333-8333-333333333333";
  let camera = {
    id: cameraId, organization_id: ORG_ID, city_id: "IR-TEHRAN", area_id: null,
    name_en: "Managed Camera", display_names: {}, latitude: null, longitude: null,
    operational_status: "active", connectivity_status: "unknown", source_type: "managed",
    source_reference: "source-record-01", verified_at: null, created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  const statements = [];
  const pool = {
    async query(sql) {
      statements.push(sql);
      return { rowCount: 2, rows: [
        { user_id: USER_ID, organization_id: ORG_ID, permission_key: "inventory:read" },
        { user_id: USER_ID, organization_id: ORG_ID, permission_key: "inventory:write" }
      ] };
    },
    async connect() {
      return {
        async query(sql, params = []) {
          statements.push(sql);
          if (sql === "SELECT id FROM cities WHERE id = $1 AND status = 'active' FOR SHARE") {
            return { rowCount: 1, rows: [{ id: params[0] }] };
          }
          if (sql.startsWith("INSERT INTO cameras")) {
            return { rowCount: 1, rows: [camera] };
          }
          if (sql.startsWith("SELECT id, organization_id, city_id")) {
            return { rowCount: 1, rows: [camera] };
          }
          if (sql.startsWith("UPDATE cameras SET")) {
            camera = { ...camera, name_en: params[0] || camera.name_en,
              operational_status: sql.includes("operational_status = 'inactive'") ? "inactive" : camera.operational_status };
            return { rowCount: 1, rows: [camera] };
          }
          if (sql.startsWith("INSERT INTO inventory_audit_events")) return { rowCount: 1, rows: [] };
          return { rowCount: 0, rows: [] };
        },
        release() {}
      };
    }
  };
  const app = await buildApp({ pool, logger: false });
  const created = await app.inject({
    method: "POST", url: "/api/v1/cameras", headers: authHeaders,
    payload: { city_id: "IR-TEHRAN", name_en: "Managed Camera",
      source_type: "managed", source_reference: "source-record-01" }
  });
  assert.equal(created.statusCode, 201);
  assert.equal(created.json().data.verified_at, null);
  const updated = await app.inject({
    method: "PATCH", url: "/api/v1/cameras/" + cameraId, headers: authHeaders,
    payload: { name_en: "Renamed Camera" }
  });
  assert.equal(updated.statusCode, 200);
  const deactivated = await app.inject({
    method: "DELETE", url: "/api/v1/cameras/" + cameraId, headers: authHeaders
  });
  assert.equal(deactivated.statusCode, 200);
  assert.equal(deactivated.json().data.operational_status, "inactive");
  assert.equal(statements.filter((sql) => sql.startsWith("INSERT INTO inventory_audit_events")).length, 3);
  await app.close();
});

test("session endpoint exposes only the authenticated principal permission set", async () => {
  const pool = fakePool({ permissions: ["inventory:read", "inventory:write"] });
  const app = await buildApp({ pool, logger: false });
  const response = await app.inject({ method: "GET", url: "/api/v1/session", headers: authHeaders });
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json().data.permissions, ["inventory:read", "inventory:write"]);
  assert.equal(response.json().data.organization_id, ORG_ID);
  await app.close();
});
