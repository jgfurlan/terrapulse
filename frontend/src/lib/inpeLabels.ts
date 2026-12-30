export const INPE_CLASS_LABELS: Record<string, string> = {
  DESMATAMENTO_CR: 'Clear-cut deforestation',
  DESMATAMENTO_VEG: 'Vegetation suppression',
  DESMATAMENTO: 'Deforestation',
  MINERACAO: 'Mining',
  DEGRADACAO: 'Forest degradation',
  CICATRIZ_DE_QUEIMADA: 'Fire scar',
  CS_DESORDENADO: 'Selective logging (disordered)',
  CS_GEOMETRICO: 'Selective logging (geometric)',
};

export function formatInpeClass(rawCode: string): string {
  const upper = rawCode.toUpperCase();
  if (INPE_CLASS_LABELS[upper]) return INPE_CLASS_LABELS[upper];
  return rawCode
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/^\w/, (c) => c.toUpperCase());
}
