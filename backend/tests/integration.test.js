import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import pg from "pg";
import { buildApp } from "../src/app.js";

const { Pool } = pg;
const databaseUrl = process.env.DATABASE_URL;
const enabled = Boolean(databaseUrl);
const tokenHash = (token) => createHash("sha256").update(token, "utf8").digest("hex");

test("PostgreSQL-backed API enforces hierarchy, status filters, location permissions and tenant isolation",
  { skip: !enabled && "Set DATABASE_URL to run PostgreSQL integration tests" },
  async () => {
    const pool = new Pool({
      connectionString: databaseUrl,
      ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: true } : false,
      max: 4
    });
    const orgId = randomUUID();
    const otherOrgId = randomUUID();
    const userId = randomUUID();
    const otherUserId = randomUUID();
    const operatorUserId = randomUUID();
    const areaId = randomUUID();
    const activeCameraId = randomUUID();
    const inactiveCameraId = randomUUID();
    const maintenanceCameraId = randomUUID();
    const otherOrgCameraId = randomUUID();
    const cameraIds = [activeCameraId, inactiveCameraId, maintenanceCameraId, otherOrgCameraId];
    const bulkCameraIds = [];
    const token = randomBytes(32).toString("base64url");
    const operatorToken = randomBytes(32).toString("base64url");
    let countryId;
    let bulkSource = null;
    let app;

    try {
      await pool.query("INSERT INTO organizations(id,name) VALUES ($1,$2),($3,$4)",
        [orgId, "Integration Org", otherOrgId, "Other Integration Org"]);
      await pool.query(
        "INSERT INTO app_users(id,email,display_name) VALUES ($1,$2,$3),($4,$5,$6),($7,$8,$9)",
        [userId, `${userId}@integration.invalid`, "Integration User",
         otherUserId, `${otherUserId}@integration.invalid`, "Other User",
         operatorUserId, `${operatorUserId}@integration.invalid`, "Operator User"]);
      const roles = await pool.query("SELECT role_key,id FROM roles WHERE role_key IN ('inventory_reader','operator')");
      const roleIds = new Map(roles.rows.map((row) => [row.role_key, row.id]));
      assert.ok(roleIds.has("inventory_reader"));
      assert.ok(roleIds.has("operator"));
      await pool.query(
        "INSERT INTO organization_memberships(user_id,organization_id,role_id) VALUES ($1,$2,$3),($4,$5,$3),($6,$2,$7)",
        [userId, orgId, roleIds.get("inventory_reader"), otherUserId, otherOrgId, operatorUserId, roleIds.get("operator")]);
      await pool.query(
        "INSERT INTO api_tokens(token_hash,user_id,organization_id,label) VALUES ($1,$2,$3,$4),($5,$6,$3,$7)",
        [tokenHash(token), userId, orgId, "integration-reader",
         tokenHash(operatorToken), operatorUserId, "integration-operator"]);

      const candidate = await pool.query(
        `SELECT candidate.id
           FROM unnest(ARRAY['ZZ','QZ','ZX','ZY']::char(2)[]) AS candidate(id)
          WHERE NOT EXISTS (SELECT 1 FROM countries c WHERE c.id = candidate.id)
          ORDER BY candidate.id LIMIT 1`
      );
      assert.equal(candidate.rowCount, 1, "A free reserved test country code is required");
      countryId = candidate.rows[0].id.trim();
      await pool.query("INSERT INTO countries(id,name_en,display_names) VALUES ($1,'Test Country',$2)",
        [countryId, JSON.stringify({ fa: "کشور آزمایشی" })]);
      const cityId = `${countryId}-TEST-${randomBytes(5).toString("hex").toUpperCase()}`;
      await pool.query(
        "INSERT INTO cities(id,country_id,name_en,display_names) VALUES ($1,$2,'Test City',$3)",
        [cityId, countryId, JSON.stringify({ fa: "شهر آزمایشی" })]);
      await pool.query(
        "INSERT INTO areas(id,city_id,category,name_en) VALUES ($1,$2,'district','Test District')",
        [areaId, cityId]);

      await pool.query(
        `INSERT INTO cameras(id,organization_id,city_id,area_id,name_en,operational_status,connectivity_status,source_type,latitude,longitude)
         VALUES
          ($1,$2,$3,$4,'Active Test Camera','active','online','demo',35.7,51.4),
          ($5,$2,$3,$4,'Inactive Test Camera','inactive','online','demo',35.71,51.41),
          ($6,$2,$3,$4,'Maintenance Test Camera','maintenance','offline','demo',35.72,51.42),
          ($7,$8,$3,$4,'Other Tenant Camera','active','online','demo',35.73,51.43)`,
        [activeCameraId, orgId, cityId, areaId, inactiveCameraId,
         maintenanceCameraId, otherOrgCameraId, otherOrgId]);

      app = await buildApp({ pool, logger: false });
      const headers = { authorization: `Bearer ${token}` };
      const operatorHeaders = { authorization: `Bearer ${operatorToken}` };

      let countryCursor = null;
      let foundTestCountry = false;
      do {
        const countryUrl = "/api/v1/countries?limit=100" +
          (countryCursor ? "&cursor=" + encodeURIComponent(countryCursor) : "");
        const countries = await app.inject({ method: "GET", url: countryUrl, headers });
        assert.equal(countries.statusCode, 200);
        foundTestCountry ||= countries.json().data.some(country => country.id.trim() === countryId);
        countryCursor = countries.json().page.next_cursor;
      } while (countryCursor);
      assert.ok(foundTestCountry, "Country listing must include the test country across its pages.");

      const geography = await app.inject({ method: "GET", url: "/api/v1/geography", headers });
      assert.equal(geography.statusCode, 200);
      assert.ok(geography.json().data.countries.length >= 174, "Reference countries must be seeded.");
      assert.ok(geography.json().data.countries.some(country => country.id === "IR" && country.numeric_code === "364"));
      assert.ok(geography.json().data.cities.some(city => city.id === "IR-TEHRAN"));
      const geographyTestCity = geography.json().data.cities.find(city => city.id === cityId);
      assert.equal(geographyTestCity.camera_count, 3);
      assert.ok(geography.json().data.areas.some(area => area.id === areaId));

      const cities = await app.inject({
        method: "GET", url: `/api/v1/countries/${countryId}/cities`, headers
      });
      assert.equal(cities.statusCode, 200);
      assert.equal(cities.json().data[0].camera_count, 3);
      assert.equal(cities.json().data[0].active_count, 1);
      assert.equal(cities.json().data[0].inactive_count, 1);
      assert.equal(cities.json().data[0].maintenance_count, 1);
      assert.equal(cities.json().data[0].online_count, 1);
      assert.equal(cities.json().data[0].offline_count, 0);
      assert.equal(cities.json().data[0].unknown_count, 0);

      const areas = await app.inject({
        method: "GET", url: `/api/v1/cities/${cityId}/areas`, headers
      });
      assert.equal(areas.statusCode, 200);
      assert.equal(areas.json().data.length, 1);
      assert.equal(areas.json().data[0].id, areaId);

      const activeCameras = await app.inject({
        method: "GET", url: `/api/v1/cities/${cityId}/cameras`, headers
      });
      assert.equal(activeCameras.statusCode, 200);
      assert.deepEqual(activeCameras.json().data.map((camera) => camera.id), [activeCameraId]);
      assert.equal(Object.hasOwn(activeCameras.json().data[0], "latitude"), false);

      const maintenanceCameras = await app.inject({
        method: "GET",
        url: `/api/v1/cities/${cityId}/cameras?operational_status=maintenance`,
        headers
      });
      assert.equal(maintenanceCameras.statusCode, 200);
      assert.deepEqual(maintenanceCameras.json().data.map((camera) => camera.id), [maintenanceCameraId]);

      const ownCamera = await app.inject({
        method: "GET", url: `/api/v1/cameras/${activeCameraId}`, headers
      });
      assert.equal(ownCamera.statusCode, 200);
      assert.equal(Object.hasOwn(ownCamera.json().data, "latitude"), false);

      const operatorCamera = await app.inject({
        method: "GET", url: `/api/v1/cameras/${activeCameraId}`, headers: operatorHeaders
      });
      assert.equal(operatorCamera.statusCode, 200);
      assert.equal(operatorCamera.json().data.latitude, 35.7);
      assert.equal(operatorCamera.json().data.longitude, 51.4);

      const otherTenantCamera = await app.inject({
        method: "GET", url: `/api/v1/cameras/${otherOrgCameraId}`, headers
      });

      assert.equal(otherTenantCamera.statusCode, 404);

      const readerWrite = await app.inject({
        method: "POST", url: "/api/v1/cameras", headers,
        payload: { city_id: cityId, area_id: areaId, name_en: "Unauthorized Camera",
          source_type: "managed", source_reference: "integration:reader-denied" }
      });
      assert.equal(readerWrite.statusCode, 403, "Inventory readers must not create camera records");

      const createdManagedCamera = await app.inject({
        method: "POST", url: "/api/v1/cameras", headers: operatorHeaders,
        payload: { city_id: cityId, area_id: areaId, name_en: "Managed Integration Camera",
          source_type: "managed", source_reference: "integration:" + randomUUID(),
          latitude: 35.74, longitude: 51.45 }
      });
      assert.equal(createdManagedCamera.statusCode, 201);
      const managedCameraId = createdManagedCamera.json().data.id;
      cameraIds.push(managedCameraId);

      const updatedManagedCamera = await app.inject({
        method: "PATCH", url: `/api/v1/cameras/${managedCameraId}`, headers: operatorHeaders,
        payload: { name_en: "Updated Integration Camera", operational_status: "maintenance" }
      });
      assert.equal(updatedManagedCamera.statusCode, 200);
      assert.equal(updatedManagedCamera.json().data.name_en, "Updated Integration Camera");
      assert.equal(updatedManagedCamera.json().data.operational_status, "maintenance");

      const deactivatedManagedCamera = await app.inject({
        method: "DELETE", url: `/api/v1/cameras/${managedCameraId}`, headers: operatorHeaders
      });
      assert.equal(deactivatedManagedCamera.statusCode, 200);
      assert.equal(deactivatedManagedCamera.json().data.operational_status, "inactive");

      bulkSource = "integration-bulk:" + randomUUID();
      const bulkImport = await app.inject({
        method: "POST", url: "/api/v1/cameras/bulk", headers: operatorHeaders,
        payload: { items: [
          { city_id: cityId, area_id: areaId, name_en: "Bulk Camera One", source_type: "managed", source_reference: bulkSource + ":1", latitude: 35.75, longitude: 51.46 },
          { city_id: cityId, area_id: areaId, name_en: "Bulk Camera Two", source_type: "partner", source_reference: bulkSource + ":2" }
        ] }
      });
      assert.equal(bulkImport.statusCode, 201);
      assert.equal(bulkImport.json().meta.imported, 2);
      bulkCameraIds.push(...bulkImport.json().data.map(camera => camera.id));
      const bulkAudit = await pool.query("SELECT count(*)::int AS count FROM inventory_audit_events WHERE entity_id = ANY($1::uuid[])", [bulkCameraIds]);
      assert.equal(bulkAudit.rows[0].count, 2, "Every imported camera must have an audit event.");
      const duplicateImport = await app.inject({
        method: "POST", url: "/api/v1/cameras/bulk", headers: operatorHeaders,
        payload: { items: [{ city_id: cityId, name_en: "Duplicate Ref", source_type: "managed", source_reference: bulkSource + ":1" }] }
      });
      assert.equal(duplicateImport.statusCode, 409);
      const invalidBatch = await app.inject({
        method: "POST", url: "/api/v1/cameras/bulk", headers: operatorHeaders,
        payload: { items: [
          { city_id: cityId, name_en: "Would Roll Back", source_type: "managed", source_reference: bulkSource + ":rollback" },
          { city_id: countryId + "-MISSING", name_en: "Invalid City", source_type: "managed", source_reference: bulkSource + ":invalid" }
        ] }
      });
      assert.equal(invalidBatch.statusCode, 422);
      const rolledBack = await pool.query("SELECT count(*)::int AS count FROM cameras WHERE organization_id = $1 AND source_reference = $2", [orgId, bulkSource + ":rollback"]);
      assert.equal(rolledBack.rows[0].count, 0, "Bulk import must roll back every row when any city is invalid.");
      const auditEvents = await pool.query(
        "SELECT action FROM inventory_audit_events WHERE entity_id = $1 ORDER BY created_at ASC",
        [managedCameraId]);
      assert.deepEqual(auditEvents.rows.map(row => row.action),
        ["camera.created", "camera.updated", "camera.deactivated"]);
    } finally {
      if (app) await app.close();
      await pool.query("DELETE FROM cameras WHERE id = ANY($1::uuid[])", [[...cameraIds, ...bulkCameraIds]]).catch(() => {});
      if (bulkSource) await pool.query("DELETE FROM cameras WHERE organization_id = $1 AND source_reference LIKE $2", [orgId, bulkSource + "%"]).catch(() => {});
      await pool.query("DELETE FROM organizations WHERE id = ANY($1::uuid[])", [[orgId, otherOrgId]]).catch(() => {});
      await pool.query("DELETE FROM app_users WHERE id = ANY($1::uuid[])", [[userId, otherUserId, operatorUserId]]).catch(() => {});
      await pool.query("DELETE FROM areas WHERE id = $1", [areaId]).catch(() => {});
      if (countryId) {
        await pool.query("DELETE FROM cities WHERE country_id = $1", [countryId]).catch(() => {});
        await pool.query("DELETE FROM countries WHERE id = $1", [countryId]).catch(() => {});
      }
      await pool.end();
    }
  });
