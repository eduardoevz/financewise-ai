import { z } from 'zod';

export const reportMetadataSchema = z.object({
  empresa: z.string().trim().max(160),
  moneda: z.string().trim().toUpperCase().regex(/^(?:[A-Z]{3})?$/, 'Usa el código de tres letras de la moneda.'),
  periodoActual: z.string().trim().max(32),
  periodoAnterior: z.string().trim().max(32),
});

export type ReportMetadata = z.infer<typeof reportMetadataSchema>;
export const emptyReportMetadata: ReportMetadata = { empresa: '', moneda: '', periodoActual: '', periodoAnterior: '' };
