# Pacawo Backend (local development)

The API is an independent service. It is not bundled into the Electron installer. The desktop app can connect to it through the secured Electron main/preload IPC bridge; see ../docs/desktop-backend-integration.md for desktop setup.

## Requirements

- Node.js 22.12+
- Docker Desktop with the Linux container engine running
- PostgreSQL 16 (provided by the local Compose file)

## Start database and API

From this directory, on first setup:

```powershell
Copy-Item .env.example .env
# Replace POSTGRES_PASSWORD with a long random URL-safe value.
# Keep DATABASE_URL in sync with the same password.
docker compose --env-file .env -f compose.yaml up -d postgres --wait
npm install
npm run migrate
npm run seed:geography
# Run only if the local admin token is missing or invalid; this rotates the token.
npm run bootstrap:dev
# Start PostgreSQL and launch the API in the background.
.\scripts\start-api.ps1
```

PostgreSQL runs as a restartable Compose service with a named persistent volume. Its host port is bound to 127.0.0.1 only. The API runs as a Node.js process on the host and connects to PostgreSQL through 127.0.0.1:5432; its HTTP port is also loopback-only. The `.env` file and local admin token are ignored by Git. Never keep the sample password for a persistent installation.

Useful operations:

```powershell
# Check service state and health
docker compose --env-file .env -f compose.yaml ps
# Start PostgreSQL without deleting its persistent data
docker compose --env-file .env -f compose.yaml up -d postgres
# Stop PostgreSQL without deleting its persistent data
docker compose --env-file .env -f compose.yaml stop postgres
# Start the API in the background
.\scripts\start-api.ps1
# Stop only the API process created by the start script
.\scripts\stop-api.ps1
# Run the API in foreground/watch mode for development
npm run dev
```

The `start-api.ps1` helper starts PostgreSQL if needed, launches the API as a hidden background process, and waits for its readiness check. It does not install an automatic Windows sign-in task. Logs and the managed process ID are stored under `%LOCALAPPDATA%\Pacawo`; use `stop-api.ps1` to stop the managed API process.

## Verify

In another terminal:

```powershell
Invoke-RestMethod http://127.0.0.1:4317/health/live
Invoke-RestMethod http://127.0.0.1:4317/health/ready
$token = (Get-Content .local-admin-token -Raw).Trim()
Invoke-RestMethod http://127.0.0.1:4317/api/v1/countries -Headers @{ Authorization = "Bearer $token" }
```

The geography seed is idempotent. It loads the checked-in snapshot of 174 countries/territories represented by the application's world map, 193 capital or curated major cities with coordinates, and 8 named landmark places. It does not create cameras. Country geometry is matched by ISO numeric code rather than translated names. The source snapshot is based on GeoNames country/city data (CC BY 4.0) plus the existing curated Pacawo city catalog; map geometry comes from Natural Earth through `world-atlas`. The Persian names currently cover the existing curated country/city catalog; other entries fall back to English. The city set is a global starter catalog, not an exhaustive gazetteer. Area/place records are intentionally limited to named landmarks already present in the app; add verified local areas as coverage expands.

The development bootstrap creates a local organization and administrator, stores only the token hash in PostgreSQL, and writes the raw 30-day token to the ignored file `.local-admin-token`. Re-running it revokes the previous local token and rotates it. This bootstrap is blocked unless `NODE_ENV=development`.

## Tests

```powershell
npm run check
npm run test:integration
npm audit --audit-level=high
```

The integration test creates temporary organization-scoped records and removes them afterward. No sample camera inventory is seeded by default.

## API surface

- `GET /health/live`
- `GET /health/ready`
- `GET /api/v1/countries`
- `GET /api/v1/geography` (active countries, cities, areas and organization-scoped camera counts)
- `GET /api/v1/cameras` (organization-scoped, paginated camera inventory by operational status)
- `GET /api/v1/countries/:countryId/cities`
- `GET /api/v1/cities/:cityId/areas`
- `GET /api/v1/cities/:cityId/cameras`
- `GET /api/v1/cameras/:cameraId`

All inventory routes require an active bearer token with the `inventory:read` permission. Camera lists default to `operational_status=active`. Precise camera coordinates are returned only when the principal also has `inventory:read:location` (granted to operator and administrator roles by migration 002). Organization scope is enforced by the server, not by client-supplied organization IDs.

## Current limitations

No verified camera inventory, real camera connector, video stream, recording, production identity provider, production deployment, or backup policy is included yet. The desktop inventory-management panel is available to connected principals with the inventory:write permission. The organization camera inventory starts empty; reference geography is seeded separately. Add only camera records from a source the organization is authorized to manage.

## Managed camera writes

The API also exposes organization-scoped metadata management for principals with
`inventory:write`:

- `POST /api/v1/cameras` creates managed/partner camera metadata with required source provenance.
- `POST /api/v1/cameras/bulk` imports 1-100 records atomically; any invalid city/area or duplicate source reference rolls back the entire batch.
- `PATCH /api/v1/cameras/:cameraId` updates allowed metadata and status fields.
- `DELETE /api/v1/cameras/:cameraId` performs soft deactivation, not physical deletion.

Writes validate city/area relationships and coordinate pairs, enforce organization-scoped case-insensitive source-reference uniqueness, execute transactionally, and append
actor- and request-scoped before/after audit events. Creation does not automatically mark a record
as verified. The API does not accept demo records through the managed-write route.

The Electron main/preload bridge and permission-gated INVENTORY ADMIN panel expose these operations. The panel can download a blank CSV template and import up to 100 operator-supplied records after local validation and explicit confirmation; imports are atomic and fully audited. The API re-checks authorization on every write.

## Production deployment profile

A separate single-host Linux Docker Compose profile is provided in `compose.production.yaml`, with a non-root API image, private PostgreSQL network, loopback-only API publishing, health checks, persistent database volume, secret template, and deployment runbook at `../docs/production-deployment.md`. The profile has been built and smoke-tested locally, including migrations 001-005, the idempotent geography seed, and API liveness/readiness. This does not mean a public server, DNS/TLS endpoint, production identity system, or live camera streams have been provisioned.
