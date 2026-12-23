# Pacawo 0.3.0 - Release Readiness

Generated: 2026-12-23
Branch: `develop`
Repository: `Parsel-Official/pacawo-parsel-camera-world`

## Build artifacts

| Artifact | Size | SHA-256 |
|---|---:|---|
| `Pacawo-0.3.0-x64.exe` | 163.62 MiB | `DBAE0CC3B77944C78817A079463B15345FC264A47B4CB757F9C960856EF3EEDD` |
| `Pacawo-0.3.0-Portable-x64.exe` | 168.36 MiB | `F209B02A65A22222CA776839B98AC2DC3F5A1AA0822C5D9F26DCF01247BAC9B0` |

These packages were freshly rebuilt on 2026-12-23 after the public nature-camera player integration. The installer and portable launchers, the packaged x64 application executable, all 7 required ASAR assets, and the Windows package smoke checks passed. The local geography/backend service is not bundled into the desktop executable.

## Verification completed

- Root `npm run check`: passed (application smoke tests and Electron packaging/IPC assertions).
- Fresh Windows x64 Installer and Portable builds completed after the public partner stream integration; `tests/windows-package-smoke.ps1` verified both executable packages, the packaged x64 application binary, and all 7 required ASAR assets.
- Backend `npm run check`: passed (22 unit and production-configuration tests).
- Backend `npm run test:integration`: passed (PostgreSQL-backed organization isolation, hierarchy, status, and permission checks).
- Migrations 001-005 and the idempotent geography seed completed successfully. Migration 005 enforces organization-scoped case-insensitive source-reference uniqueness. PostgreSQL contains 174 countries/territories, 195 cities, and 8 named places; no organization camera records were seeded. Oyster Bay and Gloucester Point were added as public-feed map reference cities.
- PostgreSQL restart test passed: the named volume retained all geography records and the API readiness endpoint returned HTTP 200 after the database restarted.
- The local API returned HTTP 200 for liveness and readiness; the geography seed includes 174 countries and 195 cities. Organization camera counts remain zero; the two public nature feeds are a separate client-side partner catalog.
- Atomic bulk camera import (1-100 records), source-reference uniqueness, duplicate rejection, and rollback-on-invalid-row passed PostgreSQL integration testing. The local inventory remains empty after test cleanup. The inventory admin panel now offers a blank CSV template and confirmed import flow. The API background start/stop helpers were tested. The API is running on 127.0.0.1:4317. The local geography seed now contains 174 countries, 195 cities, and 8 named places. Organization inventory remains empty; the two public partner feeds are rendered from a separate client-side catalog. Screenshot-based visual acceptance of the full navigation journey remains pending.
- Full root `npm audit --audit-level=high`: passed with 0 vulnerabilities. Electron Builder's vulnerable transitive `plist` 3.1.0 dependency was overridden with patched `plist` 5.0.1. A deterministic postinstall compatibility shim restores the default-import interface expected by the upstream ESM packages; a dedicated regression test verifies the API, and the Windows Installer/Portable builds passed with the patched dependency.
- Packaged runtime was previously verified with asynchronous Electron safeStorage APIs; no deprecated synchronous safeStorage calls remain.
- ASAR integrity and required runtime assets were checked. The desktop package does not contain the backend directory or local development token.
- `tests/windows-package-smoke.ps1` passed for the fresh Installer, Portable, x64 application executable, and all 7 required ASAR assets.
- Automatic update publishing remains disabled until a signed update channel is deliberately configured. The verified package has no `resources/app-update.yml`.

## Release limitations / outstanding work

1. **Code signing:** no Windows signing certificate is configured. Installer, uninstaller, and Portable are unsigned. Treat these as test/review builds, not a fully trusted public release.
2. **Application icon and package metadata:** electron-builder still reports the default Electron icon and missing package author metadata.
3. **Backend deployment:** the local Fastify/PostgreSQL stack has persistent reference geography, organization-scoped inventory CRUD and atomic bulk import, source-reference uniqueness, audit persistence, bearer-token authentication, role checks, coordinate-level permission filtering, rate limiting, and passing unit/integration tests. A production Dockerfile and single-host Compose profile are now built and smoke-tested locally, with private PostgreSQL networking, loopback API publishing, non-root/read-only API runtime, health checks, migrations, geography seed, and deployment documentation. It is not yet deployed to a public host. Production identity/token lifecycle, off-host backup/restore drills, monitoring, TLS endpoint, and an approved hosting target remain outstanding.
4. **Desktop integration acceptance:** backend connection and inventory synchronization are confirmed by the desktop terminal output. Complete screenshot-based review of country/city/area navigation, city-scoped camera lists, and the zero-camera empty state at supported window sizes.
5. **Camera feeds:** two public wildlife feeds (PSEG Long Island Osprey Cam and VIMS OspreyCam) are wired through their official YouTube privacy-enhanced embed players. Pacawo does not monitor provider availability; customer/organization-owned RTSP/HLS/WebRTC feeds remain unconfigured.
6. **Data provenance:** no organization-owned operational camera inventory is seeded. Public nature feed provenance, embed references, and approximate map precision are documented in `docs/public-camera-sources.md`. Any customer camera records must come from authorized, verified sources; illustrative data must be labelled clearly.
7. **Visual acceptance:** screenshot-based review across supported window sizes has not been completed in this verification run.

## Repository state

The geography, persistent backend runtime, inventory empty-state, atomic bulk-import, and public partner nature-stream pilot milestones are tracked on develop. This release candidate includes the official YouTube embed players, separate public-feed catalog, source provenance documentation, regression coverage, and freshly rebuilt Windows packages. No push or merge to main was performed.
