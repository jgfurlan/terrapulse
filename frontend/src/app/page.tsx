'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import AIChat from '@/components/AIChat';
import AlertConsole from '@/components/AlertConsole';
import CommandBar from '@/components/CommandBar';
import { DEFAULT_BASEMAP } from '@/lib/basemaps';
import {
  buildDatePresets,
  computeTelemetry,
  countActiveFilters,
  formatPolygonCount,
} from '@/lib/spatialUi';
import {
  computeAlertSummary,
  filterAlerts,
  getStaticAlerts,
  getStaticAreas,
} from '@/lib/staticEngine';
import type { AlertFilters, AlertSummary, InpeAlert } from '@/types/terrapulse';

const Map = dynamic(() => import('@/components/Map'), { ssr: false });

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
const IS_STATIC_MODE = process.env.NEXT_PUBLIC_STATIC_MODE === 'true';
const CUSTOM_DATES = 'custom';
const FALLBACK_BIOMES = ['Amazon', 'Cerrado'];

const INITIAL_FILTERS: AlertFilters = {
  state: '',
  biome: '',
  source: '',
  severity: '',
  startDate: '',
  endDate: '',
};

const STATIC_ALERTS = IS_STATIC_MODE ? getStaticAlerts() : [];
const STATIC_AREAS = IS_STATIC_MODE ? getStaticAreas() : undefined;
const STATIC_SUMMARY = IS_STATIC_MODE ? computeAlertSummary(STATIC_ALERTS) : null;

type DockTab = 'alerts' | 'chat';

