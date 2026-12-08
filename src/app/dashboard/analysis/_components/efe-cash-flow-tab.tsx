'use client';

// ============================================================================
// MODULO 07: ESTADO DE FLUJOS DE EFECTIVO (EFE) - VISTA Y METODOS
// ============================================================================
// Este componente muestra como se mueve el dinero real dentro de la empresa
// durante el periodo contable, clasificado en 3 actividades fundamentales:
//
// 1. Actividades de Operacion: Cobros a clientes, pagos a proveedores y empleados.
// 2. Actividades de Inversion: Compra o venta de activos fijos (propiedad, planta, equipo).
// 3. Actividades de Financiacion: Prestamos bancarios, emision de acciones o dividendos.
//
// Permite alternar entre dos metodos reconocidos internacionalmente:
// - Metodo Indirecto: Parte de la Utilidad Neta y ajusta partidas no monetarias (depreciacion, etc.)
// - Metodo Directo: Muestra directamente las entradas y salidas brutas de efectivo.
// ============================================================================

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ArrowRightLeft, TrendingUp, TrendingDown, DollarSign, Wallet, Activity, Info, CheckCircle2 } from 'lucide-react';
import { EFEDetailedResult } from '@/lib/finance-calculations';
import { StructuredAIInsights, SectionAnalysisData } from './structured-ai-insights';

interface EFECashFlowTabProps {
  efeDetailed: EFEDetailedResult | null;
  formatNumber: (val?: number | null) => string;
  efeAnalysis?: SectionAnalysisData;
}

