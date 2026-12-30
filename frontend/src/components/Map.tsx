'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CircleMarker, GeoJSON, MapContainer, TileLayer, Tooltip } from 'react-leaflet';
import type { LatLngBoundsLiteral, Map as LeafletMap, PathOptions } from 'leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { BASEMAPS, DEFAULT_BASEMAP, getBasemap } from '@/lib/basemaps';
import { SEVERITY_COLORS, SEVERITY_LEVELS } from '@/lib/severity';
import { formatMapLabel } from '@/lib/spatialUi';
import type { BasemapId, InpeAlert } from '@/types/terrapulse';

interface MapProps {
  alerts: InpeAlert[];
  selectedAlertId: number | null;
  onSelectAlert: (alertId: number) => void;
  onClearSelection: () => void;
  initialBasemap?: BasemapId;
}

interface ScaleReading {
  label: string;
  widthPx: number;
}

const BRAZIL_BOUNDS: LatLngBoundsLiteral = [
  [-33.75, -73.99],
  [5.27, -34.79],
];

const MIN_ZOOM = 3;
const MAX_ZOOM = 18;
const OVERVIEW_MAX_ZOOM = 9;
// Close enough that a 0.1 km² polygon is tens of pixels wide while its surroundings stay readable.
const FOCUS_MAX_ZOOM = 14;
// From this zoom on the real polygon is large enough to read without its centroid dot.
const POLYGON_READABLE_ZOOM = 11;
// Must match the phone breakpoint in globals.css.
const PHONE_QUERY = '(max-width: 768px)';
const VIEW_MARGIN_PX = 28;
// The pinned label sits above the selected polygon; without this room the command bar hides it.
const PINNED_LABEL_ROOM_PX = 44;
const SELECTION_RING_RADIUS_PX = 20;
const LABEL_GAP_PX = 6;
const SCALE_MAX_PX = 64;

/**
 * Whole zoom levels keep raster tiles sharp and seamless. On a phone the free band of map is
 * so short that the next whole level down leaves the alerts in its middle third, so fits may
 * stop at half levels there.
 */
