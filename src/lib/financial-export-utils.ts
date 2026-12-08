import { compareDupont, describeDupont } from './dupont-variation';
import * as XLSX from 'xlsx';
import type {
  AnalysisRow,
  BudgetPlanningResult,
  ProformaResult,
  EFEDetailedResult,
} from '@/lib/finance-calculations';
import {
  calculateEFEDetailed,
  calculateBudgetPlanning,
  calculateProformaStatements,
} from '@/lib/finance-calculations';

export interface ExportDataPayload {
  companyName?: string;
  currency?: string;
  previousPeriod?: string;
  currentPeriod?: string;
  reportDate?: string;
  ratios: any;
  verticalHorizontal: {
    balanceSheet: AnalysisRow[];
    incomeStatement: AnalysisRow[];
  };
  breakEven: any;
  breakEvenUnits?: any;
  leverage: any;
  eaf?: any;
  efe?: any;
  efeDetailed?: EFEDetailedResult | any;
  budgetPlanning?: BudgetPlanningResult | any;
  proforma?: ProformaResult | any;
  financialData?: any;
  analysisAI?: any;
}

const numFmt = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const pctFmt = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const daysFmt = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export const formatNumber = (val?: number | null) => {
  if (val === undefined || val === null || !isFinite(val)) return '—';
  return numFmt.format(val);
};

export const formatPercent = (val?: number | null, isFraction = true) => {
  if (val === undefined || val === null || !isFinite(val)) return '—';
  const num = isFraction ? val * 100 : val;
  return `${pctFmt.format(num)}%`;
};

export const formatDays = (val?: number | null) => {
  if (val === undefined || val === null || !isFinite(val)) return '—';
  return `${daysFmt.format(val)} días`;
};

/**
 * Format account name with proper capitalization
 */
export const formatAccountName = (name: string) => {
  if (!name) return '';
  const clean = name.replace(/_/g, ' ').trim();
  return clean.charAt(0).toUpperCase() + clean.slice(1);
};

/**
 * Generates and triggers download of a structured 6-sheet connected Excel (.xlsx) workbook
 */
