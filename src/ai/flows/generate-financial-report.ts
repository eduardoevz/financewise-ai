'use server';

/**
 * @fileOverview A flow for generating structured financial reports with fallback resilience.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { crossFinancialAnalysis, type CrossFinancialAnalysisResult } from '@/lib/finance-calculations';

const IndicatorInsightSchema = z.object({
  indicador: z.string().describe('Nombre del indicador financiero o concepto analizado (ej. "Razón Corriente", "Prueba Ácida", "Capital de Trabajo Neto", "Días de Inventario", "Periodo Promedio de Cobro", "Rotación de Activos Totales", "Razón de Endeudamiento", "Cobertura de Intereses", "Margen Neto", "ROE DuPont"). Solo el nombre limpio, sin números entre paréntesis ni viñetas.'),
  resultado: z.string().optional().describe('Comportamiento numérico y variación cuantitativa real comprobada del período anterior al actual.'),
  causa: z.string().optional().describe('Causa operativa, comercial o contable comprobada que originó dicha variación.'),
  implicacion: z.string().optional().describe('Implicación económica y riesgo financiero real o costo de oportunidad asociado.'),
  hallazgo: z.string().optional().describe('Equivalente a resultado para retrocompatibilidad.'),
  riesgo: z.string().optional().describe('Equivalente a implicacion para retrocompatibilidad.'),
});
export type IndicatorInsight = z.infer<typeof IndicatorInsightSchema>;

const SectionAnalysisSchema = z.object({
  resumen: z.string().optional().describe('Síntesis ejecutiva de la sección en 1-2 oraciones directas.'),
  insights: z.array(IndicatorInsightSchema).describe('Lista de hallazgos y riesgos estructurados por cada indicador clave analizado en esta sección.'),
  diagnostico: z.string().optional().describe('Diagnóstico analítico profundo y exclusivo para este módulo o temática financiera.'),
  recomendaciones: z.array(z.string()).optional().describe('Lista de recomendaciones estratégicas específicas y cuantificadas para este módulo, en viñetas directas.'),
});
export type SectionAnalysis = z.infer<typeof SectionAnalysisSchema>;

const SummaryAnalysisSchema = z.object({
  diagnostico: z.string().describe('Diagnóstico financiero integral y consolidado de la empresa.'),
  recomendaciones: z.array(z.string()).describe('Lista de recomendaciones estratégicas específicas y cuantificadas para la empresa, formuladas para mostrarse en viñetas directas.'),
});
export type SummaryAnalysis = z.infer<typeof SummaryAnalysisSchema>;

const FinancialAnalysisSchema = z.object({
  liquidity: SectionAnalysisSchema.describe('Análisis de liquidez (Razón Corriente, Razón Rápida, Capital de Trabajo Neto) con hallazgo, riesgo, diagnóstico y recomendaciones.'),
  activity: SectionAnalysisSchema.describe('Análisis de actividad y eficiencia (Rotación y Días de Inventario, Rotación y Días de Cobro, Rotación de Activos Totales) con hallazgo, riesgo, diagnóstico y recomendaciones.'),
  debt: SectionAnalysisSchema.describe('Análisis de endeudamiento y solvencia (Razón de Endeudamiento, Deuda a Capital, Cobertura de Intereses) con hallazgo, riesgo, diagnóstico y recomendaciones.'),
  profitability: SectionAnalysisSchema.describe('Análisis de rentabilidad (Margen Bruto, Operativo, Neto, ROA, ROE) con hallazgo, riesgo, diagnóstico y recomendaciones.'),
  dupont: SectionAnalysisSchema.describe('Análisis del Sistema DuPont (Margen Neto × Rotación de Activos × Multiplicador de Capital = ROE) con hallazgo, riesgo, diagnóstico y recomendaciones.'),
  verticalHorizontal: SectionAnalysisSchema.optional().describe('Análisis de las variaciones horizontales y concentración vertical con hallazgo, riesgo, diagnóstico y recomendaciones.'),
  breakEven: SectionAnalysisSchema.optional().describe('Análisis del Punto de Equilibrio y Margen de Seguridad con hallazgo, riesgo, diagnóstico y recomendaciones.'),
  leverage: SectionAnalysisSchema.optional().describe('Análisis de los Grados de Apalancamiento (GAO, GAF, GAT) con hallazgo, riesgo, diagnóstico y recomendaciones.'),
  eaf: SectionAnalysisSchema.describe('Análisis de los principales Orígenes y Aplicaciones de Fondos con hallazgo, riesgo, diagnóstico y recomendaciones.'),
  efe: SectionAnalysisSchema.optional().describe('Análisis del Estado de Flujo de Efectivo si existe.'),
  summary: SummaryAnalysisSchema.describe('Diagnóstico consolidado y lista de recomendaciones en viñetas.'),
  crossAnalysis: z.any().optional().describe('Resultados del Motor de Síntesis Cruzada: perfil corporativo, correlaciones entre módulos, contradicciones financieras y plan de acción priorizado.'),
  recommendedPvuActual: z.number().optional().describe('Precio de Venta Unitario (PVU) estratégico propuesto para el Periodo Actual tras analizar el documento.'),
  recommendedPvuAnterior: z.number().optional().describe('Precio de Venta Unitario (PVU) estratégico propuesto para el Periodo Anterior tras analizar el documento.'),
  recommendedPvuRationale: z.string().optional().describe('Explicación y justificación del PVU de ambos periodos, explicando la variación y su impacto en rentabilidad y punto de equilibrio.'),
});

const EAFItemSchema = z.object({
  cuenta: z.string(),
  periodoActual: z.number().optional(),
  periodoAnterior: z.number().optional(),
  cambio: z.number().optional(),
  origen: z.number().optional(),
  aplicacion: z.number().optional(),
});

const EAFSchema = z.object({
  activos: z.array(EAFItemSchema).describe("Lista de las cuentas de Activos del EAF."),
  pasivos: z.array(EAFItemSchema).describe("Lista de las cuentas de Pasivos del EAF."),
  capitalContable: z.array(EAFItemSchema).describe("Lista de las cuentas de Capital Contable del EAF."),
  totalOrigen: z.number().optional(),
  totalAplicacion: z.number().optional(),
});

const EFEItemSchema = z.object({
  cuenta: z.string().describe("Nombre de la cuenta o partida."),
  monto: z.number().optional().describe("Monto correspondiente a la cuenta. Positivo para entradas, negativo para salidas."),
});

const EstadoFlujoEfectivoSchema = z.object({
  operacion: z.array(EFEItemSchema).describe("Lista de flujos de actividades de operación."),
  totalOperacion: z.number().optional().describe("Flujo neto de efectivo de actividades de operación."),
  inversion: z.array(EFEItemSchema).describe("Lista de flujos de actividades de inversión."),
  totalInversion: z.number().optional().describe("Flujo neto de efectivo de actividades de inversión."),
  financiamiento: z.array(EFEItemSchema).describe("Lista de flujos de actividades de financiamiento."),
  totalFinanciamiento: z.number().optional().describe("Flujo neto de efectivo de actividades de financiamiento."),
  aumentoNetoEfectivo: z.number().optional().describe("Aumento o disminución neta de efectivo."),
  efectivoInicioPeriodo: z.number().optional().describe("Efectivo al inicio del periodo."),
  efectivoFinalPeriodo: z.number().optional().describe("Efectivo al final del periodo."),
});

const BreakEvenPeriodSchema = z.object({
  isAvailable: z.boolean().optional(),
  ventas: z.number().nullable().optional(),
  costosVariables: z.number().nullable().optional(),
  costosFijos: z.number().nullable().optional(),
  margenContribucion: z.number().nullable().optional(),
  razonMargenContribucion: z.number().nullable().optional(),
  puntoEquilibrioVentas: z.number().nullable().optional(),
  margenSeguridadMonto: z.number().nullable().optional(),
  margenSeguridadPorcentaje: z.number().nullable().optional(),
});

const BreakEvenSchema = z.object({
  periodoActual: BreakEvenPeriodSchema.optional(),
  periodoAnterior: BreakEvenPeriodSchema.optional(),
});

const LeveragePeriodSchema = z.object({
  isAvailable: z.boolean().optional(),
  gao: z.number().nullable().optional(),
  gaf: z.number().nullable().optional(),
  gat: z.number().nullable().optional(),
  margenContribucion: z.number().nullable().optional(),
  utilidadOperativa: z.number().nullable().optional(),
  utilidadAntesImpuestos: z.number().nullable().optional(),
});

const LeverageSchema = z.object({
  periodoActual: LeveragePeriodSchema.optional(),
  periodoAnterior: LeveragePeriodSchema.optional(),
});

const GenerateFinancialReportInputSchema = z.object({
  financialData: z.object({
    balanceSheet: z.object({
      periodoActual: z.record(z.number()),
      periodoAnterior: z.record(z.number()),
    }),
    incomeStatement: z.object({
      periodoActual: z.record(z.number()),
      periodoAnterior: z.record(z.number()),
    }),
  }),
  ratios: z.any(),
  breakEven: BreakEvenSchema.optional(),
  leverage: LeverageSchema.optional(),
  eaf: EAFSchema.optional(),
  efe: EstadoFlujoEfectivoSchema.optional(),
});
export type GenerateFinancialReportInput = z.infer<typeof GenerateFinancialReportInputSchema>;

const GenerateFinancialReportOutputSchema = z.object({
  analysis: FinancialAnalysisSchema.describe('Objeto con el análisis financiero estructurado por indicador y diagnóstico general.'),
});
export type GenerateFinancialReportOutput = z.infer<typeof GenerateFinancialReportOutputSchema>;

export async function generateFinancialReport(input: GenerateFinancialReportInput): Promise<GenerateFinancialReportOutput> {
  return generateFinancialReportFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateFinancialReportPrompt',
  input: {
    schema: z.object({
      balanceSheetActual: z.string(),
      balanceSheetAnterior: z.string(),
      incomeStatementActual: z.string(),
      incomeStatementAnterior: z.string(),
      ratios: z.string(),
      dupont: z.string(),
      breakEven: z.string(),
      leverage: z.string(),
      eaf: z.string(),
      efe: z.string(),
      crossAnalysis: z.string().optional(),
    })
  },
  output: { schema: GenerateFinancialReportOutputSchema },
  prompt: `Actúa como un Director Financiero (CFO) y analista financiero experto de alto nivel.
Tu tarea es analizar exhaustiva y objetivamente los datos financieros provistos y generar diagnósticos con HALLAZGOS y RIESGOS específicos por cada indicador, y un DIAGNÓSTICO y RECOMENDACIONES finales en viñetas TOTALMENTE DIFERENCIADAS, CONDICIONALES Y CRUZADAS.

REGLAS OBLIGATORIAS:

1. ESTRUCTURA EXCLUSIVA Y DIFERENCIADA POR SECCIÓN:
   - Para CADA una de las secciones ('liquidity', 'activity', 'debt', 'profitability', 'dupont', 'verticalHorizontal', 'breakEven', 'leverage', 'eaf'):
     * 'resumen': Síntesis concisa de 1 a 2 oraciones.
     * 'insights': Array de objetos con { indicador, hallazgo, riesgo }.
     * 'diagnostico': Párrafo de diagnóstico analítico profundo, técnico y EXCLUSIVO sobre el tema específico de esa sección (NUNCA uses el mismo diagnóstico en diferentes secciones).
     * 'recomendaciones': Array de 2 a 4 recomendaciones en viñetas directas orientadas 100% a la temática de esa sección.
   - Para 'summary': Diagnóstico ejecutivo global consolidado y recomendaciones estratégicas corporativas.

2. CORRELACIÓN CRUZADA MULTIMÓDULO Y CONDICIONALIDAD (MOTOR DE SÍNTESIS CRUZADA):
   - NUNCA generes recomendaciones aisladas ni genéricas. Debes cruzar obligatoriamente los resultados entre módulos:
     * DUPONT vs. RAZONES FINANCIERAS: Conecta el ROE (Margen Neto × Rotación × Multiplicador) con las razones de liquidez, actividad y endeudamiento para explicar la causa raíz del rendimiento. Si el ROE creció por deuda o si está deprimido por lenta rotación de inventarios/cartera, indícalo explícitamente.
     * APALANCAMIENTO vs. PUNTO DE EQUILIBRIO Y PRESUPUESTOS: Cruza GAO, GAF y GAT con el Punto de Equilibrio y el Margen de Seguridad. Si el Endeudamiento > 50% y el GAF es alto, la recomendación DEBE ligar el riesgo de tasa de interés directamente con las proyecciones de caja de Planeación y Presupuestos (estableciendo un colchón de saldo mínimo de caja para el servicio de deuda).
     * FLUJO DE EFECTIVO vs. CAPITAL DE TRABAJO Y RENTABILIDAD: Si las ventas crecen pero el Flujo de Efectivo Operativo es negativo o muy inferior a la utilidad neta, ALERTA la trampa de utilidad en papel y problemas de cobro o inventarios retenidos (Crecimiento Empobrecedor / Overtrading).

3. COHERENCIA ESTRICTA CON LA DIRECCIÓN DEL CAMBIO:
   - COBRANZAS: Si los Días de Cobro disminuyeron (ej. de 61.3 a 60.8 días), la cobranza MEJORÓ. NUNCA digas que empeoró.
   - INVENTARIOS: Si los Días de Inventario aumentaron (ej. de 84 a 89 días), el inventario rota más lento.
   - EXCESO DE LIQUIDEZ Y ACTIVOS OCIOSOS: Una Razón Corriente muy alta (ej. > 2.0 o 2.42) refleja holgura pero DEBES MENCIONAR activos ociosos o recursos inmovilizados con costo de oportunidad.
   - RENTABILIDAD: Si el margen neto o ROE subió, señala la causa real. Si cayó, identifica la partida de costo/gasto que lo erosionó.

4. REGLA ESTRICTA DE FORMATO NUMÉRICO (PROHIBICIÓN DE LA LETRA 'x'):
   - NUNCA uses la letra 'x' pegada a los números ni como sufijo multiplicador (ej. NUNCA escribas '2.42x', '1.15x', '0.85x' ni '1.45x').
   - Escribe todos los números de forma limpia (ej. '2,42', '1,15') o utiliza la palabra 'veces' cuando te refieras a rotación o cobertura (ej. 'rotó 5,20 veces' o 'cubre 3,10 veces los intereses').

5. EXPLICACIÓN OBLIGATORIA DE SIGLAS Y ABREVIATURAS ENTRE PARÉNTESIS:
   - Toda sigla o abreviatura técnica financiera que emplees (ej. ROE, ROA, GAO, GAF, GAT, EBIT, EAF, EFE, PVU, PE, MS, CTN) DEBE ir acompañada inmediatamente entre paréntesis de su significado en español.

6. PROFUNDIDAD DEL ANÁLISIS ECONÓMICO (NO SOLO REPETIR RESULTADOS):
   - Explica con rigor qué significa cada cifra para la salud financiera de la empresa, qué factor operacional o contable lo generó ('causa') y cuál es su implicación estratégica, riesgo o costo de oportunidad concreto ('implicacion' / 'riesgo').

7. SECCIONES A ANALIZAR:
   - 'liquidity': Razón Corriente, Prueba Ácida y Capital de Trabajo Neto - CTN.
   - 'activity': Rotación y Días de Inventario, Rotación y Días de Cobro, y Rotación de Activos Totales.
   - 'debt': Razón de Endeudamiento, Razón Deuda a Capital y Cobertura de Intereses.
   - 'profitability': Margen Bruto, Margen Operativo, Margen Neto, ROA (Rentabilidad sobre los Activos) y ROE (Rentabilidad sobre el Patrimonio).
   - 'dupont': Desglosar en 4 inductores: Margen Neto (Eficiencia Operativa), Rotación de Activos (Eficiencia en Uso de Activos), Multiplicador de Capital (Apalancamiento Financiero) y Desglose DuPont del ROE (Rentabilidad sobre el Patrimonio).
   - 'verticalHorizontal': Dividir OBLIGATORIAMENTE en 4 fichas estructuradas organizadas por Balance General y Estado de Resultados.
   - 'breakEven': Punto de Equilibrio en Ventas - PE (Punto de Equilibrio), Margen de Seguridad - MS (Margen de Seguridad) y Precios Unitarios propuestos ('recommendedPvuActual', 'recommendedPvuAnterior', 'recommendedPvuRationale').
   - 'leverage': Apalancamiento Operativo - GAO, Financiero - GAF y Total - GAT.
   - 'eaf': Fuentes y Orígenes de Fondos - EAF y Usos y Aplicaciones de Fondos - EAF.
   - 'efe': Flujo Operativo, Inversión, Financiamiento y Variación Neta de Efectivo.
   - 'summary': 'diagnostico' consolidado integrando el Perfil Corporativo y 'recomendaciones' condicionales cruzadas de alto impacto.

DATOS FINANCIEROS SUMINISTRADOS (JSON):
- Balance General (Periodo Actual): {{{balanceSheetActual}}}
- Balance General (Periodo Anterior): {{{balanceSheetAnterior}}}
- Estado de Resultados (Periodo Actual): {{{incomeStatementActual}}}
- Estado de Resultados (Periodo Anterior): {{{incomeStatementAnterior}}}
- Ratios Financieros: {{{ratios}}}
- Sistema DuPont Desglosado: {{{dupont}}}
- Punto de Equilibrio y Margen de Seguridad: {{{breakEven}}}
- Apalancamiento (GAO, GAF, GAT): {{{leverage}}}
- Estado de Origen y Aplicación de Fondos (EAF): {{{eaf}}}
- Estado de Flujo de Efectivo (EFE): {{{efe}}}
- Motor de Síntesis Cruzada (Diagnóstico Global, Contradicciones y Correlaciones): {{{crossAnalysis}}}

Genera la respuesta estrictamente en el formato JSON requerido.`,
});

const candidateModels = [
  'googleai/gemini-3.8-flash',
  'googleai/gemini-3.1-pro-preview',
];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Generates an intelligent, deterministic financial analysis when AI endpoints are temporarily unavailable (e.g. 503 Service Unavailable)
 */
