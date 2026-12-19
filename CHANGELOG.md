# Changelog

## 2026-12-18 — README current, website shown, Pages live, RuView tab deleted

- GitHub Pages site is live at https://garebear99.github.io/A-real-time-spatial-signal-intelligence-engine/ and is now linked at the top of the README and set as the repository website.
- README rewritten to current truth: live launcher first, v10 canonical offline engine (not legacy), RG Fusion and Canonical v1 labelled online-tile prototypes, 22/22 tests, honest sensing boundaries (a browser cannot scan Wi-Fi or capture CSI; real CSI needs ESP32-class hardware).
- RuView tab/panel deleted from the v10 UI and root launcher at Gary's order (8f55be5); only the original sensing adapter library and its tests remain.

## 2026-12-18 — v10 canonical front door + RuView-style sensing bridge

- Root `index.html` launcher (dark grid-card presentation) makes the v10 offline engine the canonical front door; RG Fusion and Canonical v1 labelled as online-tile prototypes. Shared house-ad footer wired (`shared-ads.js`, `ad_config.json`, `google_enabled: false`, surface `spatial-engine`, AdSense forbidden on this surface) — house links only, no ad network loaded; v10 itself stays zero-network by default.
- New original RuView-style ingest adapter (`arc_serverless_v10_complete/arc/ruview_adapter.js`) + v10 panel: presence/person-count, breathing & heart rate, motion/fall/gesture, pose keypoints, RF room fingerprint, environment drift — JSON file/paste import with validation, host WebSocket feed, MQTT bridge interface over an injected client, privacy mode (strips pose geometry/RF embeddings; identity fields never stored), Home-Assistant + Matter-ready JSON export, deterministic simulated demo feed labelled simulated. No RuView code copied; upstream RuView / WiFi DensePose by rUv (ruvnet) is MIT, Copyright (c) 2024 rUv. Gap map: `docs/ruview-gap-map.md`. Not medical/safety/identity/live-pose; real CSI needs upstream ESP32 hardware.
- Fixed `arc_serverless_v10_complete/manifest.json`: removed nonexistent `arc/webgl_rf.js`, listed every shipped module/vendor file (35 files, existence-tested).
- Corrected stale docs: v10 is not a centroid-only demo with an `alert()` room stub — it has multilateration, Kalman filtering, real room inference, and a fully offline default mode. README/package description updated; GitHub repo description corrected to match.
- Tests: existing 14 node:test cases plus 8 new adapter tests (`npm test`).

## 2026-11-15 — Heavy cleanup (dissection: `spatial-signal-engine-dissection-2026-11-15.md`)

- Promoted `ARC_Spatial_Intelligence_RG_Fusion_v8_1_Fixed 5` to the canonical full app as `ARC_Spatial_Intelligence_RG_Fusion_v8_9/` (v8 + XYO visual upgrade + v8.9 local address tiling); deleted the plain v8 folder (strict subset, proven by diff).
- Deleted `ARC_v17_gps_fallback_map/` (byte-identical to Canonical v1's app); the v17 shell lives at `ARC_Spatial_Signal_Intelligence_Engine_Canonical_v1/app`.
- Deleted the three `legacy/v10_source/` copies (byte-identical to top-level `arc_serverless_v10_complete/`, which is kept intact as the offline worldmap add-on base).
- Deleted the dead `app/arc/*.js` ES modules in both surviving apps (loaded by nothing; the bundles are the runtime). Deleted the generic `yourname` template `docs/README.md` in both.
- Deleted the duplicate `repo_overview.png` / `repo_traffic.png` sets (kept one set).
- Fixed version drift: v8.9 package is now 8.9.0 (was 4.0.0); each package has a distinct npm name; v8.9 README title fixed (was "RG Fusion v6"); Canonical bundle boot log fixed (`ARC v16 ready` → `ARC v17 ready`).
- Added the `.gitignore` this file previously claimed existed. Corrected the record: no `.github/` workflows were ever added (the 2026-04-03 entry claimed they were).
- Known gaps left open (see the dissection doc §8): no v5 ever existed; the bundles are hand-maintained with no build step; v10's triangulation is a centroid average and its room inference is an `alert()` stub; nothing in the repo is fully offline (all map surfaces fetch remote tiles). *(Superseded later the same day by the v10 offline/continuum rebuild — multilateration, Kalman, real room inference, zero-network default; see 2026-12-18 entry.)*

## 2026-04-03 — Repo public-facing hardening pass

- rewrote root README to reflect the actual prototype package state
- added clearer canonical entry points and quick-start routes
- added ecosystem stack documentation and SEO notes
- added root package.json
- aligned public positioning around prototype + research honesty

All notable changes to this project will be documented in this file.

## v0.1.0 - 2026-04-03

### Added
- Rewrote the README to clearly position the repository as a research / architecture foundation.
- Added MIT license.
- Added contributing, security, and code of conduct files.
- Added initial architecture, roadmap, and math-model docs.

### Changed
- Reframed the project to honestly distinguish current documentation status from future implementation goals.