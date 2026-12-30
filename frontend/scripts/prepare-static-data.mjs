import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const FRONTEND_ROOT = resolve(__dirname, '..');
const REPO_ROOT = resolve(FRONTEND_ROOT, '..');

const GEOJSON_PATH = resolve(REPO_ROOT, 'database', 'inpe_sample_alerts.geojson');
const CASSETTES_PATH = resolve(REPO_ROOT, 'backend', 'evals', 'recorded_responses.json');
const OUT_DIR = resolve(FRONTEND_ROOT, 'src', 'data');
const OUT_ALERTS_PATH = resolve(OUT_DIR, 'static-inpe-data.json');
const OUT_CASSETTES_PATH = resolve(OUT_DIR, 'static-cassettes.json');

// Matches database/schema.sql illustrative seeded regional baselines
const SEEDED_AREAS = [
  { id: 1, region_code: 'AM-04', name: 'Amazonas Sector 4', ndvi_value: 0.74 },
  { id: 2, region_code: 'PA-09', name: 'Pará Sector 9', ndvi_value: 0.47 },
  { id: 3, region_code: 'MT-03', name: 'Mato Grosso Sector 3', ndvi_value: 0.29 },
  { id: 4, region_code: 'RO-07', name: 'Rondônia Sector 7', ndvi_value: 0.62 },
];

/**
 * TerraPulse area/class severity scale — mirrors backend/ingest_inpe.py:classify_severity.
 */
function classifySeverity(classname, areaKm2) {
  const upper = String(classname || '').toUpperCase();
  if (areaKm2 >= 1.0 || upper.includes('MINERACAO')) return 'Critical';
  if (areaKm2 >= 0.25) return 'High';
  if (areaKm2 >= 0.1 || upper.includes('DEGRADACAO') || upper.includes('CICATRIZ')) return 'Medium';
  return 'Low';
}

function parseDate(raw) {
  const text = String(raw ?? '').trim();
  if (text.length >= 10) return text.slice(0, 10);
  throw new Error(`Invalid INPE alert date: ${JSON.stringify(raw)}`);
}

function computeRingCentroid(ring) {
  if (!Array.isArray(ring) || ring.length === 0) return null;
  let signedArea = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x0, y0] = ring[i];
    const [x1, y1] = ring[i + 1];
    const cross = x0 * y1 - x1 * y0;
    signedArea += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  if (Math.abs(signedArea) > 1e-12) {
    const area = signedArea * 0.5;
    return [Number((cy / (6 * area)).toFixed(5)), Number((cx / (6 * area)).toFixed(5))];
  }
  let sumX = 0;
  let sumY = 0;
  for (const [x, y] of ring) {
    sumX += x;
    sumY += y;
  }
  return [Number((sumY / ring.length).toFixed(5)), Number((sumX / ring.length).toFixed(5))];
}

function computeGeometryCentroid(geometry) {
  if (geometry.type === 'Polygon') {
    return computeRingCentroid(geometry.coordinates[0]);
  }
  if (geometry.type === 'MultiPolygon') {
    let bestRing = null;
    let bestLen = -1;
    for (const poly of geometry.coordinates) {
      const outer = poly[0];
      if (outer && outer.length > bestLen) {
        bestLen = outer.length;
        bestRing = outer;
      }
    }
    return computeRingCentroid(bestRing);
  }
  throw new Error(`Unsupported geometry type: ${geometry.type}`);
}

function normalizeFeature(feature, id) {
  const geometry = feature?.geometry;
  if (!geometry || (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon')) {
    return null;
  }
  const props = feature.properties || {};
  let rawSource = String(props._source || '').toUpperCase();
  if (rawSource !== 'DETER' && rawSource !== 'PRODES') {
    rawSource = 'uuid' in props || 'main_class' in props ? 'PRODES' : 'DETER';
  }
  const source = rawSource === 'PRODES' ? 'PRODES' : 'DETER';
  const biome = String(props._biome || 'Amazon');

  let externalId;
  let state;
  let municipality;
  let classname;
  let areaKm2;
  let viewDate;

  if (source === 'PRODES') {
    externalId = String(props.uuid ?? props.fid ?? feature.id ?? '').trim();
    state = String(props.state ?? '').trim().toUpperCase().slice(0, 4);
    municipality = String(props.municipality ?? '').trim() || null;
    classname = String(props.main_class ?? props.class_name ?? 'DESMATAMENTO').trim().slice(0, 64);
    areaKm2 = Number(props.area_km ?? 0);
    viewDate = parseDate(props.image_date ?? props.publish_year);
  } else {
    externalId = String(props.gid ?? feature.id ?? '').trim();
    state = String(props.uf ?? '').trim().toUpperCase().slice(0, 4);
    municipality = String(props.municipality ?? '').trim() || null;
    classname = String(props.classname ?? 'DESMATAMENTO_CR').trim().slice(0, 64);
    const areaVal = props.areamunkm ?? props.areatotalkm ?? 0;
    areaKm2 = Number(areaVal);
    viewDate = parseDate(props.view_date ?? props.publish_month);
  }

  if (!externalId || state.length < 2) return null;

  const roundedArea = Number(Math.max(areaKm2, 0).toFixed(4));
  const centroid = computeGeometryCentroid(geometry);
  if (!centroid) return null;

  return {
    id,
    source,
    external_id: externalId,
    biome,
    state,
    municipality,
    classname,
    severity: classifySeverity(classname, Math.max(areaKm2, 0)),
    area_km2: roundedArea,
    view_date: viewDate,
    satellite: props.satellite ? String(props.satellite).trim() : null,
    sensor: props.sensor ? String(props.sensor).trim() : null,
    centroid,
    geometry,
  };
}

function main() {
  const geojson = JSON.parse(readFileSync(GEOJSON_PATH, 'utf-8'));
  const features = Array.isArray(geojson.features) ? geojson.features : [];
  const alerts = [];
  let nextId = 1;
  for (const feature of features) {
    const normalized = normalizeFeature(feature, nextId);
    if (normalized) {
      alerts.push(normalized);
      nextId += 1;
    }
  }

  const cassettes = JSON.parse(readFileSync(CASSETTES_PATH, 'utf-8'));

  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(
    OUT_ALERTS_PATH,
    `${JSON.stringify({ alerts, areas: SEEDED_AREAS }, null, 2)}\n`,
    'utf-8'
  );
  writeFileSync(
    OUT_CASSETTES_PATH,
    `${JSON.stringify(cassettes, null, 2)}\n`,
    'utf-8'
  );

  console.log(
    `Prepared static data: ${alerts.length} INPE alerts, ${SEEDED_AREAS.length} NDVI areas, ${(cassettes.cases || []).length} recorded cassettes.`
  );
}

main();
