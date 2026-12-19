'use strict';
/**
 * RuView-style ingest adapter (original code, ARC v10).
 *
 * This module does NOT contain RuView / WiFi DensePose code and does
 * not capture Wi-Fi CSI. It accepts events shaped like the public
 * RuView sensing surface (presence, vitals, motion, pose, RF room
 * fingerprint) from JSON import, an injected WebSocket, or an
 * injected MQTT client supplied by the host page, validates them,
 * and maps them into this engine's room/entity state plus a
 * Home-Assistant / Matter-ready JSON export.
 *
 * Upstream reference: RuView / WiFi DensePose by rUv (ruvnet),
 * MIT License, Copyright (c) 2024 rUv — https://github.com/ruvnet/RuView
 * No upstream code is copied here; the event vocabulary is an
 * interoperability surface only. Not a medical, safety, identity,
 * or live-pose system: values are whatever the source claimed.
 */
(function (root) {
  const TYPES = ['presence', 'vitals', 'motion', 'pose', 'fingerprint', 'environment'];
  const MAX_EVENTS = 200;
  const MAX_KEYPOINTS = 33;

  function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
  function num(v) { const n = typeof v === 'string' ? Number(v) : v; return typeof n === 'number' && Number.isFinite(n) ? n : undefined; }
  function str(v, max) { return typeof v === 'string' && v.trim() ? v.trim().slice(0, max || 80) : undefined; }
  function bool(v) { return typeof v === 'boolean' ? v : undefined; }
  function pick(o, keys) { for (const k of keys) if (o[k] !== undefined) return o[k]; return undefined; }

  function normalizeEvent(raw) {
    const errors = [];
    if (!isObj(raw)) return { ok: false, errors: ['event must be a JSON object'] };
    // Identity is never accepted: drop name/id-of-person fields outright.
    const type = str(pick(raw, ['type', 'kind', 'event_type']), 32);
    if (!type || !TYPES.includes(type.toLowerCase())) {
      errors.push('type must be one of: ' + TYPES.join(', '));
    }
    const room = str(pick(raw, ['room', 'room_id', 'zone']), 64) || 'unknown-room';
    const nodeId = str(pick(raw, ['node_id', 'nodeId', 'node', 'device_id']), 64) || 'unknown-node';
    let ts = pick(raw, ['timestamp', 'ts', 'time']);
    if (typeof ts === 'string') ts = Date.parse(ts);
    if (ts !== undefined && !Number.isFinite(ts)) errors.push('timestamp is not a valid time');
    const confidence = num(pick(raw, ['confidence', 'score']));
    if (confidence !== undefined && (confidence < 0 || confidence > 1)) errors.push('confidence must be between 0 and 1');

    const ev = {
      type: type ? type.toLowerCase() : undefined,
      room, nodeId,
      timestamp: Number.isFinite(ts) ? ts : null,
      confidence: confidence === undefined ? null : confidence,
      simulated: raw.simulated === true || raw.source === 'simulated',
      source: str(raw.source, 32) || (raw.simulated === true ? 'simulated' : 'import'),
    };

    if (ev.type === 'presence') {
      ev.present = bool(pick(raw, ['present', 'presence', 'occupied']));
      const count = num(pick(raw, ['person_count', 'count', 'occupancy', 'people']));
      if (count !== undefined) {
        if (!Number.isInteger(count) || count < 0 || count > 100) errors.push('person_count must be an integer 0..100');
        else ev.personCount = count;
      }
      if (ev.present === undefined && ev.personCount === undefined) errors.push('presence event needs present and/or person_count');
      if (ev.present === undefined && ev.personCount !== undefined) ev.present = ev.personCount > 0;
    }
    if (ev.type === 'vitals') {
      const br = num(pick(raw, ['breathing_bpm', 'respiratory_rate', 'breathing_rate', 'breaths_per_minute']));
      const hr = num(pick(raw, ['heart_rate_bpm', 'heart_rate', 'hr', 'pulse_bpm']));
      if (br !== undefined) { if (br < 0 || br > 60) errors.push('breathing_bpm out of plausible range 0..60'); else ev.breathingBpm = br; }
      if (hr !== undefined) { if (hr < 20 || hr > 220) errors.push('heart_rate_bpm out of plausible range 20..220'); else ev.heartRateBpm = hr; }
      if (ev.breathingBpm === undefined && ev.heartRateBpm === undefined) errors.push('vitals event needs breathing_bpm and/or heart_rate_bpm');
      ev.validated = false; // never medical-grade here
    }
    if (ev.type === 'motion') {
      const level = num(pick(raw, ['motion_level', 'motion', 'activity']));
      if (level !== undefined) { if (level < 0 || level > 1) errors.push('motion_level must be between 0 and 1'); else ev.motionLevel = level; }
      ev.fallDetected = bool(pick(raw, ['fall_detected', 'fall'])) || false;
      ev.gesture = str(raw.gesture, 40) || null;
      if (ev.motionLevel === undefined && !ev.fallDetected && !ev.gesture) errors.push('motion event needs motion_level, fall_detected, or gesture');
    }
    if (ev.type === 'pose') {
      const kp = pick(raw, ['keypoints', 'pose_keypoints', 'joints']);
      if (!Array.isArray(kp) || kp.length === 0 || kp.length > MAX_KEYPOINTS) {
        errors.push('pose event needs 1..' + MAX_KEYPOINTS + ' keypoints');
      } else {
        ev.keypoints = [];
        for (const p of kp) {
          const x = isObj(p) ? num(p.x) : (Array.isArray(p) ? num(p[0]) : undefined);
          const y = isObj(p) ? num(p.y) : (Array.isArray(p) ? num(p[1]) : undefined);
          if (x === undefined || y === undefined) { errors.push('every keypoint needs finite x and y'); break; }
          ev.keypoints.push({ x, y, name: isObj(p) ? (str(p.name, 32) || null) : null });
        }
      }
      ev.livePoseClaim = false; // source-supplied points, not verified live pose
    }
    if (ev.type === 'fingerprint') {
      const fp = isObj(raw.rf_fingerprint) ? raw.rf_fingerprint : raw;
      ev.fingerprintRoom = str(pick(fp, ['matched_room', 'room_match', 'fingerprint_room']), 64) || room;
      const sim = num(pick(fp, ['similarity', 'match_score']));
      if (sim !== undefined) { if (sim < 0 || sim > 1) errors.push('fingerprint similarity must be between 0 and 1'); else ev.similarity = sim; }
      ev.fingerprintHash = str(pick(fp, ['hash', 'fingerprint_hash', 'id']), 128) || null;
      if (Array.isArray(fp.embedding)) {
        if (fp.embedding.length > 512 || fp.embedding.some((v) => num(v) === undefined)) errors.push('embedding must be <=512 finite numbers');
        else ev.embedding = fp.embedding.slice();
      }
      if (!ev.fingerprintHash && ev.similarity === undefined && !ev.embedding) errors.push('fingerprint event needs hash, similarity, or embedding');
    }
    if (ev.type === 'environment') {
      ev.changed = bool(pick(raw, ['changed', 'drift_detected', 'furniture_moved'])) || false;
      ev.note = str(raw.note, 160) || null;
    }
    const lat = num(pick(raw, ['lat', 'latitude'])); const lon = num(pick(raw, ['lon', 'lng', 'longitude']));
    if ((lat === undefined) !== (lon === undefined)) errors.push('lat and lon must come together');
    if (lat !== undefined && lon !== undefined) {
      if (lat < -90 || lat > 90 || lon < -180 || lon > 180) errors.push('lat/lon out of range');
      else { ev.lat = lat; ev.lon = lon; }
    }
    return errors.length ? { ok: false, errors } : { ok: true, errors: [], event: ev };
  }

  function createState(opts) {
    return { privacyMode: !!(opts && opts.privacyMode), rooms: {}, nodes: {}, events: [], accepted: 0, rejected: 0 };
  }

  function applyEvent(state, event) {
    const ev = Object.assign({}, event);
    if (state.privacyMode) {
      // Privacy mode: keep room-level state, drop body geometry and
      // raw RF embeddings before anything is stored or exported.
      delete ev.keypoints; delete ev.embedding;
      ev.privacyStripped = true;
    }
    const room = state.rooms[ev.room] || (state.rooms[ev.room] = {
      room: ev.room, present: null, personCount: null, breathingBpm: null, heartRateBpm: null,
      motionLevel: null, fallDetected: false, gesture: null, fingerprintRoom: null,
      fingerprintSimilarity: null, environmentChanged: false, poseKeypointCount: 0,
      lastSeen: null, lastSource: null, simulated: false,
    });
    if (ev.type === 'presence') { room.present = ev.present; if (ev.personCount !== undefined) room.personCount = ev.personCount; }
    if (ev.type === 'vitals') {
      if (ev.breathingBpm !== undefined) room.breathingBpm = ev.breathingBpm;
      if (ev.heartRateBpm !== undefined) room.heartRateBpm = ev.heartRateBpm;
    }
    if (ev.type === 'motion') {
      if (ev.motionLevel !== undefined) room.motionLevel = ev.motionLevel;
      room.fallDetected = !!ev.fallDetected; room.gesture = ev.gesture;
    }
    if (ev.type === 'pose') room.poseKeypointCount = ev.keypoints ? ev.keypoints.length : 0;
    if (ev.type === 'fingerprint') {
      room.fingerprintRoom = ev.fingerprintRoom;
      room.fingerprintSimilarity = ev.similarity === undefined ? null : ev.similarity;
    }
    if (ev.type === 'environment') room.environmentChanged = !!ev.changed;
    room.lastSeen = ev.timestamp; room.lastSource = ev.source; room.simulated = !!ev.simulated;
    state.nodes[ev.nodeId] = { nodeId: ev.nodeId, room: ev.room, lastSeen: ev.timestamp, simulated: !!ev.simulated };
    state.events.push(ev);
    if (state.events.length > MAX_EVENTS) state.events.splice(0, state.events.length - MAX_EVENTS);
    state.accepted += 1;
    return state;
  }

  function ingest(state, input) {
    let list = input;
    if (typeof input === 'string') {
      try { list = JSON.parse(input); } catch (e) { return { accepted: 0, rejected: [{ index: -1, errors: ['invalid JSON: ' + e.message] }] }; }
    }
    if (isObj(list) && Array.isArray(list.events)) list = list.events;
    if (isObj(list)) list = [list];
    if (!Array.isArray(list)) return { accepted: 0, rejected: [{ index: -1, errors: ['input must be an event, an array, or {events:[...]}'] }] };
    const rejected = []; let accepted = 0;
    list.forEach((raw, index) => {
      const r = normalizeEvent(raw);
      if (!r.ok) { rejected.push({ index, errors: r.errors }); state.rejected += 1; }
      else { applyEvent(state, r.event); accepted += 1; }
    });
    return { accepted, rejected };
  }

  /** Map one normalized event onto this engine's entity/observation shape. */
  function toEngineObservation(ev) {
    return {
      deviceId: 'ruview-bridge:' + ev.room,
      source: ev.simulated ? 'ruview-bridge-simulated' : 'ruview-bridge',
      simulated: !!ev.simulated,
      timestamp: ev.timestamp,
      lat: ev.lat === undefined ? null : ev.lat,
      lon: ev.lon === undefined ? null : ev.lon,
      room: ev.room, nodeId: ev.nodeId, kind: ev.type,
      confidence: ev.confidence,
    };
  }

  function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'room'; }

  /** Home Assistant entity list + Matter-ready cluster JSON. Export only —
   *  publishing to a broker / Matter fabric is the host's job. */
  function toSmartHomeExport(state, now) {
    const entities = []; const matterRooms = [];
    for (const room of Object.values(state.rooms)) {
      const id = slug(room.room);
      entities.push({ entity_id: 'binary_sensor.arc_' + id + '_presence', state: room.present ? 'on' : 'off', attributes: { room: room.room, simulated: room.simulated, source: room.lastSource } });
      if (room.personCount !== null) entities.push({ entity_id: 'sensor.arc_' + id + '_person_count', state: room.personCount, attributes: { room: room.room } });
      if (room.breathingBpm !== null) entities.push({ entity_id: 'sensor.arc_' + id + '_breathing_rate', state: room.breathingBpm, attributes: { unit_of_measurement: 'breaths/min', validated: false, note: 'source-supplied, not a medical measurement' } });
      if (room.heartRateBpm !== null) entities.push({ entity_id: 'sensor.arc_' + id + '_heart_rate', state: room.heartRateBpm, attributes: { unit_of_measurement: 'bpm', validated: false, note: 'source-supplied, not a medical measurement' } });
      entities.push({ entity_id: 'binary_sensor.arc_' + id + '_fall_detected', state: room.fallDetected ? 'on' : 'off', attributes: { room: room.room, note: 'source-supplied flag, not a safety system' } });
      matterRooms.push({
        room: room.room,
        clusters: {
          occupancySensing: { occupancy: room.present ? 1 : 0, personCount: room.personCount },
          booleanState: { stateValue: !!room.present },
        },
        simulated: room.simulated,
      });
    }
    return {
      generated_at: new Date(now || Date.now()).toISOString(),
      privacy_mode: state.privacyMode,
      disclaimer: 'ARC spatial engine export of source-supplied events. Not medical, safety, identity, or verified live-pose data.',
      home_assistant: { entities },
      matter_ready: { endpoints: matterRooms },
    };
  }

  /** Deterministic, clearly-labelled simulated feed for demos/tests. */
  function createSimulatedFeed(seed) {
    let s = (seed >>> 0) || 12345; let tick = 0;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const rooms = ['living-room', 'bedroom', 'hallway'];
    return {
      simulated: true,
      next(timestamp) {
        tick += 1;
        const room = rooms[tick % rooms.length];
        const base = { room, node_id: 'sim-node-' + (tick % 3 + 1), timestamp: timestamp || null, simulated: true, source: 'simulated' };
        const kind = tick % 4;
        if (kind === 0) return Object.assign(base, { type: 'presence', present: true, person_count: 1 + Math.floor(rnd() * 2), confidence: 0.8 });
        if (kind === 1) return Object.assign(base, { type: 'vitals', breathing_bpm: Math.round(12 + rnd() * 6), heart_rate_bpm: Math.round(62 + rnd() * 18), confidence: 0.6 });
        if (kind === 2) return Object.assign(base, { type: 'motion', motion_level: Math.round(rnd() * 100) / 100, fall_detected: false, gesture: null });
        return Object.assign(base, { type: 'fingerprint', rf_fingerprint: { matched_room: room, similarity: Math.round((0.7 + rnd() * 0.3) * 100) / 100, hash: 'sim-' + room } });
      },
    };
  }

  /** WebSocket bridge: host supplies the URL (and optionally a WebSocket
   *  constructor for tests). Nothing connects until this is called. */
  function connectWebSocket(url, opts) {
    opts = opts || {};
    if (!/^wss?:\/\//.test(String(url || ''))) throw new Error('WebSocket URL must start with ws:// or wss://');
    const WS = opts.WebSocketImpl || root.WebSocket;
    if (!WS) throw new Error('no WebSocket implementation available in this environment');
    const socket = new WS(url);
    socket.onmessage = (msg) => {
      const data = msg && msg.data !== undefined ? msg.data : msg;
      if (opts.state) { const r = ingest(opts.state, typeof data === 'string' ? data : String(data)); if (opts.onIngest) opts.onIngest(r); }
      else if (opts.onMessage) opts.onMessage(data);
    };
    if (opts.onOpen) socket.onopen = opts.onOpen;
    if (opts.onError) socket.onerror = opts.onError;
    return { socket, close() { if (socket.close) socket.close(); } };
  }

  /** MQTT bridge interface: the host injects any MQTT client exposing
   *  subscribe(topic, cb) / publish(topic, payload). No broker client is
   *  bundled and no connection is made by this module. */
  function createMqttBridge(client, opts) {
    opts = opts || {};
    if (!client || typeof client.subscribe !== 'function' || typeof client.publish !== 'function') {
      throw new Error('MQTT bridge needs an injected client with subscribe() and publish()');
    }
    const prefix = opts.topicPrefix || 'arc/ruview';
    return {
      topicPrefix: prefix,
      subscribe(state, onIngest) {
        client.subscribe(prefix + '/+/event', (topic, payload) => {
          const text = typeof payload === 'string' ? payload : String(payload);
          const r = ingest(state, text);
          if (onIngest) onIngest(r, topic);
        });
      },
      publishExport(state) {
        const payload = JSON.stringify(toSmartHomeExport(state));
        client.publish(prefix + '/export/smart-home', payload);
        return payload;
      },
    };
  }

  const api = { TYPES, normalizeEvent, createState, applyEvent, ingest, toEngineObservation, toSmartHomeExport, createSimulatedFeed, connectWebSocket, createMqttBridge };
  root.WorldmapRuViewAdapter = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
