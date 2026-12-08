/**
 * ============================================================================
 * MODULO 07: ESTADO DE FLUJOS DE EFECTIVO (EFE - STATEMENT OF CASH FLOWS)
 * ============================================================================
 * 
 * GUIA SENCILLA Y GLOSARIO DE ABREVIATURAS:
 * 
 * - QUE ES EL ESTADO DE FLUJOS DE EFECTIVO (EFE):
 *   Muestra exactamente como entro y salio el dinero en efectivo durante el anio.
 *   Se divide en 3 actividades principales:
 *   1. Actividades de Operacion (dinero por vender productos y pagar gastos diarios).
 *   2. Actividades de Inversion (dinero para comprar o vender maquinaria, edificios o equipo).
 *   3. Actividades de Financiamiento (prestamos recibidos de bancos, pago de dividendos a socios).
 * 
 * - METODO INDIRECTO:
 *   Empieza con la Utilidad Neta del anio y le suma gastos virtuales que no sacaron dinero
 *   (como la Depreciacion) y ajusta por lo que cambio en inventarios, clientes y proveedores.
 * 
 * - METODO DIRECTO:
 *   Muestra directamente los cobros en efectivo a clientes y los pagos en efectivo a proveedores,
 *   empleados, bancos e impuestos.
 * 
 * - FORMULA BASICA DE CONCILIACION DE TESORERIA:
 *   Saldo Inicial de Efectivo + Aumento Neto de Efectivo = Saldo Final de Efectivo
 * 
 * - NIC 7 / NIF B-2: Normas contables internacionales que regulan como presentar el flujo de efectivo.
 * - CXC: Cuentas por Cobrar comerciales a clientes.
 * - CXP: Cuentas por Pagar comerciales a proveedores.
 */

import {
    getAccountValue,
    sumMatchingAccounts,
    FINANCIAL_ACCOUNT_PATTERNS,
    getNetRevenue,
    getCashBalance,
    isCashAccount,
    isTotalRow,
    isAccountMatch,
    normalizeAccountText,
    safeNumber
} from '../shared/helpers';
import { isStrongBalanceSheetAccount } from '../../finance-accounts';
import type { FinancialData } from '../shared/types';

/**
 * Representa un movimiento de efectivo dentro del estado.
 */
export interface EFEMethodActivity {
    cuenta: string;
    monto: number;
    subcategoria?: string;
}

/**
 * Resultado completo del Estado de Flujos de Efectivo.
 */
export interface EFEDetailedResult {
    metodoIndirecto: {
        operacion: EFEMethodActivity[];
        utilidadNeta: number;
        ajustesPartidasNoEfectivo: EFEMethodActivity[];
        cambiosCapitalTrabajo: EFEMethodActivity[];
        totalOperacion: number;
        inversion: EFEMethodActivity[];
        totalInversion: number;
        financiamiento: EFEMethodActivity[];
        totalFinanciamiento: number;
        aumentoNetoEfectivo: number;
        efectivoInicioPeriodo: number;
        efectivoFinalPeriodo: number;
    };
    metodoDirecto: {
        entradasOperacion: EFEMethodActivity[];
        salidasOperacion: EFEMethodActivity[];
        totalEntradasOperacion: number;
        totalSalidasOperacion: number;
        totalOperacionDirecto: number;
        inversion: EFEMethodActivity[];
        totalInversion: number;
        financiamiento: EFEMethodActivity[];
        totalFinanciamiento: number;
        aumentoNetoEfectivo: number;
        efectivoInicioPeriodo: number;
        efectivoFinalPeriodo: number;
    };
    resumen: {
        aumentoNetoEfectivo: number;
        efectivoInicioPeriodo: number;
        efectivoFinalPeriodo: number;
        variacionPorcentual: number | null;
        capacidadGeneracionOperativa: boolean;
    };
}

/**
 * Que hace esta funcion:
 * Calcula el flujo de efectivo por ambos metodos (Directo e Indirecto),
 * conciliando el dinero al inicio y al final del anio.
 * 
 * Parametros recibidos:
 * @param balanceSheet Balances Generales de ambos anios (Periodo Actual y Anterior)
 * @param incomeStatement Estados de Resultados de ambos anios
 * @returns Flujos de operacion, inversion, financiamiento y variacion neta de efectivo
 */
