'use client';

// ============================================================================
// MODULO 09: ESTADOS FINANCIEROS PROFORMA Y FONDOS EXTERNOS REQUERIDOS (FER)
// ============================================================================
// Los Estados Proforma son proyecciones del Estado de Resultados y del Balance
// General para un periodo futuro (ej. el proximo ano o ciclo).
//
// Conceptos clave:
// 1. Estado de Resultados Proforma: Estima ingresos futuros, costos y la Utilidad Neta proyectada.
// 2. Balance General Proforma: Estima los activos necesarios para soportar ese nivel de operacion.
// 3. Fondos Externos Requeridos (FER): Si los activos crecen mas que el financiamiento espontaneo
//    y las utilidades retenidas, FER indica cuanto dinero prestado o capital nuevo se necesita conseguir.
// ============================================================================

import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  FileText,
  AlertCircle,
  CheckCircle,
  SlidersHorizontal,
  RotateCcw,
  Link2,
  Layers,
  Sparkles
} from 'lucide-react';
import {
  calculateProformaStatements,
  FinancialData,
  ProformaStatementRow,
  ProformaBalanceRow,
} from '@/lib/finance-calculations';

interface ProformaStatementsTabProps {
  financialData?: FinancialData | null;
  formatNumber: (val?: number | null) => string;
}

// Helpers de formateo idénticos a las capturas de referencia:
// Valores negativos entre paréntesis: ($7.800.000)
// Separador de miles con punto (.) y decimales con coma (,)
export const formatCurrencyLatam = (val?: number | null, isExpense: boolean = false): string => {
  if (val === undefined || val === null || isNaN(val)) return '—';
  const isNegative = val < 0 || (isExpense && val > 0);
  const absVal = Math.round(Math.abs(val));
  const formatted = absVal.toLocaleString('es-ES').replace(/,/g, '.');
  if (isNegative) {
    return `($${formatted})`;
  }
  return `$${formatted}`;
};

export const formatPercentLatam = (val?: number | null): string => {
  if (val === undefined || val === null || isNaN(val)) return '—';
  const sign = val < 0 ? '-' : '';
  const absVal = Math.abs(val);
  const formatted = absVal.toFixed(1).replace('.', ',');
  return `${sign}${formatted}%`;
};

