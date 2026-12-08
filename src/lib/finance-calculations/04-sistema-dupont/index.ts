/**
 * ============================================================================
 * MODULO 04: SISTEMA DUPONT (DUPONT SYSTEM OF ANALYSIS)
 * ============================================================================
 * 
 * GUIA SENCILLA Y GLOSARIO DE ABREVIATURAS:
 * 
 * - QUE ES EL SISTEMA DUPONT:
 *   Es una herramienta que explica DE DONDE viene la ganancia de los socios (ROE).
 *   En lugar de solo dar un numero, divide la rentabilidad en 3 motores:
 * 
 *   1. MARGEN DE UTILIDAD NETA (Eficiencia en Costos):
 *      Mide cuanto dinero limpio le queda a la empresa por cada peso vendido.
 *      Formula: Utilidad Neta / Ventas Netas
 * 
 *   2. ROTACION DE ACTIVOS TOTALES (Eficiencia en el Uso de Activos):
 *      Mide que tantas ventas produce cada peso invertido en bienes y maquinaria.
 *      Formula: Ventas Netas / Activos Totales
 * 
 *   3. MULTIPLICADOR DE APALANCAMIENTO (Uso de Deuda / Apalancamiento):
 *      Mide que tanto crecio la empresa usando dinero prestado en vez de solo dinero de socios.
 *      Formula: Activos Totales / Capital Contable
 * 
 *   FORMULA MAESTRA DUPONT:
 *   ROE = Margen Neto * Rotacion de Activos * Multiplicador de Apalancamiento
 * 
 * - ROE (Return on Equity): Rendimiento que ganan los socios sobre su capital invertido.
 * - ROA (Return on Assets): Rendimiento que generan todos los activos de la empresa.
 */

import {
    getAccountValue,
    findReportedAccount,
    getReportedNetIncome,
    sumMatchingAccounts,
    getNetRevenue,
    FINANCIAL_ACCOUNT_PATTERNS
} from '../shared/helpers';
import type { FinancialPeriod, FinancialData } from '../shared/types';

/**
 * Resultado del desglose Dupont de 3 factores para un periodo.
 */
export interface DuPontPeriodResult {
    isAvailable: boolean;
    margenNeto: number | null;
    rotacionActivos: number | null;
    roa: number | null;
    multiplicadorCapital: number | null;
    roe: number | null;
    utilidadNeta: number | null;
    ventas: number;
    activoTotal: number;
    capitalContable: number;
    motorPrincipal: 'Margen de Utilidad' | 'Rotacion de Activos' | 'Apalancamiento de Deuda' | 'Equilibrado' | 'No Determinado';
    diagnosticoEstrategico: string;
}

/**
 * Comparativa bianual del Sistema Dupont entre periodo actual y anterior.
 */
export interface DuPontAnalysisResult {
    periodoActual: DuPontPeriodResult;
    periodoAnterior: DuPontPeriodResult;
    variacionROE: number | null;
    resumenEstrategico: string;
}

/**
 * Que hace esta funcion:
 * Descompone la rentabilidad de los socios (ROE) en sus 3 factores principales.
 * 
 * Parametros recibidos:
 * @param bs Balance General (Activo total y capital contable)
 * @param is Estado de Resultados (Ventas y utilidad neta)
 * @returns Margen neto, rotacion, multiplicador de apalancamiento y ROE
 */