export function createFinancialWorkbook(data: ExportDataPayload) {
  const wb = XLSX.utils.book_new();
  const previous = data.previousPeriod || 'Período Anterior';
  const current = data.currentPeriod || 'Período Actual';
  const currency = data.currency || 'Moneda no especificada';
  const summary = XLSX.utils.aoa_to_sheet([
    ['Empresa', data.companyName || 'Empresa Analizada'],
    ['Moneda', currency],
    ['Período anterior', previous],
    ['Período actual', current],
    ['DuPont', describeDupont(data.ratios)],
  ]);
  summary['!cols'] = [{ wch: 24 }, { wch: 90 }];
  XLSX.utils.book_append_sheet(wb, summary, 'Resumen');

  // ==========================================
  // HOJA 1: RAZONES FINANCIERAS (Por categorías)
  // ==========================================
  const unavailable = 'No disponible';
  const profitability = (label: string, formula: string, key: string, alias: string, row: number) => {
    const before = data.ratios?.[key]?.periodoAnterior ?? data.ratios?.[alias]?.periodoAnterior;
    const after = data.ratios?.[key]?.periodoActual ?? data.ratios?.[alias]?.periodoActual;
    return [label, formula, before ?? unavailable, after ?? unavailable,
      before == null || after == null ? unavailable : { f: 'D' + row + '-C' + row, v: after - before }];
  };
  const ratiosRows: any[] = [
    ['1. RAZONES FINANCIERAS (RATIOS)'],
    ['Empresa:', data.companyName || 'Empresa Analizada'],
    ['Fecha:', data.reportDate || new Date().toLocaleDateString('es-ES')],
    [''],
    ['1. RAZONES DE LIQUIDEZ'],
    ['Razón Financiera', 'Fórmula', 'Período Anterior', 'Período Actual', 'Variación'],
    [
      'Razón Corriente (veces)',
      'Activo Circulante / Pasivo Circulante',
      data.ratios?.razon_circulante?.periodoAnterior ?? data.ratios?.razon_corriente?.periodoAnterior ?? 0,
      data.ratios?.razon_circulante?.periodoActual ?? data.ratios?.razon_corriente?.periodoActual ?? 0,
      { f: 'D7-C7', v: (data.ratios?.razon_circulante?.periodoActual ?? 0) - (data.ratios?.razon_circulante?.periodoAnterior ?? 0) },
    ],
    [
      'Prueba Ácida (veces)',
      '(Activo Circulante - Inventarios) / Pasivo Circulante',
      data.ratios?.prueba_acida?.periodoAnterior ?? data.ratios?.razon_rapida?.periodoAnterior ?? 0,
      data.ratios?.prueba_acida?.periodoActual ?? data.ratios?.razon_rapida?.periodoActual ?? 0,
      { f: 'D8-C8', v: (data.ratios?.prueba_acida?.periodoActual ?? 0) - (data.ratios?.prueba_acida?.periodoAnterior ?? 0) },
    ],
    [
      'Capital de Trabajo Neto (' + currency + ')',
      'Activo Circulante - Pasivo Circulante',
      data.ratios?.capital_de_trabajo_neto?.periodoAnterior ?? data.ratios?.capital_trabajo_neto?.periodoAnterior ?? 0,
      data.ratios?.capital_de_trabajo_neto?.periodoActual ?? data.ratios?.capital_trabajo_neto?.periodoActual ?? 0,
      { f: 'D9-C9', v: (data.ratios?.capital_de_trabajo_neto?.periodoActual ?? 0) - (data.ratios?.capital_de_trabajo_neto?.periodoAnterior ?? 0) },
    ],
    [''],
    ['2. RAZONES DE ACTIVIDAD Y EFICIENCIA'],
    ['Razón Financiera', 'Fórmula', 'Período Anterior', 'Período Actual', 'Variación'],
    [
      'Rotación de Inventarios (veces)',
      'Costo de Ventas / Inventarios',
      data.ratios?.rotacion_inventarios?.periodoAnterior ?? 0,
      data.ratios?.rotacion_inventarios?.periodoActual ?? 0,
      { f: 'D13-C13', v: (data.ratios?.rotacion_inventarios?.periodoActual ?? 0) - (data.ratios?.rotacion_inventarios?.periodoAnterior ?? 0) },
    ],
    [
      'Días de Inventario (días)',
      '365 / Rotación de Inventarios',
      data.ratios?.dias_inventario?.periodoAnterior ?? 0,
      data.ratios?.dias_inventario?.periodoActual ?? 0,
      { f: 'D14-C14', v: (data.ratios?.dias_inventario?.periodoActual ?? 0) - (data.ratios?.dias_inventario?.periodoAnterior ?? 0) },
    ],
    [
      'Rotación Cuentas por Cobrar (veces)',
      'Ventas Netas / Cuentas por Cobrar',
      data.ratios?.rotacion_cuentas_por_cobrar?.periodoAnterior ?? 0,
      data.ratios?.rotacion_cuentas_por_cobrar?.periodoActual ?? 0,
      { f: 'D15-C15', v: (data.ratios?.rotacion_cuentas_por_cobrar?.periodoActual ?? 0) - (data.ratios?.rotacion_cuentas_por_cobrar?.periodoAnterior ?? 0) },
    ],
    [
      'Días de Cobro (días)',
      '(Cuentas por Cobrar * 365) / Ventas',
      data.ratios?.dias_cobro?.periodoAnterior ?? data.ratios?.periodo_promedio_cobro?.periodoAnterior ?? 0,
      data.ratios?.dias_cobro?.periodoActual ?? data.ratios?.periodo_promedio_cobro?.periodoActual ?? 0,
      { f: 'D16-C16', v: (data.ratios?.dias_cobro?.periodoActual ?? 0) - (data.ratios?.dias_cobro?.periodoAnterior ?? 0) },
    ],
    [
      'Rotación de Activos Totales (veces)',
      'Ventas Netas / Activos Totales',
      data.ratios?.rotacion_activos_totales?.periodoAnterior ?? 0,
      data.ratios?.rotacion_activos_totales?.periodoActual ?? 0,
      { f: 'D17-C17', v: (data.ratios?.rotacion_activos_totales?.periodoActual ?? 0) - (data.ratios?.rotacion_activos_totales?.periodoAnterior ?? 0) },
    ],
    [''],
    ['3. RAZONES DE ENDEUDAMIENTO Y SOLVENCIA'],
    ['Razón Financiera', 'Fórmula', 'Período Anterior', 'Período Actual', 'Variación'],
    [
      'Razón de Endeudamiento (%)',
      'Pasivo Total / Activo Total',
      data.ratios?.razon_endeudamiento?.periodoAnterior ?? data.ratios?.endeudamiento_total?.periodoAnterior ?? 0,
      data.ratios?.razon_endeudamiento?.periodoActual ?? data.ratios?.endeudamiento_total?.periodoActual ?? 0,
      { f: 'D21-C21', v: (data.ratios?.razon_endeudamiento?.periodoActual ?? 0) - (data.ratios?.razon_endeudamiento?.periodoAnterior ?? 0) },
    ],
    [
      'Razón Pasivo a Capital (veces)',
      'Pasivo Total / Capital Contable',
      data.ratios?.razon_pasivo_capital?.periodoAnterior ?? data.ratios?.estructura_capital?.periodoAnterior ?? 0,
      data.ratios?.razon_pasivo_capital?.periodoActual ?? data.ratios?.estructura_capital?.periodoActual ?? 0,
      { f: 'D22-C22', v: (data.ratios?.razon_pasivo_capital?.periodoActual ?? 0) - (data.ratios?.razon_pasivo_capital?.periodoAnterior ?? 0) },
    ],
    [
      'Cobertura de Intereses (veces)',
      'Utilidad de Operación / Gastos Financieros',
      data.ratios?.cobertura_intereses?.periodoAnterior ?? 0,
      data.ratios?.cobertura_intereses?.periodoActual ?? 0,
      { f: 'D23-C23', v: (data.ratios?.cobertura_intereses?.periodoActual ?? 0) - (data.ratios?.cobertura_intereses?.periodoAnterior ?? 0) },
    ],
    [''],
    ['4. RAZONES DE RENTABILIDAD'],
    ['Razón Financiera', 'Fórmula', 'Período Anterior', 'Período Actual', 'Variación'],
    [
      'Margen Bruto (%)',
      'Utilidad Bruta / Ventas Netas',
      data.ratios?.margen_utilidad_bruta?.periodoAnterior ?? data.ratios?.margen_bruto?.periodoAnterior ?? 0,
      data.ratios?.margen_utilidad_bruta?.periodoActual ?? data.ratios?.margen_bruto?.periodoActual ?? 0,
      { f: 'D27-C27', v: (data.ratios?.margen_utilidad_bruta?.periodoActual ?? 0) - (data.ratios?.margen_utilidad_bruta?.periodoAnterior ?? 0) },
    ],
    [
      'Margen Operativo (%)',
      'Utilidad Operativa / Ventas Netas',
      data.ratios?.margen_utilidad_operativa?.periodoAnterior ?? data.ratios?.margen_operativo?.periodoAnterior ?? 0,
      data.ratios?.margen_utilidad_operativa?.periodoActual ?? data.ratios?.margen_operativo?.periodoActual ?? 0,
      { f: 'D28-C28', v: (data.ratios?.margen_utilidad_operativa?.periodoActual ?? 0) - (data.ratios?.margen_utilidad_operativa?.periodoAnterior ?? 0) },
    ],
    profitability('Margen Neto (%)', 'Utilidad Neta / Ventas Netas', 'margen_utilidad_neta', 'margen_neto', 29),
    profitability('ROA - Rendimiento s/ Activos (%)', 'Utilidad Neta / Activos Totales', 'rentabilidad_activo_roa', 'roa', 30),
    profitability('ROE - Rendimiento s/ Patrimonio (%)', 'Utilidad Neta / Capital Contable', 'rentabilidad_patrimonio_roe', 'roe', 31),
  ];

  const wsRatios = XLSX.utils.aoa_to_sheet(ratiosRows);
  XLSX.utils.book_append_sheet(wb, wsRatios, '1. Razones Financieras');

  // ==========================================
  // HOJA 2: ANÁLISIS VERTICAL Y HORIZONTAL
  // ==========================================
  const vhRows: any[] = [
    ['2. ANÁLISIS VERTICAL Y HORIZONTAL'],
    [''],
    ['BALANCE GENERAL'],
    ['Cuenta', 'Período Actual (' + currency + ')', 'Vert. Act. (%)', 'Período Anterior (' + currency + ')', 'Vert. Ant. (%)', 'Var. Absoluta (' + currency + ')', 'Var. Relativa (%)'],
  ];

  const bsRows = data.verticalHorizontal.balanceSheet || [];
  let bsTotalRowIndex = bsRows.findIndex(r => r.cuenta === 'total_activo' || r.cuenta === 'total_activos') + 5;
  if (bsTotalRowIndex < 5) bsTotalRowIndex = bsRows.length + 4;

  bsRows.forEach((row, idx) => {
    const rowNum = idx + 5;
    if (row.isHeader) {
      vhRows.push([formatAccountName(row.cuenta), '', '', '', '', '', '']);
    } else {
      const act = row.periodoActual ?? 0;
      const ant = row.periodoAnterior ?? 0;
      vhRows.push([
        formatAccountName(row.cuenta),
        act,
        { f: `B${rowNum}/$B$${bsTotalRowIndex}`, v: row.verticalActual !== null ? row.verticalActual / 100 : 0 },
        ant,
        { f: `D${rowNum}/$D$${bsTotalRowIndex}`, v: row.verticalAnterior !== null ? row.verticalAnterior / 100 : 0 },
        { f: `B${rowNum}-D${rowNum}`, v: row.variacionAbsoluta ?? (act - ant) },
        { f: `IF(D${rowNum}<>0,(B${rowNum}-D${rowNum})/ABS(D${rowNum}),0)`, v: row.variacionRelativa !== null ? row.variacionRelativa / 100 : 0 },
      ]);
    }
  });

  const isStartRow = vhRows.length + 3;
  vhRows.push(['']);
  vhRows.push(['ESTADO DE RESULTADOS']);
  vhRows.push(['Cuenta', 'Período Actual (' + currency + ')', 'Vert. Act. (%)', 'Período Anterior (' + currency + ')', 'Vert. Ant. (%)', 'Var. Absoluta (' + currency + ')', 'Var. Relativa (%)']);

  const isRows = data.verticalHorizontal.incomeStatement || [];
  const isVentasRowIndex = isStartRow + 1;

  isRows.forEach((row, idx) => {
    const rowNum = isStartRow + 1 + idx;
    if (row.isHeader) {
      vhRows.push([formatAccountName(row.cuenta), '', '', '', '', '', '']);
    } else {
      const act = row.periodoActual ?? 0;
      const ant = row.periodoAnterior ?? 0;
      vhRows.push([
        formatAccountName(row.cuenta),
        act,
        { f: `B${rowNum}/$B$${isVentasRowIndex}`, v: row.verticalActual !== null ? row.verticalActual / 100 : 0 },
        ant,
        { f: `D${rowNum}/$D$${isVentasRowIndex}`, v: row.verticalAnterior !== null ? row.verticalAnterior / 100 : 0 },
        { f: `B${rowNum}-D${rowNum}`, v: row.variacionAbsoluta ?? (act - ant) },
        { f: `IF(D${rowNum}<>0,(B${rowNum}-D${rowNum})/ABS(D${rowNum}),0)`, v: row.variacionRelativa !== null ? row.variacionRelativa / 100 : 0 },
      ]);
    }
  });

  const wsVH = XLSX.utils.aoa_to_sheet(vhRows);
  XLSX.utils.book_append_sheet(wb, wsVH, '2. Vertical y Horizontal');

  // ==========================================
  // HOJA 3: PUNTO DE EQUILIBRIO
  // ==========================================
  const peRows: any[] = [
    ['3. PUNTO DE EQUILIBRIO (BREAK-EVEN)'],
    [''],
    ['Componente Financiero', 'Fórmula', 'Período Anterior (' + currency + ')', 'Período Actual (' + currency + ')', 'Variación (' + currency + ')'],
    [
      'Ventas Netas Totales (V)',
      'Ingresos Operativos',
      data.breakEven?.periodoAnterior?.ventas ?? 0,
      data.breakEven?.periodoActual?.ventas ?? 0,
      { f: 'D4-C4', v: (data.breakEven?.periodoActual?.ventas ?? 0) - (data.breakEven?.periodoAnterior?.ventas ?? 0) },
    ],
    [
      'Costos Variables (CV)',
      'Costo de Ventas',
      data.breakEven?.periodoAnterior?.costosVariables ?? 0,
      data.breakEven?.periodoActual?.costosVariables ?? 0,
      { f: 'D5-C5', v: (data.breakEven?.periodoActual?.costosVariables ?? 0) - (data.breakEven?.periodoAnterior?.costosVariables ?? 0) },
    ],
    [
      'Costos y Gastos Fijos (CF)',
      'Gastos Operativos',
      data.breakEven?.periodoAnterior?.costosFijos ?? 0,
      data.breakEven?.periodoActual?.costosFijos ?? 0,
      { f: 'D6-C6', v: (data.breakEven?.periodoActual?.costosFijos ?? 0) - (data.breakEven?.periodoAnterior?.costosFijos ?? 0) },
    ],
    [
      'Margen de Contribución (MC)',
      'Ventas - Costos Variables',
      { f: 'C4-C5', v: data.breakEven?.periodoAnterior?.margenContribucion ?? 0 },
      { f: 'D4-D5', v: data.breakEven?.periodoActual?.margenContribucion ?? 0 },
      { f: 'D7-C7', v: (data.breakEven?.periodoActual?.margenContribucion ?? 0) - (data.breakEven?.periodoAnterior?.margenContribucion ?? 0) },
    ],
    [
      'Razón Margen de Contribución (RMC)',
      'MC / Ventas',
      { f: 'C7/C4', v: data.breakEven?.periodoAnterior?.razonMargenContribucion ?? 0 },
      { f: 'D7/D4', v: data.breakEven?.periodoActual?.razonMargenContribucion ?? 0 },
      { f: 'D8-C8', v: (data.breakEven?.periodoActual?.razonMargenContribucion ?? 0) - (data.breakEven?.periodoAnterior?.razonMargenContribucion ?? 0) },
    ],
    [
      'PUNTO DE EQUILIBRIO EN VENTAS (' + currency + ')',
      'Costos Fijos / RMC',
      { f: 'C6/C8', v: data.breakEven?.periodoAnterior?.puntoEquilibrioVentas ?? 0 },
      { f: 'D6/D8', v: data.breakEven?.periodoActual?.puntoEquilibrioVentas ?? 0 },
      { f: 'D9-C9', v: (data.breakEven?.periodoActual?.puntoEquilibrioVentas ?? 0) - (data.breakEven?.periodoAnterior?.puntoEquilibrioVentas ?? 0) },
    ],
    [
      'Margen de Seguridad (' + currency + ')',
      'Ventas - Punto de Equilibrio',
      { f: 'C4-C9', v: data.breakEven?.periodoAnterior?.margenSeguridadMonto ?? 0 },
      { f: 'D4-D9', v: data.breakEven?.periodoActual?.margenSeguridadMonto ?? 0 },
      { f: 'D10-C10', v: (data.breakEven?.periodoActual?.margenSeguridadMonto ?? 0) - (data.breakEven?.periodoAnterior?.margenSeguridadMonto ?? 0) },
    ],
    [
      'Margen de Seguridad (%)',
      'Margen de Seguridad ($) / Ventas',
      { f: 'C10/C4', v: (data.breakEven?.periodoAnterior?.margenSeguridadPorcentaje ?? 0) / 100 },
      { f: 'D10/D4', v: (data.breakEven?.periodoActual?.margenSeguridadPorcentaje ?? 0) / 100 },
      { f: 'D11-C11', v: ((data.breakEven?.periodoActual?.margenSeguridadPorcentaje ?? 0) - (data.breakEven?.periodoAnterior?.margenSeguridadPorcentaje ?? 0)) / 100 },
    ],
  ];

  if (data.breakEvenUnits?.periodoActual?.pvu) {
    peRows.push(['']);
    peRows.push(['DESGLOSE UNITARIO (UNIT ECONOMICS)']);
    peRows.push(['Métrica Unitaria', 'Fórmula', 'Período Anterior', 'Período Actual', 'Variación']);
    peRows.push(['Precio de Venta Unitario (PVU) (' + currency + ')', 'Entrada', data.breakEvenUnits.periodoAnterior?.pvu ?? 0, data.breakEvenUnits.periodoActual?.pvu ?? 0, { f: 'D15-C15', v: (data.breakEvenUnits.periodoActual?.pvu ?? 0) - (data.breakEvenUnits.periodoAnterior?.pvu ?? 0) }]);
    peRows.push(['Costo Variable Unitario (CVU) (' + currency + ')', 'CV / Unidades', data.breakEvenUnits.periodoAnterior?.costoVariableUnitario ?? 0, data.breakEvenUnits.periodoActual?.costoVariableUnitario ?? 0, { f: 'D16-C16', v: (data.breakEvenUnits.periodoActual?.costoVariableUnitario ?? 0) - (data.breakEvenUnits.periodoAnterior?.costoVariableUnitario ?? 0) }]);
    peRows.push(['Margen Contribución Unitario (MCU) (' + currency + ')', 'PVU - CVU', { f: 'C15-C16', v: data.breakEvenUnits.periodoAnterior?.margenContribucionUnitario ?? 0 }, { f: 'D15-D16', v: data.breakEvenUnits.periodoActual?.margenContribucionUnitario ?? 0 }, { f: 'D17-C17', v: 0 }]);
    peRows.push(['Punto de Equilibrio en Unidades (u)', 'CF / MCU', { f: 'C6/C17', v: data.breakEvenUnits.periodoAnterior?.peUnidades ?? 0 }, { f: 'D6/D17', v: data.breakEvenUnits.periodoActual?.peUnidades ?? 0 }, { f: 'D18-C18', v: 0 }]);
    peRows.push(['Margen de Seguridad en Unidades (u)', 'MS ($) / PVU', { f: 'C10/C15', v: data.breakEvenUnits.periodoAnterior?.margenSeguridadUnidades ?? 0 }, { f: 'D10/D15', v: data.breakEvenUnits.periodoActual?.margenSeguridadUnidades ?? 0 }, { f: 'D19-C19', v: 0 }]);
  }

  const wsPE = XLSX.utils.aoa_to_sheet(peRows);
  XLSX.utils.book_append_sheet(wb, wsPE, '3. Punto de Equilibrio');

  // ==========================================
  // HOJA 4: SISTEMA DUPONT
  // ==========================================
  const mNetoAnt = data.ratios?.dupont_margen_neta?.periodoAnterior ?? data.ratios?.margen_utilidad_neta?.periodoAnterior;
  const mNetoAct = data.ratios?.dupont_margen_neta?.periodoActual ?? data.ratios?.margen_utilidad_neta?.periodoActual;
  const rotActAnt = data.ratios?.dupont_rotacion_activos?.periodoAnterior ?? data.ratios?.rotacion_activos_totales?.periodoAnterior;
  const rotActAct = data.ratios?.dupont_rotacion_activos?.periodoActual ?? data.ratios?.rotacion_activos_totales?.periodoActual;
  const apalAnt = data.ratios?.dupont_apalancamiento?.periodoAnterior;
  const apalAct = data.ratios?.dupont_apalancamiento?.periodoActual;
  const factors = compareDupont(data.ratios);
  const factor = (change?: number) => change == null ? unavailable : formatNumber(change * 100) + ' pp';
  const roePrior = mNetoAnt == null || rotActAnt == null || apalAnt == null
    ? unavailable : { f: 'C5*C6*C7', v: mNetoAnt * rotActAnt * apalAnt };
  const roeCurrent = mNetoAct == null || rotActAct == null || apalAct == null
    ? unavailable : { f: 'D5*D6*D7', v: mNetoAct * rotActAct * apalAct };

  const dupontRows: any[] = [
    ['4. SISTEMA DUPONT (DESGLOSE DEL ROE)'],
    ['Fórmula: ROE = Margen Neto (%) × Rotación de Activos (veces) × Multiplicador de Capital (veces)'],
    [''],
    ['Componente DuPont', 'Fórmula', previous, current, 'Impacto Factorial en ROE'],
    ['1. Margen Neto (%)', 'Utilidad Neta / Ventas', mNetoAnt ?? unavailable, mNetoAct ?? unavailable, factor(factors?.margin)],
    ['2. Rotación de Activos (veces)', 'Ventas / Activos Totales', rotActAnt ?? unavailable, rotActAct ?? unavailable, factor(factors?.turnover)],
    ['3. Multiplicador de Capital (veces)', 'Activos Totales / Capital', apalAnt ?? unavailable, apalAct ?? unavailable, factor(factors?.leverage)],
    ['ROE RESULTANTE (%)', '(1) × (2) × (3)', roePrior, roeCurrent,
      factors ? { f: 'D8-C8', v: factors.current - factors.previous } : unavailable],
  ];

  const wsDuPont = XLSX.utils.aoa_to_sheet(dupontRows);
  XLSX.utils.book_append_sheet(wb, wsDuPont, '4. Sistema DuPont');

  // ==========================================
  // HOJA 5: APALANCAMIENTO
  // ==========================================
  const gaoAnt = data.leverage?.periodoAnterior?.gao ?? 1.5;
  const gaoAct = data.leverage?.periodoActual?.gao ?? 1.4;
  const gafAnt = data.leverage?.periodoAnterior?.gaf ?? 1.2;
  const gafAct = data.leverage?.periodoActual?.gaf ?? 1.15;

  const leverageRows: any[] = [
    ['5. GRADOS DE APALANCAMIENTO (OPERATIVO, FINANCIERO Y TOTAL)'],
    [''],
    ['Grado de Apalancamiento', 'Fórmula', 'Período Anterior', 'Período Actual', 'Variación'],
    [
      'GAO (Apalancamiento Operativo)',
      'Margen de Contribución / Utilidad de Operación (UAII)',
      gaoAnt,
      gaoAct,
      { f: 'D4-C4', v: gaoAct - gaoAnt },
    ],
    [
      'GAF (Apalancamiento Financiero)',
      'Utilidad de Operación (UAII) / Utilidad Antes de Impuestos (UAI)',
      gafAnt,
      gafAct,
      { f: 'D5-C5', v: gafAct - gafAnt },
    ],
    [
      'GAT (Apalancamiento Total)',
      'GAO × GAF',
      { f: 'C4*C5', v: gaoAnt * gafAnt },
      { f: 'D4*D5', v: gaoAct * gafAct },
      { f: 'D6-C6', v: (gaoAct * gafAct) - (gaoAnt * gafAnt) },
    ],
  ];

  const wsLeverage = XLSX.utils.aoa_to_sheet(leverageRows);
  XLSX.utils.book_append_sheet(wb, wsLeverage, '5. Apalancamiento');

  // ==========================================
  // HOJA 6: ORIGEN Y APLICACIÓN DE FONDOS (EAF)
  // ==========================================
  const eafRows: any[] = [
    ['6. ESTADO DE ORIGEN Y APLICACIÓN DE FONDOS (EAF)'],
    [''],
    ['Cuenta', 'Período Actual (' + currency + ')', 'Período Anterior (' + currency + ')', 'Cambio Neto (' + currency + ')', 'Origen (Fuente) (' + currency + ')', 'Aplicación (Uso) (' + currency + ')'],
  ];

  let eafRowIndex = 4;
  const origenCells: string[] = [];
  const aplicacionCells: string[] = [];

  const addEafSection = (title: string, items: any[], isAsset: boolean) => {
    if (!items || items.length === 0) return;
    eafRows.push([`--- ${title} ---`, '', '', '', '', '']);
    eafRowIndex++;

    items.forEach((item) => {
      const rowNum = eafRowIndex;
      const act = item.periodoActual ?? 0;
      const ant = item.periodoAnterior ?? 0;
      const cambio = act - ant;

      if (isAsset) {
        // Activo: Disminución (<0) es Origen, Aumento (>0) es Aplicación
        eafRows.push([
          formatAccountName(item.cuenta),
          act,
          ant,
          { f: `B${rowNum}-C${rowNum}`, v: cambio },
          { f: `IF(D${rowNum}<0,-D${rowNum},0)`, v: cambio < 0 ? -cambio : 0 },
          { f: `IF(D${rowNum}>0,D${rowNum},0)`, v: cambio > 0 ? cambio : 0 },
        ]);
      } else {
        // Pasivo y Capital: Aumento (>0) es Origen, Disminución (<0) es Aplicación
        eafRows.push([
          formatAccountName(item.cuenta),
          act,
          ant,
          { f: `B${rowNum}-C${rowNum}`, v: cambio },
          { f: `IF(D${rowNum}>0,D${rowNum},0)`, v: cambio > 0 ? cambio : 0 },
          { f: `IF(D${rowNum}<0,-D${rowNum},0)`, v: cambio < 0 ? -cambio : 0 },
        ]);
      }
      origenCells.push(`E${rowNum}`);
      aplicacionCells.push(`F${rowNum}`);
      eafRowIndex++;
    });
  };

  if (data.eaf) {
    addEafSection('ACTIVOS', data.eaf.activos, true);
    addEafSection('PASIVOS', data.eaf.pasivos, false);
    addEafSection('CAPITAL CONTABLE', data.eaf.capitalContable, false);

    eafRows.push(['']);
    const totRow = eafRowIndex + 1;
    const origenFormula = origenCells.length > 0 ? `SUM(${origenCells[0]}:${origenCells[origenCells.length - 1]})` : '0';
    const aplicacionFormula = aplicacionCells.length > 0 ? `SUM(${aplicacionCells[0]}:${aplicacionCells[aplicacionCells.length - 1]})` : '0';

    eafRows.push([
      'TOTALES CONSOLIDADOS',
      '',
      '',
      '',
      { f: origenFormula, v: data.eaf.totalOrigen ?? 0 },
      { f: aplicacionFormula, v: data.eaf.totalAplicacion ?? 0 },
    ]);
  } else {
    eafRows.push(['No se suministraron datos para el EAF.', '', '', '', '', '']);
  }

  const wsEAF = XLSX.utils.aoa_to_sheet(eafRows);
  XLSX.utils.book_append_sheet(wb, wsEAF, '6. Origen y Aplicacion');

  // ==========================================
  // HOJA 7: FLUJO DE EFECTIVO (EFE)
  // ==========================================
  const efeData: EFEDetailedResult | null = data.efeDetailed || (data.financialData?.balanceSheet && data.financialData?.incomeStatement
    ? calculateEFEDetailed(data.financialData.balanceSheet, data.financialData.incomeStatement)
    : null);

  const efeRows: any[] = [
    ['7. ESTADO DE FLUJOS DE EFECTIVO (EFE - DIRECTO E INDIRECTO)'],
    ['Empresa:', data.companyName || 'Empresa Analizada'],
    ['Fecha:', data.reportDate || new Date().toLocaleDateString('es-ES')],
    [''],
    ['MÉTODO INDIRECTO (CONCILIACIÓN DESDE LA UTILIDAD NETA)'],
    ['Actividad / Partida Contable', 'Monto (' + currency + ')'],
  ];

  if (efeData) {
    efeRows.push(['1. ACTIVIDADES DE OPERACIÓN', '']);
    efeRows.push(['Utilidad Neta del Ejercicio', efeData.metodoIndirecto.utilidadNeta]);
    efeRows.push(['(+) Ajustes por partidas que no requieren efectivo:', '']);
    efeData.metodoIndirecto.ajustesPartidasNoEfectivo.forEach((aj: any) => {
      efeRows.push([`   ${aj.cuenta}`, aj.monto]);
    });
    efeRows.push(['(+/-) Cambios en cuentas de capital de trabajo:', '']);
    efeData.metodoIndirecto.operacion
      .filter((op: any) => op.subcategoria === 'Capital de Trabajo')
      .forEach((op: any) => {
        efeRows.push([`   ${op.cuenta}`, op.monto]);
      });
    efeRows.push(['FLUJO NETO DE ACTIVIDADES DE OPERACIÓN', efeData.metodoIndirecto.totalOperacion]);
    efeRows.push(['']);

    efeRows.push(['2. ACTIVIDADES DE INVERSIÓN', '']);
    efeData.metodoIndirecto.inversion.forEach((inv: any) => {
      efeRows.push([`   ${inv.cuenta}`, inv.monto]);
    });
    efeRows.push(['FLUJO NETO DE ACTIVIDADES DE INVERSIÓN', efeData.metodoIndirecto.totalInversion]);
    efeRows.push(['']);

    efeRows.push(['3. ACTIVIDADES DE FINANCIAMIENTO', '']);
    efeData.metodoIndirecto.financiamiento.forEach((fin: any) => {
      efeRows.push([`   ${fin.cuenta}`, fin.monto]);
    });
    efeRows.push(['FLUJO NETO DE ACTIVIDADES DE FINANCIAMIENTO', efeData.metodoIndirecto.totalFinanciamiento]);
    efeRows.push(['']);

    efeRows.push(['4. CONCILIACIÓN DE EFECTIVO Y EQUIVALENTES', '']);
    efeRows.push(['Efectivo y Equivalentes al Inicio del Período', efeData.resumen.efectivoInicioPeriodo]);
    efeRows.push(['Aumento / (Disminución) Neto en Efectivo', efeData.resumen.aumentoNetoEfectivo]);
    efeRows.push(['Efectivo y Equivalentes al Final del Período', efeData.resumen.efectivoFinalPeriodo]);

    if (efeData.metodoDirecto) {
      efeRows.push(['']);
      efeRows.push(['MÉTODO DIRECTO (COBROS Y PAGOS MONETARIOS OPERATIVOS)']);
      efeRows.push(['Concepto Monetario', 'Monto (' + currency + ')']);
      efeData.metodoDirecto.entradasOperacion?.forEach((ent: any) => {
        efeRows.push([ent.cuenta, ent.monto]);
      });
      efeData.metodoDirecto.salidasOperacion?.forEach((sal: any) => {
        efeRows.push([sal.cuenta, sal.monto]);
      });
      efeRows.push(['FLUJO NETO OPERATIVO (MÉTODO DIRECTO)', efeData.metodoDirecto.totalOperacionDirecto]);
    }
  } else {
    efeRows.push(['No se suministraron datos suficientes para el EFE.', '']);
  }

  const wsEFE = XLSX.utils.aoa_to_sheet(efeRows);
  XLSX.utils.book_append_sheet(wb, wsEFE, '7. Flujo de Efectivo');

  // ==========================================
  // HOJA 8: PLANEACIÓN Y PRESUPUESTOS MAESTROS
  // ==========================================
  const budgetData: BudgetPlanningResult | null = data.budgetPlanning || (data.financialData
    ? calculateBudgetPlanning(data.financialData)
    : null);

  const budgetRows: any[] = [
    ['8. PLANEACIÓN Y PRESUPUESTOS MAESTROS (PROYECCIÓN 4 TRIMESTRES)'],
    ['Empresa:', data.companyName || 'Empresa Analizada'],
    ['Fecha:', data.reportDate || new Date().toLocaleDateString('es-ES')],
    [''],
    ['A. PRESUPUESTO DE VENTAS PROYECTADAS'],
    ['Trimestre', 'Ventas Contado (' + currency + ')', 'Ventas Crédito (' + currency + ')', 'Ventas Totales Proyectadas (' + currency + ')'],
  ];

  if (budgetData) {
    budgetData.presupuestoVentas.forEach((v) => {
      budgetRows.push([v.periodo, v.ventasContado, v.ventasCredito, v.ventasTotales]);
    });
    budgetRows.push([
      'TOTAL ANUAL PROYECTADO',
      budgetData.presupuestoVentas.reduce((acc, v) => acc + v.ventasContado, 0),
      budgetData.presupuestoVentas.reduce((acc, v) => acc + v.ventasCredito, 0),
      budgetData.totalesAnuales.ventasTotales,
    ]);

    budgetRows.push(['']);
    budgetRows.push(['B. PRESUPUESTO DE COMPRAS REQUERIDAS']);
    budgetRows.push(['Trimestre', 'Costo de Ventas (' + currency + ')', 'Inv. Final Deseado (' + currency + ')', 'Necesidad Total (' + currency + ')', 'Inv. Inicial (' + currency + ')', 'Compras Requeridas (' + currency + ')']);
    budgetData.presupuestoCompras.forEach((c) => {
      budgetRows.push([c.periodo, c.costoVentas, c.inventarioFinalDeseado, c.costoVentas + c.inventarioFinalDeseado, c.inventarioInicial, c.comprasRequeridas]);
    });
    budgetRows.push([
      'TOTAL ANUAL COMPRAS',
      budgetData.totalesAnuales.costoVentasTotal,
      '—',
      '—',
      '—',
      budgetData.totalesAnuales.comprasTotales,
    ]);

    budgetRows.push(['']);
    budgetRows.push(['C. PRESUPUESTO DE GASTOS OPERATIVOS']);
    budgetRows.push(['Trimestre', 'Gastos Fijos (' + currency + ')', 'Gastos Variables (' + currency + ')', 'Total Gastos Operativos (' + currency + ')']);
    budgetData.presupuestoGastos.forEach((g) => {
      budgetRows.push([g.periodo, g.gastosFijos, g.gastosVariables, g.totalGastos]);
    });
    budgetRows.push([
      'TOTAL ANUAL GASTOS',
      budgetData.presupuestoGastos.reduce((acc, g) => acc + g.gastosFijos, 0),
      budgetData.presupuestoGastos.reduce((acc, g) => acc + g.gastosVariables, 0),
      budgetData.totalesAnuales.gastosTotales
    ]);

    budgetRows.push(['']);
    budgetRows.push(['D. PRESUPUESTO DE CAJA Y TESORERÍA']);
    budgetRows.push([
      'Trimestre',
      'Saldo Inicial (' + currency + ')',
      'Entradas Efectivo (' + currency + ')',
      'Salidas Efectivo (' + currency + ')',
      'Flujo Neto (' + currency + ')',
      'Saldo Antes Financ. (' + currency + ')',
      'Saldo Mínimo (' + currency + ')',
      'Financiamiento Requerido (' + currency + ')',
      'Saldo Final (' + currency + ')',
    ]);
    budgetData.presupuestoCaja.forEach((c) => {
      budgetRows.push([
        c.periodo,
        c.saldoInicial,
        c.entradasEfectivo,
        c.salidasEfectivo,
        c.flujoNeto,
        c.saldoFinalSinFinanciamiento,
        budgetData.parametros.saldoMinimoCaja,
        c.financiamientoRequerido,
        c.saldoFinalEfectivo,
      ]);
    });
    budgetRows.push([
      'TOTAL ANUAL TESORERÍA',
      '—',
      budgetData.presupuestoCaja.reduce((acc, c) => acc + c.entradasEfectivo, 0),
      budgetData.presupuestoCaja.reduce((acc, c) => acc + c.salidasEfectivo, 0),
      budgetData.totalesAnuales.flujoNetoTotal,
      '—',
      '—',
      budgetData.presupuestoCaja.reduce((acc, c) => acc + c.financiamientoRequerido, 0),
      budgetData.totalesAnuales.saldoFinalProyectado,
    ]);
  } else {
    budgetRows.push(['No se dispone de datos para la planeación y presupuestos.', '']);
  }

  const wsBudget = XLSX.utils.aoa_to_sheet(budgetRows);
  XLSX.utils.book_append_sheet(wb, wsBudget, '8. Planeacion y Presupuestos');

  // ==========================================
  // HOJA 9: ESTADOS FINANCIEROS PROFORMA Y FER
  // ==========================================
  const proformaData: ProformaResult = data.proforma || calculateProformaStatements(data.financialData);

  const proformaRows: any[] = [
    ['9. ESTADOS FINANCIEROS PROFORMA Y FINANCIAMIENTO EXTERNO REQUERIDO (FER)'],
    ['Empresa:', data.companyName || 'Empresa Analizada'],
    ['Fecha:', data.reportDate || new Date().toLocaleDateString('es-ES')],
    [`Supuestos: Crecimiento de Ventas: ${proformaData.tasaCrecimientoVentas}% | Tasa de Retención de Utilidades: ${proformaData.tasaRetencionUtilidadesPct}%`],
    [''],
    ['A. ESTADO DE RESULTADOS PROFORMA'],
    ['Concepto', proformaData.periodoAnteriorLabel || 'Período Anterior (' + currency + ')', proformaData.periodoActualLabel || 'Período Actual (' + currency + ')', proformaData.proyeccionLabel || 'Proyección Proforma (' + currency + ')', 'Variación / Crecimiento (%)'],
  ];

  if (proformaData) {
    proformaData.estadoResultadosFilas.forEach((row) => {
      proformaRows.push([
        row.concepto,
        row.anterior ?? '—',
        row.actual ?? '—',
        row.proforma ?? '—',
        row.pctSobreVentas !== null && row.pctSobreVentas !== undefined ? `${row.pctSobreVentas.toFixed(1)}%` : '—',
      ]);
    });

    proformaRows.push(['']);
    proformaRows.push(['B. BALANCE GENERAL PROFORMA']);
    proformaRows.push(['Cuenta / Agrupación', proformaData.periodoAnteriorLabel || 'Período Anterior (' + currency + ')', proformaData.periodoActualLabel || 'Período Actual (' + currency + ')', proformaData.proyeccionLabel || 'Proyección Proforma (' + currency + ')', 'Distribución (%)']);
    proformaData.balanceGeneralFilas.forEach((row) => {
      proformaRows.push([
        row.concepto,
        row.anterior ?? '—',
        row.actual ?? '—',
        row.proforma ?? '—',
        row.distribucionPct !== null && row.distribucionPct !== undefined ? `${row.distribucionPct.toFixed(1)}%` : '—',
      ]);
    });

    proformaRows.push(['']);
    proformaRows.push(['C. CÁLCULO DEL FINANCIAMIENTO EXTERNO REQUERIDO (FER / DFN)']);
    proformaRows.push(['Componente FER', 'Monto Proforma (' + currency + ')', 'Fórmula / Significado']);
    proformaRows.push(['Total Activos Proforma Requeridos', proformaData.balanceGeneralProforma.totalActivoProforma, 'Inversión total en activos requerida']);
    proformaRows.push(['Total Pasivo y Patrimonio Proforma', proformaData.balanceGeneralProforma.totalPasivoYPatrimonio, 'Financiamiento espontáneo y utilidades retenidas']);
    proformaRows.push([
      'FONDOS EXTERNOS REQUERIDOS (FER / DFN)',
      proformaData.analisisFER.fondosExternosRequeridos,
      'Activos Proforma - (Pasivo + Patrimonio Proforma)',
    ]);
    proformaRows.push(['Diagnóstico FER:', proformaData.analisisFER.diagnostico, '']);
    if (proformaData.analisisFER.palancasRecomendadas?.length) {
      proformaRows.push(['Palancas Recomendadas:', proformaData.analisisFER.palancasRecomendadas.join(' | '), '']);
    }
  }

  const wsProforma = XLSX.utils.aoa_to_sheet(proformaRows);
  XLSX.utils.book_append_sheet(wb, wsProforma, '9. Proforma y FER');

  // ==========================================
  // HOJA 10: CONCLUSIONES Y DICTAMEN ESTRATÉGICO
  // ==========================================
  const conclusionRows: any[] = [
    ['10. DICTAMEN FINANCIERO EJECUTIVO Y CONCLUSIONES INTEGRADAS'],
    ['Empresa:', data.companyName || 'Empresa Analizada'],
    ['Fecha:', data.reportDate || new Date().toLocaleDateString('es-ES')],
    [''],
    ['Módulo Financiero', 'Diagnóstico Ejecutivo', 'Recomendación Estratégica / Plan de Acción'],
    ['1. Liquidez y Capital de Trabajo', `Razón Corriente: ${formatNumber(data.ratios?.razon_circulante?.periodoActual ?? data.ratios?.razon_corriente?.periodoActual)} | Prueba Ácida: ${formatNumber(data.ratios?.prueba_acida?.periodoActual ?? data.ratios?.razon_rapida?.periodoActual)}`, 'Mantener liquidez operativa y rentabilizar excedentes temporales sin descuidar el pago a proveedores.'],
    ['2. Actividad y Rotación Operativa', `Días Cobro: ${formatDays(data.ratios?.dias_cobro?.periodoActual ?? data.ratios?.periodo_promedio_cobro?.periodoActual)} | Días Inventario: ${formatDays(data.ratios?.dias_inventario?.periodoActual)}`, 'Acelerar rotación de existencias y acortar días de cobranza para optimizar el ciclo de conversión de efectivo.'],
    ['3. Endeudamiento y Solvencia', `Endeudamiento: ${formatPercent(data.ratios?.razon_endeudamiento?.periodoActual ?? data.ratios?.endeudamiento_total?.periodoActual)} | Cobertura Intereses: ${formatNumber(data.ratios?.cobertura_intereses?.periodoActual)} veces`, 'Estructura patrimonial con moderado riesgo crediticio y capacidad de absorción del servicio de deuda.'],
    ['4. Punto de Equilibrio', `Ventas de Equilibrio: $ ${formatNumber(data.breakEven?.periodoActual?.puntoEquilibrioVentas)} | Margen Seguridad: ${formatPercent(data.breakEven?.periodoActual?.margenSeguridadPorcentaje, false)}`, 'Monitorear costos fijos para mantener amplio margen de absorción ante variaciones de demanda.'],
    ['5. Rentabilidad y DuPont', `ROE: ${formatPercent(data.ratios?.dupont_roe?.periodoActual ?? data.ratios?.rentabilidad_patrimonio_roe?.periodoActual)} | Margen Neto: ${formatPercent(data.ratios?.dupont_margen_neta?.periodoActual ?? data.ratios?.margen_utilidad_neta?.periodoActual)}`, describeDupont(data.ratios)],
    ['6. Grados de Apalancamiento', `GAO: ${formatNumber(data.leverage?.periodoActual?.gao)} | GAF: ${formatNumber(data.leverage?.periodoActual?.gaf)} | GAT: ${formatNumber(data.leverage?.periodoActual?.gat)}`, 'Apalancamiento balanceado que multiplica de forma positiva las ventas en utilidad neta.'],
    ['7. Origen y Aplicación (EAF)', `Total Fondos Movilizados: $ ${formatNumber(data.eaf?.totalOrigen)}`, 'Disciplina en la asignación de capital; generación operativa dirigida a fortalecer activos y liquidez.'],
    ['8. Flujo de Efectivo (EFE)', efeData ? `Flujo Operativo: $ ${formatNumber(efeData.metodoIndirecto.totalOperacion)} | Variación Neta: $ ${formatNumber(efeData.resumen.aumentoNetoEfectivo)}` : 'Información calculada', 'Asegurar que la utilidad contable se traduzca en caja libre positiva y reduzca la necesidad de crédito externo.'],
    ['9. Planeación y Presupuestos', budgetData ? `Ventas Proyectadas: $ ${formatNumber(budgetData.totalesAnuales.ventasTotales)} | Saldo Final Caja: $ ${formatNumber(budgetData.totalesAnuales.saldoFinalProyectado)}` : 'Información calculada', 'Controlar adquisiciones trimestrales y gestionar financiamiento preventivo en trimestres con saldo menor al mínimo.'],
    ['10. Estados Proforma y FER', proformaData ? `FER Requerido: $ ${formatNumber(proformaData.analisisFER.fondosExternosRequeridos)} (${proformaData.analisisFER.requiereFinanciamiento ? 'Requiere Fondos Externos' : 'Superávit de Fondos'})` : 'Información calculada', proformaData ? proformaData.analisisFER.diagnostico : 'Evaluar viabilidad del crecimiento proyectado y política de retención de utilidades.'],
  ];
  const wsConclusion = XLSX.utils.aoa_to_sheet(conclusionRows);
  XLSX.utils.book_append_sheet(wb, wsConclusion, '10. Conclusiones');

  // Trigger download of 9-module workbook
  return wb;
}

