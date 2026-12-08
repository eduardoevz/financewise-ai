/**
 * ============================================================================
 * MODULO 03: PUNTO DE EQUILIBRIO (BREAK-EVEN ANALYSIS)
 * ============================================================================
 * 
 * GUIA SENCILLA Y GLOSARIO DE ABREVIATURAS:
 * 
 * - PE$ (Punto de Equilibrio en Dinero):
 *   Nivel minimo de ventas en dinero que necesita la empresa para no perder ni ganar.
 *   En este punto la ganancia operativa es exactamente cero ($0).
 *   Formula: Costos Fijos / Razon de Margen de Contribucion
 * 
 * - PEu (Punto de Equilibrio en Unidades):
 *   Cuantos productos o piezas tiene que vender la empresa para cubrir todos sus costos.
 *   Formula: Costos Fijos / (Precio Unitario - Costo Variable Unitario)
 * 
 * - CF (Costos Fijos):
 *   Gastos que no cambian aunque vendas mas o menos (renta del local, sueldos fijos, seguros).
 * 
 * - CV (Costos Variables):
 *   Costos que suben si produces mas y bajan si produces menos (materia prima, empaques, costo de ventas).
 * 
 * - MC (Margen de Contribucion):
 *   Dinero que sobra de las ventas despues de pagar los costos variables.
 *   Sirve para pagar los costos fijos y dejar ganancia.
 *   Formula: Ventas Netas - Costos Variables
 * 
 * - RMC (Razon de Margen de Contribucion):
 *   Porcentaje de cada peso vendido que ayuda a cubrir los costos fijos.
 *   Formula: Margen de Contribucion / Ventas Netas
 * 
 * - MS$ (Margen de Seguridad en Dinero):
 *   Diferencia entre las ventas reales y el punto de equilibrio. Es el colchon de seguridad.
 *   Formula: Ventas Reales - Punto de Equilibrio
 * 
 * - MS% (Margen de Seguridad en Porcentaje):
 *   Porcentaje que pueden caer las ventas actuales antes de empezar a tener perdidas.
 *   Formula: (Margen de Seguridad en Dinero / Ventas Reales) * 100
 */

import {
    getAccountValue,
    sumMatchingAccounts,
    getNetRevenue,
    FINANCIAL_ACCOUNT_PATTERNS
} from '../shared/helpers';
import type { FinancialPeriod, FinancialData } from '../shared/types';

/**
 * Resultado del calculo del punto de equilibrio para un periodo.
 */
export interface BreakEvenPeriodResult {
    isAvailable: boolean;
    ventas: number | null;
    costosVariables: number | null;
    costosFijos: number | null;
    margenContribucion: number | null;
    razonMargenContribucion: number | null;
    puntoEquilibrioVentas: number | null;
    margenSeguridadMonto: number | null;
    margenSeguridadPorcentaje: number | null;
}

/**
 * Comparativa del punto de equilibrio para ambos anios (Periodo Actual y Anterior).
 */
export interface BreakEvenResult {
    periodoActual: BreakEvenPeriodResult;
    periodoAnterior: BreakEvenPeriodResult;
}

/**
 * Resultado del calculo en unidades fisicas (piezas o articulos).
 */
export interface BreakEvenUnitsResult {
    costosFijos: number;
    precioUnitario: number;
    costoVariableUnitario: number;
    margenContribucionUnitario: number;
    razonMargenContribucion: number;
    puntoEquilibrioUnidades: number;
    puntoEquilibrioMonetario: number;
}

/**
 * Que hace esta funcion:
 * Calcula cuanto dinero necesita vender la empresa para cubrir sus costos fijos y variables.
 * 
 * Parametros recibidos:
 * @param bs Balance General del periodo
 * @param is Estado de Resultados del periodo (ventas, costos y gastos)
 * @returns Margen de contribucion, punto de equilibrio en dinero y margen de seguridad
 */