function pickZoomSnap(): number {
  return window.matchMedia(PHONE_QUERY).matches ? 0.5 : 1;
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * How much of each map edge is covered by floating chrome (command bar, dock, legend).
 * Fitting inside what is left keeps a selected polygon centred in the map the person can see.
 */
function measureCoveredEdges(container: HTMLElement) {
  const box = container.getBoundingClientRect();
  const covered = { top: 0, right: 0, bottom: 0 };

  document.querySelectorAll<HTMLElement>('[data-map-inset]').forEach((el) => {
    const r = el.getBoundingClientRect();
    const overlaps =
      r.width > 0 &&
      r.height > 0 &&
      r.bottom > box.top &&
      r.top < box.bottom &&
      r.right > box.left &&
      r.left < box.right;
    if (!overlaps) return;

    const side = el.dataset.mapInset;
    if (side === 'top') covered.top = Math.max(covered.top, r.bottom - box.top);
    if (side === 'right') covered.right = Math.max(covered.right, box.right - r.left);
    if (side === 'bottom') covered.bottom = Math.max(covered.bottom, box.bottom - r.top);
  });

  // Never let chrome claim so much that Leaflet has no room left to fit into.
  return {
    top: Math.min(covered.top, box.height * 0.4),
    right: Math.min(covered.right, box.width * 0.6),
    bottom: Math.min(covered.bottom, box.height * 0.35),
  };
}

function readScale(map: LeafletMap): ScaleReading {
  const y = map.getSize().y / 2;
  const meters = map.distance(
    map.containerPointToLatLng([0, y]),
    map.containerPointToLatLng([SCALE_MAX_PX, y])
  );
  const magnitude = 10 ** Math.floor(Math.log10(meters));
  const lead = meters / magnitude;
  const rounded = (lead >= 5 ? 5 : lead >= 3 ? 3 : lead >= 2 ? 2 : 1) * magnitude;
  return {
    label: rounded >= 1000 ? `${rounded / 1000} km` : `${rounded} m`,
    widthPx: Math.round((SCALE_MAX_PX * rounded) / meters),
  };
}

export default function Map({
  alerts,
  selectedAlertId,
  onSelectAlert,
  onClearSelection,
  initialBasemap = DEFAULT_BASEMAP,
}: MapProps) {
  const [map, setMap] = useState<LeafletMap | null>(null);
  const [basemapId, setBasemapId] = useState<BasemapId>(initialBasemap);
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [scale, setScale] = useState<ScaleReading | null>(null);
  // Leaflet reads its animation and snap options once, when the map is created.
  const [reduceMotion] = useState(prefersReducedMotion);
  const [zoomSnap] = useState(pickZoomSnap);
  const hasFramedRef = useRef(false);
  const pinnedTooltipRef = useRef<L.Tooltip | null>(null);
  const onSelectRef = useRef(onSelectAlert);

  useEffect(() => {
    onSelectRef.current = onSelectAlert;
  }, [onSelectAlert]);

  const basemap = getBasemap(basemapId);
  const selectedAlert = useMemo(
    () => alerts.find((a) => a.id === selectedAlertId) ?? null,
    [alerts, selectedAlertId]
  );

  const geoJsonData = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: alerts.map((alert) => ({
        type: 'Feature' as const,
        id: alert.id,
        geometry: alert.geometry,
        properties: { id: alert.id, severity: alert.severity },
      })),
    }),
    [alerts]
  );

  const selectedBounds = useMemo(
    () =>
      selectedAlert
        ? L.geoJSON(selectedAlert.geometry as GeoJSON.GeoJsonObject).getBounds()
        : null,
    [selectedAlert]
  );

  const selectedNorthEdge = useMemo(
    () =>
      selectedBounds
        ? L.latLng(selectedBounds.getNorth(), selectedBounds.getCenter().lng)
        : null,
    [selectedBounds]
  );

  // Once the polygon outgrows the selection ring, the label rides on its north edge so it
  // never covers the outline it names; below that it clears the ring around the centroid.
  const labelOnEdge =
    map !== null &&
    selectedAlert !== null &&
    selectedNorthEdge !== null &&
    map.project(selectedAlert.centroid, zoom).y - map.project(selectedNorthEdge, zoom).y >
      SELECTION_RING_RADIUS_PX;
  const pinnedLabelPosition = labelOnEdge && selectedNorthEdge ? selectedNorthEdge : undefined;
  const pinnedLabelOffsetY = labelOnEdge ? -LABEL_GAP_PX : -(SELECTION_RING_RADIUS_PX + 4);

  // react-leaflet hands `offset` to Leaflet only when it creates the tooltip; a later change
  // is set on the instance so the label moves in place instead of being rebuilt.
  useEffect(() => {
    const tooltip = pinnedTooltipRef.current;
    if (!tooltip) return;
    tooltip.options.offset = L.point(0, pinnedLabelOffsetY);
    tooltip.update();
  }, [pinnedLabelOffsetY, selectedAlertId]);

  // Key only on the alert set (never selectedAlertId) so selecting a polygon restyles the
  // layer in place instead of remounting it and dropping its label mid-click.
  const geoJsonKey = useMemo(() => alerts.map((a) => a.id).join(','), [alerts]);

  const frame = useCallback(
    (bounds: L.LatLngBounds, maxZoom: number, animate: boolean, labelRoomPx = 0) => {
      if (!map || !bounds.isValid()) return;
      const covered = measureCoveredEdges(map.getContainer());
      const freeHeight = map.getSize().y - covered.top - covered.bottom;
      // On a phone the free band is ~120 px tall; fixed desktop margins would leave nothing to fit into.
      const margin = Math.max(8, Math.min(VIEW_MARGIN_PX, freeHeight * 0.1));
      const labelRoom = Math.min(labelRoomPx, freeHeight * 0.35);
      const options = {
        paddingTopLeft: L.point(margin, covered.top + margin + labelRoom),
        paddingBottomRight: L.point(covered.right + margin, covered.bottom + margin),
        maxZoom,
      };
      if (animate && !prefersReducedMotion()) {
        map.flyToBounds(bounds, { ...options, duration: 0.8 });
      } else {
        map.fitBounds(bounds, { ...options, animate: false });
      }
    },
    [map]
  );

  const frameOverview = useCallback(
    (animate: boolean) => {
      const bounds =
        alerts.length > 0
          ? L.latLngBounds(alerts.map((a) => a.centroid))
          : L.latLngBounds(BRAZIL_BOUNDS);
      frame(bounds, OVERVIEW_MAX_ZOOM, animate);
    },
    [alerts, frame]
  );

  useEffect(() => {
    if (!map) return;
    if (selectedBounds) {
      frame(selectedBounds, FOCUS_MAX_ZOOM, true, PINNED_LABEL_ROOM_PX);
    } else {
      // The first framing must not animate in from the placeholder view.
      frameOverview(hasFramedRef.current);
    }
    hasFramedRef.current = true;
  }, [map, selectedBounds, frame, frameOverview]);

  useEffect(() => {
    if (!map) return;
    const sync = () => {
      setZoom(map.getZoom());
      setScale(readScale(map));
    };
    sync();
    map.on('zoomend moveend', sync);
    return () => {
      map.off('zoomend moveend', sync);
    };
  }, [map]);

  const styleFeature = (
    feature: { properties?: { id?: number; severity?: InpeAlert['severity'] } } | undefined
  ): PathOptions => {
    const color = SEVERITY_COLORS[feature?.properties?.severity ?? 'Medium'];
    const isSelected = feature?.properties?.id === selectedAlertId;
    return {
      color: isSelected ? '#ffffff' : color,
      weight: isSelected ? 3 : 1.5,
      fillColor: color,
      fillOpacity: isSelected ? 0.55 : 0.35,
    };
  };

  const handleFit = () => {
    if (selectedAlertId !== null) {
      onClearSelection();
    } else {
      frameOverview(true);
    }
  };

  return (
    <div className="tp-map" data-testid="inpe-polygon-map" data-basemap={basemap.id}>
      <MapContainer
        ref={setMap}
        bounds={BRAZIL_BOUNDS}
        minZoom={MIN_ZOOM}
        maxZoom={MAX_ZOOM}
        zoomSnap={zoomSnap}
        zoomControl={false}
        attributionControl={false}
        zoomAnimation={!reduceMotion}
        fadeAnimation={!reduceMotion}
        markerZoomAnimation={!reduceMotion}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          key={basemap.id}
          url={basemap.url}
          subdomains={basemap.subdomains ?? 'abc'}
          maxNativeZoom={basemap.maxNativeZoom}
          maxZoom={MAX_ZOOM}
          className={basemap.tone ? `tp-tiles-${basemap.tone}` : undefined}
        />
        {basemap.labelsUrl && (
          <TileLayer
            key={`${basemap.id}-labels`}
            url={basemap.labelsUrl}
            maxNativeZoom={basemap.maxNativeZoom}
            maxZoom={MAX_ZOOM}
            className="tp-tiles-labels"
          />
        )}

        {alerts.length > 0 && (
          <GeoJSON
            key={geoJsonKey}
            data={geoJsonData as GeoJSON.GeoJsonObject}
            style={styleFeature}
            onEachFeature={(feature, layer) => {
              const id = Number(feature.properties?.id);
              layer.on('click', () => onSelectRef.current(id));
            }}
          />
        )}

        {selectedAlert && (
          <CircleMarker
            center={selectedAlert.centroid}
            radius={SELECTION_RING_RADIUS_PX}
            interactive={false}
            pathOptions={{
              color: SEVERITY_COLORS[selectedAlert.severity],
              weight: 2,
              dashArray: '7 6',
              fill: false,
            }}
          />
        )}

        {/* Centroid dots keep small (<0.1 km²) real INPE polygons visible at country-wide zoom */}
        {alerts.map((alert) => {
          const color = SEVERITY_COLORS[alert.severity];
          const isSelected = alert.id === selectedAlertId;
          const showsPolygon = isSelected && zoom >= POLYGON_READABLE_ZOOM;
          return (
            <CircleMarker
              key={alert.id}
              center={alert.centroid}
              radius={isSelected ? 8 : 5.5}
              // Leaflet reads className only when it creates the path, so it cannot ride in pathOptions.
              className="tp-halo"
              pathOptions={{
                color: isSelected ? '#ffffff' : '#060a12',
                weight: isSelected ? 2 : 1.2,
                opacity: showsPolygon ? 0 : 1,
                fillColor: color,
                fillOpacity: showsPolygon ? 0 : 0.88,
              }}
              eventHandlers={{ click: () => onSelectAlert(alert.id) }}
            >
              {/* `permanent` is read only when Leaflet binds the tooltip, hence the key. */}
              <Tooltip
                key={isSelected ? 'pinned' : 'hover'}
                ref={isSelected ? pinnedTooltipRef : undefined}
                permanent={isSelected}
                direction="top"
                position={isSelected ? pinnedLabelPosition : undefined}
                offset={[0, isSelected ? pinnedLabelOffsetY : -8]}
                className={`tp-map-label tp-map-label-${alert.severity.toLowerCase()}`}
              >
                {formatMapLabel(alert)}
              </Tooltip>
            </CircleMarker>
          );
        })}
      </MapContainer>

      <div className="tp-map-bottom" data-map-inset="bottom">
        <div className="tp-map-row">
          <div
            className="tp-legend"
            data-testid="severity-legend"
            title="Severity is computed by TerraPulse from area thresholds (>=1.0, >=0.25, >=0.10 km²) and mining class; not an official INPE field."
          >
            <span className="tp-legend-title">Severity (TerraPulse, by area)</span>
            {SEVERITY_LEVELS.map((level) => (
              <span key={level} className="tp-legend-item">
                <i style={{ backgroundColor: SEVERITY_COLORS[level] }} />
                {level}
              </span>
            ))}
          </div>

          <div className="tp-map-ctrl">
            <div className="tp-pill-group" role="group" aria-label="Basemap">
              {BASEMAPS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  title={option.name}
                  aria-pressed={option.id === basemap.id}
                  onClick={() => setBasemapId(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <div className="tp-pill-group" role="group" aria-label="Map zoom">
              {scale && (
                <span className="tp-scale tp-mono" data-testid="map-scale">
                  <i style={{ width: scale.widthPx }} />
                  {scale.label}
                </span>
              )}
              <button type="button" title="Frame all listed alerts" onClick={handleFit}>
                Fit
              </button>
              <button type="button" aria-label="Zoom in" onClick={() => map?.zoomIn()}>
                +
              </button>
              <button type="button" aria-label="Zoom out" onClick={() => map?.zoomOut()}>
                −
              </button>
            </div>
          </div>
        </div>

        <div className="tp-map-attr" data-testid="map-attribution">
          <span>
            <span className="tp-map-attr-name">Basemap: {basemap.name} · </span>
            {basemap.credits.map((credit, index) => {
              const linked = credit.linkText ?? credit.label;
              const [before, after] = credit.label.split(linked);
              return (
                <span key={credit.label}>
                  {index > 0 && ' · '}
                  {credit.href ? (
                    <>
                      {before}
                      <a href={credit.href} target="_blank" rel="noreferrer">
                        {linked}
                      </a>
                      {after}
                    </>
                  ) : (
                    credit.label
                  )}
                </span>
              );
            })}
          </span>
          <span>INPE TerraBrasilis (CC BY-SA 4.0)</span>
        </div>
      </div>
    </div>
  );
}
