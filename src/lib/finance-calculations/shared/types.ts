/**
 * ============================================================================
 * MOTOR DE CALCULOS FINANCIEROS - TIPOS COMPARTIDOS (SHARED TYPES)
 * ============================================================================
 * 
 * GUIA FACIL PARA ENTENDER ESTOS TIPOS:
 * 
 * - FinancialPeriod:
 *   Es como una libreta de apuntes donde cada cuenta contable tiene su valor en dinero.
 *   Ejemplo: { "caja": 15000, "bancos": 80000, "ventas": 500000 }
 * 
 * - FinancialData:
 *   Contiene los dos estados financieros principales para dos anios (Periodo Actual y Anterior):
 *   1. balanceSheet: Balance General (Muestra lo que la empresa tiene y lo que debe).
 *   2. incomeStatement: Estado de Resultados (Muestra las ventas, costos y ganancias).
 * 
 * - BS (Balance Sheet): Abreviatura de Balance General.
 * - IS (Income Statement): Abreviatura de Estado de Resultados (Perdidas y Ganancias).
 */

/**
 * Diccionario de cuentas y saldos monetarios de un periodo especifico.
 */
export type FinancialPeriod = Record<string, number>;

/**
 * Estructura completa con los estados financieros de ambos periodos.
 */
export interface FinancialData {
    balanceSheet: {
        periodoActual: FinancialPeriod;
        periodoAnterior: FinancialPeriod;
    };
    incomeStatement: {
        periodoActual: FinancialPeriod;
        periodoAnterior: FinancialPeriod;
    };
}
