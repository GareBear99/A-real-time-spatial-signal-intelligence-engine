'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const A = require('../arc/ruview_adapter.js');

test('presence/vitals/motion events normalize and map into room state', () => {
  const s = A.createState();
  const r = A.ingest(s, JSON.stringify({ events: [
    { type: 'presence', room: 'living-room', node_id: 'esp32-1', present: true, person_count: 2, confidence: 0.9 },
    { type: 'vitals', room: 'living-room', breathing_bpm: 14, heart_rate_bpm: 68 },
    { type: 'motion', room: 'living-room', motion_level: 0.4, fall_detected: false, gesture: 'wave' },
  ] }));
  assert.equal(r.accepted, 3); assert.equal(r.rejected.length, 0);
  const room = s.rooms['living-room'];
  assert.equal(room.present, true); assert.equal(room.personCount, 2);
  assert.equal(room.breathingBpm, 14); assert.equal(room.heartRateBpm, 68);
  assert.equal(room.gesture, 'wave');
});

test('invalid events are rejected with reasons, valid siblings still land', () => {
  const s = A.createState();
  const r = A.ingest(s, [
    { type: 'vitals', room: 'x', heart_rate_bpm: 999 },
    { type: 'teleport', room: 'x' },
    { type: 'presence', room: 'x' },
    { type: 'presence', room: 'x', person_count: 1 },
    'not-an-object',
  ]);
  assert.equal(r.accepted, 1); assert.equal(r.rejected.length, 4);
  assert.match(r.rejected[0].errors.join(' '), /heart_rate_bpm/);
  assert.equal(A.ingest(s, '{bad json').rejected.length, 1);
});

test('aliases, fingerprint, pose validation; identity fields never stored', () => {
  const s = A.createState();
  const r = A.ingest(s, [
    { kind: 'fingerprint', room_id: 'bedroom', rf_fingerprint: { matched_room: 'bedroom', similarity: 0.93, hash: 'abc' }, person_name: 'Nobody' },
    { type: 'pose', room: 'bedroom', keypoints: [{ x: 0.5, y: 0.2, name: 'nose' }, [0.4, 0.3]] },
    { type: 'pose', room: 'bedroom', keypoints: [{ x: 'nope', y: 1 }] },
  ]);
  assert.equal(r.accepted, 2); assert.equal(r.rejected.length, 1);
  assert.equal(s.rooms.bedroom.fingerprintSimilarity, 0.93);
  assert.equal(s.rooms.bedroom.poseKeypointCount, 2);
  assert.ok(!JSON.stringify(s).includes('Nobody'));
});

test('privacy mode strips pose keypoints and RF embeddings before storage', () => {
  const s = A.createState({ privacyMode: true });
  A.ingest(s, [
    { type: 'pose', room: 'r', keypoints: [{ x: 1, y: 2 }] },
    { type: 'fingerprint', room: 'r', rf_fingerprint: { hash: 'h', embedding: [0.1, 0.2] } },
  ]);
  assert.equal(s.rooms.r.poseKeypointCount, 0);
  assert.ok(s.events.every((e) => !e.keypoints && !e.embedding && e.privacyStripped));
});

test('smart-home export: HA entities + Matter-ready clusters, honest flags', () => {
  const s = A.createState();
  A.ingest(s, [{ type: 'presence', room: 'Living Room', person_count: 1 },
               { type: 'vitals', room: 'Living Room', breathing_bpm: 13, heart_rate_bpm: 70 }]);
  const out = A.toSmartHomeExport(s, 0);
  const ids = out.home_assistant.entities.map((e) => e.entity_id);
  assert.ok(ids.includes('binary_sensor.arc_living_room_presence'));
  assert.ok(ids.includes('sensor.arc_living_room_heart_rate'));
  const hr = out.home_assistant.entities.find((e) => e.entity_id.endsWith('heart_rate'));
  assert.equal(hr.attributes.validated, false);
  assert.equal(out.matter_ready.endpoints[0].clusters.occupancySensing.occupancy, 1);
  assert.match(out.disclaimer, /Not medical/);
});

test('simulated feed is deterministic and labelled simulated end to end', () => {
  const a = A.createSimulatedFeed(42); const b = A.createSimulatedFeed(42);
  const s = A.createState();
  for (let i = 0; i < 8; i++) {
    const ev = a.next(1000 + i);
    assert.deepEqual(ev, b.next(1000 + i));
    assert.equal(ev.simulated, true);
    assert.equal(A.ingest(s, [ev]).accepted, 1);
  }
  assert.ok(Object.values(s.rooms).every((r) => r.simulated));
  const obs = A.toEngineObservation(A.normalizeEvent(a.next(2000)).event);
  assert.equal(obs.simulated, true); assert.match(obs.source, /simulated/);
});

test('WebSocket bridge validates URL and ingests via injected implementation', () => {
  assert.throws(() => A.connectWebSocket('http://x', { WebSocketImpl: class {} }), /ws:\/\//);
  class FakeWS { constructor(url) { this.url = url; } close() { this.closed = true; } }
  const s = A.createState(); let seen = null;
  const h = A.connectWebSocket('ws://localhost:9000/events', { WebSocketImpl: FakeWS, state: s, onIngest: (r) => { seen = r; } });
  h.socket.onmessage({ data: JSON.stringify({ type: 'presence', room: 'hall', present: true }) });
  assert.equal(seen.accepted, 1); assert.equal(s.rooms.hall.present, true);
  h.close(); assert.equal(h.socket.closed, true);
});

test('MQTT bridge needs an injected client; subscribe/publish round-trip', () => {
  assert.throws(() => A.createMqttBridge(null), /injected client/);
  const subs = {}; const pubs = [];
  const client = { subscribe: (t, cb) => { subs[t] = cb; }, publish: (t, p) => pubs.push([t, p]) };
  const bridge = A.createMqttBridge(client);
  const s = A.createState();
  bridge.subscribe(s);
  subs['arc/ruview/+/event']('arc/ruview/kitchen/event', JSON.stringify({ type: 'motion', room: 'kitchen', motion_level: 0.9 }));
  assert.equal(s.rooms.kitchen.motionLevel, 0.9);
  const payload = bridge.publishExport(s);
  assert.equal(pubs[0][0], 'arc/ruview/export/smart-home');
  assert.equal(JSON.parse(payload).matter_ready.endpoints[0].room, 'kitchen');
});
