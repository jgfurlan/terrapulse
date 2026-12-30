'use client';

import { useEffect, useState } from 'react';
import { Activity, Map as MapIcon, Satellite, ShieldAlert } from 'lucide-react';
import type { AlertSummary, Area } from '@/types/terrapulse';

interface DashboardProps {
  summary: AlertSummary | null;
  staticAreas?: Area[];
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export default function Dashboard({ summary, staticAreas }: DashboardProps) {
  const [areas, setAreas] = useState<Area[]>(staticAreas ?? []);
  const [loading, setLoading] = useState(!staticAreas);

  useEffect(() => {
    if (staticAreas) {
      setAreas(staticAreas);
      setLoading(false);
      return;
    }
    fetch(`${API_BASE}/api/areas`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data: Area[]) => setAreas(data))
      .catch((err) => console.error('Failed to load areas:', err))
      .finally(() => setLoading(false));
  }, [staticAreas]);

  const getNdviColor = (val: number) => {
    if (val >= 0.6) return 'text-emerald-400';
    if (val >= 0.4) return 'text-amber-400';
    return 'text-rose-400';
  };

  const getNdviBg = (val: number) => {
    if (val >= 0.6) return 'bg-emerald-400';
    if (val >= 0.4) return 'bg-amber-400';
    return 'bg-rose-400';
  };

  const deterCount = summary?.by_source.find((s) => s.source === 'DETER')?.count ?? 0;
  const prodesCount = summary?.by_source.find((s) => s.source === 'PRODES')?.count ?? 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-5 shadow-xl flex items-center gap-4">
        <div className="w-11 h-11 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center">
          <ShieldAlert className="w-5 h-5 text-rose-400" />
        </div>
        <div>
          <p className="text-xs text-slate-400 font-medium">INPE Alerts Loaded</p>
          <h3 className="text-2xl font-bold text-slate-100">{summary?.total_alerts ?? '—'}</h3>
        </div>
      </div>

      <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-5 shadow-xl flex items-center gap-4">
        <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center">
          <Activity className="w-5 h-5 text-amber-400" />
        </div>
        <div>
          <p className="text-xs text-slate-400 font-medium">Total Alert Area</p>
          <h3 className="text-2xl font-bold text-slate-100">
            {summary ? `${summary.total_area_km2.toFixed(2)} km²` : '—'}
          </h3>
        </div>
      </div>

      <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-5 shadow-xl flex items-center gap-4">
        <div className="w-11 h-11 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center">
          <Satellite className="w-5 h-5 text-indigo-400" />
        </div>
        <div>
          <p className="text-xs text-slate-400 font-medium">DETER / PRODES</p>
          <h3 className="text-2xl font-bold text-slate-100">
            {summary ? `${deterCount} / ${prodesCount}` : '—'}
          </h3>
        </div>
      </div>

      <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-5 shadow-xl flex items-center gap-4">
        <div className="w-11 h-11 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center">
          <MapIcon className="w-5 h-5 text-emerald-400" />
        </div>
        <div>
          <p className="text-xs text-slate-400 font-medium">States Covered</p>
          <h3 className="text-2xl font-bold text-emerald-400">{summary?.states_count ?? '—'}</h3>
        </div>
      </div>

      <div className="col-span-1 md:col-span-4 bg-slate-900/50 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-5 shadow-2xl">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h2 className="text-base font-semibold text-slate-100">Illustrative NDVI Baselines</h2>
          <span className="text-xs text-slate-400">
            Seeded regional reference values (not live satellite readings)
          </span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-20">
            <div className="w-7 h-7 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {areas.map((area) => (
              <div
                key={area.id}
                className="bg-slate-800/40 border border-slate-700/50 rounded-xl p-4 hover:bg-slate-800/60 transition-colors"
              >
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h4 className="font-medium text-slate-200">{area.region_code}</h4>
                    <p className="text-xs text-slate-500 line-clamp-1">{area.name}</p>
                  </div>
                  <span className={`text-lg font-bold ${getNdviColor(area.ndvi_value)}`}>
                    {area.ndvi_value.toFixed(2)}
                  </span>
                </div>

                <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
                  <div
                    className={`h-full rounded-full ${getNdviBg(area.ndvi_value)}`}
                    style={{ width: `${Math.min(100, Math.max(0, area.ndvi_value * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
