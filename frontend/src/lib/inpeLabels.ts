import {
  INPE_CLASS_LABELS as CORE_LABELS,
  formatInpeClass as formatInpeClassCore,
} from '@/lib/inpeLabelsCore.mjs';

export const INPE_CLASS_LABELS: Record<string, string> = CORE_LABELS;

export function formatInpeClass(rawCode: string): string {
  return formatInpeClassCore(rawCode);
}