export function ProformaStatementsTab({ financialData }: ProformaStatementsTabProps) {
  // Parámetros por defecto según el caso de estudio de las capturas (10% crecimiento, 100% retención)
  const [crecimientoPct, setCrecimientoPct] = useState<number>(10);
  const [retencionPct, setRetencionPct] = useState<number>(100);
  const [activeTab, setActiveTab] = useState<string>('er');
  const [dataMode, setDataMode] = useState<'case_study' | 'uploaded'>('case_study');

  const hasUploadedData = useMemo(() => {
    return Boolean(
      financialData &&
      Object.keys(financialData.incomeStatement?.periodoActual || {}).length > 0
    );
  }, [financialData]);

  const proforma = useMemo(() => {
    const forceCase = dataMode === 'case_study' || !hasUploadedData;
    return calculateProformaStatements(
      financialData,
      Number(crecimientoPct) || 0,
      Number(retencionPct) || 0,
      forceCase
    );
  }, [financialData, crecimientoPct, retencionPct, dataMode, hasUploadedData]);

  const resetToCaseDefaults = () => {
    setCrecimientoPct(10);
    setRetencionPct(100);
    setDataMode('case_study');
  };

  const { estadoResultadosFilas, balanceGeneralFilas, analisisFER } = proforma;

  return (
    <div className="space-y-6">
      {/* Header del Módulo */}
      <Card className="rounded-3xl border border-border/80 bg-card shadow-xs overflow-hidden">
        <CardHeader className="p-6 md:p-8 border-b border-border/60 bg-gradient-to-r from-blue-900/10 via-background to-indigo-900/10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="p-3.5 rounded-2xl bg-[#1f4e78] text-white shadow-md shrink-0">
                <FileText className="h-6 w-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <CardTitle className="text-xl md:text-2xl font-black tracking-tight text-foreground">
                    Estados Proforma y Reporte Integrado
                  </CardTitle>
                  <Badge className="bg-[#1f4e78] hover:bg-[#1f4e78] text-white font-bold text-xs px-2.5 py-0.5">
                    Proyección Oficial 2024-2025
                  </Badge>
                </div>
                <CardDescription className="text-xs md:text-sm text-muted-foreground mt-1">
                  Modelo financiero interactivo de Estado de Resultados y Balance General Proforma con integración directa de Impuestos y Utilidad Retenida.
                </CardDescription>
              </div>
            </div>

            {/* Selector de Fuente de Datos */}
            <div className="flex items-center gap-2 self-start md:self-auto bg-muted/60 p-1.5 rounded-2xl border border-border">
              <Button
                variant={dataMode === 'case_study' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setDataMode('case_study')}
                className={`text-xs font-bold rounded-xl h-8 px-3 ${dataMode === 'case_study' ? 'bg-[#1f4e78] text-white hover:bg-[#1a4163]' : ''}`}
              >
                <Sparkles className="h-3.5 w-3.5 mr-1.5" /> Caso de Estudio Referencia
              </Button>
              {hasUploadedData && (
                <Button
                  variant={dataMode === 'uploaded' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setDataMode('uploaded')}
                  className={`text-xs font-bold rounded-xl h-8 px-3 ${dataMode === 'uploaded' ? 'bg-[#1f4e78] text-white hover:bg-[#1a4163]' : ''}`}
                >
                  <Layers className="h-3.5 w-3.5 mr-1.5" /> Mis Datos Cargados
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-6 md:p-8 space-y-6">
          {/* Panel de Parámetros de Proyección Proforma */}
          <div className="p-5 rounded-2xl border border-border/80 bg-muted/20 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 font-bold text-sm text-foreground">
                <SlidersHorizontal className="h-4 w-4 text-[#1f4e78] dark:text-blue-400" />
                <span>Variables de Proyección Proforma (Dinámicas)</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={resetToCaseDefaults}
                className="text-xs font-semibold h-7 rounded-lg gap-1.5 text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="h-3 w-3" /> Restaurar Caso Base (10% / 100%)
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-background p-3.5 rounded-xl border border-border space-y-1.5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold text-foreground">Crecimiento en Ventas</Label>
                  <span className="text-xs font-black text-[#1f4e78] dark:text-blue-400">+{crecimientoPct}%</span>
                </div>
                <Input
                  type="number"
                  value={crecimientoPct}
                  onChange={(e) => setCrecimientoPct(Number(e.target.value))}
                  className="font-bold text-base h-9"
                />
                <span className="text-[11px] text-muted-foreground">Impacta ventas, costos y pasivos espontáneos.</span>
              </div>

              <div className="bg-background p-3.5 rounded-xl border border-border space-y-1.5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold text-foreground">Tasa Retención Utilidad</Label>
                  <span className="text-xs font-black text-emerald-600 dark:text-emerald-400">{retencionPct}%</span>
                </div>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={retencionPct}
                  onChange={(e) => setRetencionPct(Math.min(100, Math.max(0, Number(e.target.value))))}
                  className="font-bold text-base h-9"
                />
                <span className="text-[11px] text-muted-foreground">Reparto de dividendos: {100 - retencionPct}%.</span>
              </div>

              <div className="p-3.5 bg-background rounded-xl border border-border flex flex-col justify-center shadow-2xs">
                <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">ISR Proforma (30%)</span>
                <span className="text-lg font-black text-foreground tabular-nums">$ {formatCurrencyLatam(proforma.estadoResultadosProforma.impuestos).replace(/[()$]/g, '')}</span>
                <span className="text-[11px] text-blue-600 dark:text-blue-400 font-semibold flex items-center gap-1 mt-0.5">
                  <Link2 className="h-3 w-3" /> Pasa a Impuestos por pagar
                </span>
              </div>

              <div className="p-3.5 bg-background rounded-xl border border-border flex flex-col justify-center shadow-2xs">
                <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Utilidad Retenida Proforma</span>
                <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                  $ {formatCurrencyLatam(proforma.estadoResultadosProforma.utilidadesRetenidasProforma).replace(/[()$]/g, '')}
                </span>
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1 mt-0.5">
                  <Link2 className="h-3 w-3" /> Se suma al Capital Contable
                </span>
              </div>
            </div>
          </div>

          {/* Banner de Diagnóstico FER e Integración de Estados */}
          <div className="p-5 rounded-2xl border border-border bg-gradient-to-br from-slate-50 via-blue-50/30 to-background dark:from-slate-900/60 dark:via-blue-950/20 dark:to-card space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-3">
              <div className="flex items-center gap-2.5">
                {analisisFER.requiereFinanciamiento ? (
                  <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                ) : (
                  <CheckCircle className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                )}
                <div>
                  <h4 className="font-black text-sm md:text-base text-foreground">
                    Fondos Externos Requeridos (FER / DFN): $ {formatCurrencyLatam(Math.abs(analisisFER.fondosExternosRequeridos)).replace(/[()$]/g, '')}
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    Total Activo Proforma: $ {formatCurrencyLatam(proforma.balanceGeneralProforma.totalActivoProforma).replace(/[()$]/g, '')} vs Total Pasivo y Patrimonio: $ {formatCurrencyLatam(proforma.balanceGeneralProforma.totalPasivoYPatrimonio).replace(/[()$]/g, '')}
                  </p>
                </div>
              </div>

              <Badge
                variant={analisisFER.requiereFinanciamiento ? 'destructive' : 'default'}
                className="font-bold text-xs self-start sm:self-auto"
              >
                {analisisFER.requiereFinanciamiento ? 'Déficit de Financiamiento' : 'Superávit Financiero'}
              </Badge>
            </div>

            <p className="text-xs md:text-sm text-foreground/90 font-medium leading-relaxed">
              {analisisFER.diagnostico}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <div className="p-3 rounded-xl bg-background/80 border border-border text-xs space-y-1">
                <span className="font-bold text-foreground flex items-center gap-1.5 text-blue-700 dark:text-blue-400">
                  <Link2 className="h-3.5 w-3.5" /> Integración Técnica 1: Impuestos
                </span>
                <p className="text-muted-foreground leading-snug">
                  El impuesto sobre la renta provisto en el Estado de Resultados <strong>($714.000)</strong> se transfiere de forma automática al Pasivo Circulante en la cuenta <em>Impuestos por pagar</em>.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-background/80 border border-border text-xs space-y-1">
                <span className="font-bold text-foreground flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                  <Link2 className="h-3.5 w-3.5" /> Integración Técnica 2: Utilidades Retenidas
                </span>
                <p className="text-muted-foreground leading-snug">
                  La Utilidad Neta Proforma <strong>($1.666.000)</strong> con retención del 100% eleva las utilidades retenidas acumuladas de <strong>$3.000.000</strong> a <strong>$4.666.000</strong> en el Capital Contable.
                </p>
              </div>
            </div>
          </div>

          {/* Pestañas: Estado de Resultados vs Balance General */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
            <TabsList className="grid grid-cols-2 w-full sm:w-[380px] p-1 bg-muted/80 rounded-xl h-11 border border-border/60">
              <TabsTrigger value="er" className="text-xs sm:text-sm font-bold rounded-lg data-[state=active]:bg-[#1f4e78] data-[state=active]:text-white shadow-xs">
                Estado de Resultados
              </TabsTrigger>
              <TabsTrigger value="bg" className="text-xs sm:text-sm font-bold rounded-lg data-[state=active]:bg-[#1f4e78] data-[state=active]:text-white shadow-xs">
                Balance General
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: ESTADO DE RESULTADOS PROFORMA */}
            <TabsContent value="er" className="space-y-4 pt-1">
              <div className="rounded-2xl border border-slate-300 dark:border-slate-700/80 overflow-x-auto shadow-sm bg-card">
                <Table className="w-full min-w-[960px] border-collapse text-xs sm:text-sm">
                  <TableHeader>
                    <TableRow className="bg-[#1f4e78] hover:bg-[#1f4e78] border-b-2 border-[#143552]">
                      <TableHead className="text-white font-bold text-left py-3.5 px-4 min-w-[300px] border-r border-white/20 whitespace-nowrap">
                        Cuenta / Concepto Proforma
                      </TableHead>
                      <TableHead className="text-white font-bold text-right py-3.5 px-4 min-w-[170px] border-r border-white/20 whitespace-nowrap">
                        {proforma.periodoAnteriorLabel}
                      </TableHead>
                      <TableHead className="text-white font-bold text-right py-3.5 px-4 min-w-[170px] border-r border-white/20 whitespace-nowrap">
                        {proforma.periodoActualLabel}
                      </TableHead>
                      <TableHead className="text-white font-bold text-right py-3.5 px-4 min-w-[180px] border-r border-white/20 whitespace-nowrap">
                        {proforma.proyeccionLabel}
                      </TableHead>
                      <TableHead className="text-white font-bold text-right py-3.5 px-4 min-w-[140px] whitespace-nowrap">
                        % sobre Ventas
                      </TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {estadoResultadosFilas.map((row: ProformaStatementRow) => {
                      const isNetIncome = row.id === 'utilidad_neta';
                      const isHighlight = row.isHighlight;
                      const isTotalOp = row.id === 'total_gastos_operacion';
                      const isEBT = row.id === 'ebt';

                      let rowClasses = 'transition-colors border-b border-slate-200 dark:border-slate-800/80 ';

                      if (isHighlight) {
                        // Celeste institucional (#b8cce4) de la imagen de referencia
                        rowClasses += 'bg-[#b8cce4] hover:bg-[#a6bedb] text-slate-900 font-bold dark:bg-[#1a446c] dark:hover:bg-[#1c4b77] dark:text-white border-t border-b border-slate-300 dark:border-blue-900 ';
                      } else if (isTotalOp || isEBT) {
                        rowClasses += 'hover:bg-slate-50 dark:hover:bg-slate-800/50 font-bold text-foreground bg-slate-50/40 dark:bg-slate-900/20 ';
                      } else {
                        rowClasses += 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40 text-foreground/90 ';
                      }

                      if (isNetIncome) {
                        rowClasses += 'border-b-[3px] border-double border-slate-800 dark:border-slate-300 font-black ';
                      }

                      return (
                        <TableRow key={row.id} className={rowClasses}>
                          <TableCell className={`py-2.5 px-4 border-r border-slate-200/80 dark:border-slate-800/80 ${row.isExpense ? 'pl-7 text-slate-700 dark:text-slate-300' : ''} ${row.isBold || isHighlight ? 'font-bold' : 'font-medium'}`}>
                            {row.concepto}
                          </TableCell>
                          <TableCell className="text-right py-2.5 px-4 font-medium tabular-nums whitespace-nowrap border-r border-slate-200/80 dark:border-slate-800/80">
                            {formatCurrencyLatam(row.anterior, row.isExpense)}
                          </TableCell>
                          <TableCell className="text-right py-2.5 px-4 font-medium tabular-nums whitespace-nowrap border-r border-slate-200/80 dark:border-slate-800/80">
                            {formatCurrencyLatam(row.actual, row.isExpense)}
                          </TableCell>
                          <TableCell className={`text-right py-2.5 px-4 tabular-nums whitespace-nowrap border-r border-slate-200/80 dark:border-slate-800/80 ${isHighlight ? 'font-black text-slate-950 dark:text-white' : 'font-bold'}`}>
                            {formatCurrencyLatam(row.proforma, row.isExpense)}
                          </TableCell>
                          <TableCell className={`text-right py-2.5 px-4 tabular-nums whitespace-nowrap ${isHighlight ? 'font-bold' : 'font-medium text-slate-700 dark:text-slate-300'}`}>
                            {formatPercentLatam(row.pctSobreVentas)}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            {/* TAB 2: BALANCE GENERAL PROFORMA */}
            <TabsContent value="bg" className="space-y-4 pt-1">
              <div className="rounded-2xl border border-slate-300 dark:border-slate-700/80 overflow-x-auto shadow-sm bg-card">
                <Table className="w-full min-w-[960px] border-collapse text-xs sm:text-sm">
                  <TableHeader>
                    <TableRow className="bg-[#1f4e78] hover:bg-[#1f4e78] border-b-2 border-[#143552]">
                      <TableHead className="text-white font-bold text-left py-3.5 px-4 min-w-[300px] border-r border-white/20 whitespace-nowrap">
                        Estructura Patrimonial Proforma
                      </TableHead>
                      <TableHead className="text-white font-bold text-right py-3.5 px-4 min-w-[170px] border-r border-white/20 whitespace-nowrap">
                        {proforma.periodoAnteriorLabel}
                      </TableHead>
                      <TableHead className="text-white font-bold text-right py-3.5 px-4 min-w-[170px] border-r border-white/20 whitespace-nowrap">
                        Periodo Actual (2025)
                      </TableHead>
                      <TableHead className="text-white font-bold text-right py-3.5 px-4 min-w-[180px] border-r border-white/20 whitespace-nowrap">
                        Monto Proyectado Proforma
                      </TableHead>
                      <TableHead className="text-white font-bold text-right py-3.5 px-4 min-w-[140px] whitespace-nowrap">
                        Distribución (%)
                      </TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {balanceGeneralFilas.map((row: ProformaBalanceRow) => {
                      if (row.isCategoryHeader) {
                        return (
                          <TableRow key={row.id} className="bg-slate-100/95 dark:bg-slate-900/80 border-t border-b border-slate-300 dark:border-slate-700">
                            <TableCell colSpan={5} className="py-2.5 px-4 font-black text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                              {row.concepto}
                            </TableCell>
                          </TableRow>
                        );
                      }

                      if (row.isSubcategoryHeader) {
                        return (
                          <TableRow key={row.id} className="bg-slate-50/50 dark:bg-slate-900/30 border-b border-slate-200/60 dark:border-slate-800/60">
                            <TableCell colSpan={5} className="py-2 px-4 font-bold text-slate-800 dark:text-slate-200 pl-4">
                              {row.concepto}
                            </TableCell>
                          </TableRow>
                        );
                      }

                      const isHighlight = row.isHighlight;
                      const isFinalTotal = row.id === 'total_pasivo_y_patrimonio';
                      const isSubtotal = row.isSubtotal || row.isBold;

                      let rowClasses = 'transition-colors border-b border-slate-200 dark:border-slate-800/80 ';

                      if (isHighlight) {
                        rowClasses += 'bg-[#b8cce4] hover:bg-[#a6bedb] text-slate-900 font-bold dark:bg-[#1a446c] dark:hover:bg-[#1c4b77] dark:text-white border-t border-b border-slate-300 dark:border-blue-900 ';
                      } else if (isSubtotal) {
                        rowClasses += 'bg-slate-50/70 hover:bg-slate-100/70 dark:bg-slate-900/30 dark:hover:bg-slate-800/40 font-bold text-foreground ';
                      } else {
                        rowClasses += 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40 text-foreground/90 ';
                      }

                      if (isFinalTotal) {
                        rowClasses += 'border-b-[3px] border-double border-slate-800 dark:border-slate-300 font-black ';
                      }

                      return (
                        <TableRow key={row.id} className={rowClasses}>
                          <TableCell className={`py-2 px-4 border-r border-slate-200/80 dark:border-slate-800/80 ${isHighlight || isSubtotal ? 'font-bold pl-4' : 'pl-8 font-medium text-slate-700 dark:text-slate-300'}`}>
                            {row.concepto}
                          </TableCell>
                          <TableCell className={`text-right py-2 px-4 tabular-nums whitespace-nowrap border-r border-slate-200/80 dark:border-slate-800/80 ${isHighlight || isSubtotal ? 'font-bold' : 'font-medium'}`}>
                            {formatCurrencyLatam(row.anterior)}
                          </TableCell>
                          <TableCell className={`text-right py-2 px-4 tabular-nums whitespace-nowrap border-r border-slate-200/80 dark:border-slate-800/80 ${isHighlight || isSubtotal ? 'font-bold' : 'font-medium'}`}>
                            {formatCurrencyLatam(row.actual)}
                          </TableCell>
                          <TableCell className={`text-right py-2 px-4 tabular-nums whitespace-nowrap border-r border-slate-200/80 dark:border-slate-800/80 ${isHighlight ? 'font-black text-slate-950 dark:text-white' : isSubtotal ? 'font-bold' : 'font-medium'}`}>
                            {formatCurrencyLatam(row.proforma)}
                          </TableCell>
                          <TableCell className={`text-right py-2 px-4 tabular-nums whitespace-nowrap ${isHighlight ? 'font-bold' : 'font-medium text-slate-700 dark:text-slate-300'}`}>
                            {formatPercentLatam(row.distribucionPct)}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
