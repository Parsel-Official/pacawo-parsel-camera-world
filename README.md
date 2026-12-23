# Pacawo

Pacawo is a Persian RTL geospatial desktop interface with a cyberpunk command-center design.

The current MVP scope, acceptance criteria, and remaining field-pilot blockers are tracked in [docs/mvp-acceptance.md](docs/mvp-acceptance.md). Public partner feed provenance and location precision are documented in [docs/public-camera-sources.md](docs/public-camera-sources.md).

## Windows desktop app

Requirements for building from source:
- Windows 10/11 (recommended for producing Windows installers)
- Node.js 22.12 or newer
- npm

Install dependencies and launch the desktop app:

```bash
npm install
npm start
```

Build Windows x64 installers:

```bash
npm run check
npm run dist:win
```

Build artifacts are written to `release/`:
- `Pacawo-<version>-x64.exe`: NSIS installer.
- `Pacawo-<version>-Portable-x64.exe`: portable executable.

The GitHub Actions workflow also builds both Windows x64 packages and publishes them as a downloadable workflow artifact for pushes to `develop`.

## Runtime asset strategy

- Core globe renderer, TopoJSON parser, and country geometry are bundled locally.
- Persian and monospace web fonts are bundled locally.
- Earth night and terrain bump textures are loaded from the pinned local `three-globe` package and included in the Electron application bundle.
- Runtime visual assets and application libraries are local; after installation, the globe view does not require a CDN connection.

## Current prototype

- Interactive 3D Earth powered by Globe.gl / Three.js.
- Country boundary overlay from the World Atlas TopoJSON dataset.
- Cinematic two-stage country → city → camera fly-ins, arrival pulse effects, and interactive world/country/city breadcrumbs.
- Browse all countries in the bundled World Atlas geometry and navigate a curated index of 50+ major cities across 40+ countries; cities without verified population data are not assigned fabricated figures.
- High-contrast interactive camera markers with status colors, HTML hover tooltips, selected-point pulse rings, and an animated point inspector.
- Camera list search and filters for all, reported-online, and favorites.
- Separate public nature-camera catalog with five Smithsonian National Zoo public HLS feeds (two panda angles, two cheetah angles, and one lion camera)ng Island Osprey Cam, VIMS OspreyCam, and two Gondwana NamibiaCam waterholes); selecting a feed loads the provider-hosted player, while the provider's current live status remains unmonitored.
- Public and organization cameras share the normal Country → City → Area/Place list and use stable city IDs for geographic scoping. Geographic country and city filters are synchronized with globe navigation; visible map markers and the coverage summary update with the selected geographic scope.
- Terminal geographic filtering with `FILTER COUNTRY <name>`, `FILTER CITY <name>`, and `FILTER RESET`.
- Legacy local point records are retained for backward compatibility, shown as offline metadata, and kept separate from organization inventory. The personal point-management panel is not part of the current primary UI.
- Optional secured desktop-to-backend connection through Electron main/preload IPC, with encrypted token storage, hierarchical inventory synchronization, and separation between local user-defined points and organization inventory.
- Integrated command terminal with a small command interpreter.
- Persian RTL layout, responsive styling, keyboard search shortcut (/), and fullscreen control.

## Backend connection

- Use the API connection control in the top-right toolbar to connect or synchronize the organization inventory.
- Local development accepts `http://127.0.0.1:4317`; non-local backend URLs must use HTTPS.
- The bearer token is stored only in OS-backed encrypted storage by Electron main. It is not persisted by the renderer.
- Click the control to refresh inventory. Shift-click and confirm to disconnect and clear the active organization inventory. Local user-defined points remain stored separately and are not merged into the organization view.
- The API supports organization-scoped camera metadata create, update, and soft-deactivation for authorized operators and administrators. The permission-gated INVENTORY ADMIN panel lets authorized operators and administrators create, edit, and soft-deactivate organization camera metadata. Organization inventory remains metadata-only. A separate public nature-camera catalog provides five official operator HLS feeds played in Pacawo's native video player; these are not organization-owned records and their live status is not monitored by Pacawo.
- Setup and troubleshooting: `docs/desktop-backend-integration.md`.

## Legacy local point data

- Previously stored user-defined camera points are retained in the local application profile.
- Validate latitude (-90 to 90) and longitude (-180 to 180).
- Legacy user-defined points are loaded from the local application profile using `localStorage`.
- User-defined points are metadata-only and are marked offline; no stream URL, authentication, recording, or remote camera access is implemented.

