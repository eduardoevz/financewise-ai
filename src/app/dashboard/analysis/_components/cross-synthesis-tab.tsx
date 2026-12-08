'use client';

// ============================================================================
// COMPONENTE: MOTOR DE SINTESIS CRUZADA E INTELIGENCIA FINANCIERA
// (CROSS-FINANCIAL SYNTHESIS & MULTI-MODULE CORRELATION DASHBOARD)
// ============================================================================

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Sparkles,
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  Scale,
  Gauge,
  Sliders,
  Banknote,
  ArrowRightLeft,
  CalendarRange,
  Layers,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Zap,
  Target,
  ArrowRight,
  Activity,
  Flame,
} from 'lucide-react';
import type { CrossFinancialAnalysisResult } from '@/lib/finance-calculations';

interface CrossSynthesisTabProps {
  crossData?: CrossFinancialAnalysisResult | null;
  formatNumber: (value?: number | null) => string;
  onNavigateTab?: (tabKey: string) => void;
}

export function CrossSynthesisTab({
  crossData,
  formatNumber,
  onNavigateTab,
}: CrossSynthesisTabProps) {
  if (!crossData) {
    return (
      <Card className="border border-border/60 shadow-sm">
        <CardContent className="p-8 text-center text-muted-foreground">
          <HelpCircle className="h-10 w-10 mx-auto text-muted-foreground/60 mb-3" />
          <p className="font-semibold text-foreground">Síntesis Cruzada no disponible</p>
          <p className="text-xs text-muted-foreground mt-1">
            Los datos financieros necesarios para el cruce multimódulo se están procesando o son insuficientes.
          </p>
        </CardContent>
      </Card>
    );
  }

  const { diagnosticoGlobal, matrizCorrelacion, contradiccionesDetectadas, planAccionPriorizado } = crossData;
  const { dupontVsRatios, leverageVsBreakEvenAndBudget, cashFlowVsWorkingCapitalAndProfitability } = matrizCorrelacion;

  // Semáforo Visual
  const semaforoConfig = {
    VERDE_OPTIMO: {
      color: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
      badgeText: 'Salud Financiera Óptima',
      icon: ShieldCheck,
      bannerBg: 'from-emerald-500/10 via-emerald-500/5 to-transparent border-emerald-500/20',
    },
    AMARILLO_PRECAUCION: {
      color: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30',
      badgeText: 'Precaución / Atención Requerida',
      icon: AlertTriangle,
      bannerBg: 'from-amber-500/10 via-amber-500/5 to-transparent border-amber-500/20',
    },
    ROJO_VULNERABLE: {
      color: 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30',
      badgeText: 'Vulnerabilidad / Riesgo Crítico',
      icon: ShieldAlert,
      bannerBg: 'from-rose-500/10 via-rose-500/5 to-transparent border-rose-500/20',
    },
  }[diagnosticoGlobal.saludFinancieraSemaforo || 'AMARILLO_PRECAUCION'];

  const SemaforoIcon = semaforoConfig.icon;

  // Garantizar que comience directamente con "La empresa muestra..." incluso en reportes guardados previamente
  const rawSintesis = diagnosticoGlobal.sintesisEjecutiva || '';
  const displaySintesis = rawSintesis.replace(
    /^El Motor de Síntesis Cruzada categoriza a la empresa como ["']?(.*?)["']?\.\s*/i,
    (_match, perfil) => `La empresa muestra una ${perfil.toLowerCase()}. `
  );

  return (
    <div className="space-y-6">
      {/* 1. BANNER PRINCIPAL DE DIAGNÓSTICO */}
      <Card className={`border shadow-sm bg-gradient-to-br ${semaforoConfig.bannerBg} overflow-hidden`}>
        <CardHeader className="pb-3 border-b border-border/40">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-primary text-primary-foreground shadow-sm">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-lg sm:text-xl font-black tracking-tight text-foreground">
                  Diagnóstico
                </CardTitle>
              </div>
            </div>
            <Badge variant="outline" className={`px-3 py-1 text-xs font-bold gap-1.5 self-start sm:self-auto ${semaforoConfig.color}`}>
              <SemaforoIcon className="h-3.5 w-3.5" />
              <span>{semaforoConfig.badgeText}</span>
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="pt-4 space-y-4">
          <div className="bg-background/80 dark:bg-card/80 backdrop-blur-sm rounded-xl p-4 border border-border/50 shadow-xs">
            <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed">
              {displaySintesis}
            </p>
          </div>

          {/* 5 Pilares de Salud Corporativa */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {Object.entries(diagnosticoGlobal.pilaresClave).map(([key, pilar]) => {
              const labelMap: Record<string, string> = {
                rentabilidad: 'Rentabilidad',
                liquidez: 'Liquidez',
                solvencia: 'Solvencia',
                eficienciaOperativa: 'Eficiencia Op.',
                calidadFlujoCaja: 'Calidad de Caja',
              };
              const scoreColor = pilar.score >= 75
                ? 'text-emerald-600 dark:text-emerald-400'
                : pilar.score >= 50
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-rose-600 dark:text-rose-400';

              return (
                <div key={key} className="bg-background/90 dark:bg-card/90 rounded-xl p-3 border border-border/50 shadow-2xs flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-[11px] font-bold text-muted-foreground truncate">{labelMap[key] || key}</span>
                    <span className={`text-xs font-black ${scoreColor}`}>{pilar.score}/100</span>
                  </div>
                  <div className="w-full bg-muted/60 rounded-full h-1.5 mb-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        pilar.score >= 75 ? 'bg-emerald-500' : pilar.score >= 50 ? 'bg-amber-500' : 'bg-rose-500'
                      }`}
                      style={{ width: `${pilar.score}%` }}
                    />
                  </div>
                  <div className="text-[11px] font-bold text-foreground truncate">{pilar.estado}</div>
                  <p className="text-[10px] text-muted-foreground line-clamp-2 mt-0.5" title={pilar.comentario}>
                    {pilar.comentario}
                  </p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* 2. MATRIZ DE CORRELACIÓN CRUZADA TRIDIMENSIONAL */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* CORRELACIÓN 1: DUPONT VS. RAZONES */}
        <Card className="border shadow-sm flex flex-col justify-between">
          <CardHeader className="pb-3 border-b border-border/40">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600">
                <Scale className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-sm sm:text-base font-bold text-foreground">
                  1. DuPont vs. Razones Financieras
                </CardTitle>
                <CardDescription className="text-xs">Causa raíz del ROE cruzada con liquidez y deuda</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-4 space-y-3 flex-1 flex flex-col justify-between text-xs">
            <div className="space-y-2">
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/40">
                <span className="font-semibold text-muted-foreground">ROE DuPont Actual:</span>
                <span className="font-extrabold text-foreground text-sm">
                  {dupontVsRatios.roeActual !== null ? `${(dupontVsRatios.roeActual * 100).toFixed(2)}%` : '-'}
                  {dupontVsRatios.variacionRoePp !== null && (
                    <span className={`text-[11px] ml-1.5 ${dupontVsRatios.variacionRoePp >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      ({dupontVsRatios.variacionRoePp >= 0 ? '+' : ''}{dupontVsRatios.variacionRoePp.toFixed(2)} pp)
                    </span>
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-muted/20">
                <span className="text-muted-foreground">Calidad del Retorno:</span>
                <Badge variant="outline" className="font-bold text-[10px]">
                  {dupontVsRatios.calidadRendimiento}
                </Badge>
              </div>
              <p className="text-foreground/90 leading-relaxed bg-blue-50/50 dark:bg-blue-950/20 p-2.5 rounded-lg border border-blue-200/50 dark:border-blue-900/30">
                {dupontVsRatios.diagnosticoCausaRaiz}
              </p>
              <div className="space-y-1.5 pt-1 text-[11px]">
                <p><strong>Cruce Liquidez:</strong> {dupontVsRatios.interaccionLiquidez}</p>
                <p><strong>Cruce Deuda:</strong> {dupontVsRatios.interaccionEndeudamiento}</p>
                <p><strong>Cruce Rotación:</strong> {dupontVsRatios.interaccionActividad}</p>
              </div>
            </div>

            {onNavigateTab && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onNavigateTab('dupont')}
                className="w-full mt-2 text-xs font-semibold gap-1.5"
              >
                <span>Explorar Sistema DuPont</span>
                <ArrowRight className="h-3 w-3" />
              </Button>
            )}
          </CardContent>
        </Card>

        {/* CORRELACIÓN 2: APALANCAMIENTO VS. PUNTO DE EQUILIBRIO Y PRESUPUESTOS */}
        <Card className="border shadow-sm flex flex-col justify-between">
          <CardHeader className="pb-3 border-b border-border/40">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600">
                <Sliders className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-sm sm:text-base font-bold text-foreground">
                  2. Apalancamiento vs. Equilibrio y Caja
                </CardTitle>
                <CardDescription className="text-xs">Sensibilidad operativa y financiera frente al presupuesto</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-4 space-y-3 flex-1 flex flex-col justify-between text-xs">
            <div className="space-y-2">
              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div className="p-2 rounded-lg bg-muted/40">
                  <div className="text-[10px] text-muted-foreground uppercase font-bold">GAO</div>
                  <div className="font-extrabold text-foreground">{leverageVsBreakEvenAndBudget.gaoActual ? leverageVsBreakEvenAndBudget.gaoActual.toFixed(2) : '-'}</div>
                </div>
                <div className="p-2 rounded-lg bg-muted/40">
                  <div className="text-[10px] text-muted-foreground uppercase font-bold">GAF</div>
                  <div className="font-extrabold text-foreground">{leverageVsBreakEvenAndBudget.gafActual ? leverageVsBreakEvenAndBudget.gafActual.toFixed(2) : '-'}</div>
                </div>
                <div className="p-2 rounded-lg bg-muted/40">
                  <div className="text-[10px] text-muted-foreground uppercase font-bold">GAT</div>
                  <div className="font-extrabold text-foreground">{leverageVsBreakEvenAndBudget.gatActual ? leverageVsBreakEvenAndBudget.gatActual.toFixed(2) : '-'}</div>
                </div>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/40">
                <span className="font-semibold text-muted-foreground">Margen de Seguridad:</span>
                <span className="font-extrabold text-foreground">
                  {leverageVsBreakEvenAndBudget.margenSeguridadPorcentaje !== null ? `${(leverageVsBreakEvenAndBudget.margenSeguridadPorcentaje * 100).toFixed(2)}%` : '-'}
                </span>
              </div>

              <p className="text-foreground/90 leading-relaxed bg-indigo-50/50 dark:bg-indigo-950/20 p-2.5 rounded-lg border border-indigo-200/50 dark:border-indigo-900/30">
                {leverageVsBreakEvenAndBudget.sensibilidadOperativa}
              </p>

              <div className="space-y-1.5 pt-1 text-[11px]">
                <p><strong>Riesgo Financiero:</strong> {leverageVsBreakEvenAndBudget.sensibilidadFinanciera}</p>
                <p><strong>Cruce con Presupuesto:</strong> {leverageVsBreakEvenAndBudget.impactoPresupuestoCaja}</p>
              </div>
            </div>

            {onNavigateTab && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onNavigateTab('leverage')}
                className="w-full mt-2 text-xs font-semibold gap-1.5"
              >
                <span>Explorar Apalancamiento</span>
                <ArrowRight className="h-3 w-3" />
              </Button>
            )}
          </CardContent>
        </Card>

        {/* CORRELACIÓN 3: FLUJO DE EFECTIVO VS. CAPITAL DE TRABAJO */}
        <Card className="border shadow-sm flex flex-col justify-between">
          <CardHeader className="pb-3 border-b border-border/40">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-teal-500/10 text-teal-600">
                <Banknote className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-sm sm:text-base font-bold text-foreground">
                  3. Flujo vs. Capital y Rentabilidad
                </CardTitle>
                <CardDescription className="text-xs">Calidad de utilidades contables vs. generación de tesorería</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-4 space-y-3 flex-1 flex flex-col justify-between text-xs">
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2 p-2.5 rounded-lg bg-muted/40">
                <div>
                  <div className="text-[10px] text-muted-foreground uppercase font-bold">Utilidad Neta</div>
                  <div className="font-extrabold text-foreground">${formatNumber(cashFlowVsWorkingCapitalAndProfitability.utilidadNeta)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-muted-foreground uppercase font-bold">FEO (Caja Real)</div>
                  <div className={`font-extrabold ${(cashFlowVsWorkingCapitalAndProfitability.flujoOperativoEFE ?? 0) >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    ${formatNumber(cashFlowVsWorkingCapitalAndProfitability.flujoOperativoEFE)}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between p-2 rounded-lg bg-muted/20">
                <span className="text-muted-foreground">Calidad de Caja:</span>
                <Badge
                  variant="outline"
                  className={`font-bold text-[10px] ${
                    cashFlowVsWorkingCapitalAndProfitability.diagnosticoCalidadCaja === 'Trampa de Utilidad en Papel' ||
                    cashFlowVsWorkingCapitalAndProfitability.diagnosticoCalidadCaja === 'Déficit Operativo Severo'
                      ? 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30'
                      : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30'
                  }`}
                >
                  {cashFlowVsWorkingCapitalAndProfitability.diagnosticoCalidadCaja}
                </Badge>
              </div>

              {cashFlowVsWorkingCapitalAndProfitability.alertaCrecimientoEmpobrecedor && (
                <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-800 dark:text-rose-300 font-medium text-[11px]">
                  {cashFlowVsWorkingCapitalAndProfitability.detalleCrecimientoEmpobrecedor}
                </div>
              )}

              <p className="text-foreground/90 leading-relaxed bg-teal-50/50 dark:bg-teal-950/20 p-2.5 rounded-lg border border-teal-200/50 dark:border-teal-900/30">
                {cashFlowVsWorkingCapitalAndProfitability.impactoCapitalTrabajo}
              </p>

              <div className="space-y-1 text-[11px]">
                <p><strong>Cartera (EAF):</strong> {cashFlowVsWorkingCapitalAndProfitability.analisisCuentasComerciales.origenAplicacionCartera}</p>
                <p><strong>Inventarios (EAF):</strong> {cashFlowVsWorkingCapitalAndProfitability.analisisCuentasComerciales.origenAplicacionInventarios}</p>
              </div>
            </div>

            {onNavigateTab && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onNavigateTab('efe')}
                className="w-full mt-2 text-xs font-semibold gap-1.5"
              >
                <span>Explorar Flujo de Efectivo EFE</span>
                <ArrowRight className="h-3 w-3" />
              </Button>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 4. PLAN DE ACCION PRIORIZADO (RECOMENDACIONES CONDICIONALES Y CRUZADAS) */}
      <Card className="border shadow-sm">
        <CardHeader className="pb-3 border-b border-border/40">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                <Target className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-base sm:text-lg font-bold text-foreground">
                  Recomendaciones para Mejorar la Empresa
                </CardTitle>
                <CardDescription className="text-xs">
                  Acciones clave para optimizar liquidez, rentabilidad, estructura de costos y solvencia
                </CardDescription>
              </div>
            </div>
            <Badge variant="outline" className="font-bold text-xs bg-primary/5 text-primary border-primary/20">
              {planAccionPriorizado.length} {planAccionPriorizado.length === 1 ? 'Recomendación' : 'Recomendaciones'}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="pt-4 space-y-3">
          {planAccionPriorizado.map((act) => {
            const priorityBadge = act.prioridad === 'ALTA'
              ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
              : act.prioridad === 'MEDIA'
              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
              : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';

            return (
              <div
                key={act.id}
                className="p-4 rounded-xl border border-border/70 bg-card hover:border-primary/40 transition-all space-y-2.5 shadow-2xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={`font-black text-[10px] uppercase ${priorityBadge}`}>
                      {act.prioridad}
                    </Badge>
                    <h4 className="text-xs sm:text-sm font-bold text-foreground">{act.titulo}</h4>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-muted-foreground font-semibold">Plazo:</span>
                    <Badge variant="secondary" className="text-[10px]">
                      {act.plazo}
                    </Badge>
                  </div>
                </div>

                <p className="text-xs text-foreground/90 leading-relaxed font-medium">
                  {act.accion}
                </p>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-border/40 text-[11px]">
                  <div className="text-muted-foreground">
                    <strong className="text-foreground">Impacto Esperado:</strong> {act.impactoEsperado}
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {act.modulosRelacionados.map((m) => (
                      <Badge key={m} variant="outline" className="text-[9px] bg-muted/50 text-muted-foreground border-border/60">
                        {m}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
