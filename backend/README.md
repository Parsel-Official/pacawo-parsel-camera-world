# Pacawo Backend (local development)

The API is an independent service. It is not bundled into the Electron installer. The desktop app can connect to it through the secured Electron main/preload IPC bridge; see ../docs/desktop-backend-integration.md for desktop setup.

## Requirements

- Node.js 22.12+
- Docker Desktop with the Linux container engine running
- PostgreSQL 16 (provided by the local Compose file)

## Start PostgreSQL

From this directory:

```powershell
Copy-Item .env.example .env
# Change POSTGRES_PASSWORD and keep DATABASE_URL in sync.
docker compose --env-file .env -f compose.yaml up -d --wait
npm install
npm run migrate
npm run seed:geography
npm run bootstrap:dev
npm run dev
```

PostgreSQL is bound to 127.0.0.1 only. The Compose volume persists local development data. Never reuse the sample password outside an isolated local machine.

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
- `PATCH /api/v1/cameras/:cameraId` updates allowed metadata and status fields.
- `DELETE /api/v1/cameras/:cameraId` performs soft deactivation, not physical deletion.

Writes validate city/area relationships and coordinate pairs, execute transactionally, and append
actor- and request-scoped before/after audit events. Creation does not automatically mark a record
as verified. The API does not accept demo records through the managed-write route.

The Electron main/preload bridge and permission-gated INVENTORY ADMIN panel expose these operations. The API re-checks authorization on every write.