export function exportToExcel(data: ExportDataPayload) {
  const filename = 'Informe_Financiero_Integral_' + new Date().toISOString().slice(0, 10) + '.xlsx';
  XLSX.writeFile(createFinancialWorkbook(data), filename);
}

/**
 * Generates the clean full-report HTML string used by both Word and PDF
 */
export function generateFinancialReportHTML(data: ExportDataPayload): string {
  const escape = (value: string) => value.replace(/[&<>"']/g, (character) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!
  );
  const company = escape(data.companyName || 'Empresa Analizada');
  const previous = escape(data.previousPeriod || 'Período Anterior');
  const current = escape(data.currentPeriod || 'Período Actual');
  const currency = escape(data.currency || 'Moneda no especificada');
  const dateStr = escape(data.reportDate || new Date().toLocaleDateString('es-ES'));

  const rawMsAct = data.breakEven?.periodoActual?.margenSeguridadPorcentaje;
  const msPctAct = rawMsAct !== null && rawMsAct !== undefined ? (rawMsAct > 1 ? rawMsAct / 100 : rawMsAct) : null;
  const rawMsAnt = data.breakEven?.periodoAnterior?.margenSeguridadPorcentaje;
  const msPctAnt = rawMsAnt !== null && rawMsAnt !== undefined ? (rawMsAnt > 1 ? rawMsAnt / 100 : rawMsAnt) : null;

  const roeAct = data.ratios?.dupont_roe?.periodoActual ?? data.ratios?.rentabilidad_patrimonio_roe?.periodoActual;
  const roeAnt = data.ratios?.dupont_roe?.periodoAnterior ?? data.ratios?.rentabilidad_patrimonio_roe?.periodoAnterior;

  const efeData: EFEDetailedResult | null = data.efeDetailed || (data.financialData?.balanceSheet && data.financialData?.incomeStatement
    ? calculateEFEDetailed(data.financialData.balanceSheet, data.financialData.incomeStatement)
    : null);

  const budgetData: BudgetPlanningResult | null = data.budgetPlanning || (data.financialData
    ? calculateBudgetPlanning(data.financialData)
    : null);

  const proformaData: ProformaResult = data.proforma || calculateProformaStatements(data.financialData);

  const html = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="utf-8">
      <title>Informe Financiero Integral</title>
      <style>
        @page {
          size: A4 portrait;
          margin: 18mm 15mm 18mm 15mm;
        }
        body { 
          font-family: 'Segoe UI', Calibri, Arial, sans-serif; 
          font-size: 10pt; 
          color: #1e293b; 
          line-height: 1.45; 
          margin: 0; 
          padding: 16px;
          background: #ffffff;
        }
        .header-title { 
          color: #1e3a8a; 
          font-size: 17pt; 
          font-weight: 800; 
          border-bottom: 2.5px solid #1e3a8a; 
          padding-bottom: 6px; 
          margin-bottom: 4px; 
        }
        .meta-header { 
          font-size: 9pt; 
          color: #64748b; 
          margin-bottom: 16px; 
          background: #f8fafc;
          padding: 6px 10px;
          border-radius: 6px;
          border: 1px solid #e2e8f0;
        }
        h2 { 
          color: #1d4ed8; 
          font-size: 12.5pt; 
          font-weight: 700; 
          border-bottom: 1.5px solid #cbd5e1; 
          padding-bottom: 4px; 
          margin-top: 20px; 
          margin-bottom: 8px; 
          page-break-after: avoid;
        }
        h3 { 
          color: #0f172a; 
          font-size: 10.5pt; 
          font-weight: 700; 
          margin-top: 12px; 
          margin-bottom: 6px; 
          page-break-after: avoid;
        }
        p { margin: 4px 0; }
        table { 
          width: 100%; 
          border-collapse: collapse; 
          margin: 6px 0 14px 0; 
          font-size: 9pt; 
          page-break-inside: auto;
        }
        tr { page-break-inside: avoid; page-break-after: auto; }
        thead { display: table-header-group; }
        th { 
          background-color: #f1f5f9; 
          color: #0f172a; 
          font-weight: bold; 
          border: 1px solid #cbd5e1; 
          padding: 5px 8px; 
          text-align: left; 
        }
        td { 
          border: 1px solid #cbd5e1; 
          padding: 4.5px 8px; 
        }
        .text-right { text-align: right; }
        .text-bold { font-weight: bold; }
        .text-success { color: #16a34a; font-weight: 600; }
        .text-danger { color: #dc2626; font-weight: 600; }
        .section-header-row {
          background-color: #e2e8f0;
          font-weight: bold;
          color: #334155;
          text-transform: uppercase;
          font-size: 8.5pt;
        }
        .recom-box { 
          background-color: #f0fdf4; 
          border-left: 4px solid #16a34a; 
          padding: 12px 14px; 
          margin: 14px 0; 
          font-size: 9pt; 
          border-radius: 4px;
          page-break-inside: avoid;
        }
        .recom-item {
          margin-bottom: 8px;
          line-height: 1.4;
        }
        .recom-item strong {
          color: #14532d;
        }
        .page-break { page-break-before: always; }
        @media print {
          body { padding: 0; }
          th, td { padding-top: 4px; padding-bottom: 4px; }
          .no-print { display: none; }
        }
      </style>
    </head>
    <body>
      <div class="header-title">INFORME EJECUTIVO DE ANÁLISIS FINANCIERO</div>
      <div class="meta-header">
        <strong>Empresa:</strong> ${company} &nbsp;|&nbsp;
        <strong>Fecha:</strong> ${dateStr} &nbsp;|&nbsp;
        <strong>Moneda:</strong> ${currency} &nbsp;|&nbsp;
        <strong>Períodos:</strong> ${previous} / ${current}
      </div>

      <!-- ================= 1. RAZONES FINANCIERAS ================= -->
      <h2>1. RAZONES FINANCIERAS</h2>

      <h3>A. Razones de Liquidez</h3>
      <table>
        <thead>
          <tr>
            <th>Indicador</th>
            <th>Fórmula Contable</th>
            <th class="text-right">Período Anterior</th>
            <th class="text-right">Período Actual</th>
            <th class="text-right">Variación</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Razón Corriente</strong></td>
            <td>Activo Circulante / Pasivo Circulante</td>
            <td class="text-right">${formatNumber(data.ratios?.razon_circulante?.periodoAnterior ?? data.ratios?.razon_corriente?.periodoAnterior)}</td>
            <td class="text-right text-bold">${formatNumber(data.ratios?.razon_circulante?.periodoActual ?? data.ratios?.razon_corriente?.periodoActual)}</td>
            <td class="text-right">${formatNumber((data.ratios?.razon_circulante?.periodoActual ?? 0) - (data.ratios?.razon_circulante?.periodoAnterior ?? 0))}</td>
          </tr>
          <tr>
            <td><strong>Prueba Ácida</strong></td>
            <td>(Activo Circulante - Inventarios) / Pasivo Circulante</td>
            <td class="text-right">${formatNumber(data.ratios?.prueba_acida?.periodoAnterior ?? data.ratios?.razon_rapida?.periodoAnterior)}</td>
            <td class="text-right text-bold">${formatNumber(data.ratios?.prueba_acida?.periodoActual ?? data.ratios?.razon_rapida?.periodoActual)}</td>
            <td class="text-right">${formatNumber((data.ratios?.prueba_acida?.periodoActual ?? 0) - (data.ratios?.prueba_acida?.periodoAnterior ?? 0))}</td>
          </tr>
          <tr>
            <td><strong>Capital de Trabajo Neto</strong></td>
            <td>Activo Circulante - Pasivo Circulante</td>
            <td class="text-right">$ ${formatNumber(data.ratios?.capital_de_trabajo_neto?.periodoAnterior ?? data.ratios?.capital_trabajo_neto?.periodoAnterior)}</td>
            <td class="text-right text-bold">$ ${formatNumber(data.ratios?.capital_de_trabajo_neto?.periodoActual ?? data.ratios?.capital_trabajo_neto?.periodoActual)}</td>
            <td class="text-right">$ ${formatNumber((data.ratios?.capital_de_trabajo_neto?.periodoActual ?? 0) - (data.ratios?.capital_de_trabajo_neto?.periodoAnterior ?? 0))}</td>
          </tr>
        </tbody>
      </table>

      <h3>B. Razones de Actividad y Eficiencia</h3>
      <table>
        <thead>
          <tr>
            <th>Indicador</th>
            <th>Fórmula Contable</th>
            <th class="text-right">Período Anterior</th>
            <th class="text-right">Período Actual</th>
            <th class="text-right">Variación</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Días de Cobro (PMC)</strong></td>
            <td>(Cuentas por Cobrar * 365) / Ventas</td>
            <td class="text-right">${formatDays(data.ratios?.dias_cobro?.periodoAnterior ?? data.ratios?.periodo_promedio_cobro?.periodoAnterior)}</td>
            <td class="text-right text-bold">${formatDays(data.ratios?.dias_cobro?.periodoActual ?? data.ratios?.periodo_promedio_cobro?.periodoActual)}</td>
            <td class="text-right">${formatDays((data.ratios?.dias_cobro?.periodoActual ?? 0) - (data.ratios?.dias_cobro?.periodoAnterior ?? 0))}</td>
          </tr>
          <tr>
            <td><strong>Días de Inventario (PMI)</strong></td>
            <td>(Inventarios * 365) / Costo de Ventas</td>
            <td class="text-right">${formatDays(data.ratios?.dias_inventario?.periodoAnterior)}</td>
            <td class="text-right text-bold">${formatDays(data.ratios?.dias_inventario?.periodoActual)}</td>
            <td class="text-right">${formatDays((data.ratios?.dias_inventario?.periodoActual ?? 0) - (data.ratios?.dias_inventario?.periodoAnterior ?? 0))}</td>
          </tr>
          <tr>
            <td><strong>Rotación de Inventarios</strong></td>
            <td>Costo de Ventas / Inventarios</td>
            <td class="text-right">${formatNumber(data.ratios?.rotacion_inventarios?.periodoAnterior)} veces</td>
            <td class="text-right text-bold">${formatNumber(data.ratios?.rotacion_inventarios?.periodoActual)} veces</td>
            <td class="text-right">${formatNumber((data.ratios?.rotacion_inventarios?.periodoActual ?? 0) - (data.ratios?.rotacion_inventarios?.periodoAnterior ?? 0))}</td>
          </tr>
          <tr>
            <td><strong>Rotación Cuentas por Cobrar</strong></td>
            <td>Ventas Netas / Cuentas por Cobrar</td>
            <td class="text-right">${formatNumber(data.ratios?.rotacion_cuentas_por_cobrar?.periodoAnterior)} veces</td>
            <td class="text-right text-bold">${formatNumber(data.ratios?.rotacion_cuentas_por_cobrar?.periodoActual)} veces</td>
            <td class="text-right">${formatNumber((data.ratios?.rotacion_cuentas_por_cobrar?.periodoActual ?? 0) - (data.ratios?.rotacion_cuentas_por_cobrar?.periodoAnterior ?? 0))}</td>
          </tr>
          <tr>
            <td><strong>Rotación de Activos Totales</strong></td>
            <td>Ventas Netas / Activos Totales</td>
            <td class="text-right">${formatNumber(data.ratios?.rotacion_activos_totales?.periodoAnterior)} veces</td>
            <td class="text-right text-bold">${formatNumber(data.ratios?.rotacion_activos_totales?.periodoActual)} veces</td>
            <td class="text-right">${formatNumber((data.ratios?.rotacion_activos_totales?.periodoActual ?? 0) - (data.ratios?.rotacion_activos_totales?.periodoAnterior ?? 0))}</td>
          </tr>
        </tbody>
      </table>

      <h3>C. Razones de Endeudamiento y Solvencia</h3>
      <table>
        <thead>
          <tr>
            <th>Indicador</th>
            <th>Fórmula Contable</th>
            <th class="text-right">Período Anterior</th>
            <th class="text-right">Período Actual</th>
            <th class="text-right">Variación</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Razón de Endeudamiento</strong></td>
            <td>Pasivo Total / Activo Total</td>
            <td class="text-right">${formatPercent(data.ratios?.razon_endeudamiento?.periodoAnterior ?? data.ratios?.endeudamiento_total?.periodoAnterior)}</td>
            <td class="text-right text-bold">${formatPercent(data.ratios?.razon_endeudamiento?.periodoActual ?? data.ratios?.endeudamiento_total?.periodoActual)}</td>
            <td class="text-right">${formatPercent((data.ratios?.razon_endeudamiento?.periodoActual ?? 0) - (data.ratios?.razon_endeudamiento?.periodoAnterior ?? 0))}</td>
          </tr>
          <tr>
            <td><strong>Razón Pasivo a Capital</strong></td>
            <td>Pasivo Total / Capital Contable</td>
            <td class="text-right">${formatNumber(data.ratios?.razon_pasivo_capital?.periodoAnterior ?? data.ratios?.estructura_capital?.periodoAnterior)} veces</td>
            <td class="text-right text-bold">${formatNumber(data.ratios?.razon_pasivo_capital?.periodoActual ?? data.ratios?.estructura_capital?.periodoActual)} veces</td>
            <td class="text-right">${formatNumber((data.ratios?.razon_pasivo_capital?.periodoActual ?? 0) - (data.ratios?.razon_pasivo_capital?.periodoAnterior ?? 0))}</td>
          </tr>
          <tr>
            <td><strong>Cobertura de Intereses</strong></td>
            <td>Utilidad de Operación / Gastos Financieros</td>
            <td class="text-right">${formatNumber(data.ratios?.cobertura_intereses?.periodoAnterior)} veces</td>
            <td class="text-right text-bold">${formatNumber(data.ratios?.cobertura_intereses?.periodoActual)} veces</td>
            <td class="text-right">${formatNumber((data.ratios?.cobertura_intereses?.periodoActual ?? 0) - (data.ratios?.cobertura_intereses?.periodoAnterior ?? 0))}</td>
          </tr>
        </tbody>
      </table>

      <h3>D. Razones de Rentabilidad</h3>
      <table>
        <thead>
          <tr>
            <th>Indicador</th>
            <th>Fórmula Contable</th>
            <th class="text-right">Período Anterior</th>
            <th class="text-right">Período Actual</th>
            <th class="text-right">Variación</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Margen Bruto</strong></td>
            <td>Utilidad Bruta / Ventas Netas</td>
            <td class="text-right">${formatPercent(data.ratios?.margen_utilidad_bruta?.periodoAnterior ?? data.ratios?.margen_bruto?.periodoAnterior)}</td>
            <td class="text-right text-bold">${formatPercent(data.ratios?.margen_utilidad_bruta?.periodoActual ?? data.ratios?.margen_bruto?.periodoActual)}</td>
            <td class="text-right">${formatPercent((data.ratios?.margen_utilidad_bruta?.periodoActual ?? 0) - (data.ratios?.margen_utilidad_bruta?.periodoAnterior ?? 0))}</td>
          </tr>
          <tr>
            <td><strong>Margen Operativo</strong></td>
            <td>Utilidad Operativa / Ventas Netas</td>
            <td class="text-right">${formatPercent(data.ratios?.margen_utilidad_operativa?.periodoAnterior ?? data.ratios?.margen_operativo?.periodoAnterior)}</td>
            <td class="text-right text-bold">${formatPercent(data.ratios?.margen_utilidad_operativa?.periodoActual ?? data.ratios?.margen_operativo?.periodoActual)}</td>
            <td class="text-right">${formatPercent((data.ratios?.margen_utilidad_operativa?.periodoActual ?? 0) - (data.ratios?.margen_utilidad_operativa?.periodoAnterior ?? 0))}</td>
          </tr>
          <tr>
            <td><strong>Margen Neto</strong></td>
            <td>Utilidad Neta / Ventas Netas</td>
            <td class="text-right">${formatPercent(data.ratios?.margen_utilidad_neta?.periodoAnterior ?? data.ratios?.margen_neto?.periodoAnterior)}</td>
            <td class="text-right text-bold">${formatPercent(data.ratios?.margen_utilidad_neta?.periodoActual ?? data.ratios?.margen_neto?.periodoActual)}</td>
            <td class="text-right">${formatPercent((data.ratios?.margen_utilidad_neta?.periodoActual ?? 0) - (data.ratios?.margen_utilidad_neta?.periodoAnterior ?? 0))}</td>
          </tr>
          <tr>
            <td><strong>ROA (Rendimiento s/ Activos)</strong></td>
            <td>Utilidad Neta / Activos Totales</td>
            <td class="text-right">${formatPercent(data.ratios?.rentabilidad_activo_roa?.periodoAnterior ?? data.ratios?.roa?.periodoAnterior)}</td>
            <td class="text-right text-bold">${formatPercent(data.ratios?.rentabilidad_activo_roa?.periodoActual ?? data.ratios?.roa?.periodoActual)}</td>
            <td class="text-right">${formatPercent((data.ratios?.rentabilidad_activo_roa?.periodoActual ?? 0) - (data.ratios?.rentabilidad_activo_roa?.periodoAnterior ?? 0))}</td>
          </tr>
          <tr>
            <td><strong>ROE (Rendimiento s/ Patrimonio)</strong></td>
            <td>Utilidad Neta / Capital Contable</td>
            <td class="text-right">${formatPercent(data.ratios?.rentabilidad_patrimonio_roe?.periodoAnterior ?? data.ratios?.roe?.periodoAnterior)}</td>
            <td class="text-right text-bold">${formatPercent(data.ratios?.rentabilidad_patrimonio_roe?.periodoActual ?? data.ratios?.roe?.periodoActual)}</td>
            <td class="text-right">${formatPercent((data.ratios?.rentabilidad_patrimonio_roe?.periodoActual ?? 0) - (data.ratios?.rentabilidad_patrimonio_roe?.periodoAnterior ?? 0))}</td>
          </tr>
        </tbody>
      </table>

      <!-- ================= 2. VERTICAL Y HORIZONTAL ================= -->
      <h2>2. ANÁLISIS VERTICAL Y HORIZONTAL</h2>
      
      <h3>Balance General</h3>
      <table>
        <thead>
          <tr>
            <th>Cuenta</th>
            <th class="text-right">${current} (${currency})</th>
            <th class="text-right">Vert. Act. (%)</th>
            <th class="text-right">${previous} (${currency})</th>
            <th class="text-right">Vert. Ant. (%)</th>
            <th class="text-right">Var. Absoluta (${currency})</th>
            <th class="text-right">Var. Relativa (%)</th>
          </tr>
        </thead>
        <tbody>
          ${data.verticalHorizontal?.balanceSheet?.map(r => r.isHeader ? `
            <tr class="section-header-row">
              <td colspan="7"><strong>${escape(String(formatAccountName(r.cuenta)))}</strong></td>
            </tr>
          ` : `
            <tr ${r.isGrandTotal ? 'style="font-weight:bold;background:#f8fafc;"' : ''}>
              <td>${escape(String(formatAccountName(r.cuenta)))}</td>
              <td class="text-right">${formatNumber(r.periodoActual)}</td>
              <td class="text-right">${r.verticalActual !== null ? r.verticalActual.toFixed(2) + '%' : '—'}</td>
              <td class="text-right">${formatNumber(r.periodoAnterior)}</td>
              <td class="text-right">${r.verticalAnterior !== null ? r.verticalAnterior.toFixed(2) + '%' : '—'}</td>
              <td class="text-right">${r.variacionAbsoluta !== null ? (r.variacionAbsoluta > 0 ? '+' : '') + formatNumber(r.variacionAbsoluta) : '—'}</td>
              <td class="text-right text-bold">${r.variacionRelativa !== null ? (r.variacionRelativa > 0 ? '+' : '') + r.variacionRelativa.toFixed(2) + '%' : '—'}</td>
            </tr>
          `).join('') || ''}
        </tbody>
      </table>

      <h3>Estado de Resultados</h3>
      <table>
        <thead>
          <tr>
            <th>Renglón / Cuenta</th>
            <th class="text-right">${current} (${currency})</th>
            <th class="text-right">Vert. Act. (%)</th>
            <th class="text-right">${previous} (${currency})</th>
            <th class="text-right">Vert. Ant. (%)</th>
            <th class="text-right">Var. Absoluta (${currency})</th>
            <th class="text-right">Var. Relativa (%)</th>
          </tr>
        </thead>
        <tbody>
          ${data.verticalHorizontal?.incomeStatement?.map(r => r.isHeader ? `
            <tr class="section-header-row">
              <td colspan="7"><strong>${escape(String(formatAccountName(r.cuenta)))}</strong></td>
            </tr>
          ` : `
            <tr ${r.isGrandTotal || r.isTotal ? 'style="font-weight:bold;background:#f8fafc;"' : ''}>
              <td>${escape(String(formatAccountName(r.cuenta)))}</td>
              <td class="text-right">${formatNumber(r.periodoActual)}</td>
              <td class="text-right">${r.verticalActual !== null ? r.verticalActual.toFixed(2) + '%' : '—'}</td>
              <td class="text-right">${formatNumber(r.periodoAnterior)}</td>
              <td class="text-right">${r.verticalAnterior !== null ? r.verticalAnterior.toFixed(2) + '%' : '—'}</td>
              <td class="text-right">${r.variacionAbsoluta !== null ? (r.variacionAbsoluta > 0 ? '+' : '') + formatNumber(r.variacionAbsoluta) : '—'}</td>
              <td class="text-right text-bold">${r.variacionRelativa !== null ? (r.variacionRelativa > 0 ? '+' : '') + r.variacionRelativa.toFixed(2) + '%' : '—'}</td>
            </tr>
          `).join('') || ''}
        </tbody>
      </table>

      <!-- ================= 3. PUNTO DE EQUILIBRIO ================= -->
      <h2>3. PUNTO DE EQUILIBRIO (BREAK-EVEN)</h2>
      <table>
        <thead>
          <tr>
            <th>Componente Financiero</th>
            <th class="text-right">${previous} (${currency})</th>
            <th class="text-right">${current} (${currency})</th>
            <th class="text-right">Variación (${currency})</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Ventas Netas Totales</td>
            <td class="text-right">${formatNumber(data.breakEven?.periodoAnterior?.ventas)}</td>
            <td class="text-right text-bold">${formatNumber(data.breakEven?.periodoActual?.ventas)}</td>
            <td class="text-right">${formatNumber((data.breakEven?.periodoActual?.ventas ?? 0) - (data.breakEven?.periodoAnterior?.ventas ?? 0))}</td>
          </tr>
          <tr>
            <td>Costos Variables (Costo de Ventas)</td>
            <td class="text-right">${formatNumber(data.breakEven?.periodoAnterior?.costosVariables)}</td>
            <td class="text-right text-bold">${formatNumber(data.breakEven?.periodoActual?.costosVariables)}</td>
            <td class="text-right">${formatNumber((data.breakEven?.periodoActual?.costosVariables ?? 0) - (data.breakEven?.periodoAnterior?.costosVariables ?? 0))}</td>
          </tr>
          <tr>
            <td>Costos Fijos (Gastos de Operación)</td>
            <td class="text-right">${formatNumber(data.breakEven?.periodoAnterior?.costosFijos)}</td>
            <td class="text-right text-bold">${formatNumber(data.breakEven?.periodoActual?.costosFijos)}</td>
            <td class="text-right">${formatNumber((data.breakEven?.periodoActual?.costosFijos ?? 0) - (data.breakEven?.periodoAnterior?.costosFijos ?? 0))}</td>
          </tr>
          <tr>
            <td>Margen de Contribución Total</td>
            <td class="text-right">${formatNumber(data.breakEven?.periodoAnterior?.margenContribucion)}</td>
            <td class="text-right text-bold">${formatNumber(data.breakEven?.periodoActual?.margenContribucion)}</td>
            <td class="text-right">${formatNumber((data.breakEven?.periodoActual?.margenContribucion ?? 0) - (data.breakEven?.periodoAnterior?.margenContribucion ?? 0))}</td>
          </tr>
          <tr style="background:#f8fafc;">
            <td><strong>PUNTO DE EQUILIBRIO EN VENTAS (${currency})</strong></td>
            <td class="text-right">$ ${formatNumber(data.breakEven?.periodoAnterior?.puntoEquilibrioVentas)}</td>
            <td class="text-right text-bold" style="color:#1e3a8a;">$ ${formatNumber(data.breakEven?.periodoActual?.puntoEquilibrioVentas)}</td>
            <td class="text-right">$ ${formatNumber((data.breakEven?.periodoActual?.puntoEquilibrioVentas ?? 0) - (data.breakEven?.periodoAnterior?.puntoEquilibrioVentas ?? 0))}</td>
          </tr>
          <tr style="background:#f0fdf4;">
            <td><strong>Margen de Seguridad ($ y %)</strong></td>
            <td class="text-right">$ ${formatNumber(data.breakEven?.periodoAnterior?.margenSeguridadMonto)} (${formatPercent(msPctAnt)})</td>
            <td class="text-right text-bold text-success">$ ${formatNumber(data.breakEven?.periodoActual?.margenSeguridadMonto)} (${formatPercent(msPctAct)})</td>
            <td class="text-right text-bold text-success">${formatPercent((msPctAct ?? 0) - (msPctAnt ?? 0))}</td>
          </tr>
        </tbody>
      </table>

      <!-- ================= 4. SISTEMA DUPONT ================= -->
      <h2>4. SISTEMA DUPONT (ROE)</h2>
      <p style="font-size: 8.5pt; color: #475569;">
        <strong>Fórmula de Descomposición Factorial:</strong> ROE = Margen Neto (%) × Rotación de Activos (veces) × Multiplicador de Capital (veces)
      </p>
      <table>
        <thead>
          <tr>
            <th>Factor DuPont</th>
            <th>Fórmula Contable</th>
            <th class="text-right">Período Anterior</th>
            <th class="text-right">Período Actual</th>
            <th>Impacto Explicado</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>1. Margen Neto</strong></td>
            <td>Utilidad Neta / Ventas</td>
            <td class="text-right">${formatPercent(data.ratios?.dupont_margen_neta?.periodoAnterior ?? data.ratios?.margen_utilidad_neta?.periodoAnterior)}</td>
            <td class="text-right text-bold">${formatPercent(data.ratios?.dupont_margen_neta?.periodoActual ?? data.ratios?.margen_utilidad_neta?.periodoActual)}</td>
            <td>Eficiencia en Costos y Gastos</td>
          </tr>
          <tr>
            <td><strong>2. Rotación de Activos</strong></td>
            <td>Ventas / Activo Total</td>
            <td class="text-right">${formatNumber(data.ratios?.dupont_rotacion_activos?.periodoAnterior ?? data.ratios?.rotacion_activos_totales?.periodoAnterior)} veces</td>
            <td class="text-right text-bold">${formatNumber(data.ratios?.dupont_rotacion_activos?.periodoActual ?? data.ratios?.rotacion_activos_totales?.periodoActual)} veces</td>
            <td>Productividad y Capacidad de Generación</td>
          </tr>
          <tr>
            <td><strong>3. Multiplicador de Capital</strong></td>
            <td>Activo Total / Patrimonio</td>
            <td class="text-right">${formatNumber(data.ratios?.dupont_apalancamiento?.periodoAnterior)} veces</td>
            <td class="text-right text-bold">${formatNumber(data.ratios?.dupont_apalancamiento?.periodoActual)} veces</td>
            <td>Apalancamiento y Estructura Financiera</td>
          </tr>
          <tr style="background:#f8fafc; font-weight:bold;">
            <td><strong>ROE FINAL RESULTANTE</strong></td>
            <td>(1) × (2) × (3)</td>
            <td class="text-right">${formatPercent(roeAnt)}</td>
            <td class="text-right text-bold" style="color:#1d4ed8;">${formatPercent(roeAct)}</td>
            <td style="color:#1d4ed8;">Rendimiento Total para los Accionistas</td>
          </tr>
        </tbody>
      </table>

      <!-- ================= 5. APALANCAMIENTO ================= -->
      <h2>5. APALANCAMIENTO (OPERATIVO, FINANCIERO Y TOTAL)</h2>
      <table>
        <thead>
          <tr>
            <th>Grado de Apalancamiento</th>
            <th>Fórmula Contable</th>
            <th class="text-right">Período Anterior</th>
            <th class="text-right">Período Actual</th>
            <th class="text-right">Variación</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>GAO (Apalancamiento Operativo)</strong></td>
            <td>Margen Contribución / Utilidad Operativa (UAII)</td>
            <td class="text-right">${formatNumber(data.leverage?.periodoAnterior?.gao)}</td>
            <td class="text-right text-bold">${formatNumber(data.leverage?.periodoActual?.gao)}</td>
            <td class="text-right">${formatNumber((data.leverage?.periodoActual?.gao ?? 0) - (data.leverage?.periodoAnterior?.gao ?? 0))}</td>
          </tr>
          <tr>
            <td><strong>GAF (Apalancamiento Financiero)</strong></td>
            <td>Utilidad Operativa (UAII) / Utilidad Antes Impuestos (UAI)</td>
            <td class="text-right">${formatNumber(data.leverage?.periodoAnterior?.gaf)}</td>
            <td class="text-right text-bold">${formatNumber(data.leverage?.periodoActual?.gaf)}</td>
            <td class="text-right">${formatNumber((data.leverage?.periodoActual?.gaf ?? 0) - (data.leverage?.periodoAnterior?.gaf ?? 0))}</td>
          </tr>
          <tr style="background:#f8fafc; font-weight:bold;">
            <td><strong>GAT (Apalancamiento Total)</strong></td>
            <td>GAO × GAF</td>
            <td class="text-right">${formatNumber(data.leverage?.periodoAnterior?.gat)}</td>
            <td class="text-right text-bold" style="color:#1e3a8a;">${formatNumber(data.leverage?.periodoActual?.gat)}</td>
            <td class="text-right">${formatNumber((data.leverage?.periodoActual?.gat ?? 0) - (data.leverage?.periodoAnterior?.gat ?? 0))}</td>
          </tr>
        </tbody>
      </table>

      <!-- ================= 6. ESTADO DE ORIGEN Y APLICACIÓN ================= -->
      <h2>6. ESTADO DE ORIGEN Y APLICACIÓN DE FONDOS (EAF)</h2>
      <table>
        <thead>
          <tr>
            <th>Concepto de Fondos / Cuenta</th>
            <th class="text-right">${current} (${currency})</th>
            <th class="text-right">${previous} (${currency})</th>
            <th class="text-right">Variación (${currency})</th>
            <th class="text-right" style="color:#16a34a;">Origen (Fuente) (${currency})</th>
            <th class="text-right" style="color:#dc2626;">Aplicación (Uso) (${currency})</th>
          </tr>
        </thead>
        <tbody>
          ${data.eaf?.activos?.length ? `
            <tr class="section-header-row"><td colspan="6">ACTIVOS</td></tr>
            ${data.eaf.activos.map((item: any) => `
              <tr>
                <td>${escape(String(formatAccountName(item.cuenta)))}</td>
                <td class="text-right">${formatNumber(item.periodoActual)}</td>
                <td class="text-right">${formatNumber(item.periodoAnterior)}</td>
                <td class="text-right">${formatNumber(item.cambio)}</td>
                <td class="text-right text-success">${item.origen > 0 ? formatNumber(item.origen) : '—'}</td>
                <td class="text-right text-danger">${item.aplicacion > 0 ? formatNumber(item.aplicacion) : '—'}</td>
              </tr>
            `).join('')}
          ` : ''}

          ${data.eaf?.pasivos?.length ? `
            <tr class="section-header-row"><td colspan="6">PASIVOS</td></tr>
            ${data.eaf.pasivos.map((item: any) => `
              <tr>
                <td>${escape(String(formatAccountName(item.cuenta)))}</td>
                <td class="text-right">${formatNumber(item.periodoActual)}</td>
                <td class="text-right">${formatNumber(item.periodoAnterior)}</td>
                <td class="text-right">${formatNumber(item.cambio)}</td>
                <td class="text-right text-success">${item.origen > 0 ? formatNumber(item.origen) : '—'}</td>
                <td class="text-right text-danger">${item.aplicacion > 0 ? formatNumber(item.aplicacion) : '—'}</td>
              </tr>
            `).join('')}
          ` : ''}

          ${data.eaf?.capitalContable?.length ? `
            <tr class="section-header-row"><td colspan="6">CAPITAL CONTABLE</td></tr>
            ${data.eaf.capitalContable.map((item: any) => `
              <tr>
                <td>${escape(String(formatAccountName(item.cuenta)))}</td>
                <td class="text-right">${formatNumber(item.periodoActual)}</td>
                <td class="text-right">${formatNumber(item.periodoAnterior)}</td>
                <td class="text-right">${formatNumber(item.cambio)}</td>
                <td class="text-right text-success">${item.origen > 0 ? formatNumber(item.origen) : '—'}</td>
                <td class="text-right text-danger">${item.aplicacion > 0 ? formatNumber(item.aplicacion) : '—'}</td>
              </tr>
            `).join('')}
          ` : ''}

          <tr style="background:#f1f5f9; font-weight:bold; font-size:9.5pt;">
            <td colspan="4"><strong>TOTALES CONSOLIDADOS DE FONDOS</strong></td>
            <td class="text-right text-success text-bold">$ ${formatNumber(data.eaf?.totalOrigen)}</td>
            <td class="text-right text-danger text-bold">$ ${formatNumber(data.eaf?.totalAplicacion)}</td>
          </tr>
        </tbody>
      </table>

      <!-- ================= 7. ESTADO DE FLUJO DE EFECTIVO (EFE) ================= -->
      <h2>7. ESTADO DE FLUJOS DE EFECTIVO (EFE - DIRECTO E INDIRECTO)</h2>
      <p style="font-size: 8.5pt; color: #475569;">
        Conciliación formal del flujo neto de efectivo por actividades de Operación, Inversión y Financiamiento según NIF / NIC 7.
      </p>
      ${efeData ? `
      <table>
        <thead>
          <tr>
            <th>Concepto de Flujo / Partida Contable</th>
            <th class="text-right">Monto (${currency})</th>
            <th>Naturaleza / Clasificación</th>
          </tr>
        </thead>
        <tbody>
          <tr class="section-header-row"><td colspan="3">1. ACTIVIDADES DE OPERACIÓN (MÉTODO INDIRECTO)</td></tr>
          <tr>
            <td><strong>Utilidad Neta del Ejercicio</strong></td>
            <td class="text-right text-bold">$ ${formatNumber(efeData.metodoIndirecto.utilidadNeta)}</td>
            <td>Base Contable</td>
          </tr>
          ${efeData.metodoIndirecto.ajustesPartidasNoEfectivo.map((item: any) => `
            <tr>
              <td style="padding-left:16px;">${escape(String(item.cuenta))}</td>
              <td class="text-right">${formatNumber(item.monto)}</td>
              <td>Ajuste No Monetario</td>
            </tr>
          `).join('')}
          ${efeData.metodoIndirecto.operacion.filter((op: any) => op.subcategoria === 'Capital de Trabajo').map((item: any) => `
            <tr>
              <td style="padding-left:16px;">${escape(String(item.cuenta))}</td>
              <td class="text-right">${formatNumber(item.monto)}</td>
              <td>Capital de Trabajo</td>
            </tr>
          `).join('')}
          <tr style="background:#f8fafc; font-weight:bold;">
            <td><strong>FLUJO NETO DE ACTIVIDADES DE OPERACIÓN</strong></td>
            <td class="text-right ${efeData.metodoIndirecto.totalOperacion >= 0 ? 'text-success' : 'text-danger'} text-bold">
              $ ${formatNumber(efeData.metodoIndirecto.totalOperacion)}
            </td>
            <td>Generación Operativa</td>
          </tr>

          <tr class="section-header-row"><td colspan="3">2. ACTIVIDADES DE INVERSIÓN</td></tr>
          ${efeData.metodoIndirecto.inversion.map((item: any) => `
            <tr>
              <td>${escape(String(item.cuenta))}</td>
              <td class="text-right">${formatNumber(item.monto)}</td>
              <td>Inversión de Capital (CAPEX)</td>
            </tr>
          `).join('')}
          <tr style="background:#f8fafc; font-weight:bold;">
            <td><strong>FLUJO NETO DE ACTIVIDADES DE INVERSIÓN</strong></td>
            <td class="text-right text-bold">$ ${formatNumber(efeData.metodoIndirecto.totalInversion)}</td>
            <td>Uso / Fuente de Inversión</td>
          </tr>

          <tr class="section-header-row"><td colspan="3">3. ACTIVIDADES DE FINANCIAMIENTO</td></tr>
          ${efeData.metodoIndirecto.financiamiento.map((item: any) => `
            <tr>
              <td>${escape(String(item.cuenta))}</td>
              <td class="text-right">${formatNumber(item.monto)}</td>
              <td>Estructura Financiera</td>
            </tr>
          `).join('')}
          <tr style="background:#f8fafc; font-weight:bold;">
            <td><strong>FLUJO NETO DE ACTIVIDADES DE FINANCIAMIENTO</strong></td>
            <td class="text-right text-bold">$ ${formatNumber(efeData.metodoIndirecto.totalFinanciamiento)}</td>
            <td>Servicio de Deuda / Fondos</td>
          </tr>

          <tr style="background:#f1f5f9; font-weight:bold;">
            <td><strong>4. AUMENTO / (DISMINUCIÓN) NETO EN EFECTIVO</strong></td>
            <td class="text-right text-bold ${efeData.resumen.aumentoNetoEfectivo >= 0 ? 'text-success' : 'text-danger'}">
              $ ${formatNumber(efeData.resumen.aumentoNetoEfectivo)}
            </td>
            <td>Variación Neta Total</td>
          </tr>
          <tr>
            <td>Efectivo y Equivalentes al Inicio del Período</td>
            <td class="text-right">$ ${formatNumber(efeData.resumen.efectivoInicioPeriodo)}</td>
            <td>Saldo Inicial</td>
          </tr>
          <tr style="background:#f0fdf4; font-weight:bold;">
            <td><strong>Efectivo y Equivalentes al Final del Período</strong></td>
            <td class="text-right text-bold text-success">$ ${formatNumber(efeData.resumen.efectivoFinalPeriodo)}</td>
            <td>Saldo Final Disponible</td>
          </tr>
        </tbody>
      </table>
      ` : '<p style="color:#64748b; font-size:9pt;">Información de Flujo de Efectivo calculada automáticamente a partir del Balance General y Estado de Resultados.</p>'}

      <!-- ================= 8. PLANEACIÓN Y PRESUPUESTOS MAESTROS ================= -->
      <h2>8. PLANEACIÓN Y PRESUPUESTOS MAESTROS (PROYECCIÓN 4 TRIMESTRES)</h2>
      <p style="font-size: 8.5pt; color: #475569;">
        Presupuesto operativo y financiero integral desglosado trimestralmente (Ventas, Compras, Gastos y Flujo de Caja).
      </p>
      ${budgetData ? `
      <h3>A. Presupuesto de Ventas y Compras Requeridas</h3>
      <table>
        <thead>
          <tr>
            <th>Trimestre</th>
            <th class="text-right">Ventas Contado (${currency})</th>
            <th class="text-right">Ventas Crédito (${currency})</th>
            <th class="text-right">Ventas Totales (${currency})</th>
            <th class="text-right">Compras Requeridas (${currency})</th>
            <th class="text-right">Gastos Operativos (${currency})</th>
          </tr>
        </thead>
        <tbody>
          ${budgetData.presupuestoVentas.map((v: any, idx: number) => {
            const comp = budgetData.presupuestoCompras[idx]?.comprasRequeridas ?? 0;
            const gast = budgetData.presupuestoGastos[idx]?.totalGastos ?? 0;
            return `
              <tr>
                <td><strong>${v.periodo}</strong></td>
                <td class="text-right">$ ${formatNumber(v.ventasContado)}</td>
                <td class="text-right">$ ${formatNumber(v.ventasCredito)}</td>
                <td class="text-right text-bold">$ ${formatNumber(v.ventasTotales)}</td>
                <td class="text-right">$ ${formatNumber(comp)}</td>
                <td class="text-right">$ ${formatNumber(gast)}</td>
              </tr>
            `.replace(/\$(?=\s*[?-]?\d)/g, data.currency ? currency + ' ' : '');
          }).join('')}
          <tr style="background:#f1f5f9; font-weight:bold;">
            <td>TOTAL ANUAL</td>
            <td class="text-right">$ ${formatNumber(budgetData.presupuestoVentas.reduce((a: any, b: any) => a + b.ventasContado, 0))}</td>
            <td class="text-right">$ ${formatNumber(budgetData.presupuestoVentas.reduce((a: any, b: any) => a + b.ventasCredito, 0))}</td>
            <td class="text-right text-bold" style="color:#1d4ed8;">$ ${formatNumber(budgetData.totalesAnuales.ventasTotales)}</td>
            <td class="text-right text-bold">$ ${formatNumber(budgetData.totalesAnuales.comprasTotales)}</td>
            <td class="text-right text-bold">$ ${formatNumber(budgetData.totalesAnuales.gastosTotales)}</td>
          </tr>
        </tbody>
      </table>

      <h3>B. Presupuesto de Caja y Tesorería Trimestral</h3>
      <table>
        <thead>
          <tr>
            <th>Trimestre</th>
            <th class="text-right">Saldo Inicial (${currency})</th>
            <th class="text-right">Cobros / Entradas (${currency})</th>
            <th class="text-right">Pagos / Salidas (${currency})</th>
            <th class="text-right">Flujo Neto (${currency})</th>
            <th class="text-right">Saldo Mínimo (${currency})</th>
            <th class="text-right">Financiamiento Req. (${currency})</th>
            <th class="text-right">Saldo Final (${currency})</th>
          </tr>
        </thead>
        <tbody>
          ${budgetData.presupuestoCaja.map((c: any) => `
            <tr>
              <td><strong>${c.periodo}</strong></td>
              <td class="text-right">$ ${formatNumber(c.saldoInicial)}</td>
              <td class="text-right text-success">$ ${formatNumber(c.entradasEfectivo)}</td>
              <td class="text-right text-danger">$ ${formatNumber(c.salidasEfectivo)}</td>
              <td class="text-right font-bold ${c.flujoNeto >= 0 ? 'text-success' : 'text-danger'}">
                $ ${formatNumber(c.flujoNeto)}
              </td>
              <td class="text-right">$ ${formatNumber(budgetData.parametros.saldoMinimoCaja)}</td>
              <td class="text-right ${c.financiamientoRequerido > 0 ? 'text-danger text-bold' : ''}">
                ${c.financiamientoRequerido > 0 ? `$ ${formatNumber(c.financiamientoRequerido)}` : '—'}
              </td>
              <td class="text-right text-bold" style="color:#1d4ed8;">$ ${formatNumber(c.saldoFinalEfectivo)}</td>
            </tr>
          `).join('')}
          <tr style="background:#f1f5f9; font-weight:bold;">
            <td>TOTAL ANUAL</td>
            <td class="text-right">—</td>
            <td class="text-right text-success">$ ${formatNumber(budgetData.presupuestoCaja.reduce((a: any, b: any) => a + b.entradasEfectivo, 0))}</td>
            <td class="text-right text-danger">$ ${formatNumber(budgetData.presupuestoCaja.reduce((a: any, b: any) => a + b.salidasEfectivo, 0))}</td>
            <td class="text-right text-bold ${budgetData.totalesAnuales.flujoNetoTotal >= 0 ? 'text-success' : 'text-danger'}">
              $ ${formatNumber(budgetData.totalesAnuales.flujoNetoTotal)}
            </td>
            <td class="text-right">—</td>
            <td class="text-right text-danger">$ ${formatNumber(budgetData.presupuestoCaja.reduce((a: any, b: any) => a + b.financiamientoRequerido, 0))}</td>
            <td class="text-right text-bold" style="color:#1d4ed8;">$ ${formatNumber(budgetData.totalesAnuales.saldoFinalProyectado)}</td>
          </tr>
        </tbody>
      </table>
      ` : '<p style="color:#64748b; font-size:9pt;">Información de presupuestos calculada a partir de los estados financieros cargados.</p>'}

      <!-- ================= 9. ESTADOS FINANCIEROS PROFORMA Y FER ================= -->
      <h2>9. ESTADOS FINANCIEROS PROFORMA Y FINANCIAMIENTO EXTERNO REQUERIDO (FER)</h2>
      <p style="font-size: 8.5pt; color: #475569;">
        Proyección prospectiva bajo supuesto de crecimiento en ventas del <strong>${proformaData.tasaCrecimientoVentas}%</strong> y tasa de retención de utilidades del <strong>${proformaData.tasaRetencionUtilidadesPct}%</strong>.
      </p>

      <h3>A. Estado de Resultados Proforma</h3>
      <table>
        <thead>
          <tr>
            <th>Concepto Contable</th>
            <th class="text-right">${previous}</th>
            <th class="text-right">${current}</th>
            <th class="text-right" style="color:#1d4ed8;">${escape(proformaData.proyeccionLabel || 'Proforma')}</th>
            <th class="text-right">Crecimiento (%)</th>
          </tr>
        </thead>
        <tbody>
          ${proformaData.estadoResultadosFilas.map((row: any) => `
            <tr style="${row.isHighlight ? 'background:#f8fafc; font-weight:bold;' : ''}">
              <td>${row.isBold ? `<strong>${escape(String(row.concepto))}</strong>` : escape(String(row.concepto))}</td>
              <td class="text-right">${formatNumber(row.anterior)}</td>
              <td class="text-right">${formatNumber(row.actual)}</td>
              <td class="text-right text-bold" style="${row.isHighlight ? 'color:#1d4ed8;' : ''}">${formatNumber(row.proforma)}</td>
              <td class="text-right">${row.pctSobreVentas !== null && row.pctSobreVentas !== undefined ? `${row.pctSobreVentas.toFixed(1)}%` : '—'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <h3>B. Balance General Proforma</h3>
      <table>
        <thead>
          <tr>
            <th>Cuenta / Grupo Patrimonial</th>
            <th class="text-right">${previous}</th>
            <th class="text-right">${current}</th>
            <th class="text-right" style="color:#1d4ed8;">${escape(proformaData.proyeccionLabel || 'Proforma')}</th>
            <th class="text-right">Distribución (%)</th>
          </tr>
        </thead>
        <tbody>
          ${proformaData.balanceGeneralFilas.map((row: any) => {
            if (row.isCategoryHeader) {
              return `<tr class="section-header-row"><td colspan="5">${escape(String(row.concepto))}</td></tr>`;
            }
            return `
              <tr style="${row.isHighlight ? 'background:#f1f5f9; font-weight:bold;' : ''}">
                <td style="${row.isSubcategoryHeader ? 'font-weight:600; padding-left:12px;' : ''}">${row.isBold ? `<strong>${escape(String(row.concepto))}</strong>` : escape(String(row.concepto))}</td>
                <td class="text-right">${formatNumber(row.anterior)}</td>
                <td class="text-right">${formatNumber(row.actual)}</td>
                <td class="text-right text-bold" style="${row.isHighlight ? 'color:#1d4ed8;' : ''}">${formatNumber(row.proforma)}</td>
                <td class="text-right">${row.distribucionPct !== null && row.distribucionPct !== undefined ? `${row.distribucionPct.toFixed(1)}%` : '—'}</td>
              </tr>
            `.replace(/\$(?=\s*[?-]?\d)/g, data.currency ? currency + ' ' : '');
          }).join('')}
        </tbody>
      </table>

      <!-- Recuadro FER -->
      <div style="background:#eff6ff; border:1.5px solid #3b82f6; border-radius:6px; padding:12px 16px; margin:14px 0;">
        <div style="font-size:10pt; font-weight:bold; color:#1e40af; margin-bottom:4px;">
          Análisis del Financiamiento Externo Requerido (FER / DFN):
        </div>
        <div style="font-size:9pt; color:#1e3a8a; line-height:1.5;">
          • Total Activos Proforma Requeridos: <strong>$ ${formatNumber(proformaData.balanceGeneralProforma.totalActivoProforma)}</strong><br>
          • Total Pasivo y Patrimonio Proforma: <strong>$ ${formatNumber(proformaData.balanceGeneralProforma.totalPasivoYPatrimonio)}</strong><br>
          • <strong>FONDOS EXTERNOS REQUERIDOS (FER):</strong> <span style="font-size:11pt; font-weight:bold; color:${proformaData.analisisFER.requiereFinanciamiento ? '#dc2626' : '#16a34a'};">$ ${formatNumber(proformaData.analisisFER.fondosExternosRequeridos)}</span> 
          (${proformaData.analisisFER.requiereFinanciamiento ? 'Déficit de Fondos - Requiere Financiamiento Adicional' : 'Superávit de Fondos - Capacidad de Autofinanciamiento'}).
        </div>
        <div style="font-size:8.5pt; color:#334155; margin-top:6px;">
          <strong>Diagnóstico:</strong> ${proformaData.analisisFER.diagnostico}
        </div>
        ${proformaData.analisisFER.palancasRecomendadas?.length ? `
          <div style="font-size:8.5pt; color:#1e40af; margin-top:4px;">
            <strong>Palancas de Acción:</strong> ${proformaData.analisisFER.palancasRecomendadas.join(' • ')}
          </div>
        ` : ''}
      </div>

      <!-- ================= 10. CONCLUSIÓN Y DICTAMEN ESTRATÉGICO DIRECTIVO ================= -->
      <h2>10. CONCLUSIÓN DEL ANÁLISIS</h2>
      <div class="recom-box">
        <p><strong>Variación del ROE por factor DuPont</strong></p>
        <p>${describeDupont(data.ratios)}</p>
      </div>
    </body>
    </html>
  `;
  return html.replace(/\$(?=\s*[−+-]?\d)/g, data.currency ? currency + ' ' : '');

}

/**
 * Generates and triggers download of a corporate Microsoft Word (.docx) document
 */
export async function exportToWord(data: ExportDataPayload) {
  const { Document, Packer, Paragraph, Table, TableCell, TableRow, HeadingLevel, WidthType } = await import('docx');
  const { body } = new DOMParser().parseFromString(generateFinancialReportHTML(data), 'text/html');
  type WordBlock = InstanceType<typeof Paragraph> | InstanceType<typeof Table>;
  function convert(element: Element): WordBlock[] {
    if (element instanceof HTMLTableElement) {
      const rows = Array.from(element.rows).map((row) => new TableRow({
        tableHeader: row.parentElement?.tagName === 'THEAD',
        children: Array.from(row.cells).map((cell) => new TableCell({
          columnSpan: cell.colSpan,
          children: [new Paragraph(cell.textContent?.trim() ?? '')],
        })),
      }));
      return rows.length ? [new Table({ rows, width: { size: 100, type: WidthType.PERCENTAGE } })] : [];
    }
    const text = element.textContent?.trim();
    if (!text) return [];
    if (element.classList.contains('header-title')) return [new Paragraph({ text, heading: HeadingLevel.TITLE })];
    if (element.tagName === 'H2') return [new Paragraph({ text, heading: HeadingLevel.HEADING_1, keepNext: true })];
    if (element.tagName === 'H3') return [new Paragraph({ text, heading: HeadingLevel.HEADING_2, keepNext: true })];
    if (element.classList.contains('recom-box')) return Array.from(element.children).flatMap(convert);
    return [new Paragraph({ text })];
  }
  const documentFile = new Document({ sections: [{ children: Array.from(body.children).flatMap(convert) }] });
  const url = URL.createObjectURL(await Packer.toBlob(documentFile));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Informe_Financiero_Integral.docx';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Opens a dedicated printable iframe/window with the exact HTML report and triggers print
 */
export function exportToPDF(data: ExportDataPayload) {
  const html = generateFinancialReportHTML(data);
  const printIframe = document.createElement('iframe');
  printIframe.title = 'Vista de impresión del informe';
  printIframe.sandbox.add('allow-same-origin', 'allow-modals');
  printIframe.style.position = 'fixed';
  printIframe.style.right = '0';
  printIframe.style.bottom = '0';
  printIframe.style.width = '0';
  printIframe.style.height = '0';
  printIframe.style.border = '0';

  document.body.appendChild(printIframe);

  const doc = printIframe.contentWindow?.document;
  if (!doc) {
    window.print();
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  printIframe.contentWindow?.focus();
  setTimeout(() => {
    printIframe.contentWindow?.print();
    setTimeout(() => {
      document.body.removeChild(printIframe);
    }, 4000);
  }, 400);
}
