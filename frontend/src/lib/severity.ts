import type { InpeAlert } from '@/types/terrapulse';

export const SEVERITY_LEVELS = ['Critical', 'High', 'Medium', 'Low'] as const;

export const SEVERITY_COLORS: Record<InpeAlert['severity'], string> = {
  Critical: '#f43f5e',
  High: '#f97316',
  Medium: '#f59e0b',
  Low: '#38bdf8',
};
