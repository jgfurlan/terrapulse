'use client';

import { useEffect, useRef, useState } from 'react';
import { countActiveFilters, matchDatePreset } from '@/lib/spatialUi';
import { SEVERITY_LEVELS } from '@/lib/severity';
import type { AlertFilters, Area, DatePreset, Telemetry } from '@/types/terrapulse';

interface CommandBarProps {
  modeLabel: string;
  status: 'ok' | 'offline';
  filters: AlertFilters;
  customDates: boolean;
  states: string[];
  biomes: string[];
  datePresets: DatePreset[];
  telemetry: Telemetry;
  /** Size of the whole dataset while the map shows only part of it; null when it shows all. */
  subsetOf: number | null;
  staticAreas?: Area[];
  dockOpen: boolean;
  onFilterChange: (patch: Partial<AlertFilters>) => void;
  onDateChoice: (choice: string) => void;
  onReset: () => void;
  onToggleDock: () => void;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
const CUSTOM_DATES = 'custom';

function ndviColor(value: number): string {
  if (value >= 0.6) return '#10b981';
  if (value >= 0.4) return '#f59e0b';
  return '#f43f5e';
}

export default function CommandBar({
  modeLabel,
  status,
  filters,
  customDates,
  states,
  biomes,
  datePresets,
  telemetry,
  subsetOf,
  staticAreas,
  dockOpen,
  onFilterChange,
  onDateChoice,
  onReset,
  onToggleDock,
}: CommandBarProps) {
  const [areas, setAreas] = useState<Area[]>(staticAreas ?? []);
  const [ndviOpen, setNdviOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const ndviRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (staticAreas) return;
    fetch(`${API_BASE}/api/areas`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data: Area[]) => setAreas(data))
      .catch((err) => console.error('Failed to load areas:', err));
  }, [staticAreas]);

  useEffect(() => {
    if (!ndviOpen) return;
    const closeOnOutsidePress = (event: PointerEvent) => {
      if (!ndviRef.current?.contains(event.target as Node)) setNdviOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setNdviOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsidePress);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePress);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [ndviOpen]);

  const activeFilters = countActiveFilters(filters);
  const dateChoice = customDates
    ? CUSTOM_DATES
    : matchDatePreset(datePresets, filters.startDate, filters.endDate);

  return (
    <header
      className="tp-hud"
      data-map-inset="top"
      data-filters={filtersOpen ? 'open' : 'closed'}
    >
      <div className="tp-hud-row">
        <div className="tp-brand">
          <span className="tp-logo" aria-hidden="true">
            <span>T</span>
          </span>
          <div className="tp-brand-text">
            <h1>TerraPulse</h1>
            <p className="tp-brand-sub">INPE DETER · PRODES</p>
          </div>
        </div>

        <span
          className="tp-mode-pill"
          data-testid="mode-status-badge"
          data-status={status}
        >
          <i aria-hidden="true" />
          {modeLabel}
        </span>

        <button
          type="button"
          className="tp-btn tp-filters-toggle"
          aria-expanded={filtersOpen}
          aria-controls="tp-filters"
          data-lit={activeFilters > 0}
          onClick={() => setFiltersOpen((open) => !open)}
        >
          {activeFilters > 0 ? `Filters (${activeFilters})` : 'Filters'}
        </button>

        <div id="tp-filters" className="tp-filters" role="group" aria-label="Alert filters">
          <select
            aria-label="Filter by state"
            value={filters.state}
            onChange={(e) => onFilterChange({ state: e.target.value })}
          >
            <option value="">All states ({states.length})</option>
            {states.map((uf) => (
              <option key={uf} value={uf}>
                {uf}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by biome"
            value={filters.biome}
            onChange={(e) => onFilterChange({ biome: e.target.value })}
          >
            <option value="">All biomes</option>
            {biomes.map((biome) => (
              <option key={biome} value={biome}>
                {biome}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by source"
            value={filters.source}
            onChange={(e) => onFilterChange({ source: e.target.value })}
          >
            <option value="">DETER + PRODES</option>
            <option value="DETER">DETER</option>
            <option value="PRODES">PRODES</option>
          </select>

          <select
            aria-label="Filter by severity"
            value={filters.severity}
            onChange={(e) => onFilterChange({ severity: e.target.value })}
          >
            <option value="">All severities</option>
            {SEVERITY_LEVELS.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by date"
            value={dateChoice}
            onChange={(e) => onDateChoice(e.target.value)}
          >
            <option value="">All dates</option>
            {datePresets.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
            <option value={CUSTOM_DATES}>Custom range…</option>
          </select>

          {dateChoice === CUSTOM_DATES && (
            <>
              <input
                type="date"
                className="tp-mono"
                aria-label="Start date"
                value={filters.startDate}
                max={filters.endDate || undefined}
                onChange={(e) => onFilterChange({ startDate: e.target.value })}
              />
              <input
                type="date"
                className="tp-mono"
                aria-label="End date"
                value={filters.endDate}
                min={filters.startDate || undefined}
                onChange={(e) => onFilterChange({ endDate: e.target.value })}
              />
            </>
          )}

          {activeFilters > 0 && (
            <button type="button" className="tp-btn" onClick={onReset}>
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="tp-hud-row tp-hud-telemetry">
        <dl className="tp-kpis">
          <div className="tp-kpi">
            <dt>Alerts</dt>
            <dd className="tp-mono" data-testid="kpi-alerts">
              {telemetry.alerts}
              {subsetOf !== null && <small> / {subsetOf}</small>}
            </dd>
          </div>
          <div className="tp-kpi">
            <dt>Alert area</dt>
            <dd className="tp-mono" data-testid="kpi-area">
              {telemetry.areaKm2.toFixed(2)} km²
            </dd>
          </div>
          <div className="tp-kpi">
            <dt>DETER / PRODES</dt>
            <dd className="tp-mono" data-testid="kpi-sources">
              {telemetry.deter} / {telemetry.prodes}
            </dd>
          </div>
          <div className="tp-kpi">
            <dt>States</dt>
            <dd className="tp-mono" data-testid="kpi-states">
              {telemetry.states}
            </dd>
          </div>
        </dl>

        <div className="tp-hud-end" ref={ndviRef}>
          <button
            type="button"
            className="tp-btn"
            aria-expanded={ndviOpen}
            aria-controls="tp-ndvi"
            onClick={() => setNdviOpen((open) => !open)}
          >
            {areas.length > 0 ? `NDVI baselines (${areas.length})` : 'NDVI baselines'}
          </button>
          <button
            type="button"
            className="tp-btn tp-dock-toggle"
            aria-expanded={dockOpen}
            aria-controls="tp-dock"
            onClick={onToggleDock}
          >
            {dockOpen ? 'Hide panel' : 'Show panel'}
          </button>

          {ndviOpen && (
            <div id="tp-ndvi" className="tp-popover" role="region" aria-label="Illustrative NDVI baselines">
              <h2>Illustrative NDVI baselines</h2>
              <p>Seeded regional reference values (not live satellite readings)</p>
              <ul>
                {areas.map((area) => (
                  <li key={area.id}>
                    <div className="tp-ndvi-line">
                      <b>{area.region_code}</b>
                      <span>{area.name}</span>
                      <strong className="tp-mono" style={{ color: ndviColor(area.ndvi_value) }}>
                        {area.ndvi_value.toFixed(2)}
                      </strong>
                    </div>
                    <div className="tp-ndvi-bar">
                      <i
                        style={{
                          width: `${Math.min(100, Math.max(0, area.ndvi_value * 100))}%`,
                          backgroundColor: ndviColor(area.ndvi_value),
                        }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
