# ARC Spatial Signal Intelligence Engine

Browser-first **spatial signal intelligence**, **RF mapping**, **Wi-Fi analysis**, and **geospatial sensor fusion** research package.

**Live site:** https://garebear99.github.io/A-real-time-spatial-signal-intelligence-engine/

> **Status:** live prototype package with a root launcher and three browser builds. This is **not** a deployed production SIGINT platform, and it does not capture live RF by itself — a browser cannot scan Wi-Fi or capture CSI. Positions and sensing values come from simulation (labelled simulated), imported scans/files, device GPS, or a feed you connect.

---

## Start here

1. **Live launcher:** https://garebear99.github.io/A-real-time-spatial-signal-intelligence-engine/ — dark grid-card front door linking every build, labelled honestly.
2. **Canonical engine — ARC v10 Offline Worldmap:** [`arc_serverless_v10_complete/`](arc_serverless_v10_complete/) — live at https://garebear99.github.io/A-real-time-spatial-signal-intelligence-engine/arc_serverless_v10_complete/ — the strongest real engine here, not legacy: zero network by default (vendored Leaflet, locally drawn grid, optional local tiles / `.mbtiles`), log-distance path loss, **least-squares multilateration** + weighted + ARC-Core weighted-RSSI centroid estimators, Kalman + particle filtering, kNN fingerprint radio map, GeoJSON room inference, continuum structures/geofences/heat, Accuracy Lab, evidence export.
3. **RG Fusion prototype (v8.9):** [`ARC_Spatial_Intelligence_RG_Fusion_v8_9/`](ARC_Spatial_Intelligence_RG_Fusion_v8_9/) — ops-dressed shell; its backend is simulated in-browser and its map fetches online tiles.
4. **Canonical v1 shell:** [`ARC_Spatial_Signal_Intelligence_Engine_Canonical_v1/`](ARC_Spatial_Signal_Intelligence_Engine_Canonical_v1/) — original light shell over a locally drawn offline graticule (GPS fallback map, SIMULATED demo on load); kept for reference, superseded by v10.
5. **Root architecture docs:** [`docs/`](docs/)

### Quick start

Live first: open the live site above. Locally:

```bash
python3 -m http.server 8080
# launcher:  http://localhost:8080
# v10:       http://localhost:8080/arc_serverless_v10_complete/
npm test     # node:test suite, zero dependencies — 22/22 passing
```

---

## Sensing bridge status

The v10 package keeps an original sensing adapter library (`arc_serverless_v10_complete/arc/ruview_adapter.js`) with tests: presence/person-count, breathing & heart rate, motion/fall/gesture, pose keypoints and RF room fingerprints via JSON import with validation, host WebSocket feed, or an injected MQTT client interface; privacy mode (strips pose geometry/RF embeddings, identity fields never stored); Home-Assistant / Matter-ready JSON export; deterministic simulated demo feed, labelled simulated. See [`docs/ruview-gap-map.md`](docs/ruview-gap-map.md).

**There is no RuView tab or panel in the UI** — it was removed on 2026-12-18; only the adapter library and its tests remain.

**Honest boundaries:** real CSI sensing needs upstream ESP32-class hardware and firmware — [RuView / WiFi DensePose by rUv (ruvnet)](https://github.com/ruvnet/RuView), MIT License, Copyright (c) 2024 rUv. This repo contains no copied RuView code, does not vendor the upstream monorepo, and is not branded as RuView or Cognitum. MQTT/Matter are export/interface only until a host supplies a client/fabric. Pose/vitals/fall values are source-supplied — not medical, safety, identity, or verified live-pose data.

---

## What this repository is

The public-facing research and prototype node for a spatial intelligence engine that treats signal observations as events embedded in **space**, **time**, and **uncertainty**:

- root launcher + canonical offline v10 engine + two online-tile prototypes, labelled honestly
- synthetic RF and Wi-Fi sensor simulation logic, labelled simulated
- signal estimation, fingerprinting, and room inference modules
- architecture, roadmap, and math documentation

## Core concept

1. **Signal ingestion** — Wi-Fi, RF, GPS, and custom observation streams
2. **Processing** — normalization, filtering, and quality scoring
3. **Propagation modeling** — path-loss and attenuation assumptions
4. **Fusion** — temporal smoothing and multi-sensor reconciliation
5. **Spatial field updates** — tile/grid estimation over geospatial space
6. **Visualization** — heatmaps, tracks, overlays, and diagnostics

Signals are treated as **physical observations with uncertainty**, not just isolated readings.

## Implemented vs. not production-ready

Present now: live Pages site and launcher; offline v10 engine (multilateration, Kalman/particle filtering, fingerprint radio map, room inference, Accuracy Lab); sensing adapter library with validation, privacy mode, smart-home export; 22/22 tests passing (`npm test`, zero dependencies).

Not production-ready: validated real-world RF ingest (needs ESP32 CSI hardware), authenticated multi-user deployment, field-proven sensor-fusion backend, reproducible external benchmark suite, release-grade packaging. No CI yet.

## Repository layout

```text
A-real-time-spatial-signal-intelligence-engine/
├─ index.html  (root launcher, live front door)
├─ arc_serverless_v10_complete/  (canonical offline engine — develop against this)
├─ ARC_Spatial_Intelligence_RG_Fusion_v8_9/  (online-tile prototype, simulated backend)
├─ ARC_Spatial_Signal_Intelligence_Engine_Canonical_v1/  (original light shell, reference)
├─ docs/  (architecture, math model, roadmap, stack, ruview-gap-map)
├─ shared-ads.js / shared-ads.css / ad_config.json  (shared house-ad footer, google_enabled: false)
├─ package.json  (npm test / serve scripts)
├─ CHANGELOG.md
└─ LICENSE
```

## Mathematical foundation

Log-distance path loss:

```text
Pr(d) = Pt + Gt + Gr − L(d)
L(d) = L0 + 10n log10(d / d0)
```

`Pr(d)` received power at distance `d`; `Pt` transmit power; `Gt`/`Gr` antenna gains; `L(d)` path loss; `n` environment-dependent path-loss exponent. No validated field calibration across environments is claimed.

## License

MIT. See [LICENSE](LICENSE).