## Favorites and multi-view

- Camera favorites are stored locally in the desktop app profile.
- The multi-view workspace displays up to eight favorited camera tiles.
- Organization/local metadata tiles remain explicitly simulated; favorited public nature cameras load the official YouTube player when selected.
- Terminal autocomplete is available with the Tab key for commands, countries, cities, and camera IDs.

## Terminal commands

| Command | Description |
| --- | --- |
| `HELP` | Show available commands |
| `COUNTRIES` | List loaded country names |
| `GO <country>` | Fly to a country (for example: `GO Iran`) |
| `CITIES` | List indexed cities for the selected country |
| `CITY <city>` | Zoom to a city (for example: `CITY تهران`) |
| `CAMERAS` | List registered camera points |
| `CAM <camera-id>` | Focus a camera (for example: `CAM CAM-001`) |
| `FAV <camera-id>` | Add or remove a camera from favorites |
| `FAVORITES` | List favorite cameras |
| `MULTIVIEW` | Open the favorite-camera multi-view workspace |
| `CLOSEVIEW` | Close the multi-view workspace |
| `STATUS` | Show current selection and loaded counts |
| `FILTER COUNTRY <name>` | Filter camera points by country and focus the selected country |
| `FILTER CITY <name>` | Filter camera points by city and focus the selected city |
| `FILTER RESET` | Clear geographic filters and return to global view |
| `HOME` | Return to global view |

## Security and data boundaries

The Electron renderer runs with context isolation, Node integration disabled, and sandboxing enabled. The packaging toolchain is pinned to Electron 45.8.2 and electron-builder 27.0.0-alpha.18, with a node-gyp override to eliminate the high-severity tar advisory. CI runs an npm audit gate that fails on high or critical advisories. A restrictive Content Security Policy limits scripts, styles, fonts, images, and network requests to packaged local assets. Renderer navigation is restricted to the application document, and external HTTP(S) links are handed to the operating system browser. The desktop shell does not expose filesystem, shell, or operating-system controls to page scripts.

No synthetic organization camera records are seeded. The map shows organization/local metadata separately from four clearly identified public partner nature-camera locations; public partner feeds are never merged into organization inventory. Non-stream preview content remains simulated until an authorized stream source is configured. The desktop can now connect to the independent Fastify/PostgreSQL API through a narrow IPC bridge; remote API calls and bearer-token handling stay in Electron main, and the token is encrypted with Windows secure storage. See docs/desktop-backend-integration.md for setup. The local development database contains reference geography; the organization camera inventory is currently empty, so a successful connection correctly displays an empty organization inventory rather than mixing in demo records. There is no organization-owned live camera source, production identity integration, recording, or direct RTSP/HLS/WebRTC ingest. five public Smithsonian wildlife feeds using operator-published HLS streamsnot independently monitor their availability, rehost the streams, or treat them as organization inventory.

The Globe.gl, three-globe, and TopoJSON runtime libraries, World Atlas country-boundary dataset, Persian/monospace fonts, and both Earth textures are installed as pinned production dependencies and packaged with the desktop application. The Earth night and terrain bump textures load from `node_modules/three-globe/example/img/`; no runtime CDN is required for the globe renderer or its textures. npm registry access is needed only when installing/building dependencies, not when running an already-built application.

## Branching

Active implementation branch: `develop`. Do not merge into `main` without explicit approval.


## Geographic density view

Pacawo can switch between individual camera markers and an interactive H3 hex-bin density layer. The layer is calculated from registered backend/local metadata and the five Smithsonian National Zoo public nature-camera streams in the active geographic scope; it does not represent comprehensive real-world camera coverage. Clicking a hex bin focuses its nearest registered point.

## Backend integration contract

The v1 country, city, area/place, and camera API contract is documented in [`docs/camera-data-api-contract.md`](docs/camera-data-api-contract.md). The initial independent Fastify/PostgreSQL service, schema migration, organization-scoped read API, bearer-token authorization, and backend tests are under [`backend/`](backend/). Architecture and local setup decisions are documented in [`docs/backend-architecture.md`](docs/backend-architecture.md). The API remains a local development service and is not publicly deployed. Migrations, geography seeding, backend unit tests, PostgreSQL integration tests, authenticated API reads, and desktop IPC synchronization have been exercised against the local PostgreSQL instance. Visual acceptance of the full country-to-city-to-camera journey and connection to authorized real camera records remain outstanding.
