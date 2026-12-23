# Pacawo MVP Acceptance Gate

Updated: 2026-12-23
Repository: `Parsel-Official/pacawo-parsel-camera-world`
Target branch: `develop`
Public feed provenance: [`docs/public-camera-sources.md`](public-camera-sources.md)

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
| Public partner nature feeds | Official provider embeds in a separate catalog; never merged into organization inventory | 4 official operator YouTube players wired (PSEG Long Island, VIMS, and two Gondwana NamibiaCam waterholes); all are integrated into Country → City → Area/Place navigation; provider status is not monitored; packaged playback verification pending |
| Organization live video | At least one organization-authorized RTSP/HLS/WebRTC source ingested and rendered in a real camera tile | Not implemented; requires an authorized organization source |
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
- Public nature feeds remain a separate partner catalog; they are never inserted into organization inventory or counted as organization-online cameras.
- Public stream status is provider-managed and not monitored by Pacawo; a visible player is not proof of current live availability.
- Use only the provider's official YouTube embed player; do not extract, rehost, record, or redistribute raw streams.
- Never scrape, invent, or bundle public camera streams without authorization.
- Never publish development credentials or local secrets.

## Current release decision

The repository has substantial MVP functionality and now includes four public wildlife-camera provider embeds as a playback pilot. These feeds are deliberately separate from organization-owned inventory and their live status is not monitored by Pacawo. The product is **not yet a field-ready organization camera-monitoring MVP**: production hosting/identity, an organization-authorized camera source, visual acceptance, and packaged playback verification remain outstanding.
