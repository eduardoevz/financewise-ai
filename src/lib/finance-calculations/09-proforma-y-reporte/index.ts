/**
 * ============================================================================
 * MODULO 09: ESTADOS FINANCIEROS PROFORMA Y REPORTE FER (PROFORMA STATEMENTS)
 * ============================================================================
 * 
 * GUIA SENCILLA Y GLOSARIO DE ABREVIATURAS:
 * 
 * - QUE SON LOS ESTADOS PROFORMA:
 *   Son estados financieros proyectados hacia el futuro.
 *   Simulan como se vera el Balance General y el Estado de Resultados de la empresa
 *   si las ventas aumentan a una tasa determinada (por ejemplo, 10%).
 * 
 * - METODO DEL PORCENTAJE DE VENTAS:
 *   Asume que si vendes 10% mas, tus cuentas por cobrar, inventarios y proveedores
 *   tambien creceran un 10% de forma proporcional y natural.
 * 
 * - FER / DFN (Fondos Externos Requeridos / Discrepancia Financiera Neta):
 *   Es el calculo mas importante de una proyeccion:
 *   Muestra cuanto dinero nuevo en prestamos bancarios o capital de socios
 *   se necesita conseguir para poder crecer lo planeado.
 * 
 *   FORMULA MAESTRA DEL FER:
 *   FER = Total Activos Proforma - (Total Pasivos Proforma + Total Capital Proforma)
 *   - Si FER es POSITIVO (> 0): Falta dinero. Se necesita pedir un prestamo al banco o que los socios aporten.
 *   - Si FER es NEGATIVO (< 0): Sobra dinero. La empresa genera suficiente dinero propio para financiarse sola.
 * 
 * - EBIT: Utilidad Operativa antes de intereses e impuestos.
 * - EBT: Utilidad antes de impuestos.
 * - ISR: Impuesto Sobre la Renta (estimado en 30%).
 * - UR: Utilidades Retenidas (ganancia que se queda guardada en la empresa en vez de repartirse como dividendos).
 */

import {
    getAccountValue,
    sumMatchingAccounts,
    FINANCIAL_ACCOUNT_PATTERNS,
    getNetRevenue,
    getCashBalance,
    getBalanceTotals,
    sumAccountsWhere
} from '../shared/helpers';
import type { FinancialData } from '../shared/types';

/**
 * Fila del Estado de Resultados Proforma con porcentajes sobre ventas.
 */
export interface ProformaStatementRow {
    id: string;
    concepto: string;
    anterior: number;
    actual: number;
    proforma: number;
    pctSobreVentas: number;
    isExpense?: boolean;
    isHighlight?: boolean;
    isBold?: boolean;
    isSubtotal?: boolean;
    isDoubleUnderline?: boolean;
}

/**
 * Fila del Balance General Proforma con distribucion porcentual sobre el Activo Total.
 */
export interface ProformaBalanceRow {
    id: string;
    concepto: string;
    anterior?: number | null;
    actual?: number | null;
    proforma?: number | null;
    distribucionPct?: number | null;
    isCategoryHeader?: boolean;
    isSubcategoryHeader?: boolean;
    isHighlight?: boolean;
    isBold?: boolean;
    isSubtotal?: boolean;
    isDoubleUnderline?: boolean;
}

/**
 * Resultado completo del analisis Proforma y calculo del FER.
 */
export interface ProformaResult {
    tasaCrecimientoVentas: number;
    tasaRetencionUtilidadesPct: number;
    periodoAnteriorLabel: string;
    periodoActualLabel: string;
    proyeccionLabel: string;
    estadoResultadosFilas: ProformaStatementRow[];
    balanceGeneralFilas: ProformaBalanceRow[];
    estadoResultadosProforma: {
        ventas: number;
        costoVentas: number;
        utilidadBruta: number;
        gastosOperativos: number;
        utilidadOperativa: number;
        gastosFinancieros: number;
        utilidadAntesImpuestos: number;
        impuestos: number;
        utilidadNeta: number;
        dividendos: number;
        utilidadesRetenidasProforma: number;
    };
    balanceGeneralProforma: {
        activoCirculante: number;
        activoNoCirculante: number;
        totalActivoProforma: number;
        pasivoCirculante: number;
        pasivoNoCirculante: number;
        totalPasivoProforma: number;
        capitalSocial: number;
        utilidadesRetenidasAcumuladas: number;
        totalPatrimonioProforma: number;
        totalPasivoYPatrimonio: number;
    };
    analisisFER: {
        fondosExternosRequeridos: number;
        requiereFinanciamiento: boolean;
        diagnostico: string;
        palancasRecomendadas: string[];
    };
}

/**
 * Datos del caso de estudio estandar para pruebas institucionales.
 */
