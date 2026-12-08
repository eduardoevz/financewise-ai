/**
 * ============================================================================
 * MODULO 12: MOTOR DE SINTESIS CRUZADA E INTELIGENCIA FINANCIERA
 * (CROSS-FINANCIAL SYNTHESIS & MULTI-MODULE CORRELATION ENGINE)
 * ============================================================================
 * 
 * Este modulo centraliza y entrelaza logicamente los resultados de todos los
 * modulos analiticos individuales del sistema (DuPont, Razones, Apalancamiento,
 * Punto de Equilibrio, EAF, EFE, Analisis Vertical/Horizontal y Presupuestos)
 * para proporcionar:
 * 
 * 1. Diagnostico Global & Perfil Corporativo Integral
 * 2. Matriz de Correlacion Cruzada entre Modulos:
 *    - DuPont vs. Razones Financieras (Causa raiz tridimensional del ROE)
 *    - Apalancamiento (GAO, GAF, GAT) vs. Punto de Equilibrio y Presupuestos
 *    - Flujo de Efectivo (EFE / EAF) vs. Capital de Trabajo y Rentabilidad
 * 3. Contradicciones y Trampas de Liquidez Detectadas (Red Flags)
 * 4. Plan de Accion Priorizado con Recomendaciones Condicionales y Cruzadas
 */

import { safeDiv, safePct, safeNumber } from '../../financial-sanitizer';
import type { FinancialData } from '../shared/types';
import type { CombinedFinancialRatios } from '../01-razones-financieras';
import type { VerticalHorizontalResult } from '../02-vertical-y-horizontal';
import type { BreakEvenResult } from '../03-punto-de-equilibrio';
import type { DuPontAnalysisResult } from '../04-sistema-dupont';
import type { LeverageResult } from '../05-apalancamiento';
import type { EAFResult } from '../06-origen-y-aplicacion-eaf';
import type { EFEDetailedResult } from '../07-flujo-de-efectivo-efe';
import type { BudgetPlanningResult } from '../08-planeacion-y-presupuestos';
import type { ProformaResult } from '../09-proforma-y-reporte';

import { calculateAllRatios } from '../01-razones-financieras';
import { calculateVerticalAndHorizontalAnalysis } from '../02-vertical-y-horizontal';
import { calculateBreakEven } from '../03-punto-de-equilibrio';
import { calculateDuPontAnalysis } from '../04-sistema-dupont';
import { calculateLeverage } from '../05-apalancamiento';
import { calculateEAF } from '../06-origen-y-aplicacion-eaf';
import { calculateEFE, calculateEFEDetailed } from '../07-flujo-de-efectivo-efe';

export interface CrossFinancialAnalysisInput {
  financialData: FinancialData;
  ratios?: CombinedFinancialRatios | any;
  verticalHorizontal?: VerticalHorizontalResult | any;
  breakEven?: BreakEvenResult | any;
  dupont?: DuPontAnalysisResult | any;
  leverage?: LeverageResult | any;
  eaf?: EAFResult | any;
  efe?: EFEDetailedResult | any;
  budget?: BudgetPlanningResult | any;
  proforma?: ProformaResult | any;
}

export type SeverityLevel = 'CRITICA' | 'ALERTA' | 'MODERADA' | 'OPORTUNIDAD';
export type ActionPriority = 'ALTA' | 'MEDIA' | 'ESTRATEGICA';
export type HealthStatus = 'VERDE_OPTIMO' | 'AMARILLO_PRECAUCION' | 'ROJO_VULNERABLE';

export interface FinancialContradiction {
  id: string;
  severidad: SeverityLevel;
  titulo: string;
  descripcion: string;
  evidencia: string;
  modulosInvolucrados: string[];
  riesgoAsociado: string;
  recomendacionInmediata: string;
}

export interface PrioritizedActionItem {
  id: string;
  prioridad: ActionPriority;
  titulo: string;
  accion: string;
  condicionActivada: string;
  impactoEsperado: string;
  plazo: 'Inmediato (0-30 días)' | 'Corto Plazo (1-3 meses)' | 'Mediano Plazo (3-6 meses)';
  modulosRelacionados: string[];
}

export interface CorrelationDuPontRatios {
  roeActual: number | null;
  roeAnterior: number | null;
  variacionRoePp: number | null;
  motorPrincipal: string;
  calidadRendimiento: 'Genuino Operativo' | 'Impulsado por Rotación' | 'Apalancado por Deuda' | 'Erosionado por Costos' | 'Mixto';
  diagnosticoCausaRaiz: string;
  interaccionLiquidez: string;
  interaccionEndeudamiento: string;
  interaccionActividad: string;
}

export interface CorrelationLeverageBreakEvenBudget {
  gaoActual: number | null;
  gafActual: number | null;
  gatActual: number | null;
  puntoEquilibrioVentas: number | null;
  margenSeguridadPorcentaje: number | null;
  sensibilidadOperativa: string;
  sensibilidadFinanciera: string;
  vulnerabilidadPuntoEquilibrio: string;
  impactoPresupuestoCaja: string;
}

export interface CorrelationCashFlowWorkingCapital {
  flujoOperativoEFE: number | null;
  utilidadNeta: number | null;
  calidadUtilidadRatio: number | null; // FEO / Utilidad Neta
  diagnosticoCalidadCaja: 'Caja Saludable' | 'Trampa de Utilidad en Papel' | 'Déficit Operativo Severo' | 'Generación de Caja Superior a Ganancia';
  impactoCapitalTrabajo: string;
  analisisCuentasComerciales: {
    diasCobro: number | null;
    diasInventario: number | null;
    origenAplicacionCartera: string;
    origenAplicacionInventarios: string;
  };
  alertaCrecimientoEmpobrecedor: boolean;
  detalleCrecimientoEmpobrecedor: string | null;
}

export interface CrossFinancialAnalysisResult {
  diagnosticoGlobal: {
    perfilCorporativo: string;
    saludFinancieraSemaforo: HealthStatus;
    sintesisEjecutiva: string;
    resumenPuntosCriticos: string[];
    pilaresClave: {
      rentabilidad: { estado: string; score: number; comentario: string };
      liquidez: { estado: string; score: number; comentario: string };
      solvencia: { estado: string; score: number; comentario: string };
      eficienciaOperativa: { estado: string; score: number; comentario: string };
      calidadFlujoCaja: { estado: string; score: number; comentario: string };
    };
  };
  matrizCorrelacion: {
    dupontVsRatios: CorrelationDuPontRatios;
    leverageVsBreakEvenAndBudget: CorrelationLeverageBreakEvenBudget;
    cashFlowVsWorkingCapitalAndProfitability: CorrelationCashFlowWorkingCapital;
  };
  contradiccionesDetectadas: FinancialContradiction[];
  planAccionPriorizado: PrioritizedActionItem[];
}

