# Pacawo 0.3.0 â€” Release Readiness

Generated: 2026-12-21
Branch: `develop`
Repository: `Parsel-Official/pacawo-parsel-camera-world`

## Build artifacts

| Artifact | Size | SHA-256 |
|---|---:|---|
| `Pacawo-0.3.0-x64.exe` | 129.70 MiB | `770E913FE8EB5A3332CE787312C9C9F8DB1B7C9C9DE824EA0D0F45B3680DD456` |
| `Pacawo-0.3.0-Portable-x64.exe` | 113.24 MiB | `318E7DB663A90B54FEC54A414A0AFB7B7938697CCBFAEE880E411703B9A7707E` |

Artifacts are in `release/`. The packaged Electron executable was verified as x64 (PE machine `0x8664`). The Windows package smoke test verified both distributables have valid PE headers and that required ASAR assets are present.

## Verification completed

- Root `npm run check`: passed (JavaScript syntax, application smoke tests, Electron packaging tests, including the secure backend IPC bridge assertions).
- Backend `npm run check`: passed (11 tests, including PostgreSQL integration against the local database).
- Root and backend `npm audit --audit-level=high`: 0 vulnerabilities reported in both dependency graphs.
- Backend migration ran successfully and was verified idempotent; local `/health/live`, `/health/ready`, and authenticated country API returned success.
- The packaged Windows executable connected to the local API through the preload/main IPC bridge. The UI reported `API CONNECTED`; the local inventory returned 0 countries, 0 cities, 0 areas, and 0 cameras, with no demo records mixed into the backend view.
- Packaged runtime was verified with the asynchronous Electron safeStorage APIs; no deprecated synchronous safeStorage calls remain.
- ASAR integrity was checked against its exact header/payload length. The package contains the main/preload bridge and UI, but no backend directory or local development token.
- The saved desktop connection file contains an encrypted token field; the raw development token was not present in the file. Electron secureStorage successfully decrypted the saved credential to validate the connection.
- `git diff --check`: passed; Git emitted only LF-to-CRLF normalization warnings.
- `tests/windows-package-smoke.ps1`: passed for Installer, Portable, and required ASAR assets.
- ASAR review: required runtime assets are present; project-root docs/tests and obvious secret-like filenames are absent.
- Renderer camera-row construction now uses DOM nodes and `textContent` for camera names and metadata, preventing user-entered labels from being interpreted as HTML. A regression assertion was added.
- Automatic update publishing is explicitly disabled until a signed update channel is deliberately configured. The final packaged app has no `resources/app-update.yml`.

## Release limitations / outstanding work

1. **Code signing:** no Windows signing certificate is configured. Installer, uninstaller, and Portable are unsigned. Treat these as test/review builds, not a fully trusted public release.
2. **Application icon and package metadata:** electron-builder still reports the default Electron icon and missing package author metadata.
3. **Backend:** an independent Fastify/PostgreSQL baseline now exists with a real local database, versioned migrations, organization-scoped read endpoints, bearer-token authentication, role checks, coordinate-level permission filtering, rate limiting, and passing PostgreSQL integration tests. It is not deployed and has no production identity/token lifecycle or persistent audit service. Electron now connects through a narrow main/preload IPC bridge with OS-encrypted token storage; the local database is empty and no live stream is connected. `camera-data-api-contract.md` remains a draft contract.
4. **Camera feeds:** camera preview and multi-view remain simulated. No live camera stream is connected.
5. **Data provenance:** sample camera locations and statuses are illustrative/local metadata, not a verified operational inventory.
6. **Visual acceptance:** static tests pass, but a screenshot-based review across supported window sizes has not been completed in this verification run.
7. **Update delivery:** auto-update is intentionally disabled. Do not enable it until a controlled feed, signed update manifests, and Windows code-signing verification are configured.

## Repository state

Changes remain uncommitted on `develop`. No push or merge to `main` was performed.
