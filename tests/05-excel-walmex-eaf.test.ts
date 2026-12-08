/**
 * ============================================================================
 * PRUEBAS: LECTURA DE EXCEL (FORMATO WALMEX) Y CUADRE DEL ESTADO DE ORIGEN Y APLICACION
 * ============================================================================
 *
 * Reproduce el formato de "Walmex_Estados_Financieros_cordobas.xlsx":
 * - Hoja "Balance_General" y hoja "Estado_Resultados"
 * - Titulos de empresa, fecha y "Cifras en ..." arriba; fila de encabezado con anios
 * - Subtitulos sin montos, filas "Total, ..." y una nota "Fuente: ..." al final
 *
 * Verifica que TODAS las cuentas del balance lleguen al EAF y que Origen = Aplicacion.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { parseWorkbookStatements, classifyFinancialAccount } from '../src/lib/excel-statement-parser';
import { slugify } from '../src/lib/finance-accounts';
import { calculateEAF } from '../src/lib/finance-calculations/06-origen-y-aplicacion-eaf';

const header = (title: string) => [
    ['WALMART DE MEXICO Y CENTROAMERICA, S.A.B. DE C.V. (WALMEX)', '', ''],
    [title, '', ''],
    ['Al 31 de diciembre 2025 y 2024', '', ''],
    ['Cifras en miles de cordobas (C$)', '', ''],
    ['', '', ''],
    ['', '2025', '2024'],
];

const balanceSheet = [
    ...header('BALANCE GENERAL'),
    ['ACTIVOS', '', ''],
    ['Activos corrientes', '', ''],
    ['Caja', 1661119.6, 1563100],
    ['Bancos', 54367865.72, 70003520.72],
    ['Inventario', 210603805.16, 216962086.32],
    ['Impuestos por recuperar', 7078016.68, 3985807],
    ['Total, Activos corrientes', 273710807.16, 292514514.04],
    ['Otros activos no corrientes', '', ''],
    ['Activos por impuestos diferidos', 45450747.72, 42490671.44],
    ['Impuestos por recuperar a largo plazo', 1149720.32, 1292621.96],
    ['Total, ACTIVO', 320311275.2, 336297807.44],
    ['PASIVO', '', ''],
    ['Proveedores', 242851720.44, 239063616.68],
    ['Pasivos acumulados e ingresos diferidos', 41645374.4, 36319388],
    ['Impuesto sobre la renta por pagar', 3538876.04, 8207372.6],
    ['Pasivos por arrendamientos a largo plazo', 148295961.8, 146989784.48],
    ['Pasivo por impuestos diferidos', 4634614.04, 4667332.32],
    ['Total, PASIVO', 440966546.72, 435247494.08],
    ['PATRIMONIO', '', ''],
    ['Capital social', 88254617.36, 89041153.6],
    ['Prima en emisión de acciones', -8167833.52, -10313180.92],
    ['Utilidades acumuladas (incluye la utilidad del ejercicio)', 352833386.64, 328198007.48],
    // Cuenta de ajuste para que este balance de prueba cuadre (Activo = Pasivo + Patrimonio)
    ['Otros resultados integrales acumulados', -553575442, -505875666.8],
    ['Total, PATRIMONIO', -120655271.52, -98949686.64],
    ['Total, PASIVO Y PATRIMONIO', 320311275.2, 336297807.44],
    ['', '', ''],
    ['Fuente: Walmex, información financiera trimestral 4T25 (BMV).', '', ''],
];

const incomeStatement = [
    ...header('ESTADO DE RESULTADOS'),
    ['Ventas', 1968808698.64, 1865219490.12],
    ['Ingresos por arrendamiento', 5876101.56, 5466632.08],
    ['Costo de ventas', 1502143978.44, 1424987175.08],
    ['Gastos de administración', 329367204.32, 305927082.16],
    ['Impuesto a la renta (impuestos a la utilidad)', 37212377.72, 29604041.88],
    ['Utilidad neta del ejercicio', 97785852.36, 105501672.64],
    ['Fuente: Walmex, estado de resultados.', '', ''],
];

const buildWorkbook = () => {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(balanceSheet), 'Balance_General');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(incomeStatement), 'Estado_Resultados');
    return wb;
};

describe('LECTURA DE EXCEL: formato Walmex (dos hojas)', () => {
    it('deja en el Balance todas las cuentas de la hoja Balance_General', () => {
        const { balanceRows, incomeRows } = parseWorkbookStatements(buildWorkbook());
        const bsNames = balanceRows.map(r => r.name);
        const isNames = incomeRows.map(r => r.name);

        for (const name of [
            'Inventario', 'Impuestos por recuperar', 'Activos por impuestos diferidos',
            'Impuestos por recuperar a largo plazo', 'Pasivos acumulados e ingresos diferidos',
            'Impuesto sobre la renta por pagar', 'Pasivos por arrendamientos a largo plazo',
            'Pasivo por impuestos diferidos', 'Utilidades acumuladas (incluye la utilidad del ejercicio)'
        ]) {
            assert.ok(bsNames.includes(name), `"${name}" deberia estar en el Balance`);
            assert.ok(!isNames.includes(name), `"${name}" no deberia estar en Resultados`);
        }
        assert.ok(isNames.includes('Ingresos por arrendamiento'));
        assert.ok(isNames.includes('Impuesto a la renta (impuestos a la utilidad)'));
    });

    it('ignora las notas "Fuente: ..."', () => {
        const { balanceRows, incomeRows } = parseWorkbookStatements(buildWorkbook());
        assert.ok(![...balanceRows, ...incomeRows].some(r => /^fuente/i.test(r.name)));
    });

    it('el clasificador por nombre no confunde cuentas de balance con resultados', () => {
        assert.equal(classifyFinancialAccount('Inventario'), 'balance');
        assert.equal(classifyFinancialAccount('Pasivos por arrendamientos a corto plazo'), 'balance');
        assert.equal(classifyFinancialAccount('Activos por impuestos diferidos'), 'balance');
        assert.equal(classifyFinancialAccount('Ingresos por arrendamiento'), 'income');
        assert.equal(classifyFinancialAccount('Costo de ventas'), 'income');
        assert.equal(classifyFinancialAccount('Impuesto a la renta'), 'income');
    });
});

describe('ESTADO DE ORIGEN Y APLICACION: cuadre con formato Walmex', () => {
    it('incluye todas las cuentas del balance y Total Origen = Total Aplicacion', () => {
        const { balanceRows, incomeRows } = parseWorkbookStatements(buildWorkbook());
        const toPeriods = (rows: typeof balanceRows) => {
            const a: Record<string, number> = {};
            const p: Record<string, number> = {};
            rows.forEach(r => { const s = slugify(r.name); a[s] = r.periodoActual; p[s] = r.periodoAnterior; });
            return { periodoActual: a, periodoAnterior: p };
        };

        const eaf = calculateEAF(toPeriods(balanceRows), toPeriods(incomeRows));
        const cuentas = [...eaf.activos, ...eaf.pasivos, ...eaf.capitalContable].map(i => i.cuenta);

        for (const slug of [
            'impuestos_por_recuperar', 'activos_por_impuestos_diferidos',
            'impuestos_por_recuperar_a_largo_plazo', 'impuesto_sobre_la_renta_por_pagar',
            'pasivo_por_impuestos_diferidos', 'inventario'
        ]) {
            assert.ok(cuentas.includes(slug), `"${slug}" deberia aparecer en el EAF`);
        }
        assert.ok(eaf.activos.some(i => i.cuenta === 'impuestos_por_recuperar_a_largo_plazo'),
            'impuestos por recuperar a largo plazo es un ACTIVO');

        assert.ok(Math.abs(eaf.totalOrigen - eaf.totalAplicacion) < 0.01,
            `Origen ${eaf.totalOrigen} debe ser igual a Aplicacion ${eaf.totalAplicacion}`);
    });
});