function generateDeterministicFallback(input: GenerateFinancialReportInput): GenerateFinancialReportOutput {
  const { ratios, breakEven, leverage, financialData, eaf, efe } = input;
  const crossResult = crossFinancialAnalysis({ financialData, ratios, breakEven, leverage, eaf, efe });

  const num = (v?: number | null, decimals = 2) => {
    if (v === undefined || v === null || !isFinite(v)) return '-';
    return v.toLocaleString('es-ES', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  };

  const pct = (v?: number | null, decimals = 2) => {
    if (v === undefined || v === null || !isFinite(v)) return '-';
    return `${(v * 100).toFixed(decimals)}%`;
  };

  const rcAct = ratios?.razon_circulante?.periodoActual;
  const rcAnt = ratios?.razon_circulante?.periodoAnterior;
  const paAct = ratios?.razon_rapida?.periodoActual;
  const paAnt = ratios?.razon_rapida?.periodoAnterior;
  const ctnAct = ratios?.capital_de_trabajo_neto?.periodoActual;
  const ctnAnt = ratios?.capital_de_trabajo_neto?.periodoAnterior;

  const dInvAct = ratios?.dias_inventario?.periodoActual;
  const dInvAnt = ratios?.dias_inventario?.periodoAnterior;
  const dCobAct = ratios?.dias_cobro?.periodoActual ?? ratios?.periodo_promedio_cobro?.periodoActual;
  const dCobAnt = ratios?.dias_cobro?.periodoAnterior ?? ratios?.periodo_promedio_cobro?.periodoAnterior;
  const rotActTotAct = ratios?.rotacion_activos_totales?.periodoActual;
  const rotActTotAnt = ratios?.rotacion_activos_totales?.periodoAnterior;

  const endAct = ratios?.razon_endeudamiento?.periodoActual;
  const endAnt = ratios?.razon_endeudamiento?.periodoAnterior;
  const cobIntAct = ratios?.cobertura_intereses?.periodoActual;
  const cobIntAnt = ratios?.cobertura_intereses?.periodoAnterior;

  const mNetoAct = ratios?.margen_utilidad_neta?.periodoActual;
  const mNetoAnt = ratios?.margen_utilidad_neta?.periodoAnterior;
  const roeAct = ratios?.rentabilidad_patrimonio_roe?.periodoActual;
  const roeAnt = ratios?.rentabilidad_patrimonio_roe?.periodoAnterior;
  const roaAct = ratios?.rentabilidad_activo_roa?.periodoActual;
  const roaAnt = ratios?.rentabilidad_activo_roa?.periodoAnterior;

  const peVentasAct = breakEven?.periodoActual?.puntoEquilibrioVentas;
  const peVentasAnt = breakEven?.periodoAnterior?.puntoEquilibrioVentas;
  const msMontoAct = breakEven?.periodoActual?.margenSeguridadMonto;
  const msMontoAnt = breakEven?.periodoAnterior?.margenSeguridadMonto;
  const msPctAct = breakEven?.periodoActual?.margenSeguridadPorcentaje;

  const gaoAct = leverage?.periodoActual?.gao;
  const gafAct = leverage?.periodoActual?.gaf;
  const gatAct = leverage?.periodoActual?.gat;

  // Build Liquidity Insights
  const liquidityInsights: IndicatorInsight[] = [
    {
      indicador: `Razón Corriente`,
      resultado: `La razón corriente se situó en ${num(rcAct)} frente a ${num(rcAnt)} del período anterior, cubriendo las obligaciones de corto plazo.`,
      causa: `Originada por un incremento en los activos corrientes de mayor disponibilidad frente a las deudas de vencimiento próximo.`,
      implicacion: rcAct && rcAct > 2.0
        ? `Existe solvencia sólida, pero mantener un índice de ${num(rcAct)} indica un costo de oportunidad por mantener capital de trabajo inmovilizado en vez de rentabilizarlo.`
        : `Debe vigilarse la sincronización de cobros y pagos para mantener la solvencia inmediata sin presiones de tesorería.`
    },
    {
      indicador: `Prueba Ácida`,
      resultado: `La prueba ácida pasó de ${num(paAnt)} a ${num(paAct)}, midiendo la liquidez inmediata sin depender de la venta de inventarios.`,
      causa: `Originada por una mayor acumulación de disponibilidades líquidas y cuentas por cobrar respecto al exigible a corto plazo.`,
      implicacion: paAct && paAct > 1.0
        ? `Existe solvencia inmediata sólida, pero mantener ${num(paAct)} líquidos por cada $1 de pasivo indica un costo de oportunidad por no colocar excedentes de tesorería en activos productivos o inversiones con rendimiento.`
        : `Al situarse por debajo de 1,00, la empresa depende de la venta fluida de inventario para honrar sus pasivos inmediatos.`
    },
    {
      indicador: `Capital de Trabajo Neto`,
      resultado: `El capital de trabajo neto se ubicó en $${num(ctnAct)} (comparado con $${num(ctnAnt)} en el período previo).`,
      causa: `Originada por el crecimiento proporcional de activos realizables frente a los pasivos a corto plazo.`,
      implicacion: `Un incremento desproporcionado en capital de trabajo neto puede significar inventarios lentos o excedentes monetarios sin rentabilizar.`
    }
  ];

  // Build Activity Insights
  const activityInsights: IndicatorInsight[] = [
    {
      indicador: `Días de Inventario`,
      resultado: `El inventario registra una permanencia promedio de ${num(dInvAct, 1)} días frente a ${num(dInvAnt, 1)} días en el ejercicio anterior.`,
      causa: `Asociada a la velocidad de rotación de mercancías en almacén y el ritmo de abastecimiento respecto a las ventas del periodo.`,
      implicacion: dInvAct && dInvAnt && dInvAct > dInvAnt
        ? `El incremento en días de permanencia inmoviliza liquidez en bodega e incrementa los costos de almacenamiento y riesgo de obsolescencia.`
        : `La rotación de inventarios mantiene una velocidad operativa adecuada para satisfacer la demanda comercial.`
    },
    {
      indicador: `Periodo Promedio de Cobro`,
      resultado: `El plazo promedio de cobro a clientes se ubicó en ${num(dCobAct, 1)} días (${num(dCobAnt, 1)} días en el período anterior).`,
      causa: `Determinada por los términos crediticios otorgados a clientes comerciales y la efectividad del área de cobranza.`,
      implicacion: dCobAct && dCobAnt && dCobAct > dCobAnt
        ? `Un alargamiento del plazo de cobro presiona el flujo de caja operativo y eleva el riesgo de cartera vencida.`
        : `La cobranza muestra estabilidad y eficiencia en la recuperación de cuentas comerciales.`
    },
    {
      indicador: `Rotación de Activos Totales`,
      resultado: `Los activos totales generaron ${num(rotActTotAct)} en ventas por cada unidad monetaria invertida (${num(rotActTotAnt)} período anterior).`,
      causa: `Refleja el grado de aprovechamiento comercial de la totalidad de la infraestructura y recursos de la empresa.`,
      implicacion: `Una rotación baja de activos totales indica capacidad ociosa en activos fijos o sobredimensionamiento en la estructura patrimonial.`
    }
  ];

  // Build Debt Insights
  const debtInsights: IndicatorInsight[] = [
    {
      indicador: `Razón de Endeudamiento`,
      resultado: `El ${pct(endAct)} de los activos totales de la empresa está financiado por acreedores externos (${pct(endAnt)} en el período anterior).`,
      causa: `Derivada de la estructura de financiamiento externa contratada frente a la inversión total en activos.`,
      implicacion: endAct && endAct > 0.6
        ? `Un nivel de endeudamiento elevado incrementa la carga fija y reduce el margen de maniobra ante caídas en el mercado.`
        : `El nivel de endeudamiento se mantiene en niveles controlados, otorgando margen de apalancamiento financiero.`
    },
    {
      indicador: `Cobertura de Intereses`,
      resultado: `La utilidad operativa cubre ${num(cobIntAct)} veces los gastos financieros por intereses (${num(cobIntAnt)} período previo).`,
      causa: `Resultado de la generación de utilidad de operación (EBIT) en relación directa con el servicio financiero pactado.`,
      implicacion: cobIntAct && cobIntAct < 2.5
        ? `Una cobertura ajustada expone a la empresa a vulnerabilidad si la utilidad de operación disminuye.`
        : `La empresa genera utilidades operativas suficientes para honrar sus costos de financiamiento sin dificultad.`
    }
  ];

  // Build Profitability Insights
  const profitabilityInsights: IndicatorInsight[] = [
    {
      indicador: `Margen Neto`,
      resultado: `El margen de utilidad neta se situó en ${pct(mNetoAct)} en comparación con ${pct(mNetoAnt)} del período anterior, indicando la porción de cada $1 de ingreso que se transforma en beneficio líquido final.`,
      causa: `Producida por el control de costos de venta, gastos de administración y ventas, e impacto tributario/financiero.`,
      implicacion: mNetoAct && mNetoAnt && mNetoAct < mNetoAnt
        ? `La compresión del margen neto refleja incremento en costos de venta o gastos operativos, reduciendo el margen de absorción ante fluctuaciones de mercado.`
        : `La eficiencia de conversión de ventas en ganancia neta final muestra solidez estructural para remunerar a los socios.`
    },
    {
      indicador: `Retorno sobre el Patrimonio - ROE (Rentabilidad sobre el Patrimonio)`,
      resultado: `El rendimiento sobre el capital contable ROE (Rentabilidad sobre el Patrimonio) alcanzó ${pct(roeAct)} frente al ${pct(roeAnt)} del período previo, midiendo la ganancia neta obtenida por cada $1 de fondos propios de los accionistas.`,
      causa: `Impulsada por la interacción conjunta del margen neto de ganancias, la velocidad de rotación de activos y el multiplicador de apalancamiento financiero.`,
      implicacion: `Un ROE atractivo consolida el valor para los accionistas; no obstante, debe cuidarse que no dependa exclusivamente de deuda financiera para no elevar el riesgo de insolvencia.`
    },
    {
      indicador: `Retorno sobre los Activos - ROA (Rentabilidad sobre los Activos)`,
      resultado: `La rentabilidad económica sobre los activos totales ROA (Rentabilidad sobre los Activos) fue de ${pct(roaAct)} (${pct(roaAnt)} en el ejercicio anterior), cuantificando la capacidad de la base de activos para generar utilidad neta.`,
      causa: `Originada por la capacidad operativa y comercial de generar utilidades a partir del total de recursos invertidos en la firma.`,
      implicacion: `Un ROA moderado indica la necesidad de maximizar la productividad de la capacidad instalada y desincorporar partidas ociosas o improductivas.`
    }
  ];

  // Build DuPont Insights (4 Detailed High-Value Drivers)
  const dupontInsights: IndicatorInsight[] = [
    {
      indicador: `Margen Neto (Eficiencia Operativa en Costos y Precios)`,
      resultado: `El margen neto se ubicó en ${pct(mNetoAct)}, indicando que por cada $100 facturados en ventas, la empresa retiene $${num(mNetoAct ? mNetoAct * 100 : null)} como beneficio neto disponible.`,
      causa: `Resultado de la política de precios de venta, eficiencia en costos directos de compra/fabricación y disciplina en gastos administrativos y de comercialización.`,
      implicacion: `Un margen neto saludable permite generar rentabilidad patrimonial sin verse forzado a operar con volúmenes extremos ni sobreendeudamiento.`
    },
    {
      indicador: `Rotación de Activos (Eficiencia en el Uso de la Capacidad Instalada)`,
      resultado: `La rotación de activos totales se situó en ${num(rotActTotAct)} veces, lo que significa que cada $1 invertido en la totalidad de activos generó $${num(rotActTotAct)} en ingresos comerciales.`,
      causa: `Impulsada por la intensidad comercial en ventas y la velocidad en la realización del ciclo de inventarios y cobro a clientes.`,
      implicacion: `Una rotación adecuada evita la acumulación de activos fijos o corrientes improductivos y acelera la generación de flujo operativo.`
    },
    {
      indicador: `Multiplicador de Capital (Apalancamiento Financiero sobre Patrimonio)`,
      resultado: `El multiplicador de apalancamiento financiero se ubicó en ${num(ratios?.dupont_apalancamiento?.periodoActual)}, indicando que la empresa mantiene $${num(ratios?.dupont_apalancamiento?.periodoActual)} de activos por cada $1 de capital contable propio.`,
      causa: `Determinada por la proporción de activos respaldados mediante obligaciones con acreedores y proveedores externos versus recursos propios de los accionistas.`,
      implicacion: `Amplifica la rentabilidad para los accionistas, pero exige mantener utilidades operativas estables para garantizar el servicio de los pasivos contratados.`
    },
    {
      indicador: `Desglose DuPont del ROE (Rentabilidad sobre el Patrimonio)`,
      resultado: `El ROE (Rentabilidad sobre el Patrimonio) final del ${pct(roeAct)} se consolida mediante la fórmula tripartita: Margen Neto (${pct(mNetoAct)}) × Rotación de Activos (${num(rotActTotAct)}) × Multiplicador de Capital (${num(ratios?.dupont_apalancamiento?.periodoActual)}).`,
      causa: `Derivada de la interacción coordinada entre la ganancia por unidad vendida, la velocidad de rotación de los activos y el grado de apalancamiento financiero.`,
      implicacion: `Permite a la dirección identificar con exactitud si el retorno proviene de excelencia operativa en márgenes, alta rotación comercial o uso de deuda.`
    }
  ];

  // Build Break-Even Insights
  const breakEvenInsights: IndicatorInsight[] = [
    {
      indicador: `Punto de Equilibrio en Ventas - PE (Punto de Equilibrio)`,
      resultado: `El PE (Punto de Equilibrio) en ventas es de $${num(peVentasAct)}, umbral de facturación indispensable en el que los ingresos igualan con exactitud la suma de costos fijos y variables (utilidad operativa EBIT igual a cero).`,
      causa: `Determinado por el monto global de los costos fijos operacionales y la razón de margen de contribución de la cartera de productos.`,
      implicacion: `Facturar por debajo de este nivel genera pérdidas operacionales inmediatas; optimizar costos fijos reduce la presión del volumen mínimo requerido.`
    },
    {
      indicador: `Margen de Seguridad - MS (Margen de Seguridad)`,
      resultado: `El MS (Margen de Seguridad) actual es de $${num(msMontoAct)} (${pct(msPctAct)} sobre las ventas totales), representando el volumen de facturación que la empresa puede contraer antes de caer en zona de pérdidas.`,
      causa: `Generado por el diferencial positivo entre las ventas efectivas alcanzadas y las ventas indispensables en el punto de equilibrio.`,
      implicacion: `Un colchón de seguridad amplio otorga resiliencia comercial frente a contracciones imprevistas en la demanda o incrementos de costos.`
    }
  ];

  // Build Leverage Insights
  const leverageInsights: IndicatorInsight[] = [
    {
      indicador: `Apalancamiento Operativo - GAO (Grado de Apalancamiento Operativo)`,
      resultado: `El GAO (Grado de Apalancamiento Operativo) es de ${num(gaoAct)}, lo que significa que por cada 1% de aumento o disminución en las ventas, la utilidad operativa EBIT (Utilidad antes de Intereses e Impuestos) variará un ${num(gaoAct)}%.`,
      causa: `Originado por la presencia y peso relativo de los costos fijos operacionales dentro de la estructura de costos del negocio.`,
      implicacion: `En fases expansivas amplifica las ganancias operativas, pero ante caídas de ventas intensifica el riesgo de contracción del beneficio operativo.`
    },
    {
      indicador: `Apalancamiento Financiero - GAF (Grado de Apalancamiento Financiero)`,
      resultado: `El GAF (Grado de Apalancamiento Financiero) se ubicó en ${num(gafAct)}, indicando que por cada 1% de variación en la utilidad operativa EBIT, la utilidad neta antes de impuestos fluctuará un ${num(gafAct)}%.`,
      causa: `Producido por la existencia de gastos financieros fijos por concepto de intereses de financiamiento y deuda con terceros.`,
      implicacion: `Un GAF controlado estabiliza el resultado neto final y reduce la vulnerabilidad ante posibles alzas en tasas de interés bancarias.`
    },
    {
      indicador: `Apalancamiento Total - GAT (Grado de Apalancamiento Total)`,
      resultado: `El GAT (Grado de Apalancamiento Total) se sitúa en ${num(gatAct || (gaoAct && gafAct ? gaoAct * gafAct : null))}, cuantificando el impacto integral sobre la utilidad neta final ante fluctuaciones del 1% en el volumen de ventas.`,
      causa: `Resultado del efecto conjunto y multiplicativo del apalancamiento operativo GAO y el apalancamiento financiero GAF.`,
      implicacion: `Mide el riesgo empresarial integral; requiere coordinar estrictamente la política de costos fijos con el nivel de endeudamiento financiero.`
    }
  ];

  // Build EAF Insights
  const eafInsights: IndicatorInsight[] = [
    {
      indicador: `Fuentes y Orígenes de Fondos - EAF (Estado de Origen y Aplicación de Fondos)`,
      resultado: `Las fuentes totales de recursos movilizados sumaron $${num(eaf?.totalOrigen)}, generadas principalmente por operaciones, desinversiones o incremento de obligaciones.`,
      causa: `Originada por la capacidad de generación interna de caja y la obtención de financiamiento de proveedores o entidades financieras.`,
      implicacion: `Asegurar fuentes estables y diversificadas evita la dependencia de créditos a corto plazo para fondear operaciones continuas.`
    },
    {
      indicador: `Usos y Aplicaciones de Fondos - EAF (Estado de Origen y Aplicación de Fondos)`,
      resultado: `Las aplicaciones de recursos totalizaron $${num(eaf?.totalAplicacion)}, orientadas a la expansión de activos, compras de inventario o amortización de pasivos.`,
      causa: `Determinadas por las decisiones de reinversión en capital de trabajo y la reducción de exigibilidades con acreedores.`,
      implicacion: `Las inversiones en activos no corrientes deben calzarse con fondos de largo plazo para preservar la liquidez y evitar descalces financieros.`
    }
  ];

  // Build EFE Insights
  const efeInsights: IndicatorInsight[] = [
    {
      indicador: `Flujo de Efectivo de Operación - EFE (Estado de Flujo de Efectivo)`,
      resultado: `El flujo neto generado por actividades de operación se situó en $${num(efe?.totalOperacion)}, reflejando la generación de efectivo del negocio central.`,
      causa: `Originada por la utilidad neta contable ajustada por partidas no monetarias (depreciación) y la variación en el capital de trabajo operativo (cobranza a clientes, pagos a proveedores e inventarios).`,
      implicacion: `Un flujo operativo positivo confirma la viabilidad del modelo operativo y la capacidad de autofinanciar la actividad recurrente sin endeudamiento excesivo.`
    },
    {
      indicador: `Flujo de Efectivo de Inversión - EFE (CAPEX y Activos Fijos)`,
      resultado: `El flujo por actividades de inversión totalizó $${num(efe?.totalInversion)}, correspondiente a la adquisición o desinversión de propiedad, planta y equipo.`,
      causa: `Determinada por las decisiones de inversión en infraestructura, modernización productiva o reposición de maquinaria y activos operativos.`,
      implicacion: `Mide la tasa de reinversión de la compañía; inversiones estratégicas fortalecen la capacidad competitiva y sustentan el crecimiento de mediano y largo plazo.`
    },
    {
      indicador: `Flujo de Efectivo de Financiación - EFE (Deuda, Capital y Dividendos)`,
      resultado: `El flujo neto de actividades de financiación totalizó $${num(efe?.totalFinanciamiento)}, derivado de movimientos en préstamos bancarios, documentos por pagar y pago de dividendos.`,
      causa: `Producida por la amortización neta de pasivos financieros con bancos o el pago de dividendos a socios del ejercicio.`,
      implicacion: `Muestra la política de apalancamiento y retribución a accionistas; un flujo negativo por amortización reduce la carga de deuda futura fortaleciendo el balance.`
    },
    {
      indicador: `Variación Neta de Efectivo y Equivalentes`,
      resultado: `La variación neta de caja del ejercicio alcanzó $${num(efe?.aumentoNetoEfectivo)}, pasando de un saldo inicial de $${num(efe?.efectivoInicioPeriodo)} a un saldo final de $${num(efe?.efectivoFinalPeriodo)}.`,
      causa: `Resultado de la suma neta de los flujos de operación, inversión y financiación del periodo analizado.`,
      implicacion: `Un incremento neto de fondos consolida el colchón de tesorería y fortalece la solidez frente a contingencias y oportunidades comerciales inmediatas.`
    }
  ];

  // Build Cross-Module Conditional Recommendations
  const recomendaciones: string[] = crossResult.planAccionPriorizado.length > 0
    ? crossResult.planAccionPriorizado.map(item => `[Prioridad ${item.prioridad}] ${item.titulo}: ${item.accion}`)
    : [
        `Optimizar los excedentes de liquidez (razón corriente de ${num(rcAct)}) reasignando fondos ociosos hacia inversiones de corto plazo o reducción de pasivos onerosos.`,
        `Acelerar la rotación de inventarios para reducir la permanencia de ${num(dInvAct, 1)} días, liberando capital de trabajo inmovilizado.`,
        `Preservar las políticas de cobranza que mantienen el período promedio de cobro en ${num(dCobAct, 1)} días, asegurando un ciclo de caja predecible.`,
        `Monitorear la estructura de costos fijos para sostener el margen de seguridad de $${num(msMontoAct)} frente a posibles fluctuaciones en la demanda del mercado.`
      ];

  if (crossResult.contradiccionesDetectadas.length > 0) {
    for (const c of crossResult.contradiccionesDetectadas) {
      recomendaciones.push(`[Alerta ${c.severidad}] ${c.titulo}: ${c.recomendacionInmediata}`);
    }
  }

  return {
    analysis: {
      liquidity: {
        resumen: `La empresa presenta una posición de liquidez solvente con una razón corriente de ${num(rcAct)} y capital de trabajo positivo de $${num(ctnAct)}.`,
        insights: liquidityInsights,
        diagnostico: `La empresa presenta una sólida capacidad de pago a corto plazo con una razón corriente de ${num(rcAct)} y capital de trabajo neto de $${num(ctnAct)}. Sin embargo, la holgura en activos circulantes debe gestionarse para evitar recursos ociosos o improductivos con costo de oportunidad.`,
        recomendaciones: [
          `Canalizar los excedentes de tesorería hacia instrumentos de inversión de corto plazo para rentabilizar la caja inmovilizada.`,
          `Establecer un fondo de maniobra óptimo para cubrir pasivos a corto plazo sin sobreacumular efectivo improductivo.`,
          `Monitorear el calendario de vencimientos de pasivos circulantes para asegurar pagos oportunos.`
        ],
      },
      activity: {
        resumen: `La rotación comercial opera con ${num(dInvAct, 1)} días en inventarios y ${num(dCobAct, 1)} días promedio de cobro a clientes.`,
        insights: activityInsights,
        diagnostico: `La rotación comercial registra un ciclo de cobro ágil de ${num(dCobAct, 1)} días y una permanencia de inventarios de ${num(dInvAct, 1)} días, con una rotación de activos totales de ${num(rotActTotAct)} veces. La recuperación de cuentas por cobrar muestra eficiencia, requiriendo concentrar esfuerzos en agilizar la salida de mercancías.`,
        recomendaciones: [
          `Implementar políticas de reorden y control de existencias para acelerar la rotación de los ${num(dInvAct, 1)} días de inventario.`,
          `Preservar las condiciones de cobro que sostienen la cartera en ${num(dCobAct, 1)} días promedio.`,
          `Optimizar la utilización de activos operativos para elevar la rotación global de activos.`
        ],
      },
      debt: {
        resumen: `El nivel de endeudamiento sobre activos se sitúa en ${pct(endAct)} con una cobertura de intereses de ${num(cobIntAct)} veces.`,
        insights: debtInsights,
        diagnostico: `El ${pct(endAct)} de los activos está financiado por acreedores externos, respaldado por una cobertura de intereses de ${num(cobIntAct)} veces. La estructura de pasivos se mantiene en niveles saludables, permitiendo absorber costos financieros sin comprometer la solvencia.`,
        recomendaciones: [
          `Mantener la cobertura de gastos financieros por intereses por encima de ${num(cobIntAct)} veces para asegurar solvencia crediticia.`,
          `Priorizar financiamiento a tasa fija o de largo plazo para mitigar riesgos de refinanciamiento.`,
          `Alinear la amortización de pasivos con el flujo de generación operativa del negocio.`
        ],
      },
      profitability: {
        resumen: `La rentabilidad sobre patrimonio (ROE) se ubicó en ${pct(roeAct)} con un margen neto final del ${pct(mNetoAct)}.`,
        insights: profitabilityInsights,
        diagnostico: `La rentabilidad global alcanza un margen neto del ${pct(mNetoAct)}, un rendimiento sobre activos (ROA) del ${pct(roaAct)} y un retorno patrimonial (ROE) del ${pct(roeAct)}. La rentabilidad confirma la efectividad en la conversión de ingresos en utilidad neta final.`,
        recomendaciones: [
          `Controlar los gastos administrativos y operativos para proteger el margen neto del ${pct(mNetoAct)}.`,
          `Reinvertir utilidades retenidas en proyectos con tasa de retorno superior al costo de capital.`,
          `Mejorar la productividad de los activos para impulsar el ROA y la rentabilidad patrimonial.`
        ],
      },
      dupont: {
        resumen: `El análisis DuPont descompone el ROE del ${pct(roeAct)} a través del margen neto, la rotación de activos y el apalancamiento financiero.`,
        insights: dupontInsights,
        diagnostico: crossResult.matrizCorrelacion.dupontVsRatios.diagnosticoCausaRaiz,
        recomendaciones: [
          `Dinamizar la rotación de activos (${num(rotActTotAct)} veces) desincorporando activos improductivos para impulsar el ROE sin requerir mayor deuda.`,
          `Defender el margen neto del ${pct(mNetoAct)} mediante optimización de la cadena de suministro y control de gastos.`,
          `Conservar un multiplicador de apalancamiento equilibrado que maximice el rendimiento patrimonial con prudencia.`
        ],
      },
      verticalHorizontal: {
        resumen: `El balance general y estado de resultados evidencian una estructura operativa sólida y proporciones consistentes entre ambos ejercicios.`,
        insights: [
          {
            indicador: 'Análisis Vertical - Balance General',
            resultado: `Los activos corrientes representan la mayor proporción del activo total, mientras que los pasivos y el patrimonio neto mantienen una estructura de fondeo equilibrada (${pct(endAct)} financiado por terceros).`,
            causa: `Originada por la distribución de recursos entre activos realizables vs. inmovilizados, y la proporción de financiamiento propio vs. externo.`,
            implicacion: `Una adecuada concentración en activos corrientes respalda la operatividad diaria, garantizando solvencia para atender las obligaciones del negocio.`
          },
          {
            indicador: 'Análisis Horizontal - Balance General',
            resultado: `Las variaciones interanuales reflejan ajustes nominales en cuentas comerciales, inventarios y fondos propios, acompañando el nivel de actividad de la empresa.`,
            causa: `Impulsada por la reinversión operativa del periodo, la gestión de inventarios y cuentas por cobrar, y los flujos de endeudamiento o amortizaciones.`,
            implicacion: `El crecimiento controlado de las partidas patrimoniales evita tensiones de liquidez y consolida la estructura financiera a mediano plazo.`
          },
          {
            indicador: 'Análisis Vertical - Estado de Resultados',
            resultado: `La estructura de resultados mantiene un margen de utilidad neta del ${pct(mNetoAct)} tras absorber los costos de ventas y los gastos de operación del ejercicio.`,
            causa: `Determinada por la estructura de costos directos de adquisición/producción y el peso relativo de los gastos de administración y ventas sobre los ingresos.`,
            implicacion: `Mantener un control estricto sobre el peso relativo del costo de ventas protege el margen bruto y asegura la rentabilidad final del negocio.`
          },
          {
            indicador: 'Análisis Horizontal - Estado de Resultados',
            resultado: `Las variaciones interanuales de ingresos, costos y gastos operativos reflejan la dinámica comercial y la capacidad de absorción de gastos fijos.`,
            causa: `Causada por la evolución en el volumen comercial, políticas de precios y el comportamiento de los costos fijos y variables frente a la demanda.`,
            implicacion: `Es vital asegurar que el crecimiento de costos no supere al de las ventas para preservar la rentabilidad y evitar apalancamientos operativos adversos.`
          }
        ],
        diagnostico: `El análisis vertical y horizontal confirma una estructura patrimonial concentrada en partidas operativas y consistencia interanual en las proporciones de costos. Las variaciones porcentuales del ejercicio reflejan estabilidad en las fuentes de financiamiento y la generación de ingresos.`,
        recomendaciones: [
          `Auditar las cuentas de gastos operativos que presentaron mayor crecimiento porcentual interanual.`,
          `Optimizar la concentración de activos circulantes para evitar inmovilizaciones innecesarias.`,
          `Alinear las líneas de crédito comercial con el crecimiento horizontal de las ventas y compras operativas.`
        ],
      },
      breakEven: {
        resumen: `El punto de equilibrio operativo se ubica en $${num(peVentasAct)} con un margen de seguridad del ${pct(msPctAct)}.`,
        insights: breakEvenInsights,
        diagnostico: `El punto de equilibrio operativo se sitúa en $${num(peVentasAct)}, contando con un margen de seguridad de $${num(msMontoAct)} (${pct(msPctAct)} sobre las ventas). La empresa cuenta con una sólida capacidad de absorción ante posibles caídas en la demanda o incrementos de costos fijos.`,
        recomendaciones: [
          `Mantener el estricto control de costos fijos operacionales para no elevar el umbral mínimo de ventas de $${num(peVentasAct)}.`,
          `Proteger la razón de margen de contribución frente a posibles aumentos en costos unitarios de insumos.`,
          `Monitorear el volumen comercial mensual para sostener el colchón de seguridad de $${num(msMontoAct)}.`
        ],
      },
      leverage: {
        resumen: `Los grados de apalancamiento operativo (${num(gaoAct)}) y financiero (${num(gafAct)}) determinan la sensibilidad del beneficio.`,
        insights: leverageInsights,
        diagnostico: `${crossResult.matrizCorrelacion.leverageVsBreakEvenAndBudget.sensibilidadOperativa} ${crossResult.matrizCorrelacion.leverageVsBreakEvenAndBudget.sensibilidadFinanciera} ${crossResult.matrizCorrelacion.leverageVsBreakEvenAndBudget.impactoPresupuestoCaja}`,
        recomendaciones: [
          `Aprovechar el apalancamiento operativo (${num(gaoAct)}) para impulsar el crecimiento en volumen de ventas y maximizar el EBIT.`,
          `Vigilar la contratación de nuevos pasivos financieros con costo para no elevar el GAF por encima de niveles recomendados.`,
          `Simular el impacto de variaciones en la tasa de interés sobre la utilidad neta final.`
        ],
      },
      eaf: {
        resumen: `El Estado de Origen y Aplicación refleja la procedencia de los fondos y su destino de inversión y financiamiento.`,
        insights: eafInsights,
        diagnostico: `El Estado de Origen y Aplicación de Fondos totaliza $${num(eaf?.totalOrigen)} en fuentes y aplicaciones entre ambos ejercicios. Los recursos generados por la operación y el crédito comercial han financiado adecuadamente las inversiones en activos y el capital de trabajo.`,
        recomendaciones: [
          `Asegurar que las aplicaciones en activos no corrientes se financien prioritariamente con orígenes de largo plazo (capital propio o deuda estructurada).`,
          `Monitorear que los fondos liberados por disminución de pasivos u optimización de inventarios se reinviertan en actividades de alta rentabilidad.`,
          `Mantener la coherencia entre el ciclo de vencimiento de las obligaciones y la velocidad de generación de fondos operativos.`
        ],
      },
      efe: {
        resumen: `El Estado de Flujos de Efectivo muestra una generación operativa neta de $${num(efe?.totalOperacion)} y una variación de caja de $${num(efe?.aumentoNetoEfectivo)}.`,
        insights: efeInsights,
        diagnostico: `${crossResult.matrizCorrelacion.cashFlowVsWorkingCapitalAndProfitability.impactoCapitalTrabajo}${crossResult.matrizCorrelacion.cashFlowVsWorkingCapitalAndProfitability.detalleCrecimientoEmpobrecedor ? ` ${crossResult.matrizCorrelacion.cashFlowVsWorkingCapitalAndProfitability.detalleCrecimientoEmpobrecedor}` : ''}`,
        recomendaciones: [
          `Proteger la capacidad de generación operativa de fondos ($${num(efe?.totalOperacion)}) controlando estrictamente los plazos de cuentas por cobrar y el nivel de inventarios.`,
          `Mantener un calendario ordenado de amortización de deuda para evitar presiones sobre el saldo final de tesorería ($${num(efe?.efectivoFinalPeriodo)}).`,
          `Planificar adquisiciones de activos fijos coordinando su financiamiento mediante flujo operativo o deuda de largo plazo.`
        ],
      },
      summary: {
        diagnostico: crossResult.diagnosticoGlobal.sintesisEjecutiva,
        recomendaciones,
      },
      crossAnalysis: crossResult,
    }
  };
}

const generateFinancialReportFlow = ai.defineFlow(
  {
    name: 'generateFinancialReportFlow',
    inputSchema: GenerateFinancialReportInputSchema,
    outputSchema: GenerateFinancialReportOutputSchema,
  },
  async ({ financialData, ratios, breakEven, leverage, eaf, efe }) => {
    const crossResult = crossFinancialAnalysis({
      financialData,
      ratios,
      breakEven,
      leverage,
      eaf,
      efe,
    });

    const dupontSummary = {
      margenUtilidadNeta: ratios?.dupont_margen_neta || ratios?.margen_utilidad_neta,
      rotacionActivosTotales: ratios?.dupont_rotacion_activos || ratios?.rotacion_activos_totales,
      multiplicadorApalancamiento: ratios?.dupont_apalancamiento,
      roeDuPont: ratios?.dupont_roe || ratios?.rentabilidad_patrimonio_roe,
    };

    const promptInput = {
      balanceSheetActual: JSON.stringify(financialData.balanceSheet.periodoActual, null, 2),
      balanceSheetAnterior: JSON.stringify(financialData.balanceSheet.periodoAnterior, null, 2),
      incomeStatementActual: JSON.stringify(financialData.incomeStatement.periodoActual, null, 2),
      incomeStatementAnterior: JSON.stringify(financialData.incomeStatement.periodoAnterior, null, 2),
      ratios: JSON.stringify(ratios, null, 2),
      dupont: JSON.stringify(dupontSummary, null, 2),
      breakEven: JSON.stringify(breakEven || {}, null, 2),
      leverage: JSON.stringify(leverage || {}, null, 2),
      eaf: JSON.stringify(eaf, null, 2),
      efe: JSON.stringify(efe, null, 2),
      crossAnalysis: JSON.stringify(crossResult, null, 2),
    };

    let lastError: any = null;

    // Try candidate models with retry and backoff
    for (const modelName of candidateModels) {
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const { output } = await prompt(promptInput, { model: modelName as any });
          if (output?.analysis) {
            output.analysis.crossAnalysis = crossResult;
            return output;
          }
        } catch (err: any) {
          console.warn(`Attempt ${attempt} with ${modelName} failed:`, err.message || err);
          lastError = err;
          // If error is 503 or 429, wait before retrying
          if (err?.message?.includes('503') || err?.message?.includes('429') || err?.message?.includes('demand')) {
            await sleep(1000 * attempt);
          }
        }
      }
    }

    console.warn('AI models temporarily unavailable. Generating resilient structured fallback analysis.');
    return generateDeterministicFallback({ financialData, ratios, breakEven, leverage, eaf, efe });
  }
);
