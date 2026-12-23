> **Current catalog:** five Smithsonian National Zoo HLS nature feeds are playable through direct operator HLS. Six EarthCam city-view records are mapped across New York, Dublin, London, and Rio de Janeiro but remain metadata-only until written permission explicitly authorizes in-app framing/embedding.\n\n# Public Partner Nature Camera Sources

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

## 3. Gondwana Collection Namibia — NamibiaCam / Namib Desert Waterhole

- Display name: NamibiaCam / Namib Desert Waterhole
- Hierarchy: Namibia → Solitaire → Gondwana Namib Park / Waterhole
- Operator-published camera GPS: -24.074923, 15.887410
- City reference: Solitaire, -23.89365, 16.00632; the camera is outside the settlement in Gondwana Namib Park.
- Official operator page: https://gondwana-collection.com/namibiacam
- Official stream page: https://gondwana-collection.com/namib-desert-live-stream
- Published YouTube stream: https://www.youtube.com/watch?v=ydYDqZQpim8
- Pacawo player: https://www.youtube-nocookie.com/embed/ydYDqZQpim8?autoplay=0&rel=0
- Gondwana identifies the stream as a wildlife waterhole in its privately operated Namib Park. The GPS is published by the operator.

## 4. Gondwana Collection Namibia — NamibiaCam / Okaukuejo Waterhole

- Display name: NamibiaCam / Okaukuejo Waterhole
- Hierarchy: Namibia → Okaukuejo → Okaukuejo Waterhole / Etosha National Park
- City reference: -19.1763, 15.9161; this is a locality-level reference, not a surveyed camera installation coordinate.
- Official operator page: https://gondwana-collection.com/namibiacam
- Official stream page: https://gondwana-collection.com/okaukuejo-live-stream
- Published YouTube stream: https://www.youtube.com/watch?v=AeMUdOPFcXI
- Pacawo player: https://www.youtube-nocookie.com/embed/AeMUdOPFcXI?autoplay=0&rel=0
- Gondwana identifies the camera as being at the Okaukuejo Waterhole inside Okaukuejo Rest Camp, Etosha National Park. Pacawo uses the town/locality reference for mapping and does not claim it is the exact camera coordinate.

## Geographic hierarchy

All four public nature cameras are part of the same primary camera list and globe marker dataset as other camera records. They are discoverable through the normal Country → City → Area/Place → Camera navigation. Their area names and categories are displayed in the camera row; stable city IDs keep country/city scoping consistent between local and backend geography catalogs. No separate public-camera box is required.

## Integration and data boundaries

- The historical PSEG/VIMS/NamibiaCam entries used YouTube privacy-enhanced embeds and have been retired from the active catalog. The five current nature feeds use operator-published HLS. Four city-view candidates retain only official EarthCam page/player references and are not framed or embedded until written permission explicitly authorizes it.
- Players load only after the user selects a public feed.
- Source pages are linked beside each catalog entry.
- Public partner cameras are not inserted into organization inventory, do not affect organization camera counts, and are not marked online.
- Pacawo does not independently monitor provider availability. The UI identifies the status as provider-managed/unmonitored; an HTTP response or an available player page is not proof that the live broadcast is currently running.
- Map coordinates carry per-camera precision: PSEG is town-level, VIMS is campus-level, the Namib waterhole uses operator-published GPS, and Okaukuejo uses a locality-level reference. Do not present approximate locality/campus coordinates as exact camera installation coordinates.
- Before public commercial distribution, confirm that the intended deployment and use comply with the source operator's terms and YouTube's current embedded-player terms. Do not record, rehost, or redistribute the feeds.
- The catalog covers public nature/wildlife webcams and public city-view webcams. It does not integrate private CCTV, security/traffic-surveillance networks, or organization-owned camera infrastructure.

## Organization-owned camera integration remains separate

For a customer-owned camera, the organization must provide an authorized source and the relevant RTSP/HLS/WebRTC endpoint and access method. Pacawo's organization inventory currently stores metadata only; this public nature-camera pilot does not configure customer streams or establish production camera connectivity.


## Current direct-HLS catalog (2026-12-23)

The earlier PSEG, VIMS, and NamibiaCam YouTube-dependent player entries have been retired from the in-app playable catalog because they require YouTube's embedded player and failed the no-user-confirmation requirement. The active playable catalog now uses five publicly published Smithsonian National Zoo HLS camera streams: Panda Cam 1 and 2, Cheetah Cub Cam 1 and 2, and Lion Cam. Each entry is placed under United States → Washington → Smithsonian National Zoo and its relevant habitat area. The HLS manifests are requested directly from the operator's official streaming hosts; Pacawo does not proxy, record, or re-host the media. The operator's public page remains the source attribution. Panda Cam is live from 7 a.m. to 7 p.m. ET; outside that window the operator may show a recorded view. Provider availability is not represented as organization camera online status.

## Public city-camera candidates added (2026-12-23)

These six records are integrated into the same Country → City → Area/Place → Camera catalog and globe markers. Their coordinates are landmark/neighborhood references, not verified camera installation coordinates.

| Camera | Hierarchy | Official source |
|---|---|---|
| Times Square Street Cam | United States → New York → Times Square / Broadway Pedestrian District | https://www.earthcam.com/usa/newyork/timessquare/?cam=tsstreet |
| Brooklyn Bridge Cam | United States → New York → Brooklyn Bridge / East River Waterfront | https://www.earthcam.com/usa/newyork/brooklynbridge/ |
| World Trade Center Cam | United States → New York → World Trade Center / Financial District | https://www.earthcam.com/usa/newyork/skyline/ |
| Temple Bar Street Cam | Ireland → Dublin → Temple Bar / Fleet Street Quarter | https://www.earthcam.com/world/ireland/dublin/ |
| Abbey Road Crossing Cam | United Kingdom → London → Abbey Road / St John's Wood | https://www.earthcam.com/uk/england/london/abbeyroad/ |
| Copacabana South Cam | Brazil → Rio de Janeiro → Copacabana Beach / South Shore | https://www.earthcam.com/world/brazil/riodejaneiro/ |

### Authorization and playback gate

- Provider: EarthCam. The catalog stores the official page URL and the official provider-page player URL; it does not extract signed stream tokens or raw camera endpoints.
- EarthCam's linking guidance says not to embed its live images or frame its pages without permission: https://www.earthcam.com/site/linktous.php
- EarthCam provides a separate licensing process for use of live video: https://www.earthcam.com/company/mediapriorityaccess/
- Pacawo registers these six cameras for geography and source tracking, but sets authorizationStatus to pending. The in-app player remains disabled until written permission explicitly covers framing/embedding the EarthCam player inside Pacawo. Generic event approval or permission to view the public source is not treated as embed authorization.
- After the required written permission is received, the catalog can be switched to authorizationStatus licensed-embed; only then may the official provider page load in the in-app frame.
- These six records are not marked online. Provider availability is not monitored by Pacawo.
- No direct camera-device IP/MJPEG endpoints, private CCTV, credentialed feeds, or scraped camera streams are used.

Current public catalog: 11 records total — 5 direct-HLS nature feeds and 6 city-view metadata records awaiting explicit embed permission.