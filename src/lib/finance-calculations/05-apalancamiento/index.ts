/**
 * ============================================================================
 * MODULO 05: APALANCAMIENTO OPERATIVO, FINANCIERO Y TOTAL (LEVERAGE ANALYSIS)
 * ============================================================================
 * 
 * GUIA SENCILLA Y GLOSARIO DE ABREVIATURAS:
 * 
 * - QUE ES EL APALANCAMIENTO:
 *   Es el efecto de usar una "palanca". Si empujas un poco las ventas, las ganancias pueden
 *   multiplicarse varias veces gracias a los costos fijos y las deudas bien administradas.
 * 
 * - GAO (Grado de Apalancamiento Operativo):
 *   Mide cuanto se multiplican las ganancias operativas (EBIT) cuando aumentan las ventas.
 *   Se debe a tener costos fijos de produccion (maquinaria, instalaciones).
 *   Formula: Margen de Contribucion / Utilidad Operativa (EBIT)
 *   Ejemplo: Si GAO = 2.0, si las ventas suben 10%, la ganancia operativa subira 20%.
 * 
 * - GAF (Grado de Apalancamiento Financiero):
 *   Mide cuanto se multiplica la ganancia final cuando sube la ganancia operativa,
 *   debido al pago de intereses bancarios de deuda.
 *   Formula: Utilidad Operativa (EBIT) / Utilidad Antes de Impuestos (EBT)
 *   Ejemplo: Si GAF = 1.5, un aumento de 10% en ganancia operativa genera 15% de ganancia antes de impuestos.
 * 
 * - GAT (Grado de Apalancamiento Total o Combinado):
 *   El efecto multiplicador total sumando el operativo y el financiero.
 *   Formula: GAO * GAF = Margen de Contribucion / Utilidad Antes de Impuestos (EBT)
 *   Ejemplo: Si GAT = 3.0, un aumento del 10% en ventas se convertira en 30% mas ganancia neta.
 * 
 * - EBIT: Utilidad Operativa antes de intereses e impuestos (la ganancia pura del negocio).
 * - EBT: Utilidad antes de impuestos (lo que queda tras pagar los intereses del banco).
 * - MC: Margen de Contribucion (Ventas menos Costos Variables).
 */

import {
    getAccountValue,
    sumMatchingAccounts,
    getNetRevenue,
    FINANCIAL_ACCOUNT_PATTERNS
} from '../shared/helpers';
import type { FinancialPeriod, FinancialData } from '../shared/types';

/**
 * Resultado del calculo de apalancamiento para un periodo.
 */
export interface LeveragePeriodResult {
    isAvailable: boolean;
    ventas: number | null;
    margenContribucion: number | null;
    utilidadOperativa: number | null;
    gastosFinancieros: number | null;
    utilidadAntesImpuestos: number | null;
    utilidadNeta: number | null;
    gao: number | null;
    gaf: number | null;
    gat: number | null;
}

/**
 * Comparativa de apalancamiento para ambos anios (Periodo Actual y Anterior).
 */
export interface LeverageResult {
    periodoActual: LeveragePeriodResult;
    periodoAnterior: LeveragePeriodResult;
}

/**
 * Que hace esta funcion:
 * Calcula el Grado de Apalancamiento Operativo (GAO), Financiero (GAF) y Total (GAT).
 * 
 * Parametros recibidos:
 * @param bs Balance General del periodo
 * @param is Estado de Resultados del periodo (ventas, costos, gastos de operacion e intereses)
 * @returns Los grados de apalancamiento GAO, GAF y GAT con sus formulas
 */
