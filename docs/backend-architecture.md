# Pacawo Backend Architecture Decision Record

Status: local implementation, persistence, and a single-host production deployment profile verified; public hosting and production identity remain outstanding.
Date: 2026-12-22

## Decision

Create an independently deployable Node.js 24 service using Fastify 5 and PostgreSQL. Keep the backend outside the Electron renderer and outside the desktop package. Use a versioned REST API under `/api/v1`.

This matches the existing API contract and the repository's Node.js runtime. The backend has its own package manifest and lockfile so server dependencies do not inflate the Windows desktop package.

## Trust boundaries

- Electron renderer remains untrusted and has no Node integration.
- Electron main/preload is the only approved bridge to remote API capabilities; the desktop uses a narrow IPC allow-list for status, connect, sync, and disconnect.
- The API is authoritative for organization scope and inventory permissions.
- PostgreSQL is private infrastructure and must not be exposed to desktop clients.
- API bearer tokens are stored only as SHA-256 hashes in PostgreSQL. Raw tokens must be shown only at provisioning time and never logged.
- Camera connection credentials and stream URLs are deliberately absent from the inventory API and schema.
- Liveness is public; readiness verifies PostgreSQL. Inventory routes require an active user, active organization membership, a non-expired/non-revoked token, and the `inventory:read` permission.

## Data model baseline

The migrations define organizations, users, memberships, roles, permissions, hashed API tokens, countries, cities, areas, and organization-scoped cameras. Camera operational state and connectivity state are separate. Composite foreign keys prevent assigning a camera to an area in another city. Geographic coordinates are range checked. Precise camera coordinates require a separate permission granted to operators and administrators, not inventory readers or auditors. Provenance fields distinguish demo, managed, and partner records.

## API baseline

- `GET /health/live`
- `GET /health/ready`
- `GET /api/v1/countries`
- `GET /api/v1/geography` (global reference hierarchy and organization-scoped city camera counts)
- `GET /api/v1/cameras` (organization-scoped, paginated inventory)
- `GET /api/v1/countries/:countryId/cities`
- `GET /api/v1/cities/:cityId/areas`
- `GET /api/v1/cities/:cityId/cameras`
- `GET /api/v1/cameras/:cameraId`
- `POST /api/v1/cameras/bulk` (atomic, permission-gated import of up to 100 records)

Inventory reads and writes are organization-scoped and parameterized. Cursor pagination is bounded. The development-only bootstrap provisions a local administrator and rotates a 30-day token. Managed camera metadata create/update/soft-deactivation, atomic bulk import (up to 100 records), organization-scoped unique source references, and audit event persistence are implemented. Production token lifecycle, external identity integration, and stream-session brokering remain out of scope.

## Local development

A local PostgreSQL 16 container is configured in `backend/compose.yaml` with a named persistent volume and loopback-only port binding. Migrations 001-005 and the idempotent reference-geography seed were applied. The database contains 174 countries/territories, 197 cities, and 12 named places; no camera inventory is seeded. PostgreSQL was restarted and returned healthy with the seeded records intact. The API is managed by `backend/scripts/start-api.ps1` and `stop-api.ps1`; liveness/readiness and authenticated geography requests were verified. Root smoke/Electron tests, 22 backend unit tests, and the PostgreSQL integration test passed, including atomic multi-record import, rollback, duplicate-reference rejection, and audit persistence. Repeatable setup instructions are in `backend/README.md`.

Do not put production secrets in the repository. The backend environment file is ignored by Git.

## Release and deployment

The API is not bundled into the Windows installer or portable executable. The desktop connects through Electron main/preload IPC; bearer tokens are encrypted with OS-backed safeStorage and API requests remain outside the renderer. The local reference geography is populated, while organization camera inventories remain empty until authorized metadata is entered. The local API and database bind only to loopback and are not a public deployment. A separate Docker Compose production profile now provides a private PostgreSQL network, loopback-published API, non-root read-only API container, health checks, migration/seed workflow, and deployment runbook. Public deployment still requires a selected host/domain/TLS endpoint, production token issuance/revocation, tested off-host backups and restore, monitoring, and a shared rate-limit store for multiple API instances.

## Explicit non-goals

This baseline does not discover public cameras, bypass access controls, connect to third-party cameras, or claim live video capability. Real inventory must be imported only from an authorized and verified source.
