import {
  buildDatePresets as buildDatePresetsCore,
  computeTelemetry as computeTelemetryCore,
  countActiveFilters as countActiveFiltersCore,
  describeAlert as describeAlertCore,
  formatMapLabel as formatMapLabelCore,
  formatPolygonCount as formatPolygonCountCore,
  matchDatePreset as matchDatePresetCore,
} from '@/lib/spatialUiCore.mjs';
import type {
  AlertDescription,
  AlertFilters,
  DatePreset,
  InpeAlert,
  Telemetry,
} from '@/types/terrapulse';

export function countActiveFilters(filters: AlertFilters): number {
  return countActiveFiltersCore(filters);
}

export function computeTelemetry(alerts: InpeAlert[]): Telemetry {
  return computeTelemetryCore(alerts) as Telemetry;
}

export function formatPolygonCount(
  shown: number,
  total: number | null,
  hasActiveFilters: boolean
): string {
  return formatPolygonCountCore(shown, total, hasActiveFilters);
}

export function buildDatePresets(minDate: string | null, maxDate: string | null): DatePreset[] {
  return buildDatePresetsCore(minDate, maxDate) as DatePreset[];
}

export function matchDatePreset(presets: DatePreset[], startDate: string, endDate: string): string {
  return matchDatePresetCore(presets, startDate, endDate);
}

export function formatMapLabel(alert: InpeAlert): string {
  return formatMapLabelCore(alert);
}

export function describeAlert(alert: InpeAlert): AlertDescription {
  return describeAlertCore(alert) as AlertDescription;
}
