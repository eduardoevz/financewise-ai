import type { GenerateFinancialReportOutput } from './flows/generate-financial-report';
import type { ExtractFromImageOutput } from './flows/extract-from-image-flow';

async function post<T>(path: string, token: string, body: object): Promise<T> {
  const response = await fetch(path, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'No se pudo completar la solicitud.');
  return result;
}

export const requestDiagnosis = (token: string, reportId: string) =>
  post<GenerateFinancialReportOutput>('/api/ai/diagnosis', token, { reportId });

export const requestPhotoExtraction = (token: string, photoDataUri: string) =>
  post<ExtractFromImageOutput>('/api/ai/extract', token, { photoDataUri });
