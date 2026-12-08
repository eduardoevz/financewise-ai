/**
 * ============================================================================
 * PRUEBAS: TODOS LOS MODULOS CON EL BALANCE COMPLETO DE WALMEX (C$)
 * ============================================================================
 *
 * Usa las cifras de "Walmex_Estados_Financieros_cordobas.xlsx" (2025 vs 2024) y verifica
 * que cada modulo use TODAS las cuentas, no solo la primera que encuentra:
 * - Efectivo = Caja + Bancos + Equivalentes
 * - Total activo no circulante = PP&E + otros activos no corrientes
 * - El flujo de efectivo cuadra sin partidas de cuadre ni depreciacion inventada
 * - La proforma reproduce los estados reales en la columna "actual"
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { slugify } from '../src/lib/finance-accounts';
import {
    calculateVerticalAndHorizontalAnalysis,
    calculateEFEDetailed,
    calculateProformaStatements,
    calculateEAF,
    calculateBudgetPlanning,
    getCashBalance,
    getNetRevenue,
} from '../src/lib/finance-calculations';

const BS_ROWS: [string, number, number][] = [
    ['Caja', 1661119.6, 1563100],
    ['Bancos', 54367865.72, 70003520.72],
    ['Equivalentes de efectivo', 9674.56, 0],
    ['Inventario', 210603805.16, 216962086.32],
    ['Clientes', 1166072.6, 3333748.32],
    ['IVA por cobrar', 23343247.2, 25612262.76],
    ['Otras cuentas por cobrar', 20616969.52, 15798268.36],
    ['Impuestos por recuperar', 7078016.68, 3985807],
    ['Otros activos no financieros', 2807745.08, 2599851.8],
    ['Total, Activos corrientes', 321654516.12, 339858645.28],
    ['Terrenos', 65532752.88, 67345362.84],
    ['Edificios', 187241977.16, 174351784.32],
    ['Equipo de oficina y otros equipos', 97498573.2, 90409919.6],
    ['Vehículos (equipo de transporte)', 2228018.24, 2202375.56],
    ['Construcciones en proceso', 29856152.76, 19891979.24],
    ['Total, Propiedad, planta y equipo', 382357474.24, 354201421.56],
    ['Propiedades de inversión', 8102592.96, 8529394.72],
    ['Activos por derechos de uso', 124548205.88, 125357821.12],
    ['Crédito mercantil', 74286832.2, 83685931.84],
    ['Activos intangibles distintos al crédito mercantil', 9300405.8, 9204595.12],
    ['Activos por impuestos diferidos', 45450747.72, 42490671.44],
    ['Impuestos por recuperar a largo plazo', 1149720.32, 1292621.96],
    ['Otros activos financieros no corrientes', 3885100.24, 3409304.36],
    ['Total, Otros activos no corrientes', 266723605.12, 273970340.56],
    ['Total, ACTIVO', 970735595.48, 968030407.4],
    ['Proveedores', 242851720.44, 239063616.68],
    ['Cuentas por pagar a partes relacionadas', 2923439.96, 3581241.44],
    ['Pasivos acumulados e ingresos diferidos', 41645374.4, 36319388],
    ['IVA por pagar', 3088397.48, 4627322.84],
    ['Retenciones por pagar', 754017.88, 874575.52],
    ['Otras cuentas por pagar', 25262071.52, 29508954.44],
    ['Impuesto sobre la renta por pagar', 3538876.04, 8207372.6],
    ['Pasivos por arrendamientos a corto plazo', 10166406.32, 9280827.36],
    ['Otras provisiones a corto plazo', 2414451.48, 3292439.36],
    ['Total, pasivo corriente', 332644755.52, 334755738.24],
    ['Proveedores y otras cuentas por pagar a largo plazo', 4419474.64, 5102468],
    ['Impuestos por pagar a largo plazo', 11901635.48, 14203341.88],
    ['Pasivos por arrendamientos a largo plazo', 148295961.8, 146989784.48],
    ['Provisiones por beneficios a los empleados', 7102234.44, 5875823.24],
    ['Pasivo por impuestos diferidos', 4634614.04, 4667332.32],
    ['Total, pasivo no corriente', 176353920.4, 176838749.92],
    ['Total, PASIVO', 508998675.92, 511594488.16],
    ['Capital social', 88254617.36, 89041153.6],
    ['Prima en emisión de acciones', -8167833.52, -10313180.92],
    ['Utilidades acumuladas (incluye la utilidad del ejercicio)', 352833386.64, 328198007.48],
    ['Otros resultados integrales acumulados', 28816749.08, 49509939.08],
    ['Total, PATRIMONIO', 461736919.56, 456435919.24],
    ['Total, PASIVO Y PATRIMONIO', 970735595.48, 968030407.4],
];

const IS_ROWS: [string, number, number][] = [
    ['Ventas', 1968808698.64, 1865219490.12],
    ['Ingresos por arrendamiento', 5876101.56, 5466632.08],
    ['Otros ingresos', 8047052.44, 7988560.16],
    ['Total, ingresos', 1982731852.64, 1878674682.36],
    ['Costo de ventas', 1502143978.44, 1424987175.08],
    ['Utilidad bruta en ventas', 480587874.2, 453687507.28],
    ['Gastos de administración', 329367204.32, 305927082.16],
    ['Otros gastos', 2064771.8, 1593697.56],
    ['(-) Otros ingresos de operación', -4691851.92, -5456888.92],
    ['Total, gasto de operación', 326740124.2, 302063890.8],
    ['Utilidad operacional', 153847750, 151623616.48],
    ['Gastos financieros', 22470806.12, 23716650.72],
    ['(-) Ingresos financieros', -3621286.2, -7198748.76],
    ['Total, otros egresos (neto)', 18849519.92, 16517901.96],
    ['Utilidad antes de I/R', 134998230.08, 135105714.52],
    ['Impuesto a la renta (impuestos a la utilidad)', 37212377.72, 29604041.88],
    ['Utilidad neta del ejercicio', 97785852.36, 105501672.64],
];

const toPeriods = (rows: [string, number, number][]) => {
    const periodoActual: Record<string, number> = {};
    const periodoAnterior: Record<string, number> = {};
    for (const [name, act, ant] of rows) {
        periodoActual[slugify(name)] = act;
        periodoAnterior[slugify(name)] = ant;
    }
    return { periodoActual, periodoAnterior };
};

const data = { balanceSheet: toPeriods(BS_ROWS), incomeStatement: toPeriods(IS_ROWS) };
const near = (a: number | null | undefined, b: number, msg?: string) =>
    assert.ok(a !== null && a !== undefined && Math.abs(a - b) < 0.05, `${msg ?? ''} esperado ${b}, obtenido ${a}`);

describe('WALMEX: bases compartidas', () => {
    it('efectivo = Caja + Bancos + Equivalentes', () => {
        near(getCashBalance(data.balanceSheet.periodoActual), 56038659.88);
        near(getCashBalance(data.balanceSheet.periodoAnterior), 71566620.72);
    });
    it('ingresos netos = Total ingresos (cuadra con la utilidad bruta reportada)', () => {
        near(getNetRevenue(data.incomeStatement.periodoActual), 1982731852.64);
    });
});

describe('WALMEX: Analisis Vertical y Horizontal', () => {
    const vh = calculateVerticalAndHorizontalAnalysis(data);
    const row = (k: string) => vh.balanceSheet.find(r => r.cuenta === k);

    it('total activo no circulante incluye PP&E y otros activos no corrientes', () => {
        near(row('total_activo_no_circulante')?.periodoActual, 649081079.36);
        near(row('total_activo')?.periodoActual, 970735595.48);
        near(row('total_pasivo_y_capital')?.periodoActual, 970735595.48);
    });
    it('provisiones por beneficios a empleados queda en pasivo NO circulante', () => {
        const idx = vh.balanceSheet.findIndex(r => r.cuenta === 'provisiones_por_beneficios_a_los_empleados');
        const idxPC = vh.balanceSheet.findIndex(r => r.cuenta === 'total_pasivo_circulante');
        assert.ok(idx > idxPC);
    });
    it('el estado de resultados usa Total ingresos como 100%', () => {
        const t = vh.incomeStatement.find(r => r.cuenta === 'total_ingresos');
        near(t?.verticalActual, 100);
        const otros = vh.incomeStatement.find(r => r.cuenta === 'otros_ingresos');
        assert.ok(!otros?.isTotal, '"Otros ingresos" no es un subtotal');
    });
});

describe('WALMEX: Flujo de Efectivo', () => {
    const efe = calculateEFEDetailed(data.balanceSheet, data.incomeStatement);
    const mi = efe.metodoIndirecto;

    it('saldo inicial + aumento neto = saldo final (Caja + Bancos + Equivalentes)', () => {
        near(mi.efectivoInicioPeriodo, 71566620.72);
        near(mi.efectivoFinalPeriodo, 56038659.88);
        near(mi.efectivoInicioPeriodo + mi.aumentoNetoEfectivo, mi.efectivoFinalPeriodo);
    });
    it('no usa partidas de cuadre ni depreciacion inventada', () => {
        const todas = [...mi.ajustesPartidasNoEfectivo, ...mi.cambiosCapitalTrabajo, ...mi.inversion, ...mi.financiamiento];
        assert.ok(!todas.some(i => /otros (cobros|pagos) operativos|no conciliada/i.test(i.cuenta)));
        assert.ok(!todas.some(i => /depreciacion/i.test(i.cuenta)), 'el archivo no trae depreciacion');
    });
    it('impuestos por recuperar a largo plazo NO es un prestamo bancario', () => {
        assert.ok(!mi.financiamiento.some(i => /impuestos por recuperar/i.test(i.cuenta)));
    });
    it('dividendos = utilidad neta - aumento de utilidades acumuladas', () => {
        const div = mi.financiamiento.find(i => /dividendos/i.test(i.cuenta));
        near(div?.monto, -(97785852.36 - (352833386.64 - 328198007.48)));
    });
});

describe('WALMEX: Proforma', () => {
    const pf = calculateProformaStatements(data, 10, 100, false);
    const er = (id: string) => pf.estadoResultadosFilas.find(r => r.id === id);
    const bg = (id: string) => pf.balanceGeneralFilas.find(r => r.id === id);

    it('la columna actual reproduce el estado de resultados real', () => {
        near(er('utilidad_bruta')?.actual, 480587874.2);
        near(er('ebit')?.actual, 153847750);
        near(er('ebt')?.actual, 134998230.08);
        near(er('utilidad_neta')?.actual, 97785852.36);
    });
    it('la columna actual reproduce el balance real y cuadra', () => {
        near(bg('total_activo_proforma')?.actual ?? 0, 970735595.48);
        near(bg('total_pasivo_y_patrimonio')?.actual ?? 0, 970735595.48);
        near(bg('total_pasivo_y_patrimonio')?.anterior ?? 0, 968030407.4);
    });
});

describe('WALMEX: EAF y Presupuesto', () => {
    it('EAF: Total Origen = Total Aplicacion', () => {
        const eaf = calculateEAF(data.balanceSheet, data.incomeStatement);
        near(eaf.totalOrigen, eaf.totalAplicacion);
        near(eaf.totalOrigen, 78334639.88);
    });
    it('Presupuesto: el saldo inicial de caja es el efectivo total', () => {
        const b = calculateBudgetPlanning(data);
        near(b.presupuestoCaja[0].saldoInicial, 56038659.88);
    });
});
