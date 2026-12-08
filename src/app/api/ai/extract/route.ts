import { z } from 'zod';
import { authenticate, aiErrorResponse, PHOTO_BYTES, readBody, RequestError, reserveRequest, simulatedProvider } from '@/ai/server-access';

export const runtime = 'nodejs';
const schema = z.object({ photoDataUri: z.string() }).strict();
const MAX_BODY = Math.ceil(PHOTO_BYTES / 3) * 4 + 512;

function validatePhoto(dataUri: string) {
  const parts = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUri);
  if (!parts || parts[2].length % 4 !== 0) throw new RequestError(400, 'Usa una imagen JPEG, PNG o WebP.');
  const data = Buffer.from(parts[2], 'base64');
  if (data.length > PHOTO_BYTES) throw new RequestError(413, 'La imagen supera 3 MiB.');
  const format = parts[1];
  const header = (format === 'jpeg' && data[0] === 255 && data[1] === 216 && data[2] === 255) ||
    (format === 'png' && data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ||
    (format === 'webp' && data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP');
  if (!header) throw new RequestError(400, 'El contenido no corresponde al formato indicado.');
}

export async function POST(request: Request) {
  try {
    const context = await authenticate(request);
    const body = schema.safeParse(await readBody(request, MAX_BODY));
    if (!body.success) throw new RequestError(400, 'Selecciona una imagen válida.');
    validatePhoto(body.data.photoDataUri);
    await reserveRequest(context);
    if (simulatedProvider()) {
      return Response.json({
        balanceSheet: [{ name: 'Total Activo', periodoActual: 1950000, periodoAnterior: null }],
        incomeStatement: [{ name: 'Utilidad neta', periodoActual: 0, periodoAnterior: null }],
      });
    }
    const { extractFinancialDataFromImage } = await import('@/ai/flows/extract-from-image-flow');
    return Response.json(await extractFinancialDataFromImage(body.data));
  } catch (error) {
    return aiErrorResponse(error);
  }
}