export const calculateDuPontPeriod = (
    bs: FinancialPeriod,
    is: FinancialPeriod
): DuPontPeriodResult => {
    // 1. Obtencion de cuentas del Estado de Resultados
    const reportedSales = findReportedAccount(is, FINANCIAL_ACCOUNT_PATTERNS.ventas);
    const ventas = reportedSales === 0 ? 0 : Math.abs(
        getNetRevenue(is) || getAccountValue(bs, FINANCIAL_ACCOUNT_PATTERNS.ventas)
    );

    const utilidadNeta = getReportedNetIncome(is);

    // 2. Obtencion de cuentas del Balance General
    const activoCirculante = Math.abs(
        getAccountValue(bs, FINANCIAL_ACCOUNT_PATTERNS.activoCirculante) ||
        getAccountValue(is, FINANCIAL_ACCOUNT_PATTERNS.activoCirculante)
    ) || sumMatchingAccounts(bs, FINANCIAL_ACCOUNT_PATTERNS.activoCirculanteSubaccounts);

    const activoNoCirculante = Math.abs(
        getAccountValue(bs, FINANCIAL_ACCOUNT_PATTERNS.activoNoCirculante) ||
        getAccountValue(is, FINANCIAL_ACCOUNT_PATTERNS.activoNoCirculante)
    ) || sumMatchingAccounts(bs, FINANCIAL_ACCOUNT_PATTERNS.activoNoCirculanteSubaccounts);

    const pasivoCirculante = Math.abs(
        getAccountValue(bs, FINANCIAL_ACCOUNT_PATTERNS.pasivoCirculante) ||
        getAccountValue(is, FINANCIAL_ACCOUNT_PATTERNS.pasivoCirculante)
    ) || sumMatchingAccounts(bs, FINANCIAL_ACCOUNT_PATTERNS.pasivoCirculanteSubaccounts);

    const pasivoNoCirculante = Math.abs(
        getAccountValue(bs, FINANCIAL_ACCOUNT_PATTERNS.pasivoNoCirculante) ||
        getAccountValue(is, FINANCIAL_ACCOUNT_PATTERNS.pasivoNoCirculante)
    ) || sumMatchingAccounts(bs, FINANCIAL_ACCOUNT_PATTERNS.pasivoNoCirculanteSubaccounts);

    const pasivoTotal = Math.abs(
        getAccountValue(bs, FINANCIAL_ACCOUNT_PATTERNS.pasivoTotal) ||
        getAccountValue(is, FINANCIAL_ACCOUNT_PATTERNS.pasivoTotal)
    ) || (pasivoCirculante + pasivoNoCirculante);

    const capitalContable =
        findReportedAccount(bs, FINANCIAL_ACCOUNT_PATTERNS.capitalContable) ??
        findReportedAccount(is, FINANCIAL_ACCOUNT_PATTERNS.capitalContable) ??
        sumMatchingAccounts(bs, FINANCIAL_ACCOUNT_PATTERNS.capitalContableSubaccounts);

    const reportedAssets = findReportedAccount(bs, FINANCIAL_ACCOUNT_PATTERNS.activoTotal) ??
        findReportedAccount(is, FINANCIAL_ACCOUNT_PATTERNS.activoTotal);
    const activoTotal = reportedAssets ?? ((activoCirculante + activoNoCirculante) || (pasivoTotal + capitalContable));

    const isAvailable = ventas > 0 && activoTotal > 0 && capitalContable > 0;

    if (!isAvailable || utilidadNeta === undefined) {
        return {
            isAvailable: false,
            margenNeto: null,
            rotacionActivos: null,
            roa: null,
            multiplicadorCapital: null,
            roe: null,
            utilidadNeta: utilidadNeta ?? null,
            ventas: 0,
            activoTotal: 0,
            capitalContable: 0,
            motorPrincipal: 'No Determinado',
            diagnosticoEstrategico: 'Datos insuficientes para estructurar el desglose Dupont de 3 factores.'
        };
    }

    // Formula Factor 1: Margen de Utilidad Neta = Utilidad Neta / Ventas Netas
    const margenNeto = ventas > 0 ? utilidadNeta / ventas : null;

    // Formula Factor 2: Rotacion de Activos Totales = Ventas Netas / Activos Totales
    const rotacionActivos = activoTotal > 0 ? ventas / activoTotal : null;

    // Formula: ROA (Rendimiento sobre Activos) = Margen Neto * Rotacion de Activos = Utilidad Neta / Activos Totales
    const roa = activoTotal > 0 ? utilidadNeta / activoTotal : null;

    // Formula Factor 3: Multiplicador de Apalancamiento = Activos Totales / Capital Contable
    const multiplicadorCapital = capitalContable > 0 ? activoTotal / capitalContable : null;

    // Formula Dupont: ROE = Margen Neto * Rotacion Activos * Apalancamiento
    const roe = (margenNeto !== null && rotacionActivos !== null && multiplicadorCapital !== null)
        ? margenNeto * rotacionActivos * multiplicadorCapital
        : (capitalContable > 0 ? utilidadNeta / capitalContable : null);

    // Diagnostico facil de que factor impulsa mas la ganancia
    let motorPrincipal: DuPontPeriodResult['motorPrincipal'] = 'Equilibrado';
    let diagnosticoEstrategico = '';

    if (multiplicadorCapital && multiplicadorCapital > 2.5) {
        motorPrincipal = 'Apalancamiento de Deuda';
        diagnosticoEstrategico = `La rentabilidad ROE (${((roe || 0) * 100).toFixed(2)}%) esta impulsada por deuda financiera (Multiplicador: ${multiplicadorCapital.toFixed(2)}x). Monitorear pago de deudas.`;
    } else if (rotacionActivos && rotacionActivos > 1.8) {
        motorPrincipal = 'Rotacion de Activos';
        diagnosticoEstrategico = `La empresa gana dinero vendiendo rapido sus inventarios (Rotacion: ${rotacionActivos.toFixed(2)}x ventas/activos).`;
    } else if (margenNeto && margenNeto > 0.15) {
        motorPrincipal = 'Margen de Utilidad';
        diagnosticoEstrategico = `La empresa gana gracias a buenos margenes de ganancia limpia en sus ventas (${(margenNeto * 100).toFixed(2)}%).`;
    } else {
        motorPrincipal = 'Equilibrado';
        diagnosticoEstrategico = `Estructura equilibrada con ROE de ${((roe || 0) * 100).toFixed(2)}%, ROA de ${((roa || 0) * 100).toFixed(2)}% y apalancamiento de ${multiplicadorCapital?.toFixed(2) || '1.00'}x.`;
    }

    return {
        isAvailable: true,
        margenNeto,
        rotacionActivos,
        roa,
        multiplicadorCapital,
        roe,
        utilidadNeta,
        ventas,
        activoTotal,
        capitalContable,
        motorPrincipal,
        diagnosticoEstrategico
    };
};

