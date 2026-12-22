const CAMERA_SELECT = "id, organization_id, city_id, area_id, name_en, display_names, latitude, longitude, operational_status, connectivity_status, source_type, source_reference, verified_at, created_at, updated_at";

function sendError(reply, status, code, message, requestId) {
  return reply.code(status).send({ error: { code, message, request_id: requestId } });
}

function coordinatesValid(body) {
  const hasLat = Object.hasOwn(body, "latitude");
  const hasLon = Object.hasOwn(body, "longitude");
  if (hasLat !== hasLon) return false;
  if (!hasLat) return true;
  if (body.latitude === null && body.longitude === null) return true;
  return Number.isFinite(body.latitude) && body.latitude >= -90 && body.latitude <= 90 &&
    Number.isFinite(body.longitude) && body.longitude >= -180 && body.longitude <= 180;
}

async function transaction(pool, operation) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await operation(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try { await client.query("ROLLBACK"); } catch {}
    throw error;
  } finally {
    client.release();
  }
}

export function registerInventoryWriteRoutes(app, pool) {
  const requireWrite = async (request, reply) => {
    if (!request.auth?.permissions.has("inventory:write")) {
      return sendError(reply, 403, "FORBIDDEN", "The current principal cannot modify camera inventory.", request.id);
    }
  };

  const properties = {
    city_id: { type: "string", pattern: "^[A-Z]{2}-[A-Z0-9]+(-[A-Z0-9]+)*$" },
    area_id: { anyOf: [{ type: "string", format: "uuid" }, { type: "null" }] },
    name_en: { type: "string", minLength: 2, maxLength: 160 },
    display_names: { type: "object", additionalProperties: { type: "string", maxLength: 160 } },
    latitude: { anyOf: [{ type: "number", minimum: -90, maximum: 90 }, { type: "null" }] },
    longitude: { anyOf: [{ type: "number", minimum: -180, maximum: 180 }, { type: "null" }] },
    operational_status: { type: "string", enum: ["active", "inactive", "maintenance"] },
    connectivity_status: { type: "string", enum: ["online", "offline", "unknown"] },
    source_type: { type: "string", enum: ["managed", "partner"] },
    source_reference: { type: "string", minLength: 1, maxLength: 200 }
  };

  app.post("/api/v1/cameras", {
    preHandler: requireWrite,
    schema: { body: { type: "object", additionalProperties: false,
      required: ["city_id", "name_en", "source_type", "source_reference"], properties } }
  }, async (request, reply) => {
    const body = request.body;
    if (!coordinatesValid(body) || body.name_en.trim().length < 2 || !body.source_reference.trim()) return sendError(reply, 400, "VALIDATION_ERROR",
      "Name, source reference, and coordinate pairs must be valid.", request.id);
    const result = await transaction(pool, async (client) => {
      const city = await client.query("SELECT id FROM cities WHERE id = $1 AND status = 'active' FOR SHARE", [body.city_id]);
      if (!city.rowCount) return { missing: "city" };
      if (body.area_id) {
        const area = await client.query("SELECT id FROM areas WHERE id = $1 AND city_id = $2 AND status = 'active' FOR SHARE", [body.area_id, body.city_id]);
        if (!area.rowCount) return { missing: "area" };
      }
      const duplicate = await client.query(
        "SELECT id FROM cameras WHERE organization_id = $1 AND source_type = $2 AND lower(source_reference) = lower($3) LIMIT 1",
        [request.auth.organizationId, body.source_type, body.source_reference.trim()]);
      if (duplicate.rowCount) return { duplicate: true };
      const inserted = await client.query(
        "INSERT INTO cameras (organization_id,city_id,area_id,name_en,display_names,latitude,longitude,operational_status,connectivity_status,source_type,source_reference) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING " + CAMERA_SELECT,
        [request.auth.organizationId, body.city_id, body.area_id ?? null, body.name_en.trim(),
          body.display_names ?? {}, body.latitude ?? null, body.longitude ?? null,
          body.operational_status ?? "active", body.connectivity_status ?? "unknown",
          body.source_type, body.source_reference.trim()]);
      const camera = inserted.rows[0];
      await client.query(
        "INSERT INTO inventory_audit_events (organization_id,actor_user_id,action,entity_type,entity_id,request_id,after_data) VALUES ($1,$2,'camera.created','camera',$3,$4,$5)",
        [request.auth.organizationId, request.auth.userId, camera.id, request.id, camera]);
      return { camera };
    });
    if (result.duplicate) return sendError(reply, 409, "DUPLICATE_SOURCE_REFERENCE", "A source reference already exists in this organization.", request.id);
    if (result.missing === "city") return sendError(reply, 404, "CITY_NOT_FOUND", "The selected city does not exist or is inactive.", request.id);
    if (result.missing === "area") return sendError(reply, 404, "AREA_NOT_FOUND", "The selected area does not belong to the selected city or is inactive.", request.id);
    return reply.code(201).send({ data: result.camera, meta: { request_id: request.id } });
  });

  app.post("/api/v1/cameras/bulk", {
    preHandler: requireWrite,
    schema: { body: { type: "object", additionalProperties: false, required: ["items"], properties: {
      items: { type: "array", minItems: 1, maxItems: 100, items: {
        type: "object", additionalProperties: false, required: ["city_id", "name_en", "source_type", "source_reference"], properties
      }
    } } } }
  }, async (request, reply) => {
    const items = request.body.items;
    const seen = new Set();
    for (const [index, item] of items.entries()) {
      if (!coordinatesValid(item) || item.name_en.trim().length < 2 || !item.source_reference.trim()) {
        return sendError(reply, 400, "VALIDATION_ERROR", "Invalid camera metadata or coordinate pair at row " + (index + 2) + ".", request.id);
      }
      const key = item.source_type + ":" + item.source_reference.trim().toLowerCase();
      if (seen.has(key)) return sendError(reply, 409, "DUPLICATE_SOURCE_REFERENCE", "The import contains a duplicate source reference.", request.id);
      seen.add(key);
    }
    try {
      const result = await transaction(pool, async (client) => {
        const insertedRows = [];
        for (const item of items) {
          const city = await client.query("SELECT id FROM cities WHERE id = $1 AND status = 'active' FOR SHARE", [item.city_id]);
          if (!city.rowCount) throw Object.assign(new Error("Missing city."), { code: "PACAWO_CITY_NOT_FOUND" });
          if (item.area_id) {
            const area = await client.query("SELECT id FROM areas WHERE id = $1 AND city_id = $2 AND status = 'active' FOR SHARE", [item.area_id, item.city_id]);
            if (!area.rowCount) throw Object.assign(new Error("Missing area."), { code: "PACAWO_AREA_NOT_FOUND" });
          }
          const duplicate = await client.query("SELECT id FROM cameras WHERE organization_id = $1 AND source_type = $2 AND lower(source_reference) = lower($3) LIMIT 1", [request.auth.organizationId, item.source_type, item.source_reference.trim()]);
          if (duplicate.rowCount) throw Object.assign(new Error("Duplicate source reference."), { code: "PACAWO_DUPLICATE_SOURCE_REFERENCE" });
          const inserted = await client.query("INSERT INTO cameras (organization_id,city_id,area_id,name_en,display_names,latitude,longitude,operational_status,connectivity_status,source_type,source_reference) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING " + CAMERA_SELECT,
            [request.auth.organizationId, item.city_id, item.area_id ?? null, item.name_en.trim(), item.display_names ?? {}, item.latitude ?? null, item.longitude ?? null, item.operational_status ?? "active", item.connectivity_status ?? "unknown", item.source_type, item.source_reference.trim()]);
          const camera = inserted.rows[0];
          await client.query("INSERT INTO inventory_audit_events (organization_id,actor_user_id,action,entity_type,entity_id,request_id,after_data) VALUES ($1,$2,'camera.created','camera',$3,$4,$5)", [request.auth.organizationId, request.auth.userId, camera.id, request.id, camera]);
          insertedRows.push(camera);
        }
        return { cameras: insertedRows };
      });
      return reply.code(201).send({ data: result.cameras, meta: { request_id: request.id, imported: result.cameras.length } });
    } catch (error) {
      if (error.code === "PACAWO_CITY_NOT_FOUND") return sendError(reply, 422, "CITY_NOT_FOUND", "One or more rows reference a missing or inactive city; no records were imported.", request.id);
      if (error.code === "PACAWO_AREA_NOT_FOUND") return sendError(reply, 422, "AREA_NOT_FOUND", "One or more rows reference an area outside its city or inactive; no records were imported.", request.id);
      if (error.code === "PACAWO_DUPLICATE_SOURCE_REFERENCE" || error.code === "23505") return sendError(reply, 409, "DUPLICATE_SOURCE_REFERENCE", "A source reference already exists in this organization; no records were imported.", request.id);
      throw error;
    }
  });
  const editable = Object.fromEntries(Object.entries(properties).filter(([key]) =>
    !["city_id", "source_type", "source_reference"].includes(key)));

  app.patch("/api/v1/cameras/:cameraId", {
    preHandler: requireWrite,
    schema: {
      params: { type: "object", required: ["cameraId"], properties: { cameraId: { type: "string", format: "uuid" } } },
      body: { type: "object", minProperties: 1, additionalProperties: false, properties: editable }
    }
  }, async (request, reply) => {
    const body = request.body;
    if (!coordinatesValid(body) || (Object.hasOwn(body, "name_en") && body.name_en.trim().length < 2)) return sendError(reply, 400, "VALIDATION_ERROR",
      "Name and coordinate pairs must be valid.", request.id);
    const result = await transaction(pool, async (client) => {
      const current = await client.query("SELECT " + CAMERA_SELECT + " FROM cameras WHERE id = $1 AND organization_id = $2 FOR UPDATE",
        [request.params.cameraId, request.auth.organizationId]);
      if (!current.rowCount) return { missing: "camera" };
      const before = current.rows[0];
      if (Object.hasOwn(body, "area_id") && body.area_id !== null) {
        const area = await client.query("SELECT id FROM areas WHERE id = $1 AND city_id = $2 AND status = 'active' FOR SHARE",
          [body.area_id, before.city_id]);
        if (!area.rowCount) return { missing: "area" };
      }
      const columns = { area_id: "area_id", name_en: "name_en", display_names: "display_names",
        latitude: "latitude", longitude: "longitude", operational_status: "operational_status",
        connectivity_status: "connectivity_status" };
      const keys = Object.keys(columns).filter((key) => Object.hasOwn(body, key));
      const assignments = keys.map((key, index) => columns[key] + " = $" + (index + 1));
      assignments.push("updated_at = now()");
      const values = keys.map((key) => key === "name_en" ? body[key].trim() : body[key]);
      values.push(request.params.cameraId, request.auth.organizationId);
      const updated = await client.query("UPDATE cameras SET " + assignments.join(", ") +
        " WHERE id = $" + (values.length - 1) + " AND organization_id = $" + values.length +
        " RETURNING " + CAMERA_SELECT, values);
      const camera = updated.rows[0];
      await client.query(
        "INSERT INTO inventory_audit_events (organization_id,actor_user_id,action,entity_type,entity_id,request_id,before_data,after_data) VALUES ($1,$2,'camera.updated','camera',$3,$4,$5,$6)",
        [request.auth.organizationId, request.auth.userId, camera.id, request.id, before, camera]);
      return { camera };
    });
    if (result.missing === "camera") return sendError(reply, 404, "CAMERA_NOT_FOUND", "The requested camera does not exist or is unavailable.", request.id);
    if (result.missing === "area") return sendError(reply, 404, "AREA_NOT_FOUND", "The selected area does not belong to the camera city or is inactive.", request.id);
    return { data: result.camera, meta: { request_id: request.id } };
  });

  app.delete("/api/v1/cameras/:cameraId", {
    preHandler: requireWrite,
    schema: { params: { type: "object", required: ["cameraId"], properties: { cameraId: { type: "string", format: "uuid" } } } }
  }, async (request, reply) => {
    const result = await transaction(pool, async (client) => {
      const current = await client.query("SELECT " + CAMERA_SELECT + " FROM cameras WHERE id = $1 AND organization_id = $2 FOR UPDATE",
        [request.params.cameraId, request.auth.organizationId]);
      if (!current.rowCount) return { missing: true };
      const before = current.rows[0];
      const updated = await client.query(
        "UPDATE cameras SET operational_status = 'inactive', updated_at = now() WHERE id = $1 AND organization_id = $2 RETURNING " + CAMERA_SELECT,
        [request.params.cameraId, request.auth.organizationId]);
      const camera = updated.rows[0];
      await client.query(
        "INSERT INTO inventory_audit_events (organization_id,actor_user_id,action,entity_type,entity_id,request_id,before_data,after_data) VALUES ($1,$2,'camera.deactivated','camera',$3,$4,$5,$6)",
        [request.auth.organizationId, request.auth.userId, camera.id, request.id, before, camera]);
      return { camera };
    });
    if (result.missing) return sendError(reply, 404, "CAMERA_NOT_FOUND", "The requested camera does not exist or is unavailable.", request.id);
    return { data: result.camera, meta: { request_id: request.id } };
  });
}
