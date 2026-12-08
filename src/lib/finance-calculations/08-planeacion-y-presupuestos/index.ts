/**
 * ============================================================================
 * MODULO 08: PLANEACION Y PRESUPUESTOS (MASTER BUDGET & PLANNING)
 * ============================================================================
 * 
 * GUIA SENCILLA Y GLOSARIO DE ABREVIATURAS:
 * 
 * - QUE ES EL PRESUPUESTO MAESTRO:
 *   Es el plan financiero del proximo anio dividido en 4 trimestres (T1, T2, T3, T4).
 *   Permite anticipar cuantas ventas habra, cuanta mercancia comprar y si sobrara o faltara dinero en caja.
 * 
 * - T1, T2, T3, T4: Trimestres del anio (cada uno de 3 meses).
 * 
 * - PRESUPUESTO DE VENTAS:
 *   Calcula cuanto se va a vender y cuanto dinero entra de contado y cuanto a credito.
 * 
 * - PRESUPUESTO DE COMPRAS:
 *   Calcula cuanta mercancia hay que comprarle a los proveedores.
 *   Formula: Compras Requeridas = Costo de Ventas + Inventario Final Deseado - Inventario Inicial
 * 
 * - PRESUPUESTO DE GASTOS:
 *   Suma los gastos fijos (renta, luz) mas los variables (comisiones de venta).
 *   Formula: Total Gastos = Gastos Fijos + Gastos Variables
 * 
 * - PRESUPUESTO DE CAJA:
 *   Planifica las entradas y salidas de dinero en efectivo mes a mes.
 *   Si el saldo baja de un minimo de seguridad, calcula el Financiamiento Requerido (prestamo).
 */

import {
    getAccountValue,
    FINANCIAL_ACCOUNT_PATTERNS,
    getNetRevenue,
    getCashBalance
} from '../shared/helpers';
import type { FinancialData } from '../shared/types';

/**
 * Parametros ajustables para la simulacion presupuestaria.
 */
export interface BudgetPlanningParams {
    crecimientoVentasPct?: number; // Crecimiento esperado en ventas en porcentaje (ej. 10%)
    costoVentasPct?: number;       // Costo de ventas como porcentaje de las ventas (ej. 60%)
    gastosOperativosPct?: number;  // Gastos del negocio como porcentaje de ventas (ej. 15%)
    pctCobroContado?: number;      // Porcentaje de ventas cobradas de contado (ej. 70%)
    pctCobroCredito?: number;      // Porcentaje de ventas a credito cobradas despues (ej. 30%)
    pctPagoContado?: number;       // Porcentaje de compras pagadas de contado (ej. 60%)
    pctPagoCredito?: number;       // Porcentaje de compras a credito pagadas despues (ej. 40%)
    saldoMinimoCaja?: number;      // Dinero minimo que siempre debe haber en cuenta bancaria
}

/**
 * Resultado completo del Presupuesto Maestro por trimestre y total del anio.
 */
export interface BudgetPlanningResult {
    parametros: Required<BudgetPlanningParams>;
    presupuestoVentas: {
        periodo: string;
        ventasContado: number;
        ventasCredito: number;
        ventasTotales: number;
    }[];
    presupuestoCompras: {
        periodo: string;
        costoVentas: number;
        inventarioFinalDeseado: number;
        inventarioInicial: number;
        comprasRequeridas: number;
    }[];
    presupuestoGastos: {
        periodo: string;
        gastosFijos: number;
        gastosVariables: number;
        totalGastos: number;
    }[];
    presupuestoCaja: {
        periodo: string;
        saldoInicial: number;
        entradasEfectivo: number;
        salidasEfectivo: number;
        flujoNeto: number;
        saldoFinalSinFinanciamiento: number;
        financiamientoRequerido: number;
        saldoFinalEfectivo: number;
    }[];
    totalesAnuales: {
        ventasTotales: number;
        costoVentasTotal: number;
        comprasTotales: number;
        gastosTotales: number;
        flujoNetoTotal: number;
        saldoFinalProyectado: number;
    };
}

