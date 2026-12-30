import type { Basemap, BasemapId } from '@/types/terrapulse';

const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services';
const OSM_CREDIT = {
  label: '© OpenStreetMap contributors',
  href: 'https://www.openstreetmap.org/copyright',
};

/**
 * Public raster tile services that answer without an API key; each keeps its required credit.
 * CARTO Dark Matter is not here: since CARTO's Basemaps terms of 29 September 2026 its tiles
 * come back stamped "API key required" unless every request carries a registered key.
 */
export const BASEMAPS: Basemap[] = [
  {
    id: 'dark',
    label: 'Dark',
    name: 'Esri Dark Gray',
    url: `${ESRI}/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}`,
    labelsUrl: `${ESRI}/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}`,
    maxNativeZoom: 16,
    tone: 'obsidian',
    credits: [{ label: 'Esri, HERE, Garmin', href: 'https://www.esri.com/' }, OSM_CREDIT],
  },
  {
    id: 'satellite',
    label: 'Satellite',
    name: 'Esri World Imagery',
    url: `${ESRI}/World_Imagery/MapServer/tile/{z}/{y}/{x}`,
    // Beyond this level Esri serves "map data not yet available" tiles for remote areas;
    // Leaflet upscales the last real level instead.
    maxNativeZoom: 17,
    credits: [{ label: 'Esri, Maxar, Earthstar Geographics', href: 'https://www.esri.com/' }],
  },
  {
    id: 'osm',
    label: 'OSM',
    name: 'OpenStreetMap (dark)',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    maxNativeZoom: 19,
    tone: 'inverted',
    credits: [OSM_CREDIT],
  },
];

export const DEFAULT_BASEMAP: BasemapId = 'dark';

export function getBasemap(id: BasemapId): Basemap {
  return BASEMAPS.find((b) => b.id === id) ?? BASEMAPS[0];
}
