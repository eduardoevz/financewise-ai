/**
 * ============================================================================
 * MOTOR CENTRAL DE CALCULOS FINANCIEROS (FINANCE CALCULATIONS ENGINE)
 * ============================================================================
 * 
 * ARQUITECTURA MODULAR DE LOS 11 MODULOS FINANCIEROS DEL SISTEMA:
 * 
 * 01. 01-razones-financieras:
 *     Razones de Liquidez (RC, PA, CTN), Actividad (RI, DI, RCC, PPC, RAT),
 *     Endeudamiento (RE, RPC, CI) y Rentabilidad (MB, MO, MN, ROA, ROE).
 * 
 * 02. 02-vertical-y-horizontal:
 *     Analisis Vertical (porcentajes de estructura sobre Total Activo y Ventas)
 *     y Analisis Horizontal (variaciones absolutas $ y relativas %).
 * 
 * 03. 03-punto-de-equilibrio:
 *     Punto de Equilibrio en valores monetarios ($) y en unidades fisicas (u),
 *     margenes de contribucion y margen de seguridad.
 * 
 * 04. 04-sistema-dupont:
 *     Desglose analitico tridimensional del ROE (Margen Neto * Rotacion Activos * Multiplicador de Capital).
 * 
 * 05. 05-apalancamiento:
 *     Sensibilidad operativa y financiera: Grado de Apalancamiento Operativo (GAO),
 *     Financiero (GAF) y Total (GAT).
 * 
 * 06. 06-origen-y-aplicacion-eaf:
 *     Estado de Fuentes y Usos de Fondos segun reglas contables de variacion en activos, pasivos y capital.
 * 
 * 07. 07-flujo-de-efectivo-efe:
 *     Estado de Flujos de Efectivo bajo normas NIC 7 / NIF B-2:
 *     Metodo Indirecto, Metodo Directo y Conciliacion de Tesoreria.
 * 
 * 08. 08-planeacion-y-presupuestos:
 *     Presupuesto Maestro trimestral (T1 a T4): Ventas, Compras, Gastos Operativos y Caja.
 * 
 * 09. 09-proforma-y-reporte:
 *     Estados Financieros Proforma bajo el Metodo del Porcentaje de Ventas y
 *     calculo de Fondos Externos Requeridos (FER / DFN).
 * 
 * 10. 10-presupuesto-personal:
 *     Planeacion financiera personal y evaluacion de salud patrimonial bajo la Regla 50/30/20.
 * 
 * 11. 11-control-de-inventarios:
 *     Control permanente de existencias, Kardex, stock minimo, punto de reorden y valuacion de almacen.
 */

// ----------------------------------------------------------------------------
// 1. Tipos y Utilidades Compartidas (Shared Engine)
// ----------------------------------------------------------------------------
export * from './shared/types';
export * from './shared/helpers';

// Re-exportacion de sanitizacion, estandarizacion y auditoria contable
export {
    sanitizeFinancialNumber,
    safeNumber,
    safeDiv,
    safePct
} from '../financial-sanitizer';

export {
    standardizeFinancialStatements,
    standardizePeriod,
    extractAccountValue,
    aggregateSubaccounts,
    type StandardizedFinancialModel,
    type StandardizedPeriod,
    type CanonicalBalanceSheet,
    type CanonicalIncomeStatement
} from '../financial-standardizer';

export {
    auditFinancialModel,
    type FinancialAuditReport,
    type FinancialValidationWarning
} from '../financial-audit';

// ----------------------------------------------------------------------------
// 2. Modulo 01: Razones Financieras
// ----------------------------------------------------------------------------
export {
    calculatePeriodRatios,
    calculateAllRatios,
    type PeriodRatiosResult,
    type CombinedFinancialRatios
} from './01-razones-financieras';

// ----------------------------------------------------------------------------
// 3. Modulo 02: Analisis Vertical y Horizontal
// ----------------------------------------------------------------------------
export {
    calculateVerticalAndHorizontalAnalysis,
    type AnalysisRow,
    type VerticalHorizontalResult
} from './02-vertical-y-horizontal';

// ----------------------------------------------------------------------------
// 4. Modulo 03: Punto de Equilibrio
// ----------------------------------------------------------------------------
export {
    calculateBreakEvenPeriod,
    calculateBreakEven,
    calculateBreakEvenInUnits,
    type BreakEvenPeriodResult,
    type BreakEvenResult,
    type BreakEvenUnitsResult
} from './03-punto-de-equilibrio';

// ----------------------------------------------------------------------------
// 5. Modulo 04: Sistema DuPont
// ----------------------------------------------------------------------------
export {
    calculateDuPontPeriod,
    calculateDuPontAnalysis,
    type DuPontPeriodResult,
    type DuPontAnalysisResult
} from './04-sistema-dupont';

// ----------------------------------------------------------------------------
// 6. Modulo 05: Apalancamiento (GAO, GAF, GAT)
// ----------------------------------------------------------------------------
export {
    calculateLeveragePeriod,
    calculateLeverage,
    type LeveragePeriodResult,
    type LeverageResult
} from './05-apalancamiento';

// ----------------------------------------------------------------------------
// 7. Modulo 06: Origen y Aplicacion de Fondos (EAF)
// ----------------------------------------------------------------------------
export {
    calculateEAF,
    type EAFItem,
    type EAFResult
} from './06-origen-y-aplicacion-eaf';

// ----------------------------------------------------------------------------
// 8. Modulo 07: Flujo de Efectivo (EFE)
// ----------------------------------------------------------------------------
export {
    calculateEFE,
    calculateEFEDetailed,
    type EFEMethodActivity,
    type EFEDetailedResult
} from './07-flujo-de-efectivo-efe';

// ----------------------------------------------------------------------------
// 9. Modulo 08: Planeacion y Presupuestos
// ----------------------------------------------------------------------------
export {
    calculateBudgetPlanning,
    type BudgetPlanningParams,
    type BudgetPlanningResult
} from './08-planeacion-y-presupuestos';

// ----------------------------------------------------------------------------
// 10. Modulo 09: Proforma y Reporte FER
// ----------------------------------------------------------------------------
export {
    calculateProformaStatements,
    CASE_STUDY_PROFORMA_DATA,
    type ProformaStatementRow,
    type ProformaBalanceRow,
    type ProformaResult
} from './09-proforma-y-reporte';

// ----------------------------------------------------------------------------
// 11. Modulo 10: Presupuesto Personal (Regla 50/30/20)
// ----------------------------------------------------------------------------
export {
    calculatePersonalBudget,
    type PersonalBudgetItem,
    type PersonalBudgetResult
} from './10-presupuesto-personal';

// ----------------------------------------------------------------------------
// 12. Modulo 11: Control de Inventarios y Kardex
// ----------------------------------------------------------------------------
export {
    calculateInventoryControl,
    type InventoryProduct,
    type InventoryControlResult
} from './11-control-de-inventarios';

// ----------------------------------------------------------------------------
// 13. Modulo 12: Motor de Sintesis Cruzada e Inteligencia Financiera
// ----------------------------------------------------------------------------
export {
    crossFinancialAnalysis,
    cross_financial_analysis,
    type CrossFinancialAnalysisInput,
    type CrossFinancialAnalysisResult,
    type FinancialContradiction,
    type PrioritizedActionItem,
    type CorrelationDuPontRatios,
    type CorrelationLeverageBreakEvenBudget,
    type CorrelationCashFlowWorkingCapital,
    type SeverityLevel,
    type ActionPriority,
    type HealthStatus
} from './12-sintesis-cruzada';

