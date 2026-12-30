'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { Filter, RotateCcw } from 'lucide-react';
import Dashboard from '@/components/Dashboard';
import AlertConsole from '@/components/AlertConsole';
import AIChat from '@/components/AIChat';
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

export default function Home() {
  const [filters, setFilters] = useState<AlertFilters>(INITIAL_FILTERS);
  const [remoteAlerts, setRemoteAlerts] = useState<InpeAlert[]>([]);
  const [remoteSummary, setRemoteSummary] = useState<AlertSummary | null>(null);
  const [loadingAlerts, setLoadingAlerts] = useState(!IS_STATIC_MODE);
  const [apiError, setApiError] = useState<string | null>(null);
  const [selectedAlertId, setSelectedAlertId] = useState<number | null>(null);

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

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setSelectedAlertId(null);
  };

  const handleSelectAlertFromChat = (alertId: number) => {
    if (IS_STATIC_MODE && !alerts.some((a) => a.id === alertId)) {
      setFilters(INITIAL_FILTERS);
    }
    setSelectedAlertId(alertId);
  };

  const hasActiveFilters = Boolean(
    filters.state ||
      filters.biome ||
      filters.source ||
      filters.severity ||
      filters.startDate ||
      filters.endDate
  );

  return (
    <main className="min-h-screen bg-slate-950 text-slate-200 p-4 md:p-6 font-sans selection:bg-emerald-500/30">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-slate-950 -z-10" />

      <div className="max-w-[1600px] mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 py-4 border-b border-slate-800/60">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 p-[1px] shadow-lg shadow-emerald-500/20">
              <div className="w-full h-full bg-slate-950 rounded-[11px] flex items-center justify-center">
                <span className="font-bold text-transparent bg-clip-text bg-gradient-to-br from-emerald-400 to-cyan-400 text-xl">
                  T
                </span>
              </div>
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-cyan-400 tracking-tight">
                TerraPulse
              </h1>
              <div className="text-xs text-slate-400 font-medium tracking-wide">
                INPE DETER / PRODES Geospatial Monitoring
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {IS_STATIC_MODE ? (
              <div
                data-testid="mode-status-badge"
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-sm font-medium"
              >
                <div className="w-2 h-2 rounded-full bg-emerald-400" />
                Static Demo ·{' '}
                {hasActiveFilters && summary
                  ? `${alerts.length} of ${summary.total_alerts} Polygons`
                  : `${alerts.length} Polygons`}
              </div>
            ) : apiError ? (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm font-medium">
                <div className="w-2 h-2 rounded-full bg-rose-400" />
                API Offline
              </div>
            ) : (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-medium">
                <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                PostGIS Live · {alerts.length} Polygons
              </div>
            )}
          </div>
        </header>

        <Dashboard summary={summary} staticAreas={STATIC_AREAS} />

        <section
          aria-label="Alert filters"
          className="bg-slate-900/60 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-4 flex flex-wrap items-end gap-3"
        >
          <div className="flex items-center gap-2 text-slate-300 text-sm font-medium mr-1 self-center">
            <Filter className="w-4 h-4 text-emerald-400" />
            <span>Filter INPE Alerts</span>
          </div>

          <label className="flex flex-col gap-1 text-xs text-slate-400">
            <span>State (UF)</span>
            <select
              aria-label="Filter by state"
              value={filters.state}
              onChange={(e) => setFilters((prev) => ({ ...prev, state: e.target.value }))}
              className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            >
              <option value="">All states</option>
              {(summary?.states || ['AM', 'PA', 'MT', 'RO']).map((uf) => (
                <option key={uf} value={uf}>
                  {uf}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs text-slate-400">
            <span>Biome</span>
            <select
              aria-label="Filter by biome"
              value={filters.biome}
              onChange={(e) => setFilters((prev) => ({ ...prev, biome: e.target.value }))}
              className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            >
              <option value="">All biomes</option>
              {(summary?.biomes || ['Amazon', 'Cerrado']).map((biome) => (
                <option key={biome} value={biome}>
                  {biome}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs text-slate-400">
            <span>Source</span>
            <select
              aria-label="Filter by source"
              value={filters.source}
              onChange={(e) => setFilters((prev) => ({ ...prev, source: e.target.value }))}
              className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            >
              <option value="">DETER + PRODES</option>
              <option value="DETER">DETER</option>
              <option value="PRODES">PRODES</option>
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs text-slate-400">
            <span>Severity</span>
            <select
              aria-label="Filter by severity"
              value={filters.severity}
              onChange={(e) => setFilters((prev) => ({ ...prev, severity: e.target.value }))}
              className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            >
              <option value="">All severities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs text-slate-400">
            <span>Start Date</span>
            <input
              aria-label="Start date"
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters((prev) => ({ ...prev, startDate: e.target.value }))}
              className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs text-slate-400">
            <span>End Date</span>
            <input
              aria-label="End date"
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters((prev) => ({ ...prev, endDate: e.target.value }))}
              className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            />
          </label>

          <button
            type="button"
            onClick={handleResetFilters}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-sm transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 lg:h-[620px] items-stretch">
          <div className="lg:col-span-2 h-[420px] lg:h-full min-h-0 overflow-hidden">
            <Map
              alerts={alerts}
              selectedAlertId={selectedAlertId}
              onSelectAlert={setSelectedAlertId}
            />
          </div>
          <div className="lg:col-span-1 h-[460px] lg:h-full min-h-0 overflow-hidden">
            <AlertConsole
              alerts={alerts}
              loading={loadingAlerts}
              error={apiError}
              selectedAlertId={selectedAlertId}
              onSelectAlert={setSelectedAlertId}
            />
          </div>
          <div className="lg:col-span-1 h-[480px] lg:h-full min-h-0 overflow-hidden">
            <AIChat
              onSelectAlert={handleSelectAlertFromChat}
              isStaticMode={IS_STATIC_MODE}
            />
          </div>
        </div>

        <footer className="text-xs text-slate-400 flex flex-wrap justify-between gap-2 pt-3 border-t border-slate-800/60">
          <span>
            Data source:{' '}
            <a
              href="https://terrabrasilis.dpi.inpe.br/?p=1216"
              target="_blank"
              rel="noreferrer"
              className="text-emerald-400 hover:underline"
            >
              INPE / TerraBrasilis
            </a>{' '}
            — DETER &amp; PRODES (
            <a
              href="https://creativecommons.org/licenses/by-sa/4.0/"
              target="_blank"
              rel="noreferrer"
              className="text-emerald-400 hover:underline"
            >
              CC BY-SA 4.0
            </a>
            ; Assis et al., 2019, ISPRS Int. J. Geo-Inf. 8(11), 513).
          </span>
          <span>
            INPE polygons quantify vegetation cover changes and do not assess legal status.
            Severity is a TerraPulse display scale.
          </span>
        </footer>
      </div>
    </main>
  );
}
