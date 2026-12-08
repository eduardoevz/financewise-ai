/**
 * ============================================================================
 * MOTOR DE CALCULOS FINANCIEROS - UTILIDADES Y FUNCIONES AUXILIARES (HELPERS)
 * ============================================================================
 * 
 * GUIA SENCILLA PARA ENTENDER ESTAS FUNCIONES:
 * 
 * - getAccountValue:
 *   Busca el valor en dinero de una cuenta contable en el balance o estado de resultados.
 *   Ejemplo: Si buscas "ventas", encuentra la cuenta aunque este escrita como "Ventas Netas"
 *   o "Ingresos por Ventas".
 * 
 * - sumMatchingAccounts:
 *   Suma varias subcuentas similares ignorando renglones que ya sean subtotales o totales,
 *   para evitar contar dos veces el mismo dinero.
 */

import {
    normalizeAccountText,
    isAccountMatch,
    FINANCIAL_ACCOUNT_PATTERNS
} from '../../finance-accounts';
import { safeNumber } from '../../financial-sanitizer';
import type { FinancialPeriod } from './types';

/**
 * Normaliza el nombre de una cuenta (quita espacios extras y convierte a minusculas).
 */
export const normalizeKey = (k: string): string => normalizeAccountText(k);

export function findReportedAccount(period: FinancialPeriod, patterns: (string | RegExp)[]): number | undefined {
    const entries = Object.entries(period).filter(([, value]) => Number.isFinite(value));
    const exact = entries.find(([name]) => patterns.some(
        (pattern) => typeof pattern === 'string' && normalizeKey(pattern) === normalizeKey(name)
    ));
    return (exact ?? entries.find(([name]) => isAccountMatch(name, patterns)))?.[1];
}

export function getReportedNetIncome(period: FinancialPeriod): number | undefined {
    const profit = findReportedAccount(period, FINANCIAL_ACCOUNT_PATTERNS.utilidadNeta);
    if (profit !== undefined) return profit;
    const beforeTax = findReportedAccount(period, FINANCIAL_ACCOUNT_PATTERNS.utilidadAntesImpuestos);
    const taxRows = Object.fromEntries(Object.entries(period).filter(
        ([name]) => !isAccountMatch(name, FINANCIAL_ACCOUNT_PATTERNS.utilidadAntesImpuestos)
    ));
    const tax = findReportedAccount(taxRows, FINANCIAL_ACCOUNT_PATTERNS.impuestos);
    return beforeTax === undefined || tax === undefined ? undefined : beforeTax - Math.abs(tax);
}

/**
 * Busca y extrae el valor monetario de una cuenta dentro de un periodo contable.
 * 
 * @param period Lista de cuentas y saldos del periodo
 * @param keysOrPatterns Palabras o nombres clave para encontrar la cuenta
 * @returns El saldo de la cuenta o 0 si no se encuentra
 */
export const getAccountValue = (
    period: FinancialPeriod | undefined | null,
    keysOrPatterns: (string | RegExp)[]
): number => {
    if (!period || typeof period !== 'object') return 0;

    const entries = Object.entries(period).map(([k, v]) => ({
        key: k,
        val: safeNumber(v)
    }));

    // Paso 1: Busqueda por nombre exacto
    for (const entry of entries) {
        if (entry.val !== 0) {
            const normKey = normalizeAccountText(entry.key);
            for (const pat of keysOrPatterns) {
                if (typeof pat === 'string' && normalizeAccountText(pat) === normKey) {
                    return entry.val;
                }
            }
        }
    }

    // Paso 2: Busqueda por coincidencia de palabras clave
    for (const entry of entries) {
        if (entry.val !== 0 && isAccountMatch(entry.key, keysOrPatterns)) {
            return entry.val;
        }
    }

    // Paso 3: Coincidencia si el valor reportado fue cero
    for (const entry of entries) {
        if (isAccountMatch(entry.key, keysOrPatterns)) {
            return entry.val;
        }
    }

    return 0;
};

