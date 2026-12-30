export const INPE_CLASS_LABELS = {
  DESMATAMENTO_CR: 'Clear-cut deforestation',
  DESMATAMENTO_VEG: 'Vegetation suppression',
  DESMATAMENTO: 'Deforestation',
  MINERACAO: 'Mining',
  DEGRADACAO: 'Forest degradation',
  CICATRIZ_DE_QUEIMADA: 'Fire scar',
  CS_DESORDENADO: 'Selective logging (disordered)',
  CS_GEOMETRICO: 'Selective logging (geometric)',
};

export function formatInpeClassWithCode(rawCode) {
  const upper = String(rawCode || '').toUpperCase();
  const label = INPE_CLASS_LABELS[upper];
  return label ? `${label} (${rawCode})` : String(rawCode || '');
}

export function sortAlertsByRecency(alerts) {
  return [...alerts].sort((a, b) => {
    if (a.view_date !== b.view_date) return a.view_date < b.view_date ? 1 : -1;
    if (a.area_km2 !== b.area_km2) return b.area_km2 - a.area_km2;
    return a.id - b.id;
  });
}

export function filterAlerts(alerts, filters) {
  const filtered = alerts.filter((alert) => {
    if (filters.state && alert.state !== filters.state) return false;
    if (filters.biome && alert.biome !== filters.biome) return false;
    if (filters.source && alert.source !== filters.source) return false;
    if (filters.severity && alert.severity !== filters.severity) return false;
    if (filters.startDate && alert.view_date < filters.startDate) return false;
    if (filters.endDate && alert.view_date > filters.endDate) return false;
    return true;
  });
  return sortAlertsByRecency(filtered);
}

export function computeAlertSummary(alerts) {
  const totalArea = alerts.reduce((sum, a) => sum + a.area_km2, 0);
  const statesSet = new Set();
  const biomesSet = new Set();
  const bySourceMap = new Map();

  let minDate = null;
  let maxDate = null;

  for (const a of alerts) {
    statesSet.add(a.state);
    biomesSet.add(a.biome);
    if (!minDate || a.view_date < minDate) minDate = a.view_date;
    if (!maxDate || a.view_date > maxDate) maxDate = a.view_date;

    const current = bySourceMap.get(a.source) ?? { count: 0, area_km2: 0 };
    current.count += 1;
    current.area_km2 += a.area_km2;
    bySourceMap.set(a.source, current);
  }

  const by_source = Array.from(bySourceMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([source, vals]) => ({
      source,
      count: vals.count,
      area_km2: Number(vals.area_km2.toFixed(3)),
    }));

  return {
    total_alerts: alerts.length,
    total_area_km2: Number(totalArea.toFixed(3)),
    states_count: statesSet.size,
    min_date: minDate,
    max_date: maxDate,
    by_source,
    states: Array.from(statesSet).sort(),
    biomes: Array.from(biomesSet).sort(),
  };
}

function toCitation(alert) {
  return {
    id: alert.id,
    source: alert.source,
    external_id: alert.external_id,
    state: alert.state,
    municipality: alert.municipality,
    classname: alert.classname,
    severity: alert.severity,
    area_km2: alert.area_km2,
    view_date: alert.view_date,
  };
}

/**
 * Replays only pre-recorded benchmark cassettes from backend/evals/recorded_responses.json
 * against the bundled 45 INPE polygons in the browser. Never calls a live LLM or remote API.
 */