export function EFECashFlowTab({ efeDetailed, formatNumber, efeAnalysis }: EFECashFlowTabProps) {
  const [method, setMethod] = useState<'indirect' | 'direct'>('indirect');

  if (!efeDetailed) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        No hay datos suficientes para generar el Estado de Flujos de Efectivo.
      </div>
    );
  }

  const { metodoIndirecto, metodoDirecto, resumen } = efeDetailed;
  const isPositiveCash = resumen.aumentoNetoEfectivo >= 0;

  // Formato contable: $1.470.000 para positivos, ($400.000) para negativos, '-' para cero
  const formatAccounting = (val?: number | null) => {
    if (val === undefined || val === null || val === 0) return '-';
    const formatted = Math.abs(val).toLocaleString('es-ES', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
    return val < 0 ? `($${formatted})` : `$${formatted}`;
  };

  return (
    <div className="space-y-6">
      {/* Header Principal del Módulo con Selector de Método */}
      <Card className="rounded-3xl border border-border/80 bg-card shadow-xs overflow-hidden">
        <CardHeader className="p-6 md:p-8 border-b border-border/60 bg-muted/10">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="p-3 rounded-2xl bg-teal-500/10 text-teal-700 dark:text-teal-400 shrink-0">
                <ArrowRightLeft className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <CardTitle className="text-xl md:text-2xl font-black tracking-tight text-foreground">
                    Estado de Flujos de Efectivo (EFE)
                  </CardTitle>
                  <Badge variant="outline" className="text-xs font-bold text-teal-700 dark:text-teal-400 border-teal-300 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40">
                    Dual: Directo / Indirecto
                  </Badge>
                </div>
                <CardDescription className="text-xs md:text-sm text-muted-foreground mt-1">
                  Muestra las entradas y salidas reales de dinero clasificadas en Actividades de Operación, Inversión y Financiamiento.
                </CardDescription>
              </div>
            </div>

            {/* Indicador de Estado */}
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs font-bold text-teal-700 dark:text-teal-400 border-teal-300 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 py-1 px-3">
                Norma NIC 7 / NIIF
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-6 md:p-8 space-y-6">
          {/* Pestañas Principales: Método Indirecto vs Método Directo */}
          <Tabs value={method} onValueChange={(val) => setMethod(val as any)} className="space-y-6">
            <TabsList className="grid grid-cols-2 w-full h-auto p-1.5 bg-muted/60 rounded-2xl border border-border/60">
              <TabsTrigger
                value="indirect"
                className="text-xs sm:text-sm font-bold py-3 rounded-xl data-[state=active]:bg-[#1d4ed8] data-[state=active]:text-white data-[state=active]:shadow-md flex items-center justify-center gap-2 transition-all"
              >
                <Activity className="h-4 w-4" />
                <span>1. Estado de Flujo de Efectivo - Método Indirecto</span>
              </TabsTrigger>
              <TabsTrigger
                value="direct"
                className="text-xs sm:text-sm font-bold py-3 rounded-xl data-[state=active]:bg-[#1d4ed8] data-[state=active]:text-white data-[state=active]:shadow-md flex items-center justify-center gap-2 transition-all"
              >
                <DollarSign className="h-4 w-4" />
                <span>2. Estado de Flujo de Efectivo - Método Directo</span>
              </TabsTrigger>
            </TabsList>

            {/* 4 Tarjetas KPI de Resumen de Flujo */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* 1. Flujo de Operación */}
              {(() => {
                const valOp = method === 'indirect' ? metodoIndirecto.totalOperacion : metodoDirecto.totalOperacionDirecto;
                const isPos = valOp >= 0;
                return (
                  <div className="p-5 rounded-2xl border border-border/80 bg-linear-to-b from-card to-muted/20 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Flujo de Operación</span>
                      <Badge variant={isPos ? 'default' : 'destructive'} className="text-[10px] font-bold py-0.5 px-2 shrink-0">
                        {isPos ? 'Generador (+)' : 'Deficitario (-)'}
                      </Badge>
                    </div>
                    <div className="my-3">
                      <div className="text-xl sm:text-2xl font-black text-foreground tabular-nums tracking-tight whitespace-nowrap">
                        {valOp < 0 ? `-$${formatNumber(Math.abs(valOp))}` : `$${formatNumber(valOp)}`}
                      </div>
                    </div>
                    <div className="text-[11px] text-muted-foreground font-medium leading-relaxed border-t border-border/40 pt-2">
                      {method === 'indirect' ? 'Utilidad Neta y Capital de Trabajo' : 'Cobros menos pagos de operación'}
                    </div>
                  </div>
                );
              })()}

              {/* 2. Flujo de Inversión */}
              {(() => {
                const valInv = metodoIndirecto.totalInversion;
                return (
                  <div className="p-5 rounded-2xl border border-border/80 bg-linear-to-b from-card to-muted/20 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Flujo de Inversión</span>
                      <Badge variant="outline" className="text-[10px] font-semibold text-muted-foreground py-0.5 px-2 shrink-0">
                        CAPEX
                      </Badge>
                    </div>
                    <div className="my-3">
                      <div className="text-xl sm:text-2xl font-black text-foreground tabular-nums tracking-tight whitespace-nowrap">
                        {valInv < 0 ? `-$${formatNumber(Math.abs(valInv))}` : `$${formatNumber(valInv)}`}
                      </div>
                    </div>
                    <div className="text-[11px] text-muted-foreground font-medium leading-relaxed border-t border-border/40 pt-2">
                      Adquisición o venta de activos fijos
                    </div>
                  </div>
                );
              })()}

              {/* 3. Flujo de Financiamiento */}
              {(() => {
                const valFin = metodoIndirecto.totalFinanciamiento;
                return (
                  <div className="p-5 rounded-2xl border border-border/80 bg-linear-to-b from-card to-muted/20 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Flujo de Financiación</span>
                      <Badge variant="outline" className="text-[10px] font-semibold text-muted-foreground py-0.5 px-2 shrink-0">
                        Deuda / Capital
                      </Badge>
                    </div>
                    <div className="my-3">
                      <div className={`text-xl sm:text-2xl font-black tabular-nums tracking-tight whitespace-nowrap ${valFin < 0 ? 'text-foreground' : 'text-foreground'}`}>
                        {valFin < 0 ? `-$${formatNumber(Math.abs(valFin))}` : `$${formatNumber(valFin)}`}
                      </div>
                    </div>
                    <div className="text-[11px] text-muted-foreground font-medium leading-relaxed border-t border-border/40 pt-2">
                      Préstamos bancarios, deudas y dividendos
                    </div>
                  </div>
                );
              })()}

              {/* 4. Variación Neta de Efectivo */}
              <div className={`p-5 rounded-2xl border ${isPositiveCash ? 'border-emerald-200/80 bg-emerald-50/60 dark:bg-emerald-950/20 dark:border-emerald-900/40' : 'border-rose-200/80 bg-rose-50/60 dark:bg-rose-950/20 dark:border-rose-900/40'} shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow`}>
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[11px] font-extrabold uppercase tracking-wider ${isPositiveCash ? 'text-emerald-900 dark:text-emerald-300' : 'text-rose-900 dark:text-rose-300'}`}>
                    Variación Neta
                  </span>
                  <div className={`p-1 rounded-full ${isPositiveCash ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300' : 'bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300'}`}>
                    {isPositiveCash ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                  </div>
                </div>
                <div className="my-3">
                  <div className={`text-xl sm:text-2xl font-black tabular-nums tracking-tight whitespace-nowrap ${isPositiveCash ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}`}>
                    {isPositiveCash ? '+$' : '-$'}{formatNumber(Math.abs(resumen.aumentoNetoEfectivo))}
                  </div>
                </div>
                <div className="text-[11px] font-medium text-muted-foreground leading-relaxed border-t border-border/40 pt-2">
                  Inicio: <span className="font-semibold text-foreground">${formatNumber(resumen.efectivoInicioPeriodo)}</span> → Final: <span className="font-semibold text-foreground">${formatNumber(resumen.efectivoFinalPeriodo)}</span>
                </div>
              </div>
            </div>

            {/* CONTENIDO PESTAÑA 1: MÉTODO INDIRECTO */}
            <TabsContent value="indirect" className="space-y-6 pt-2 m-0">
              <div className="rounded-xl border border-blue-900/20 dark:border-blue-700/30 overflow-hidden shadow-sm">
                <Table className="w-full text-sm">
                  {/* Encabezado Azul Marino */}
                  <TableHeader>
                    <TableRow className="bg-[#172554] hover:bg-[#172554] text-white border-b-0">
                      <TableHead className="font-bold text-white text-base py-3 pl-4">Concepto</TableHead>
                      <TableHead className="text-right font-bold text-white text-base py-3 pr-4 w-[180px] sm:w-[220px]">Monto</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {/* 1. ACTIVIDADES DE OPERACIÓN */}
                    <TableRow className="bg-blue-50/70 dark:bg-blue-950/40 border-y border-blue-200/50 dark:border-blue-900/40">
                      <TableCell colSpan={2} className="font-extrabold text-blue-950 dark:text-blue-100 pl-4 py-2 text-xs md:text-sm uppercase tracking-wide">
                        1. Flujos de Efectivo por Actividades de Operación
                      </TableCell>
                    </TableRow>

                    {/* Utilidad Neta */}
                    <TableRow className="hover:bg-muted/30 border-b border-border/40">
                      <TableCell className="font-semibold text-foreground pl-6">
                        Utilidad Neta
                      </TableCell>
                      <TableCell className={`text-right font-semibold tabular-nums pr-4 ${metodoIndirecto.utilidadNeta < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-foreground'}`}>
                        {formatAccounting(metodoIndirecto.utilidadNeta)}
                      </TableCell>
                    </TableRow>

                    {/* Ajustes por partidas que no requieren uso de efectivo */}
                    <TableRow className="bg-muted/20">
                      <TableCell colSpan={2} className="font-medium italic text-muted-foreground pl-8 py-1.5 text-xs">
                        Ajustes por partidas que no requieren uso de efectivo:
                      </TableCell>
                    </TableRow>
                    {metodoIndirecto.ajustesPartidasNoEfectivo.length > 0 ? (
                      metodoIndirecto.ajustesPartidasNoEfectivo.map((item, idx) => (
                        <TableRow key={`ajuste-${idx}`} className="hover:bg-muted/30 border-b border-border/30">
                          <TableCell className="text-foreground pl-10 text-xs md:text-sm">
                            {item.cuenta}
                          </TableCell>
                          <TableCell className={`text-right tabular-nums pr-4 text-xs md:text-sm ${item.monto < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-foreground'}`}>
                            {formatAccounting(item.monto)}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow className="hover:bg-muted/30 border-b border-border/30">
                        <TableCell className="text-muted-foreground pl-10 text-xs md:text-sm">
                          (+) Depreciación y amortización
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground pr-4 text-xs md:text-sm">-</TableCell>
                      </TableRow>
                    )}

                    {/* Cambios en activos y pasivos operativos (Capital de Trabajo) */}
                    <TableRow className="bg-muted/20">
                      <TableCell colSpan={2} className="font-medium italic text-muted-foreground pl-8 py-1.5 text-xs">
                        Cambios en activos y pasivos operativos:
                      </TableCell>
                    </TableRow>
                    {metodoIndirecto.cambiosCapitalTrabajo.length > 0 ? (
                      metodoIndirecto.cambiosCapitalTrabajo.map((item, idx) => (
                        <TableRow key={`wc-${idx}`} className="hover:bg-muted/30 border-b border-border/30">
                          <TableCell className="text-foreground pl-10 text-xs md:text-sm">
                            {item.cuenta}
                          </TableCell>
                          <TableCell className={`text-right tabular-nums pr-4 text-xs md:text-sm ${item.monto < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-foreground'}`}>
                            {formatAccounting(item.monto)}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow className="hover:bg-muted/30 border-b border-border/30">
                        <TableCell className="text-muted-foreground pl-10 text-xs md:text-sm">
                          Sin variaciones operativas en capital de trabajo
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground pr-4 text-xs md:text-sm">-</TableCell>
                      </TableRow>
                    )}

                    {/* Flujo Neto de Actividades de Operación */}
                    <TableRow className="bg-blue-50/40 dark:bg-blue-950/20 font-bold border-t border-b border-border">
                      <TableCell className="font-bold text-foreground pl-6">
                        Flujo Neto de Actividades de Operación
                      </TableCell>
                      <TableCell className={`text-right font-extrabold tabular-nums pr-4 text-sm md:text-base ${metodoIndirecto.totalOperacion < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        {formatAccounting(metodoIndirecto.totalOperacion)}
                      </TableCell>
                    </TableRow>

                    {/* 2. ACTIVIDADES DE INVERSIÓN */}
                    <TableRow className="bg-blue-50/70 dark:bg-blue-950/40 border-y border-blue-200/50 dark:border-blue-900/40">
                      <TableCell colSpan={2} className="font-extrabold text-blue-950 dark:text-blue-100 pl-4 py-2 text-xs md:text-sm uppercase tracking-wide">
                        2. Flujos de Efectivo por Actividades de Inversión
                      </TableCell>
                    </TableRow>
                    {metodoIndirecto.inversion.length > 0 ? (
                      metodoIndirecto.inversion.map((item, idx) => (
                        <TableRow key={`inv-${idx}`} className="hover:bg-muted/30 border-b border-border/30">
                          <TableCell className="text-foreground pl-6 text-xs md:text-sm">
                            {item.cuenta}
                          </TableCell>
                          <TableCell className={`text-right tabular-nums pr-4 text-xs md:text-sm ${item.monto < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-foreground'}`}>
                            {formatAccounting(item.monto)}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow className="hover:bg-muted/30 border-b border-border/30">
                        <TableCell className="text-muted-foreground pl-6 text-xs md:text-sm">
                          Adquisición / Venta de propiedad, planta y equipo
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground pr-4 text-xs md:text-sm">-</TableCell>
                      </TableRow>
                    )}
                    <TableRow className="bg-blue-50/40 dark:bg-blue-950/20 font-bold border-t border-b border-border">
                      <TableCell className="font-bold text-foreground pl-6">
                        Flujo Neto de Actividades de Inversión
                      </TableCell>
                      <TableCell className={`text-right font-extrabold tabular-nums pr-4 text-sm md:text-base ${metodoIndirecto.totalInversion < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-foreground'}`}>
                        {formatAccounting(metodoIndirecto.totalInversion)}
                      </TableCell>
                    </TableRow>

                    {/* 3. ACTIVIDADES DE FINANCIACIÓN */}
                    <TableRow className="bg-blue-50/70 dark:bg-blue-950/40 border-y border-blue-200/50 dark:border-blue-900/40">
                      <TableCell colSpan={2} className="font-extrabold text-blue-950 dark:text-blue-100 pl-4 py-2 text-xs md:text-sm uppercase tracking-wide">
                        3. Flujos de Efectivo por Actividades de Financiación
                      </TableCell>
                    </TableRow>
                    {metodoIndirecto.financiamiento.length > 0 ? (
                      metodoIndirecto.financiamiento.map((item, idx) => (
                        <TableRow key={`fin-${idx}`} className="hover:bg-muted/30 border-b border-border/30">
                          <TableCell className="text-foreground pl-6 text-xs md:text-sm">
                            {item.cuenta}
                          </TableCell>
                          <TableCell className={`text-right tabular-nums pr-4 text-xs md:text-sm ${item.monto < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-foreground'}`}>
                            {formatAccounting(item.monto)}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow className="hover:bg-muted/30 border-b border-border/30">
                        <TableCell className="text-muted-foreground pl-6 text-xs md:text-sm">
                          Sin variaciones en actividades de financiación
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground pr-4 text-xs md:text-sm">-</TableCell>
                      </TableRow>
                    )}
                    <TableRow className="bg-blue-50/40 dark:bg-blue-950/20 font-bold border-t border-b border-border">
                      <TableCell className="font-bold text-foreground pl-6">
                        Flujo Neto de Actividades de Financiación
                      </TableCell>
                      <TableCell className={`text-right font-extrabold tabular-nums pr-4 text-sm md:text-base ${metodoIndirecto.totalFinanciamiento < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-foreground'}`}>
                        {formatAccounting(metodoIndirecto.totalFinanciamiento)}
                      </TableCell>
                    </TableRow>

                    {/* CONCILIACIÓN FINAL */}
                    {/* Variación Neta con doble línea inferior */}
                    <TableRow className="border-t-2 border-b-2 border-double border-foreground/70 bg-muted/40 font-black">
                      <TableCell className="font-black text-foreground pl-4 py-2.5 text-xs md:text-sm uppercase">
                        Variación Neta de Efectivo y Equivalentes
                      </TableCell>
                      <TableCell className={`text-right font-black tabular-nums pr-4 text-sm md:text-base ${resumen.aumentoNetoEfectivo < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        {formatAccounting(resumen.aumentoNetoEfectivo)}
                      </TableCell>
                    </TableRow>

                    {/* Efectivo al inicio */}
                    <TableRow className="hover:bg-muted/20 border-b border-border/30">
                      <TableCell className="text-foreground pl-6 py-2 text-xs md:text-sm">
                        Efectivo y equivalentes al inicio del periodo
                      </TableCell>
                      <TableCell className="text-right font-medium text-foreground tabular-nums pr-4 text-xs md:text-sm">
                        {formatAccounting(resumen.efectivoInicioPeriodo)}
                      </TableCell>
                    </TableRow>

                    {/* Efectivo al final */}
                    <TableRow className="bg-muted/50 font-black border-t-2 border-foreground/30">
                      <TableCell className="font-black text-foreground pl-4 py-2.5 text-xs md:text-sm">
                        Efectivo y equivalentes al final del periodo
                      </TableCell>
                      <TableCell className="text-right font-black text-foreground tabular-nums pr-4 text-sm md:text-base">
                        {formatAccounting(resumen.efectivoFinalPeriodo)}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>

              {/* Diagnóstico específico Método Indirecto */}
              {(() => {
                const analysisIndirecto: SectionAnalysisData = {
                  resumen: `El Método Indirecto concilia la Utilidad Neta con el flujo de efectivo real mediante los ajustes por partidas no monetarias ($${formatNumber(metodoIndirecto.ajustesPartidasNoEfectivo.reduce((a, b) => a + b.monto, 0))}) y la absorción o liberación de Capital de Trabajo ($${formatNumber(metodoIndirecto.cambiosCapitalTrabajo.reduce((a, b) => a + b.monto, 0))}).`,
                  insights: [
                    {
                      indicador: 'Flujo de Operación - Método Indirecto (Utilidad Neta y Capital de Trabajo)',
                      resultado: `El flujo neto de actividades de operación totalizó $${formatNumber(metodoIndirecto.totalOperacion)}, partiendo de una Utilidad Neta de $${formatAccounting(metodoIndirecto.utilidadNeta)}.`,
                      causa: 'Explicado por la reintegración de gastos virtuales que no implicaron salida de dinero (como depreciaciones y estimaciones) y las variaciones netas en cuentas por cobrar, inventarios y cuentas por pagar.',
                      implicacion: metodoIndirecto.totalOperacion >= 0
                        ? 'La utilidad contable se convierte efectivamente en efectivo operativo real, garantizando la continuidad de las operaciones sin depender de crédito forzoso.'
                        : 'Existe una divergencia entre la utilidad contable y el efectivo real debido a acumulación excesiva de inventarios o retrasos en la recuperación de cartera.',
                    },
                    {
                      indicador: 'Flujo de Inversión (Activos Fijos y CAPEX)',
                      resultado: `El flujo de actividades de inversión se ubicó en $${formatNumber(metodoIndirecto.totalInversion)}.`,
                      causa: 'Corresponde a la adquisición o desinversión neta de propiedad, planta y equipo para modernización o expansión de la capacidad operativa.',
                      implicacion: 'Mide la tasa de reinversión en bienes de capital para respaldar el volumen de negocio futuro.',
                    },
                    {
                      indicador: 'Flujo de Financiación (Deuda a Largo Plazo y Dividendos)',
                      resultado: `El flujo neto de financiación totalizó $${formatNumber(metodoIndirecto.totalFinanciamiento)}.`,
                      causa: 'Derivado de pagos netos de préstamos bancarios, documentos por pagar a corto plazo y distribución de dividendos.',
                      implicacion: 'Una salida neta por financiación indica desapalancamiento saludable y saneamiento del pasivo exigible.',
                    },
                    {
                      indicador: 'Variación Neta de Efectivo y Conciliación Final',
                      resultado: `Variación neta del periodo de $${formatNumber(resumen.aumentoNetoEfectivo)} (Saldo Inicial: $${formatNumber(resumen.efectivoInicioPeriodo)} → Saldo Final: $${formatNumber(resumen.efectivoFinalPeriodo)}).`,
                      causa: 'Resultado neto de las tres actividades fundamentales (operación, inversión y financiamiento).',
                      implicacion: 'Proporciona solvencia inmediata para atender pasivos circulantes sin tensiones de caja.',
                    },
                  ],
                  diagnostico: `El Método Indirecto valida la calidad de las ganancias al demostrar que la utilidad neta se traduce en $${formatNumber(metodoIndirecto.totalOperacion)} de fondos líquidos reales. La empresa logró atender sus compromisos de financiamiento ($${formatNumber(metodoIndirecto.totalFinanciamiento)}) y consolidar su saldo final de disponibilidades en $${formatNumber(resumen.efectivoFinalPeriodo)}.`,
                  recomendaciones: [
                    `Vigilar que el crecimiento en cuentas por cobrar e inventarios no absorba excesiva liquidez generada por la utilidad neta.`,
                    `Optimizar el plazo de financiamiento de proveedores para compensar los días de permanencia de inventario.`,
                    `Mantener la generación operativa positiva para continuar amortizando deudas financieras sin presionar el capital propio.`,
                  ],
                };

                return (
                  <StructuredAIInsights
                    title="Diagnóstico Estratégico - Método Indirecto"
                    description="Evaluación de la conciliación entre la Utilidad Neta contable y el flujo de caja operativo real."
                    data={analysisIndirecto}
                  />
                );
              })()}
            </TabsContent>

            {/* CONTENIDO PESTAÑA 2: MÉTODO DIRECTO */}
            <TabsContent value="direct" className="space-y-6 pt-2 m-0">
              <div className="rounded-xl border border-blue-900/20 dark:border-blue-700/30 overflow-hidden shadow-sm">
                <Table className="w-full text-sm">
                  {/* Encabezado Azul Marino */}
                  <TableHeader>
                    <TableRow className="bg-[#172554] hover:bg-[#172554] text-white border-b-0">
                      <TableHead className="font-bold text-white text-base py-3 pl-4">Concepto</TableHead>
                      <TableHead className="text-right font-bold text-white text-base py-3 pr-4 w-[180px] sm:w-[220px]">Monto</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {/* 1. ACTIVIDADES DE OPERACIÓN */}
                    <TableRow className="bg-blue-50/70 dark:bg-blue-950/40 border-y border-blue-200/50 dark:border-blue-900/40">
                      <TableCell colSpan={2} className="font-extrabold text-blue-950 dark:text-blue-100 pl-4 py-2 text-xs md:text-sm uppercase tracking-wide">
                        1. Flujos de Efectivo por Actividades de Operación
                      </TableCell>
                    </TableRow>

                    {/* Entradas y Salidas Operativas */}
                    {metodoDirecto.entradasOperacion.map((item, idx) => (
                      <TableRow key={`dir-in-${idx}`} className="hover:bg-muted/30 border-b border-border/30">
                        <TableCell className="text-foreground pl-6 text-xs md:text-sm font-medium">
                          {item.cuenta}
                        </TableCell>
                        <TableCell className="text-right tabular-nums pr-4 text-xs md:text-sm text-foreground">
                          {formatAccounting(item.monto)}
                        </TableCell>
                      </TableRow>
                    ))}
                    {metodoDirecto.salidasOperacion.map((item, idx) => (
                      <TableRow key={`dir-out-${idx}`} className="hover:bg-muted/30 border-b border-border/30">
                        <TableCell className="text-foreground pl-6 text-xs md:text-sm font-medium">
                          {item.cuenta}
                        </TableCell>
                        <TableCell className={`text-right tabular-nums pr-4 text-xs md:text-sm ${item.monto < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-foreground'}`}>
                          {formatAccounting(item.monto)}
                        </TableCell>
                      </TableRow>
                    ))}

                    {/* Flujo Neto de Operación */}
                    <TableRow className="bg-blue-50/40 dark:bg-blue-950/20 font-bold border-t border-b border-border">
                      <TableCell className="font-bold text-foreground pl-6">
                        Flujo Neto de Actividades de Operación
                      </TableCell>
                      <TableCell className={`text-right font-extrabold tabular-nums pr-4 text-sm md:text-base ${metodoDirecto.totalOperacionDirecto < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        {formatAccounting(metodoDirecto.totalOperacionDirecto)}
                      </TableCell>
                    </TableRow>

                    {/* 2. ACTIVIDADES DE INVERSIÓN */}
                    <TableRow className="bg-blue-50/70 dark:bg-blue-950/40 border-y border-blue-200/50 dark:border-blue-900/40">
                      <TableCell colSpan={2} className="font-extrabold text-blue-950 dark:text-blue-100 pl-4 py-2 text-xs md:text-sm uppercase tracking-wide">
                        2. Flujos de Efectivo por Actividades de Inversión
                      </TableCell>
                    </TableRow>
                    {metodoDirecto.inversion.length > 0 ? (
                      metodoDirecto.inversion.map((item, idx) => (
                        <TableRow key={`dir-inv-${idx}`} className="hover:bg-muted/30 border-b border-border/30">
                          <TableCell className="text-foreground pl-6 text-xs md:text-sm font-medium">
                            {item.cuenta.replace(/^[+-]\s*/, '').replace(/^\([+-]\)\s*/, '')}
                          </TableCell>
                          <TableCell className={`text-right tabular-nums pr-4 text-xs md:text-sm ${item.monto < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-foreground'}`}>
                            {formatAccounting(item.monto)}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow className="hover:bg-muted/30 border-b border-border/30">
                        <TableCell className="text-muted-foreground pl-6 text-xs md:text-sm">
                          Compra/Venta de propiedad, planta y equipo
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground pr-4 text-xs md:text-sm">-</TableCell>
                      </TableRow>
                    )}
                    <TableRow className="bg-blue-50/40 dark:bg-blue-950/20 font-bold border-t border-b border-border">
                      <TableCell className="font-bold text-foreground pl-6">
                        Flujo Neto de Actividades de Inversión
                      </TableCell>
                      <TableCell className={`text-right font-extrabold tabular-nums pr-4 text-sm md:text-base ${metodoDirecto.totalInversion < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-foreground'}`}>
                        {formatAccounting(metodoDirecto.totalInversion)}
                      </TableCell>
                    </TableRow>

                    {/* 3. ACTIVIDADES DE FINANCIACIÓN */}
                    <TableRow className="bg-blue-50/70 dark:bg-blue-950/40 border-y border-blue-200/50 dark:border-blue-900/40">
                      <TableCell colSpan={2} className="font-extrabold text-blue-950 dark:text-blue-100 pl-4 py-2 text-xs md:text-sm uppercase tracking-wide">
                        3. Flujos de Efectivo por Actividades de Financiación
                      </TableCell>
                    </TableRow>
                    {metodoDirecto.financiamiento.length > 0 ? (
                      metodoDirecto.financiamiento.map((item, idx) => (
                        <TableRow key={`dir-fin-${idx}`} className="hover:bg-muted/30 border-b border-border/30">
                          <TableCell className="text-foreground pl-6 text-xs md:text-sm font-medium">
                            {item.cuenta.replace(/^[+-]\s*/, '').replace(/^\([+-]\)\s*/, '')}
                          </TableCell>
                          <TableCell className={`text-right tabular-nums pr-4 text-xs md:text-sm ${item.monto < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-foreground'}`}>
                            {formatAccounting(item.monto)}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow className="hover:bg-muted/30 border-b border-border/30">
                        <TableCell className="text-muted-foreground pl-6 text-xs md:text-sm">
                          Sin variaciones en actividades de financiación
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground pr-4 text-xs md:text-sm">-</TableCell>
                      </TableRow>
                    )}
                    <TableRow className="bg-blue-50/40 dark:bg-blue-950/20 font-bold border-t border-b border-border">
                      <TableCell className="font-bold text-foreground pl-6">
                        Flujo Neto de Actividades de Financiación
                      </TableCell>
                      <TableCell className={`text-right font-extrabold tabular-nums pr-4 text-sm md:text-base ${metodoDirecto.totalFinanciamiento < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-foreground'}`}>
                        {formatAccounting(metodoDirecto.totalFinanciamiento)}
                      </TableCell>
                    </TableRow>

                    {/* CONCILIACIÓN FINAL */}
                    {/* Variación Neta con doble línea inferior */}
                    <TableRow className="border-t-2 border-b-2 border-double border-foreground/70 bg-muted/40 font-black">
                      <TableCell className="font-black text-foreground pl-4 py-2.5 text-xs md:text-sm uppercase">
                        Variación Neta de Efectivo y Equivalentes
                      </TableCell>
                      <TableCell className={`text-right font-black tabular-nums pr-4 text-sm md:text-base ${resumen.aumentoNetoEfectivo < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        {formatAccounting(resumen.aumentoNetoEfectivo)}
                      </TableCell>
                    </TableRow>

                    {/* Efectivo al inicio */}
                    <TableRow className="hover:bg-muted/20 border-b border-border/30">
                      <TableCell className="text-foreground pl-6 py-2 text-xs md:text-sm">
                        Efectivo y equivalentes al inicio del periodo
                      </TableCell>
                      <TableCell className="text-right font-medium text-foreground tabular-nums pr-4 text-xs md:text-sm">
                        {formatAccounting(resumen.efectivoInicioPeriodo)}
                      </TableCell>
                    </TableRow>

                    {/* Efectivo al final */}
                    <TableRow className="bg-muted/50 font-black border-t-2 border-foreground/30">
                      <TableCell className="font-black text-foreground pl-4 py-2.5 text-xs md:text-sm">
                        Efectivo y equivalentes al final del periodo
                      </TableCell>
                      <TableCell className="text-right font-black text-foreground tabular-nums pr-4 text-sm md:text-base">
                        {formatAccounting(resumen.efectivoFinalPeriodo)}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>

              {/* Diagnóstico específico Método Directo */}
              {(() => {
                const analysisDirecto: SectionAnalysisData = {
                  resumen: `El Método Directo expone las entradas y salidas brutas de tesorería: cobros a clientes por $${formatAccounting(metodoDirecto.entradasOperacion[0]?.monto)}, pagos operativos a proveedores y gastos por $${formatAccounting(metodoDirecto.totalSalidasOperacion)}, arrojando un flujo neto de operación de $${formatAccounting(metodoDirecto.totalOperacionDirecto)}.`,
                  insights: [
                    {
                      indicador: 'Cobranza en Efectivo de Clientes (Entradas Brutas)',
                      resultado: `Cobros procedentes de clientes sumaron $${formatAccounting(metodoDirecto.entradasOperacion[0]?.monto)}.`,
                      causa: 'Determinado por las ventas brutas del ejercicio ajustadas por el aumento o disminución en la cartera de cuentas por cobrar comerciales.',
                      implicacion: 'Es la fuente primaria de liquidez genuina; una alta recaudación sobre ventas valida la efectividad del área comercial y crediticia.',
                    },
                    {
                      indicador: 'Desembolsos Operativos (Pagos Brutos a Proveedores y Gastos)',
                      resultado: `Los desembolsos por compras, nómina, gastos operativos e impuestos sumaron $${formatAccounting(metodoDirecto.totalSalidasOperacion)}.`,
                      causa: 'Explicado por el costo de reposición de mercancías, pago de remuneraciones, impuestos sobre la renta devengados y gastos administrativos monetarios.',
                      implicacion: 'Controlar el ritmo de salidas de efectivo evita drenar los fondos de tesorería antes de la recuperación de las cobranzas.',
                    },
                    {
                      indicador: 'Flujo Neto Operativo Directo vs Salidas de Inversión y Financiación',
                      resultado: `Flujo neto de operación de $${formatAccounting(metodoDirecto.totalOperacionDirecto)}, inversión de $${formatAccounting(metodoDirecto.totalInversion)} y financiación de $${formatAccounting(metodoDirecto.totalFinanciamiento)}.`,
                      causa: 'Diferencial entre cobros efectivos y la totalidad de salidas monetarias por operación, pago de deuda y bienes de capital.',
                      implicacion: 'Confirma la capacidad de la empresa para cubrir sus pagos cotidianos y retribuir a acreedores y accionistas sin descapitalizarse.',
                    },
                  ],
                  diagnostico: `El Método Directo revela una sólida disciplina de tesorería: los cobros a clientes de $${formatAccounting(metodoDirecto.entradasOperacion[0]?.monto)} superaron con creces los desembolsos operativos de $${formatAccounting(metodoDirecto.totalSalidasOperacion)}, permitiendo una generación operativa de $${formatAccounting(metodoDirecto.totalOperacionDirecto)} y cerrando con una caja disponible de $${formatAccounting(resumen.efectivoFinalPeriodo)}.`,
                  recomendaciones: [
                    `Monitorear el desfase entre las fechas de cobro a clientes y las fechas de pago a proveedores para mantener holgura diaria de tesorería.`,
                    `Negociar condiciones de pago favorables con proveedores estratégicos sin incurrir en recargos por mora.`,
                    `Asegurar que los cobros en efectivo crezcan al mismo ritmo que las ventas facturadas del negocio.`,
                  ],
                };

                return (
                  <StructuredAIInsights
                    title="Diagnóstico Estratégico - Método Directo"
                    description="Evaluación de cobros brutos a clientes, desembolsos directos y solvencia operativa de tesorería."
                    data={analysisDirecto}
                  />
                );
              })()}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