/**
 * Suma los saldos de subcuentas que coincidan con un grupo de nombres,
 * ignorando renglones de totales para no duplicar sumas.
 * 
 * @param period Lista de cuentas del periodo
 * @param patterns Palabras clave de las subcuentas que se desean sumar
 * @returns La suma de las subcuentas
 */
export const sumMatchingAccounts = (
    period: FinancialPeriod | undefined | null,
    patterns: (string | RegExp)[]
): number => {
    if (!period || typeof period !== 'object') return 0;
    let sum = 0;
    for (const [k, v] of Object.entries(period)) {
        if (!v || typeof v !== 'number' || !isFinite(v)) continue;
        const normKey = normalizeAccountText(k);
        // Excluir renglones que ya sean totales o sumas acumuladas
        if (/^(total|suma)\b/i.test(normKey) || /\b(total|suma)$/i.test(normKey)) continue;
        if (isAccountMatch(k, patterns)) {
            sum += Math.abs(v);
        }
    }
    return sum;
};

/** true si el renglon es un subtotal o total ("Total, Activos corrientes", "Suma pasivo"). */
export const isTotalRow = (k: string): boolean => {
    const n = normalizeAccountText(k);
    return /^(total|suma|subtotal)\b/.test(n) || /\b(total|suma)$/.test(n);
};

/**
 * INGRESOS NETOS (base de ventas para todos los modulos).
 *
 * Hay estados (como el de Walmex) con varias lineas de ingreso:
 *   Ventas 1,968.8 + Arrendamiento 5.9 + Otros 8.0 = Total ingresos 1,982.7
 *   Costo de ventas 1,502.1 -> Utilidad bruta 480.6  (= Total ingresos - Costo)
 * Si solo se usara "Ventas", Ventas - Costo (466.7) no coincidiria con la Utilidad
 * bruta reportada. Por eso, cuando existe "Total ingresos", se usa la base que hace
 * cuadrar la utilidad bruta reportada. Sin linea de total, se usa "Ventas".
 */
export const getNetRevenue = (period: FinancialPeriod | undefined | null): number => {
    if (!period) return 0;
    const ventas = Math.abs(getAccountValue(period, FINANCIAL_ACCOUNT_PATTERNS.ventas));
    const totalIngresos = Math.abs(getAccountValue(period, [
        'total ingresos', 'ingresos totales', 'total de ingresos', 'total ingresos de operacion',
        /^total (de )?ingresos( de operacion| operacionales| ordinarios)?$/
    ]));
    if (!totalIngresos || Math.abs(totalIngresos - ventas) < 0.005) return ventas || totalIngresos;
    if (!ventas) return totalIngresos;

    const costo = Math.abs(getAccountValue(period, FINANCIAL_ACCOUNT_PATTERNS.costoVentas));
    const utilidadBruta = getAccountValue(period, FINANCIAL_ACCOUNT_PATTERNS.utilidadBruta);
    if (costo && utilidadBruta) {
        const errTotal = Math.abs(totalIngresos - costo - utilidadBruta);
        const errVentas = Math.abs(ventas - costo - utilidadBruta);
        return errTotal < errVentas ? totalIngresos : ventas;
    }
    return ventas;
};

/** Cuentas de efectivo individuales: Caja, Bancos, Equivalentes de efectivo, Efectivo. */
const CASH_ACCOUNT_REGEX = /\b(caja|cajas|bancos?|efectivo|equivalentes? de efectivo|tesoreria|fondo fijo|disponible)\b/;
const NON_CASH_REGEX = /(cobrar|pagar|flujo|restringido|largo plazo|no corriente|prestamo|credito|sobregiro)/;

export const isCashAccount = (k: string): boolean => {
    const n = normalizeAccountText(k);
    return CASH_ACCOUNT_REGEX.test(n) && !NON_CASH_REGEX.test(n) && !isTotalRow(k);
};

