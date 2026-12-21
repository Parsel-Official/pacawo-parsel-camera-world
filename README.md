# Pacawo

Pacawo is a Persian RTL geospatial desktop interface with a cyberpunk command-center design.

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
- Camera list search and filters for all, demo-online, and favorites.
- Geographic country and city filters synchronized with globe navigation; visible map markers and the coverage summary update with the selected geographic scope.
- Terminal geographic filtering with `FILTER COUNTRY <name>`, `FILTER CITY <name>`, and `FILTER RESET`.
- Local camera-point manager with add, edit, delete, coordinate validation, and browser-profile persistence. These are metadata-only points, not live camera connections.
- Integrated command terminal with a small command interpreter.
- Persian RTL layout, responsive styling, keyboard search shortcut (/), and fullscreen control.

## Local camera point management

- Add, edit, and delete user-defined camera points from the local management panel.
- Validate latitude (-90 to 90) and longitude (-180 to 180).
- User-defined points are stored in the local application profile using `localStorage` and restored on next launch.
- User-defined points are metadata-only and are marked offline; no stream URL, authentication, recording, or remote camera access is implemented.

## Favorites and multi-view

- Camera favorites are stored locally in the desktop app profile.
- The multi-view workspace displays up to eight favorited demo camera tiles.
- Each tile is explicitly marked as a demo preview; no live stream is connected.
- Terminal autocomplete is available with the Tab key for commands, countries, cities, and camera IDs.

## Terminal commands

| Command | Description |
| --- | --- |
| `HELP` | Show available commands |
| `COUNTRIES` | List loaded country names |
| `GO <country>` | Fly to a country (for example: `GO Iran`) |
| `CITIES` | List indexed cities for the selected country |
| `CITY <city>` | Zoom to a sample city (for example: `CITY تهران`) |
| `CAMERAS` | List demo camera points |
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

Camera positions, online states, and preview content are illustrative local sample data. There is no live camera stream, backend, authentication, recording, or real camera connection.

The Globe.gl, three-globe, and TopoJSON runtime libraries, World Atlas country-boundary dataset, Persian/monospace fonts, and both Earth textures are installed as pinned production dependencies and packaged with the desktop application. The Earth night and terrain bump textures load from `node_modules/three-globe/example/img/`; no runtime CDN is required for the globe renderer or its textures. npm registry access is needed only when installing/building dependencies, not when running an already-built application.

## Branching

Active implementation branch: `develop`. Do not merge into `main` without explicit approval.


## Geographic density view

Pacawo can switch between individual camera markers and an interactive H3 hex-bin density layer. The layer is calculated only from registered demo and user-defined location metadata in the active geographic scope; it does not represent real-world camera coverage. Clicking a hex bin focuses its nearest registered point.