/**
 * Normaliza numeros para visualizacion clara en descripciones
 */
const fmtNum = (n?: number | null, decimals = 2): string => {
  if (n === undefined || n === null || !isFinite(n)) return '-';
  return n.toLocaleString('es-ES', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
};

const fmtPct = (n?: number | null, decimals = 2): string => {
  if (n === undefined || n === null || !isFinite(n)) return '-';
  return `${(n * 100).toFixed(decimals)}%`;
};

/**
 * Centralizador Maestro: crossFinancialAnalysis
 * Ejecuta la matriz de correlacion cruzada, detecta inconsistencias
 * y genera el plan de accion priorizado.
 */
export function crossFinancialAnalysis(input: CrossFinancialAnalysisInput): CrossFinancialAnalysisResult {
  const { financialData } = input;

  // Garantizar calculos completos si alguno no fue suministrado previamente
  const ratios = input.ratios || calculateAllRatios(financialData);
  const vh = input.verticalHorizontal || calculateVerticalAndHorizontalAnalysis(financialData);
  const breakEven = input.breakEven || calculateBreakEven(financialData);
  const dupont = input.dupont || calculateDuPontAnalysis(financialData);
  const leverage = input.leverage || calculateLeverage(financialData);
  const eaf = input.eaf || calculateEAF(financialData.balanceSheet, financialData.incomeStatement);
  const efeDetailed = input.efe || calculateEFEDetailed(financialData.balanceSheet, financialData.incomeStatement);

  // Variables Clave de DuPont y Rentabilidad
  const roeAct = dupont?.periodoActual?.roe ?? ratios?.rentabilidad_patrimonio_roe?.periodoActual;
  const roeAnt = dupont?.periodoAnterior?.roe ?? ratios?.rentabilidad_patrimonio_roe?.periodoAnterior;
  const roePp = roeAct !== null && roeAnt !== null && roeAct !== undefined && roeAnt !== undefined ? (roeAct - roeAnt) * 100 : null;

  const mNetoAct = dupont?.periodoActual?.margenNeto ?? ratios?.margen_utilidad_neta?.periodoActual;
  const rotActAct = dupont?.periodoActual?.rotacionActivos ?? ratios?.rotacion_activos_totales?.periodoActual;
  const multCapAct = dupont?.periodoActual?.multiplicadorCapital ?? ratios?.dupont_apalancamiento?.periodoActual;

  const roaAct = dupont?.periodoActual?.roa ?? ratios?.rentabilidad_activo_roa?.periodoActual;
  const utilNetaAct = dupont?.periodoActual?.utilidadNeta ?? financialData.incomeStatement.periodoActual?.utilidad_neta ?? 0;
  const ventasAct = dupont?.periodoActual?.ventas ?? breakEven?.periodoActual?.ventas ?? 0;
  const ventasAnt = dupont?.periodoAnterior?.ventas ?? breakEven?.periodoAnterior?.ventas ?? 0;
  const varVentasPct = ventasAnt > 0 ? (ventasAct - ventasAnt) / ventasAnt : 0;

  // Variables Clave de Liquidez y Actividad
  const rcAct = ratios?.razon_circulante?.periodoActual;
  const paAct = ratios?.razon_rapida?.periodoActual;
  const ctnAct = ratios?.capital_de_trabajo_neto?.periodoActual;
  const ctnAnt = ratios?.capital_de_trabajo_neto?.periodoAnterior;
  const dInvAct = ratios?.dias_inventario?.periodoActual;
  const dInvAnt = ratios?.dias_inventario?.periodoAnterior;
  const dCobAct = ratios?.dias_cobro?.periodoActual ?? ratios?.periodo_promedio_cobro?.periodoActual;
  const dCobAnt = ratios?.dias_cobro?.periodoAnterior ?? ratios?.periodo_promedio_cobro?.periodoAnterior;

  // Variables Clave de Endeudamiento y Cobertura
  const reAct = ratios?.razon_endeudamiento?.periodoActual;
  const cobIntAct = ratios?.cobertura_intereses?.periodoActual;

  // Variables Clave de Apalancamiento y Punto de Equilibrio
  const gaoAct = leverage?.periodoActual?.gao;
  const gafAct = leverage?.periodoActual?.gaf;
  const gatAct = leverage?.periodoActual?.gat;
  const peVentasAct = breakEven?.periodoActual?.puntoEquilibrioVentas;
  const msMontoAct = breakEven?.periodoActual?.margenSeguridadMonto;
  const msPctAct = breakEven?.periodoActual?.margenSeguridadPorcentaje;

  // Variables Clave de Flujo de Efectivo
  const feoAct = efeDetailed?.totalOperacion ?? efeDetailed?.metodoIndirecto?.totalOperacion ?? 0;
  const varCajaNeta = efeDetailed?.aumentoNetoEfectivo ?? 0;
  const saldoFinalCaja = efeDetailed?.saldoFinal ?? 0;

  // Analisis en EAF de Cuentas por Cobrar e Inventarios
  const itemCxcEaf = eaf?.activos?.find((a: any) => a.cuenta?.toLowerCase().includes('cobrar') || a.cuenta?.toLowerCase().includes('clientes'));
  const itemInvEaf = eaf?.activos?.find((a: any) => a.cuenta?.toLowerCase().includes('inventario'));
  const cxcFueAplicacion = (itemCxcEaf?.aplicacion ?? 0) > 0;
  const invFueAplicacion = (itemInvEaf?.aplicacion ?? 0) > 0;

  // ==========================================================================
  // 1. MATRIZ DE CORRELACION CRUZADA 1: DuPont vs. Razones Financieras
  // ==========================================================================
  let calidadRendimiento: CorrelationDuPontRatios['calidadRendimiento'] = 'Mixto';
  let motorPrincipalDuPont = 'Equilibrado';

  if (multCapAct && multCapAct > 2.2 && (reAct ?? 0) > 0.55) {
    calidadRendimiento = 'Apalancado por Deuda';
    motorPrincipalDuPont = 'Apalancamiento Financiero (Riesgo de Deuda)';
  } else if (mNetoAct && mNetoAct > 0.15) {
    calidadRendimiento = 'Genuino Operativo';
    motorPrincipalDuPont = 'Margen Neto de Utilidad (Eficiencia de Precios y Costos)';
  } else if (rotActAct && rotActAct > 1.2) {
    calidadRendimiento = 'Impulsado por Rotación';
    motorPrincipalDuPont = 'Rotación de Activos (Productividad Comercial)';
  } else if (mNetoAct !== null && mNetoAct !== undefined && mNetoAct < 0.05) {
    calidadRendimiento = 'Erosionado por Costos';
    motorPrincipalDuPont = 'Margen Deprimido (Presión de Gastos Operativos)';
  }

  const causaRaizDuPont = `El rendimiento sobre el patrimonio (ROE de ${fmtPct(roeAct)}) ${
    roePp !== null ? `con una variación de ${roePp >= 0 ? '+' : ''}${fmtNum(roePp)} pp` : ''
  } responde principalmente a un ${motorPrincipalDuPont.toLowerCase()}. ` +
  `Margen Neto (${fmtPct(mNetoAct)}) × Rotación de Activos (${fmtNum(rotActAct)} veces) genera un ROA de ${fmtPct(roaAct)}, ` +
  `el cual es amplificado por un multiplicador de capital de ${fmtNum(multCapAct)}. ` +
  (calidadRendimiento === 'Apalancado por Deuda'
    ? `Atención: Una proporción relevante del ROE proviene del apalancamiento financiero y no de la productividad de los activos, requiriendo monitorear la capacidad de servicio de la deuda.`
    : `La generación de retorno muestra una base operacional sólida.`);

  const interaccionLiquidez = (rcAct ?? 0) > 2.0
    ? `Existe holgura de liquidez (Razón Corriente de ${fmtNum(rcAct)} y CTN de $${fmtNum(ctnAct)}). No obstante, un exceso de liquidez no invertida deprime la Rotación de Activos (${fmtNum(rotActAct)} veces) y limita la expansión potencial del ROE.`
    : (rcAct ?? 0) < 1.1
    ? `Tensión de liquidez: La Razón Corriente (${fmtNum(rcAct)}) está cerca del límite operativo, limitando la capacidad de la empresa de financiar el crecimiento del ROE con recursos internos.`
    : `Equilibrio adecuado: La liquidez corriente (${fmtNum(rcAct)}) cubre los compromisos a corto plazo sin inmovilizar capital ocioso.`;

  const interaccionEndeudamiento = (reAct ?? 0) > 0.50
    ? `Endeudamiento elevado (${fmtPct(reAct)} de activos financiado por terceros). El multiplicador de capital (${fmtNum(multCapAct)}) eleva el ROE pero la cobertura de intereses (${fmtNum(cobIntAct)} veces) advierte sobre sensibilidad financiera.`
    : `Endeudamiento conservador (${fmtPct(reAct)}), permitiendo que el ROE se soporte sobre bases patrimoniales estables sin presiones de servicio de deuda.`;

  const interaccionActividad = `La velocidad de rotación (${fmtNum(rotActAct)} veces) está condicionada por un plazo de cobranza de ${fmtNum(dCobAct, 1)} días y una permanencia de inventarios de ${fmtNum(dInvAct, 1)} días. ${
    (dInvAct ?? 0) > (dInvAnt ?? 0)
      ? `El alargamiento en días de inventario absorbe recursos que restan dinamismo al rendimiento sobre activos (ROA).`
      : `El ciclo comercial mantiene una rotación controlada.`
  }`;

  const dupontVsRatios: CorrelationDuPontRatios = {
    roeActual: roeAct ?? null,
    roeAnterior: roeAnt ?? null,
    variacionRoePp: roePp,
    motorPrincipal: motorPrincipalDuPont,
    calidadRendimiento,
    diagnosticoCausaRaiz: causaRaizDuPont,
    interaccionLiquidez,
    interaccionEndeudamiento,
    interaccionActividad,
  };

  // ==========================================================================
  // 2. MATRIZ DE CORRELACION CRUZADA 2: Apalancamiento vs. Punto de Equilibrio y Presupuesto
  // ==========================================================================
  const esGaoAlto = (gaoAct ?? 0) > 1.6;
  const esGafAlto = (gafAct ?? 0) > 1.25;
  const esMsEstrecho = (msPctAct ?? 0) < 0.25;

  const sensibilidadOperativa = esGaoAlto
    ? `Alto Apalancamiento Operativo (GAO: ${fmtNum(gaoAct)}). Por cada 10% de variación en ventas, la utilidad operativa (EBIT) fluctuará un ${(safeNumber(gaoAct) * 10).toFixed(1)}%. Gran oportunidad en expansión, pero alto riesgo ante caídas de demanda.`
    : `Apalancamiento Operativo moderado (GAO: ${fmtNum(gaoAct)}), lo que confiere resistencia ante contracciones del mercado.`;

  const sensibilidadFinanciera = esGafAlto
    ? `Apalancamiento Financiero sensible (GAF: ${fmtNum(gafAct)}). La carga por gastos financieros amplifica en un ${(safeNumber(gafAct) * 10).toFixed(1)}% la volatilidad de la utilidad antes de impuestos ante variaciones en el EBIT.`
    : `Carga financiera balanceada (GAF: ${fmtNum(gafAct)}), con impacto controlado de intereses sobre la rentabilidad final.`;

  const vulnerabilidadPuntoEquilibrio = esMsEstrecho
    ? `Margen de Seguridad vulnerable (${fmtPct(msPctAct)} sobre ventas). La empresa está a solo $${fmtNum(msMontoAct)} del Punto de Equilibrio ($${fmtNum(peVentasAct)}). Combinado con un GAO de ${fmtNum(gaoAct)}, una caída leve en facturación pondría a la firma en zona de pérdidas operativas.`
    : `Margen de Seguridad holgado (${fmtPct(msPctAct)} sobre ventas, $${fmtNum(msMontoAct)} por encima del Punto de Equilibrio), garantizando un colchón operativo robusto frente a perturbaciones de costos o volumen.`;

  const impactoPresupuestoCaja = esGafAlto && (reAct ?? 0) > 0.45
    ? `Cruce con Planeación y Presupuestos: La combinación de GAF elevado (${fmtNum(gafAct)}) y endeudamiento del ${fmtPct(reAct)} exige fijar en el Presupuesto Maestro un Saldo Mínimo de Caja que cubra holgadamente el servicio de deuda proyectado a 4 trimestres, blindando la tesorería ante eventuales alzas en tasas o demoras de cobro.`
    : `Cruce con Planeación y Presupuestos: Las proyecciones de ventas y caja reflejan suficiencia para sostener el Punto de Equilibrio y mantener la autosuficiencia de tesorería sin requerir líneas de contingencia urgentes.`;

  const leverageVsBreakEvenAndBudget: CorrelationLeverageBreakEvenBudget = {
    gaoActual: gaoAct ?? null,
    gafActual: gafAct ?? null,
    gatActual: gatAct ?? null,
    puntoEquilibrioVentas: peVentasAct ?? null,
    margenSeguridadPorcentaje: msPctAct ?? null,
    sensibilidadOperativa,
    sensibilidadFinanciera,
    vulnerabilidadPuntoEquilibrio,
    impactoPresupuestoCaja,
  };

  // ==========================================================================
  // 3. MATRIZ DE CORRELACION CRUZADA 3: Flujo de Efectivo vs. Capital de Trabajo y Rentabilidad
  // ==========================================================================
  const ratioCalidadCaja = utilNetaAct > 0 ? safeDiv(feoAct, utilNetaAct) : null;
  let diagnosticoCalidadCaja: CorrelationCashFlowWorkingCapital['diagnosticoCalidadCaja'] = 'Caja Saludable';

  if (utilNetaAct > 0 && feoAct <= 0) {
    diagnosticoCalidadCaja = 'Trampa de Utilidad en Papel';
  } else if (utilNetaAct <= 0 && feoAct <= 0) {
    diagnosticoCalidadCaja = 'Déficit Operativo Severo';
  } else if (ratioCalidadCaja !== null && ratioCalidadCaja > 1.2) {
    diagnosticoCalidadCaja = 'Generación de Caja Superior a Ganancia';
  } else if (ratioCalidadCaja !== null && ratioCalidadCaja < 0.5) {
    diagnosticoCalidadCaja = 'Trampa de Utilidad en Papel';
  }

  // Alerta de Crecimiento Empobrecedor (Overtrading)
  const ventasCrecieron = varVentasPct > 0.05;
  const feoNegativoOBajo = feoAct < 0 || (utilNetaAct > 0 && feoAct < utilNetaAct * 0.4);
  const capitalTrabajoDeteriorado = (ctnAct !== null && ctnAnt !== null && ctnAct < ctnAnt) || (rcAct !== null && (rcAct ?? 0) < 1.15);
  const alertaCrecimientoEmpobrecedor = ventasCrecieron && feoNegativoOBajo && (cxcFueAplicacion || invFueAplicacion);

  const detalleCrecimientoEmpobrecedor = alertaCrecimientoEmpobrecedor
    ? `ALERTA DE CRECIMIENTO EMPOBRECEDOR (Overtrading): Las ventas crecieron un ${fmtPct(varVentasPct)}, pero el Flujo de Efectivo Operativo ($${fmtNum(feoAct)}) no acompañó la expansión debido a una fuerte absorción de liquidez en cuentas por cobrar comerciales e inventarios. Vender más sin cobrar con rapidez está consumiendo el efectivo del negocio.`
    : null;

  const impactoCapitalTrabajo = `El Flujo Operativo neto de $${fmtNum(feoAct)} interactúa con un Capital de Trabajo Neto de $${fmtNum(ctnAct)}. ` +
    (feoAct > 0
      ? `La operación real produce liquidez líquida que fortalece el fondo de maniobra y respalda los compromisos con acreedores.`
      : `El déficit de flujo operativo erosiona el capital de trabajo disponible, forzando a financiar operaciones con pasivos comerciales o endeudamiento.`);

  const origenAplicacionCartera = cxcFueAplicacion
    ? `Las cuentas por cobrar representaron una APLICACIÓN de fondos por $${fmtNum(itemCxcEaf?.aplicacion)} (plazo de cobro: ${fmtNum(dCobAct, 1)} días), inmovilizando liquidez generada por ventas.`
    : `Las cuentas por cobrar aportaron un ORIGEN de fondos por $${fmtNum(itemCxcEaf?.origen)}, liberando liquidez hacia tesorería.`;

  const origenAplicacionInventarios = invFueAplicacion
    ? `Los inventarios constituyeron una APLICACIÓN de fondos por $${fmtNum(itemInvEaf?.aplicacion)} (permanencia: ${fmtNum(dInvAct, 1)} días), acumulando recursos en bodega.`
    : `Los inventarios liberaron fondos por $${fmtNum(itemInvEaf?.origen)}, optimizando la inversión en existencias.`;

  const cashFlowVsWorkingCapitalAndProfitability: CorrelationCashFlowWorkingCapital = {
    flujoOperativoEFE: feoAct,
    utilidadNeta: utilNetaAct,
    calidadUtilidadRatio: ratioCalidadCaja,
    diagnosticoCalidadCaja,
    impactoCapitalTrabajo,
    analisisCuentasComerciales: {
      diasCobro: dCobAct ?? null,
      diasInventario: dInvAct ?? null,
      origenAplicacionCartera,
      origenAplicacionInventarios,
    },
    alertaCrecimientoEmpobrecedor,
    detalleCrecimientoEmpobrecedor,
  };

  // ==========================================================================
  // 4. DETECCION DE CONTRADICCIONES Y TRAMPAS FINANCIERAS (RED FLAGS)
  // ==========================================================================
  const contradicciones: FinancialContradiction[] = [];

  // Contradiccion 1: Utilidad Contable vs. Destruccion de Caja Operativa
  if (utilNetaAct > 0 && feoAct < 0) {
    contradicciones.push({
      id: 'CONT-01-UTILIDAD-VS-CAJA',
      severidad: 'CRITICA',
      titulo: 'Divergencia Crítica: Utilidad Contable Positiva vs. Flujo Operativo Negativo',
      descripcion: `La empresa reporta una utilidad neta de $${fmtNum(utilNetaAct)}, pero las actividades operativas destruyeron $${fmtNum(Math.abs(feoAct))} en efectivo durante el ejercicio.`,
      evidencia: `Utilidad Neta: $${fmtNum(utilNetaAct)} | FEO (Flujo de Efectivo de Operación): $${fmtNum(feoAct)} | Aplicación en CXC/Inventarios: $${fmtNum((itemCxcEaf?.aplicacion ?? 0) + (itemInvEaf?.aplicacion ?? 0))}`,
      modulosInvolucrados: ['07-flujo-de-efectivo-efe', '01-razones-financieras', '06-origen-y-aplicacion-eaf'],
      riesgoAsociado: 'Riesgo de insolvencia técnica por ilusión de rentabilidad contable: la ganancia existe en devengado pero está atrapada en facturas por cobrar o inventario sin vender.',
      recomendacionInmediata: 'Frenar la concesión de crédito blando a clientes, condicionar nuevos pedidos a cobro inmediato y auditar existencias de baja rotación.',
    });
  } else if (utilNetaAct > 0 && feoAct > 0 && feoAct < utilNetaAct * 0.4) {
    contradicciones.push({
      id: 'CONT-01B-BAJA-CALIDAD-UTILIDAD',
      severidad: 'ALERTA',
      titulo: 'Baja Calidad de Ganancias: Flujo Operativo sustancialmente menor a Utilidad Contable',
      descripcion: `El flujo de caja de operación ($${fmtNum(feoAct)}) convierte menos del 40% de la utilidad neta contable ($${fmtNum(utilNetaAct)}) en dinero real.`,
      evidencia: `Ratio de Conversión de Caja: ${fmtPct(ratioCalidadCaja)} | Plazo Promedio Cobro: ${fmtNum(dCobAct, 1)} días | Días Inventario: ${fmtNum(dInvAct, 1)} días`,
      modulosInvolucrados: ['07-flujo-de-efectivo-efe', '04-sistema-dupont', '01-razones-financieras'],
      riesgoAsociado: 'Tensión gradual de tesorería y necesidad de endeudamiento a corto plazo para cubrir gastos operacionales regulares.',
      recomendacionInmediata: 'Establecer políticas de descuento por pronto pago e incentivos comerciales atados a recaudo efectivo.',
    });
  }

  // Contradiccion 2: ROE Alto Impulsado por Deuda Extrema con Baja Cobertura
  if (multCapAct && multCapAct > 2.5 && (reAct ?? 0) > 0.55) {
    const esCoberturaDebil = (cobIntAct ?? 999) < 2.5;
    contradicciones.push({
      id: 'CONT-02-ROE-APALANCADO-RIESGOSO',
      severidad: esCoberturaDebil ? 'CRITICA' : 'ALERTA',
      titulo: 'ROE Apalancado Artificialmente con Riesgo Estructural de Deuda',
      descripcion: `El atractivo ROE de ${fmtPct(roeAct)} está fundamentado principalmente en un multiplicador de capital de ${fmtNum(multCapAct)} (${fmtPct(reAct)} financiado por terceros), y no en la eficiencia operativa de los activos (ROA: ${fmtPct(roaAct)}).`,
      evidencia: `ROE: ${fmtPct(roeAct)} | ROA: ${fmtPct(roaAct)} | Multiplicador DuPont: ${fmtNum(multCapAct)} | Endeudamiento: ${fmtPct(reAct)} | Cobertura Intereses: ${fmtNum(cobIntAct)} veces`,
      modulosInvolucrados: ['04-sistema-dupont', '01-razones-financieras', '05-apalancamiento'],
      riesgoAsociado: 'Vulnerabilidad ante shock de tasas o descenso del EBIT: la carga fija de financiamiento puede devorar la rentabilidad patrimonial.',
      recomendacionInmediata: 'Destinar los flujos excedentes a desapalancar pasivos onerosos en lugar de repartir dividendos agresivos.',
    });
  }

  // Contradiccion 3: Exceso de Liquidez con Activos Ociosos y Baja Rotación
  if ((rcAct ?? 0) > 2.2 && (rotActAct ?? 0) < 1.0) {
    contradicciones.push({
      id: 'CONT-03-LIQUIDEZ-OCIOSA-ROTACION-BAJA',
      severidad: 'MODERADA',
      titulo: 'Exceso de Liquidez Corriente Inmovilizada frente a Rotación Lenta de Activos',
      descripcion: `La empresa exhibe una razón corriente muy holgada (${fmtNum(rcAct)} a 1), pero la rotación de activos totales es de apenas ${fmtNum(rotActAct)} veces, denotando costo de oportunidad por recursos inmovilizados.`,
      evidencia: `Razón Corriente: ${fmtNum(rcAct)} | Rotación Activos: ${fmtNum(rotActAct)} | Capital Trabajo Neto: $${fmtNum(ctnAct)}`,
      modulosInvolucrados: ['01-razones-financieras', '04-sistema-dupont', '08-planeacion-y-presupuestos'],
      riesgoAsociado: 'Destrucción de valor por costo de oportunidad y menor retorno potencial sobre los fondos de los accionistas.',
      recomendacionInmediata: 'Transferir saldos ociosos de cuentas corrientes hacia inversiones remuneradas a corto plazo o reinvertir en automatización comercial.',
    });
  }

  // Contradiccion 4: Alerta de Crecimiento Empobrecedor (Overtrading)
  if (alertaCrecimientoEmpobrecedor) {
    contradicciones.push({
      id: 'CONT-04-CRECIMIENTO-EMPOBRECEDOR',
      severidad: 'CRITICA',
      titulo: 'Paradoja de Crecimiento Empobrecedor: Ventas en Alza con Drenaje de Efectivo',
      descripcion: `Las ventas aumentaron un ${fmtPct(varVentasPct)}, pero el efectivo operacional cayó a $${fmtNum(feoAct)} debido al crecimiento desproporcionado de cartera (${fmtNum(dCobAct, 1)} días) o inventarios (${fmtNum(dInvAct, 1)} días).`,
      evidencia: `Crecimiento Ventas: ${fmtPct(varVentasPct)} | FEO: $${fmtNum(feoAct)} | Días de Cobro: ${fmtNum(dCobAct, 1)} días | Días de Inventario: ${fmtNum(dInvAct, 1)} días`,
      modulosInvolucrados: ['02-vertical-y-horizontal', '07-flujo-de-efectivo-efe', '06-origen-y-aplicacion-eaf', '08-planeacion-y-presupuestos'],
      riesgoAsociado: 'Asfixia financiera por expansión comercial descontrolada no fondeada con cobros rápidos.',
      recomendacionInmediata: 'Topar el cupo de crédito a clientes y exigir anticipos del 30% a 50% en nuevos pedidos antes de autorizar compras de materias primas.',
    });
  }

  // Contradiccion 5: GAO Alto con Margen de Seguridad Estrecho
  if (esGaoAlto && esMsEstrecho) {
    contradicciones.push({
      id: 'CONT-05-GAO-ALTO-MS-ESTRECHO',
      severidad: 'ALERTA',
      titulo: 'Fragilidad de Costos Fijos: Alto GAO Operando Cerca del Punto de Equilibrio',
      descripcion: `La estructura de costos fijos genera un GAO de ${fmtNum(gaoAct)}, mientras el margen de seguridad es de solo ${fmtPct(msPctAct)}. Un revés de mercado menor empujará a la empresa rápidamente a pérdidas netas.`,
      evidencia: `GAO: ${fmtNum(gaoAct)} | Margen de Seguridad: ${fmtPct(msPctAct)} ($${fmtNum(msMontoAct)}) | Punto de Equilibrio: $${fmtNum(peVentasAct)}`,
      modulosInvolucrados: ['05-apalancamiento', '03-punto-de-equilibrio', '08-planeacion-y-presupuestos'],
      riesgoAsociado: 'Altísima volatilidad de utilidades operativas ante caídas estacionales o coyunturales de ventas.',
      recomendacionInmediata: 'Variabilizar costos fijos mediante tercerización y fijar metas de ventas con un colchón mínimo del 30% sobre el punto de equilibrio.',
    });
  }

  // ==========================================================================
  // 5. PLAN DE ACCION PRIORIZADO (RECOMENDACIONES CONDICIONALES Y CRUZADAS)
  // ==========================================================================
  const planAccion: PrioritizedActionItem[] = [];

  // Regla 1 (ALTA): Tensión de Liquidez y Déficit de Capital de Trabajo Neto
  const tieneTensionLiquidez = (rcAct !== null && rcAct !== undefined && rcAct < 1.15) ||
    (paAct !== null && paAct !== undefined && paAct < 0.60) ||
    (ctnAct !== null && ctnAct !== undefined && ctnAct < 0);

  if (tieneTensionLiquidez) {
    planAccion.push({
      id: 'ACT-01-REPERFILAMIENTO-LIQUIDEZ-CTN',
      prioridad: 'ALTA',
      titulo: 'Reperfilamiento de Pasivos Corrientes y Recomposición de Capital de Trabajo',
      condicionActivada: `Razón Corriente (${fmtNum(rcAct)}) < 1,15 y Prueba Ácida (${fmtNum(paAct)}) con Capital de Trabajo ${ctnAct !== null && ctnAct < 0 ? `deficitario en -$${fmtNum(Math.abs(ctnAct))}` : `ajustado ($${fmtNum(ctnAct)})`}`,
      accion: `Reestructurar la deuda bancaria de corto plazo negociando traslados hacia pasivos de mediano y largo plazo (3 a 5 años) para aliviar la presión de amortizaciones inmediatas. En paralelo, ampliar los acuerdos de crédito con proveedores estratégicos en 15 a 30 días adicionales, reconstituyendo el Capital de Trabajo Neto a terreno positivo y asegurando una Razón Corriente meta no menor a 1,25x.`,
      impactoEsperado: 'Mitigación inmediata del riesgo de insolvencia a corto plazo, liberación de holgura en tesorería y preservación de la calificación crediticia de la firma.',
      plazo: 'Inmediato (0-30 días)',
      modulosRelacionados: ['Razones Financieras', 'Flujo de Efectivo EFE', 'Planeación y Presupuestos'],
    });
  }

  // Regla 2 (ALTA): Margen Neto Comprimido frente a Alta Rotación de Activos (DuPont)
  const margenComprimido = mNetoAct !== null && mNetoAct !== undefined && mNetoAct < 0.08;
  if (margenComprimido || calidadRendimiento === 'Impulsado por Rotación') {
    planAccion.push({
      id: 'ACT-02-EXPANSION-MARGEN-NETO',
      prioridad: 'ALTA',
      titulo: 'Expansión del Margen Neto y Optimización de Costos de Ventas (Estrategia Volumen-Margen)',
      condicionActivada: `Margen Neto (${fmtPct(mNetoAct)}) comprimido frente a alta Rotación de Activos (${fmtNum(rotActAct)} veces)`,
      accion: `Capitalizar la alta rotación y productividad de activos (${fmtNum(rotActAct)}x) para negociar descuentos por volumen de compra de materias primas e insumos (2% a 3,5% de ahorro en Costo de Ventas). Adicionalmente, ejecutar un saneamiento de gastos de administración y ventas para elevar el Margen Neto hacia un rango objetivo del 7% al 9%, evitando que el alto esfuerzo de ventas se diluya en el resultado neto.`,
      impactoEsperado: 'Incremento proyectado de 1,5 a 2,5 puntos porcentuales en el margen neto, traduciéndose en una mayor generación de utilidad neta y fortalecimiento patrimonial.',
      plazo: 'Corto Plazo (1-3 meses)',
      modulosRelacionados: ['Sistema DuPont', 'Vertical y Horizontal', 'Punto de Equilibrio'],
    });
  }

  // Regla 3 (MEDIA): GAO Alto con Presión sobre Punto de Equilibrio
  if (esGaoAlto) {
    planAccion.push({
      id: 'ACT-03-FLEXIBILIZACION-COSTOS-FIJOS',
      prioridad: 'MEDIA',
      titulo: 'Flexibilización de Costos de Estructura y Protección del Margen de Seguridad',
      condicionActivada: `GAO (${fmtNum(gaoAct)}) > 1,60 frente a Punto de Equilibrio de $${fmtNum(peVentasAct)}`,
      accion: `Auditar los gastos fijos de administración, logística y ventas reflejados en el Estado de Resultados para convertirlos en esquemas variables (ej: comisiones sobre recaudo efectivo en lugar de sueldos fijos elevados, tercerización logística flexible). Esto reducirá el Punto de Equilibrio de $${fmtNum(peVentasAct)} y expandirá el Margen de Seguridad por encima del 35%.`,
      impactoEsperado: 'Mayor resiliencia operativa y disminución sustancial de la sensibilidad de la utilidad operativa (EBIT) ante desaceleraciones o estacionalidad en la facturación.',
      plazo: 'Corto Plazo (1-3 meses)',
      modulosRelacionados: ['Apalancamiento', 'Punto de Equilibrio', 'Vertical y Horizontal'],
    });
  }

  // Regla 4 (MEDIA): Optimización de Estructura de Capital y Reducción del Costo Financiero
  const endeudamientoElevado = (reAct ?? 0) > 0.45;
  if (endeudamientoElevado || esGafAlto) {
    planAccion.push({
      id: 'ACT-04-DESENDEUDAMIENTO-SELECTIVO',
      prioridad: 'MEDIA',
      titulo: 'Desendeudamiento Selectivo y Cobertura de Tasa de Interés',
      condicionActivada: `Razón de Endeudamiento (${fmtPct(reAct)}) > 45% con Cobertura de Intereses de ${fmtNum(cobIntAct)} veces`,
      accion: `Canalizar una porción del flujo operativo neto generado ($${fmtNum(feoAct)}) hacia la amortización anticipada de créditos bancarios con mayores tasas de interés efectivas. Simultáneamente, concertar con la banca mecanismos de tasa fija o derivados de cobertura para proteger el costo de la deuda frente a incrementos en las tasas de referencia del mercado.`,
      impactoEsperado: 'Reducción sostenida del gasto financiero en el Estado de Resultados, mitigación del GAF y disminución paulatina del apalancamiento global hacia una franja del 40-45%.',
      plazo: 'Mediano Plazo (3-6 meses)',
      modulosRelacionados: ['Razones Financieras', 'Apalancamiento', 'Flujo de Efectivo EFE'],
    });
  }

  // Regla 5 (MEDIA): Optimización del Ciclo de Cobranza y Gestión de Inventarios
  const cicloComercialActivo = (dCobAct !== null && dCobAct !== undefined && dCobAct > 30) ||
    (dInvAct !== null && dInvAct !== undefined && dInvAct > 40) ||
    cxcFueAplicacion || invFueAplicacion;

  if (cicloComercialActivo) {
    planAccion.push({
      id: 'ACT-05-SINCRONIZACION-CICLO-EFECTIVO',
      prioridad: 'MEDIA',
      titulo: 'Sincronización del Ciclo de Conversión de Efectivo (Cobranzas e Inventarios)',
      condicionActivada: `Periodo Promedio de Cobro (${fmtNum(dCobAct, 1)} días) y Permanencia de Inventarios (${fmtNum(dInvAct, 1)} días) absorbiendo recursos en EAF`,
      accion: `Implementar una política activa de gestión de cobro incorporando descuentos por pronto pago (2/10 neto 30) y scoring preventivo de crédito a clientes. Complementariamente, adoptar un modelo ABC de existencias y pedidos por lote económico (EOQ) para liquidar ítems de baja rotación en bodega, liberando liquidez inmovilizada hacia tesorería.`,
      impactoEsperado: 'Reducción de 8 a 15 días en el Ciclo de Conversión de Efectivo (CCC) y conversión más veloz de ventas en saldo líquido disponible.',
      plazo: 'Inmediato (0-30 días)',
      modulosRelacionados: ['Razones Financieras', 'Origen y Aplicación EAF', 'Flujo de Efectivo EFE'],
    });
  }

  // Regla 6 (ESTRATÉGICA): Blindaje Presupuestario Maestro y Fondo de Reserva de Tesorería
  planAccion.push({
    id: 'ACT-06-GOBERNANZA-PRESUPUESTAL-CAJA',
    prioridad: 'ESTRATEGICA',
    titulo: 'Institucionalización del Control Presupuestario Mensual y Saldo Mínimo de Seguridad',
    condicionActivada: `Integración multidimensional entre Punto de Equilibrio mensual, Flujo de Efectivo y Presupuesto Maestro`,
    accion: `Establecer un Comité de Control Financiero y Presupuestal mensual para monitorear desviaciones entre lo presupuestado y lo devengado real. Fijar una política de Saldo Mínimo de Seguridad en Caja equivalente a 45 días de costos y gastos fijos de operación, protegiendo las operaciones frente a desfases transitorios de ingresos sin recurrir a endeudamiento no programado.`,
    impactoEsperado: 'Cero déficit imprevisto de tesorería, rigurosa disciplina financiera corporativa y sostenibilidad patrimonial a largo plazo.',
    plazo: 'Mediano Plazo (3-6 meses)',
    modulosRelacionados: ['Planeación y Presupuestos', 'Flujo de Efectivo EFE', 'Proforma y FER'],
  });

  // Regla Especial Adicional: FEO Negativo o Trampa de Caja si llegara a aplicar
  if (diagnosticoCalidadCaja === 'Trampa de Utilidad en Papel' || feoAct < 0) {
    planAccion.unshift({
      id: 'ACT-CRIT-SANEAMIENTO-CAJA-OPERATIVA',
      prioridad: 'ALTA',
      titulo: 'Saneamiento Crítico de la Conversión de Utilidad Contable en Caja Líquida',
      condicionActivada: `Flujo Operativo EFE ($${fmtNum(feoAct)}) < 0 o divergente frente a Utilidad Neta ($${fmtNum(utilNetaAct)})`,
      accion: `Detener ventas a crédito a clientes con mora mayor a 30 días y exigir anticipos mínimos del 40% en nuevas órdenes. Congelar compras de inventario no esencial hasta restablecer un flujo de caja operativo mensual positivo.`,
      impactoEsperado: 'Recuperación de liquidez inmediata y eliminación de la brecha entre ganancia en papel y dinero real en bancos.',
      plazo: 'Inmediato (0-30 días)',
      modulosRelacionados: ['Flujo de Efectivo EFE', 'Origen y Aplicación EAF', 'Razones Financieras'],
    });
  }

  // Regla Especial Adicional: Exceso de Liquidez Ociosa
  if ((rcAct ?? 0) > 2.2 && (rotActAct ?? 0) < 1.0) {
    planAccion.push({
      id: 'ACT-ESP-RENTABILIZACION-FONDOS-OCIOSOS',
      prioridad: 'ESTRATEGICA',
      titulo: 'Programa de Inversión y Rentabilización de Fondos Ociosos',
      condicionActivada: `Razón Corriente (${fmtNum(rcAct)}) > 2,20 con baja rotación de activos (${fmtNum(rotActAct)}x)`,
      accion: `Diseñar una política de colocación de tesorería a corto plazo (fondos a la vista o depósitos remunerados de alta liquidez) para rentabilizar el exceso de capital de trabajo, reduciendo el costo de oportunidad del capital estéril.`,
      impactoEsperado: 'Generación de ingresos financieros no operacionales y optimización del retorno sobre el activo total.',
      plazo: 'Mediano Plazo (3-6 meses)',
      modulosRelacionados: ['Razones Financieras', 'Planeación y Presupuestos'],
    });
  }

  // ==========================================================================
  // 6. DIAGNOSTICO GLOBAL Y PERFIL CORPORATIVO
  // ==========================================================================
  let saludFinancieraSemaforo: HealthStatus = 'VERDE_OPTIMO';
  if (contradicciones.some(c => c.severidad === 'CRITICA')) {
    saludFinancieraSemaforo = 'ROJO_VULNERABLE';
  } else if (contradicciones.some(c => c.severidad === 'ALERTA') || (reAct ?? 0) > 0.65 || (cobIntAct ?? 99) < 2.0) {
    saludFinancieraSemaforo = 'AMARILLO_PRECAUCION';
  }

  let perfilCorporativo = 'Estructura Equilibrada con Generación Sólida';
  if (saludFinancieraSemaforo === 'ROJO_VULNERABLE') {
    perfilCorporativo = diagnosticoCalidadCaja === 'Trampa de Utilidad en Papel'
      ? 'Rentabilidad Contable con Vulnerabilidad Severa de Caja (Trampa de Liquidez)'
      : 'Expansión Apalancada con Tensión Estructural de Solvencia';
  } else if (saludFinancieraSemaforo === 'AMARILLO_PRECAUCION') {
    perfilCorporativo = esGafAlto && (reAct ?? 0) > 0.45
      ? 'Apalancamiento Sensible con Dependencia de Estabilidad de Tasas'
      : (rcAct ?? 0) > 2.0
      ? 'Solvencia Holgada con Excedentes de Capital Ocioso'
      : 'Operación Estable con Oportunidades de Eficiencia en Capital de Trabajo';
  }

  const sintesisEjecutiva = `La empresa muestra una ${perfilCorporativo.toLowerCase()}. ` +
    `La rentabilidad patrimonial (ROE del ${fmtPct(roeAct)}) responde a un motor de ${motorPrincipalDuPont.toLowerCase()}, ` +
    `respaldada por un margen neto de ${fmtPct(mNetoAct)} y una rotación de activos de ${fmtNum(rotActAct)} veces. ` +
    `En el frente de solvencia y riesgo, el endeudamiento se sitúa en ${fmtPct(reAct)} con un GAF de ${fmtNum(gafAct)} y cobertura de intereses de ${fmtNum(cobIntAct)} veces. ` +
    `Respecto a la tesorería real, la operación generó un flujo neto de efectivo de $${fmtNum(feoAct)} frente a una utilidad neta contable de $${fmtNum(utilNetaAct)}, ` +
    (feoAct > 0
      ? `evidenciando una conversión de ganancias en caja líquida efectiva.`
      : `revelando una brecha de caja que exige sincronizar los cobros y la rotación de bodega.`);

  const resumenPuntosCriticos = [
    `ROE DuPont de ${fmtPct(roeAct)} impulsado por ${motorPrincipalDuPont}.`,
    `Apalancamiento: GAO de ${fmtNum(gaoAct)}, GAF de ${fmtNum(gafAct)} con cobertura de intereses de ${fmtNum(cobIntAct)} veces.`,
    `Punto de Equilibrio en $${fmtNum(peVentasAct)} con Margen de Seguridad del ${fmtPct(msPctAct)}.`,
    `Flujo de Efectivo de Operación en $${fmtNum(feoAct)} (${diagnosticoCalidadCaja}).`,
    `${contradicciones.length} contradicciones o inconsistencias financieras detectadas para resolución.`,
  ];

  // Calculo de Scores de Pilares (0 - 100)
  const scoreRentabilidad = Math.min(100, Math.max(10, Math.round((safeNumber(roeAct) * 100 * 2.5) + (safeNumber(mNetoAct) * 100 * 2))));
  const scoreLiquidez = Math.min(100, Math.max(10, Math.round(
    ((rcAct ?? 1) >= 1.2 && (rcAct ?? 1) <= 2.0 ? 90 : (rcAct ?? 1) > 2.0 ? 70 : 40)
  )));
  const scoreSolvencia = Math.min(100, Math.max(10, Math.round(
    (1 - safeNumber(reAct)) * 70 + Math.min(30, (cobIntAct ?? 1) * 6)
  )));
  const scoreEficiencia = Math.min(100, Math.max(10, Math.round(
    safeNumber(rotActAct) * 45 + ((dCobAct ?? 60) < 60 ? 30 : 15)
  )));
  const scoreCaja = Math.min(100, Math.max(10, Math.round(
    feoAct > utilNetaAct ? 95 : feoAct > 0 ? 75 : 25
  )));

  return {
    diagnosticoGlobal: {
      perfilCorporativo,
      saludFinancieraSemaforo,
      sintesisEjecutiva,
      resumenPuntosCriticos,
      pilaresClave: {
        rentabilidad: {
          estado: scoreRentabilidad >= 75 ? 'Excelente' : scoreRentabilidad >= 50 ? 'Aceptable' : 'Vulnerable',
          score: scoreRentabilidad,
          comentario: `Margen Neto de ${fmtPct(mNetoAct)} y ROE de ${fmtPct(roeAct)}.`,
        },
        liquidez: {
          estado: scoreLiquidez >= 75 ? 'Solvente' : scoreLiquidez >= 50 ? 'Ajustada' : 'En Riesgo',
          score: scoreLiquidez,
          comentario: `Razón Corriente de ${fmtNum(rcAct)} con CTN de $${fmtNum(ctnAct)}.`,
        },
        solvencia: {
          estado: scoreSolvencia >= 75 ? 'Robusta' : scoreSolvencia >= 50 ? 'Moderada' : 'Apalancada',
          score: scoreSolvencia,
          comentario: `Endeudamiento de ${fmtPct(reAct)} y Cobertura de ${fmtNum(cobIntAct)} veces.`,
        },
        eficienciaOperativa: {
          estado: scoreEficiencia >= 75 ? 'Alta' : scoreEficiencia >= 50 ? 'Media' : 'Baja',
          score: scoreEficiencia,
          comentario: `Rotación de activos de ${fmtNum(rotActAct)} veces con ${fmtNum(dCobAct, 1)} días de cobro.`,
        },
        calidadFlujoCaja: {
          estado: scoreCaja >= 75 ? 'Sólida' : scoreCaja >= 50 ? 'Regular' : 'Crítica',
          score: scoreCaja,
          comentario: `FEO de $${fmtNum(feoAct)} (${diagnosticoCalidadCaja}).`,
        },
      },
    },
    matrizCorrelacion: {
      dupontVsRatios,
      leverageVsBreakEvenAndBudget,
      cashFlowVsWorkingCapitalAndProfitability,
    },
    contradiccionesDetectadas: contradicciones,
    planAccionPriorizado: planAccion,
  };
}

/**
 * Alias requerido por especificaciones de arquitectura
 */
export const cross_financial_analysis = crossFinancialAnalysis;
