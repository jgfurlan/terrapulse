'use client';

import { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Filter, RotateCcw } from 'lucide-react';
import Dashboard from '@/components/Dashboard';
import AlertConsole from '@/components/AlertConsole';
import AIChat from '@/components/AIChat';
import type { AlertFilters, AlertSummary, InpeAlert } from '@/types/terrapulse';

const Map = dynamic(() => import('@/components/Map'), { ssr: false });

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const INITIAL_FILTERS: AlertFilters = {
  state: '',
  source: '',
  startDate: '',
  endDate: '',
};

export default function Home() {
  const [filters, setFilters] = useState<AlertFilters>(INITIAL_FILTERS);
  const [alerts, setAlerts] = useState<InpeAlert[]>([]);
  const [summary, setSummary] = useState<AlertSummary | null>(null);
  const [loadingAlerts, setLoadingAlerts] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [selectedAlertId, setSelectedAlertId] = useState<number | null>(null);

  useEffect(() => {
    fetch(`${API_BASE}/api/alerts/summary`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: AlertSummary | null) => {
        if (data) setSummary(data);
      })
      .catch((err) => console.error('Failed to load alert summary:', err));
  }, []);

  const fetchAlerts = useCallback(async (activeFilters: AlertFilters, signal: AbortSignal) => {
    setLoadingAlerts(true);
    setApiError(null);
    try {
      const params = new URLSearchParams();
      if (activeFilters.state) params.set('state', activeFilters.state);
      if (activeFilters.source) params.set('source', activeFilters.source);
      if (activeFilters.startDate) params.set('start_date', activeFilters.startDate);
      if (activeFilters.endDate) params.set('end_date', activeFilters.endDate);
      params.set('limit', '200');

      const res = await fetch(`${API_BASE}/api/alerts?${params.toString()}`, { signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: InpeAlert[] = await res.json();
      setAlerts(data);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      console.error('Failed to load INPE alerts:', err);
      setApiError('Could not reach the TerraPulse API. Check that the backend and PostGIS are running.');
      setAlerts([]);
    } finally {
      if (!signal.aborted) {
        setLoadingAlerts(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchAlerts(filters, controller.signal);
    return () => controller.abort();
  }, [filters, fetchAlerts]);

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setSelectedAlertId(null);
  };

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
                INPE DETER / PRODES GEOSPATIAL MONITORING &amp; AI AGENT
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {apiError ? (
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

        <Dashboard summary={summary} />

        <section
          aria-label="Alert filters"
          className="bg-slate-900/60 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-4 flex flex-wrap items-end gap-4"
        >
          <div className="flex items-center gap-2 text-slate-300 text-sm font-medium mr-2 self-center">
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
            <AIChat onSelectAlert={setSelectedAlertId} />
          </div>
        </div>

        <footer className="text-xs text-slate-500 flex flex-wrap justify-between gap-2 pt-2 border-t border-slate-800/60">
          <span>
            Data source: INPE / TerraBrasilis (DETER &amp; PRODES) — CC BY-SA 4.0 (Assis et al., 2019).
          </span>
          <span>
            INPE alerts quantify vegetation cover changes and do not assess legal status.
          </span>
        </footer>
      </div>
    </main>
  );
}
