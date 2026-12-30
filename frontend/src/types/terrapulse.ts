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
  source: string;
  startDate: string;
  endDate: string;
}
