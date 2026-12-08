import { test, describe } from 'node:test';
import assert from 'node:assert';
import {
  crossFinancialAnalysis,
  cross_financial_analysis,
  type FinancialData
} from '../src/lib/finance-calculations';

describe('MODULO 12: Motor de Síntesis Cruzada e Inteligencia Financiera', () => {
  const mockFinancialData: FinancialData = {
    balanceSheet: {
      periodoActual: {
        efectivo: 120000,
        cuentas_por_cobrar: 350000,
        inventarios: 400000,
        total_activo_circulante: 870000,
        propiedad_planta_y_equipo_neto: 1200000,
        total_activo: 2070000,
        cuentas_por_pagar: 280000,
        documentos_por_pagar_corto_plazo: 150000,
        total_pasivo_circulante: 430000,
        deuda_largo_plazo: 700000,
        total_pasivo: 1130000,
        capital_social: 500000,
        utilidades_retenidas: 440000,
        total_capital_contable: 940000,
      },
      periodoAnterior: {
        efectivo: 150000,
        cuentas_por_cobrar: 280000,
        inventarios: 320000,
        total_activo_circulante: 750000,
        propiedad_planta_y_equipo_neto: 1100000,
        total_activo: 1850000,
        cuentas_por_pagar: 260000,
        documentos_por_pagar_corto_plazo: 140000,
        total_pasivo_circulante: 400000,
        deuda_largo_plazo: 650000,
        total_pasivo: 1050000,
        capital_social: 500000,
        utilidades_retenidas: 300000,
        total_capital_contable: 800000,
      },
    },
    incomeStatement: {
      periodoActual: {
        ventas: 2500000,
        costo_de_ventas: 1500000,
        utilidad_bruta: 1000000,
        gastos_de_venta: 250000,
        gastos_de_administracion: 300000,
        utilidad_operativa: 450000,
        gastos_financieros: 110000,
        utilidad_antes_de_impuestos: 340000,
        impuesto_sobre_la_renta: 102000,
        utilidad_neta: 238000,
      },
      periodoAnterior: {
        ventas: 2200000,
        costo_de_ventas: 1350000,
        utilidad_bruta: 850000,
        gastos_de_venta: 220000,
        gastos_de_administracion: 260000,
        utilidad_operativa: 370000,
        gastos_financieros: 90000,
        utilidad_antes_de_impuestos: 280000,
        impuesto_sobre_la_renta: 84000,
        utilidad_neta: 196000,
      },
    },
  };

  test('ejecuta la síntesis cruzada y genera el diagnóstico global y perfil corporativo', () => {
    const result = crossFinancialAnalysis({ financialData: mockFinancialData });

    assert.ok(result.diagnosticoGlobal);
    assert.ok(result.diagnosticoGlobal.perfilCorporativo);
    assert.ok(result.diagnosticoGlobal.saludFinancieraSemaforo);
    assert.ok(result.diagnosticoGlobal.sintesisEjecutiva.length > 50);
    assert.ok(result.diagnosticoGlobal.pilaresClave.rentabilidad.score > 0);
    assert.ok(result.diagnosticoGlobal.pilaresClave.liquidez.score > 0);
  });

  test('calcula la correlación cruzada DuPont vs. Razones Financieras', () => {
    const result = crossFinancialAnalysis({ financialData: mockFinancialData });
    const dupontVsRatios = result.matrizCorrelacion.dupontVsRatios;

    assert.ok(dupontVsRatios.roeActual !== null && dupontVsRatios.roeActual > 0);
    assert.ok(dupontVsRatios.motorPrincipal);
    assert.ok(dupontVsRatios.calidadRendimiento);
    assert.ok(dupontVsRatios.diagnosticoCausaRaiz.includes('ROE'));
    assert.ok(dupontVsRatios.interaccionLiquidez.length > 20);
    assert.ok(dupontVsRatios.interaccionEndeudamiento.length > 20);
  });

  test('calcula la correlación cruzada Apalancamiento vs. Punto de Equilibrio y Presupuesto', () => {
    const result = crossFinancialAnalysis({ financialData: mockFinancialData });
    const levVsBe = result.matrizCorrelacion.leverageVsBreakEvenAndBudget;

    assert.ok(levVsBe.gaoActual !== null);
    assert.ok(levVsBe.gafActual !== null);
    assert.ok(levVsBe.puntoEquilibrioVentas !== null);
    assert.ok(levVsBe.sensibilidadOperativa.length > 10);
    assert.ok(levVsBe.sensibilidadFinanciera.length > 10);
    assert.ok(levVsBe.impactoPresupuestoCaja.includes('Planeación y Presupuestos'));
  });

  test('calcula la correlación Flujo de Efectivo vs. Capital de Trabajo y Rentabilidad', () => {
    const result = crossFinancialAnalysis({ financialData: mockFinancialData });
    const cf = result.matrizCorrelacion.cashFlowVsWorkingCapitalAndProfitability;

    assert.ok(cf.flujoOperativoEFE !== null);
    assert.ok(cf.diagnosticoCalidadCaja);
    assert.ok(cf.analisisCuentasComerciales.diasCobro !== null);
    assert.ok(cf.analisisCuentasComerciales.diasInventario !== null);
    assert.ok(cf.analisisCuentasComerciales.origenAplicacionCartera.length > 10);
  });

  test('detecta contradicción si la Utilidad Contable es positiva pero el Flujo de Caja es negativo', () => {
    // Escenario de trampa de liquidez: ventas altas a crédito pero nada cobrado
    const trapData: FinancialData = {
      balanceSheet: {
        periodoActual: {
          efectivo: 10000,
          cuentas_por_cobrar: 1200000, // Gran absorción de fondos
          inventarios: 500000,
          total_activo_circulante: 1710000,
          total_activo: 2500000,
          cuentas_por_pagar: 600000,
          total_pasivo_circulante: 600000,
          total_pasivo: 1500000,
          total_capital_contable: 1000000,
        },
        periodoAnterior: {
          efectivo: 200000,
          cuentas_por_cobrar: 300000,
          inventarios: 400000,
          total_activo_circulante: 900000,
          total_activo: 1800000,
          cuentas_por_pagar: 400000,
          total_pasivo_circulante: 400000,
          total_pasivo: 900000,
          total_capital_contable: 900000,
        },
      },
      incomeStatement: {
        periodoActual: {
          ventas: 3000000,
          costo_de_ventas: 1800000,
          utilidad_bruta: 1200000,
          gastos_operativos: 700000,
          utilidad_operativa: 500000,
          utilidad_neta: 350000, // Ganancia contable alta
        },
        periodoAnterior: {
          ventas: 2000000,
          costo_de_ventas: 1200000,
          utilidad_bruta: 800000,
          gastos_operativos: 500000,
          utilidad_operativa: 300000,
          utilidad_neta: 200000,
        },
      },
    };

    const result = crossFinancialAnalysis({ financialData: trapData });

    // Debe contener contradicción de utilidad vs caja o crecimiento empobrecedor
    const hasCashContradiction = result.contradiccionesDetectadas.some(
      c => c.id.includes('UTILIDAD-VS-CAJA') || c.id.includes('CRECIMIENTO-EMPOBRECEDOR') || c.id.includes('BAJA-CALIDAD')
    );
    assert.strictEqual(hasCashContradiction, true);
    assert.ok(result.planAccionPriorizado.length > 0);
  });

  test('el alias cross_financial_analysis funciona idéntico a crossFinancialAnalysis', () => {
    const r1 = crossFinancialAnalysis({ financialData: mockFinancialData });
    const r2 = cross_financial_analysis({ financialData: mockFinancialData });

    assert.strictEqual(r1.diagnosticoGlobal.perfilCorporativo, r2.diagnosticoGlobal.perfilCorporativo);
    assert.strictEqual(r1.contradiccionesDetectadas.length, r2.contradiccionesDetectadas.length);
    assert.strictEqual(r1.planAccionPriorizado.length, r2.planAccionPriorizado.length);
  });
});
