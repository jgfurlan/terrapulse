'use client';

import dynamic from 'next/dynamic';
import Dashboard from '@/components/Dashboard';
import AlertConsole from '@/components/AlertConsole';
import AIChat from '@/components/AIChat';

const Map = dynamic(() => import('@/components/Map'), { ssr: false });

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-200 p-4 md:p-6 font-sans selection:bg-emerald-500/30">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-slate-950 -z-10"></div>
      
      <div className="max-w-[1600px] mx-auto space-y-6">
        <header className="flex items-center justify-between py-4 border-b border-slate-800/60 mb-6">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 p-[1px] shadow-lg shadow-emerald-500/20">
              <div className="w-full h-full bg-slate-950 rounded-[11px] flex items-center justify-center">
                <span className="font-bold text-transparent bg-clip-text bg-gradient-to-br from-emerald-400 to-cyan-400 text-xl">T</span>
              </div>
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-cyan-400 tracking-tight">TerraPulse</h1>
              <div className="text-xs text-slate-400 font-medium tracking-wide">GEOSPATIAL MONITORING SYSTEM</div>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-medium">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
              Live Feed
            </div>
          </div>
        </header>

        <Dashboard />

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[600px]">
          <div className="lg:col-span-2 h-full">
            <Map />
          </div>
          <div className="lg:col-span-1 h-full">
            <AlertConsole />
          </div>
          <div className="lg:col-span-1 h-full">
            <AIChat />
          </div>
        </div>
      </div>
    </main>
  );
}
