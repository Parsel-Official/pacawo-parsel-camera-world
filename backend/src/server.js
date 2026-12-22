import pg from "pg";
import { buildApp } from "./app.js";

const { Pool } = pg;

function readConfig(env) {
  const port = Number(env.PORT ?? 4317);
  const poolMax = Number(env.DB_POOL_MAX ?? 10);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT must be an integer from 1 to 65535");
  if (!Number.isInteger(poolMax) || poolMax < 1 || poolMax > 50) throw new Error("DB_POOL_MAX must be an integer from 1 to 50");
  if (!env.DATABASE_URL) throw new Error("DATABASE_URL is required");
  if (env.DATABASE_SSL !== undefined && !["true", "false"].includes(env.DATABASE_SSL)) {
    throw new Error("DATABASE_SSL must be true or false");
  }
  return {
    host: env.HOST ?? "127.0.0.1",
    port,
    databaseUrl: env.DATABASE_URL,
    ssl: env.DATABASE_SSL === "true" ? { rejectUnauthorized: true } : false,
    poolMax,
    logLevel: env.LOG_LEVEL ?? "info",
    trustProxy: env.TRUST_PROXY?.trim() || false
  };
}

const config = readConfig(process.env);
const pool = new Pool({
  connectionString: config.databaseUrl,
  ssl: config.ssl,
  max: config.poolMax,
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 30000,
  statement_timeout: 10000,
  application_name: "pacawo-api"
});

let app;
try {
  app = await buildApp({ pool, logger: { level: config.logLevel }, trustProxy: config.trustProxy });
  pool.on("error", (error) => app.log.error({ err: error }, "Unexpected PostgreSQL pool error"));
  await app.listen({ host: config.host, port: config.port });
} catch (error) {
  if (app?.log) app.log.error({ err: error }, "Backend startup failed");
  else process.stderr.write("Backend startup failed. Check configuration and database connectivity.\n");
  await app?.close().catch(() => {});
  await pool.end();
  process.exit(1);
}

const shutdown = async (signal) => {
  app.log.info({ signal }, "Shutting down");
  await app.close();
  await pool.end();
  process.exit(0);
};
process.once("SIGINT", () => shutdown("SIGINT"));
process.once("SIGTERM", () => shutdown("SIGTERM"));
