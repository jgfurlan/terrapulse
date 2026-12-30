'use client';

import { useEffect, useRef } from 'react';
import TechnicalInspector from '@/components/TechnicalInspector';
import { formatInpeClass } from '@/lib/inpeLabels';
import { SEVERITY_COLORS } from '@/lib/severity';
import type { InpeAlert } from '@/types/terrapulse';

interface AlertConsoleProps {
  alerts: InpeAlert[];
  highCritical: number;
  loading: boolean;
  error: string | null;
  selectedAlert: InpeAlert | null;
  onSelectAlert: (alertId: number) => void;
  onClearSelection: () => void;
}

export default function AlertConsole({
  alerts,
  highCritical,
  loading,
  error,
  selectedAlert,
  onSelectAlert,
  onClearSelection,
}: AlertConsoleProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const selectedId = selectedAlert?.id ?? null;

  useEffect(() => {
    const list = listRef.current;
    if (!list || selectedId === null) return;
    const row = list.querySelector<HTMLElement>(`[data-alert-id="${selectedId}"]`);
    if (!row) return;
    // Scroll the list itself: scrollIntoView would also move the page and the dock.
    const above = row.offsetTop < list.scrollTop;
    const below = row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight;
    if (above || below) list.scrollTop = Math.max(0, row.offsetTop - 28);
  }, [selectedId]);

  return (
    <section className="tp-pane tp-pane-alerts" aria-label="INPE alert console">
      <div className="tp-pane-head">
        <h2>INPE alert console</h2>
        <span className="tp-threat-pill tp-mono" data-testid="high-critical-count">
          {highCritical} High / Critical
        </span>
      </div>

      {selectedAlert && <TechnicalInspector alert={selectedAlert} onClose={onClearSelection} />}

      <div ref={listRef} className="tp-list" data-testid="alert-list">
        {loading ? (
          <div className="tp-skeleton" aria-label="Loading INPE alerts">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} />
            ))}
          </div>
        ) : error ? (
          <div role="alert" className="tp-error">
            {error}
          </div>
        ) : alerts.length === 0 ? (
          <div className="tp-empty">No INPE alerts match the current filters.</div>
        ) : (
          alerts.map((alert) => {
            const color = SEVERITY_COLORS[alert.severity];
            const sensor = [alert.satellite, alert.sensor].filter(Boolean).join(' · ') || 'INPE';
            return (
              <button
                key={alert.id}
                type="button"
                className="tp-row"
                data-alert-id={alert.id}
                aria-pressed={alert.id === selectedId}
                onClick={() => onSelectAlert(alert.id)}
              >
                <span className="tp-row-line">
                  <span className="tp-row-id">
                    <i style={{ backgroundColor: color }} aria-hidden="true" />
                    <span className="tp-mono">#{alert.id}</span>
                    {alert.source} · {alert.municipality ? `${alert.municipality}, ` : ''}
                    {alert.state}
                  </span>
                  <span className="tp-row-date tp-mono">{alert.view_date}</span>
                </span>
                <span className="tp-row-line">
                  <span className="tp-row-class" title={alert.classname}>
                    {formatInpeClass(alert.classname)}
                  </span>
                  <span className="tp-row-area tp-mono">{alert.area_km2.toFixed(3)} km²</span>
                </span>
                <span className="tp-row-line tp-row-meta">
                  <span>{alert.biome}</span>
                  <span>{sensor}</span>
                  <span className="tp-row-severity" style={{ color }}>
                    {alert.severity}
                  </span>
                </span>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}
