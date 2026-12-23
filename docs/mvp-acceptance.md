# Pacawo MVP Acceptance Gate

Updated: 2026-12-23
Repository: `Parsel-Official/pacawo-parsel-camera-world`
Target branch: `develop`

## MVP scope

The first MVP is a controlled, single-organization camera operations desktop client. It must provide a reliable global geography workflow, authenticated camera metadata inventory, safe empty states, and a verified Windows x64 package. It must never represent metadata or simulated previews as live video.

## Acceptance matrix

| Area | Acceptance condition | Current state |
|---|---|---|
| Desktop application | Electron app starts and renders the map shell | Implemented; final visual acceptance pending |
| Geography | Country → City → Area/Place hierarchy, with city-scoped inventory | Implemented; screenshot acceptance pending |
| Camera inventory | Authenticated organization-scoped CRUD, soft deactivation, permissions and audit | Implemented and covered by backend tests |
| Bulk onboarding | Blank CSV template, preview, validation, atomic import (up to 100 records) | Implemented; integration-tested previously |
| Data integrity | No synthetic camera records; failed sync clears stale organization inventory | Implemented; desktop smoke tests passed |
| Connection security | Main-process token handling, OS-backed secure storage, allow-listed IPC, HTTPS for remote APIs | Implemented; local development flow only |
| Windows distribution | Fresh Installer and Portable builds; packaged application binary is x64; ASAR assets verified | Passed 2026-12-23; Installer, Portable, x64 executable, and 7 ASAR assets verified |
| Production service | Public HTTPS endpoint, production identity/token lifecycle, backup/restore and monitoring | Not deployed |
| Live video | At least one authorized source ingested and rendered in a real camera tile | Not implemented; no source supplied |
| Visual acceptance | Review country/city/area journey and empty state at supported resolutions | Pending |

## Release gates

### Internal desktop MVP

May be accepted for internal product review after:
- Root and backend tests pass.
- Dependency audit reports no High vulnerabilities.
- Fresh Installer and Portable artifacts pass package smoke checks.
- The packaged executable is verified as x64 and contains required ASAR assets.
- Desktop UI is reviewed at supported resolutions.
- Empty inventory and offline API states are visibly clear and contain no fabricated camera or network telemetry.

### Controlled field pilot

Requires all internal desktop MVP gates plus:
- A production API host behind HTTPS.
- Production identity and token issuance/revocation (not the development bootstrap token).
- Backup and restore verification, monitoring, and an operational owner.
- At least one camera feed the organization is authorized to access, with a verified stream path and playback validation.
- Explicit acceptance of the camera's provenance, access permissions, and data handling.

## Integrity constraints

- Camera count remains zero until verified camera metadata is imported by an authorized operator.
- A registered camera point is not proof of connectivity or video availability.
- Simulated preview must remain explicitly labelled as simulated.
- Never scrape, invent, or bundle public camera streams without authorization.
- Never publish development credentials or local secrets.

## Current release decision

The repository has substantial MVP functionality, but the product is **not yet a field-ready camera-monitoring MVP**. The blocking external inputs are production hosting/identity and an authorized live camera feed. Visual acceptance and a fresh Windows package verification must also be completed before declaring the internal desktop MVP accepted.
