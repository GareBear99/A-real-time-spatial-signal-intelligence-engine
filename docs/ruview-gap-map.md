# RuView Gap Map — what is integrated here, what needs hardware, what is not claimed

Upstream: **RuView / WiFi DensePose by rUv (ruvnet)** —
https://github.com/ruvnet/RuView — MIT License, Copyright (c) 2024 rUv.
This repository contains **no copied RuView code** and does not vendor the
upstream monorepo (a ~4,000-file Rust/firmware/UI project). The integration
is an original adapter (`arc_serverless_v10_complete/arc/ruview_adapter.js`)
that speaks a RuView-style event vocabulary. This project is not branded
as RuView or Cognitum and implies no endorsement.

## Integrated in this repo (working, tested)

| RuView surface | Here |
|---|---|
| Presence / occupancy / person count | Adapter `presence` events → per-room state + panel + HA `binary_sensor` / `sensor` export |
| Breathing & heart rate | Adapter `vitals` events (range-validated) → room state + HA sensors, flagged `validated: false` |
| Motion / fall flag / gesture | Adapter `motion` events → room state + HA fall binary sensor, flagged source-supplied |
| Pose keypoints | Adapter `pose` events (≤33 finite x/y points) → count in room state; geometry stripped in privacy mode |
| RF room fingerprint | Adapter `fingerprint` events (matched room, similarity, hash, optional embedding) → room state; embedding stripped in privacy mode |
| Environment drift | Adapter `environment` events → room changed flag |
| Smart-home publishing | Export JSON: Home Assistant entities + Matter-ready occupancy/boolean clusters (file download; broker/fabric publishing is the host's job) |
| Transports | JSON file/paste import; WebSocket client to a host-supplied `ws(s)://` bridge; MQTT bridge interface over a host-injected client (`subscribe`/`publish`) — no broker client bundled, nothing auto-connects |
| Demo data | Deterministic simulated feed, labelled `simulated` in every event, panel row, and export |
| Privacy | Privacy mode (default on in the panel) strips pose keypoints and RF embeddings before storage; person identity fields are never accepted or stored |
| Spatial engine underneath | v10 offline worldmap: log-distance path loss, least-squares multilateration + weighted + ARC-Core centroid estimators, Kalman/particle filtering, kNN fingerprint radio map, GeoJSON room inference, continuum structures/geofences/heat, Accuracy Lab |

## Requires upstream hardware / upstream software (not in this repo)

- **Wi-Fi CSI capture itself** — ESP32-S3/C6 node mesh (or research NIC /
  router CSI patches) plus upstream firmware and sensing server. Browsers
  cannot scan Wi-Fi or read channel state, so this repo can never capture
  live RF on its own.
- CSI DSP and models: presence/vitals estimation from subcarrier data,
  contrastive embeddings, per-room adapters, person-count and pose models.
- Cognitum Seed appliance features (persistent vector store, witness
  chain, cog catalog) — commercial upstream layer, separate terms.
- HOMECORE hub, HomeKit/Matter commissioning, HA-DISCO MQTT discovery —
  this repo exports HA/Matter-ready JSON only.
- mmWave/UWB/LiDAR fusion, 3D point clouds, world models, mobile/desktop
  apps, Docker/PyPI/npm distribution of the upstream stack.

To go live: run upstream RuView on ESP32 nodes, bridge its presence /
vitals / motion output to JSON events in the adapter's shape, and feed
them via file import, the WebSocket URL field, or an MQTT client you
inject. Until then every number here is simulated or source-supplied.

## Not claimed

- **Not medical**: breathing/heart-rate values are whatever the source
  claimed, range-checked only. No diagnosis, apnea, or health claim.
- **Not a safety system**: the fall flag is source-supplied; no emergency
  detection or alerting guarantee.
- **Not identity**: no person recognition, re-identification, or tracking
  of named individuals; identity fields are dropped on ingest.
- **Not verified live pose**: pose keypoints are source-supplied points.
  (Upstream itself cautions that live single-ESP32 17-keypoint pose is
  not yet at target accuracy.)
- **Not live RF tracking**: positions in v10 come from simulation,
  imported scans/files, or device GPS unless you connect a real feed.
- No Google Earth, no satellite imagery service (one optional online
  Esri tile layer exists in the RG Fusion prototype only), no backend,
  no multi-user auth.
