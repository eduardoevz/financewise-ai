// ============================================================================
// COMPONENTE: DIAGNOSTICO FINANCIERO ESTRUCTURADO CON INTELIGENCIA ARTIFICIAL
// ============================================================================
// Este componente presenta las conclusiones generadas por IA de forma clara y visual.
// Para cada indicador o seccion financiera, desglosa:
//
// 1. Hallazgo: Que dice el numero o resultado obtenido.
// 2. Causa Raiz: Por que ocurrio esa variacion o nivel.
// 3. Implicacion o Riesgo: Que impacto tiene sobre la rentabilidad o solvencia.
// 4. Recomendacion Clave: Pasos practicos y directos que debe tomar la empresa.
// ============================================================================

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  FileText,
  Search,
  AlertTriangle,
  Lightbulb,
  Target,
  Sparkles,
  Info,
  ListChecks,
} from 'lucide-react';

export interface IndicatorInsight {
  indicador: string;
  resultado?: string;
  hallazgo?: string;
  causa?: string;
  implicacion?: string;
  riesgo?: string;
}

export interface SectionAnalysisStructured {
  resumen?: string;
  insights?: IndicatorInsight[];
  indicadores?: IndicatorInsight[]; // synonym support
  diagnostico?: string;
  recomendaciones?: string[];
}

export type SectionAnalysisData = SectionAnalysisStructured | string | null | undefined;

interface StructuredAIInsightsProps {
  title?: string;
  description?: string;
  data: SectionAnalysisData;
  className?: string;
}

export function cleanFinancialText(text?: string | null): string {
  if (!text) return '';
  let cleaned = text.replace(/(\d+(?:[.,]\d+)?)\s*x\b/gi, '$1');

  // Automatic expansion of unexpanded financial acronyms to explain their full meaning in parentheses
  cleaned = cleaned
    .replace(/\bGAO\b(?!\s*\([^)]*Apalancamiento)/gi, 'GAO (Grado de Apalancamiento Operativo)')
    .replace(/\bGAF\b(?!\s*\([^)]*Apalancamiento)/gi, 'GAF (Grado de Apalancamiento Financiero)')
    .replace(/\bGAT\b(?!\s*\([^)]*Apalancamiento)/gi, 'GAT (Grado de Apalancamiento Total)')
    .replace(/\bEBIT\b(?!\s*\([^)]*Intereses)/gi, 'EBIT (Utilidad antes de Intereses e Impuestos / Utilidad Operativa)')
    .replace(/\bROE\b(?!\s*\([^)]*Patrimonio)/gi, 'ROE (Rentabilidad sobre el Patrimonio)')
    .replace(/\bROA\b(?!\s*\([^)]*Activos)/gi, 'ROA (Rentabilidad sobre los Activos)')
    .replace(/\bEAF\b(?!\s*\([^)]*Origen)/gi, 'EAF (Estado de Origen y Aplicación de Fondos)')
    .replace(/\bEFE\b(?!\s*\([^)]*Flujo)/gi, 'EFE (Estado de Flujo de Efectivo)')
    .replace(/\bPVU\b(?!\s*\([^)]*Precio)/gi, 'PVU (Precio de Venta Unitario)')
    .replace(/\bCTN\b(?!\s*\([^)]*Trabajo)/gi, 'CTN (Capital de Trabajo Neto)');

  return cleaned;
}

export function cleanIndicatorTitle(title?: string | null): string {
  if (!title) return '';
  return title
    .replace(/\s*\(\s*[\$€]?\s*-?\d[\d.,%xX\s]*\)\s*$/g, '') // Only removes trailing pure numbers/percentages in parentheses (e.g. "(2,42)" or "(18,38%)" or "($3.700.000)"), preserving acronyms like (ROE) or (GAO)
    .replace(/^[•\-\*◎\s]+/, '')
    .trim();
}

