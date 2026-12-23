# Desktop-to-Backend Integration

## What changed

The Electron desktop application now has a narrow backend bridge:

- Renderer calls only allow-listed methods exposed by preload.cjs.
- main.cjs owns HTTP requests and bearer-token handling.
- The token is encrypted with Electron safeStorage (Windows OS-backed secure storage) and stored under the application's user-data directory.
- The raw token is never written to renderer storage, application logs, the installer, or the repository.
- Remote API URLs must use HTTPS. Plain HTTP is accepted only for localhost development.
- API redirects are rejected, requests have timeouts, and IPC requests are accepted only from the packaged local index.html frame.
- Inventory synchronization follows Country -> City -> Area/Place -> Active Cameras, including cursor pagination.
- When connected, the authenticated backend inventory is authoritative; locally registered points are not merged into organization inventory.
- Public partner nature-camera embeds remain a separate client-side catalog and are not sent to or counted by the organization backend.
- If the backend inventory is empty, the application shows an empty organization inventory. No synthetic camera records are seeded or restored.
- If backend coordinates are not authorized, camera rows remain accessible but map markers and fly-to actions are omitted.
- Local camera-point editing is disabled while backend inventory is active.

## Connect the development desktop app

1. Start PostgreSQL and the API using the instructions in backend/README.md.
2. Start the desktop app with npm start.
3. Select CONNECT API in the top-right toolbar.
4. Enter http://127.0.0.1:4317.
5. Paste the local development bearer token from the ignored file backend/.local-admin-token.
6. The app validates the token, encrypts it with Windows secure storage, then synchronizes the inventory.
7. The button changes to API CONNECTED. Click it to synchronize again.
8. Shift-click the button and confirm to disconnect and clear the active organization inventory. Locally stored points remain separate and are not merged into the organization view.

The token is rotated by npm run bootstrap:dev; if it is rotated, reconnect with the new token. Do not send the token in chat, commit it, or place it in .env files used by the renderer.

## Current behavior and limitations

The local development database is seeded with reference geography (174 countries/territories, 197 cities, and 12 named places). Oyster Bay, Gloucester Point, Solitaire, and Okaukuejo are included as map reference cities for four public nature-camera feeds. Organization camera inventories remain empty until an authorized administrator adds verified camera metadata; geography seed data is not camera inventory.

The API supports authenticated reads and organization-scoped camera metadata create, update, soft-deactivation, and atomic bulk import (up to 100 rows). Duplicate source references are rejected within each organization. The Electron main/preload bridge and permission-gated INVENTORY ADMIN panel expose these operations to principals with inventory:write. The panel downloads a blank CSV template and imports up to 100 operator-supplied records after preview confirmation; imports are all-or-nothing and each created camera receives an audit event. Organization inventory previews remain simulated. The separate public nature-camera catalog loads four operator-published YouTube players on selection; Pacawo does not monitor their current live availability or merge them into organization inventory.

The development token is a local bootstrap credential, not a production identity workflow. Before a public deployment, replace it with a production identity provider and managed token issuance/revocation, deploy the API behind TLS, configure monitoring/backups, and use a shared rate-limit store if multiple API instances are deployed.

## Organization inventory management

The Electron main process and narrow preload bridge expose authenticated camera create, update, and soft-deactivation operations. Requests use the encrypted backend connection and are authorized again by the API; renderer code never handles bearer tokens.

The visible inventory-management panel is available to authorized operators and administrators. The write API manages metadata only: it does not accept stream URLs or camera credentials and does not initiate live video sessions. New records remain unverified until a separate authorized verification process updates their provenance.
