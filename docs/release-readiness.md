# Pacawo 0.3.0 - Release Readiness

Generated: 2026-12-23
Branch: `develop`
Repository: `Parsel-Official/pacawo-parsel-camera-world`

## Build artifacts

| Artifact | Size | SHA-256 |
|---|---:|---|
| `Pacawo-0.3.0-x64.exe` | 163.62 MiB | `4F76EB9570EC2F3E7132976546B8941B7D59CDEC68060E01A5011165659B21DC` |
| `Pacawo-0.3.0-Portable-x64.exe` | 168.36 MiB | `CBA643F30A9A38C02A9DA8A7F1CF261A4E404CD07F110F76C2450A249D84EA30` |

These Installer and Portable artifacts predate the current six-city-camera metadata expansion and do not contain the latest app.js/CSP changes. Their hashes are retained for reference only. The previous packages passed the Windows smoke script, but the current-source rebuild was blocked when electron-builder could not remove release/win-unpacked because the directory was locked (EBUSY). A fresh package build and smoke test are still required. The local geography/backend service is not bundled into the desktop executable.

## Verification completed

- Root `npm run check`: passed (application smoke tests and Electron packaging/IPC assertions).
- Fresh Windows x64 Installer and Portable artifacts were regenerated; local `tests/windows-package-smoke.ps1` is currently blocked because the unpacked Pacawo.exe was not produced. Await the GitHub Windows build and package smoke job.
- Backend `npm run check`: passed (22 unit and production-configuration tests).
- Backend `npm run test:integration`: passed (PostgreSQL-backed organization isolation, hierarchy, status, and permission checks).
- Migrations 001-005 and the idempotent geography seed completed successfully. Migration 005 enforces organization-scoped case-insensitive source-reference uniqueness. PostgreSQL contains 174 countries/territories, 198 cities, and 12 named places; no organization camera records were seeded. Oyster Bay, Gloucester Point, Solitaire, and Okaukuejo are public-feed map reference cities.
- PostgreSQL restart test passed: the named volume retained all geography records and the API readiness endpoint returned HTTP 200 after the database restarted.
- The local API returned HTTP 200 for liveness and readiness; the geography seed includes 174 countries, 198 cities, and 12 named places. Organization camera counts remain zero; the four public nature feeds are a separate client-side partner catalog.
- Atomic bulk camera import (1-100 records), source-reference uniqueness, duplicate rejection, and rollback-on-invalid-row passed PostgreSQL integration testing. The local inventory remains empty after test cleanup. The inventory admin panel now offers a blank CSV template and confirmed import flow. The API background start/stop helpers were tested. The API is running on 127.0.0.1:4317. The local geography seed now contains 174 countries, 198 cities, and 12 named places. Organization inventory remains empty; the four public partner feeds are rendered from a separate client-side catalog. Screenshot-based visual acceptance of the full navigation journey remains pending.
- Full root `npm audit --audit-level=high`: passed with 0 vulnerabilities. Electron Builder's vulnerable transitive `plist` 3.1.0 dependency was overridden with patched `plist` 5.0.1. A deterministic postinstall compatibility shim restores the default-import interface expected by the upstream ESM packages; a dedicated regression test verifies the API, and the Windows Installer/Portable builds passed with the patched dependency.
- Packaged runtime was previously verified with asynchronous Electron safeStorage APIs; no deprecated synchronous safeStorage calls remain.
- ASAR integrity and required runtime assets were checked. The desktop package does not contain the backend directory or local development token.
- The previous Windows package passed its installer/portable/ASAR smoke gate. The newly regenerated local artifacts did not pass the same check in this run because the unpacked Pacawo.exe was not emitted; treat current artifacts as unverified until the GitHub Windows job completes.
- Automatic update publishing remains disabled until a signed update channel is deliberately configured. The verified package has no `resources/app-update.yml`.

## Release limitations / outstanding work

1. **Code signing:** no Windows signing certificate is configured. Installer, uninstaller, and Portable are unsigned. Treat these as test/review builds, not a fully trusted public release.
2. **Application icon and package metadata:** electron-builder still reports the default Electron icon and missing package author metadata.
3. **Backend deployment:** the local Fastify/PostgreSQL stack has persistent reference geography, organization-scoped inventory CRUD and atomic bulk import, source-reference uniqueness, audit persistence, bearer-token authentication, role checks, coordinate-level permission filtering, rate limiting, and passing unit/integration tests. A production Dockerfile and single-host Compose profile are now built and smoke-tested locally, with private PostgreSQL networking, loopback API publishing, non-root/read-only API runtime, health checks, migrations, geography seed, and deployment documentation. It is not yet deployed to a public host. Production identity/token lifecycle, off-host backup/restore drills, monitoring, TLS endpoint, and an approved hosting target remain outstanding.
4. **Desktop integration acceptance:** backend connection and inventory synchronization are confirmed by the desktop terminal output. Complete screenshot-based review of country/city/area navigation, city-scoped camera lists, and the zero-camera empty state at supported window sizes.
5. **Camera feeds:** five Smithsonian wildlife feeds use direct operator HLS. Six additional city-view records (Times Square, Brooklyn Bridge, World Trade Center, Temple Bar, Abbey Road, Copacabana) are mapped but their EarthCam player embedding is disabled until written permission specifically authorizes framing/embedding in Pacawo.
6. **Data provenance:** no organization-owned operational camera inventory is seeded. Public nature feed provenance, embed references, and approximate map precision are documented in `docs/public-camera-sources.md`. Any customer camera records must come from authorized, verified sources; illustrative data must be labelled clearly.
7. **Visual acceptance:** screenshot-based review across supported window sizes has not been completed in this verification run.

## Repository state

The geography, persistent backend runtime, inventory empty-state, atomic bulk-import, and public partner nature-stream pilot milestones are tracked on develop. The current source includes five direct-HLS nature feeds and four city-camera candidate records with authorization-gated provider-page playback. The listed Windows artifacts are stale relative to this source and must be rebuilt. No push or merge to main was performed.
