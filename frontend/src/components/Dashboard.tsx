"use client";

import { useEffect, useState } from 'react';
import { Activity, Map as MapIcon, Satellite } from 'lucide-react';

interface Area {
  id: number;
  region_code: string;
  name: string;
  ndvi_value: number;
}

export default function Dashboard() {
  const [areas, setAreas] = useState<Area[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/areas`)
      .then(res => res.json())
      .then(data => setAreas(data))
      .catch(err => console.error("Failed to load areas:", err))
      .finally(() => setLoading(false));
  }, []);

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

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-6 shadow-xl flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center">
          <Satellite className="w-6 h-6 text-indigo-400" />
        </div>
        <div>
          <p className="text-sm text-slate-400 font-medium">Active Sensors</p>
          <h3 className="text-2xl font-bold text-slate-100">24</h3>
        </div>
      </div>
      
      <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-6 shadow-xl flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center">
          <MapIcon className="w-6 h-6 text-emerald-400" />
        </div>
        <div>
          <p className="text-sm text-slate-400 font-medium">Regions Monitored</p>
          <h3 className="text-2xl font-bold text-slate-100">4</h3>
        </div>
      </div>

      <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-6 shadow-xl flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center">
          <Activity className="w-6 h-6 text-cyan-400" />
        </div>
        <div>
          <p className="text-sm text-slate-400 font-medium">System Status</p>
          <h3 className="text-2xl font-bold text-cyan-400">Optimal</h3>
        </div>
      </div>

      <div className="col-span-1 md:col-span-3 bg-slate-900/50 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-6 shadow-2xl">
        <h2 className="text-lg font-semibold text-slate-100 mb-6">NDVI Metrics by Region</h2>
        
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="w-8 h-8 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {areas.map(area => (
              <div key={area.id} className="bg-slate-800/40 border border-slate-700/50 rounded-xl p-5 hover:bg-slate-800/60 transition-colors">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h4 className="font-medium text-slate-200">{area.region_code}</h4>
                    <p className="text-xs text-slate-500 line-clamp-1">{area.name}</p>
                  </div>
                  <span className={`text-xl font-bold ${getNdviColor(area.ndvi_value)}`}>
                    {area.ndvi_value.toFixed(2)}
                  </span>
                </div>
                
                <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
                  <div 
                    className={`h-full rounded-full ${getNdviBg(area.ndvi_value)}`} 
                    style={{ width: `${Math.min(100, Math.max(0, area.ndvi_value * 100))}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
