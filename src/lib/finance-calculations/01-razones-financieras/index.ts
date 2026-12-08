/**
 * ============================================================================
 * MODULO 01: RAZONES FINANCIERAS (FINANCIAL RATIOS)
 * ============================================================================
 * 
 * GUIA FACIL Y GLOSARIO DE ABREVIATURAS PARA PRINCIPIANTES:
 * 
 * 1. RAZONES DE LIQUIDEZ (Capacidad de pago de la empresa a corto plazo):
 * - RC (Razon Circulante o Corriente):
 *   Indica cuantos pesos tiene la empresa en bienes faciles de convertir en dinero
 *   por cada peso que debe pagar en el corto plazo (menos de un anio).
 *   Formula: Activo Circulante / Pasivo Circulante
 * - PA (Prueba Acida):
 *   Es una prueba mas estricta que la anterior. Quita los inventarios porque no se
 *   pueden convertir en dinero de inmediato.
 *   Formula: (Activo Circulante - Inventarios) / Pasivo Circulante
 * - CTN (Capital de Trabajo Neto):
 *   El dinero sobrante para operar el dia a dia despues de cubrir las deudas inmediatas.
 *   Formula: Activo Circulante - Pasivo Circulante
 * 
 * 2. RAZONES DE ENDEUDAMIENTO Y SOLVENCIA (Que tan endeudada esta la empresa):
 * - RE (Razon de Endeudamiento):
 *   Que porcentaje de todo lo que tiene la empresa (activos) fue financiado por prestamos o terceros.
 *   Formula: Pasivo Total / Activo Total
 * - RPC (Razon Pasivo a Capital o Estructura de Capital):
 *   Compara el dinero prestado por bancos o proveedores contra el dinero propio de los socios.
 *   Formula: Pasivo Total / Capital Contable
 * - CI (Cobertura de Intereses):
 *   Mide cuantas veces la ganancia operativa cubre los intereses del banco.
 *   Formula: Utilidad Operativa (EBIT) / Gastos Financieros
 * 
 * 3. RAZONES DE ACTIVIDAD (Eficiencia y velocidad con que se mueve el negocio):
 * - RI (Rotacion de Inventarios):
 *   Cuantas veces en el anio se vende y se renueva todo el inventario de la bodega.
 *   Formula: Costo de Ventas / Inventarios
 * - DI (Dias de Inventario):
 *   Cuantos dias tarda en promedio un producto en venderse desde que llega al almacen.
 *   Formula: 365 / Rotacion de Inventarios
 * - RCC (Rotacion de Cuentas por Cobrar):
 *   Velocidad con la que se cobra a los clientes que compraron a credito.
 *   Formula: Ventas Netas / Cuentas por Cobrar
 * - PPC (Periodo Promedio de Cobro o Dias de Cobro):
 *   Cuantos dias tardan los clientes en pagar sus facturas.
 *   Formula: 365 / Rotacion de Cuentas por Cobrar
 * - RAT (Rotacion de Activos Totales):
 *   Cuantos pesos de venta genera cada peso que la empresa invirtio en sus activos.
 *   Formula: Ventas Netas / Activos Totales
 * 
 * 4. RAZONES DE RENTABILIDAD (Que tanto gana la empresa):
 * - MB (Margen Bruto): Ganancia porcentual que queda tras pagar el costo directo del producto.
 *   Formula: Utilidad Bruta / Ventas Netas
 * - MO (Margen Operativo): Ganancia que queda tras pagar los gastos del negocio (luz, sueldos, renta).
 *   Formula: Utilidad Operativa / Ventas Netas
 * - MN (Margen Neto): Ganancia final limpia para los dueños por cada peso vendido.
 *   Formula: Utilidad Neta / Ventas Netas
 * - ROA (Return on Assets / Rendimiento sobre Activos): Ganancia neta generada por todos los activos.
 *   Formula: Utilidad Neta / Activos Totales
 * - ROE (Return on Equity / Rendimiento sobre Capital): Ganancia neta que reciben los socios por su inversion.
 *   Formula: Utilidad Neta / Capital Contable
 * - DUPONT: Desglosa el ROE multiplicando tres motores: Margen Neto * Rotacion Activos * Apalancamiento.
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
 * Resultado estructurado de las razones calculadas para un periodo.
 */
export interface PeriodRatiosResult {
    // 1. Liquidez
    razon_circulante: number | null;
    razon_corriente: number | null;
    razon_rapida: number | null;
    prueba_acida: number | null;
    capital_de_trabajo_neto: number | null;

