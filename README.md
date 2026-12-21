# WorldView

WorldView is a Persian RTL geospatial desktop interface with a cyberpunk command-center design.

## Windows desktop app

Requirements for building from source:
- Windows 10/11 (recommended for producing Windows installers)
- Node.js 22 or newer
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
- `WorldView-<version>-x64.exe`: NSIS installer.
- `WorldView-<version>-Portable-x64.exe`: portable executable.

The GitHub Actions workflow also builds both Windows x64 packages and publishes them as a downloadable workflow artifact for pushes to `develop`.

## Current prototype

- Interactive 3D Earth powered by Globe.gl / Three.js.
- Country boundary overlay from the World Atlas TopoJSON dataset.
- Animated country → city → camera point-of-view transitions.
- Search for indexed demo countries and cities.
- Demo camera markers and a camera detail/preview panel.
- Integrated command terminal with a small command interpreter.
- Persian RTL layout, responsive styling, keyboard search shortcut (/), and fullscreen control.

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
| `STATUS` | Show current selection and loaded counts |
| `HOME` | Return to global view |

## Security and data boundaries

The Electron renderer runs with context isolation, Node integration disabled, and sandboxing enabled. The desktop shell does not expose filesystem, shell, or operating-system controls to page scripts.

Camera positions, online states, and preview content are illustrative local sample data. There is no live camera stream, backend, authentication, recording, or real camera connection.

The globe libraries, country-boundary dataset, Earth textures, and web fonts are still loaded from public CDNs at runtime. Therefore, the app currently requires an internet connection and those external services to be reachable. The executable packages the application shell and UI files; it does not make those remote assets offline.

## Branching

Active implementation branch: `develop`. Do not merge into `main` without explicit approval.