export const calculateLeveragePeriod = (
    bs: FinancialPeriod,
    is: FinancialPeriod
): LeveragePeriodResult => {
    // 1. Obtencion de Ventas
    const ventas = Math.abs(
        getNetRevenue(is) ||
        getAccountValue(bs, FINANCIAL_ACCOUNT_PATTERNS.ventas)
    );

    // 2. Obtencion de Costo de Ventas (Costos Variables)
    let costoVentas = Math.abs(
        getAccountValue(is, FINANCIAL_ACCOUNT_PATTERNS.costoVentas) ||
        getAccountValue(bs, FINANCIAL_ACCOUNT_PATTERNS.costoVentas)
    );

    const utilidadBrutaDirecta = getAccountValue(is, FINANCIAL_ACCOUNT_PATTERNS.utilidadBruta);
    if (costoVentas === 0 && ventas > 0 && utilidadBrutaDirecta > 0 && ventas > utilidadBrutaDirecta) {
        costoVentas = ventas - utilidadBrutaDirecta;
    }

    // Formula: Margen de Contribucion = Ventas - Costo de Ventas
    const margenContribucion = (ventas > 0 || costoVentas > 0)
        ? (ventas > costoVentas ? ventas - costoVentas : ventas)
        : null;

    // 3. Gastos Operativos
    const gastosOperativos = Math.abs(
        getAccountValue(is, FINANCIAL_ACCOUNT_PATTERNS.gastosOperativos) ||
        getAccountValue(bs, FINANCIAL_ACCOUNT_PATTERNS.gastosOperativos)
    ) || sumMatchingAccounts(is, FINANCIAL_ACCOUNT_PATTERNS.gastosOperativosSubaccounts);

    // Utilidad de Operacion (EBIT)
    const utilidadOperativa = getAccountValue(is, FINANCIAL_ACCOUNT_PATTERNS.utilidadOperativa) ||
        (margenContribucion !== null && gastosOperativos > 0 ? margenContribucion - gastosOperativos : margenContribucion);

    // Gastos Financieros (Intereses pagados por deudas bancarias)
    const gastosFinancieros = Math.abs(
        getAccountValue(is, FINANCIAL_ACCOUNT_PATTERNS.gastosFinancieros) ||
        getAccountValue(bs, FINANCIAL_ACCOUNT_PATTERNS.gastosFinancieros)
    ) || sumMatchingAccounts(is, FINANCIAL_ACCOUNT_PATTERNS.gastosFinancieros);

    // Utilidad Antes de Impuestos (EBT) = EBIT - Gastos Financieros
    const utilidadAntesImpuestos = getAccountValue(is, FINANCIAL_ACCOUNT_PATTERNS.utilidadAntesImpuestos) ||
        (utilidadOperativa !== null ? utilidadOperativa - gastosFinancieros : null);

    const utilidadNeta = getAccountValue(is, FINANCIAL_ACCOUNT_PATTERNS.utilidadNeta);

    const isAvailable = ventas > 0 && utilidadOperativa !== null && utilidadOperativa !== 0;

    // Formula: GAO (Grado de Apalancamiento Operativo) = Margen de Contribucion / Utilidad Operativa
    const gao = (isAvailable && margenContribucion !== null && utilidadOperativa !== 0)
        ? margenContribucion / utilidadOperativa
        : null;

    // Formula: GAF (Grado de Apalancamiento Financiero) = Utilidad Operativa / Utilidad Antes de Impuestos
    const gaf = (isAvailable && utilidadOperativa !== 0 && utilidadAntesImpuestos !== null && utilidadAntesImpuestos !== 0)
        ? utilidadOperativa / utilidadAntesImpuestos
        : null;

    // Formula: GAT (Grado de Apalancamiento Total) = GAO * GAF
    const gat = (gao !== null && gaf !== null)
        ? gao * gaf
        : null;

    return {
        isAvailable,
        ventas: ventas > 0 ? ventas : null,
        margenContribucion,
        utilidadOperativa,
        gastosFinancieros: gastosFinancieros > 0 ? gastosFinancieros : null,
        utilidadAntesImpuestos,
        utilidadNeta: utilidadNeta !== 0 ? utilidadNeta : null,
        gao,
        gaf,
        gat,
    };
};

/**
 * Funcion principal: Calcula el apalancamiento GAO, GAF y GAT para ambos anios.
 * 
 * @param data Contiene el Balance General y el Estado de Resultados de ambos periodos
 * @returns Comparativa bianual de apalancamiento
 */
export const calculateLeverage = (data: FinancialData): LeverageResult => {
    return {
        periodoActual: calculateLeveragePeriod(
            data.balanceSheet.periodoActual,
            data.incomeStatement.periodoActual
        ),
        periodoAnterior: calculateLeveragePeriod(
            data.balanceSheet.periodoAnterior,
            data.incomeStatement.periodoAnterior
        ),
    };
};