export const CASE_STUDY_PROFORMA_DATA = {
    labels: {
        periodoAnterior: "Periodo Anterior (2024)",
        periodoActual: "Periodo Actual (2025)",
        proyeccion: "Proyeccion Proforma",
    },
    incomeStatement: {
        ventasAnterior: 12500000,
        ventasActual: 15000000,
        costoVentasAnterior: 7800000,
        costoVentasActual: 9000000,
        gastosVentaAnterior: 1500000,
        gastosVentaActual: 1800000,
        gastosAdminAnterior: 1200000,
        gastosAdminActual: 1400000,
        depreciacionAnterior: 300000,
        depreciacionActual: 300000,
        gastosFinancierosAnterior: 500000,
        gastosFinancierosActual: 400000,
    },
    balanceSheet: {
        efectivoAnterior: 1200000,
        efectivoActual: 1500000,
        cuentasCobrarAnterior: 2020000,
        cuentasCobrarActual: 2400000,
        inventariosAnterior: 1800000,
        inventariosActual: 2200000,
        pagosAnticipadosAnterior: 150000,
        pagosAnticipadosActual: 200000,
        activosFijosNetosAnterior: 7800000,
        activosFijosNetosActual: 7500000,
        cuentasPagarAnterior: 1600000,
        cuentasPagarActual: 1800000,
        documentosPagarAnterior: 700000,
        documentosPagarActual: 500000,
        impuestosPagarAnterior: 250000,
        impuestosPagarActual: 300000,
        prestamosLargoPlazoAnterior: 3800000,
        prestamosLargoPlazoActual: 3200000,
        capitalSocialAnterior: 5000000,
        capitalSocialActual: 5000000,
        utilidadesRetenidasAnterior: 1620000,
        utilidadesRetenidasActual: 3000000,
    }
};

/**
 * Que hace esta funcion:
 * Proyecta los Estados Financieros Proforma y calcula los Fondos Externos Requeridos (FER).
 * 
 * Parametros recibidos:
 * @param data Datos financieros cargados (o null para usar el caso de estudio)
 * @param crecimientoPct Crecimiento esperado en ventas en porcentaje (ej. 10%)
 * @param retencionPct Porcentaje de la utilidad neta que se retiene en la empresa (ej. 100%)
 * @param forceCaseStudy Si es true, usa siempre el caso de estudio de referencia
 * @returns Estados proforma proyectados y calculo de necesidades de dinero (FER)
 */
