/**
 * ============================================================================
 * MODULO 02: ANALISIS VERTICAL Y HORIZONTAL (VERTICAL & HORIZONTAL ANALYSIS)
 * ============================================================================
 * 
 * GUIA SENCILLA Y GLOSARIO DE ABREVIATURAS:
 * 
 * 1. ANALISIS VERTICAL (Porcentajes de estructura):
 *    Calcula que porcentaje representa cada cuenta respecto al total.
 *    - En el Balance General: Que porcentaje representa cada activo sobre el Total Activo (100%).
 *      Formula: (Valor de la Cuenta / Total Activo) * 100
 *    - En el Estado de Resultados: Que porcentaje representa cada costo o gasto sobre las Ventas Netas (100%).
 *      Formula: (Valor del Costo o Gasto / Ventas Netas) * 100
 * 
 * 2. ANALISIS HORIZONTAL (Comparacion de un anio contra el otro):
 *    - VA (Variacion Absoluta): Diferencia en dinero entre el anio actual y el anio anterior.
 *      Formula: Valor Periodo Actual - Valor Periodo Anterior
 *    - VR (Variacion Relativa): Porcentaje de crecimiento o caida respecto al anio base.
 *      Formula: ((Valor Periodo Actual - Valor Periodo Anterior) / |Valor Periodo Anterior|) * 100
 * 
 * 3. ABREVIATURAS COMUNES:
 *    - AC: Activo Circulante (Efectivo, clientes, inventarios).
 *    - ANC: Activo No Circulante (Fijo: maquinaria, edificios, terrenos).
 *    - PC: Pasivo Circulante (Deudas a corto plazo, proveedores).
 *    - PNC: Pasivo No Circulante (Deudas a largo plazo).
 *    - CC: Capital Contable (Patrimonio de los accionistas).
 *    - EBIT: Utilidad Operativa antes de intereses e impuestos.
 *    - EBT: Utilidad antes de impuestos.
 */

import {
    getAccountValue,
    isAccountMatch,
    FINANCIAL_ACCOUNT_PATTERNS,
    safeNumber,
    getNetRevenue,
    normalizeAccountText,
    isTotalRow
} from '../shared/helpers';
import type { FinancialPeriod, FinancialData } from '../shared/types';
import { isStrongBalanceSheetAccount } from '../../finance-accounts';

/**
 * Representa un renglon calculado con sus variaciones y porcentajes.
 */
export interface AnalysisRow {
    cuenta: string;
    periodoActual: number | null;
    periodoAnterior: number | null;
    variacionAbsoluta: number | null;
    variacionRelativa: number | null;
    verticalActual: number | null;
    verticalAnterior: number | null;
    isHeader?: boolean;
    isTotal?: boolean;
    isGrandTotal?: boolean;
}

/**
 * Resultado completo del analisis para Balance General y Estado de Resultados.
 */
export interface VerticalHorizontalResult {
    balanceSheet: AnalysisRow[];
    incomeStatement: AnalysisRow[];
    totalActivoActual: number;
    totalActivoAnterior: number;
    ventasActual: number;
    ventasAnterior: number;
}

/**
 * Que hace esta funcion:
 * Calcula el porcentaje de cada cuenta (Analisis Vertical) y cuanto aumento o disminuyo
 * de un anio a otro en dinero y en porcentaje (Analisis Horizontal).
 * 
 * @param data Contiene el Balance General y el Estado de Resultados de ambos periodos
 * @returns Filas organizadas con subtotales, totales y porcentajes calculados
 */
