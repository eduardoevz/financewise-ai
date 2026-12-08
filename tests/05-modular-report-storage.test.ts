import { test, describe } from 'node:test';
import assert from 'node:assert';
import { buildModularReportPayload } from '../src/lib/firebase/firestore';

describe('ESTRUCTURA MODULAR DE PERSISTENCIA EN FIRESTORE', () => {
  const mockAnalysisData = {
    financialData: {
      balanceSheet: { periodoActual: { efectivo: 1000 }, periodoAnterior: { efectivo: 900 } },
      incomeStatement: { periodoActual: { ventas: 5000, utilidad_neta: 800 }, periodoAnterior: { ventas: 4500 } },
    },
    ratios: {
      razon_circulante: { periodoActual: 1.5 },
      rentabilidad_patrimonio_roe: { periodoActual: 0.18 },
      margen_utilidad_neta: { periodoActual: 0.16 },
    },
    verticalHorizontal: { balanceSheet: {}, incomeStatement: {} },
    breakEven: { periodoActual: { puntoEquilibrioVentas: 3000 } },
    leverage: { periodoActual: { gao: 2.1, gaf: 1.2, gat: 2.52 } },
    eaf: { origenesTotales: 500, aplicacionesTotales: 500 },
    efe: { totalOperacion: 650 },
    crossAnalysis: {
      diagnosticoGlobal: {
        saludFinancieraSemaforo: 'VERDE_OPTIMO',
        perfilCorporativo: 'Estructura Equilibrada con Generación Sólida',
      },
      matrizCorrelacion: {
        dupontVsRatios: { roeActual: 0.18 },
      },
      planAccionPriorizado: [
        { id: 'ACT-01', titulo: 'Acción 1', prioridad: 'ALTA' },
      ],
    },
    analysis: {
      resumenEjecutivo: 'Reporte generado con IA',
    },
    auditReport: {
      status: 'VALID',
    },
  };

  test('organiza la información del reporte en metadatos, estadosFinancieros y 12 módulos', () => {
    const payload = buildModularReportPayload(mockAnalysisData, {
      titulo: 'Auditoría Anual 2026',
      empresa: 'Corporación Demo S.A.',
    });

    // 1. Verificación de Metadatos
    assert.strictEqual(payload.metadatos.titulo, 'Auditoría Anual 2026');
    assert.strictEqual(payload.metadatos.empresa, 'Corporación Demo S.A.');
    assert.strictEqual(payload.metadatos.versionEstructura, '2.0-modular');
    assert.strictEqual(payload.metadatos.totalModulos, 12);
    assert.strictEqual(payload.metadatos.resumenEjecutivo.saludFinanciera, 'VERDE_OPTIMO');
    assert.strictEqual(payload.metadatos.resumenEjecutivo.roe, 0.18);
    assert.strictEqual(payload.metadatos.resumenEjecutivo.utilidadNeta, 800);

    // 2. Verificación de Estados Financieros Base
    assert.ok(payload.estadosFinancieros.balanceSheet);
    assert.ok(payload.estadosFinancieros.incomeStatement);
    assert.strictEqual(payload.estadosFinancieros.balanceSheet.periodoActual.efectivo, 1000);

    // 3. Verificación de los 12 Módulos
    assert.ok(payload.modulos);
    assert.strictEqual(payload.modulos.modulo_01_razones_financieras.codigo, '01-razones-financieras');
    assert.strictEqual(payload.modulos.modulo_01_razones_financieras.indicadores.razon_circulante.periodoActual, 1.5);

    assert.strictEqual(payload.modulos.modulo_02_analisis_vertical_horizontal.codigo, '02-vertical-y-horizontal');
    assert.strictEqual(payload.modulos.modulo_03_punto_de_equilibrio.codigo, '03-punto-de-equilibrio');
    assert.strictEqual(payload.modulos.modulo_04_sistema_dupont.codigo, '04-sistema-dupont');
    assert.strictEqual(payload.modulos.modulo_05_apalancamiento.codigo, '05-apalancamiento');
    assert.strictEqual(payload.modulos.modulo_06_origen_y_aplicacion_eaf.codigo, '06-origen-y-aplicacion-eaf');
    assert.strictEqual(payload.modulos.modulo_07_flujo_de_efectivo_efe.codigo, '07-flujo-de-efectivo-efe');
    assert.strictEqual(payload.modulos.modulo_08_planeacion_y_presupuestos.codigo, '08-planeacion-y-presupuestos');
    assert.strictEqual(payload.modulos.modulo_09_proforma_y_reporte.codigo, '09-proforma-y-reporte');
    assert.strictEqual(payload.modulos.modulo_10_presupuesto_personal.codigo, '10-presupuesto-personal');
    assert.strictEqual(payload.modulos.modulo_11_control_de_inventarios.codigo, '11-control-de-inventarios');
    assert.strictEqual(payload.modulos.modulo_12_sintesis_cruzada_diagnostico.codigo, '12-sintesis-cruzada');
    assert.strictEqual(payload.modulos.modulo_12_sintesis_cruzada_diagnostico.recomendacionesPriorizadas.length, 1);

    // 4. Verificación de IA y Auditoría
    assert.strictEqual(payload.inteligenciaArtificial.analisisIA.resumenEjecutivo, 'Reporte generado con IA');
    assert.strictEqual(payload.auditoria.auditReport.status, 'VALID');
  });
});
