/**
 * ============================================================================
 * MODULO 06: ESTADO DE ORIGEN Y APLICACION DE FONDOS (EAF - SOURCES & USES)
 * ============================================================================
 * 
 * GUIA SENCILLA Y GLOSARIO DE ABREVIATURAS:
 * 
 * - QUE ES EL ESTADO DE ORIGEN Y APLICACION (EAF):
 *   Responde dos preguntas basicas:
 *   1. De donde salio el dinero en el anio? (ORIGEN o Fuentes de dinero).
 *   2. En que se gasto o invirtio ese dinero? (APLICACION o Usos de dinero).
 * 
 * - REGLAS BASICAS PARA SABER SI ES ORIGEN O APLICACION:
 * 
 *   A) EN LAS CUENTAS DE ACTIVO (Bienes de la empresa):
 *      - Si un activo SUBE (aumenta): Es APLICACION (usaste dinero para comprar mas inventario o maquinaria).
 *      - Si un activo BAJA (disminuye): Es ORIGEN (cobraste a un cliente o vendiste un activo y entro dinero).
 * 
 *   B) EN LAS CUENTAS DE PASIVO Y CAPITAL (Deudas y dinero de socios):
 *      - Si una deuda o capital SUBE: Es ORIGEN (un banco te presto dinero o un socio aporto capital).
 *      - Si una deuda o capital BAJA: Es APLICACION (usaste dinero para pagarle a un banco o liquidar deudas).
 * 
 * - REGLA DE ORO DE CUADRE:
 *   Total Origen (Entradas) = Total Aplicacion (Salidas e Inversiones)
 * 
 * - CXC: Cuentas por Cobrar a Clientes.
 * - CXP: Cuentas por Pagar a Proveedores.
 */

import {
    isAccountMatch,
    FINANCIAL_ACCOUNT_PATTERNS,
    normalizeAccountText,
    safeNumber
} from '../shared/helpers';
import { isStrongBalanceSheetAccount } from '../../finance-accounts';
import type { FinancialData } from '../shared/types';

/**
 * Representa una partida individual dentro del Estado de Origen y Aplicacion.
 */
export interface EAFItem {
    cuenta: string;
    periodoActual: number;
    periodoAnterior: number;
    cambio: number;
    origen: number;
    aplicacion: number;
    order: number;
}

/**
 * Resultado completo del Estado de Origen y Aplicacion con totales de cuadre.
 */
export interface EAFResult {
    activos: EAFItem[];
    pasivos: EAFItem[];
    capitalContable: EAFItem[];
    totalOrigen: number;
    totalAplicacion: number;
}

/**
 * Que hace esta funcion:
 * Analiza que cuentas cambiaron entre el anio anterior y el anio actual,
 * clasificando si cada variacion genero dinero (Origen) o consumio dinero (Aplicacion).
 * 
 * Parametros recibidos:
 * @param balanceSheetData Balances Generales del anio actual y anterior
 * @param incomeStatementData Estados de Resultados opcionales para complementar cuentas
 * @returns Listas ordenadas de activos, pasivos y capital contable con sus origenes y aplicaciones
 */
