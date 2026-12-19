# ARC Spatial Signal Intelligence Engine

Browser-first **spatial signal intelligence**, **RF mapping**, **Wi‑Fi analysis**, and **geospatial sensor fusion** research package for the broader ARC / Lucifer / Synth ecosystem.

> **Status:** real prototype package with multiple browser-first builds, architecture docs, and legacy references. This repository is **not** a deployed production SIGINT platform, but it **does** contain working prototype surfaces rather than documentation alone.

---

## What this repository is

This repository is the public-facing research and prototype node for a spatial intelligence engine that treats signal observations as events embedded in **space**, **time**, and **uncertainty**.

The repo currently includes:

- **canonical browser-first prototype packages**
- **GPS fallback map builds**
- **structure-locked / blueprint-aligned mapping experiments**
- **synthetic RF and Wi‑Fi sensor simulation logic**
- **signal estimation and room inference scaffolding**
- **architecture, roadmap, and math documentation**
- **legacy builds preserved for reference**

This means the repo should be understood as a **prototype + architecture package** — more than a concept-only README, but still short of a production-grade validated field system.

---

## Start here

### Primary routes

- **Root launcher:** [`index.html`](index.html) — dark grid-card front door linking every build, labelled honestly.
- **Canonical engine — ARC v10 Offline Worldmap:** [`arc_serverless_v10_complete/`](arc_serverless_v10_complete/) — the strongest real engine here: zero network by default (vendored Leaflet, locally drawn grid, optional local tiles / `.mbtiles`), log-distance path loss, **least-squares multilateration** + weighted + ARC-Core weighted-RSSI centroid estimators, Kalman + particle filtering, kNN fingerprint radio map, GeoJSON room inference, continuum structures/geofences/heat, Accuracy Lab, evidence export.
- **RuView-style sensing bridge:** inside v10 (`arc/ruview_adapter.js` + panel) — presence/person-count, breathing & heart rate, motion/fall/gesture, pose keypoints and RF room fingerprints via JSON import, host WebSocket, or an injected MQTT client; privacy mode; Home-Assistant / Matter-ready JSON export; deterministic simulated demo feed, labelled simulated. See [`docs/ruview-gap-map.md`](docs/ruview-gap-map.md).
- **RG Fusion prototype (v8.9):** [`ARC_Spatial_Intelligence_RG_Fusion_v8_9/`](ARC_Spatial_Intelligence_RG_Fusion_v8_9/) — ops-dressed shell; its backend is simulated in-browser and its map fetches online tiles.
- **Canonical v1 shell:** [`ARC_Spatial_Signal_Intelligence_Engine_Canonical_v1/`](ARC_Spatial_Signal_Intelligence_Engine_Canonical_v1/) — original light shell over online OpenStreetMap tiles; kept for reference, superseded by v10.
- **Root architecture docs:** [`docs/`](docs/)

### Fastest local run path

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080` for the launcher, or go straight to
`http://localhost:8080/arc_serverless_v10_complete/` for the canonical
offline engine. Tests: `npm test` (node:test, zero dependencies).

