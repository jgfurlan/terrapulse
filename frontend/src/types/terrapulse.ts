export interface GeoJsonMultiPolygon {
  type: 'MultiPolygon' | 'Polygon';
  coordinates: number[][][][] | number[][][];
}

export interface InpeAlert {
  id: number;
  source: 'DETER' | 'PRODES';
  external_id: string;
  biome: string;
  state: string;
  municipality: string | null;
  classname: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  area_km2: number;
  view_date: string;
  satellite: string | null;
  sensor: string | null;
  centroid: [number, number];
  geometry: GeoJsonMultiPolygon;
}

export interface AlertSummary {
  total_alerts: number;
  total_area_km2: number;
  states_count: number;
  min_date: string | null;
  max_date: string | null;
  by_source: Array<{ source: string; count: number; area_km2: number }>;
  states: string[];
  biomes?: string[];
}

export interface Area {
  id: number;
  region_code: string;
  name: string;
  ndvi_value: number;
}

export interface AlertCitation {
  id: number;
  source: string;
  external_id: string;
  state: string;
  municipality: string | null;
  classname: string;
  severity: string;
  area_km2: number;
  view_date: string;
}

export interface ToolCallTrace {
  name: string;
  arguments: Record<string, unknown>;
  result_count: number;
  status: string;
}

export interface ChatApiResponse {
  reply: string;
  citations: AlertCitation[];
  trace_id: string;
  provider: string;
  model: string;
  tool_calls: ToolCallTrace[];
  status: string;
}

export interface AlertFilters {
  state: string;
  biome: string;
  source: string;
  severity: string;
  startDate: string;
  endDate: string;
}

export interface RecordedToolCall {
  name: 'search_alerts' | 'get_alert_by_id' | 'summarize_alerts_by_area' | 'get_biome_areas';
  arguments: Record<string, unknown>;
}

export interface RecordedCassette {
  id: string;
  question: string;
  expected_alert_ids: number[];
  expected_state?: string;
  expected_source?: string;
  expected_result_count: number;
  tool_calls: RecordedToolCall[];
}

export type BasemapId = 'dark' | 'satellite' | 'osm';

export interface Basemap {
  id: BasemapId;
  label: string;
  name: string;
  url: string;
  subdomains?: string;
  maxNativeZoom: number;
  /** Transparent place-name and border tiles drawn over `url`. */
  labelsUrl?: string;
  /** CSS treatment that brings a provider's tiles to the dark theme. */
  tone?: 'obsidian' | 'inverted';
  /** `href` links the whole label, or only the words in `linkText` when it is given. */
  credits: Array<{ label: string; href?: string; linkText?: string }>;
}

export interface Telemetry {
  alerts: number;
  areaKm2: number;
  deter: number;
  prodes: number;
  states: number;
  highCritical: number;
}

export interface DatePreset {
  id: string;
  label: string;
  startDate: string;
  endDate: string;
}

export interface AlertDescription {
  heading: string;
  classLabel: string;
  classCode: string;
  location: string;
  biome: string;
  area: string;
  observed: string;
  sensor: string;
  wfsId: string;
  centroid: string;
}