    // 2. Actividad
    rotacion_inventarios: number | null;
    dias_inventario: number | null;
    rotacion_cuentas_por_cobrar: number | null;
    dias_cobro: number | null;
    periodo_promedio_cobro: number | null;
    rotacion_activos_totales: number | null;

    // 3. Endeudamiento
    razon_endeudamiento: number | null;
    razon_pasivo_capital: number | null;
    estructura_capital: number | null;
    cobertura_intereses: number | null;

    // 4. Rentabilidad
    margen_utilidad_bruta: number | null;
    margen_bruto: number | null;
    margen_utilidad_operativa: number | null;
    margen_operativo: number | null;
    margen_utilidad_neta: number | null;
    margen_neto: number | null;
    rentabilidad_activo_roa: number | null;
    roa: number | null;
    rentabilidad_patrimonio_roe: number | null;
    roe: number | null;

    // 5. Desglose Dupont
    dupont_margen_neta: number | null;
    dupont_rotacion_activos: number | null;
    dupont_apalancamiento: number | null;
    dupont_roe: number | null;
}

/**
 * Tabla comparativa que guarda cada razon financiera para el anio actual y el anio anterior.
 */
export type CombinedFinancialRatios = Record<string, {
    periodoActual: number | null;
    periodoAnterior: number | null;
}>;

/**
 * Que hace esta funcion:
 * Calcula todas las razones financieras de un anio a partir de su Balance General y Estado de Resultados.
 * 
 * Parametros recibidos:
 * @param bs Balance General (Muestra el efectivo, cuentas por cobrar, inventarios, deudas y capital de los socios)
 * @param is Estado de Resultados (Muestra las ventas, costos, gastos de operacion y ganancia neta)
 * @returns El conjunto de todas las razones financieras calculadas con su formula
 */
