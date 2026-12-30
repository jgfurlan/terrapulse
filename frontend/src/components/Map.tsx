'use client';

import { useEffect, useMemo } from 'react';
import {
  CircleMarker,
  GeoJSON,
  MapContainer,
  Popup,
  TileLayer,
  useMap,
} from 'react-leaflet';
import type { PathOptions } from 'leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { formatInpeClass } from '@/lib/inpeLabels';
import type { InpeAlert } from '@/types/terrapulse';

interface MapProps {
  alerts: InpeAlert[];
  selectedAlertId: number | null;
  onSelectAlert: (alertId: number) => void;
}

const SEVERITY_COLORS: Record<InpeAlert['severity'], string> = {
  Critical: '#f43f5e',
  High: '#f97316',
  Medium: '#f59e0b',
  Low: '#38bdf8',
};

function buildSafePopupNode(props: {
  id: number;
  source: string;
  classname: string;
  severity: string;
  municipality: string | null;
  state: string;
  area_km2: number;
  view_date: string;
}): HTMLElement {
  const container = document.createElement('div');
  container.style.color = '#f1f5f9';
  container.style.fontSize = '12px';
  container.style.lineHeight = '1.45';

  const heading = document.createElement('strong');
  heading.textContent = `Alert #${props.id} · ${props.source}`;
  container.appendChild(heading);

  const classLine = document.createElement('div');
  classLine.title = props.classname;
  classLine.textContent = `${formatInpeClass(props.classname)} (${props.severity})`;
  container.appendChild(classLine);

  const locLine = document.createElement('div');
  const loc = props.municipality ? `${props.municipality}, ${props.state}` : props.state;
  locLine.textContent = `${loc} · ${Number(props.area_km2).toFixed(3)} km²`;
  container.appendChild(locLine);

  const dateLine = document.createElement('div');
  dateLine.textContent = `Observed: ${props.view_date}`;
  container.appendChild(dateLine);

  return container;
}

function MapViewportController({
  alerts,
  selectedAlertId,
}: {
  alerts: InpeAlert[];
  selectedAlertId: number | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (selectedAlertId !== null) {
      const target = alerts.find((a) => a.id === selectedAlertId);
      if (target) {
        map.flyTo(target.centroid, 12, { duration: 0.6 });
        return;
      }
    }

    if (alerts.length > 0) {
      const bounds = L.latLngBounds(alerts.map((a) => a.centroid));
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [36, 36], maxZoom: 9 });
      }
    }
  }, [alerts, selectedAlertId, map]);

  return null;
}

export default function Map({ alerts, selectedAlertId, onSelectAlert }: MapProps) {
  const geoJsonData = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: alerts.map((alert) => ({
        type: 'Feature' as const,
        id: alert.id,
        geometry: alert.geometry,
        properties: {
          id: alert.id,
          source: alert.source,
          biome: alert.biome,
          state: alert.state,
          municipality: alert.municipality,
          classname: alert.classname,
          severity: alert.severity,
          area_km2: alert.area_km2,
          view_date: alert.view_date,
          satellite: alert.satellite,
        },
      })),
    }),
    [alerts]
  );

  // Key only on the alert set (never selectedAlertId) so clicking a polygon updates style
  // without remounting the GeoJSON layer and closing its popup.
  const geoJsonKey = useMemo(
    () => alerts.map((a) => a.id).join(','),
    [alerts]
  );

  const styleFeature = (
    feature: { properties?: { id?: number; severity?: InpeAlert['severity'] } } | undefined
  ): PathOptions => {
    const severity = feature?.properties?.severity ?? 'Medium';
    const isSelected = feature?.properties?.id === selectedAlertId;
    const color = SEVERITY_COLORS[severity];
    return {
      color: isSelected ? '#ffffff' : color,
      weight: isSelected ? 3 : 2,
      fillColor: color,
      fillOpacity: isSelected ? 0.65 : 0.4,
    };
  };

  return (
    <div
      data-testid="inpe-polygon-map"
      className="w-full h-full rounded-2xl overflow-hidden border border-slate-700/50 shadow-2xl relative z-0"
    >
      <MapContainer
        center={[-8.5, -55.0]}
        zoom={5}
        style={{ height: '100%', width: '100%' }}
        className="z-0 terrapulse-map"
      >
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors | INPE TerraBrasilis (CC BY-SA 4.0)'
          className="terrapulse-dark-tiles"
        />

        <MapViewportController alerts={alerts} selectedAlertId={selectedAlertId} />

        {alerts.length > 0 && (
          <GeoJSON
            key={geoJsonKey}
            data={geoJsonData as GeoJSON.GeoJsonObject}
            style={styleFeature}
            onEachFeature={(feature, layer) => {
              const p = feature.properties;
              if (!p) return;
              layer.bindPopup(() => buildSafePopupNode(p));
              layer.on('click', () => onSelectAlert(Number(p.id)));
            }}
          />
        )}

        {/* Centroid halos keep small (<0.1 km²) real INPE polygons visible at country-wide zoom */}
        {alerts.map((alert) => {
          const color = SEVERITY_COLORS[alert.severity];
          const isSelected = alert.id === selectedAlertId;
          return (
            <CircleMarker
              key={alert.id}
              center={alert.centroid}
              radius={isSelected ? 8 : 5}
              pathOptions={{
                color: isSelected ? '#ffffff' : color,
                weight: isSelected ? 2 : 1,
                fillColor: color,
                fillOpacity: 0.75,
              }}
              eventHandlers={{
                click: () => onSelectAlert(alert.id),
              }}
            >
              <Popup>
                <div className="text-slate-100 text-xs leading-relaxed">
                  <div className="font-bold">
                    Alert #{alert.id} · {alert.source} ({alert.biome})
                  </div>
                  <div title={alert.classname}>
                    {formatInpeClass(alert.classname)} · {alert.severity}
                  </div>
                  <div>
                    {alert.municipality ? `${alert.municipality}, ` : ''}
                    {alert.state} · {alert.area_km2.toFixed(3)} km²
                  </div>
                  <div className="text-slate-300">
                    Date: {alert.view_date}
                    {alert.satellite ? ` · ${alert.satellite}` : ''}
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>

      <div
        title="Severity is computed by TerraPulse from area thresholds (>=1.0, >=0.25, >=0.10 km²) and mining class; not an official INPE field."
        className="absolute bottom-10 sm:bottom-7 left-3 z-[400] max-w-[calc(100%-1.5rem)] bg-slate-950/85 backdrop-blur-md border border-slate-700/70 rounded-xl px-3 py-2 text-[11px] text-slate-300 flex flex-wrap items-center gap-x-3 gap-y-1"
      >
        <span className="font-semibold text-slate-200">Severity (TerraPulse, by area)</span>
        {(['Critical', 'High', 'Medium', 'Low'] as const).map((level) => (
          <span key={level} className="flex items-center gap-1">
            <span
              className="w-2.5 h-2.5 rounded-full inline-block"
              style={{ backgroundColor: SEVERITY_COLORS[level] }}
            />
            {level}
          </span>
        ))}
      </div>
    </div>
  );
}
