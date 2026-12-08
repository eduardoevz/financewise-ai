import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateAllRatios, calculateDuPontPeriod } from '../src/lib/finance-calculations';

import { toFinancialPeriods, financialAmount } from '../src/lib/financial-input';
import { readFinancialAmount } from '../src/lib/financial-sanitizer';
import { describeDupont } from '../src/lib/dupont-variation';
import { parseWorkbookStatements } from '../src/lib/excel-statement-parser';
import { createFinancialWorkbook, generateFinancialReportHTML } from '../src/lib/financial-export-utils';
import { read as readWorkbook, utils as workbookUtils } from 'xlsx';
import { readFileSync } from 'node:fs';

const balance = { total_activo: 1000, total_pasivo: 500, total_patrimonio: 500 };
const income = { ventas_netas: 1000, costo_de_ventas: 700, utilidad_antes_de_impuestos: 100, impuesto_sobre_la_renta: 100 };

function roe(netIncome: Record<string, number>, balanceSheet = balance) {
    const financialData = {
        balanceSheet: { periodoActual: balanceSheet, periodoAnterior: {} },
        incomeStatement: { periodoActual: netIncome, periodoAnterior: {} },
    };
    const ratios = calculateAllRatios(financialData);
    assert.equal(ratios.dupont_roe.periodoAnterior, null);
    return [ratios.dupont_roe.periodoActual, ratios.rentabilidad_patrimonio_roe.periodoActual,
        calculateDuPontPeriod(balanceSheet, netIncome).roe];
}

test('explicit zero, losses and derived net profit produce consistent ROE', () => {
    assert.deepEqual(roe({ ...income, impuesto_sobre_la_renta: 50, utilidad_neta: 0 }), [0, 0, 0]);
    assert.deepEqual(roe({ ...income, utilidad_neta: -50 }), [-0.1, -0.1, -0.1]);
    assert.deepEqual(roe(income), [0, 0, 0]);
    assert.deepEqual(roe({ ventas_netas: 1000, utilidad_antes_de_impuestos: 100 }), [null, null, null]);
    assert.deepEqual(roe(income, { ...balance, total_patrimonio: 0 }), [null, null, null]);
});


test('blank, zero and invalid account cells stay distinct', () => {
    assert.equal(readFinancialAmount('  '), undefined);
    assert.equal(readFinancialAmount('0'), 0);
    assert.equal(readFinancialAmount('C$ 1.234,50'), 1234.5);
    assert.equal(readFinancialAmount('(1,250.50)'), -1250.5);
    assert.equal(financialAmount.safeParse('12a3').success, false);
    assert.equal(financialAmount.safeParse('?123').success, false);
    assert.equal(financialAmount.safeParse('-1-').success, false);
    assert.equal(readFinancialAmount('€1.234,50'), 1234.5);
    assert.equal(readFinancialAmount('£50'), 50);
    assert.equal(readFinancialAmount('1.234.567'), 1234567);
    assert.equal(financialAmount.safeParse('1,2,345').success, false);
    const periods = toFinancialPeriods([{ name: 'Caja', periodoActual: 0, periodoAnterior: '' }]);
    assert.deepEqual(periods, { periodoActual: { caja: 0 }, periodoAnterior: {} });
});

test('Comercial Mirador matches the DuPont report and handles missing factors', () => {
    const { balanceRows, incomeRows } = parseWorkbookStatements(
      readWorkbook(readFileSync('Ejemplo_Analisis_Financiero.xlsx'), { type: 'buffer' })
    );
    const ratios = calculateAllRatios({ balanceSheet: toFinancialPeriods(balanceRows), incomeStatement: toFinancialPeriods(incomeRows) });
    assert.match(describeDupont(ratios), /30,00 % a 30,11 %/);
    assert.match(describeDupont(ratios), /La rotación de activos restó 1,37 pp/);
    assert.match(describeDupont(null), /No disponible/);
});

test('ratios and DuPont preserve revenue reconciliation and an explicit zero', () => {
    const reconciled = { ventas_netas: 100, total_ingresos: 120, costo_de_ventas: 40, utilidad_bruta: 80, utilidad_neta: 6 };
    assert.equal(calculateDuPontPeriod(balance, reconciled).ventas, 120);
    assert.equal(calculateAllRatios({
        balanceSheet: { periodoActual: balance, periodoAnterior: balance },
        incomeStatement: { periodoActual: reconciled, periodoAnterior: { ...reconciled, ventas_netas: 0 } },
    }).margen_utilidad_neta.periodoActual, 0.05);
    assert.equal(calculateDuPontPeriod(balance, { ...reconciled, ventas_netas: 0 }).margenNeto, null);
});

test('a labeled one-period worksheet ignores the notes column', () => {
    const workbook = workbookUtils.book_new();
    const sheet = workbookUtils.aoa_to_sheet([['Cuenta', '2025', 'Notas'], ['Efectivo', 0, 'Nota 1']]);
    workbookUtils.book_append_sheet(workbook, sheet, 'Balance General');
    const { balanceRows } = parseWorkbookStatements(workbook);
    assert.deepEqual(toFinancialPeriods(balanceRows), { periodoActual: { efectivo: 0 }, periodoAnterior: {} });
});

test('Excel and printable output preserve missing and zero DuPont values', () => {
    const ratios = {
        dupont_margen_neta: { periodoAnterior: null, periodoActual: 0 },
        dupont_rotacion_activos: { periodoAnterior: 1, periodoActual: 1 },
        dupont_apalancamiento: { periodoAnterior: 2, periodoActual: 2 },
    };
    const data = {
        ratios, currency: 'NIO', previousPeriod: '2024', currentPeriod: '2025', companyName: 'Empresa <A>',
        verticalHorizontal: { balanceSheet: [], incomeStatement: [] }, breakEven: {}, leverage: {},
    };
    const sheet = createFinancialWorkbook(data).Sheets['4. Sistema DuPont'];
    assert.equal(sheet.C4.v, '2024');
    assert.equal(sheet.D4.v, '2025');
    assert.equal(sheet.C8.v, 'No disponible');
    assert.equal(sheet.D8.v, 0);
    assert.equal(sheet.E8.v, 'No disponible');
    const body = generateFinancialReportHTML(data);
    assert.match(body, /2025 \(NIO\)/);
    assert.match(body, /Empresa &lt;A&gt;/);
    assert.doesNotMatch(body, /\$\{(?:currency|previous|current)\}/);
});
