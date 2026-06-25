"use client";

import { useEffect, useState } from 'react';
import { AlertTriangle, Info, AlertCircle, ShieldAlert } from 'lucide-react';

interface Alert {
  id: number;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  message: string;
  created_at: string;
  region_code: string;
}

const severityConfig = {
  Low: { icon: Info, color: 'text-blue-400', bg: 'bg-blue-400/10', border: 'border-blue-400/20' },
  Medium: { icon: AlertCircle, color: 'text-amber-400', bg: 'bg-amber-400/10', border: 'border-amber-400/20' },
  High: { icon: AlertTriangle, color: 'text-orange-500', bg: 'bg-orange-500/10', border: 'border-orange-500/20' },
  Critical: { icon: ShieldAlert, color: 'text-rose-500', bg: 'bg-rose-500/10', border: 'border-rose-500/30' },
};

export default function AlertConsole() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/alerts`)
      .then(res => res.json())
      .then(data => setAlerts(data))
      .catch(err => console.error("Failed to load alerts:", err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-6 shadow-2xl h-full flex flex-col">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-rose-400" />
          Alert Console
        </h2>
        <span className="px-3 py-1 bg-rose-500/20 text-rose-400 text-xs font-medium rounded-full border border-rose-500/20">
          {alerts.filter(a => a.severity === 'Critical' || a.severity === 'High').length} Active Threats
        </span>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 custom-scrollbar pr-2">
        {loading ? (
          <div className="animate-pulse space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-20 bg-slate-800/50 rounded-xl"></div>
            ))}
          </div>
        ) : alerts.length === 0 ? (
          <div className="text-center text-slate-500 py-10">No alerts detected.</div>
        ) : (
          alerts.map(alert => {
            const config = severityConfig[alert.severity];
            const Icon = config.icon;
            
            return (
              <div key={alert.id} className={`p-4 rounded-xl border ${config.border} ${config.bg} transition-all hover:scale-[1.02] cursor-default`}>
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-lg ${config.bg} border ${config.border}`}>
                    <Icon className={`w-5 h-5 ${config.color}`} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold uppercase tracking-wider ${config.color}`}>
                        {alert.severity} • {alert.region_code}
                      </span>
                      <span className="text-xs text-slate-500">
                        {new Date(alert.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-200 leading-relaxed">
                      {alert.message}
                    </p>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
