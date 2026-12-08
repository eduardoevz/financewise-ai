import { z } from 'zod';
import { authenticate, aiErrorResponse, readBody, RequestError, reserveRequest, simulatedProvider } from '@/ai/server-access';
import { calculateAllRatios, calculateBreakEven, calculateLeverage, calculateEAF, calculateEFE } from '@/lib/finance-calculations';

export const runtime = 'nodejs';
const requestSchema = z.object({ reportId: z.string().regex(/^[A-Za-z0-9_-]{1,100}$/) }).strict();
const periodPair = z.object({ periodoActual: z.record(z.number().finite()), periodoAnterior: z.record(z.number().finite()) });

export async function POST(request: Request) {
  try {
    const context = await authenticate(request);
    const body = requestSchema.safeParse(await readBody(request, 1024));
    if (!body.success) throw new RequestError(400, 'El identificador del reporte no es válido.');
    const document = await context.db.collection('usuarios').doc(context.uid).collection('reportes').doc(body.data.reportId).get();
    if (!document.exists) throw new RequestError(404, 'El reporte no está disponible.');
    const report = document.data()!;
    const balance = periodPair.safeParse(report.balanceSheet ?? report.estadosFinancieros?.balanceSheet);
    const income = periodPair.safeParse(report.incomeStatement ?? report.estadosFinancieros?.incomeStatement);
    if (!balance.success || !income.success) throw new RequestError(422, 'El reporte tiene estados financieros incompletos.');
    const financialData = { balanceSheet: balance.data, incomeStatement: income.data };
    if (JSON.stringify(financialData).length > 128 * 1024) throw new RequestError(413, 'El reporte supera el tamaño permitido para IA.');
    const count = await reserveRequest(context);
    const simulated = simulatedProvider();
    if (simulated && count === 1 && process.env.FINANCEWISE_AI_FAIL_FIRST === '1') {
      throw new RequestError(503, 'El diagnóstico de prueba falló. Puedes reintentar.');
    }
    const input = {
      financialData,
      ratios: calculateAllRatios(financialData),
      breakEven: calculateBreakEven(financialData),
      leverage: calculateLeverage(financialData),
      eaf: calculateEAF(balance.data, income.data),
      efe: calculateEFE(balance.data, income.data),
    };
    const flow = await import('@/ai/flows/generate-financial-report');
    return Response.json(simulated ? flow.generateDeterministicFallback(input) : await flow.generateFinancialReport(input));
  } catch (error) {
    return aiErrorResponse(error);
  }
}