export default function Home() {
  const [filters, setFilters] = useState<AlertFilters>(INITIAL_FILTERS);
  const [customDates, setCustomDates] = useState(false);
  const [remoteAlerts, setRemoteAlerts] = useState<InpeAlert[]>([]);
  const [remoteSummary, setRemoteSummary] = useState<AlertSummary | null>(null);
  const [loadingAlerts, setLoadingAlerts] = useState(!IS_STATIC_MODE);
  const [apiError, setApiError] = useState<string | null>(null);
  const [selectedAlertId, setSelectedAlertId] = useState<number | null>(null);
  const [dockOpen, setDockOpen] = useState(true);
  const [dockTab, setDockTab] = useState<DockTab>('alerts');

  useEffect(() => {
    if (IS_STATIC_MODE) return;
    fetch(`${API_BASE}/api/alerts/summary`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: AlertSummary | null) => {
        if (data) setRemoteSummary(data);
      })
      .catch((err) => console.error('Failed to load alert summary:', err));
  }, []);

  const fetchAlerts = useCallback(async (activeFilters: AlertFilters, signal: AbortSignal) => {
    setLoadingAlerts(true);
    setApiError(null);
    try {
      const params = new URLSearchParams();
      if (activeFilters.state) params.set('state', activeFilters.state);
      if (activeFilters.biome) params.set('biome', activeFilters.biome);
      if (activeFilters.source) params.set('source', activeFilters.source);
      if (activeFilters.severity) params.set('severity', activeFilters.severity);
      if (activeFilters.startDate) params.set('start_date', activeFilters.startDate);
      if (activeFilters.endDate) params.set('end_date', activeFilters.endDate);
      params.set('limit', '200');

      const res = await fetch(`${API_BASE}/api/alerts?${params.toString()}`, { signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: InpeAlert[] = await res.json();
      setRemoteAlerts(data);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      console.error('Failed to load INPE alerts:', err);
      setApiError('Could not reach the TerraPulse API. Check that the backend and PostGIS are running.');
      setRemoteAlerts([]);
    } finally {
      if (!signal.aborted) {
        setLoadingAlerts(false);
      }
    }
  }, []);

  useEffect(() => {
    if (IS_STATIC_MODE) return;
    const controller = new AbortController();
    fetchAlerts(filters, controller.signal);
    return () => controller.abort();
  }, [filters, fetchAlerts]);

  const alerts = useMemo(
    () => (IS_STATIC_MODE ? filterAlerts(STATIC_ALERTS, filters) : remoteAlerts),
    [filters, remoteAlerts]
  );

  const summary = IS_STATIC_MODE ? STATIC_SUMMARY : remoteSummary;
  const telemetry = useMemo(() => computeTelemetry(alerts), [alerts]);
  const datePresets = useMemo(
    () => buildDatePresets(summary?.min_date ?? null, summary?.max_date ?? null),
    [summary]
  );

  const selectedAlert = useMemo(
    () => alerts.find((a) => a.id === selectedAlertId) ?? null,
    [alerts, selectedAlertId]
  );

  const hasActiveFilters = countActiveFilters(filters) > 0;
  const totalAlerts = summary?.total_alerts ?? null;
  const subsetOf =
    totalAlerts !== null && (hasActiveFilters || alerts.length < totalAlerts) ? totalAlerts : null;

  // A new filter set frames its own alerts, so a selection from the previous set is dropped.
  const handleFilterChange = useCallback((patch: Partial<AlertFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setSelectedAlertId(null);
  }, []);

  const handleDateChoice = useCallback(
    (choice: string) => {
      if (choice === CUSTOM_DATES) {
        setCustomDates(true);
        return;
      }
      const preset = datePresets.find((p) => p.id === choice);
      setCustomDates(false);
      handleFilterChange({
        startDate: preset?.startDate ?? '',
        endDate: preset?.endDate ?? '',
      });
    },
    [datePresets, handleFilterChange]
  );

  const resetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
    setCustomDates(false);
  }, []);

  const handleReset = useCallback(() => {
    resetFilters();
    setSelectedAlertId(null);
  }, [resetFilters]);

  const handleClearSelection = useCallback(() => setSelectedAlertId(null), []);

  const handleSelectAlert = useCallback((alertId: number) => setSelectedAlertId(alertId), []);

  const handleSelectAlertFromChat = useCallback(
    (alertId: number) => {
      // A cited alert hidden by the active filters would otherwise select nothing on the map.
      if (!alerts.some((a) => a.id === alertId)) resetFilters();
      setSelectedAlertId(alertId);
      setDockTab('alerts');
    },
    [alerts, resetFilters]
  );

  const polygonCount = formatPolygonCount(alerts.length, totalAlerts, hasActiveFilters);
  const modeLabel = IS_STATIC_MODE
    ? `Static Demo · ${polygonCount}`
    : apiError
      ? 'API Offline'
      : loadingAlerts && alerts.length === 0
        ? 'PostGIS Live · Loading…'
        : `PostGIS Live · ${polygonCount}`;

  return (
    <div
      className="tp-app"
      data-mode={IS_STATIC_MODE ? 'static' : 'live'}
      data-dock={dockOpen ? 'open' : 'closed'}
      data-tab={dockTab}
    >
      <div className="tp-work">
        <CommandBar
          modeLabel={modeLabel}
          status={apiError ? 'offline' : 'ok'}
          filters={filters}
          customDates={customDates}
          states={summary?.states ?? []}
          biomes={summary?.biomes ?? FALLBACK_BIOMES}
          datePresets={datePresets}
          telemetry={telemetry}
          subsetOf={subsetOf}
          staticAreas={STATIC_AREAS}
          dockOpen={dockOpen}
          onFilterChange={handleFilterChange}
          onDateChoice={handleDateChoice}
          onReset={handleReset}
          onToggleDock={() => setDockOpen((open) => !open)}
        />

        <main className="tp-map-stage" aria-label="INPE polygon map">
          <Map
            alerts={alerts}
            selectedAlertId={selectedAlertId}
            onSelectAlert={handleSelectAlert}
            onClearSelection={handleClearSelection}
            initialBasemap={DEFAULT_BASEMAP}
          />
        </main>

        <aside id="tp-dock" className="tp-dock" data-map-inset="right" aria-label="Alerts and AI agent">
          <div className="tp-tabs" role="group" aria-label="Panel">
            <button
              type="button"
              aria-pressed={dockTab === 'alerts'}
              onClick={() => setDockTab('alerts')}
            >
              Alerts ({alerts.length})
            </button>
            <button
              type="button"
              aria-pressed={dockTab === 'chat'}
              onClick={() => setDockTab('chat')}
            >
              {IS_STATIC_MODE ? 'AI agent · Replay' : 'AI agent'}
            </button>
          </div>

          <AlertConsole
            alerts={alerts}
            highCritical={telemetry.highCritical}
            loading={loadingAlerts}
            error={apiError}
            selectedAlert={selectedAlert}
            onSelectAlert={handleSelectAlert}
            onClearSelection={handleClearSelection}
          />
          <AIChat
            onSelectAlert={handleSelectAlertFromChat}
            isStaticMode={IS_STATIC_MODE}
            bundledAlertCount={STATIC_ALERTS.length}
          />
        </aside>
      </div>

      <footer className="tp-foot">
        <span>
          Data source:{' '}
          <a href="https://terrabrasilis.dpi.inpe.br/?p=1216" target="_blank" rel="noreferrer">
            INPE / TerraBrasilis
          </a>{' '}
          — DETER &amp; PRODES (
          <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">
            CC BY-SA 4.0
          </a>
          ; Assis et al., 2019, ISPRS Int. J. Geo-Inf. 8(11), 513).
        </span>
        <span>
          INPE polygons quantify vegetation cover changes and do not assess legal status. Severity
          is a TerraPulse display scale.
        </span>
      </footer>
    </div>
  );
}