/**
 * Que hace esta funcion:
 * Elabora la proyeccion trimestral de ventas, compras a proveedores, gastos de operacion
 * y presupuesto de tesoreria para planear el financiamiento del proximo anio.
 * 
 * @param data Estados financieros historicos de la empresa
 * @param customParams Parametros de crecimiento y porcentajes de cobro y pago
 * @returns Tablas proyectadas para T1, T2, T3 y T4 con totales anuales
 */
export const calculateBudgetPlanning = (
    data: FinancialData,
    customParams: BudgetPlanningParams = {}
): BudgetPlanningResult => {
    const isA = data?.incomeStatement?.periodoActual || {};
    const bsA = data?.balanceSheet?.periodoActual || {};

    const ventasActual = getNetRevenue(isA) || 1000000;
    const costoActual = Math.abs(getAccountValue(isA, FINANCIAL_ACCOUNT_PATTERNS.costoVentas)) || (ventasActual * 0.6);
    const gastosActual = Math.abs(getAccountValue(isA, FINANCIAL_ACCOUNT_PATTERNS.gastosOperativos)) || (ventasActual * 0.2);
    // Saldo inicial de caja = Caja + Bancos + Equivalentes (antes solo tomaba la primera cuenta)
    const efectivoActual = Math.abs(getCashBalance(bsA)) || (ventasActual * 0.08);

    const defaultCostoPct = ventasActual > 0 ? (costoActual / ventasActual) * 100 : 60;
    const defaultGastosPct = ventasActual > 0 ? (gastosActual / ventasActual) * 100 : 20;

    const params: Required<BudgetPlanningParams> = {
        crecimientoVentasPct: customParams.crecimientoVentasPct ?? 10,
        costoVentasPct: customParams.costoVentasPct ?? Math.round(defaultCostoPct),
        gastosOperativosPct: customParams.gastosOperativosPct ?? Math.round(defaultGastosPct),
        pctCobroContado: customParams.pctCobroContado ?? 70,
        pctCobroCredito: customParams.pctCobroCredito ?? 30,
        pctPagoContado: customParams.pctPagoContado ?? 60,
        pctPagoCredito: customParams.pctPagoCredito ?? 40,
        saldoMinimoCaja: customParams.saldoMinimoCaja ?? Math.round(efectivoActual * 0.5),
    };

    // Formula: Ventas Anuales Proyectadas = Ventas Actuales * (1 + Crecimiento%)
    const ventasProyectadasAnuales = ventasActual * (1 + params.crecimientoVentasPct / 100);
    const quarters = ['Trimestre 1 (T1)', 'Trimestre 2 (T2)', 'Trimestre 3 (T3)', 'Trimestre 4 (T4)'];
    const quarterWeights = [0.22, 0.24, 0.26, 0.28]; // Distribucion estacional del anio

    // =========================================================================
    // 1. PRESUPUESTO DE VENTAS
    // =========================================================================
    const presupuestoVentas = quarters.map((q, idx) => {
        // Formula: Ventas del Trimestre = Ventas Anuales * Peso del Trimestre
        const vTot = Math.round(ventasProyectadasAnuales * quarterWeights[idx]);
        // Formula: Ventas al Contado = Ventas del Trimestre * % Cobro Contado
        const vCont = Math.round(vTot * (params.pctCobroContado / 100));
        // Formula: Ventas a Credito = Ventas Totales - Ventas de Contado
        const vCred = vTot - vCont;
        return {
            periodo: q,
            ventasContado: vCont,
            ventasCredito: vCred,
            ventasTotales: vTot,
        };
    });

    // =========================================================================
    // 2. PRESUPUESTO DE COMPRAS
    // =========================================================================
    const presupuestoCompras = quarters.map((q, idx) => {
        // Formula: Costo de Ventas = Ventas Totales * % Costo de Ventas
        const cVentas = Math.round(presupuestoVentas[idx].ventasTotales * (params.costoVentasPct / 100));
        // Formula: Inventario Final Deseado = 25% del Costo de Ventas
        const invFinal = Math.round(cVentas * 0.25);
        const invInicial = idx === 0
            ? Math.round(cVentas * 0.20)
            : Math.round(presupuestoVentas[idx - 1].ventasTotales * (params.costoVentasPct / 100) * 0.25);
        // Formula: Compras Requeridas = Costo de Ventas + Inventario Final Deseado - Inventario Inicial
        const comprasReq = cVentas + invFinal - invInicial;
        return {
            periodo: q,
            costoVentas: cVentas,
            inventarioFinalDeseado: invFinal,
            inventarioInicial: invInicial,
            comprasRequeridas: comprasReq,
        };
    });

    // =========================================================================
    // 3. PRESUPUESTO DE GASTOS DE OPERACION
    // =========================================================================
    // Gastos Fijos por Trimestre = (Ventas Anuales * % Gastos * 50%) / 4 trimestres
    const gastosFijosTrimestre = Math.round((ventasProyectadasAnuales * (params.gastosOperativosPct / 100) * 0.5) / 4);
    const presupuestoGastos = quarters.map((q, idx) => {
        // Formula: Gastos Variables = Ventas del Trimestre * % Gastos Variables
        const gVar = Math.round(presupuestoVentas[idx].ventasTotales * ((params.gastosOperativosPct / 100) * 0.5));
        // Formula: Total Gastos = Gastos Fijos + Gastos Variables
        return {
            periodo: q,
            gastosFijos: gastosFijosTrimestre,
            gastosVariables: gVar,
            totalGastos: gastosFijosTrimestre + gVar,
        };
    });

    // =========================================================================
    // 4. PRESUPUESTO DE CAJA / TESORERIA
    // =========================================================================
    let runningCash = efectivoActual;
    let prevCreditSales = Math.round(ventasActual * 0.25 * (params.pctCobroCredito / 100));
    let prevCreditPurchases = Math.round(costoActual * 0.25 * (params.pctPagoCredito / 100));

    const presupuestoCaja = quarters.map((q, idx) => {
        const saldoInicial = runningCash;
        // Formula: Entradas = Ventas de Contado de hoy + Cobro de ventas a credito anteriores
        const entradas = presupuestoVentas[idx].ventasContado + prevCreditSales;
        prevCreditSales = presupuestoVentas[idx].ventasCredito;

        // Formula: Salidas = Compras de Contado + Pagos a Proveedores anteriores + Gastos Operativos
        const comprasContado = Math.round(presupuestoCompras[idx].comprasRequeridas * (params.pctPagoContado / 100));
        const comprasCredito = presupuestoCompras[idx].comprasRequeridas - comprasContado;
        const salidas = comprasContado + prevCreditPurchases + presupuestoGastos[idx].totalGastos;
        prevCreditPurchases = comprasCredito;

        // Formula: Flujo Neto = Entradas - Salidas
        const flujoNeto = entradas - salidas;

        // Formula: Saldo Final sin Prestamo = Saldo Inicial + Flujo Neto
        const saldoFinalSinFin = saldoInicial + flujoNeto;

        // Formula: Financiamiento Requerido = Saldo Minimo Deseado - Saldo Final (si falta dinero)
        const deficit = saldoFinalSinFin < params.saldoMinimoCaja ? (params.saldoMinimoCaja - saldoFinalSinFin) : 0;

        // Formula: Saldo Final con Financiamiento = Saldo Final sin Prestamo + Prestamo Solicitado
        const saldoFinal = saldoFinalSinFin + deficit;

        runningCash = saldoFinal;

        return {
            periodo: q,
            saldoInicial,
            entradasEfectivo: entradas,
            salidasEfectivo: salidas,
            flujoNeto,
            saldoFinalSinFinanciamiento: saldoFinalSinFin,
            financiamientoRequerido: deficit,
            saldoFinalEfectivo: saldoFinal,
        };
    });

    return {
        parametros: params,
        presupuestoVentas,
        presupuestoCompras,
        presupuestoGastos,
        presupuestoCaja,
        totalesAnuales: {
            ventasTotales: presupuestoVentas.reduce((a, b) => a + b.ventasTotales, 0),
            costoVentasTotal: presupuestoCompras.reduce((a, b) => a + b.costoVentas, 0),
            comprasTotales: presupuestoCompras.reduce((a, b) => a + b.comprasRequeridas, 0),
            gastosTotales: presupuestoGastos.reduce((a, b) => a + b.totalGastos, 0),
            flujoNetoTotal: presupuestoCaja.reduce((a, b) => a + b.flujoNeto, 0),
            saldoFinalProyectado: runningCash,
        },
    };
};