/**
 * Funcion principal: Realiza la comparativa completa del Sistema Dupont para ambos anios.
 * 
 * @param data Contiene el Balance General y el Estado de Resultados de ambos periodos
 * @returns Analisis Dupont de 3 factores para ambos periodos
 */
export const calculateDuPontAnalysis = (data: FinancialData): DuPontAnalysisResult => {
    const periodoActual = calculateDuPontPeriod(
        data.balanceSheet.periodoActual,
        data.incomeStatement.periodoActual
    );
    const periodoAnterior = calculateDuPontPeriod(
        data.balanceSheet.periodoAnterior,
        data.incomeStatement.periodoAnterior
    );

    let variacionROE: number | null = null;
    if (periodoActual.roe !== null && periodoAnterior.roe !== null && periodoAnterior.roe !== 0) {
        variacionROE = ((periodoActual.roe - periodoAnterior.roe) / Math.abs(periodoAnterior.roe)) * 100;
    }

    let resumenEstrategico = '';
    if (periodoActual.roe !== null && periodoAnterior.roe !== null) {
        const dif = ((periodoActual.roe - periodoAnterior.roe) * 100).toFixed(2);
        resumenEstrategico = `El ROE paso de ${(periodoAnterior.roe * 100).toFixed(2)}% a ${(periodoActual.roe * 100).toFixed(2)}% (diferencia de ${dif} puntos porcentuales). Motor dominante actual: ${periodoActual.motorPrincipal}.`;
    } else {
        resumenEstrategico = 'No fue posible completar la comparativa del Sistema Dupont por falta de datos historicos.';
    }

    return {
        periodoActual,
        periodoAnterior,
        variacionROE,
        resumenEstrategico
    };
};