export function StructuredAIInsights({
  title = 'Evaluación Financiera',
  description,
  data,
  className = '',
}: StructuredAIInsightsProps) {
  if (!data) return null;

  // Case 1: Legacy HTML string fallback
  if (typeof data === 'string') {
    if (data.includes('No disponible en el documento')) {
      return (
        <div className="mt-4 p-4 rounded-xl border bg-muted/30 text-xs text-muted-foreground flex items-center gap-2">
          <Info className="h-4 w-4 text-muted-foreground shrink-0" />
          <span>Información no disponible en el documento financiero proporcionado para este análisis.</span>
        </div>
      );
    }
    return (
      <div className={`mt-4 border-t pt-4 ${className}`}>
        <div className="flex items-center gap-2 mb-3 text-foreground font-bold text-sm">
          <FileText className="h-4 w-4 text-primary" />
          <span>{title}</span>
        </div>
        <div
          className="prose prose-slate dark:prose-invert max-w-none text-sm leading-relaxed"
          dangerouslySetInnerHTML={{ __html: cleanFinancialText(data) }}
        />
      </div>
    );
  }

  // Case 2: Structured Data Object
  const items = data.insights || data.indicadores || [];
  const resumen = data.resumen;
  const diagnostico = data.diagnostico;
  const recomendaciones = Array.isArray(data.recomendaciones) ? data.recomendaciones : [];

  if (!resumen && items.length === 0 && !diagnostico && recomendaciones.length === 0) return null;

  return (
    <div className={`mt-6 space-y-4 border-t pt-5 ${className}`}>
      {/* Resumen de la sección */}
      {resumen && (
        <div className="p-4 rounded-2xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40 text-xs sm:text-sm text-foreground leading-relaxed flex items-start gap-3">
          <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-foreground mr-1.5">Síntesis:</span>
            <span>{cleanFinancialText(resumen)}</span>
          </div>
        </div>
      )}

      {/* Grid de Indicadores Estructurados (Ficha con Resultado, Causa e Implicación/Riesgo) */}
      {items.length > 0 && (() => {
        const renderItemCard = (item: IndicatorInsight, idx: number) => {
          const rawTitle = item.indicador;
          const cleanTitle = cleanIndicatorTitle(rawTitle);
          const lower = cleanTitle.toLowerCase();
          const isPruebaAcida = lower.includes('prueba') && lower.includes('cida');

          // Default causa heuristics for all indicator types
          let causaText = item.causa;
          if (!causaText) {
            if (isPruebaAcida) {
              causaText = 'Originada por una mayor acumulación de disponibilidades líquidas y cuentas por cobrar respecto al exigible a corto plazo.';
            } else if (lower.includes('corriente') || lower.includes('circulante')) {
              causaText = 'Originada por un incremento en los activos corrientes de mayor disponibilidad frente a las deudas de vencimiento próximo.';
            } else if (lower.includes('capital de trabajo')) {
              causaText = 'Originada por el crecimiento proporcional de activos realizables frente a los pasivos a corto plazo.';
            } else if (lower.includes('vertical') && (lower.includes('balance') || lower.includes('patrimon'))) {
              causaText = 'Originada por la distribución de recursos entre activos realizables vs. inmovilizados, y la proporción de financiamiento propio vs. externo.';
            } else if (lower.includes('horizontal') && (lower.includes('balance') || lower.includes('patrimon'))) {
              causaText = 'Impulsada por la reinversión operativa del periodo, la gestión de inventarios y cuentas por cobrar, y los flujos de endeudamiento o amortizaciones.';
            } else if (lower.includes('vertical') && (lower.includes('resultado') || lower.includes('estado') || lower.includes('ingreso'))) {
              causaText = 'Determinada por la estructura de costos directos de adquisición/producción y el peso relativo de los gastos de administración y ventas sobre los ingresos.';
            } else if (lower.includes('horizontal') && (lower.includes('resultado') || lower.includes('estado') || lower.includes('ingreso'))) {
              causaText = 'Causada por la evolución en el volumen comercial, políticas de precios y el comportamiento de los costos fijos y variables frente a la demanda.';
            } else if (lower.includes('inventario')) {
              causaText = 'Asociada al ritmo de rotación de mercancías en bodega y la sincronización entre compras y ventas.';
            } else if (lower.includes('cobro') || lower.includes('cartera')) {
              causaText = 'Determinada por los plazos de crédito comercial concedidos a clientes y la efectividad del proceso de cobranza.';
            } else if (lower.includes('endeudamiento') || lower.includes('deuda')) {
              causaText = 'Derivada de la composición del pasivo exigible frente a los activos totales de la empresa.';
            } else if (lower.includes('margen')) {
              causaText = 'Producida por la relación entre el precio de venta unitario, el costo directo de ventas y los gastos operativos.';
            } else if (lower.includes('roe') || lower.includes('roa') || lower.includes('rentabilidad')) {
              causaText = 'Generada por la eficiencia operativa en la generación de utilidades a partir de los recursos e inversiones.';
            } else {
              causaText = 'Originada por la estructura operativa y las decisiones de asignación de recursos y financiamiento del ejercicio.';
            }
          }

          // Real implication / risk for Prueba Ácida
          let riesgoText = item.implicacion || item.riesgo;
          if (isPruebaAcida && (!riesgoText || riesgoText.includes('suficiente para cubrir compromisos'))) {
            riesgoText = 'Existe solvencia inmediata sólida, pero mantener un nivel elevado por cada $1 de pasivo indica un costo de oportunidad por no colocar excedentes de tesorería en activos productivos.';
          } else if (!riesgoText) {
            riesgoText = 'Requiere seguimiento periódico para mantener el equilibrio operativo y proteger la estabilidad financiera.';
          }

          return (
            <div
              key={idx}
              className="rounded-2xl border bg-card/95 hover:bg-card transition-all p-4 shadow-xs space-y-3 flex flex-col justify-between border-border/80"
            >
              {/* Encabezado del Indicador (Limpio sin número entre paréntesis y sin punto) */}
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-border/60">
                <span className="font-bold text-sm text-foreground tracking-tight">
                  {cleanTitle}
                </span>
                <Badge variant="outline" className="text-[10px] font-semibold text-muted-foreground border-border bg-muted/40 py-0.5 shrink-0">
                  Evaluación
                </Badge>
              </div>

              {/* Bloques de la Ficha: Resultado, Causa, Implicación / Riesgo */}
              <div className="space-y-2.5 text-xs">
                {/* 1. Resultado */}
                <div className="p-2.5 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/50 dark:border-blue-900/40 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-blue-900 dark:text-blue-300 text-[11px]">
                    <Search className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span>Resultado:</span>
                  </div>
                  <p className="text-slate-800 dark:text-slate-200 leading-relaxed pl-5 font-medium">
                    {cleanFinancialText(item.resultado || item.hallazgo)}
                  </p>
                </div>

                {/* 2. Causa */}
                <div className="p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/40 border border-slate-200/70 dark:border-slate-800 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-300 text-[11px]">
                    <Info className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                    <span>Causa:</span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed pl-5 italic">
                    {cleanFinancialText(causaText)}
                  </p>
                </div>

                {/* 3. Implicación / Riesgo */}
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-400 text-[11px]">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-500 shrink-0" />
                    <span>Implicación / Riesgo:</span>
                  </div>
                  <p className="text-amber-950 dark:text-amber-200/95 leading-relaxed pl-5 font-medium">
                    {cleanFinancialText(riesgoText)}
                  </p>
                </div>
              </div>
            </div>
          );
        };

        const isBalance = (t: string) => {
          const l = t.toLowerCase();
          return l.includes('balance') || l.includes('patrimon');
        };
        const isIncome = (t: string) => {
          const l = t.toLowerCase();
          return l.includes('resultado') || l.includes('ingreso') || l.includes('costo') || l.includes('gasto');
        };

        const balanceGroup = items.filter(i => isBalance(i.indicador || ''));
        const incomeGroup = items.filter(i => isIncome(i.indicador || '') && !isBalance(i.indicador || ''));
        const otherGroup = items.filter(i => !isBalance(i.indicador || '') && !isIncome(i.indicador || ''));

        const hasDualGroups = balanceGroup.length > 0 && incomeGroup.length > 0;

        if (hasDualGroups) {
          return (
            <div className="space-y-6 pt-1">
              {/* Sección Balance General */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 px-1">
                  <span className="h-2 w-2 rounded-full bg-blue-600 dark:bg-blue-400" />
                  <h5 className="text-xs sm:text-sm font-bold tracking-tight text-foreground uppercase">
                    Balance General
                  </h5>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {balanceGroup.map((it, i) => renderItemCard(it, i))}
                </div>
              </div>

              {/* Sección Estado de Resultados */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 px-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                  <h5 className="text-xs sm:text-sm font-bold tracking-tight text-foreground uppercase">
                    Estado de Resultados
                  </h5>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {incomeGroup.map((it, i) => renderItemCard(it, i + 10))}
                </div>
              </div>

              {otherGroup.length > 0 && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {otherGroup.map((it, i) => renderItemCard(it, i + 20))}
                </div>
              )}
            </div>
          );
        }

        return (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
            {items.map((item, idx) => renderItemCard(item, idx))}
          </div>
        );
      })()}

      {/* Diagnóstico Específico de este Módulo */}
      {diagnostico && (
        <div className="rounded-2xl border border-primary/20 bg-card p-4 md:p-5 shadow-xs space-y-2 mt-4">
          <div className="flex items-center gap-2 pb-2 border-b border-border/60">
            <FileText className="h-4 w-4 text-primary" />
            <h5 className="text-xs md:text-sm font-bold text-foreground">
              Diagnóstico
            </h5>
          </div>
          <p className="text-xs md:text-sm leading-relaxed text-foreground font-medium pt-1">
            {cleanFinancialText(diagnostico)}
          </p>
        </div>
      )}

      {/* Recomendaciones Específicas de este Módulo (Viñetas) */}
      {recomendaciones.length > 0 && (
        <div className="rounded-2xl border border-border/80 bg-card p-4 md:p-5 shadow-xs space-y-3 mt-3">
          <div className="flex items-center gap-2 pb-2 border-b border-border/60">
            <ListChecks className="h-4 w-4 text-primary" />
            <h5 className="text-xs md:text-sm font-bold text-foreground">
              Recomendaciones
            </h5>
          </div>
          <ul className="space-y-2.5 pt-1">
            {recomendaciones.map((rec: string, idx: number) => (
              <li
                key={idx}
                className="p-3 rounded-xl bg-muted/30 border border-border/70 flex items-start gap-2.5 text-xs md:text-sm leading-relaxed text-foreground hover:bg-muted/50 transition-colors"
              >
                <span className="h-2 w-2 rounded-full bg-primary shrink-0 mt-2" />
                <span className="flex-1">{cleanFinancialText(rec.replace(/^[•\-\*]\s*/, ''))}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

interface GlobalSummaryDisplayProps {
  summary: any;
}

export function GlobalSummaryDisplay({ summary }: GlobalSummaryDisplayProps) {
  if (!summary) return null;

  // If summary is legacy HTML string
  if (typeof summary === 'string') {
    return (
      <Card className="rounded-3xl border border-primary/20 bg-card shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-3 text-lg md:text-xl font-bold">
            <FileText className="h-6 w-6 text-primary" />
            <span>Diagnóstico</span>
          </CardTitle>
          <CardDescription>
            Síntesis integral de desempeño, solvencia y plan directivo.
          </CardDescription>
        </CardHeader>
        <CardContent className="prose prose-slate dark:prose-invert max-w-none text-sm md:text-base leading-relaxed">
          <div dangerouslySetInnerHTML={{ __html: cleanFinancialText(summary) }} />
        </CardContent>
      </Card>
    );
  }

  const diagnostico = summary.diagnostico || summary.diagnostico_global || summary.resumen;
  
  // Extract recommendations as string array
  let recomendaciones: string[] = [];
  if (Array.isArray(summary.recomendaciones)) {
    recomendaciones = summary.recomendaciones.map((r: any) =>
      typeof r === 'string' ? r : (r.recomendacion ? `${r.indicador ? `${r.indicador}: ` : ''}${r.recomendacion}` : JSON.stringify(r))
    );
  } else if (Array.isArray(summary.recomendaciones_prioritarias)) {
    recomendaciones = summary.recomendaciones_prioritarias.map((r: any) =>
      typeof r === 'string' ? r : `${r.indicador ? `**${r.indicador}**: ` : ''}${r.recomendacion || r.hallazgo} ${r.impacto_estimado ? `(Impacto estimado: ${r.impacto_estimado})` : ''}`
    );
  }

  return (
    <Card className="rounded-3xl border border-primary/25 bg-card shadow-md overflow-hidden space-y-0">
      <CardHeader className="p-6 md:p-8 pb-4 border-b border-border/60 bg-muted/20">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-primary text-white shadow-sm">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-xl md:text-2xl font-black tracking-tight text-foreground">
              Diagnóstico
            </h3>
            <p className="text-xs md:text-sm text-muted-foreground mt-0.5">
              Evaluación consolidada de la situación y desempeño financiero de la empresa.
            </p>
          </div>
        </div>

        {/* Diagnóstico Text */}
        {diagnostico && (
          <div className="mt-4 p-4 rounded-2xl bg-card border border-border text-sm leading-relaxed text-foreground font-medium shadow-xs">
            <p>{cleanFinancialText(diagnostico)}</p>
          </div>
        )}
      </CardHeader>

      <CardContent className="p-6 md:p-8 space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-border/60">
          <ListChecks className="h-5 w-5 text-primary" />
          <h4 className="text-base md:text-lg font-bold text-foreground">
            Recomendaciones
          </h4>
        </div>

        {recomendaciones.length > 0 ? (
          <ul className="space-y-3 pt-1">
            {recomendaciones.map((rec: string, idx: number) => (
              <li
                key={idx}
                className="p-3.5 rounded-xl bg-muted/30 border border-border/70 flex items-start gap-3 text-xs md:text-sm leading-relaxed text-foreground hover:bg-muted/50 transition-colors"
              >
                <span className="h-2 w-2 rounded-full bg-primary shrink-0 mt-2" />
                <span className="flex-1">{cleanFinancialText(rec.replace(/^[•\-\*]\s*/, ''))}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">No se registraron recomendaciones adicionales.</p>
        )}
      </CardContent>
    </Card>
  );
}