**Honest boundaries:** browsers cannot scan Wi-Fi or capture CSI, so
nothing here captures live RF by itself — positions and sensing values
come from simulation, imported scans/files, device GPS, or a feed you
connect. Real RuView-style CSI sensing needs upstream ESP32-class
hardware: [RuView / WiFi DensePose by rUv (ruvnet)](https://github.com/ruvnet/RuView),
MIT License, Copyright (c) 2024 rUv. This repo contains no copied
RuView code, does not vendor the upstream monorepo, and is not branded
as RuView or Cognitum. Not medical, safety, identity, or verified
live-pose data.

---

## Core concept

The engine is designed around a staged signal-to-space pipeline:

1. **Signal ingestion** — Wi‑Fi, RF, GPS, and custom observation streams
2. **Processing** — normalization, filtering, and quality scoring
3. **Propagation modeling** — path-loss and attenuation assumptions
4. **Fusion** — temporal smoothing and multi-sensor reconciliation
5. **Spatial field updates** — tile/grid estimation over geospatial space
6. **Visualization** — heatmaps, tracks, overlays, and diagnostics

Signals are treated as **physical observations with uncertainty**, not just isolated readings.

---

## What is currently implemented vs. planned

### Present in this repository now

- browser-first local prototype builds
- synthetic signal simulation scaffolding
- estimator and room-inference modules
- blueprint / structure-aligned mapping experiments
- GPS fallback map shell
- local demo/operator panels
- three browser builds (canonical offline v10 engine + RG Fusion and Canonical v1 online-tile prototypes) behind a root launcher
- RuView-style presence/vitals/motion/pose/fingerprint ingest adapter with validation, privacy mode, smart-home export, and tests

### Still not represented as production-ready

- validated real-world RF ingest stack
- authenticated multi-user deployment
- field-proven sensor fusion service backend
- reproducible benchmark suite with external evidence
- full test coverage and release-grade packaging

That distinction is important for trust.

---

## Repository layout

```text
A-real-time-spatial-signal-intelligence-engine/
├─ README.md
├─ CHANGELOG.md
├─ LICENSE
├─ CONTRIBUTING.md
├─ SECURITY.md
├─ CODE_OF_CONDUCT.md
├─ package.json
├─ .gitignore
├─ docs/
│  ├─ architecture.md
│  ├─ math-model.md
│  ├─ roadmap.md
│  ├─ stack.md
│  ├─ code-surface-audit.md
│  ├─ seo-promotion.md
│  ├─ repo-setup-checklist.md
│  └─ ruview-gap-map.md
├─ ARC_Spatial_Signal_Intelligence_Engine_Canonical_v1/
├─ ARC_Spatial_Intelligence_RG_Fusion_v8_9/
├─ index.html  (root launcher)
├─ shared-ads.js / shared-ads.css / ad_config.json  (shared house-ad footer, google_enabled: false)
└─ arc_serverless_v10_complete/  (canonical offline engine)
```

---

## Prototype packages in this repo

| Package | Role | Notes |
|---|---|---|
| [`arc_serverless_v10_complete`](arc_serverless_v10_complete/) | **Canonical engine** — offline worldmap + RuView-style sensing bridge | Multilateration + Kalman, room inference, fingerprint radio map, zero network by default; develop against this one |
| [`ARC_Spatial_Intelligence_RG_Fusion_v8_9`](ARC_Spatial_Intelligence_RG_Fusion_v8_9/) | Ops-dressed prototype | Dashboard/calibration/lab dressing; backend simulated in-browser (mock polling, local pseudo-auth), online tiles |
| [`ARC_Spatial_Signal_Intelligence_Engine_Canonical_v1`](ARC_Spatial_Signal_Intelligence_Engine_Canonical_v1/) | Original light shell (v17 GPS fallback) | Structure lock + simulated device over online OSM tiles; reference only |

---

## Ecosystem position

This repository is part of the wider ARC / AGI / simulation stack:

- [**Proto-AGI**](https://github.com/GareBear99/Proto-AGI) — high-level AGI framing and stack composition
- [**ARC-Core**](https://github.com/GareBear99/ARC-Core) — intelligence fusion, entities, proposals, cases, and correlation logic
- [**arc-lucifer-cleanroom-runtime**](https://github.com/GareBear99/arc-lucifer-cleanroom-runtime) — blank-slate runtime loop and directive execution discipline
- [**ARC-Turbo-OS**](https://github.com/GareBear99/ARC-Turbo-OS) — seed-rooted branch-aware runtime concepts
- [**Arc-RAR**](https://github.com/GareBear99/Arc-RAR) — archive / transfer layer for cross-system portability
- [**Proto-Synth_Grid_Engine**](https://github.com/GareBear99/Proto-Synth_Grid_Engine) — virtual simulated physics capacity-weighted substrate
- [**Seeded-Universe-Recreation-Engine**](https://github.com/GareBear99/Seeded-Universe-Recreation-Engine) — deterministic seeded cosmological simulation
- [**LuciferAI_Local**](https://github.com/GareBear99/LuciferAI_Local) — local AI execution and fallback cognition surface
- [**AGI_Photon-Quantum-Computing**](https://github.com/GareBear99/AGI_Photon-Quantum-Computing) — photonic compute and SSOT intelligence research

Within that ecosystem, this repo occupies the **spatial signal intelligence / geospatial propagation / sensor-fusion** lane.

---

## Mathematical foundation

A baseline propagation model can be represented by the log-distance path-loss equation:

```text
Pr(d) = Pt + Gt + Gr − L(d)
L(d) = L0 + 10n log10(d / d0)
```

Where:

- `Pr(d)` is received power at distance `d`
- `Pt` is transmit power
- `Gt`, `Gr` are antenna gains
- `L(d)` is estimated path loss
- `n` is the environment-dependent path-loss exponent

The current repository does not claim validated field calibration across environments. The equation and spatial-field approach should be treated as prototype/research scaffolding in this package state.

---

## Quick start

### Root docs

- [`docs/architecture.md`](docs/architecture.md)
- [`docs/math-model.md`](docs/math-model.md)
- [`docs/roadmap.md`](docs/roadmap.md)
- [`docs/stack.md`](docs/stack.md)

### Serve everything (launcher + all builds)

```bash
python3 -m http.server 8080
# launcher:  http://localhost:8080
# v10:       http://localhost:8080/arc_serverless_v10_complete/
npm test     # node:test suite, zero dependencies
```

### Serve the RG fusion package

```bash
cd ARC_Spatial_Intelligence_RG_Fusion_v8_9
python3 -m http.server 8080 -d app
```

### Serve the GPS fallback map shell (Canonical v1's app — online tiles)

```bash
cd ARC_Spatial_Signal_Intelligence_Engine_Canonical_v1
python3 -m http.server 8080 -d app
```

---

## Public positioning

This repository should currently be presented as:

- a **browser-first spatial signal intelligence prototype package**
- a **geospatial RF / Wi‑Fi mapping research repo**
- a **sensor-fusion and spatial-estimation architecture foundation**
- a **public-facing ecosystem node** connected to ARC-Core and the wider AGI/runtime stack

It should **not** yet be presented as a verified production SIGINT product.

---

## Search-facing summary

Relevant search paths for this repo include:

- spatial signal intelligence engine
- RF mapping prototype
- Wi‑Fi analysis browser demo
- geospatial sensor fusion engine
- signal propagation modeling JavaScript
- browser-based signal intelligence visualization
- spatial computing for RF / Wi‑Fi fields
- structure-locked signal estimation

---

## License

MIT. See [LICENSE](LICENSE).