export const calculateEAF = (
    balanceSheetData: FinancialData['balanceSheet'],
    incomeStatementData?: FinancialData['incomeStatement']
): EAFResult => {
    if (!balanceSheetData) {
        return { activos: [], pasivos: [], capitalContable: [], totalOrigen: 0, totalAplicacion: 0 };
    }

    // Identifica cuentas patrimoniales del Balance General
    const isExplicitBalanceAccount = (k: string): boolean => {
        // Cuentas inequivocas de balance: "Impuesto sobre la renta por pagar",
        // "Activos por impuestos diferidos", "Impuestos por recuperar", "Inventario", etc.
        if (isStrongBalanceSheetAccount(k)) return true;

        if (isAccountMatch(k, [
            /^impuesto(s)?$/i,
            /impuesto.*renta/i,
            /impuestos.*renta/i,
            /impuesto.*ganancia/i,
            /^isr$/i,
            /gasto.*impuesto/i,
            /provision.*impuesto/i,
            ...FINANCIAL_ACCOUNT_PATTERNS.impuestos
        ]) && !isAccountMatch(k, [/pagar/i, /cxp/i, /por.*pagar/i])) {
            return false;
        }

        return isAccountMatch(k, [
            ...FINANCIAL_ACCOUNT_PATTERNS.efectivo,
            ...FINANCIAL_ACCOUNT_PATTERNS.cuentasPorCobrar,
            ...FINANCIAL_ACCOUNT_PATTERNS.inventario,
            ...FINANCIAL_ACCOUNT_PATTERNS.activoCirculanteSubaccounts,
            ...FINANCIAL_ACCOUNT_PATTERNS.activoNoCirculanteSubaccounts,
            ...FINANCIAL_ACCOUNT_PATTERNS.pasivoCirculanteSubaccounts,
            ...FINANCIAL_ACCOUNT_PATTERNS.pasivoNoCirculanteSubaccounts,
            ...FINANCIAL_ACCOUNT_PATTERNS.capitalContableSubaccounts,
            /caja|banco|efectivo|cliente|cobrar|cxc|deudor|inventar|mercanc|almacen|existenc|anticip|incobrable/i,
            /terreno|edificio|equipo|maquinaria|planta|propiedad|inmueble|vehiculo|transporte|computo|intangib|depreciaci.*acumulad/i,
            /proveedor|pagar|cxp|acreedor|prestamo|hipoteca|bonos|deuda|impuesto.*pagar|isr.*pagar|iva.*pagar|retencion/i,
            /capital.*social|utilidad.*retenida|utilidad.*acumulada|patrimonio/i
        ]) && !isAccountMatch(k, [
            /costo.*venta/i, /costo.*vendid/i, /utilidad.*bruta/i, /utilidad.*oper/i, /utilidad.*neta/i,
            /gasto.*oper/i, /gasto.*admin/i, /gasto.*vent/i, /depreciaci.*y.*amortizaci/i,
            /impuesto.*renta/i, /^isr$/i, /ebit/i, /ebt/i, /ingreso.*vent/i, /ventas.*neta/i, /^ventas$/i
        ]);
    };

    const bsActual: Record<string, number> = { ...(balanceSheetData.periodoActual || {}) };
    const bsAnterior: Record<string, number> = { ...(balanceSheetData.periodoAnterior || {}) };

    if (incomeStatementData) {
        const isActual = incomeStatementData.periodoActual || {};
        const isAnterior = incomeStatementData.periodoAnterior || {};
        const allIsKeys = new Set([...Object.keys(isActual), ...Object.keys(isAnterior)]);

        for (const k of allIsKeys) {
            if (isExplicitBalanceAccount(k)) {
                if (isActual[k] !== undefined && bsActual[k] === undefined) {
                    bsActual[k] = safeNumber(isActual[k]);
                }
                if (isAnterior[k] !== undefined && bsAnterior[k] === undefined) {
                    bsAnterior[k] = safeNumber(isAnterior[k]);
                }
            }
        }
    }

    const allAccounts = Array.from(new Set([
        ...Object.keys(bsActual),
        ...Object.keys(bsAnterior)
    ]));

    const activos: EAFItem[] = [];
    const pasivos: EAFItem[] = [];
    const capitalContable: EAFItem[] = [];

    // Omitir renglones de sumas o totales
    const isTotal = (key: string): boolean => {
        const norm = normalizeAccountText(key);
        return /^(total|suma)\b/i.test(norm) ||
            /\b(total|suma)$/i.test(norm) ||
            /total.*(activo|pasivo|capital|patrimonio)/i.test(norm) ||
            /suma.*(activo|pasivo|capital|patrimonio)/i.test(norm);
    };

    const isIncomeAccount = (key: string): boolean => {
        if (isExplicitBalanceAccount(key)) return false;

        return isAccountMatch(key, [
            ...FINANCIAL_ACCOUNT_PATTERNS.ventas,
            ...FINANCIAL_ACCOUNT_PATTERNS.costoVentas,
            ...FINANCIAL_ACCOUNT_PATTERNS.utilidadBruta,
            ...FINANCIAL_ACCOUNT_PATTERNS.gastosOperativos,
            ...FINANCIAL_ACCOUNT_PATTERNS.gastosOperativosSubaccounts,
            ...FINANCIAL_ACCOUNT_PATTERNS.utilidadOperativa,
            ...FINANCIAL_ACCOUNT_PATTERNS.gastosFinancieros,
            ...FINANCIAL_ACCOUNT_PATTERNS.utilidadAntesImpuestos,
            ...FINANCIAL_ACCOUNT_PATTERNS.impuestos,
            ...FINANCIAL_ACCOUNT_PATTERNS.utilidadNeta,
            /impuesto.*renta/i, /^isr$/i, /venta/i, /costo.*venta/i, /utilidad.*bruta/i, /utilidad.*oper/i, /utilidad.*neta/i,
            /ebit/i, /ebt/i, /gasto.*admin/i, /gasto.*vent/i, /gasto.*oper/i, /interes.*financ/i
        ]);
    };

    const isContraAsset = (k: string): boolean => {
        return isAccountMatch(k, [
            'estimacion cuentas incobrables',
            'estimacion para cuentas incobrables',
            'estimacion de cuentas incobrables',
            'provision cuentas incobrables',
            'depreciacion acumulada',
            'amortizacion acumulada',
            'deterioro acumulado',
            /estimaci.*(cuenta|cobrar|incobrable)/i,
            /provision.*(cuenta|cobrar|incobrable)/i,
            /depreciaci.*acumulada/i,
            /amortizaci.*acumulada/i,
            /deterioro.*acumulado/i
        ]);
    };

    const getEAFOrderRank = (k: string, classification: 'activos' | 'pasivos' | 'capitalContable'): number => {
        if (classification === 'activos') {
            if (isAccountMatch(k, [/caja|banco|efectivo/i])) return 10;
            if (isAccountMatch(k, [/cuenta.*cobrar|cliente/i]) && !isAccountMatch(k, [/incobrable/i])) return 20;
            if (isAccountMatch(k, [/incobrable/i])) return 30;
            if (isAccountMatch(k, [/inventar|mercanc|almacen|existenc/i])) return 40;
            if (isAccountMatch(k, [/anticip|pago.*anticipado/i])) return 50;
            if (isAccountMatch(k, [/terreno/i])) return 60;
            if (isAccountMatch(k, [/edificio|equipo|maquinaria|planta|inmueble/i])) return 70;
            if (isAccountMatch(k, [/intangible|patente/i])) return 80;
            return 90;
        } else if (classification === 'pasivos') {
            if (isAccountMatch(k, [/cuenta.*pagar|proveedor/i])) return 10;
            if (isAccountMatch(k, [/documento.*pagar.*(corto|cp)|documento.*pagar$/i])) return 20;
            if (isAccountMatch(k, [/impuesto.*pagar|isr.*pagar|iva.*pagar/i])) return 30;
            if (isAccountMatch(k, [/sueldo.*pagar|acreedor/i])) return 40;
            if (isAccountMatch(k, [/prestamo|largo.*plazo|deuda.*lp/i])) return 50;
            if (isAccountMatch(k, [/hipoteca|bonos/i])) return 60;
            return 70;
        } else {
            if (isAccountMatch(k, [/capital.*social|accion/i])) return 10;
            if (isAccountMatch(k, [/utilidad.*retenida|utilidad.*acumulada|reserva/i])) return 20;
            if (isAccountMatch(k, [/resultado.*ejercicio|utilidad.*ejercicio/i])) return 30;
            return 40;
        }
    };

    allAccounts.forEach(cuenta => {
        if (isTotal(cuenta)) return;
        if (isIncomeAccount(cuenta)) return;

        const rawActual = safeNumber(bsActual[cuenta]);
        const rawAnterior = safeNumber(bsAnterior[cuenta]);

        // Titulos de seccion sin montos ("Activos corrientes", "Pasivo no corriente")
        if (rawActual === 0 && rawAnterior === 0) return;

        // Clasificacion de la cuenta en Activo, Pasivo o Capital
        let classification: 'activos' | 'pasivos' | 'capitalContable' = 'activos';
        const normCuenta = normalizeAccountText(cuenta);

        // Activos explicitos primero: evita que "Impuestos por recuperar a largo plazo"
        // u "Otros activos financieros no corrientes" caigan en pasivos por la palabra "largo plazo".
        const isExplicitAsset =
            /\bactivos?\b|por cobrar|por recuperar|\ba favor\b|pagados? por anticipado/.test(normCuenta) &&
            !/\bpasivos?\b|por pagar/.test(normCuenta);

        if (isExplicitAsset) {
            classification = 'activos';
        } else if (
            isAccountMatch(cuenta, FINANCIAL_ACCOUNT_PATTERNS.pasivoCirculanteSubaccounts) ||
            isAccountMatch(cuenta, FINANCIAL_ACCOUNT_PATTERNS.pasivoNoCirculanteSubaccounts) ||
            isAccountMatch(cuenta, [/pasivo|proveedor|pagar|cxp|acreedor|deuda|prestamo|hipoteca|bonos|impuesto.*pagar|isr.*pagar/i])
        ) {
            classification = 'pasivos';
        } else if (
            isAccountMatch(cuenta, FINANCIAL_ACCOUNT_PATTERNS.capitalContableSubaccounts) ||
            isAccountMatch(cuenta, [/capital|patrimonio|utilidad.*retenida|utilidad.*acumulada|reserva|accion/i])
        ) {
            classification = 'capitalContable';
        } else if (
            isAccountMatch(cuenta, FINANCIAL_ACCOUNT_PATTERNS.activoCirculanteSubaccounts) ||
            isAccountMatch(cuenta, FINANCIAL_ACCOUNT_PATTERNS.activoNoCirculanteSubaccounts) ||
            isAccountMatch(cuenta, FINANCIAL_ACCOUNT_PATTERNS.efectivo) ||
            isAccountMatch(cuenta, FINANCIAL_ACCOUNT_PATTERNS.cuentasPorCobrar) ||
            isAccountMatch(cuenta, FINANCIAL_ACCOUNT_PATTERNS.inventario) ||
            isAccountMatch(cuenta, [/activo|caja|banco|efectivo|cliente|cobrar|deudor|inventar|mercanc|anticip|terreno|edificio|equipo/i])
        ) {
            classification = 'activos';
        } else {
            return;
        }

        let montoActual = rawActual;
        let montoAnterior = rawAnterior;

        if (classification === 'activos' && isContraAsset(cuenta)) {
            if (rawActual > 0 || rawAnterior > 0) {
                montoActual = rawActual > 0 ? -rawActual : rawActual;
                montoAnterior = rawAnterior > 0 ? -rawAnterior : rawAnterior;
            }
        }

        // Formula de cambio: Monto Actual - Monto Anterior
        const cambio = montoActual - montoAnterior;
        let origen = 0;
        let aplicacion = 0;

        // APLICACION DE LAS REGLAS DE FUENTES Y USOS:
        if (classification === 'activos') {
            // Activos:
            // Si aumento (> 0)  -> Aplicacion (usaste dinero para adquirir bienes)
            // Si disminuyo (< 0) -> Origen (vendiste o cobraste y entro dinero)
            if (cambio > 0) {
                aplicacion = cambio;
            } else if (cambio < 0) {
                origen = -cambio;
            }
        } else {
            // Pasivos y Capital:
            // Si aumento (> 0)  -> Origen (te prestaron dinero o aportaron capital)
            // Si disminuyo (< 0) -> Aplicacion (pagaste una deuda y salio dinero)
            if (cambio > 0) {
                origen = cambio;
            } else if (cambio < 0) {
                aplicacion = -cambio;
            }
        }

        const item: EAFItem = {
            cuenta,
            periodoActual: montoActual,
            periodoAnterior: montoAnterior,
            cambio,
            origen,
            aplicacion,
            order: getEAFOrderRank(cuenta, classification)
        };

        if (classification === 'activos') activos.push(item);
        else if (classification === 'pasivos') pasivos.push(item);
        else if (classification === 'capitalContable') capitalContable.push(item);
    });

    activos.sort((a, b) => a.order - b.order);
    pasivos.sort((a, b) => a.order - b.order);
    capitalContable.sort((a, b) => a.order - b.order);

    // Formula de Cuadre: Total Origenes = Total Aplicaciones
    const totalOrigen = [...activos, ...pasivos, ...capitalContable].reduce((acc, item) => acc + item.origen, 0);
    const totalAplicacion = [...activos, ...pasivos, ...capitalContable].reduce((acc, item) => acc + item.aplicacion, 0);

    return { activos, pasivos, capitalContable, totalOrigen, totalAplicacion };
};
