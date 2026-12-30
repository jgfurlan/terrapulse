import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  computeAlertSummary,
  filterAlerts,
  runStaticReplayChatCore,
} from '../src/lib/staticEngineCore.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const FRONTEND_ROOT = resolve(__dirname, '..');
const REPO_ROOT = resolve(FRONTEND_ROOT, '..');

const rawGeoJson = JSON.parse(
  readFileSync(resolve(REPO_ROOT, 'database', 'inpe_sample_alerts.geojson'), 'utf-8')
);
const rawCassettes = JSON.parse(
  readFileSync(resolve(REPO_ROOT, 'backend', 'evals', 'recorded_responses.json'), 'utf-8')
);
const staticData = JSON.parse(
  readFileSync(resolve(FRONTEND_ROOT, 'src', 'data', 'static-inpe-data.json'), 'utf-8')
);
const staticCassettes = JSON.parse(
  readFileSync(resolve(FRONTEND_ROOT, 'src', 'data', 'static-cassettes.json'), 'utf-8')
);

// Intent: Static bundle must contain all 45 real INPE polygons from database/inpe_sample_alerts.geojson
test('static INPE bundle matches all 45 real polygons from database/inpe_sample_alerts.geojson', () => {
  assert.equal(rawGeoJson.features.length, 45);
  assert.equal(staticData.alerts.length, 45);
  assert.equal(staticData.areas.length, 4);

  for (let i = 0; i < 45; i += 1) {
    const alert = staticData.alerts[i];
    const sourceFeature = rawGeoJson.features[i];
    assert.equal(alert.id, i + 1);
    assert.deepEqual(alert.geometry, sourceFeature.geometry);
    assert.equal(alert.centroid.length, 2);
    assert.ok(Number.isFinite(alert.centroid[0]) && Number.isFinite(alert.centroid[1]));
    assert.ok(['DETER', 'PRODES'].includes(alert.source));
    assert.ok(['Low', 'Medium', 'High', 'Critical'].includes(alert.severity));
  }

  const summary = computeAlertSummary(staticData.alerts);
  assert.equal(summary.total_alerts, 45);
  assert.ok(summary.states.includes('PA'));
  assert.ok(summary.states.includes('MT'));
  assert.deepEqual(summary.biomes, ['Amazon', 'Cerrado']);
});

// Intent: Browser-side filters must filter by area (state/biome), date, source, and severity
test('browser filterAlerts filters accurately by state, biome, source, severity, and date range', () => {
  const base = {
    state: '',
    biome: '',
    source: '',
    severity: '',
    startDate: '',
    endDate: '',
  };

  assert.equal(filterAlerts(staticData.alerts, base).length, 45);

  const paOnly = filterAlerts(staticData.alerts, { ...base, state: 'PA' });
  assert.ok(paOnly.length > 0 && paOnly.length < 45);
  assert.ok(paOnly.every((a) => a.state === 'PA'));

  const cerradoOnly = filterAlerts(staticData.alerts, { ...base, biome: 'Cerrado' });
  assert.ok(cerradoOnly.length > 0 && cerradoOnly.length < 45);
  assert.ok(cerradoOnly.every((a) => a.biome === 'Cerrado'));

  const prodesOnly = filterAlerts(staticData.alerts, { ...base, source: 'PRODES' });
  assert.ok(prodesOnly.length > 0 && prodesOnly.length < 45);
  assert.ok(prodesOnly.every((a) => a.source === 'PRODES'));

  const criticalOnly = filterAlerts(staticData.alerts, { ...base, severity: 'Critical' });
  assert.ok(criticalOnly.length > 0 && criticalOnly.length < 45);
  assert.ok(criticalOnly.every((a) => a.severity === 'Critical'));

  const dateBounded = filterAlerts(staticData.alerts, {
    ...base,
    startDate: '2024-01-01',
    endDate: '2025-12-31',
  });
  assert.ok(dateBounded.length > 0);
  assert.ok(dateBounded.every((a) => a.view_date >= '2024-01-01' && a.view_date <= '2025-12-31'));

  const combined = filterAlerts(staticData.alerts, {
    ...base,
    state: 'MT',
    source: 'PRODES',
    startDate: '2023-01-01',
  });
  assert.deepEqual(
    combined.map((a) => a.id),
    [22, 29, 21]
  );
});

// Intent: Chat in static mode must only replay recorded_responses.json and match every recorded benchmark case
test('static replay chat matches all 5 recorded_responses.json benchmark cases and declines free-form queries', () => {
  assert.deepEqual(staticCassettes, rawCassettes);
  assert.equal(staticCassettes.cases.length, 5);

  for (const cassette of staticCassettes.cases) {
    const res = runStaticReplayChatCore(
      cassette.question,
      staticData.alerts,
      staticData.areas,
      staticCassettes.cases
    );
    assert.equal(res.status, 'replay_ok');
    assert.equal(res.provider, 'replay');
    assert.equal(res.tool_calls.length, cassette.tool_calls.length);
    assert.equal(res.tool_calls[0].result_count, cassette.expected_result_count);

    const citedIds = res.citations.map((c) => c.id);
    for (const expectedId of cassette.expected_alert_ids) {
      assert.ok(
        citedIds.includes(expectedId),
        `Expected citation #${expectedId} for ${cassette.id}, got ${JSON.stringify(citedIds)}`
      );
    }
  }

  const freeForm = runStaticReplayChatCore(
    'What is the weather in Sao Paulo right now?',
    staticData.alerts,
    staticData.areas,
    staticCassettes.cases
  );
  assert.equal(freeForm.status, 'replay_only');
  assert.equal(freeForm.citations.length, 0);
  assert.equal(freeForm.tool_calls.length, 0);
  assert.match(freeForm.reply, /recorded replay only/i);
  assert.match(freeForm.reply, /never calls a live ai model/i);
});
