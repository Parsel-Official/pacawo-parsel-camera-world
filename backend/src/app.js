import Fastify from "fastify";
import rateLimit from "@fastify/rate-limit";
import helmet from "@fastify/helmet";
import { createHash, randomUUID } from "node:crypto";
import { registerInventoryWriteRoutes } from "./inventory-write.js";

const sha256 = (value) => createHash("sha256").update(value, "utf8").digest("hex");
const CITY_ID_PATTERN = /^[A-Z]{2}-[A-Z0-9]+(?:-[A-Z0-9]+)*$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function encodeCursor(id) {
  return Buffer.from(JSON.stringify({ id }), "utf8").toString("base64url");
}

function decodeCursor(cursor) {
  if (!cursor) return null;
  try {
    const parsed = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"));
    if (!parsed || typeof parsed.id !== "string" || parsed.id.length > 128) return null;
    return parsed.id;
  } catch {
    return null;
  }
}

function parseLimit(value, fallback = 50, max = 100) {
  if (value === undefined) return fallback;
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 && number <= max ? number : null;
}

function errorReply(reply, statusCode, code, message, requestId) {
  return reply.code(statusCode).send({ error: { code, message, request_id: requestId } });
}

export async function buildApp({ pool, logger = true, trustProxy = false }) {
  if (!pool) throw new Error("A PostgreSQL pool is required");
  const app = Fastify({
    logger,
    genReqId: () => randomUUID(),
    requestIdHeader: "x-request-id",
    trustProxy,
    bodyLimit: 1024 * 1024
  });

  await helmet(app, { contentSecurityPolicy: false });
  await rateLimit(app, {
    max: 120,
    timeWindow: "1 minute",
    errorResponseBuilder: (_request, context) => {
      const error = new Error("Too many requests.");
      error.statusCode = context.statusCode;
      error.code = "RATE_LIMITED";
      return error;
    }
  });

  app.addHook("onRequest", async (_request, reply) => {
    reply.header("cache-control", "no-store");
  });

  app.setErrorHandler((error, request, reply) => {
    request.log.error({ err: error }, "Request failed");
    const status = error.statusCode && error.statusCode < 500 ? error.statusCode : 500;
    const code = status === 400 ? "VALIDATION_ERROR"
      : status === 429 ? "RATE_LIMITED" : "INTERNAL_ERROR";
    const message = status === 500 ? "An unexpected server error occurred."
      : status === 429 ? "Too many requests." : "The request is invalid.";
    return errorReply(reply, status, code, message, request.id);
  });

  app.get("/health/live", async () => ({ status: "ok" }));

  app.get("/health/ready", async (request, reply) => {
    try {
      await pool.query("SELECT 1");
      return { status: "ready", database: "available" };
    } catch (error) {
      request.log.warn({ err: error }, "Readiness check failed");
      return errorReply(reply, 503, "DEPENDENCY_UNAVAILABLE",
        "A required service is unavailable.", request.id);
    }
  });

  app.addHook("preHandler", async (request, reply) => {
    if (request.url.startsWith("/health/")) return;
    const header = request.headers.authorization || "";
    const match = /^Bearer ([A-Za-z0-9._~-]{32,256})$/.exec(header);
    if (!match) {
      return errorReply(reply, 401, "UNAUTHENTICATED",
        "A valid bearer token is required.", request.id);
    }

    const tokenHash = sha256(match[1]);
    const result = await pool.query(
      `SELECT t.user_id, t.organization_id, p.permission_key
         FROM api_tokens t
         JOIN app_users u ON u.id = t.user_id
         JOIN organizations o ON o.id = t.organization_id AND o.status = 'active'
         JOIN organization_memberships m
           ON m.user_id = t.user_id AND m.organization_id = t.organization_id
         JOIN roles r ON r.id = m.role_id
         JOIN role_permissions rp ON rp.role_id = r.id
         JOIN permissions p ON p.id = rp.permission_id
        WHERE t.token_hash = $1
          AND t.revoked_at IS NULL
          AND (t.expires_at IS NULL OR t.expires_at > now())
          AND m.status = 'active'
          AND u.status = 'active'`,
      [tokenHash]
    );
    if (result.rowCount === 0) {
      return errorReply(reply, 401, "UNAUTHENTICATED",
        "The token is invalid, expired, or no longer authorized.", request.id);
    }
    request.auth = {
      userId: result.rows[0].user_id,
      organizationId: result.rows[0].organization_id,
      permissions: new Set(result.rows.map((row) => row.permission_key))
    };
  });

  app.addHook("preHandler", async (request, reply) => {
    if (request.url.startsWith("/health/")) return;
    if (!request.auth?.permissions.has("inventory:read")) {
      return errorReply(reply, 403, "FORBIDDEN",
        "The current principal cannot read camera inventory.", request.id);
    }
  });

  app.get("/api/v1/session", async (request) => ({ data: {
    user_id: request.auth.userId,
    organization_id: request.auth.organizationId,
    permissions: [...request.auth.permissions]
  }, meta: { request_id: request.id } }));

  app.get("/api/v1/countries", async (request, reply) => {
    const limit = parseLimit(request.query?.limit, 100, 100);
    const cursor = decodeCursor(request.query?.cursor);
    const status = request.query?.status;
    if (!limit || (request.query?.cursor && !cursor) ||
        (status !== undefined && !["active", "inactive"].includes(status))) {
      return errorReply(reply, 400, "VALIDATION_ERROR", "Invalid limit, cursor, or status.", request.id);
    }
    const result = await pool.query(
      `SELECT c.id, c.numeric_code, c.name_en, c.display_names, c.status
         FROM countries c
        WHERE ($1::text IS NULL OR c.status = $1)
          AND ($2::text IS NULL OR c.id::text > $2)

        ORDER BY c.id LIMIT $3`,
      [status ?? null, cursor, limit + 1]
    );
    return collectionReply(result.rows, limit, (row) => row.id, request.id);
  });

  app.get("/api/v1/geography", async (request) => {
    const [countries, cities, areas] = await Promise.all([
      pool.query(
        "SELECT id, numeric_code, name_en, display_names, status FROM countries WHERE status = 'active' ORDER BY id"
      ),
      pool.query(
        `SELECT ci.id, ci.country_id, co.name_en AS country_name_en,
                co.display_names AS country_display_names, ci.name_en, ci.display_names,
                ci.latitude, ci.longitude, ci.status,
                COUNT(ca.id)::int AS camera_count,
                COUNT(ca.id) FILTER (WHERE ca.operational_status = 'active')::int AS active_count,
                COUNT(ca.id) FILTER (WHERE ca.operational_status = 'inactive')::int AS inactive_count,
                COUNT(ca.id) FILTER (WHERE ca.operational_status = 'maintenance')::int AS maintenance_count,
                COUNT(ca.id) FILTER (WHERE ca.operational_status = 'active' AND ca.connectivity_status = 'online')::int AS online_count,
                COUNT(ca.id) FILTER (WHERE ca.operational_status = 'active' AND ca.connectivity_status = 'offline')::int AS offline_count,
                COUNT(ca.id) FILTER (WHERE ca.operational_status = 'active' AND ca.connectivity_status = 'unknown')::int AS unknown_count
           FROM cities ci
           JOIN countries co ON co.id = ci.country_id AND co.status = 'active'
           LEFT JOIN cameras ca ON ca.city_id = ci.id AND ca.organization_id = $1
          WHERE ci.status = 'active'
          GROUP BY ci.id, co.id
          ORDER BY ci.country_id, ci.name_en`,
        [request.auth.organizationId]
      ),
      pool.query(
        "SELECT id, city_id, category, name_en, display_names, status FROM areas WHERE status = 'active' ORDER BY city_id, id"
      )
    ]);
    return { data: { countries: countries.rows, cities: cities.rows, areas: areas.rows },
      meta: { request_id: request.id } };
  });

  app.get("/api/v1/countries/:countryId/cities", async (request, reply) => {
    const { countryId } = request.params;
    if (!/^[A-Z]{2}$/.test(countryId)) {
      return errorReply(reply, 400, "VALIDATION_ERROR", "countryId must be an ISO alpha-2 code.", request.id);
    }
    const limit = parseLimit(request.query?.limit, 100, 100);
    const cursor = decodeCursor(request.query?.cursor);
    const status = request.query?.status;
    if (!limit || (request.query?.cursor && !cursor) ||
        (status !== undefined && !["active", "inactive"].includes(status))) {
      return errorReply(reply, 400, "VALIDATION_ERROR", "Invalid pagination or status filter.", request.id);
    }
    const result = await pool.query(
      `SELECT ci.id, ci.country_id, ci.name_en, ci.display_names,
              ci.latitude, ci.longitude, ci.status,
              COUNT(ca.id)::int AS camera_count,
              COUNT(ca.id) FILTER (WHERE ca.operational_status = 'active')::int AS active_count,
              COUNT(ca.id) FILTER (WHERE ca.operational_status = 'inactive')::int AS inactive_count,
              COUNT(ca.id) FILTER (WHERE ca.operational_status = 'maintenance')::int AS maintenance_count,
              COUNT(ca.id) FILTER (WHERE ca.operational_status = 'active' AND ca.connectivity_status = 'online')::int AS online_count,
              COUNT(ca.id) FILTER (WHERE ca.operational_status = 'active' AND ca.connectivity_status = 'offline')::int AS offline_count,
              COUNT(ca.id) FILTER (WHERE ca.operational_status = 'active' AND ca.connectivity_status = 'unknown')::int AS unknown_count
         FROM cities ci
         LEFT JOIN cameras ca
           ON ca.city_id = ci.id AND ca.organization_id = $3
        WHERE ci.country_id = $1
          AND ($2::text IS NULL OR ci.status = $2)
          AND ($4::text IS NULL OR ci.id > $4)
        GROUP BY ci.id
        ORDER BY ci.id LIMIT $5`,
      [countryId, status ?? null, request.auth.organizationId, cursor, limit + 1]
    );
    return collectionReply(result.rows, limit, (row) => row.id, request.id);
  });

  app.get("/api/v1/cities/:cityId/areas", async (request, reply) => {
    if (!CITY_ID_PATTERN.test(request.params.cityId)) {
      return errorReply(reply, 400, "VALIDATION_ERROR", "cityId is invalid.", request.id);
    }
    const limit = parseLimit(request.query?.limit, 100, 100);
    const cursor = decodeCursor(request.query?.cursor);
    if (!limit || (request.query?.cursor && !cursor)) {
      return errorReply(reply, 400, "VALIDATION_ERROR", "Invalid pagination.", request.id);
    }
    const result = await pool.query(
      `SELECT a.id, a.city_id, a.category, a.name_en, a.display_names, a.status
         FROM areas a
        WHERE a.city_id = $1 AND a.status = 'active'
          AND a.id::text > COALESCE($2, '')
        ORDER BY a.id LIMIT $3`,
      [request.params.cityId, cursor, limit + 1]
    );
    return collectionReply(result.rows, limit, (row) => row.id, request.id);
  });

  app.get("/api/v1/cities/:cityId/cameras", async (request, reply) => {
    if (!CITY_ID_PATTERN.test(request.params.cityId)) {
      return errorReply(reply, 400, "VALIDATION_ERROR", "cityId is invalid.", request.id);
    }
    const limit = parseLimit(request.query?.limit, 50, 100);
    const cursor = decodeCursor(request.query?.cursor);
    const { operational_status: requestedOperationalStatus, connectivity_status: connectivityStatus, area_id: areaId } = request.query || {};
    const operationalStatus = requestedOperationalStatus ?? "active";
    if (!limit || (request.query?.cursor && !cursor) ||
        !["active", "inactive", "maintenance"].includes(operationalStatus) ||
        (connectivityStatus && !["online", "offline", "unknown"].includes(connectivityStatus)) ||
        (areaId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(areaId))) {
      return errorReply(reply, 400, "VALIDATION_ERROR", "Invalid camera filter or pagination.", request.id);
    }
    const result = await pool.query(
      `SELECT ca.id, ca.city_id, ca.area_id, ca.name_en, ca.display_names,
              ca.latitude, ca.longitude, ca.operational_status,
              ca.connectivity_status, ca.source_type, ca.updated_at
         FROM cameras ca
        WHERE ca.city_id = $1 AND ca.organization_id = $2
          AND ($3::text IS NULL OR ca.operational_status = $3)
          AND ($4::text IS NULL OR ca.connectivity_status = $4)
          AND ($5::uuid IS NULL OR ca.area_id = $5)
          AND ca.id::text > COALESCE($6, '')
        ORDER BY ca.id LIMIT $7`,
      [request.params.cityId, request.auth.organizationId, operationalStatus ?? null,
       connectivityStatus ?? null, areaId ?? null, cursor, limit + 1]
    );
    const rows = result.rows.map((row) => {
      if (request.auth.permissions.has("inventory:read:location")) return row;
      const { latitude, longitude, ...safeRow } = row;
      return safeRow;
    });
    return collectionReply(rows, limit, (row) => row.id, request.id);
  });

  app.get("/api/v1/cameras", async (request, reply) => {
    const limit = parseLimit(request.query?.limit, 100, 100);
    const cursor = decodeCursor(request.query?.cursor);
    const operationalStatus = request.query?.operational_status ?? "active";
    if (!limit || (request.query?.cursor && !cursor) ||
        !["active", "inactive", "maintenance"].includes(operationalStatus)) {
      return errorReply(reply, 400, "VALIDATION_ERROR", "Invalid camera status or pagination.", request.id);
    }
    const result = await pool.query(
      `SELECT ca.id, ca.city_id, ca.area_id, ca.name_en, ca.display_names,
              ca.latitude, ca.longitude, ca.operational_status,
              ca.connectivity_status, ca.source_type, ca.updated_at
         FROM cameras ca
        WHERE ca.organization_id = $1
          AND ca.operational_status = $2
          AND ca.id::text > COALESCE($3, '')
        ORDER BY ca.id LIMIT $4`,
      [request.auth.organizationId, operationalStatus, cursor, limit + 1]
    );
    const rows = result.rows.map((row) => {
      if (request.auth.permissions.has("inventory:read:location")) return row;
      const { latitude, longitude, ...safeRow } = row;
      return safeRow;
    });
    return collectionReply(rows, limit, (row) => row.id, request.id);
  });

  app.get("/api/v1/cameras/:cameraId", async (request, reply) => {
    if (!UUID_PATTERN.test(request.params.cameraId)) {
      return errorReply(reply, 400, "VALIDATION_ERROR", "cameraId must be a UUID.", request.id);
    }
    const result = await pool.query(
      `SELECT ca.id, ca.city_id, ca.area_id, ca.name_en, ca.display_names,
              ca.latitude, ca.longitude, ca.operational_status,
              ca.connectivity_status, ca.source_type, ca.updated_at
         FROM cameras ca
        WHERE ca.id = $1 AND ca.organization_id = $2`,
      [request.params.cameraId, request.auth.organizationId]
    );
    if (!result.rowCount) {
      return errorReply(reply, 404, "CAMERA_NOT_FOUND",
        "The requested camera does not exist or is unavailable.", request.id);
    }
    const camera = result.rows[0];
    if (!request.auth.permissions.has("inventory:read:location")) {
      delete camera.latitude;
      delete camera.longitude;
    }
    return { data: camera, meta: { request_id: request.id } };
  });

  registerInventoryWriteRoutes(app, pool);
  await app.ready();
  return app;
}

function collectionReply(rows, limit, getId, requestId) {
  const hasMore = rows.length > limit;
  const data = hasMore ? rows.slice(0, limit) : rows;
  return {
    data,
    page: { limit, next_cursor: hasMore ? encodeCursor(getId(data[data.length - 1])) : null },
    meta: { request_id: requestId }
  };
}
