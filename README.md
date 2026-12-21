# WorldView

A desktop-first, RTL Persian geospatial command-center prototype using the **Neon Command Center** direction (Cyberpunk Hybrid).

## Run locally

No build step is required. Serve this directory with any static HTTP server (for example, `python -m http.server 8000`) and open `http://localhost:8000`.

> Use HTTP rather than opening `index.html` as a file: the country-boundary dataset is loaded with `fetch()`.

## Current prototype

- Interactive 3D Earth powered by Globe.gl / Three.js.
- Country boundary overlay from the World Atlas TopoJSON dataset.
- Animated country → city → camera point-of-view transitions.
- Search for indexed demo countries and cities.
- Demo camera markers and a camera detail/preview panel.
- Integrated command terminal with a small command interpreter.
- Responsive desktop/tablet/mobile layout, Persian RTL labels, keyboard search shortcut (/), and fullscreen control.

## Terminal commands

| Command | Description |
| --- | --- |
| `HELP` | Show available commands |
| `COUNTRIES` | List a sample of loaded country names |
| `GO <country>` | Fly to a country (for example: `GO Iran`) |
| `CITIES` | List indexed cities for the selected country |
| `CITY <city>` | Zoom to a demo city (for example: `CITY تهران`) |
| `CAMERAS` | List demo camera points |
| `CAM <camera-id>` | Focus a camera (for example: `CAM CAM-001`) |
| `STATUS` | Show current selection and loaded counts |
| `HOME` | Return to global view |

## Data and prototype boundaries

This is a front-end demonstration. Camera positions, online states, and camera preview content are illustrative local sample data; there is no live camera stream, authentication, backend, recording, or real surveillance connection. The city index is intentionally limited to sample cities. Country boundaries and Earth textures are fetched from public CDNs at runtime, so an internet connection is required.

## Dependencies

Loaded from public CDNs in `index.html`:
- Globe.gl 2.45.0
- TopoJSON Client 3
- World Atlas country dataset (runtime fetch)
- Three Globe example Earth textures
- Google Fonts (Vazirmatn and Space Mono)

## Branching

Active implementation branch: `develop`. The `main` branch contains only the initial repository bootstrap.
