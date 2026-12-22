# Pacawo Backend Architecture Decision Record

Status: initial implementation baseline; deployment topology remains to be approved.
Date: 2026-12-21

## Decision

Create an independently deployable Node.js 24 service using Fastify 5 and PostgreSQL. Keep the backend outside the Electron renderer and outside the desktop package. Use a versioned REST API under `/api/v1`.

This matches the existing API contract and the repository's Node.js runtime. The backend has its own package manifest and lockfile so server dependencies do not inflate the Windows desktop package.

## Trust boundaries

- Electron renderer remains untrusted and has no Node integration.
- Electron main/preload is the only approved bridge to remote API capabilities; the desktop now uses a narrow IPC allow-list for status, connect, sync, and disconnect.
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
- `GET /api/v1/countries/:countryId/cities`
- `GET /api/v1/cities/:cityId/areas`
- `GET /api/v1/cities/:cityId/cameras`
- `GET /api/v1/cameras/:cameraId`

Read endpoints are organization-scoped and parameterized. Cursor pagination is bounded. A development-only bootstrap provisions a local administrator and rotates a 30-day token; production token lifecycle, mutating inventory endpoints, audit event persistence, and stream-session brokering are not implemented in this baseline.

## Local development

A local PostgreSQL 16 container is configured in `backend/compose.yaml` and was started successfully during implementation. The schema migration, development-only administrator bootstrap, API process, health checks, and PostgreSQL integration suite were verified on the development workstation. Repeatable setup instructions are in `backend/README.md`.

Do not put production secrets in the repository. The backend environment file is ignored by Git.

## Release and deployment

The API is not bundled into the Windows installer or portable executable. The desktop now connects through Electron main/preload IPC; bearer tokens are encrypted with OS-backed safeStorage and API requests remain outside the renderer. The local database is empty, so a successful connection displays an empty organization inventory rather than sample records. A production deployment requires private PostgreSQL networking, TLS, secret management, backups, monitoring, a shared rate-limit store for multiple API instances, production token issuance/revocation workflows, audit persistence, and an approved hosting target.

## Explicit non-goals

This baseline does not discover public cameras, bypass access controls, connect to third-party cameras, or claim live video capability. Real inventory must be imported only from an authorized and verified source.