export function runStaticReplayChatCore(question, alerts, areas, cassettes) {
  const normalized = String(question || '').trim().toLowerCase();
  const matched = cassettes.find((c) => String(c.question || '').trim().toLowerCase() === normalized);

  if (!matched) {
    return {
      reply:
        'Recorded replay only: this static demo replays only the 5 pre-recorded benchmark queries from backend/evals/recorded_responses.json and never calls a live AI model or backend. Choose one of the recorded questions below, or run the full stack locally for live queries.',
      citations: [],
      trace_id: 'static-replay-unmatched',
      provider: 'replay',
      model: 'recorded-responses-v1 (browser)',
      tool_calls: [],
      status: 'replay_only',
    };
  }

  const lines = [];
  const citationsById = new Map();
  const toolCalls = [];

  for (const tc of matched.tool_calls || []) {
    const args = tc.arguments || {};

    if (tc.name === 'search_alerts') {
      const limit = typeof args.limit === 'number' ? args.limit : 10;
      const matchedAlerts = filterAlerts(alerts, {
        state: typeof args.state === 'string' ? args.state.toUpperCase() : '',
        biome: typeof args.biome === 'string' ? args.biome : '',
        source: typeof args.source === 'string' ? args.source.toUpperCase() : '',
        severity: typeof args.severity === 'string' ? args.severity : '',
        startDate: typeof args.start_date === 'string' ? args.start_date : '',
        endDate: typeof args.end_date === 'string' ? args.end_date : '',
      }).slice(0, limit);

      toolCalls.push({
        name: tc.name,
        arguments: args,
        result_count: matchedAlerts.length,
        status: 'ok',
      });

      if (matchedAlerts.length === 0) {
        lines.push('No matching INPE alerts were found for the requested filters.');
      } else {
        lines.push(`Found ${matchedAlerts.length} INPE alerts from the bundled dataset:`);
        for (const a of matchedAlerts.slice(0, 5)) {
          const loc = a.municipality ? `${a.municipality}, ${a.state}` : a.state;
          lines.push(
            `- [#${a.id}] ${a.source} (${formatInpeClassWithCode(a.classname)}, ${a.severity}) in ${loc}: ${a.area_km2.toFixed(3)} km² on ${a.view_date}.`
          );
          citationsById.set(a.id, toCitation(a));
        }
      }
    } else if (tc.name === 'summarize_alerts_by_area') {
      const subset = filterAlerts(alerts, {
        state: typeof args.state === 'string' ? args.state.toUpperCase() : '',
        biome: '',
        source: typeof args.source === 'string' ? args.source.toUpperCase() : '',
        severity: '',
        startDate: typeof args.start_date === 'string' ? args.start_date : '',
        endDate: typeof args.end_date === 'string' ? args.end_date : '',
      });

      const groupMap = new Map();
      for (const a of subset) {
        const key = `${a.state}|${a.source}|${a.biome}`;
        const cur = groupMap.get(key) ?? {
          state: a.state,
          source: a.source,
          biome: a.biome,
          alert_count: 0,
          total_area_km2: 0,
        };
        cur.alert_count += 1;
        cur.total_area_km2 += a.area_km2;
        groupMap.set(key, cur);
      }

      const groups = Array.from(groupMap.values()).sort((a, b) => {
        if (b.total_area_km2 !== a.total_area_km2) return b.total_area_km2 - a.total_area_km2;
        return a.state.localeCompare(b.state);
      });

      const topAlerts = [...subset]
        .sort((a, b) => (b.area_km2 !== a.area_km2 ? b.area_km2 - a.area_km2 : a.id - b.id))
        .slice(0, 5);

      toolCalls.push({
        name: tc.name,
        arguments: args,
        result_count: topAlerts.length,
        status: 'ok',
      });

      if (groups.length === 0) {
        lines.push('No INPE alert summary records matched the requested filters.');
      } else {
        const totalCount = groups.reduce((s, g) => s + g.alert_count, 0);
        const totalKm2 = groups.reduce((s, g) => s + g.total_area_km2, 0);
        lines.push(
          `Summary across ${groups.length} state/source groups: ${totalCount} alerts totaling ${totalKm2.toFixed(3)} km².`
        );
        for (const a of topAlerts.slice(0, 3)) {
          lines.push(
            `- Top alert [#${a.id}] (${a.source}, ${a.state}): ${a.area_km2.toFixed(3)} km² (${formatInpeClassWithCode(a.classname)}, ${a.view_date}).`
          );
          citationsById.set(a.id, toCitation(a));
        }
      }
    } else if (tc.name === 'get_alert_by_id') {
      const alertId = Number(args.alert_id);
      const found = alerts.find((a) => a.id === alertId) ?? null;
      toolCalls.push({
        name: tc.name,
        arguments: args,
        result_count: found ? 1 : 0,
        status: 'ok',
      });
      if (!found) {
        lines.push('The requested alert ID does not exist in the bundled dataset.');
      } else {
        const loc = found.municipality ? `${found.municipality}, ${found.state}` : found.state;
        lines.push(
          `Alert [#${found.id}] is an INPE ${found.source} ${formatInpeClassWithCode(found.classname)} record (${found.severity}) in ${loc}, covering ${found.area_km2.toFixed(3)} km² observed on ${found.view_date} via ${found.satellite || 'INPE'}.`
        );
        citationsById.set(found.id, toCitation(found));
      }
    } else if (tc.name === 'get_biome_areas') {
      const regionCode = typeof args.region_code === 'string' ? args.region_code : '';
      const matchedAreas = regionCode ? areas.filter((a) => a.region_code === regionCode) : areas;
      toolCalls.push({
        name: tc.name,
        arguments: args,
        result_count: matchedAreas.length,
        status: 'ok',
      });
      const summary = matchedAreas.map((a) => `${a.region_code} (${a.ndvi_value.toFixed(2)})`).join(', ');
      lines.push(`Illustrative seeded NDVI baselines (not live satellite readings): ${summary}.`);
    }
  }

  return {
    reply: lines.join('\n'),
    citations: Array.from(citationsById.values()),
    trace_id: `replay-${matched.id}`,
    provider: 'replay',
    model: 'recorded-responses-v1 (browser)',
    tool_calls: toolCalls,
    status: 'replay_ok',
  };
}