/**
 * SALDO TOTAL DE EFECTIVO Y EQUIVALENTES.
 * Suma todas las cuentas de efectivo (Caja + Bancos + Equivalentes). Si el archivo trae
 * una linea combinada ("Efectivo y equivalentes de efectivo", "Caja y bancos") o un
 * total de efectivo, se usa esa linea para no sumar dos veces.
 */
export const getCashBalance = (period: FinancialPeriod | undefined | null): number => {
    if (!period) return 0;
    const entries = Object.entries(period);

    const combined = entries.find(([k, v]) => {
        const n = normalizeAccountText(k);
        return safeNumber(v) !== 0 && (
            /^(total )?(de )?efectivo y equivalentes/.test(n) ||
            /^(total )?caja y bancos/.test(n) ||
            /^total (de )?(efectivo|disponible)\b/.test(n)
        );
    });
    if (combined) return safeNumber(combined[1]);

    return entries
        .filter(([k]) => isCashAccount(k))
        .reduce((s, [, v]) => s + safeNumber(v), 0);
};

/**
 * TOTALES DEL BALANCE tomados de las lineas "Total, ..." del archivo (busqueda estricta),
 * con respaldo calculado. Evita confundir "Total propiedad, planta y equipo" con
 * "Total activo no corriente".
 */
export const getBalanceTotals = (period: FinancialPeriod | undefined | null) => {
    const p = period || {};
    const find = (rx: RegExp): number | null => {
        for (const [k, v] of Object.entries(p)) {
            if (rx.test(normalizeAccountText(k)) && safeNumber(v) !== 0) return safeNumber(v);
        }
        return null;
    };
    const activoCirculante = find(/^total (de )?(los )?activos? (corrientes?|circulantes?)$/)
        ?? Math.abs(getAccountValue(p, FINANCIAL_ACCOUNT_PATTERNS.activoCirculante));
    const activoTotal = find(/^total (de |del )?activos?$/)
        ?? Math.abs(getAccountValue(p, FINANCIAL_ACCOUNT_PATTERNS.activoTotal));
    const activoNoCirculante = find(/^total (de )?(los )?activos? (no corrientes?|no circulantes?|fijos?|a largo plazo)$/)
        ?? Math.max(0, activoTotal - activoCirculante);
    const pasivoCirculante = find(/^total (de )?(los )?pasivos? (corrientes?|circulantes?|a corto plazo)$/)
        ?? Math.abs(getAccountValue(p, FINANCIAL_ACCOUNT_PATTERNS.pasivoCirculante));
    const pasivoTotal = find(/^total (de |del )?pasivos?$/)
        ?? Math.abs(getAccountValue(p, FINANCIAL_ACCOUNT_PATTERNS.pasivoTotal));
    const pasivoNoCirculante = find(/^total (de )?(los )?pasivos? (no corrientes?|no circulantes?|a largo plazo|fijos?)$/)
        ?? Math.max(0, pasivoTotal - pasivoCirculante);
    const capitalTotal = find(/^total (de |del )?(patrimonio|capital contable|capital)( neto| contable)?$/)
        ?? Math.abs(getAccountValue(p, FINANCIAL_ACCOUNT_PATTERNS.capitalContable));
    return { activoCirculante, activoNoCirculante, activoTotal, pasivoCirculante, pasivoNoCirculante, pasivoTotal, capitalTotal };
};

/** Suma de las cuentas (no totales) cuyo nombre normalizado cumple la expresion. */
export const sumAccountsWhere = (period: FinancialPeriod | undefined | null, test: (normName: string) => boolean): number => {
    if (!period) return 0;
    return Object.entries(period)
        .filter(([k]) => !isTotalRow(k) && test(normalizeAccountText(k)))
        .reduce((s, [, v]) => s + safeNumber(v), 0);
};

export {
    normalizeAccountText,
    isAccountMatch,
    FINANCIAL_ACCOUNT_PATTERNS,
    safeNumber
};