export const calculateVerticalAndHorizontalAnalysis = (
    data: FinancialData
): VerticalHorizontalResult => {
    const bsActual = data.balanceSheet.periodoActual;
    const bsAnterior = data.balanceSheet.periodoAnterior;
    const isActual = data.incomeStatement.periodoActual;
    const isAnterior = data.incomeStatement.periodoAnterior;

    // Bases de calculo para el Balance General (Total Activo)
    const totalActivoActual = getAccountValue(bsActual, FINANCIAL_ACCOUNT_PATTERNS.activoTotal) ||
        Object.values(bsActual).reduce((sum, v) => sum + (v > 0 ? v : 0), 0) / 2;
    const totalActivoAnterior = getAccountValue(bsAnterior, FINANCIAL_ACCOUNT_PATTERNS.activoTotal) ||
        Object.values(bsAnterior).reduce((sum, v) => sum + (v > 0 ? v : 0), 0) / 2;

    const totalPasivoCapitalActual = (
        getAccountValue(bsActual, FINANCIAL_ACCOUNT_PATTERNS.pasivoTotal) +
        getAccountValue(bsActual, FINANCIAL_ACCOUNT_PATTERNS.capitalContable)
    ) || getAccountValue(bsActual, ['total_pasivo_y_capital', /total.*pasivo.*(capital|patrimonio)/i]) || totalActivoActual;

    const totalPasivoCapitalAnterior = (
        getAccountValue(bsAnterior, FINANCIAL_ACCOUNT_PATTERNS.pasivoTotal) +
        getAccountValue(bsAnterior, FINANCIAL_ACCOUNT_PATTERNS.capitalContable)
    ) || getAccountValue(bsAnterior, ['total_pasivo_y_capital', /total.*pasivo.*(capital|patrimonio)/i]) || totalActivoAnterior;

    // Bases de calculo para el Estado de Resultados (Ventas Netas)
    // (Si existe "Total ingresos" y cuadra con la utilidad bruta, esa es la base del 100%)
    const ventasActual = getNetRevenue(isActual);
    const ventasAnterior = getNetRevenue(isAnterior);

    // Funcion auxiliar que construye cada fila aplicando las formulas
    const buildRow = (
        key: string,
        actualMap: FinancialPeriod,
        anteriorMap: FinancialPeriod,
        baseActual: number,
        baseAnterior: number,
        flags: { isHeader?: boolean; isTotal?: boolean; isGrandTotal?: boolean } = {}
    ): AnalysisRow => {
        if (flags.isHeader) {
            return {
                cuenta: key,
                periodoActual: null,
                periodoAnterior: null,
                variacionAbsoluta: null,
                variacionRelativa: null,
                verticalActual: null,
                verticalAnterior: null,
                isHeader: true
            };
        }

        const hasActual = Object.prototype.hasOwnProperty.call(actualMap, key);
        const hasAnterior = Object.prototype.hasOwnProperty.call(anteriorMap, key);

        const valActual = hasActual ? safeNumber(actualMap[key]) : null;
        const valAnterior = hasAnterior ? safeNumber(anteriorMap[key]) : null;

        // Formula: Variacion Absoluta = Saldo Actual - Saldo Anterior
        let variacionAbsoluta: number | null = null;
        if (valActual !== null && valAnterior !== null) {
            variacionAbsoluta = valActual - valAnterior;
        } else if (valActual !== null) {
            variacionAbsoluta = valActual;
        } else if (valAnterior !== null) {
            variacionAbsoluta = -valAnterior;
        }

        // Formula: Variacion Relativa (%) = ((Actual - Anterior) / |Anterior|) * 100
        let variacionRelativa: number | null = null;
        if (valAnterior !== null && valAnterior !== 0 && valActual !== null) {
            variacionRelativa = ((valActual - valAnterior) / Math.abs(valAnterior)) * 100;
        } else if (valAnterior === 0 && valActual !== null && valActual !== 0) {
            variacionRelativa = valActual > 0 ? 100 : -100;
        }

        // Formula: Analisis Vertical (%) = (Valor de la Cuenta / Base Total) * 100
        const verticalActual = (valActual !== null && baseActual > 0) ? (valActual / baseActual) * 100 : null;
        const verticalAnterior = (valAnterior !== null && baseAnterior > 0) ? (valAnterior / baseAnterior) * 100 : null;

        return {
            cuenta: key,
            periodoActual: valActual,
            periodoAnterior: valAnterior,
            variacionAbsoluta,
            variacionRelativa,
            verticalActual,
            verticalAnterior,
            ...flags
        };
    };

    // Identifica cuentas del balance
    const isExplicitBalanceAccount = (k: string): boolean => {
        // Cuentas inequivocas de balance (ej. "Activos por impuestos diferidos", "Impuestos por recuperar")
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
            ...FINANCIAL_ACCOUNT_PATTERNS.activoCirculante,
            ...FINANCIAL_ACCOUNT_PATTERNS.activoCirculanteSubaccounts,
            ...FINANCIAL_ACCOUNT_PATTERNS.activoNoCirculante,
            ...FINANCIAL_ACCOUNT_PATTERNS.activoNoCirculanteSubaccounts,
            ...FINANCIAL_ACCOUNT_PATTERNS.activoTotal,
            ...FINANCIAL_ACCOUNT_PATTERNS.pasivoCirculante,
            ...FINANCIAL_ACCOUNT_PATTERNS.pasivoCirculanteSubaccounts,
            ...FINANCIAL_ACCOUNT_PATTERNS.pasivoNoCirculante,
            ...FINANCIAL_ACCOUNT_PATTERNS.pasivoNoCirculanteSubaccounts,
            ...FINANCIAL_ACCOUNT_PATTERNS.pasivoTotal,
            ...FINANCIAL_ACCOUNT_PATTERNS.capitalContable,
            ...FINANCIAL_ACCOUNT_PATTERNS.capitalContableSubaccounts,
            /inventar/i, /mercanc/i, /almacen/i, /existenc/i,
            /caja/i, /banco/i, /efectivo/i, /cliente/i, /deudor/i, /anticip/i,
            /propiedad/i, /planta/i, /equipo/i, /terreno/i, /edificio/i, /maquinaria/i,
            /proveedor/i, /acreedor/i, /impuesto.*pagar/i, /prestamo/i, /hipoteca/i,
            /capital.*social/i, /utilidad.*retenida/i, /utilidad.*acumulada/i,
            /activo/i, /pasivo/i, /patrimonio/i, /capital/i, /cuenta.*cobrar/i, /cuenta.*pagar/i
        ]) && !isAccountMatch(k, [
            /costo.*venta/i, /utilidad.*bruta/i, /utilidad.*oper/i, /utilidad.*neta/i,
            /impuesto.*renta/i, /^isr$/i, /ebit/i, /ebt/i, /ventas.*neta/i, /^ventas$/i
        ]);
    };

    // Identifica cuentas del estado de resultados
    const isIncomeKey = (k: string): boolean =>
        !isExplicitBalanceAccount(k) &&
        isAccountMatch(k, [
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
            /venta/i, /costo/i, /gasto/i, /ebit/i, /ebt/i, /impuesto.*renta/i, /isr/i
        ]);

    // Separa cuentas en mapas limpios
    const cleanBsActual: FinancialPeriod = {};
    const cleanBsAnterior: FinancialPeriod = {};
    const cleanIsActual: FinancialPeriod = {};
    const cleanIsAnterior: FinancialPeriod = {};

    for (const [k, v] of Object.entries(bsActual)) {
        if (isIncomeKey(k)) cleanIsActual[k] = v;
        else cleanBsActual[k] = v;
    }
    for (const [k, v] of Object.entries(bsAnterior)) {
        if (isIncomeKey(k)) cleanIsAnterior[k] = v;
        else cleanBsAnterior[k] = v;
    }

    for (const [k, v] of Object.entries(isActual)) {
        if (isExplicitBalanceAccount(k)) cleanBsActual[k] = v;
        else cleanIsActual[k] = v;
    }
    for (const [k, v] of Object.entries(isAnterior)) {
        if (isExplicitBalanceAccount(k)) cleanBsAnterior[k] = v;
        else cleanIsAnterior[k] = v;
    }

    // Ordenamiento estandar para estados financieros
    const getAccountOrderRank = (k: string, isIncome: boolean): number => {
        if (!isIncome) {
            // Activo Circulante
            if (isAccountMatch(k, [/caja|banco|efectivo/i])) return 10;
            if (isAccountMatch(k, [/cuenta.*cobrar|cliente|deudor/i]) && !isAccountMatch(k, [/incobrable/i])) return 20;
            if (isAccountMatch(k, [/incobrable/i])) return 30;
            if (isAccountMatch(k, [/inventar|mercanc|almacen|existenc/i])) return 40;
            if (isAccountMatch(k, [/anticip|pago.*anticipado/i])) return 50;

            // Activo No Circulante (Fijo)
            if (isAccountMatch(k, [/terreno/i])) return 110;
            if (isAccountMatch(k, [/edificio|equipo|maquinaria|planta|inmueble/i])) return 120;
            if (isAccountMatch(k, [/depreciaci/i])) return 130;
            if (isAccountMatch(k, [/intangible|patente/i])) return 140;

            // Pasivo Circulante
            if (isAccountMatch(k, [/cuenta.*pagar|proveedor/i])) return 210;
            if (isAccountMatch(k, [/documento.*pagar/i])) return 220;
            if (isAccountMatch(k, [/impuesto.*pagar|isr.*pagar/i])) return 230;
            if (isAccountMatch(k, [/sueldo.*pagar|acreedor/i])) return 240;

            // Pasivo Largo Plazo
            if (isAccountMatch(k, [/prestamo|largo.*plazo|deuda.*lp/i])) return 310;
            if (isAccountMatch(k, [/hipoteca|bonos/i])) return 320;

            // Capital Contable
            if (isAccountMatch(k, [/capital.*social|accion/i])) return 410;
            if (isAccountMatch(k, [/utilidad.*retenida|utilidad.*acumulada/i])) return 420;
            if (isAccountMatch(k, [/resultado.*ejercicio|utilidad.*ejercicio/i])) return 430;

            return 500;
        } else {
            // Estado de Resultados
            if (isAccountMatch(k, [/venta.*neta|ingreso.*venta|^ventas$/i])) return 10;
            if (isAccountMatch(k, [/costo.*venta|costo.*vendid/i])) return 20;
            if (isAccountMatch(k, [/utilidad.*bruta/i])) return 30;
            if (isAccountMatch(k, [/gasto.*vent/i])) return 40;
            if (isAccountMatch(k, [/gasto.*admin/i])) return 50;
            if (isAccountMatch(k, [/depreciaci|amortizaci/i])) return 60;
            if (isAccountMatch(k, [/gasto.*operaci/i])) return 70;
            if (isAccountMatch(k, [/utilidad.*operaci|ebit/i])) return 80;
            if (isAccountMatch(k, [/gasto.*financier|interes/i])) return 90;
            if (isAccountMatch(k, [/utilidad.*antes.*impuesto|ebt/i])) return 100;
            if (isAccountMatch(k, [/impuesto.*renta|isr/i])) return 110;
            if (isAccountMatch(k, [/utilidad.*neta/i])) return 120;
            return 200;
        }
    };

    // Estructuracion del Balance General
    // Renglones sin montos en ambos periodos son titulos de seccion ("Activos corrientes",
    // "Pasivo no corriente"): no se muestran como cuentas.
    const hasAmounts = (k: string, a: FinancialPeriod, b: FinancialPeriod) =>
        safeNumber(a[k]) !== 0 || safeNumber(b[k]) !== 0;

    const categorizeBalanceSheet = (): AnalysisRow[] => {
        const allKeys = Array.from(new Set([...Object.keys(cleanBsActual), ...Object.keys(cleanBsAnterior)]))
            .filter(k => hasAmounts(k, cleanBsActual, cleanBsAnterior));
        const rows: AnalysisRow[] = [];

        const isActivoCirc = (k: string) => isAccountMatch(k, [
            ...FINANCIAL_ACCOUNT_PATTERNS.activoCirculanteSubaccounts,
            /caja|banco|efectivo|cliente|cuenta.*cobrar|inventario|mercanc|anticip|corriente|circulante|almacen|existenc/i
        ]) && !isAccountMatch(k, [/no_corriente|no_circulante|fijo|largo_plazo|total/i]);

        const isActivoFijo = (k: string) => isAccountMatch(k, [
            ...FINANCIAL_ACCOUNT_PATTERNS.activoNoCirculanteSubaccounts,
            /fijo|propiedad|planta|equipo|inmueble|terreno|edificio|maquinaria|intangible|depreciaci|no_corriente|no_circulante/i
        ]) && !isAccountMatch(k, [/total/i]);

        const isPasivoCirc = (k: string) => isAccountMatch(k, [
            ...FINANCIAL_ACCOUNT_PATTERNS.pasivoCirculanteSubaccounts,
            /proveedor|cuenta.*pagar|documento.*pagar|acreedor|impuesto.*pagar|isr.*pagar|corto.*plazo/i
        ]) && !isAccountMatch(k, [/largo_plazo|no_corriente|no_circulante|fijo|total/i]);

        const isPasivoLP = (k: string) => isAccountMatch(k, [
            ...FINANCIAL_ACCOUNT_PATTERNS.pasivoNoCirculanteSubaccounts,
            /largo_plazo|deuda.*lp|hipoteca|bonos|prestamo|pasivo.*(no_corriente|no_circulante|fijo)/i
        ]) && !isAccountMatch(k, [/total/i]);

        const isCapital = (k: string) => isAccountMatch(k, [
            ...FINANCIAL_ACCOUNT_PATTERNS.capitalContableSubaccounts,
            /capital|patrimonio|accion|reserva|utilidad.*retenida|utilidad.*acumulada|resultado.*ejercicio/i
        ]) && !isAccountMatch(k, [/total/i]);

        // --- Lineas de TOTAL del propio archivo (busqueda estricta, para no confundir
        //     "Total propiedad, planta y equipo" con "Total activo no corriente") ---
        const RX_TOT_AC = /^total (de )?(los )?activos? (corrientes?|circulantes?)$/;
        const RX_TOT_ANC = /^total (de )?(los )?activos? (no corrientes?|no circulantes?|fijos?|a largo plazo)$/;
        const RX_TOT_A = /^total (de |del )?activos?$/;
        const RX_TOT_PC = /^total (de )?(los )?pasivos? (corrientes?|circulantes?|a corto plazo)$/;
        const RX_TOT_PNC = /^total (de )?(los )?pasivos? (no corrientes?|no circulantes?|a largo plazo|fijos?)$/;
        const RX_TOT_P = /^total (de |del )?pasivos?$/;
        const RX_TOT_CAP = /^total (de |del )?(patrimonio|capital contable|capital)( neto| contable)?$/;
        const RX_TOT_PYC = /^total (de )?(pasivos?|pasivo) y (patrimonio|capital)/;

        const findTotal = (map: FinancialPeriod, rx: RegExp): number | null => {
            for (const [k, v] of Object.entries(map)) {
                if (rx.test(normalizeAccountText(k)) && safeNumber(v) !== 0) return safeNumber(v);
            }
            return null;
        };

        // --- Asignacion de cuentas a secciones ---
        // Preferencia: usar el ORDEN del archivo delimitado por sus lineas de total
        // (todo lo que esta antes de "Total activos corrientes" es activo corriente, etc.).
        // Si el archivo no trae esas lineas, se clasifica por nombre de cuenta.
        const orderedKeys = Array.from(new Set([...Object.keys(cleanBsActual), ...Object.keys(cleanBsAnterior)]));
        const sectionByOrder = (): Record<string, 'AC' | 'ANC' | 'PC' | 'PNC' | 'CAP'> | null => {
            const norm = orderedKeys.map(k => normalizeAccountText(k));
            const idx = (rx: RegExp) => norm.findIndex(n => rx.test(n));
            const iAC = idx(RX_TOT_AC), iA = idx(RX_TOT_A), iPC = idx(RX_TOT_PC);
            const iPNC = idx(RX_TOT_PNC), iP = idx(RX_TOT_P);
            const iEndPas = iPNC >= 0 ? iPNC : iP;
            if (iAC < 0 || iA < 0 || iPC < 0 || iEndPas < 0) return null;
            if (!(iAC < iA && iA < iPC && iPC < iEndPas)) return null;

            const map: Record<string, 'AC' | 'ANC' | 'PC' | 'PNC' | 'CAP'> = {};
            orderedKeys.forEach((k, i) => {
                if (isTotalRow(k) || !hasAmounts(k, cleanBsActual, cleanBsAnterior)) return;
                map[k] = i < iAC ? 'AC' : i < iA ? 'ANC' : i < iPC ? 'PC' : i < iEndPas ? 'PNC' : 'CAP';
            });
            return map;
        };
        const sections = sectionByOrder();

        let keysActivoCirc: string[];
        let keysActivoFijo: string[];
        let otherActivos: string[] = [];
        let keysPasivoCirc: string[];
        let keysPasivoLP: string[];
        let otherPasivos: string[] = [];
        let keysCapital: string[];

        if (sections) {
            const pick = (s: string) => allKeys.filter(k => sections[k] === s);
            keysActivoCirc = pick('AC');
            keysActivoFijo = pick('ANC');
            keysPasivoCirc = pick('PC');
            keysPasivoLP = pick('PNC');
            keysCapital = pick('CAP');
        } else {
            keysActivoCirc = allKeys.filter(k => isActivoCirc(k));
            keysActivoFijo = allKeys.filter(k => isActivoFijo(k) && !keysActivoCirc.includes(k));
            otherActivos = allKeys.filter(k => isAccountMatch(k, [/activo/i]) && !keysActivoCirc.includes(k) && !keysActivoFijo.includes(k) && !isAccountMatch(k, [/total|pasivo/i]));

            keysPasivoCirc = allKeys.filter(k => isPasivoCirc(k) && !keysActivoCirc.includes(k) && !keysActivoFijo.includes(k));
            keysPasivoLP = allKeys.filter(k => isPasivoLP(k) && !keysPasivoCirc.includes(k) && !keysActivoCirc.includes(k) && !keysActivoFijo.includes(k));
            otherPasivos = allKeys.filter(k => isAccountMatch(k, [/pasivo/i]) && !keysPasivoCirc.includes(k) && !keysPasivoLP.includes(k) && !isAccountMatch(k, [/total/i]));

            keysCapital = allKeys.filter(k => isCapital(k) && !keysPasivoCirc.includes(k) && !keysPasivoLP.includes(k) && !keysActivoCirc.includes(k) && !keysActivoFijo.includes(k));

            // Sin orden confiable del archivo: ordenamiento estandar contable
            const byRank = (a: string, b: string) => getAccountOrderRank(a, false) - getAccountOrderRank(b, false);
            keysActivoCirc.sort(byRank);
            keysActivoFijo.sort(byRank);
            keysPasivoCirc.sort(byRank);
            keysPasivoLP.sort(byRank);
            keysCapital.sort(byRank);
        }

        const sumKeys = (keys: string[], map: FinancialPeriod) => keys.reduce((s, k) => s + safeNumber(map[k]), 0);

        // --- Subtotales: linea del archivo -> diferencia contra el total -> suma de cuentas ---
        const totActCircActual = findTotal(cleanBsActual, RX_TOT_AC) ?? sumKeys(keysActivoCirc, cleanBsActual);
        const totActCircAnterior = findTotal(cleanBsAnterior, RX_TOT_AC) ?? sumKeys(keysActivoCirc, cleanBsAnterior);

        const totActivoRepActual = findTotal(cleanBsActual, RX_TOT_A);
        const totActivoRepAnterior = findTotal(cleanBsAnterior, RX_TOT_A);

        const totActNoCircActual = findTotal(cleanBsActual, RX_TOT_ANC)
            ?? (totActivoRepActual !== null ? totActivoRepActual - totActCircActual : sumKeys([...keysActivoFijo, ...otherActivos], cleanBsActual));
        const totActNoCircAnterior = findTotal(cleanBsAnterior, RX_TOT_ANC)
            ?? (totActivoRepAnterior !== null ? totActivoRepAnterior - totActCircAnterior : sumKeys([...keysActivoFijo, ...otherActivos], cleanBsAnterior));

        const calculatedActivoActual = totActivoRepActual ?? ((totActCircActual + totActNoCircActual) || totalActivoActual || totalPasivoCapitalActual);
        const calculatedActivoAnterior = totActivoRepAnterior ?? ((totActCircAnterior + totActNoCircAnterior) || totalActivoAnterior || totalPasivoCapitalAnterior);

        const totPasCircActual = findTotal(cleanBsActual, RX_TOT_PC) ?? sumKeys(keysPasivoCirc, cleanBsActual);
        const totPasCircAnterior = findTotal(cleanBsAnterior, RX_TOT_PC) ?? sumKeys(keysPasivoCirc, cleanBsAnterior);

        const totPasRepActual = findTotal(cleanBsActual, RX_TOT_P);
        const totPasRepAnterior = findTotal(cleanBsAnterior, RX_TOT_P);

        const totPasLPActual = findTotal(cleanBsActual, RX_TOT_PNC)
            ?? (totPasRepActual !== null ? totPasRepActual - totPasCircActual : sumKeys([...keysPasivoLP, ...otherPasivos], cleanBsActual));
        const totPasLPAnterior = findTotal(cleanBsAnterior, RX_TOT_PNC)
            ?? (totPasRepAnterior !== null ? totPasRepAnterior - totPasCircAnterior : sumKeys([...keysPasivoLP, ...otherPasivos], cleanBsAnterior));

        const totPasActual = totPasRepActual ?? (totPasCircActual + totPasLPActual);
        const totPasAnterior = totPasRepAnterior ?? (totPasCircAnterior + totPasLPAnterior);

        const totCapActual = findTotal(cleanBsActual, RX_TOT_CAP) ?? sumKeys(keysCapital, cleanBsActual);
        const totCapAnterior = findTotal(cleanBsAnterior, RX_TOT_CAP) ?? sumKeys(keysCapital, cleanBsAnterior);

        // Total Pasivo + Capital REAL (no se copia el activo: si no cuadra, debe verse)
        const totPyCActual = findTotal(cleanBsActual, RX_TOT_PYC) ?? (totPasActual + totCapActual);
        const totPyCAnterior = findTotal(cleanBsAnterior, RX_TOT_PYC) ?? (totPasAnterior + totCapAnterior);

        const balanceBaseActual = calculatedActivoActual;
        const balanceBaseAnterior = calculatedActivoAnterior;

        // 1. Activos Circulantes
        keysActivoCirc.forEach(k => rows.push(buildRow(k, cleanBsActual, cleanBsAnterior, balanceBaseActual, balanceBaseAnterior)));

        // Subtotal Activo Circulante
        rows.push({
            cuenta: 'total_activo_circulante',
            periodoActual: totActCircActual,
            periodoAnterior: totActCircAnterior,
            variacionAbsoluta: totActCircActual - totActCircAnterior,
            variacionRelativa: totActCircAnterior !== 0 ? ((totActCircActual - totActCircAnterior) / Math.abs(totActCircAnterior)) * 100 : null,
            verticalActual: balanceBaseActual > 0 ? (totActCircActual / balanceBaseActual) * 100 : null,
            verticalAnterior: balanceBaseAnterior > 0 ? (totActCircAnterior / balanceBaseAnterior) * 100 : null,
            isTotal: true
        });

        // 2. Activos No Circulantes (Fijos)
        [...keysActivoFijo, ...otherActivos].forEach(k => rows.push(buildRow(k, cleanBsActual, cleanBsAnterior, balanceBaseActual, balanceBaseAnterior)));

        // Subtotal Activo No Circulante
        rows.push({
            cuenta: 'total_activo_no_circulante',
            periodoActual: totActNoCircActual,
            periodoAnterior: totActNoCircAnterior,
            variacionAbsoluta: totActNoCircActual - totActNoCircAnterior,
            variacionRelativa: totActNoCircAnterior !== 0 ? ((totActNoCircActual - totActNoCircAnterior) / Math.abs(totActNoCircAnterior)) * 100 : null,
            verticalActual: balanceBaseActual > 0 ? (totActNoCircActual / balanceBaseActual) * 100 : null,
            verticalAnterior: balanceBaseAnterior > 0 ? (totActNoCircAnterior / balanceBaseAnterior) * 100 : null,
            isTotal: true
        });

        // Gran Total Activo (100%)
        rows.push({
            cuenta: 'total_activo',
            periodoActual: balanceBaseActual,
            periodoAnterior: balanceBaseAnterior,
            variacionAbsoluta: balanceBaseActual - balanceBaseAnterior,
            variacionRelativa: balanceBaseAnterior !== 0 ? ((balanceBaseActual - balanceBaseAnterior) / Math.abs(balanceBaseAnterior)) * 100 : null,
            verticalActual: 100,
            verticalAnterior: 100,
            isGrandTotal: true
        });

        // 3. Pasivos Circulantes
        keysPasivoCirc.forEach(k => rows.push(buildRow(k, cleanBsActual, cleanBsAnterior, balanceBaseActual, balanceBaseAnterior)));

        // Subtotal Pasivo Circulante
        rows.push({
            cuenta: 'total_pasivo_circulante',
            periodoActual: totPasCircActual,
            periodoAnterior: totPasCircAnterior,
            variacionAbsoluta: totPasCircActual - totPasCircAnterior,
            variacionRelativa: totPasCircAnterior !== 0 ? ((totPasCircActual - totPasCircAnterior) / Math.abs(totPasCircAnterior)) * 100 : null,
            verticalActual: balanceBaseActual > 0 ? (totPasCircActual / balanceBaseActual) * 100 : null,
            verticalAnterior: balanceBaseAnterior > 0 ? (totPasCircAnterior / balanceBaseAnterior) * 100 : null,
            isTotal: true
        });

        // 4. Pasivos Largo Plazo
        [...keysPasivoLP, ...otherPasivos].forEach(k => rows.push(buildRow(k, cleanBsActual, cleanBsAnterior, balanceBaseActual, balanceBaseAnterior)));

        // Subtotal Pasivo No Circulante
        rows.push({
            cuenta: 'total_pasivo_no_circulante',
            periodoActual: totPasLPActual,
            periodoAnterior: totPasLPAnterior,
            variacionAbsoluta: totPasLPActual - totPasLPAnterior,
            variacionRelativa: totPasLPAnterior !== 0 ? ((totPasLPActual - totPasLPAnterior) / Math.abs(totPasLPAnterior)) * 100 : null,
            verticalActual: balanceBaseActual > 0 ? (totPasLPActual / balanceBaseActual) * 100 : null,
            verticalAnterior: balanceBaseAnterior > 0 ? (totPasLPAnterior / balanceBaseAnterior) * 100 : null,
            isTotal: true
        });

        // Subtotal Pasivo Total
        rows.push({
            cuenta: 'total_pasivo',
            periodoActual: totPasActual,
            periodoAnterior: totPasAnterior,
            variacionAbsoluta: totPasActual - totPasAnterior,
            variacionRelativa: totPasAnterior !== 0 ? ((totPasActual - totPasAnterior) / Math.abs(totPasAnterior)) * 100 : null,
            verticalActual: balanceBaseActual > 0 ? (totPasActual / balanceBaseActual) * 100 : null,
            verticalAnterior: balanceBaseAnterior > 0 ? (totPasAnterior / balanceBaseAnterior) * 100 : null,
            isTotal: true
        });

        // 5. Capital Contable
        keysCapital.forEach(k => rows.push(buildRow(k, cleanBsActual, cleanBsAnterior, balanceBaseActual, balanceBaseAnterior)));

        // Subtotal Capital Contable
        rows.push({
            cuenta: 'total_capital_contable',
            periodoActual: totCapActual,
            periodoAnterior: totCapAnterior,
            variacionAbsoluta: totCapActual - totCapAnterior,
            variacionRelativa: totCapAnterior !== 0 ? ((totCapActual - totCapAnterior) / Math.abs(totCapAnterior)) * 100 : null,
            verticalActual: balanceBaseActual > 0 ? (totCapActual / balanceBaseActual) * 100 : null,
            verticalAnterior: balanceBaseAnterior > 0 ? (totCapAnterior / balanceBaseAnterior) * 100 : null,
            isTotal: true
        });

        // Gran Total Pasivo y Capital (100%)
        rows.push({
            cuenta: 'total_pasivo_y_capital',
            periodoActual: totPyCActual,
            periodoAnterior: totPyCAnterior,
            variacionAbsoluta: totPyCActual - totPyCAnterior,
            variacionRelativa: totPyCAnterior !== 0 ? ((totPyCActual - totPyCAnterior) / Math.abs(totPyCAnterior)) * 100 : null,
            verticalActual: balanceBaseActual > 0 ? (totPyCActual / balanceBaseActual) * 100 : null,
            verticalAnterior: balanceBaseAnterior > 0 ? (totPyCAnterior / balanceBaseAnterior) * 100 : null,
            isGrandTotal: true
        });

        return rows;
    };

    // Estructuracion del Estado de Resultados
    const categorizeIncomeStatement = (): AnalysisRow[] => {
        const allKeys = Array.from(new Set([...Object.keys(cleanIsActual), ...Object.keys(cleanIsAnterior)]))
            .filter(k => !isExplicitBalanceAccount(k))
            .filter(k => hasAmounts(k, cleanIsActual, cleanIsAnterior));

        // Si el archivo ya viene en orden contable (ventas -> costo -> ... -> utilidad neta)
        // se respeta su orden; si no, se ordena con el ranking estandar.
        const recognizedRanks = allKeys.map(k => getAccountOrderRank(k, true)).filter(r => r < 200);
        const fileIsOrdered = recognizedRanks.every((r, i) => i === 0 || r >= recognizedRanks[i - 1]);
        if (!fileIsOrdered) {
            allKeys.sort((a, b) => getAccountOrderRank(a, true) - getAccountOrderRank(b, true));
        }

        const rows: AnalysisRow[] = [];

        allKeys.forEach(k => {
            const isUtBruta = isAccountMatch(k, [/utilidad.*bruta|margen.*bruto/i]);
            const isUtOperativa = isAccountMatch(k, [/utilidad.*operaci|ebit/i]);
            const isUtAntesImp = isAccountMatch(k, [/utilidad.*antes|ebt/i]);
            const isUtNeta = isAccountMatch(k, [/utilidad.*neta|resultado.*ejercicio/i]);
            // Linea base de ingresos (la que vale 100%) y renglones "Total, ..." son subtotales.
            // "Otros ingresos", "Ingresos por arrendamiento" o "(-) Ingresos financieros" NO lo son.
            const isBaseIngresos = ventasActual > 0 && Math.abs(safeNumber(cleanIsActual[k]) - ventasActual) < 0.005;
            const isSubtotalRow = isTotalRow(k);

            let flags: { isHeader?: boolean; isTotal?: boolean; isGrandTotal?: boolean } = {};
            if (isUtNeta) flags = { isGrandTotal: true };
            else if (isUtBruta || isUtOperativa || isUtAntesImp || isBaseIngresos || isSubtotalRow) flags = { isTotal: true };

            rows.push(buildRow(k, cleanIsActual, cleanIsAnterior, ventasActual, ventasAnterior, flags));
        });

        return rows;
    };

    return {
        balanceSheet: categorizeBalanceSheet(),
        incomeStatement: categorizeIncomeStatement(),
        totalActivoActual,
        totalActivoAnterior,
        ventasActual,
        ventasAnterior
    };
};