export const calculateEFEDetailed = (
    balanceSheet: FinancialData['balanceSheet'],
    incomeStatement: FinancialData['incomeStatement']
): EFEDetailedResult => {
    const isA = incomeStatement?.periodoActual || {};
    const isB = incomeStatement?.periodoAnterior || {};
    const bsA = balanceSheet?.periodoActual || {};
    const bsB = balanceSheet?.periodoAnterior || {};

    // 1. Cuentas del Estado de Resultados
    const ventas = getNetRevenue(isA);
    const costoVentas = Math.abs(getAccountValue(isA, FINANCIAL_ACCOUNT_PATTERNS.costoVentas));
    const gastosOperativos = Math.abs(getAccountValue(isA, FINANCIAL_ACCOUNT_PATTERNS.gastosOperativos)) ||
        sumMatchingAccounts(isA, FINANCIAL_ACCOUNT_PATTERNS.gastosOperativosSubaccounts);
    const gastosFinancieros = Math.abs(getAccountValue(isA, FINANCIAL_ACCOUNT_PATTERNS.gastosFinancieros)) ||
        sumMatchingAccounts(isA, [/interes/i, /financier/i]);
    const impuestos = Math.abs(getAccountValue(isA, FINANCIAL_ACCOUNT_PATTERNS.impuestos));
    const utilidadNeta = getAccountValue(isA, FINANCIAL_ACCOUNT_PATTERNS.utilidadNeta) ||
        (getAccountValue(isA, FINANCIAL_ACCOUNT_PATTERNS.utilidadAntesImpuestos) - impuestos) ||
        (ventas - costoVentas - gastosOperativos - gastosFinancieros - impuestos);

    // Depreciacion y amortizacion del anio: SOLO si viene en el Estado de Resultados.
    // (Antes se inventaba como 3% de las ventas cuando no existia.)
    const depreciacionIS = Math.abs(getAccountValue(isA, ['depreciacion', 'depreciacion y amortizacion', /depreciaci/i, /amortizaci/i]));

    // =========================================================================
    // CLASIFICACION DE TODAS LAS CUENTAS DEL BALANCE
    // Cada cuenta (no total) se asigna a: efectivo, operacion, inversion,
    // financiamiento, utilidades retenidas u otro resultado integral.
    // Como el balance cuadra (Activo = Pasivo + Capital), la suma de los flujos
    // es exactamente la variacion del efectivo: no hacen falta partidas de cuadre.
    // =========================================================================
    type EFEGroup = 'efectivo' | 'operacion' | 'inversion' | 'financiamiento' | 'utilidades' | 'ori' | 'ignorar';
    type Side = 'activo' | 'pasivo' | 'capital';

    const RX_INVERSION = /(propiedad|planta|equipo|maquinaria|mobiliario|terreno|edificio|inmueble|vehiculo|construcci|obras? en proceso|intangible|credito mercantil|plusvalia|goodwill|derechos? de uso|patente|marca|licencia|software|inversion(es)? (permanentes?|en (acciones|asociadas|subsidiarias))|propiedades de inversion|activos? financieros? no corrientes?|otros activos financieros|depreciaci\w* acumulada|amortizaci\w* acumulada)/;
    const RX_FINANCIAMIENTO = /(prestamo|deuda|bonos|hipoteca|obligaciones? financieras?|documentos? por pagar|creditos? bancarios?|sobregiro|arrendamiento|emision de deuda|papel comercial)/;
    const RX_UTILIDADES = /(utilidad(es)?|resultados?|ganancias?|perdidas?) (retenidas?|acumuladas?|del ejercicio|de ejercicios anteriores|del periodo)|^(utilidad|resultado) (neta )?del ejercicio/;
    const RX_ORI = /(resultados? integral|otro resultado integral|\bori\b|efecto (por )?conversion|superavit por revaluaci)/;
    const RX_CONTRA = /(depreciaci\w* acumulada|amortizaci\w* acumulada|estimaci\w* (para |de )?(cuentas )?(incobrables?|cobranza dudosa)|deterioro acumulado|provision (para |de )?(cuentas )?incobrables?)/;

    const sideOf = (k: string): Side => {
        const n = normalizeAccountText(k);
        if (/\bactivos?\b|por cobrar|por recuperar|a favor|anticipad/.test(n) && !/\bpasivos?\b|por pagar/.test(n)) return 'activo';
        if (isAccountMatch(k, [
            ...FINANCIAL_ACCOUNT_PATTERNS.pasivoCirculanteSubaccounts,
            ...FINANCIAL_ACCOUNT_PATTERNS.pasivoNoCirculanteSubaccounts,
            /\bpasivos?\b|proveedor|pagar|acreedor|deuda|prestamo|hipoteca|bonos|retencion/i
        ])) return 'pasivo';
        if (isAccountMatch(k, [
            ...FINANCIAL_ACCOUNT_PATTERNS.capitalContableSubaccounts,
            /capital|patrimonio|reserva|accion|prima|superavit/i
        ])) return 'capital';
        return 'activo';
    };

    const groupOf = (k: string, side: Side): EFEGroup => {
        const n = normalizeAccountText(k);
        if (side === 'activo') {
            if (isCashAccount(k)) return 'efectivo';
            if (RX_INVERSION.test(n) && !/por (cobrar|recuperar)|impuesto/.test(n)) return 'inversion';
            return 'operacion';
        }
        if (side === 'pasivo') {
            return RX_FINANCIAMIENTO.test(n) ? 'financiamiento' : 'operacion';
        }
        if (RX_UTILIDADES.test(n)) return 'utilidades';
        if (RX_ORI.test(n)) return 'ori';
        return 'financiamiento';
    };

    const prettyName = (k: string): string => {
        const s = normalizeAccountText(k);
        return s.charAt(0).toUpperCase() + s.slice(1);
    };

    const accountKeys = Array.from(new Set([...Object.keys(bsA), ...Object.keys(bsB)]))
        .filter(k => !isTotalRow(k))
        .filter(k => safeNumber(bsA[k]) !== 0 || safeNumber(bsB[k]) !== 0)
        // Cuentas de resultados que por error esten en el balance no son saldos patrimoniales
        .filter(k => isStrongBalanceSheetAccount(k) || !isAccountMatch(k, [
            ...FINANCIAL_ACCOUNT_PATTERNS.ventas, ...FINANCIAL_ACCOUNT_PATTERNS.costoVentas,
            ...FINANCIAL_ACCOUNT_PATTERNS.utilidadBruta, ...FINANCIAL_ACCOUNT_PATTERNS.utilidadOperativa,
            ...FINANCIAL_ACCOUNT_PATTERNS.gastosOperativosSubaccounts, ...FINANCIAL_ACCOUNT_PATTERNS.utilidadNeta,
            /gasto/i, /costo/i
        ]) || RX_UTILIDADES.test(normalizeAccountText(k)));

    interface ClassifiedAccount { key: string; side: Side; group: EFEGroup; cambio: number; isContra: boolean; }
    const classified: ClassifiedAccount[] = accountKeys.map(k => {
        const side = sideOf(k);
        const isContra = side === 'activo' && RX_CONTRA.test(normalizeAccountText(k));
        // Las cuentas complementarias (depreciacion acumulada, estimacion) RESTAN al activo,
        // vengan capturadas en positivo o en negativo.
        const valor = (x: number) => (isContra ? -Math.abs(x) : x);
        const cambio = valor(safeNumber(bsA[k])) - valor(safeNumber(bsB[k]));
        return { key: k, side, group: groupOf(k, side), cambio, isContra };
    });

    const byGroup = (g: EFEGroup) => classified.filter(c => c.group === g);

    // Efectivo inicial y final: suma de TODAS las cuentas de efectivo (Caja + Bancos + Equivalentes)
    const efectivoInicio = getCashBalance(bsB);
    const efectivoFinal = getCashBalance(bsA);
    const cambioRealEfectivo = efectivoFinal - efectivoInicio;

    // Flujo de cada cuenta: activo sube -> sale efectivo (-); pasivo/capital sube -> entra (+)
    const flujoDe = (c: ClassifiedAccount) => (c.side === 'activo' ? -c.cambio : c.cambio);

    // Variaciones agrupadas para el metodo directo
    const sumCambio = (pred: (c: ClassifiedAccount) => boolean) =>
        classified.filter(pred).reduce((s, c) => s + c.cambio, 0);
    const cambioCxC = sumCambio(c => c.group === 'operacion' && c.side === 'activo' &&
        isAccountMatch(c.key, [/cliente/i, /cuenta.*cobrar.*comercial/i, /^cuentas? por cobrar$/i, /documento.*cobrar/i, /incobrable/i]) &&
        !/otras|iva|impuesto|relacionad/.test(normalizeAccountText(c.key)));
    const cambioInventarios = sumCambio(c => c.group === 'operacion' && c.side === 'activo' &&
        isAccountMatch(c.key, FINANCIAL_ACCOUNT_PATTERNS.inventario));
    const cambioCxP = sumCambio(c => c.group === 'operacion' && c.side === 'pasivo' &&
        isAccountMatch(c.key, [/proveedor/i, /cuenta.*pagar.*comercial/i, /^cuentas? por pagar$/i]) &&
        !/largo plazo|relacionad|otras/.test(normalizeAccountText(c.key)));
    const cambioImpuestosPorPagar = sumCambio(c => c.group === 'operacion' && c.side === 'pasivo' &&
        /(impuesto|isr).*(renta|utilidad)?.*pagar|isr por pagar/.test(normalizeAccountText(c.key)) &&
        !/iva|largo plazo|diferid|retencion/.test(normalizeAccountText(c.key)));

    // =========================================================================
    // 1. METODO INDIRECTO (Ajustes a la Utilidad Neta)
    // =========================================================================
    const ajustesPartidasNoEfectivo: EFEMethodActivity[] = [];
    const cambiosCapitalTrabajo: EFEMethodActivity[] = [];
    const inversion: EFEMethodActivity[] = [];
    const financiamiento: EFEMethodActivity[] = [];

    // --- Depreciacion: del Estado de Resultados, o el aumento de la depreciacion acumulada ---
    const contrasInversion = classified.filter(c => c.group === 'inversion' && c.isContra);
    // Aumento de la depreciacion/amortizacion acumulada en el balance (si se presenta aparte)
    const flujoContras = contrasInversion.reduce((s, c) => s + flujoDe(c), 0);
    const depreciacion = depreciacionIS > 0 ? depreciacionIS : Math.max(0, flujoContras);
    if (depreciacion !== 0) {
        ajustesPartidasNoEfectivo.push({ cuenta: '(+) Depreciacion y amortizacion', monto: depreciacion, subcategoria: 'Ajustes' });
    }

    // --- Capital de trabajo y demas partidas operativas (una linea por cuenta) ---
    for (const c of byGroup('operacion')) {
        const flujo = flujoDe(c);
        if (Math.abs(flujo) < 0.005) continue;
        const nombre = prettyName(c.key);
        let etiqueta: string;
        if (c.isContra) {
            etiqueta = flujo > 0 ? `(+) Incremento en ${nombre.toLowerCase()}` : `(-) Disminucion en ${nombre.toLowerCase()}`;
        } else if (c.side === 'activo') {
            etiqueta = flujo > 0 ? `(+) Disminucion en ${nombre.toLowerCase()}` : `(-) Incremento en ${nombre.toLowerCase()}`;
        } else {
            etiqueta = flujo > 0 ? `(+) Incremento en ${nombre.toLowerCase()}` : `(-) Disminucion en ${nombre.toLowerCase()}`;
        }
        (c.isContra ? ajustesPartidasNoEfectivo : cambiosCapitalTrabajo).push({
            cuenta: etiqueta, monto: flujo, subcategoria: c.isContra ? 'Ajustes' : 'Capital de Trabajo'
        });
    }

    // --- Otros resultados integrales: movimientos sin efectivo (conversion, actuariales) ---
    for (const c of byGroup('ori')) {
        if (Math.abs(c.cambio) < 0.005) continue;
        ajustesPartidasNoEfectivo.push({
            cuenta: `(${c.cambio >= 0 ? '+' : '-'}) Variacion en ${prettyName(c.key).toLowerCase()} (partida sin efectivo)`,
            monto: c.cambio,
            subcategoria: 'Ajustes'
        });
    }

    // --- ACTIVIDADES DE INVERSION (una linea por cuenta de activo no corriente) ---
    for (const c of byGroup('inversion')) {
        if (c.isContra) continue; // la depreciacion acumulada se refleja en el ajuste por depreciacion
        const flujo = flujoDe(c);
        if (Math.abs(flujo) < 0.005) continue;
        const nombre = prettyName(c.key).toLowerCase();
        inversion.push({
            cuenta: flujo < 0 ? `(-) Inversion en ${nombre}` : `(+) Disminucion / venta de ${nombre}`,
            monto: flujo,
            subcategoria: 'Inversion'
        });
    }
    // Si se sumo depreciacion en operacion, la inversion bruta es mayor que la variacion neta:
    //  - Activos presentados NETOS: Compras = Variacion neta + Depreciacion -> se resta la depreciacion.
    //  - Con depreciacion acumulada aparte: solo se ajusta la diferencia (bajas de activo).
    const ajusteInversionPorDep = flujoContras - depreciacion;
    if (Math.abs(ajusteInversionPorDep) >= 0.005) {
        inversion.push({
            cuenta: contrasInversion.length > 0
                ? '(±) Bajas de activo fijo (diferencia entre depreciacion acumulada y del ejercicio)'
                : '(-) Inversion para reponer la depreciacion del ejercicio (activos presentados netos)',
            monto: ajusteInversionPorDep,
            subcategoria: 'Inversion'
        });
    }
    if (inversion.length === 0) {
        inversion.push({ cuenta: 'Adquisicion / Venta de propiedad, planta y equipo', monto: 0, subcategoria: 'Inversion' });
    }
    const totalInversion = inversion.reduce((acc, item) => acc + item.monto, 0);

    // --- ACTIVIDADES DE FINANCIAMIENTO ---
    for (const c of byGroup('financiamiento')) {
        const flujo = flujoDe(c);
        if (Math.abs(flujo) < 0.005) continue;
        const nombre = prettyName(c.key).toLowerCase();
        financiamiento.push({
            cuenta: flujo > 0 ? `(+) Incremento en ${nombre}` : `(-) Disminucion en ${nombre}`,
            monto: flujo,
            subcategoria: 'Financiacion'
        });
    }

    // Dividendos = Utilidad neta - aumento de utilidades acumuladas
    const cambioUtilidadesRet = byGroup('utilidades').reduce((s, c) => s + c.cambio, 0);
    const hayUtilidadesEnBalance = byGroup('utilidades').length > 0;
    if (hayUtilidadesEnBalance) {
        const movimiento = cambioUtilidadesRet - utilidadNeta;
        if (Math.abs(movimiento) >= 0.005) {
            financiamiento.push({
                cuenta: movimiento < 0 ? '(-) Pago de dividendos (y otros movimientos de utilidades acumuladas)' : '(+) Otros movimientos en utilidades acumuladas',
                monto: movimiento,
                subcategoria: 'Financiacion'
            });
        }
    }
    const totalFinanciamiento = financiamiento.reduce((acc, item) => acc + item.monto, 0);

    // Conciliacion
    const totalAjustes = ajustesPartidasNoEfectivo.reduce((acc, item) => acc + item.monto, 0);
    const totalCapitalTrabajo = cambiosCapitalTrabajo.reduce((acc, item) => acc + item.monto, 0);
    // Si no hay utilidades acumuladas en el balance, la utilidad neta no tiene contrapartida
    // patrimonial y se reconoce como flujo de operacion completo.
    let totalOperacionIndirecto = utilidadNeta + totalAjustes + totalCapitalTrabajo;

    const subtotalCalculado = totalOperacionIndirecto + totalInversion + totalFinanciamiento;
    const diffEfectivo = cambioRealEfectivo - subtotalCalculado;
    if (Math.abs(diffEfectivo) > 0.01) {
        // Solo ocurre si el balance cargado NO cuadra (Activo != Pasivo + Capital) o
        // faltan cuentas: se muestra explicitamente en lugar de esconderlo.
        cambiosCapitalTrabajo.push({
            cuenta: '(±) Diferencia no conciliada (revise que el balance cuadre)',
            monto: diffEfectivo,
            subcategoria: 'Capital de Trabajo'
        });
        totalOperacionIndirecto += diffEfectivo;
    }

    const operacionIndirecto: EFEMethodActivity[] = [
        { cuenta: 'Utilidad Neta', monto: utilidadNeta },
        ...ajustesPartidasNoEfectivo,
        ...cambiosCapitalTrabajo
    ];

    // Formula: Aumento Neto de Efectivo = Flujo Operacion + Flujo Inversion + Flujo Financiamiento
    const aumentoNetoFinal = totalOperacionIndirecto + totalInversion + totalFinanciamiento;

    // =========================================================================
    // 2. METODO DIRECTO (Entradas y Salidas Reales de Efectivo)
    // =========================================================================
    
    // Formula: Cobranza a Clientes = Ventas - (CxC Actual - CxC Anterior)
    const cobroClientes = ventas - cambioCxC;

    // Formula: Pagos a Proveedores = -(Costo de Ventas + Cambio en Inventarios - Cambio en CxP)
    const pagosProveedores = -(costoVentas + cambioInventarios - cambioCxP);

    // Formula: Pagos Operativos en Efectivo = Gastos Operativos - Depreciacion
    const gastosOperativosMonetarios = Math.max(gastosOperativos - depreciacion, 0);
    const pagosOperacion = -gastosOperativosMonetarios;

    // Pagos de Intereses y Pagos de Impuestos
    const pagosIntereses = gastosFinancieros > 0 ? -gastosFinancieros : 0;
    const pagosImpuestos = -(impuestos - cambioImpuestosPorPagar);

    const entradasOperacion: EFEMethodActivity[] = [
        { cuenta: 'Cobros procedentes de clientes', monto: cobroClientes, subcategoria: 'Cobros' }
    ];

    const salidasOperacion: EFEMethodActivity[] = [];
    if (pagosProveedores !== 0) {
        salidasOperacion.push({ cuenta: 'Pagos a proveedores', monto: pagosProveedores, subcategoria: 'Pagos' });
    }
    if (pagosOperacion !== 0) {
        salidasOperacion.push({ cuenta: 'Pagos por gastos de operacion', monto: pagosOperacion, subcategoria: 'Pagos' });
    }
    if (pagosIntereses !== 0) {
        salidasOperacion.push({ cuenta: 'Pagos por intereses', monto: pagosIntereses, subcategoria: 'Pagos' });
    }
    if (pagosImpuestos !== 0) {
        salidasOperacion.push({ cuenta: 'Pagos por impuestos sobre la renta', monto: pagosImpuestos, subcategoria: 'Pagos' });
    }

    const totalEntradasDirecto = entradasOperacion.reduce((acc, item) => acc + item.monto, 0);
    const totalSalidasDirecto = salidasOperacion.reduce((acc, item) => acc + item.monto, 0);
    let totalOperacionDirecto = totalEntradasDirecto + totalSalidasDirecto;

    const diffDirecto = totalOperacionIndirecto - totalOperacionDirecto;
    if (Math.abs(diffDirecto) > 0.01) {
        salidasOperacion.push({
            cuenta: 'Otros pagos de operacion',
            monto: diffDirecto,
            subcategoria: 'Ajustes'
        });
        totalOperacionDirecto += diffDirecto;
    }

    const variacionPorcentual = efectivoInicio > 0 ? ((efectivoFinal - efectivoInicio) / efectivoInicio) * 100 : null;

    return {
        metodoIndirecto: {
            operacion: operacionIndirecto,
            utilidadNeta,
            ajustesPartidasNoEfectivo,
            cambiosCapitalTrabajo,
            totalOperacion: totalOperacionIndirecto,
            inversion,
            totalInversion,
            financiamiento,
            totalFinanciamiento,
            aumentoNetoEfectivo: aumentoNetoFinal,
            efectivoInicioPeriodo: efectivoInicio,
            efectivoFinalPeriodo: efectivoFinal,
        },
        metodoDirecto: {
            entradasOperacion,
            salidasOperacion,
            totalEntradasOperacion: totalEntradasDirecto,
            totalSalidasOperacion: salidasOperacion.reduce((acc, item) => acc + item.monto, 0),
            totalOperacionDirecto,
            inversion,
            totalInversion,
            financiamiento,
            totalFinanciamiento,
            aumentoNetoEfectivo: aumentoNetoFinal,
            efectivoInicioPeriodo: efectivoInicio,
            efectivoFinalPeriodo: efectivoFinal,
        },
        resumen: {
            aumentoNetoEfectivo: aumentoNetoFinal,
            efectivoInicioPeriodo: efectivoInicio,
            efectivoFinalPeriodo: efectivoFinal,
            variacionPorcentual,
            capacidadGeneracionOperativa: totalOperacionIndirecto > 0,
        },
    };
};

/**
 * Funcion de compatibilidad: Retorna directamente el Metodo Indirecto.
 */
export const calculateEFE = (
    balanceSheet: FinancialData['balanceSheet'],
    incomeStatement: FinancialData['incomeStatement']
): EFEDetailedResult['metodoIndirecto'] => {
    return calculateEFEDetailed(balanceSheet, incomeStatement).metodoIndirecto;
};
