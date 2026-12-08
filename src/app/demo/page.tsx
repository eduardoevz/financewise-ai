import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import Link from 'next/link';
import { read } from 'xlsx';
import { parseWorkbookStatements } from '@/lib/excel-statement-parser';
import { toFinancialPeriods } from '@/lib/financial-input';
import { calculateAllRatios, standardizeFinancialStatements, auditFinancialModel } from '@/lib/finance-calculations';
import { DupontWaterfallChart } from '@/app/dashboard/analysis/_components/dupont-waterfall-chart';

export const dynamic = 'force-static';

export default async function DemoPage() {
  const workbook = read(await readFile(join(process.cwd(), 'Ejemplo_Analisis_Financiero.xlsx')), { type: 'buffer' });
  const { balanceRows, incomeRows } = parseWorkbookStatements(workbook);
  const financialData = { balanceSheet: toFinancialPeriods(balanceRows), incomeStatement: toFinancialPeriods(incomeRows) };
  const audit = auditFinancialModel(standardizeFinancialStatements(financialData));
  const ratios = calculateAllRatios(financialData);
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-8">
      <Link href="/" className="text-sm font-medium text-primary hover:underline">Volver al inicio</Link>
      <header className="space-y-2">
        <h1 className="text-3xl font-bold">Comercial Mirador</h1>
        <p className="text-muted-foreground">Datos ficticios · 2024 y 2025 · NIO</p>
      </header>
      <section className="rounded-xl border bg-card p-5">
        <h2 className="text-lg font-semibold">{audit.isValid ? 'Balance cuadrado' : 'Balance con observaciones'}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{balanceRows.length} cuentas en el balance y {incomeRows.length} en el estado de resultados.</p>
      </section>
      <DupontWaterfallChart ratios={ratios} />
      <Link href="/login" className="inline-block rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground">Analizar mis estados</Link>
    </main>
  );
}
