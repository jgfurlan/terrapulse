'use client';

import { AlertCircle, AlertTriangle, Info, ShieldAlert } from 'lucide-react';
import { formatInpeClass } from '@/lib/inpeLabels';
import type { InpeAlert } from '@/types/terrapulse';

interface AlertConsoleProps {
  alerts: InpeAlert[];
  loading: boolean;
  error: string | null;
  selectedAlertId: number | null;
  onSelectAlert: (alertId: number) => void;
}

const severityConfig = {
  Low: { icon: Info, color: 'text-sky-400', bg: 'bg-sky-400/10', border: 'border-sky-400/20' },
  Medium: { icon: AlertCircle, color: 'text-amber-400', bg: 'bg-amber-400/10', border: 'border-amber-400/20' },
  High: { icon: AlertTriangle, color: 'text-orange-400', bg: 'bg-orange-400/10', border: 'border-orange-400/25' },
  Critical: { icon: ShieldAlert, color: 'text-rose-400', bg: 'bg-rose-400/10', border: 'border-rose-400/30' },
};

export default function AlertConsole({
  alerts,
  loading,
  error,
  selectedAlertId,
  onSelectAlert,
}: AlertConsoleProps) {
  const activeThreats = alerts.filter(
    (a) => a.severity === 'Critical' || a.severity === 'High'
  ).length;

  return (
    <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-5 shadow-2xl h-full min-h-0 overflow-hidden flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-rose-400" />
          INPE Alert Console
        </h2>
        <span className="px-2.5 py-1 bg-rose-500/20 text-rose-400 text-xs font-medium rounded-full border border-rose-500/20">
          {activeThreats} High/Critical
        </span>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2.5 custom-scrollbar pr-1">
        {loading ? (
          <div className="animate-pulse space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-20 bg-slate-800/50 rounded-xl" />
            ))}
          </div>
        ) : error ? (
          <div
            role="alert"
            className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 text-xs leading-relaxed"
          >
            {error}
          </div>
        ) : alerts.length === 0 ? (
          <div className="text-center text-slate-500 py-10 text-sm">
            No INPE alerts match the current filters.
          </div>
        ) : (
          alerts.map((alert) => {
            const config = severityConfig[alert.severity];
            const Icon = config.icon;
            const isSelected = alert.id === selectedAlertId;
            const classLabel = formatInpeClass(alert.classname);

            return (
              <button
                key={alert.id}
                type="button"
                onClick={() => onSelectAlert(alert.id)}
                className={`w-full text-left p-3.5 rounded-xl border transition-all ${config.border} ${config.bg} ${
                  isSelected ? 'ring-2 ring-emerald-400' : 'hover:border-slate-500'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <div className={`p-1.5 rounded-lg ${config.bg} border ${config.border} mt-0.5`}>
                    <Icon className={`w-4 h-4 ${config.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-bold uppercase tracking-wider ${config.color}`}>
                        #{alert.id} · {alert.source} · {alert.state}
                      </span>
                      <span className="text-[11px] text-slate-400 font-mono">{alert.view_date}</span>
                    </div>
                    <p
                      title={alert.classname}
                      className="mt-1 text-xs text-slate-200 font-medium truncate"
                    >
                      {classLabel} — {alert.area_km2.toFixed(3)} km²
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">
                      {alert.municipality ? `${alert.municipality} · ` : ''}
                      {alert.biome}
                      {alert.satellite ? ` · ${alert.satellite}` : ''}
                    </p>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
