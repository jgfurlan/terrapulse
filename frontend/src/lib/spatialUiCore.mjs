import { formatInpeClass } from './inpeLabelsCore.mjs';

export function countActiveFilters(filters) {
  let count = 0;
  if (filters.state) count += 1;
  if (filters.biome) count += 1;
  if (filters.source) count += 1;
  if (filters.severity) count += 1;
  // A start/end pair is one date filter to the person using the bar.
  if (filters.startDate || filters.endDate) count += 1;
  return count;
}

/**
 * KPIs for exactly the alerts currently on the map, so the command bar can never
 * disagree with the polygons and the list beside it.
 */
export function computeTelemetry(alerts) {
  const states = new Set();
  const telemetry = { alerts: alerts.length, areaKm2: 0, deter: 0, prodes: 0, states: 0, highCritical: 0 };
  for (const alert of alerts) {
    // Summed unrounded: rounding here and again for display can move the last digit shown.
    telemetry.areaKm2 += alert.area_km2;
    if (alert.source === 'DETER') telemetry.deter += 1;
    if (alert.source === 'PRODES') telemetry.prodes += 1;
    if (alert.severity === 'High' || alert.severity === 'Critical') telemetry.highCritical += 1;
    states.add(alert.state);
  }
  telemetry.states = states.size;
  return telemetry;
}

export function formatPolygonCount(shown, total, hasActiveFilters) {
  const known = typeof total === 'number';
  // "X of N" also covers a live result capped by the API page size, not only filters.
  if (known && (hasActiveFilters || shown < total)) return `${shown} of ${total} Polygons`;
  return `${shown} Polygons`;
}

/**
 * Ranges come from the dataset's own first and last observation, so the options
 * stay valid for whatever the live database has ingested.
 */
export function buildDatePresets(minDate, maxDate) {
  const minYear = Number(String(minDate || '').slice(0, 4));
  const maxYear = Number(String(maxDate || '').slice(0, 4));
  if (!minYear || !maxYear || minYear > maxYear) return [];

  const span = (from, to) => ({
    id: from === to ? String(to) : `${from}-${to}`,
    label: from === to ? String(to) : `${from}–${to}`,
    startDate: `${from}-01-01`,
    endDate: `${to}-12-31`,
  });

  const presets = [span(maxYear, maxYear)];
  if (minYear <= maxYear - 1) presets.push(span(Math.max(minYear, maxYear - 2), maxYear - 1));
  if (minYear <= maxYear - 3) presets.push(span(minYear, maxYear - 3));
  return presets;
}

export function matchDatePreset(presets, startDate, endDate) {
  if (!startDate && !endDate) return '';
  const hit = presets.find((p) => p.startDate === startDate && p.endDate === endDate);
  return hit ? hit.id : 'custom';
}

export function formatMapLabel(alert) {
  return `#${alert.id} · ${alert.municipality || alert.state} · ${alert.area_km2.toFixed(3)} km²`;
}

export function describeAlert(alert) {
  return {
    heading: `Alert #${alert.id} · ${alert.source} · ${alert.severity}`,
    classLabel: formatInpeClass(alert.classname),
    classCode: alert.classname,
    location: alert.municipality ? `${alert.municipality}, ${alert.state}` : alert.state,
    biome: alert.biome,
    // 1 km² = 100 ha. Two decimals of a hectare keep the precision INPE publishes (0.0001 km²).
    area: `${alert.area_km2.toFixed(3)} km² · ${(alert.area_km2 * 100).toFixed(2)} ha`,
    observed: alert.view_date,
    sensor: [alert.satellite, alert.sensor].filter(Boolean).join(' / ') || 'Not reported',
    wfsId: alert.external_id,
    centroid: `${alert.centroid[0].toFixed(5)}°, ${alert.centroid[1].toFixed(5)}°`,
  };
}
