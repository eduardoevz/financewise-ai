/**
 * ============================================================================
 * MODULO 10: PRESUPUESTO PERSONAL - REGLA 50/30/20 (PERSONAL BUDGET)
 * ============================================================================
 * 
 * GUIA SENCILLA Y GLOSARIO DE ABREVIATURAS:
 * 
 * - REGLA 50/30/20 DE FINANZAS PERSONALES:
 *   Es una formula practica para saber como gastar tu dinero cada mes:
 * 
 *   1. 50% MAXIMO EN NECESIDADES BASICAS:
 *      Cosas que necesitas para vivir y no puedes dejar de pagar:
 *      Renta o hipoteca, luz, agua, comida basica, transporte y medicinas.
 * 
 *   2. 30% MAXIMO EN DESEOS Y ESTILO DE VIDA:
 *      Cosas que disfrutas pero que podrias recortar si fuera necesario:
 *      Salidas, restaurantes, cine, ropa nueva, plataformas de streaming y vacaciones.
 * 
 *   3. 20% MINIMO EN AHORRO E INVERSION:
 *      Tu seguridad para el futuro:
 *      Fondo para emergencias (por si te quedas sin trabajo), ahorro en CETES o aportes para retiro.
 * 
 * - CETES: Certificados de la Tesoreria (inversion segura del gobierno que da intereses).
 * - AFORE: Fondo para el retiro de los trabajadores.
 * - INM: Ingreso Neto Mensual (el sueldo libre que recibes en tu cuenta bancaria).
 */

/**
 * Representa un gasto o ahorro en el presupuesto personal.
 */
export interface PersonalBudgetItem {
    id: string;
    categoria: string;
    tipo: 'necesidad' | 'deseo' | 'ahorro';
    concepto: string;
    montoMensual: number;
}

/**
 * Evaluacion de salud financiera personal segun la regla 50/30/20.
 */
export interface PersonalBudgetResult {
    ingresoNetoMensual: number;
    totalGastos: number;
    totalNecesidades: number;
    totalDeseos: number;
    totalAhorro: number;
    saldoDisponible: number;
    distribucionPct: {
        necesidades: number; // Meta: menor o igual a 50%
        deseos: number;      // Meta: menor o igual a 30%
        ahorro: number;      // Meta: mayor o igual a 20%
    };
    diagnosticoRegla503020: {
        cumple50: boolean;
        cumple30: boolean;
        cumple20: boolean;
        estadoSaludFinanciera: 'Excelente' | 'Aceptable' | 'En Riesgo';
        recomendaciones: string[];
    };
    items: PersonalBudgetItem[];
}

/**
 * Que hace esta funcion:
 * Suma tus gastos por categoria, calcula que porcentaje de tu sueldo gastas
 * en cada area y te dice si cumples con la regla del 50/30/20.
 * 
 * @param ingresoNeto Tu sueldo mensual neto (libre de impuestos)
 * @param customItems Tu lista de gastos mensuales (o lista de ejemplo)
 * @returns El porcentaje que gastas en necesidades, deseos y ahorro con recomendaciones
 */
