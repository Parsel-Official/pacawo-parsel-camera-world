import pg from "pg";
import { randomBytes, createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

if (process.env.NODE_ENV !== "development") {
  throw new Error("Development bootstrap is disabled unless NODE_ENV=development.");
}
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");

const organizationName = process.env.BOOTSTRAP_ORG_NAME ?? "Pacawo Local Development";
const email = (process.env.BOOTSTRAP_USER_EMAIL ?? "admin@localhost.invalid").toLowerCase();
const displayName = process.env.BOOTSTRAP_USER_NAME ?? "Local Development Admin";
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("BOOTSTRAP_USER_EMAIL is invalid");

const token = randomBytes(32).toString("base64url");
const tokenHash = createHash("sha256").update(token, "utf8").digest("hex");
const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: true } : false,
  connectionTimeoutMillis: 5000,
  application_name: "pacawo-dev-bootstrap"
});
await client.connect();

try {
  await client.query("BEGIN");
  let organization = await client.query(
    "SELECT id FROM organizations WHERE name = $1 AND status = 'active' ORDER BY created_at LIMIT 1",
    [organizationName]
  );
  const organizationId = organization.rows[0]?.id ??
    (await client.query("INSERT INTO organizations(name) VALUES ($1) RETURNING id", [organizationName])).rows[0].id;

  const user = await client.query(
    `INSERT INTO app_users(email,display_name) VALUES ($1,$2)
     ON CONFLICT (email) DO UPDATE SET display_name = EXCLUDED.display_name, status = 'active'
     RETURNING id`,
    [email, displayName]
  );
  const userId = user.rows[0].id;
  const role = await client.query("SELECT id FROM roles WHERE role_key = 'administrator'");
  if (!role.rowCount) throw new Error("Administrator role is missing; run migrations first.");

  await client.query(
    `INSERT INTO organization_memberships(user_id,organization_id,role_id,status)
     VALUES ($1,$2,$3,'active')
     ON CONFLICT (user_id,organization_id)
     DO UPDATE SET role_id = EXCLUDED.role_id, status = 'active'`,
    [userId, organizationId, role.rows[0].id]
  );
  await client.query(
    "UPDATE api_tokens SET revoked_at = now() WHERE user_id = $1 AND organization_id = $2 AND revoked_at IS NULL",
    [userId, organizationId]
  );
  await client.query(
    "INSERT INTO api_tokens(token_hash,user_id,organization_id,label,expires_at) VALUES ($1,$2,$3,'local-development-admin',now()+interval '30 days')",
    [tokenHash, userId, organizationId]
  );
  await client.query("COMMIT");

  const tokenPath = fileURLToPath(new URL("../.local-admin-token", import.meta.url));
  await writeFile(tokenPath, token + "\n", { encoding: "utf8", mode: 0o600 });
  process.stdout.write("Development administrator provisioned. Token saved to backend/.local-admin-token (30-day expiry).\n");
} catch (error) {
  await client.query("ROLLBACK").catch(() => {});
  throw error;
} finally {
  await client.end();
}