export const calculatePeriodRatios = (
    bs: FinancialPeriod,
    is: FinancialPeriod
): PeriodRatiosResult => {

    // =========================================================================
    // PASO 1. EXTRACCION DE CUENTAS CLAVE DEL BALANCE GENERAL
    // =========================================================================
    
    // Activo Circulante: Dinero en caja, bancos, clientes e inventarios (facil de mover)
    const activoCirculante = Math.abs(
        getAccountValue(bs, FINANCIAL_ACCOUNT_PATTERNS.activoCirculante) ||
        getAccountValue(is, FINANCIAL_ACCOUNT_PATTERNS.activoCirculante)
    ) || sumMatchingAccounts(bs, FINANCIAL_ACCOUNT_PATTERNS.activoCirculanteSubaccounts);

    // Activo No Circulante: Terrenos, edificios, equipo y maquinaria (inversiones a largo plazo)
    const activoNoCirculante = Math.abs(
        getAccountValue(bs, FINANCIAL_ACCOUNT_PATTERNS.activoNoCirculante) ||
        getAccountValue(is, FINANCIAL_ACCOUNT_PATTERNS.activoNoCirculante)
    ) || sumMatchingAccounts(bs, FINANCIAL_ACCOUNT_PATTERNS.activoNoCirculanteSubaccounts);

    // Inventarios: Mercancias almacenadas listas para venderse
    const inventario = Math.abs(
        getAccountValue(bs, FINANCIAL_ACCOUNT_PATTERNS.inventario) ||
        getAccountValue(is, FINANCIAL_ACCOUNT_PATTERNS.inventario) ||
        sumMatchingAccounts(bs, FINANCIAL_ACCOUNT_PATTERNS.inventario)
    );

    // Cuentas por Cobrar: Dinero que los clientes deben a la empresa por ventas a credito
    const cuentasPorCobrar = Math.abs(
        getAccountValue(bs, FINANCIAL_ACCOUNT_PATTERNS.cuentasPorCobrar) ||
        getAccountValue(is, FINANCIAL_ACCOUNT_PATTERNS.cuentasPorCobrar) ||
        sumMatchingAccounts(bs, FINANCIAL_ACCOUNT_PATTERNS.cuentasPorCobrar)
    );

    // Pasivo Circulante: Deudas que vencen en menos de un anio (proveedores, impuestos)
    const pasivoCirculante = Math.abs(
        getAccountValue(bs, FINANCIAL_ACCOUNT_PATTERNS.pasivoCirculante) ||
        getAccountValue(is, FINANCIAL_ACCOUNT_PATTERNS.pasivoCirculante)
    ) || sumMatchingAccounts(bs, FINANCIAL_ACCOUNT_PATTERNS.pasivoCirculanteSubaccounts);

    // Pasivo No Circulante: Deudas a largo plazo (hipotecas, prestamos bancarios de varios anios)
    const pasivoNoCirculante = Math.abs(
        getAccountValue(bs, FINANCIAL_ACCOUNT_PATTERNS.pasivoNoCirculante) ||
        getAccountValue(is, FINANCIAL_ACCOUNT_PATTERNS.pasivoNoCirculante)
    ) || sumMatchingAccounts(bs, FINANCIAL_ACCOUNT_PATTERNS.pasivoNoCirculanteSubaccounts);

    // Pasivo Total: La suma de todas las deudas de la empresa
    const pasivoTotal = Math.abs(
        getAccountValue(bs, FINANCIAL_ACCOUNT_PATTERNS.pasivoTotal) ||
        getAccountValue(is, FINANCIAL_ACCOUNT_PATTERNS.pasivoTotal)
    ) || (pasivoCirculante + pasivoNoCirculante);

    // Capital Contable: Dinero aportado por los socios mas las ganancias reinvertidas
    const capitalContable =
        findReportedAccount(bs, FINANCIAL_ACCOUNT_PATTERNS.capitalContable) ??
        findReportedAccount(is, FINANCIAL_ACCOUNT_PATTERNS.capitalContable) ??
        sumMatchingAccounts(bs, FINANCIAL_ACCOUNT_PATTERNS.capitalContableSubaccounts);

    // Activo Total: Todo lo que posee la empresa en total
    const reportedAssets = findReportedAccount(bs, FINANCIAL_ACCOUNT_PATTERNS.activoTotal) ??
        findReportedAccount(is, FINANCIAL_ACCOUNT_PATTERNS.activoTotal);
    const activoTotal = reportedAssets ?? ((activoCirculante + activoNoCirculante) || (pasivoTotal + capitalContable) ||
        (Object.values(bs).reduce((sum, v) => sum + (v > 0 ? v : 0), 0) / 2));

    // =========================================================================
    // PASO 2. EXTRACCION DE CUENTAS CLAVE DEL ESTADO DE RESULTADOS
    // =========================================================================

    // Ventas Netas: Total de dinero facturado por ventas en el anio
    const reportedSales = findReportedAccount(is, FINANCIAL_ACCOUNT_PATTERNS.ventas);
    const ventas = reportedSales === 0 ? 0 : Math.abs(
        getNetRevenue(is) || getAccountValue(bs, FINANCIAL_ACCOUNT_PATTERNS.ventas)
    );

    // Costo de Ventas: Cuanto le costo a la empresa comprar o fabricar lo que vendio
    let costoVentas = Math.abs(
        getAccountValue(is, FINANCIAL_ACCOUNT_PATTERNS.costoVentas) ||
        getAccountValue(bs, FINANCIAL_ACCOUNT_PATTERNS.costoVentas)
    );

    const utilidadBrutaDirecta = getAccountValue(is, FINANCIAL_ACCOUNT_PATTERNS.utilidadBruta);
    if (costoVentas === 0 && ventas > 0 && utilidadBrutaDirecta > 0 && ventas > utilidadBrutaDirecta) {
        costoVentas = ventas - utilidadBrutaDirecta;
    }

    // Utilidad Bruta: Ventas menos Costo de Ventas
    const utilidadBruta = utilidadBrutaDirecta !== 0
        ? utilidadBrutaDirecta
        : (ventas > 0 && costoVentas > 0 ? ventas - costoVentas : (ventas > 0 ? ventas : 0));

    // Gastos Operativos: Gastos del negocio (administracion, ventas, sueldos, rentas)
    const gastosOperativos = Math.abs(
        getAccountValue(is, FINANCIAL_ACCOUNT_PATTERNS.gastosOperativos) ||
        getAccountValue(bs, FINANCIAL_ACCOUNT_PATTERNS.gastosOperativos)
    ) || sumMatchingAccounts(is, FINANCIAL_ACCOUNT_PATTERNS.gastosOperativosSubaccounts);

    const utilidadOperativaDirecta = getAccountValue(is, FINANCIAL_ACCOUNT_PATTERNS.utilidadOperativa);

    // Utilidad Operativa (EBIT): Ganancia que genera la empresa estrictamente por su negocio
    const utilidadOperativa = utilidadOperativaDirecta !== 0
        ? utilidadOperativaDirecta
        : (utilidadBruta > 0 && gastosOperativos > 0 ? utilidadBruta - gastosOperativos : (utilidadBruta > 0 ? utilidadBruta : 0));

    // Gastos Financieros: Intereses pagados al banco por prestamos
    const gastosFinancieros = Math.abs(
        getAccountValue(is, FINANCIAL_ACCOUNT_PATTERNS.gastosFinancieros) ||
        sumMatchingAccounts(is, [/interes/i, /financier/i])
    );

    // Utilidad Antes de Impuestos (EBT): Utilidad Operativa menos Gastos Financieros
    const utilidadAntesImpuestos = getAccountValue(is, FINANCIAL_ACCOUNT_PATTERNS.utilidadAntesImpuestos) ||
        (utilidadOperativa !== 0 ? utilidadOperativa - gastosFinancieros : 0);

    // Utilidad Neta: Ganancia limpia que queda tras pagar costos, gastos e impuestos
    const utilidadNeta = getReportedNetIncome(is);

    // =========================================================================
    // PASO 3. APLICACION DE FORMULAS: RAZONES DE LIQUIDEZ
    // =========================================================================

    // Formula: Razon Corriente / Circulante = Activo Circulante / Pasivo Circulante
    const razon_circulante = pasivoCirculante > 0 && activoCirculante > 0 
        ? activoCirculante / pasivoCirculante 
        : null;

    // Formula: Prueba Acida = (Activo Circulante - Inventarios) / Pasivo Circulante
    const razon_rapida = pasivoCirculante > 0 && activoCirculante > 0 
        ? (activoCirculante - inventario) / pasivoCirculante 
        : null;

    // Formula: Capital de Trabajo Neto = Activo Circulante - Pasivo Circulante
    const capitalTrabajoNeto = activoCirculante > 0 || pasivoCirculante > 0 
        ? activoCirculante - pasivoCirculante 
        : null;

    // =========================================================================
    // PASO 4. APLICACION DE FORMULAS: RAZONES DE SOLVENCIA Y ENDEUDAMIENTO
    // =========================================================================

    // Formula: Razon de Endeudamiento = Pasivo Total / Activo Total
    const razon_endeudamiento = activoTotal > 0 && pasivoTotal > 0 
        ? pasivoTotal / activoTotal 
        : null;

    // Formula: Estructura de Capital = Pasivo Total / Capital Contable
    const razon_pasivo_capital = capitalContable > 0 && pasivoTotal > 0 
        ? pasivoTotal / capitalContable 
        : null;

    // Formula: Cobertura de Intereses = Utilidad de Operacion / Gastos Financieros
    const cobertura_intereses = gastosFinancieros > 0 && utilidadOperativa !== 0 
        ? utilidadOperativa / gastosFinancieros 
        : null;

    // =========================================================================
    // PASO 5. APLICACION DE FORMULAS: RAZONES DE ACTIVIDAD Y GESTION
    // =========================================================================

    const baseCosto = costoVentas > 0 ? costoVentas : (ventas > 0 ? ventas : 0);

    // Formula: Rotacion de Inventarios = Costo de Ventas / Inventarios
    const rotacion_inventarios = baseCosto > 0 && inventario > 0 
        ? baseCosto / inventario 
        : null;

    // Formula: Dias de Inventario = 365 / Rotacion de Inventarios
    const diasInventario = rotacion_inventarios && rotacion_inventarios > 0
        ? 365 / rotacion_inventarios
        : (inventario > 0 && baseCosto > 0 ? (inventario * 365) / baseCosto : null);

    // Formula: Rotacion de Cuentas por Cobrar = Ventas Netas / Cuentas por Cobrar
    const rotacion_cuentas_por_cobrar = ventas > 0 && cuentasPorCobrar > 0 
        ? ventas / cuentasPorCobrar 
        : null;

    // Formula: Dias de Cobro = 365 / Rotacion de Cuentas por Cobrar
    const dias_cobro = rotacion_cuentas_por_cobrar && rotacion_cuentas_por_cobrar > 0
        ? 365 / rotacion_cuentas_por_cobrar
        : (ventas > 0 && cuentasPorCobrar > 0 ? (cuentasPorCobrar * 365) / ventas : null);

    // Formula: Rotacion de Activos Totales = Ventas Netas / Activos Totales
    const rotacion_activos_totales = ventas > 0 && activoTotal > 0 
        ? ventas / activoTotal 
        : null;

    // =========================================================================
    // PASO 6. APLICACION DE FORMULAS: RAZONES DE RENTABILIDAD Y RETORNO
    // =========================================================================

    // Formula: Margen Bruto = Utilidad Bruta / Ventas Netas
    const margen_utilidad_bruta = ventas > 0 && utilidadBruta !== 0 
        ? utilidadBruta / ventas 
        : null;

    // Formula: Margen Operativo = Utilidad de Operacion / Ventas Netas
    const margen_utilidad_operativa = ventas > 0 && utilidadOperativa !== 0 
        ? utilidadOperativa / ventas 
        : null;

    // Formula: Margen Neto = Utilidad Neta / Ventas Netas
    const margen_utilidad_neta = ventas > 0 && utilidadNeta !== undefined
        ? utilidadNeta / ventas 
        : null;

    // Formula: ROA (Rendimiento sobre Activos) = Utilidad Neta / Activos Totales
    const rentabilidad_activo_roa = activoTotal > 0 && utilidadNeta !== undefined
        ? utilidadNeta / activoTotal 
        : null;

    // Formula: ROE (Rendimiento sobre Patrimonio) = Utilidad Neta / Capital Contable
    const rentabilidad_patrimonio_roe = capitalContable > 0 && utilidadNeta !== undefined
        ? utilidadNeta / capitalContable 
        : null;

    // =========================================================================
    // PASO 7. SISTEMA DUPONT DE 3 FACTORES
    // =========================================================================
    
    // Factor 1: Margen de Utilidad Neta
    const dupont_margen_neta = margen_utilidad_neta;

    // Factor 2: Rotacion de Activos Totales
    const dupont_rotacion_activos = rotacion_activos_totales;

    // Factor 3: Multiplicador de Apalancamiento = Activos Totales / Capital Contable
    const dupont_apalancamiento = activoTotal > 0 && capitalContable > 0 
        ? activoTotal / capitalContable 
        : null;

    // Formula Dupont: ROE = Margen Neto * Rotacion Activos * Apalancamiento
    const dupont_roe = (dupont_margen_neta !== null && dupont_rotacion_activos !== null && dupont_apalancamiento !== null)
        ? dupont_margen_neta * dupont_rotacion_activos * dupont_apalancamiento
        : rentabilidad_patrimonio_roe;

    return {
        // Liquidez
        razon_circulante,
        razon_corriente: razon_circulante,
        razon_rapida,
        prueba_acida: razon_rapida,
        capital_de_trabajo_neto: capitalTrabajoNeto,

        // Actividad
        rotacion_inventarios,
        dias_inventario: diasInventario,
        rotacion_cuentas_por_cobrar,
        dias_cobro,
        periodo_promedio_cobro: dias_cobro,
        rotacion_activos_totales,

        // Solvencia / Deuda
        razon_endeudamiento,
        razon_pasivo_capital,
        estructura_capital: razon_pasivo_capital,
        cobertura_intereses,

        // Rentabilidad
        margen_utilidad_bruta,
        margen_bruto: margen_utilidad_bruta,
        margen_utilidad_operativa,
        margen_operativo: margen_utilidad_operativa,
        margen_utilidad_neta,
        margen_neto: margen_utilidad_neta,
        rentabilidad_activo_roa,
        roa: rentabilidad_activo_roa,
        rentabilidad_patrimonio_roe,
        roe: rentabilidad_patrimonio_roe,

        // Dupont
        dupont_margen_neta,
        dupont_rotacion_activos,
        dupont_apalancamiento,
        dupont_roe,
    };
};

/**
 * Funcion principal: Calcula las razones financieras para el Periodo Actual y el Anterior.
 * 
 * @param data Contiene el Balance General y el Estado de Resultados de ambos periodos
 * @returns Comparativa con las razones financieras de ambos anios
 */
export const calculateAllRatios = (data: FinancialData): CombinedFinancialRatios => {
    const ratiosActual = calculatePeriodRatios(
        data.balanceSheet.periodoActual,
        data.incomeStatement.periodoActual
    );
    const ratiosAnterior = calculatePeriodRatios(
        data.balanceSheet.periodoAnterior,
        data.incomeStatement.periodoAnterior
    );

    const combinedRatios: CombinedFinancialRatios = {};
    for (const key of Object.keys(ratiosActual) as (keyof PeriodRatiosResult)[]) {
        combinedRatios[key] = {
            periodoActual: ratiosActual[key],
            periodoAnterior: ratiosAnterior[key]
        };
    }
    return combinedRatios;
};
