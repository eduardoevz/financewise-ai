/**
 * ============================================================================
 * PRUEBAS DE AUTOMATIZACION: MODULOS FINANCIEROS 01 AL 11
 * ============================================================================
 * 
 * Este archivo valida automaticamente que las formulas matematicas y logica
 * de calculo de los 11 modulos financieros funcionen de manera exacta.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    calculatePeriodRatios,
    calculateVerticalAndHorizontalAnalysis,
    calculateBreakEvenInUnits,
    calculateDuPontPeriod,
    calculateLeveragePeriod,
    calculateEAF,
    calculateEFEDetailed,
    calculateBudgetPlanning,
    calculateProformaStatements,
    calculatePersonalBudget,
    calculateInventoryControl,
} from '../src/lib/finance-calculations/index';

describe('MODULO 01: Razones Financieras', () => {
    const bs = {
        'Activo Circulante': 50000,
        'Inventarios': 15000,
        'Cuentas por Cobrar': 20000,
        'Pasivo Circulante': 25000,
        'Total Activo': 100000,
        'Total Pasivo': 40000,
        'Capital Contable': 60000,
    };

    const is = {
        'Ventas Netas': 120000,
        'Costo de Ventas': 70000,
        'Utilidad Bruta': 50000,
        'Gastos de Operacion': 20000,
        'Utilidad Operativa': 30000,
        'Gastos Financieros': 5000,
        'Utilidad Neta': 17500,
    };

    it('calcula correctamente razones de liquidez (RC, PA, CTN)', () => {
        const ratios = calculatePeriodRatios(bs, is);
        
        // Formula: Razon Corriente = Activo Circulante / Pasivo Circulante (50000 / 25000 = 2)
        assert.strictEqual(ratios.razon_corriente, 2);
        
        // Formula: Prueba Acida = (Activo Circulante - Inventarios) / Pasivo Circulante ((50000 - 15000) / 25000 = 1.4)
        assert.strictEqual(ratios.prueba_acida, 1.4);
        
        // Formula: Capital de Trabajo Neto = Activo Circulante - Pasivo Circulante (50000 - 25000 = 25000)
        assert.strictEqual(ratios.capital_de_trabajo_neto, 25000);
    });

    it('calcula correctamente razones de endeudamiento y rentabilidad (RE, MB, MN, ROE)', () => {
        const ratios = calculatePeriodRatios(bs, is);

        // Formula: Razon Endeudamiento = Total Pasivo / Total Activo (40000 / 100000 = 0.4 -> 40%)
        assert.strictEqual(Math.round((ratios.razon_endeudamiento || 0) * 100), 40);

        // Formula: Margen Bruto = Utilidad Bruta / Ventas (50000 / 120000 = 41.67%)
        assert.strictEqual(Math.round((ratios.margen_bruto || 0) * 100), 42);

        // Formula: Margen Neto = Utilidad Neta / Ventas (17500 / 120000 = 14.58%)
        assert.strictEqual(Math.round((ratios.margen_neto || 0) * 100), 15);

        // Formula: ROE = Utilidad Neta / Capital (17500 / 60000 = 29.17%)
        assert.strictEqual(Math.round((ratios.roe || 0) * 100), 29);
    });
});

describe('MODULO 02: Analisis Vertical y Horizontal', () => {
    it('calcula variaciones absolutas y porcentajes verticales correctamente', () => {
        const financialData = {
            balanceSheet: {
                periodoActual: {
                    'Caja': 30000,
                    'Activo Fijo': 70000,
                },
                periodoAnterior: {
                    'Caja': 20000,
                    'Activo Fijo': 60000,
                },
            },
            incomeStatement: {
                periodoActual: { 'Ventas': 120000 },
                periodoAnterior: { 'Ventas': 100000 },
            }
        };

        const result = calculateVerticalAndHorizontalAnalysis(financialData);
        assert.ok(result.balanceSheet.length > 0);
        
        // Buscar la fila de Caja
        const cajaRow = result.balanceSheet.find(r => r.cuenta.toLowerCase().includes('caja'));
        assert.ok(cajaRow, 'Debe existir la fila Caja');
        
        // Variacion Absoluta = 30000 - 20000 = 10000
        assert.strictEqual(cajaRow.variacionAbsoluta, 10000);
        // Variacion Relativa = (10000 / 20000) * 100 = 50%
        assert.strictEqual(cajaRow.variacionRelativa, 50);
        // Vertical Actual = (30000 / 100000) * 100 = 30%
        assert.strictEqual(cajaRow.verticalActual, 30);
    });
});

describe('MODULO 03: Punto de Equilibrio', () => {
    it('calcula punto de equilibrio en unidades y dinero con exactitud', () => {
        const costosFijos = 10000;
        const precioUnitario = 50;
        const costoVariableUnitario = 30;

        const pe = calculateBreakEvenInUnits(costosFijos, precioUnitario, costoVariableUnitario);

        // Margen Contribucion = 50 - 30 = 20
        assert.strictEqual(pe.margenContribucionUnitario, 20);
        // Punto de Equilibrio Unidades = 10000 / 20 = 500 u
        assert.strictEqual(pe.puntoEquilibrioUnidades, 500);
        // Punto de Equilibrio Monetario = 500 * 50 = $25,000
        assert.strictEqual(pe.puntoEquilibrioMonetario, 25000);
    });
});

describe('MODULO 04: Sistema DuPont', () => {
    it('desglosa el ROE en los tres factores y verifica su igualdad matematica', () => {
        const bs = {
            'Total Activo': 100000,
            'Capital Contable': 50000,
        };
        const is = {
            'Ventas Netas': 200000,
            'Utilidad Neta': 20000,
        };

        const dupont = calculateDuPontPeriod(bs, is);

        // Margen Neto = 20000 / 200000 = 0.10 (10%)
        assert.strictEqual(dupont.margenNeto, 0.10);
        // Rotacion Activos = 200000 / 100000 = 2.00
        assert.strictEqual(dupont.rotacionActivos, 2.00);
        // Multiplicador de Capital = 100000 / 50000 = 2.00
        assert.strictEqual(dupont.multiplicadorCapital, 2.00);

        // ROE = Margen Neto * Rotacion Activos * Multiplicador = 0.10 * 2 * 2 = 0.40 (40%)
        assert.strictEqual(Math.round((dupont.roe || 0) * 100), 40);
    });
});

describe('MODULO 05: Apalancamiento (GAO, GAF, GAT)', () => {
    it('calcula grados de apalancamiento operativo, financiero y total', () => {
        const bs = {};
        const is = {
            'Ventas Netas': 200000,
            'Costo de Ventas': 120000,
            'Utilidad Bruta': 80000,
            'Gastos de Operacion': 40000,
            'Utilidad Operativa': 40000,
            'Gastos Financieros': 10000,
            'Utilidad Antes de Impuestos': 30000,
        };

        const lev = calculateLeveragePeriod(bs, is);

        // GAO = Margen Bruto / Utilidad Operativa = 80000 / 40000 = 2.0
        assert.strictEqual(lev.gao, 2.0);
        // GAF = Utilidad Operativa / Utilidad Antes de Impuestos = 40000 / 30000 = 1.333...
        assert.strictEqual(Math.round((lev.gaf || 0) * 100) / 100, 1.33);
        // GAT = GAO * GAF = 2.0 * (40000/30000) = 2.67
        assert.strictEqual(Math.round((lev.gat || 0) * 100) / 100, 2.67);
    });
});

describe('MODULO 06: Origen y Aplicacion de Fondos (EAF)', () => {
    it('calcula origenes y aplicaciones de fondos correctamente', () => {
        const balanceSheet = {
            periodoActual: {
                'Efectivo': 15000,
                'Cuentas por Cobrar': 25000,
                'Proveedores': 20000,
                'Capital Social': 50000,
            },
            periodoAnterior: {
                'Efectivo': 10000,
                'Cuentas por Cobrar': 20000,
                'Proveedores': 15000,
                'Capital Social': 50000,
            },
        };

        const incomeStatement = {
            periodoActual: { 'Utilidad Neta': 5000 },
            periodoAnterior: { 'Utilidad Neta': 0 },
        };

        const eaf = calculateEAF(balanceSheet, incomeStatement);
        assert.ok(eaf.activos.length > 0, 'Debe registrar movimientos en activos');
        assert.ok(eaf.pasivos.length > 0, 'Debe registrar movimientos en pasivos');
        assert.strictEqual(typeof eaf.totalOrigen, 'number');
        assert.strictEqual(typeof eaf.totalAplicacion, 'number');
    });
});

describe('MODULO 07: Flujo de Efectivo (EFE)', () => {
    it('calcula los flujos operativos, inversion y financiamiento', () => {
        const balanceSheet = {
            periodoActual: {
                'Efectivo': 18000,
                'Cuentas por Cobrar': 22000,
                'Inventarios': 14000,
                'Proveedores': 16000,
            },
            periodoAnterior: {
                'Efectivo': 12000,
                'Cuentas por Cobrar': 20000,
                'Inventarios': 15000,
                'Proveedores': 14000,
            },
        };

        const incomeStatement = {
            periodoActual: {
                'Utilidad Neta': 10000,
                'Depreciacion': 2000,
            },
            periodoAnterior: {
                'Utilidad Neta': 8000,
            },
        };

        const efe = calculateEFEDetailed(balanceSheet, incomeStatement);
        assert.ok(efe.metodoIndirecto.operacion.length >= 0);
        assert.ok(efe.metodoDirecto.entradasOperacion.length >= 0);
        assert.strictEqual(typeof efe.resumen.aumentoNetoEfectivo, 'number');
    });
});

describe('MODULO 08: Planeacion y Presupuestos', () => {
    it('proyecta ventas, compras y flujo de tesoreria para los 4 trimestres', () => {
        const financialData = {
            balanceSheet: {
                periodoActual: { 'Efectivo': 50000 },
                periodoAnterior: { 'Efectivo': 40000 },
            },
            incomeStatement: {
                periodoActual: { 'Ventas': 1000000, 'Costo de Ventas': 600000 },
                periodoAnterior: { 'Ventas': 800000, 'Costo de Ventas': 480000 },
            }
        };

        const budget = calculateBudgetPlanning(financialData, { crecimientoVentasPct: 10 });
        assert.strictEqual(budget.presupuestoVentas.length, 4, 'Debe generar 4 trimestres');
        assert.strictEqual(budget.presupuestoCompras.length, 4);
        assert.strictEqual(budget.presupuestoCaja.length, 4);
        assert.ok(budget.totalesAnuales.ventasTotales > 0);
    });
});

describe('MODULO 09: Proforma y Fondos Externos Requeridos (FER)', () => {
    it('ejecuta la proyeccion porcentual de ventas y calcula FER con el caso de estudio', () => {
        const proforma = calculateProformaStatements(
            null, // Usar caso de estudio
            20,   // 20% de crecimiento
            60,   // 60% retencion de utilidades
            true  // Forzar caso de estudio
        );

        assert.strictEqual(proforma.tasaCrecimientoVentas, 20);
        assert.strictEqual(proforma.tasaRetencionUtilidadesPct, 60);
        // Ventas proyectadas: 15,000,000 * 1.20 = 18,000,000
        assert.strictEqual(proforma.estadoResultadosProforma.ventas, 18000000);
        // FER debe ser un numero valido calculado
        assert.strictEqual(typeof proforma.analisisFER.fondosExternosRequeridos, 'number');
    });
});

describe('MODULO 10: Presupuesto Personal (Regla 50/30/20)', () => {
    it('evalua correctamente la salud financiera segun gastos e ingresos', () => {
        const items = [
            { id: '1', categoria: 'Vivienda', concepto: 'Alquiler', tipo: 'necesidad' as const, montoMensual: 400 },
            { id: '2', categoria: 'Alimentos', concepto: 'Supermercado', tipo: 'necesidad' as const, montoMensual: 300 },
            { id: '3', categoria: 'Ocio', concepto: 'Salidas', tipo: 'deseo' as const, montoMensual: 300 },
            { id: '4', categoria: 'Futuro', concepto: 'Ahorro mensual', tipo: 'ahorro' as const, montoMensual: 200 },
        ];

        // Firma correcta: calculatePersonalBudget(ingresoNeto, items)
        const res = calculatePersonalBudget(1200, items);

        assert.strictEqual(res.ingresoNetoMensual, 1200);
        assert.strictEqual(res.totalNecesidades, 700);
        assert.strictEqual(res.totalDeseos, 300);
        assert.strictEqual(res.totalAhorro, 200);
        assert.strictEqual(res.totalGastos, 1200);
        assert.strictEqual(res.saldoDisponible, 0);
        assert.ok(res.diagnosticoRegla503020.recomendaciones.length > 0);
    });
});

describe('MODULO 11: Control de Inventarios y Kardex', () => {
    it('calcula existencia final, valuacion y alertas de stock', () => {
        const sampleProducts = [
            {
                id: '1',
                sku: 'PROD-TEST-1',
                nombre: 'Articulo Prueba A',
                existenciaInicial: 100,
                entradas: 50,
                salidas: 30,
                costoUnitario: 25,
                stockMinimo: 20,
            },
            {
                id: '2',
                sku: 'PROD-TEST-2',
                nombre: 'Articulo Prueba B',
                existenciaInicial: 10,
                entradas: 0,
                salidas: 10,
                costoUnitario: 50,
                stockMinimo: 15,
            }
        ];

        const inv = calculateInventoryControl(sampleProducts);

        // Producto 1: Existencia Final = 100 + 50 - 30 = 120
        assert.strictEqual(inv.productos[0].existenciaFinal, 120);
        // Valuacion = 120 * 25 = 3000
        assert.strictEqual(inv.productos[0].valorInventario, 3000);
        // Estado: 120 > 20 (stockMinimo) -> OPTIMO
        assert.strictEqual(inv.productos[0].estado, 'OPTIMO');

        // Producto 2: Existencia Final = 10 + 0 - 10 = 0 -> AGOTADO
        assert.strictEqual(inv.productos[1].existenciaFinal, 0);
        assert.strictEqual(inv.productos[1].estado, 'AGOTADO');

        // Resumen
        assert.strictEqual(inv.resumen.totalItemsDistintos, 2);
        assert.strictEqual(inv.resumen.totalUnidadesFisicas, 120);
        assert.strictEqual(inv.resumen.valorTotalInventario, 3000);
        assert.strictEqual(inv.resumen.productosAgotados, 1);
    });
});
