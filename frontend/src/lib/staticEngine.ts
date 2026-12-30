import staticInpeData from '@/data/static-inpe-data.json';
import staticCassettesData from '@/data/static-cassettes.json';
import {
  computeAlertSummary as computeAlertSummaryCore,
  filterAlerts as filterAlertsCore,
  runStaticReplayChatCore,
} from '@/lib/staticEngineCore.mjs';
import type {
  AlertFilters,
  AlertSummary,
  Area,
  ChatApiResponse,
  InpeAlert,
  RecordedCassette,
} from '@/types/terrapulse';

interface StaticDataBundle {
  alerts: InpeAlert[];
  areas: Area[];
}

interface StaticCassettesBundle {
  version: number;
  description: string;
  cases: RecordedCassette[];
}

const bundle = staticInpeData as unknown as StaticDataBundle;
const cassettesBundle = staticCassettesData as unknown as StaticCassettesBundle;

export function getStaticAlerts(): InpeAlert[] {
  return bundle.alerts;
}

export function getStaticAreas(): Area[] {
  return bundle.areas;
}

export function getStaticCassettes(): RecordedCassette[] {
  return cassettesBundle.cases;
}

export function filterAlerts(alerts: InpeAlert[], filters: AlertFilters): InpeAlert[] {
  return filterAlertsCore(alerts, filters) as InpeAlert[];
}

export function computeAlertSummary(alerts: InpeAlert[]): AlertSummary {
  return computeAlertSummaryCore(alerts) as AlertSummary;
}

export function runStaticReplayChat(
  question: string,
  alerts: InpeAlert[] = getStaticAlerts(),
  areas: Area[] = getStaticAreas(),
  cassettes: RecordedCassette[] = getStaticCassettes()
): ChatApiResponse {
  return runStaticReplayChatCore(question, alerts, areas, cassettes) as ChatApiResponse;
}