export const calculatePersonalBudget = (
    ingresoNeto: number = 35000,
    customItems?: PersonalBudgetItem[]
): PersonalBudgetResult => {
    // Gastos representativos de ejemplo
    const defaultItems: PersonalBudgetItem[] = [
        // 1. Necesidades (Meta: 50%)
        { id: '1', categoria: 'Vivienda', tipo: 'necesidad', concepto: 'Renta / Hipoteca', montoMensual: 9000 },
        { id: '2', categoria: 'Servicios', tipo: 'necesidad', concepto: 'Luz, Agua, Gas, Internet', montoMensual: 2200 },
        { id: '3', categoria: 'Alimentacion', tipo: 'necesidad', concepto: 'Supermercado y Despensa', montoMensual: 4500 },
        { id: '4', categoria: 'Transporte', tipo: 'necesidad', concepto: 'Gasolina y Transporte Publico', montoMensual: 1800 },

        // 2. Deseos (Meta: 30%)
        { id: '5', categoria: 'Estilo de Vida', tipo: 'deseo', concepto: 'Restaurantes y Cafes', montoMensual: 3500 },
        { id: '6', categoria: 'Entretenimiento', tipo: 'deseo', concepto: 'Streaming, Cine y Salidas', montoMensual: 2000 },
        { id: '7', categoria: 'Compras', tipo: 'deseo', concepto: 'Ropa y Cuidado Personal', montoMensual: 1800 },

        // 3. Ahorro e Inversion (Meta: 20%)
        { id: '8', categoria: 'Fondo de Emergencia', tipo: 'ahorro', concepto: 'Ahorro para Imprevistos (CETES)', montoMensual: 3500 },
        { id: '9', categoria: 'Inversion', tipo: 'ahorro', concepto: 'Fondo Indexado / Retiro AFORE', montoMensual: 3500 },
    ];

    const items = customItems !== undefined ? customItems : defaultItems;

    // Suma de montos por categoria
    const totalNecesidades = items.filter(i => i.tipo === 'necesidad').reduce((a, b) => a + b.montoMensual, 0);
    const totalDeseos = items.filter(i => i.tipo === 'deseo').reduce((a, b) => a + b.montoMensual, 0);
    const totalAhorro = items.filter(i => i.tipo === 'ahorro').reduce((a, b) => a + b.montoMensual, 0);

    // Formula: Total Gastos = Necesidades + Deseos + Ahorro
    const totalGastos = totalNecesidades + totalDeseos + totalAhorro;

    // Formula: Saldo Disponible = Ingreso Neto - Total Gastos
    const saldoDisponible = ingresoNeto - totalGastos;

    // Formula: % Necesidades = (Total Necesidades / Ingreso Neto) * 100
    const pctNec = ingresoNeto > 0 ? (totalNecesidades / ingresoNeto) * 100 : 0;

    // Formula: % Deseos = (Total Deseos / Ingreso Neto) * 100
    const pctDes = ingresoNeto > 0 ? (totalDeseos / ingresoNeto) * 100 : 0;

    // Formula: % Ahorro = (Total Ahorro / Ingreso Neto) * 100
    const pctAho = ingresoNeto > 0 ? (totalAhorro / ingresoNeto) * 100 : 0;

    // Verificacion de la Regla 50/30/20
    const cumple50 = pctNec <= 50;
    const cumple30 = pctDes <= 30;
    const cumple20 = pctAho >= 20;

    const score = (cumple50 ? 1 : 0) + (cumple30 ? 1 : 0) + (cumple20 ? 1 : 0);
    const estadoSaludFinanciera: PersonalBudgetResult['diagnosticoRegla503020']['estadoSaludFinanciera'] =
        score === 3 ? 'Excelente' : score >= 1 ? 'Aceptable' : 'En Riesgo';

    const recomendaciones: string[] = [];
    if (!cumple50) {
        recomendaciones.push(`Tus gastos basicos (${pctNec.toFixed(1)}%) superan el 50% recomendado. Revisa opciones de ahorro en vivienda o servicios.`);
    }
    if (!cumple30) {
        recomendaciones.push(`Tus gastos de estilo de vida (${pctDes.toFixed(1)}%) exceden el 30%. Identifica 'gastos hormiga' en salidas o compras.`);
    }
    if (!cumple20) {
        recomendaciones.push(`Tu tasa de ahorro (${pctAho.toFixed(1)}%) esta por debajo del 20% objetivo. Programa una transferencia automatica al inicio del mes.`);
    }
    if (saldoDisponible > 0) {
        recomendaciones.push(`Cuentas con un sobrante libre de $ ${saldoDisponible.toLocaleString('es-ES')}, ideal para tu fondo de emergencia o CETES.`);
    }

    return {
        ingresoNetoMensual: ingresoNeto,
        totalGastos,
        totalNecesidades,
        totalDeseos,
        totalAhorro,
        saldoDisponible,
        distribucionPct: {
            necesidades: pctNec,
            deseos: pctDes,
            ahorro: pctAho,
        },
        diagnosticoRegla503020: {
            cumple50,
            cumple30,
            cumple20,
            estadoSaludFinanciera,
            recomendaciones,
        },
        items,
    };
};
