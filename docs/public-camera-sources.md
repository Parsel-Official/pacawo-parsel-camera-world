# Public Partner Nature Camera Sources

Pacawo's public-camera catalog is deliberately separate from organization-owned inventory. These are wildlife/nature feeds published by their operators, not public-security or traffic-surveillance cameras.

## 1. PSEG Long Island — Osprey Cam Live 4K

- Display name: Osprey Cam Live 4K
- Location: Oyster Bay, New York, USA
- Location precision: town-level map reference only; not the exact nest position.
- Map reference: 40.865654, -73.532068
- Official operator page: https://www.psegliny.com/Wildlife/Osprey/OspreyCams
- Operator's published YouTube video: https://www.youtube.com/watch?v=ZzW9-t5bYJE
- Pacawo player: https://www.youtube-nocookie.com/embed/ZzW9-t5bYJE?autoplay=0&rel=0
- YouTube oEmbed check: successful; title returned as "Osprey Cam Live 4K - Oyster Bay, NY"; provider is PSEG Long Island - Osprey Project.
- Operator notes a seasonal osprey residence period (March 15–October 19); the camera is described as a 24-hour webcam, but Pacawo does not verify current broadcast availability.

## 2. Virginia Institute of Marine Science — OspreyCam 2026

- Display name: VIMS OspreyCam 2026
- Location: Gloucester Point, Virginia, USA
- Location precision: VIMS campus reference; not the exact nest platform.
- Map reference: 37.2482, -76.5046 (VIMS station/campus coordinates).
- Official operator page: https://www.vims.edu/bayinfo/ospreycam/
- Published YouTube video: https://www.youtube.com/watch?v=K-cxiJGgPFY
- Pacawo player: https://www.youtube-nocookie.com/embed/K-cxiJGgPFY?autoplay=0&rel=0
- YouTube oEmbed check: successful; the provider embed title is "OspreyCam 2026".
- Operator describes this as an annual nesting-season feed; off-season availability is not guaranteed and is not monitored by Pacawo.

## Integration and data boundaries

- Pacawo uses the official YouTube privacy-enhanced embed player; it does not extract RTSP/HLS endpoints, rehost video, record video, or store credentials.
- Players load only after the user selects a public feed.
- Source pages are linked beside each catalog entry.
- Public partner cameras are not inserted into organization inventory, do not affect organization camera counts, and are not marked online.
- Pacawo does not independently monitor provider availability. The UI identifies the status as provider-managed/unmonitored; an HTTP response or an available player page is not proof that the live broadcast is currently running.
- Map coordinates are intentionally approximate at town/campus level. They must not be presented as precise camera installation coordinates.
- Before public commercial distribution, confirm that the intended deployment and use comply with the source operator's terms and YouTube's current embedded-player terms. Do not record, rehost, or redistribute the feeds.
- This pilot covers wildlife/nature cameras only. It is not an integration with private CCTV, traffic surveillance, or organization-owned camera infrastructure.

## Organization-owned camera integration remains separate

For a customer-owned camera, the organization must provide an authorized source and the relevant RTSP/HLS/WebRTC endpoint and access method. Pacawo's organization inventory currently stores metadata only; this public nature-camera pilot does not configure customer streams or establish production camera connectivity.