export const calculateBreakEvenPeriod = (
    bs: FinancialPeriod,
    is: FinancialPeriod
): BreakEvenPeriodResult => {
    // 1. Obtencion de Ventas Netas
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

    // 3. Obtencion de Gastos Operativos (Costos Fijos)
    const gastosOperativos = Math.abs(
        getAccountValue(is, FINANCIAL_ACCOUNT_PATTERNS.gastosOperativos) ||
        getAccountValue(bs, FINANCIAL_ACCOUNT_PATTERNS.gastosOperativos)
    ) || sumMatchingAccounts(is, FINANCIAL_ACCOUNT_PATTERNS.gastosOperativosSubaccounts);

    const isAvailable = ventas > 0 && (costoVentas > 0 || gastosOperativos > 0);

    if (!isAvailable) {
        return {
            isAvailable: false,
            ventas: null,
            costosVariables: null,
            costosFijos: null,
            margenContribucion: null,
            razonMargenContribucion: null,
            puntoEquilibrioVentas: null,
            margenSeguridadMonto: null,
            margenSeguridadPorcentaje: null,
        };
    }

    // Costos Variables = Costo de Ventas
    const costosVariables = costoVentas;

    // Costos Fijos = Gastos Operativos del negocio
    const costosFijos = gastosOperativos;

    // Formula: Margen de Contribucion = Ventas - Costos Variables
    const margenContribucion = ventas - costosVariables;

    // Formula: Razon de Margen de Contribucion = Margen de Contribucion / Ventas
    const razonMargenContribucion = ventas > 0 ? margenContribucion / ventas : 0;

    // Formula: Punto de Equilibrio en Ventas ($) = Costos Fijos / Razon Margen Contribucion
    const puntoEquilibrioVentas = razonMargenContribucion > 0 ? costosFijos / razonMargenContribucion : null;

    // Formula: Margen de Seguridad ($) = Ventas Actuales - Punto de Equilibrio
    const margenSeguridadMonto = puntoEquilibrioVentas !== null ? ventas - puntoEquilibrioVentas : null;

    // Formula: Margen de Seguridad (%) = (Margen de Seguridad $ / Ventas) * 100
    const margenSeguridadPorcentaje = (margenSeguridadMonto !== null && ventas > 0)
        ? (margenSeguridadMonto / ventas) * 100
        : null;

    return {
        isAvailable: true,
        ventas,
        costosVariables,
        costosFijos,
        margenContribucion,
        razonMargenContribucion,
        puntoEquilibrioVentas,
        margenSeguridadMonto,
        margenSeguridadPorcentaje,
    };
};

/**
 * Funcion principal: Calcula el punto de equilibrio para ambos anios (Periodo Actual y Anterior).
 * 
 * @param data Datos financieros con Balance y Estado de Resultados
 * @returns Comparativa de punto de equilibrio para ambos anios
 */
export const calculateBreakEven = (data: FinancialData): BreakEvenResult => {
    return {
        periodoActual: calculateBreakEvenPeriod(
            data.balanceSheet.periodoActual,
            data.incomeStatement.periodoActual
        ),
        periodoAnterior: calculateBreakEvenPeriod(
            data.balanceSheet.periodoAnterior,
            data.incomeStatement.periodoAnterior
        ),
    };
};

/**
 * Que hace esta funcion:
 * Calcula cuantas piezas o unidades fisicas debe vender la empresa para no tener perdidas.
 * 
 * @param costosFijos Total de costos fijos del periodo (renta, sueldos base)
 * @param precioUnitario Precio de venta de cada articulo
 * @param costoVariableUnitario Lo que cuesta producir o comprar cada articulo
 * @returns Unidades minimas a vender y dinero equivalente
 */
export const calculateBreakEvenInUnits = (
    costosFijos: number,
    precioUnitario: number,
    costoVariableUnitario: number
): BreakEvenUnitsResult => {
    const cf = Math.max(0, costosFijos);
    const p = Math.max(0, precioUnitario);
    const cvu = Math.max(0, costoVariableUnitario);

    // Formula: Margen de Contribucion Unitario = Precio - Costo Variable Unitario
    const margenContribucionUnitario = p - cvu;

    // Formula: Razon de Margen de Contribucion = Margen Unitario / Precio
    const razonMargenContribucion = p > 0 ? margenContribucionUnitario / p : 0;

    // Formula: Punto de Equilibrio (Unidades) = Costos Fijos / Margen de Contribucion Unitario
    const puntoEquilibrioUnidades = margenContribucionUnitario > 0
        ? Math.ceil(cf / margenContribucionUnitario)
        : 0;

    // Formula: Punto de Equilibrio Monetario ($) = Unidades de Equilibrio * Precio
    const puntoEquilibrioMonetario = puntoEquilibrioUnidades * p;

    return {
        costosFijos: cf,
        precioUnitario: p,
        costoVariableUnitario: cvu,
        margenContribucionUnitario,
        razonMargenContribucion,
        puntoEquilibrioUnidades,
        puntoEquilibrioMonetario
    };
};
