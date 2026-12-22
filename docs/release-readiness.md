# Pacawo 0.3.0 - Release Readiness

Generated: 2026-12-22
Branch: `develop`
Repository: `Parsel-Official/pacawo-parsel-camera-world`

## Build artifacts

| Artifact | Size | SHA-256 |
|---|---:|---|
| `Pacawo-0.3.0-x64.exe` | 129.70 MiB | `770E913FE8EB5A3332CE787312C9C9F8DB1B7C9C9DE824EA0D0F45B3680DD456` |
| `Pacawo-0.3.0-Portable-x64.exe` | 113.24 MiB | `318E7DB663A90B54FEC54A414A0AFB7B7938697CCBFAEE880E411703B9A7707E` |

These are the previously verified Windows packages in `release/`. Their x64 PE headers, required ASAR assets, and package smoke checks were verified. The local geography/backend work does not bundle the API or database into the desktop executable.

## Verification completed

- Root `npm run check`: passed (application smoke tests and Electron packaging/IPC assertions).
- Backend `npm run check`: passed (16 unit tests).
- Backend `npm run test:integration`: passed (PostgreSQL-backed organization isolation, hierarchy, status, and permission checks).
- Migrations 001-004 and the idempotent geography seed completed successfully. PostgreSQL contains 174 countries/territories, 193 cities, and 8 named places; no camera records were seeded.
- PostgreSQL restart test passed: the named volume retained all geography records and the API readiness endpoint returned HTTP 200 after the database restarted.
- The local API returned HTTP 200 for liveness, readiness, and authenticated `/api/v1/geography`; Iran ISO numeric code `364` and Tehran were present. All city camera counts remain zero.
- The API background start/stop helpers were tested. The API is currently running on `127.0.0.1:4317`; the desktop UI has not yet been reconnected and visually verified against the populated database in this run.
- Root `npm audit` reports 7 high-severity transitive findings, all resolving through `plist` 3.1.0 in the Electron Builder dependency tree. Current `@electron/osx-sign` and `@electron/universal` releases still constrain `plist` to `^3.x`; `npm audit fix --force` proposes a breaking Electron Builder downgrade to 26.0.9. No forced downgrade or semver-breaking override was applied. Resolve with an upstream-compatible patched dependency or a validated builder upgrade before release.
- Packaged runtime was previously verified with asynchronous Electron safeStorage APIs; no deprecated synchronous safeStorage calls remain.
- ASAR integrity and required runtime assets were checked. The desktop package does not contain the backend directory or local development token.
- `tests/windows-package-smoke.ps1` passed for the previously built Installer, Portable, and required ASAR assets.
- Automatic update publishing remains disabled until a signed update channel is deliberately configured. The verified package has no `resources/app-update.yml`.

## Release limitations / outstanding work

1. **Code signing:** no Windows signing certificate is configured. Installer, uninstaller, and Portable are unsigned. Treat these as test/review builds, not a fully trusted public release.
2. **Application icon and package metadata:** electron-builder still reports the default Electron icon and missing package author metadata.
3. **Backend deployment:** the local Fastify/PostgreSQL stack has persistent reference geography, organization-scoped inventory CRUD, audit persistence, bearer-token authentication, role checks, coordinate-level permission filtering, rate limiting, and passing unit/integration tests. It remains a development-only loopback service, not a production deployment. Production identity/token lifecycle, managed backups/restore, monitoring, TLS hosting, and an approved hosting target remain outstanding.
4. **Desktop integration acceptance:** the UI must still be connected to the populated local API and visually checked for country/city/area hierarchy and zero-camera empty states.
5. **Camera feeds:** camera preview and multi-view remain simulated. No live camera stream is connected.
6. **Data provenance:** no operational camera inventory is seeded. Any future camera records must come from authorized, verified sources; illustrative data must be labelled clearly.
7. **Visual acceptance:** screenshot-based review across supported window sizes has not been completed in this verification run.
8. **Dependency security:** resolve the high-severity findings from the GitHub Actions dependency audit and rerun the audit before release.
9. **Update delivery:** auto-update is intentionally disabled. Do not enable it until a controlled feed, signed update manifests, and Windows code-signing verification are configured.

## Repository state

The geography implementation is committed and pushed on `develop`. Current backend runtime/documentation improvements are pending commit. No push or merge to `main` was performed.
