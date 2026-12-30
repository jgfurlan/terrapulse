import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  buildDatePresets,
  computeTelemetry,
  countActiveFilters,
  describeAlert,
  formatMapLabel,
  formatPolygonCount,
  matchDatePreset,
} from '../src/lib/spatialUiCore.mjs';

const FRONTEND_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { alerts } = JSON.parse(
  readFileSync(resolve(FRONTEND_ROOT, 'src', 'data', 'static-inpe-data.json'), 'utf-8')
);

// Expected values below were worked out separately from the bundled INPE sample, never by the code under test.

// Intent (spatial UI spec, P4): the command-bar KPIs describe the alerts left by the active filters.
test('telemetry is computed from the filtered alerts, not from the whole dataset', () => {
  const all = computeTelemetry(alerts);
  assert.deepEqual(
    { ...all, areaKm2: all.areaKm2.toFixed(4) },
    { alerts: 45, areaKm2: '6.4674', deter: 30, prodes: 15, states: 8, highCritical: 7 }
  );

  const para = computeTelemetry(alerts.filter((a) => a.state === 'PA'));
  assert.deepEqual(
    { ...para, areaKm2: para.areaKm2.toFixed(4) },
    { alerts: 19, areaKm2: '1.5593', deter: 10, prodes: 9, states: 1, highCritical: 2 }
  );

  const cerrado = computeTelemetry(alerts.filter((a) => a.biome === 'Cerrado'));
  assert.deepEqual(
    { ...cerrado, areaKm2: cerrado.areaKm2.toFixed(4) },
    { alerts: 10, areaKm2: '1.5948', deter: 10, prodes: 0, states: 5, highCritical: 1 }
  );

  assert.deepEqual(computeTelemetry([]), {
    alerts: 0,
    areaKm2: 0,
    deter: 0,
    prodes: 0,
    states: 0,
    highCritical: 0,
  });
});

// Intent (spatial UI spec, P4): the mode pill says "X of N" whenever the map shows a subset.
test('polygon count reads "X of N" for a filtered or capped list and plain "N" otherwise', () => {
  assert.equal(formatPolygonCount(45, 45, false), '45 Polygons');
  assert.equal(formatPolygonCount(19, 45, true), '19 of 45 Polygons');
  // Live mode: the API page holds 200 of 1234 matches although no filter is set.
  assert.equal(formatPolygonCount(200, 1234, false), '200 of 1234 Polygons');
  // Live mode before the summary answers: the total is unknown.
  assert.equal(formatPolygonCount(12, null, false), '12 Polygons');
});

// Intent (spatial UI spec, P3): Reset exists only while a filter is active, and a start/end
// date pair is one filter to the person using the bar.
test('active filters are counted the way the bar shows them', () => {
  const none = { state: '', biome: '', source: '', severity: '', startDate: '', endDate: '' };
  assert.equal(countActiveFilters(none), 0);
  assert.equal(
    countActiveFilters({ ...none, state: 'PA', startDate: '2026-01-01', endDate: '2026-12-31' }),
    2
  );
  assert.equal(countActiveFilters({ ...none, endDate: '2025-12-31' }), 1);
});

// Intent (spatial UI spec, P5): the date selector offers ranges that exist in the data.
test('date presets are derived from the first and last observation of the dataset', () => {
  // The bundled sample runs from 2023-07-30 to 2026-06-20.
  const presets = buildDatePresets('2023-07-30', '2026-06-20');
  assert.deepEqual(presets, [
    { id: '2026', label: '2026', startDate: '2026-01-01', endDate: '2026-12-31' },
    { id: '2024-2025', label: '2024–2025', startDate: '2024-01-01', endDate: '2025-12-31' },
    { id: '2023', label: '2023', startDate: '2023-01-01', endDate: '2023-12-31' },
  ]);

  assert.deepEqual(buildDatePresets('2026-02-01', '2026-06-20'), [
    { id: '2026', label: '2026', startDate: '2026-01-01', endDate: '2026-12-31' },
  ]);
  assert.deepEqual(buildDatePresets(null, null), []);

  assert.equal(matchDatePreset(presets, '', ''), '');
  assert.equal(matchDatePreset(presets, '2024-01-01', '2025-12-31'), '2024-2025');
  assert.equal(matchDatePreset(presets, '2024-03-01', '2025-12-31'), 'custom');
});

// Intent (spatial UI spec, P9 and P10): selecting a polygon labels it on the map and opens an
// inspector with every field, the satellite and sensor in full.
test('alert #2 is described in full for the map label and the Technical Inspector', () => {
  const alert = alerts.find((a) => a.id === 2);

  assert.equal(formatMapLabel(alert), '#2 · Cumaru do Norte · 0.121 km²');
  assert.deepEqual(describeAlert(alert), {
    heading: 'Alert #2 · DETER · Critical',
    classLabel: 'Mining',
    classCode: 'MINERACAO',
    location: 'Cumaru do Norte, PA',
    biome: 'Amazon',
    area: '0.121 km² · 12.15 ha',
    observed: '2026-06-16',
    sensor: 'AMAZONIA-1 / WFI',
    wfsId: '18861_curr',
    centroid: '-7.86633°, -50.97734°',
  });
});