export const calculateProformaStatements = (
    data?: FinancialData | null,
    crecimientoPct: number = 10,
    retencionPct: number = 100,
    forceCaseStudy: boolean = false
): ProformaResult => {
    const isA = data?.incomeStatement?.periodoActual || {};
    const isAnt = data?.incomeStatement?.periodoAnterior || {};
    const bsA = data?.balanceSheet?.periodoActual || {};
    const bsAnt = data?.balanceSheet?.periodoAnterior || {};

    const uploadedSales = getNetRevenue(isA);
    const useUploadedData = !forceCaseStudy && uploadedSales > 0;

    // Factor de crecimiento: Si crecimientoPct = 10%, factor = 1.10
    const factor = 1 + (crecimientoPct / 100);

    // =========================================================================
    // 1. ESTADO DE RESULTADOS PROFORMA
    // =========================================================================
    let ventasAnt = CASE_STUDY_PROFORMA_DATA.incomeStatement.ventasAnterior;
    let ventasAct = CASE_STUDY_PROFORMA_DATA.incomeStatement.ventasActual;
    let costoAnt = CASE_STUDY_PROFORMA_DATA.incomeStatement.costoVentasAnterior;
    let costoAct = CASE_STUDY_PROFORMA_DATA.incomeStatement.costoVentasActual;
    let gVentaAnt = CASE_STUDY_PROFORMA_DATA.incomeStatement.gastosVentaAnterior;
    let gVentaAct = CASE_STUDY_PROFORMA_DATA.incomeStatement.gastosVentaActual;
    let gAdminAnt = CASE_STUDY_PROFORMA_DATA.incomeStatement.gastosAdminAnterior;
    let gAdminAct = CASE_STUDY_PROFORMA_DATA.incomeStatement.gastosAdminActual;
    let deprAnt = CASE_STUDY_PROFORMA_DATA.incomeStatement.depreciacionAnterior;
    let deprAct = CASE_STUDY_PROFORMA_DATA.incomeStatement.depreciacionActual;
    let gFinAnt = CASE_STUDY_PROFORMA_DATA.incomeStatement.gastosFinancierosAnterior;
    let gFinAct = CASE_STUDY_PROFORMA_DATA.incomeStatement.gastosFinancierosActual;

    // Partidas que solo existen con datos reales
    let otrosGOpAnt = 0;          // gastos/ingresos de operacion que no son venta, admin ni depreciacion
    let otrosGOpAct = 0;
    let tasaISRAnt = 0.30;        // caso de estudio: 30%. Con datos reales: tasa efectiva real
    let tasaISRAct = 0.30;
    let isrRealAnt: number | null = null;
    let isrRealAct: number | null = null;

    if (useUploadedData) {
        // ---- TODOS los valores salen del archivo; nada se estima con porcentajes fijos ----
        ventasAct = uploadedSales;
        ventasAnt = getNetRevenue(isAnt) || ventasAct;
        costoAct = Math.abs(getAccountValue(isA, FINANCIAL_ACCOUNT_PATTERNS.costoVentas));
        costoAnt = Math.abs(getAccountValue(isAnt, FINANCIAL_ACCOUNT_PATTERNS.costoVentas));

        const utilidadBrutaRepAct = getAccountValue(isA, FINANCIAL_ACCOUNT_PATTERNS.utilidadBruta);
        const utilidadBrutaRepAnt = getAccountValue(isAnt, FINANCIAL_ACCOUNT_PATTERNS.utilidadBruta);
        const ubAct = utilidadBrutaRepAct || (ventasAct - costoAct);
        const ubAnt = utilidadBrutaRepAnt || (ventasAnt - costoAnt);

        // Gastos de operacion: total reportado; si no existe, utilidad bruta - utilidad operativa; si no, suma de subcuentas
        const ebitRepAct = getAccountValue(isA, FINANCIAL_ACCOUNT_PATTERNS.utilidadOperativa);
        const ebitRepAnt = getAccountValue(isAnt, FINANCIAL_ACCOUNT_PATTERNS.utilidadOperativa);
        const gOpAct = Math.abs(getAccountValue(isA, FINANCIAL_ACCOUNT_PATTERNS.gastosOperativos))
            || (ebitRepAct ? ubAct - ebitRepAct : sumMatchingAccounts(isA, FINANCIAL_ACCOUNT_PATTERNS.gastosOperativosSubaccounts));
        const gOpAnt = Math.abs(getAccountValue(isAnt, FINANCIAL_ACCOUNT_PATTERNS.gastosOperativos))
            || (ebitRepAnt ? ubAnt - ebitRepAnt : sumMatchingAccounts(isAnt, FINANCIAL_ACCOUNT_PATTERNS.gastosOperativosSubaccounts));

        const gVenta = (p: Record<string, number>) => Math.abs(getAccountValue(p, ['gastos de venta', 'gastos de ventas', /gasto.*vent/i, /gasto.*comercia/i]));
        const gAdmin = (p: Record<string, number>) => Math.abs(getAccountValue(p, ['gastos de administracion', /gasto.*admin/i]));
        const gDepr = (p: Record<string, number>) => Math.abs(getAccountValue(p, ['depreciacion y amortizacion', 'depreciacion', /depreciaci/i, /amortizaci/i]));
        gVentaAct = gVenta(isA); gVentaAnt = gVenta(isAnt);
        gAdminAct = gAdmin(isA); gAdminAnt = gAdmin(isAnt);
        deprAct = gDepr(isA); deprAnt = gDepr(isAnt);
        // Lo que no esta desglosado (ej. "Otros gastos" y "(-) Otros ingresos de operacion")
        otrosGOpAct = gOpAct - (gVentaAct + gAdminAct + deprAct);
        otrosGOpAnt = gOpAnt - (gVentaAnt + gAdminAnt + deprAnt);

        // Resultado financiero NETO: EBIT - Utilidad antes de impuestos (incluye ingresos financieros)
        const ebtRepAct = getAccountValue(isA, FINANCIAL_ACCOUNT_PATTERNS.utilidadAntesImpuestos);
        const ebtRepAnt = getAccountValue(isAnt, FINANCIAL_ACCOUNT_PATTERNS.utilidadAntesImpuestos);
        const ebitCalcAct = ubAct - gOpAct;
        const ebitCalcAnt = ubAnt - gOpAnt;
        gFinAct = ebtRepAct ? ebitCalcAct - ebtRepAct : Math.abs(getAccountValue(isA, FINANCIAL_ACCOUNT_PATTERNS.gastosFinancieros));
        gFinAnt = ebtRepAnt ? ebitCalcAnt - ebtRepAnt : Math.abs(getAccountValue(isAnt, FINANCIAL_ACCOUNT_PATTERNS.gastosFinancieros));

        // Impuesto real y tasa efectiva = Impuesto / Utilidad antes de impuestos
        const impAct = Math.abs(getAccountValue(isA, FINANCIAL_ACCOUNT_PATTERNS.impuestos));
        const impAnt = Math.abs(getAccountValue(isAnt, FINANCIAL_ACCOUNT_PATTERNS.impuestos));
        const ebtAct0 = ebitCalcAct - gFinAct;
        const ebtAnt0 = ebitCalcAnt - gFinAnt;
        if (impAct > 0) { isrRealAct = impAct; if (ebtAct0 > 0) tasaISRAct = impAct / ebtAct0; }
        if (impAnt > 0) { isrRealAnt = impAnt; if (ebtAnt0 > 0) tasaISRAnt = impAnt / ebtAnt0; }
    }

    // Formula: Ventas Proforma = Ventas Actuales * (1 + Crecimiento%)
    const ventasP = Math.round(ventasAct * factor);

    // Formula: Costo de Ventas Proforma = Costo Actual * (1 + Crecimiento%)
    const costoP = Math.round(costoAct * factor);

    const utilidadBrutaAnt = ventasAnt - costoAnt;
    const utilidadBrutaAct = ventasAct - costoAct;

    // Formula: Utilidad Bruta Proforma = Ventas Proforma - Costo Proforma
    const utilidadBrutaP = ventasP - costoP;

    // Formula: Gastos Variables = Gastos Actuales * (1 + Crecimiento%)
    const gVentaP = Math.round(gVentaAct * factor);
    const gAdminP = Math.round(gAdminAct * factor);
    const deprP = deprAct; // Depreciacion fija
    const otrosGOpP = Math.round(otrosGOpAct * factor);

    const totalGastosOpAnt = gVentaAnt + gAdminAnt + deprAnt + otrosGOpAnt;
    const totalGastosOpAct = gVentaAct + gAdminAct + deprAct + otrosGOpAct;
    const totalGastosOpP = gVentaP + gAdminP + deprP + otrosGOpP;

    // Formula: Utilidad de Operacion Proforma (EBIT) = Utilidad Bruta - Gastos Operativos
    const ebitAnt = utilidadBrutaAnt - totalGastosOpAnt;
    const ebitAct = utilidadBrutaAct - totalGastosOpAct;
    const ebitP = utilidadBrutaP - totalGastosOpP;

    const gFinP = gFinAct; // Gastos financieros fijos pactados

    // Formula: Utilidad Antes de Impuestos Proforma (EBT) = EBIT - Gastos Financieros
    const ebtAnt = ebitAnt - gFinAnt;
    const ebtAct = ebitAct - gFinAct;
    const ebtP = ebitP - gFinP;

    // Formula: ISR = EBT * Tasa. Caso de estudio: 30%. Datos reales: impuesto reportado
    // en los periodos historicos y su TASA EFECTIVA para la proyeccion.
    const isrAnt = isrRealAnt ?? Math.round(ebtAnt * tasaISRAnt);
    const isrAct = isrRealAct ?? Math.round(ebtAct * tasaISRAct);
    const isrP = Math.round(Math.max(0, ebtP) * tasaISRAct);

    // Formula: Utilidad Neta Proforma = EBT - ISR
    const uNetaAnt = ebtAnt - isrAnt;
    const uNetaAct = ebtAct - isrAct;
    const uNetaP = ebtP - isrP;

    // Formula: Dividendos = Utilidad Neta * (1 - % Retencion)
    const divP = Math.round(uNetaP * (1 - (retencionPct / 100)));

    // Formula: Utilidad Retenida del Anio = Utilidad Neta - Dividendos
    const retP = uNetaP - divP;

    const estadoResultadosFilas: ProformaStatementRow[] = [
        {
            id: 'ventas',
            concepto: 'Ingresos por Ventas Netas',
            anterior: ventasAnt,
            actual: ventasAct,
            proforma: ventasP,
            pctSobreVentas: ventasP > 0 ? (ventasP / ventasP) * 100 : 100,
            isExpense: false,
        },
        {
            id: 'costo_ventas',
            concepto: 'Costo de Ventas',
            anterior: costoAnt,
            actual: costoAct,
            proforma: costoP,
            pctSobreVentas: ventasP > 0 ? -((costoP / ventasP) * 100) : -60,
            isExpense: true,
        },
        {
            id: 'utilidad_bruta',
            concepto: 'UTILIDAD BRUTA',
            anterior: utilidadBrutaAnt,
            actual: utilidadBrutaAct,
            proforma: utilidadBrutaP,
            pctSobreVentas: ventasP > 0 ? (utilidadBrutaP / ventasP) * 100 : 40,
            isHighlight: true,
            isBold: true,
        },
        {
            id: 'gastos_venta',
            concepto: 'Gastos de Venta',
            anterior: gVentaAnt,
            actual: gVentaAct,
            proforma: gVentaP,
            pctSobreVentas: ventasP > 0 ? -((gVentaP / ventasP) * 100) : -12,
            isExpense: true,
        },
        {
            id: 'gastos_admin',
            concepto: 'Gastos de Administracion',
            anterior: gAdminAnt,
            actual: gAdminAct,
            proforma: gAdminP,
            pctSobreVentas: ventasP > 0 ? -((gAdminP / ventasP) * 100) : -9.3,
            isExpense: true,
        },
        {
            id: 'depreciacion',
            concepto: 'Depreciacion y Amortizacion',
            anterior: deprAnt,
            actual: deprAct,
            proforma: deprP,
            pctSobreVentas: ventasP > 0 ? -((deprP / ventasP) * 100) : -1.8,
            isExpense: true,
        },
        ...((otrosGOpAct !== 0 || otrosGOpAnt !== 0) ? [{
            id: 'otros_gastos_operacion',
            concepto: 'Otros gastos de operacion (neto)',
            anterior: otrosGOpAnt,
            actual: otrosGOpAct,
            proforma: otrosGOpP,
            pctSobreVentas: ventasP > 0 ? -((otrosGOpP / ventasP) * 100) : 0,
            isExpense: true,
        }] : []),
        {
            id: 'total_gastos_operacion',
            concepto: 'Total Gastos de Operacion',
            anterior: totalGastosOpAnt,
            actual: totalGastosOpAct,
            proforma: totalGastosOpP,
            pctSobreVentas: ventasP > 0 ? -((totalGastosOpP / ventasP) * 100) : -23.2,
            isExpense: true,
        },
        {
            id: 'ebit',
            concepto: 'UTILIDAD DE OPERACION (EBIT)',
            anterior: ebitAnt,
            actual: ebitAct,
            proforma: ebitP,
            pctSobreVentas: ventasP > 0 ? (ebitP / ventasP) * 100 : 16.8,
            isHighlight: true,
            isBold: true,
        },
        {
            id: 'gastos_financieros',
            concepto: useUploadedData ? 'Gastos Financieros (neto de ingresos financieros)' : 'Gastos Financieros',
            anterior: gFinAnt,
            actual: gFinAct,
            proforma: gFinP,
            pctSobreVentas: ventasP > 0 ? -((gFinP / ventasP) * 100) : -2.4,
            isExpense: true,
        },
        {
            id: 'ebt',
            concepto: 'UTILIDAD ANTES DE IMPUESTOS',
            anterior: ebtAnt,
            actual: ebtAct,
            proforma: ebtP,
            pctSobreVentas: ventasP > 0 ? (ebtP / ventasP) * 100 : 14.4,
            isBold: true,
        },
        {
            id: 'isr',
            concepto: `Impuestos sobre la Renta (${(tasaISRAct * 100).toFixed(1).replace(/\.0$/, '')}%${useUploadedData ? ' tasa efectiva' : ''})`,
            anterior: isrAnt,
            actual: isrAct,
            proforma: isrP,
            pctSobreVentas: ventasP > 0 ? -((isrP / ventasP) * 100) : -4.3,
            isExpense: true,
        },
        {
            id: 'utilidad_neta',
            concepto: 'UTILIDAD NETA PROFORMA',
            anterior: uNetaAnt,
            actual: uNetaAct,
            proforma: uNetaP,
            pctSobreVentas: ventasP > 0 ? (uNetaP / ventasP) * 100 : 10.1,
            isHighlight: true,
            isBold: true,
            isDoubleUnderline: true,
        },
    ];

    // =========================================================================
    // 2. BALANCE GENERAL PROFORMA
    // =========================================================================
    let efecAnt = CASE_STUDY_PROFORMA_DATA.balanceSheet.efectivoAnterior;
    let efecAct = CASE_STUDY_PROFORMA_DATA.balanceSheet.efectivoActual;
    let cxcAnt = CASE_STUDY_PROFORMA_DATA.balanceSheet.cuentasCobrarAnterior;
    let cxcAct = CASE_STUDY_PROFORMA_DATA.balanceSheet.cuentasCobrarActual;
    let invAnt = CASE_STUDY_PROFORMA_DATA.balanceSheet.inventariosAnterior;
    let invAct = CASE_STUDY_PROFORMA_DATA.balanceSheet.inventariosActual;
    let antAnt = CASE_STUDY_PROFORMA_DATA.balanceSheet.pagosAnticipadosAnterior;
    let antAct = CASE_STUDY_PROFORMA_DATA.balanceSheet.pagosAnticipadosActual;
    let afijoAnt = CASE_STUDY_PROFORMA_DATA.balanceSheet.activosFijosNetosAnterior;
    let afijoAct = CASE_STUDY_PROFORMA_DATA.balanceSheet.activosFijosNetosActual;

    let cxpAnt = CASE_STUDY_PROFORMA_DATA.balanceSheet.cuentasPagarAnterior;
    let cxpAct = CASE_STUDY_PROFORMA_DATA.balanceSheet.cuentasPagarActual;
    let docpAnt = CASE_STUDY_PROFORMA_DATA.balanceSheet.documentosPagarAnterior;
    let docpAct = CASE_STUDY_PROFORMA_DATA.balanceSheet.documentosPagarActual;
    let isrpAnt = CASE_STUDY_PROFORMA_DATA.balanceSheet.impuestosPagarAnterior;
    let isrpAct = CASE_STUDY_PROFORMA_DATA.balanceSheet.impuestosPagarActual;
    let prestAnt = CASE_STUDY_PROFORMA_DATA.balanceSheet.prestamosLargoPlazoAnterior;
    let prestAct = CASE_STUDY_PROFORMA_DATA.balanceSheet.prestamosLargoPlazoActual;

    let capAnt = CASE_STUDY_PROFORMA_DATA.balanceSheet.capitalSocialAnterior;
    let capAct = CASE_STUDY_PROFORMA_DATA.balanceSheet.capitalSocialActual;
    let retAnt = CASE_STUDY_PROFORMA_DATA.balanceSheet.utilidadesRetenidasAnterior;
    let retAct = CASE_STUDY_PROFORMA_DATA.balanceSheet.utilidadesRetenidasActual;

    // Cuentas que solo existen con datos reales (para que el balance actual cuadre completo)
    let otroCapAnt = 0;
    let otroCapAct = 0;

    if (useUploadedData) {
        // ---- Balance REAL: cada renglon sale del archivo y los "otros" cierran contra los totales ----
        const totA = getBalanceTotals(bsA);
        const totB = getBalanceTotals(bsAnt);
        const RX_UTILIDADES = /(utilidad(es)?|resultados?) (retenidas?|acumuladas?|del ejercicio|de ejercicios anteriores)/;
        const RX_IMP_PAGAR = (n: string) => /(impuesto|isr|iva).*por pagar/.test(n) && !/largo plazo|diferid/.test(n);

        efecAct = getCashBalance(bsA);
        efecAnt = getCashBalance(bsAnt);
        cxcAct = Math.abs(getAccountValue(bsA, FINANCIAL_ACCOUNT_PATTERNS.cuentasPorCobrar));
        cxcAnt = Math.abs(getAccountValue(bsAnt, FINANCIAL_ACCOUNT_PATTERNS.cuentasPorCobrar));
        invAct = Math.abs(getAccountValue(bsA, FINANCIAL_ACCOUNT_PATTERNS.inventario));
        invAnt = Math.abs(getAccountValue(bsAnt, FINANCIAL_ACCOUNT_PATTERNS.inventario));
        // "Otros activos circulantes" = Total activo circulante - (efectivo + clientes + inventarios)
        antAct = totA.activoCirculante - (efecAct + cxcAct + invAct);
        antAnt = totB.activoCirculante - (efecAnt + cxcAnt + invAnt);
        afijoAct = totA.activoNoCirculante;
        afijoAnt = totB.activoNoCirculante;

        cxpAct = Math.abs(getAccountValue(bsA, ['proveedores', 'cuentas por pagar', 'cuentas por pagar comerciales', /proveedor/i]));
        cxpAnt = Math.abs(getAccountValue(bsAnt, ['proveedores', 'cuentas por pagar', 'cuentas por pagar comerciales', /proveedor/i]));
        isrpAct = sumAccountsWhere(bsA, RX_IMP_PAGAR);
        isrpAnt = sumAccountsWhere(bsAnt, RX_IMP_PAGAR);
        // "Otros pasivos circulantes" = Total pasivo circulante - (proveedores + impuestos por pagar)
        docpAct = totA.pasivoCirculante - (cxpAct + isrpAct);
        docpAnt = totB.pasivoCirculante - (cxpAnt + isrpAnt);
        prestAct = totA.pasivoNoCirculante;
        prestAnt = totB.pasivoNoCirculante;

        capAct = getAccountValue(bsA, ['capital social', /capital.*social/i]);
        capAnt = getAccountValue(bsAnt, ['capital social', /capital.*social/i]);
        retAct = sumAccountsWhere(bsA, n => RX_UTILIDADES.test(n));
        retAnt = sumAccountsWhere(bsAnt, n => RX_UTILIDADES.test(n));
        // Prima en emision, reservas, otros resultados integrales, etc.
        otroCapAct = totA.capitalTotal - (capAct + retAct);
        otroCapAnt = totB.capitalTotal - (capAnt + retAnt);
    }

    // Proyeccion de activos espontaneos (crecen con ventas)
    const efecP = Math.round(efecAct * factor);
    const cxcP = Math.round(cxcAct * factor);
    const invP = Math.round(invAct * factor);
    const antP = Math.round(antAct * factor);

    const totalActCircAnt = efecAnt + cxcAnt + invAnt + antAnt;
    const totalActCircAct = efecAct + cxcAct + invAct + antAct;
    const totalActCircP = efecP + cxcP + invP + antP;

    // Activo Fijo Neto = Activo Fijo Actual menos Depreciacion
    const afijoP = Math.max(0, afijoAct - deprP);

    // Formula: Total Activos Proforma = Activo Circulante + Activo Fijo
    const totalActAnt = totalActCircAnt + afijoAnt;
    const totalActAct = totalActCircAct + afijoAct;
    const totalActP = totalActCircP + afijoP;

    // Pasivos espontaneos (Proveedores crecen con ventas)
    const cxpP = Math.round(cxpAct * factor);
    const docpP = docpAct;
    // Caso de estudio: el ISR del anio queda por pagar. Datos reales: los impuestos
    // por pagar crecen con las ventas (pasivo espontaneo).
    const isrpP = useUploadedData ? Math.round(isrpAct * factor) : isrP;

    const totalPasCircAnt = cxpAnt + docpAnt + isrpAnt;
    const totalPasCircAct = cxpAct + docpAct + isrpAct;
    const totalPasCircP = cxpP + docpP + isrpP;

    const prestP = useUploadedData ? prestAct : (prestAct - 200000);

    const totalPasAnt = totalPasCircAnt + prestAnt;
    const totalPasAct = totalPasCircAct + prestAct;
    const totalPasP = totalPasCircP + prestP;

    const capP = capAct;
    // Formula: Utilidades Retenidas Acumuladas = Saldo Actual + Utilidad Retenida del Ejercicio
    const retP_acumuladas = retAct + retP;

    const otroCapP = otroCapAct; // se mantiene constante
    const totalCapAnt = capAnt + retAnt + otroCapAnt;
    const totalCapAct = capAct + retAct + otroCapAct;
    const totalCapP = capP + retP_acumuladas + otroCapP;

    const totalPasivoPatrimonioAnt = totalPasAnt + totalCapAnt;
    const totalPasivoPatrimonioAct = totalPasAct + totalCapAct;
    const totalPasivoPatrimonioP = totalPasP + totalCapP;

    // =========================================================================
    // 3. CALCULO DE FONDOS EXTERNOS REQUERIDOS (FER / DFN)
    // =========================================================================
    // Formula Maestra: FER = Total Activos Proforma - Total Pasivos y Capital Proforma
    const fer = totalActP - totalPasivoPatrimonioP;

    const balanceGeneralFilas: ProformaBalanceRow[] = [
        { id: 'h_activo', concepto: 'ACTIVO', isCategoryHeader: true },
        { id: 'h_activo_circ', concepto: 'Activo Circulante', isSubcategoryHeader: true },
        {
            id: 'efectivo',
            concepto: 'Efectivo y equivalentes de efectivo',
            anterior: efecAnt,
            actual: efecAct,
            proforma: efecP,
            distribucionPct: totalActP > 0 ? (efecP / totalActP) * 100 : 11.7,
        },
        {
            id: 'cxc',
            concepto: 'Cuentas por cobrar comerciales (neto)',
            anterior: cxcAnt,
            actual: cxcAct,
            proforma: cxcP,
            distribucionPct: totalActP > 0 ? (cxcP / totalActP) * 100 : 18.7,
        },
        {
            id: 'inventarios',
            concepto: 'Inventarios',
            anterior: invAnt,
            actual: invAct,
            proforma: invP,
            distribucionPct: totalActP > 0 ? (invP / totalActP) * 100 : 17.1,
        },
        {
            id: 'pagos_anticipados',
            concepto: useUploadedData ? 'Otros activos circulantes' : 'Pagos anticipados',
            anterior: antAnt,
            actual: antAct,
            proforma: antP,
            distribucionPct: totalActP > 0 ? (antP / totalActP) * 100 : 1.6,
        },
        {
            id: 'total_activo_circulante',
            concepto: 'Total Activo Circulante',
            anterior: totalActCircAnt,
            actual: totalActCircAct,
            proforma: totalActCircP,
            distribucionPct: totalActP > 0 ? (totalActCircP / totalActP) * 100 : 49.0,
            isBold: true,
        },
        { id: 'h_activo_nocirc', concepto: 'Activo No Circulante', isSubcategoryHeader: true },
        {
            id: 'activos_fijos_netos',
            concepto: useUploadedData ? 'Total activo no circulante (neto)' : 'Terrenos, Edificios y Equipo (neto)',
            anterior: afijoAnt,
            actual: afijoAct,
            proforma: afijoP,
            distribucionPct: totalActP > 0 ? (afijoP / totalActP) * 100 : 51.0,
        },
        {
            id: 'total_activo_proforma',
            concepto: 'TOTAL ACTIVO PROFORMA',
            anterior: totalActAnt,
            actual: totalActAct,
            proforma: totalActP,
            distribucionPct: 100.0,
            isHighlight: true,
            isBold: true,
        },
        { id: 'h_pasivo_patrimonio', concepto: 'PASIVO Y PATRIMONIO', isCategoryHeader: true },
        { id: 'h_pasivo_circ', concepto: 'Pasivo Circulante', isSubcategoryHeader: true },
        {
            id: 'cxp',
            concepto: 'Cuentas por pagar comerciales',
            anterior: cxpAnt,
            actual: cxpAct,
            proforma: cxpP,
            distribucionPct: totalActP > 0 ? (cxpP / totalActP) * 100 : 14.0,
        },
        {
            id: 'docp',
            concepto: useUploadedData ? 'Otros pasivos circulantes' : 'Documentos por pagar a corto plazo',
            anterior: docpAnt,
            actual: docpAct,
            proforma: docpP,
            distribucionPct: totalActP > 0 ? (docpP / totalActP) * 100 : 3.5,
        },
        {
            id: 'impuestos_pagar',
            concepto: 'Impuestos por pagar',
            anterior: isrpAnt,
            actual: isrpAct,
            proforma: isrpP,
            distribucionPct: totalActP > 0 ? (isrpP / totalActP) * 100 : 5.1,
        },
        {
            id: 'total_pasivo_circulante',
            concepto: 'Total Pasivo Circulante',
            anterior: totalPasCircAnt,
            actual: totalPasCircAct,
            proforma: totalPasCircP,
            distribucionPct: totalActP > 0 ? (totalPasCircP / totalActP) * 100 : 22.6,
            isBold: true,
        },
        { id: 'h_pasivo_nocirc', concepto: 'Pasivo No Circulante', isSubcategoryHeader: true },
        {
            id: 'prestamos_largo_plazo',
            concepto: useUploadedData ? 'Total pasivo no circulante' : 'Prestamos bancarios a largo plazo',
            anterior: prestAnt,
            actual: prestAct,
            proforma: prestP,
            distribucionPct: totalActP > 0 ? (prestP / totalActP) * 100 : 21.2,
        },
        {
            id: 'total_pasivo',
            concepto: 'TOTAL PASIVO',
            anterior: totalPasAnt,
            actual: totalPasAct,
            proforma: totalPasP,
            distribucionPct: totalActP > 0 ? (totalPasP / totalActP) * 100 : 43.8,
            isBold: true,
            isSubtotal: true,
        },
        { id: 'h_capital_contable', concepto: 'CAPITAL CONTABLE', isCategoryHeader: true },
        {
            id: 'capital_social',
            concepto: 'Capital social',
            anterior: capAnt,
            actual: capAct,
            proforma: capP,
            distribucionPct: totalActP > 0 ? (capP / totalActP) * 100 : 35.4,
        },
        {
            id: 'utilidades_retenidas_acumuladas',
            concepto: 'Utilidades retenidas acumuladas',
            anterior: retAnt,
            actual: retAct,
            proforma: retP_acumuladas,
            distribucionPct: totalActP > 0 ? (retP_acumuladas / totalActP) * 100 : 33.0,
        },
        ...((otroCapAct !== 0 || otroCapAnt !== 0) ? [{
            id: 'otras_cuentas_capital',
            concepto: 'Otras cuentas de capital (prima, reservas, ORI)',
            anterior: otroCapAnt,
            actual: otroCapAct,
            proforma: otroCapP,
            distribucionPct: totalActP > 0 ? (otroCapP / totalActP) * 100 : null,
        }] : []),
        {
            id: 'total_capital_contable',
            concepto: 'TOTAL CAPITAL CONTABLE',
            anterior: totalCapAnt,
            actual: totalCapAct,
            proforma: totalCapP,
            distribucionPct: totalActP > 0 ? (totalCapP / totalActP) * 100 : 68.4,
            isBold: true,
        },
        {
            id: 'total_pasivo_y_patrimonio',
            concepto: 'TOTAL PASIVO Y PATRIMONIO',
            anterior: totalPasivoPatrimonioAnt,
            actual: totalPasivoPatrimonioAct,
            proforma: totalPasivoPatrimonioP,
            distribucionPct: totalActP > 0 ? (totalPasivoPatrimonioP / totalActP) * 100 : 112.2,
            isHighlight: true,
            isBold: true,
            isDoubleUnderline: true,
        },
    ];

    return {
        tasaCrecimientoVentas: crecimientoPct,
        tasaRetencionUtilidadesPct: retencionPct,
        periodoAnteriorLabel: CASE_STUDY_PROFORMA_DATA.labels.periodoAnterior,
        periodoActualLabel: CASE_STUDY_PROFORMA_DATA.labels.periodoActual,
        proyeccionLabel: CASE_STUDY_PROFORMA_DATA.labels.proyeccion,
        // Con datos reales se ocultan los renglones de desglose que el archivo no trae
        // (ej. "Gastos de Venta" o "Depreciacion" en cero en los tres periodos).
        estadoResultadosFilas: useUploadedData
            ? estadoResultadosFilas.filter(r =>
                !['gastos_venta', 'gastos_admin', 'depreciacion'].includes(r.id) ||
                r.anterior !== 0 || r.actual !== 0 || r.proforma !== 0)
            : estadoResultadosFilas,
        balanceGeneralFilas,
        estadoResultadosProforma: {
            ventas: ventasP,
            costoVentas: costoP,
            utilidadBruta: utilidadBrutaP,
            gastosOperativos: totalGastosOpP,
            utilidadOperativa: ebitP,
            gastosFinancieros: gFinP,
            utilidadAntesImpuestos: ebtP,
            impuestos: isrP,
            utilidadNeta: uNetaP,
            dividendos: divP,
            utilidadesRetenidasProforma: retP,
        },
        balanceGeneralProforma: {
            activoCirculante: totalActCircP,
            activoNoCirculante: afijoP,
            totalActivoProforma: totalActP,
            pasivoCirculante: totalPasCircP,
            pasivoNoCirculante: prestP,
            totalPasivoProforma: totalPasP,
            capitalSocial: capP,
            utilidadesRetenidasAcumuladas: retP_acumuladas,
            totalPatrimonioProforma: totalCapP,
            totalPasivoYPatrimonio: totalPasivoPatrimonioP,
        },
        analisisFER: {
            fondosExternosRequeridos: fer,
            requiereFinanciamiento: fer > 0,
            diagnostico: fer > 0
                ? `La empresa proyecta una necesidad de financiamiento externo (FER) de $ ${Math.abs(fer).toLocaleString('es-ES')} para respaldar el crecimiento del ${crecimientoPct}%. Se requiere nueva deuda bancaria o aporte de socios.`
                : `La empresa genera un superavit de financiamiento de $ ${Math.abs(fer).toLocaleString('es-ES')} para su crecimiento del ${crecimientoPct}%. Los recursos propios cubren el 100% de la expansion sin pedir prestamos.`,
            palancasRecomendadas: fer > 0 ? [
                'Negociar mayor plazo con proveedores para elevar pasivos espontaneos.',
                'Aumentar la retencion de utilidades reduciendo el reparto de dividendos.',
                'Optimizar la rotacion de inventarios y cuentas por cobrar para liberar dinero.',
                'Evaluar linea de credito bancaria a largo plazo o aportes de capital.'
            ] : [
                'El modelo actual es autosostenible con superavit de recursos internos.',
                'La utilidad retenida acumulada ($ ' + retP_acumuladas.toLocaleString('es-ES') + ') cubre el requerimiento de activos.',
                'Se puede considerar un plan de reinversion en nuevos proyectos o prepago de deudas bancarias.'
            ]
        }
    };
};
