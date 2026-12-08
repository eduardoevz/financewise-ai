'use client';

// ============================================================================
// MODULO 08: PLANEACION Y PRESUPUESTOS OPERATIVOS Y DE CAJA
// ============================================================================
// Este modulo permite proyectar los ingresos y egresos de la empresa en base
// a parametros ajustables por el usuario (crecimiento de ventas, costos, plazos de cobro/pago).
//
// Componentes clave del presupuesto:
// 1. Presupuesto de Ventas: Proyeccion de ingresos y calendario de cobranza (contado vs credito).
// 2. Presupuesto de Compras: Estimacion de compras de mercaderia e insumos y calendario de pagos.
// 3. Presupuesto de Caja (Cash Flow): Entradas vs Salidas reales y saldo final proyectado.
// 4. Saldo Minimo de Caja: Advertencia de liquidez si el efectivo cae por debajo de la reserva de seguridad.
// ============================================================================

import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CalendarRange, DollarSign, ShoppingCart, TrendingUp, AlertTriangle, CheckCircle, SlidersHorizontal, Calculator } from 'lucide-react';
import { calculateBudgetPlanning, FinancialData } from '@/lib/finance-calculations';

interface BudgetPlanningTabProps {
  financialData?: FinancialData | null;
  formatNumber: (val?: number | null) => string;
}

export function BudgetPlanningTab({ financialData, formatNumber }: BudgetPlanningTabProps) {
  const [crecimientoPct, setCrecimientoPct] = useState<number>(10);
  const [costoPct, setCostoPct] = useState<number>(60);
  const [gastosPct, setGastosPct] = useState<number>(20);
  const [cobroContadoPct, setCobroContadoPct] = useState<number>(70);
  const [pagoContadoPct, setPagoContadoPct] = useState<number>(60);
  const [saldoMinimo, setSaldoMinimo] = useState<number>(50000);

  const budgetResult = useMemo(() => {
    if (!financialData) return null;
    return calculateBudgetPlanning(financialData, {
      crecimientoVentasPct: Number(crecimientoPct) || 0,
      costoVentasPct: Number(costoPct) || 0,
      gastosOperativosPct: Number(gastosPct) || 0,
      pctCobroContado: Number(cobroContadoPct) || 0,
      pctCobroCredito: 100 - (Number(cobroContadoPct) || 0),
      pctPagoContado: Number(pagoContadoPct) || 0,
      pctPagoCredito: 100 - (Number(pagoContadoPct) || 0),
      saldoMinimoCaja: Number(saldoMinimo) || 0,
    });
  }, [financialData, crecimientoPct, costoPct, gastosPct, cobroContadoPct, pagoContadoPct, saldoMinimo]);

  if (!budgetResult) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        Carga los estados financieros para inicializar la Planeación y Presupuestos.
      </div>
    );
  }

  const { presupuestoVentas, presupuestoCompras, presupuestoGastos, presupuestoCaja, totalesAnuales } = budgetResult;
  const totalFinanciamientoReq = presupuestoCaja.reduce((a, b) => a + b.financiamientoRequerido, 0);

  return (
    <div className="space-y-6">
      {/* Header del Módulo */}
      <Card className="rounded-3xl border border-border/80 bg-card shadow-xs overflow-hidden">
        <CardHeader className="p-6 md:p-8 border-b border-border/60 bg-muted/10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="p-3 rounded-2xl bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 shrink-0">
                <CalendarRange className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <CardTitle className="text-xl md:text-2xl font-black tracking-tight text-foreground">
                    Planeación y Presupuestos Maestros
                  </CardTitle>
                  <Badge variant="outline" className="text-xs font-bold text-indigo-700 dark:text-indigo-400 border-indigo-300 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40">
                    Proyección 4 Trimestres
                  </Badge>
                </div>
                <CardDescription className="text-xs md:text-sm text-muted-foreground mt-1">
                  Ventas proyectadas, Compras requeridas, Costo de bienes vendidos, Gastos operativos y Presupuesto de caja.
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-6 md:p-8 space-y-6">
          {/* Panel de Supuestos Interactivos */}
          <div className="p-5 rounded-2xl border border-border bg-muted/20 space-y-4">
            <div className="flex items-center gap-2 font-bold text-sm text-foreground">
              <SlidersHorizontal className="h-4 w-4 text-primary" />
              <span>Supuestos y Datos de Planificación (Ajustables)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <div>
                <Label className="text-xs font-semibold text-muted-foreground">Crecimiento Ventas (%)</Label>
                <Input
                  type="number"
                  value={crecimientoPct}
                  onChange={(e) => setCrecimientoPct(Number(e.target.value))}
                  className="mt-1 font-bold"
                />
              </div>
              <div>
                <Label className="text-xs font-semibold text-muted-foreground">Costo de Ventas (%)</Label>
                <Input
                  type="number"
                  value={costoPct}
                  onChange={(e) => setCostoPct(Number(e.target.value))}
                  className="mt-1 font-bold"
                />
              </div>
              <div>
                <Label className="text-xs font-semibold text-muted-foreground">Gastos Operativos (%)</Label>
                <Input
                  type="number"
                  value={gastosPct}
                  onChange={(e) => setGastosPct(Number(e.target.value))}
                  className="mt-1 font-bold"
                />
              </div>
              <div>
                <Label className="text-xs font-semibold text-muted-foreground">% Cobro al Contado</Label>
                <Input
                  type="number"
                  value={cobroContadoPct}
                  onChange={(e) => setCobroContadoPct(Math.min(100, Math.max(0, Number(e.target.value))))}
                  className="mt-1 font-bold"
                />
              </div>
              <div>
                <Label className="text-xs font-semibold text-muted-foreground">% Pago Contado Prov.</Label>
                <Input
                  type="number"
                  value={pagoContadoPct}
                  onChange={(e) => setPagoContadoPct(Math.min(100, Math.max(0, Number(e.target.value))))}
                  className="mt-1 font-bold"
                />
              </div>
              <div>
                <Label className="text-xs font-semibold text-muted-foreground">Saldo Mínimo Caja ($)</Label>
                <Input
                  type="number"
                  value={saldoMinimo}
                  onChange={(e) => setSaldoMinimo(Number(e.target.value))}
                  className="mt-1 font-bold"
                />
              </div>
            </div>
          </div>

          {/* 4 Tarjetas de Resumen Proyectado Anual (Responsive sin desbordamiento) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-4 gap-4">
            {/* Ventas */}
            <div className="p-4 sm:p-5 rounded-2xl border border-border/80 bg-linear-to-b from-card to-muted/20 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow min-w-0 overflow-hidden">
              <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider truncate" title="Ventas Proyectadas Totales">
                Ventas Proyectadas Totales
              </div>
              <div className="my-2.5 sm:my-3 min-w-0">
                <div
                  className="text-lg sm:text-xl lg:text-2xl font-black text-foreground tabular-nums tracking-tight whitespace-nowrap truncate"
                  title={`$${formatNumber(totalesAnuales.ventasTotales)}`}
                >
                  ${formatNumber(totalesAnuales.ventasTotales)}
                </div>
              </div>
              <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1 border-t border-border/40 pt-2 truncate">
                <TrendingUp className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">+{crecimientoPct}% vs. periodo actual</span>
              </div>
            </div>

            {/* Compras */}
            <div className="p-4 sm:p-5 rounded-2xl border border-border/80 bg-linear-to-b from-card to-muted/20 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow min-w-0 overflow-hidden">
              <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider truncate" title="Compras Requeridas">
                Compras Requeridas
              </div>
              <div className="my-2.5 sm:my-3 min-w-0">
                <div
                  className="text-lg sm:text-xl lg:text-2xl font-black text-foreground tabular-nums tracking-tight whitespace-nowrap truncate"
                  title={`$${formatNumber(totalesAnuales.comprasTotales)}`}
                >
                  ${formatNumber(totalesAnuales.comprasTotales)}
                </div>
              </div>
              <div className="text-[11px] text-muted-foreground font-medium border-t border-border/40 pt-2 truncate">
                Costo Ventas: <span className="font-semibold text-foreground">${formatNumber(totalesAnuales.costoVentasTotal)}</span>
              </div>
            </div>

            {/* Gastos */}
            <div className="p-4 sm:p-5 rounded-2xl border border-border/80 bg-linear-to-b from-card to-muted/20 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow min-w-0 overflow-hidden">
              <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider truncate" title="Gastos de Operación">
                Gastos de Operación
              </div>
              <div className="my-2.5 sm:my-3 min-w-0">
                <div
                  className="text-lg sm:text-xl lg:text-2xl font-black text-foreground tabular-nums tracking-tight whitespace-nowrap truncate"
                  title={`$${formatNumber(totalesAnuales.gastosTotales)}`}
                >
                  ${formatNumber(totalesAnuales.gastosTotales)}
                </div>
              </div>
              <div className="text-[11px] text-muted-foreground font-medium border-t border-border/40 pt-2 truncate">
                Fijos + Variables del ejercicio
              </div>
            </div>

            {/* Saldo Caja */}
            <div className="p-4 sm:p-5 rounded-2xl border border-blue-200/80 bg-blue-50/50 dark:bg-blue-950/20 dark:border-blue-900/40 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow min-w-0 overflow-hidden">
              <div className="text-[11px] font-extrabold text-blue-900 dark:text-blue-300 uppercase tracking-wider truncate" title="Saldo Final Caja Proyectado">
                Saldo Final Caja Proyectado
              </div>
              <div className="my-2.5 sm:my-3 min-w-0">
                <div
                  className="text-lg sm:text-xl lg:text-2xl font-black text-blue-900 dark:text-blue-200 tabular-nums tracking-tight whitespace-nowrap truncate"
                  title={`$${formatNumber(totalesAnuales.saldoFinalProyectado)}`}
                >
                  ${formatNumber(totalesAnuales.saldoFinalProyectado)}
                </div>
              </div>
              <div className="text-[11px] font-semibold border-t border-blue-200/50 dark:border-blue-900/40 pt-2 truncate">
                {totalFinanciamientoReq > 0 ? (
                  <span className="text-amber-700 dark:text-amber-400 flex items-center gap-1 truncate">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> Req. Financiamiento: ${formatNumber(totalFinanciamientoReq)}
                  </span>
                ) : (
                  <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1 truncate">
                    <CheckCircle className="h-3.5 w-3.5 shrink-0" /> Posición de caja autosuficiente
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Sub-Tabs de Presupuestos Específicos */}
          <Tabs defaultValue="caja" className="space-y-4">
            <TabsList className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 w-full h-auto p-1.5 bg-muted/60 rounded-xl border border-border/60 gap-1">
              <TabsTrigger value="caja" className="text-xs font-bold py-2.5 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-xs">
                1. Presupuesto de Caja (Flujo Proyectado)
              </TabsTrigger>
              <TabsTrigger value="ventas" className="text-xs font-bold py-2.5 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-xs">
                2. Presupuesto de Ventas
              </TabsTrigger>
              <TabsTrigger value="compras" className="text-xs font-bold py-2.5 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-xs">
                3. Presupuesto de Compras
              </TabsTrigger>
              <TabsTrigger value="gastos" className="text-xs font-bold py-2.5 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-xs">
                4. Gastos de Operación
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: PRESUPUESTO DE CAJA */}
            <TabsContent value="caja" className="space-y-4 pt-2">
              <div className="rounded-xl border border-blue-900/20 dark:border-blue-700/30 overflow-hidden shadow-xs">
                <Table className="w-full text-sm">
                  <TableHeader>
                    <TableRow className="bg-[#172554] hover:bg-[#172554] text-white border-b-0">
                      <TableHead className="font-bold text-white py-3 pl-4">Concepto de Caja</TableHead>
                      {presupuestoCaja.map((p) => (
                        <TableHead key={p.periodo} className="text-right font-bold text-white py-3">{p.periodo}</TableHead>
                      ))}
                      <TableHead className="text-right font-bold text-blue-200 py-3 pr-4">Total Año</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow className="bg-muted/30 font-semibold border-b border-border/40">
                      <TableCell className="font-bold text-foreground pl-4">Saldo Inicial de Efectivo</TableCell>
                      {presupuestoCaja.map((p) => (
                        <TableCell key={p.periodo} className="text-right tabular-nums font-semibold">${formatNumber(p.saldoInicial)}</TableCell>
                      ))}
                      <TableCell className="text-right font-bold text-foreground tabular-nums pr-4">${formatNumber(presupuestoCaja[0].saldoInicial)}</TableCell>
                    </TableRow>
                    <TableRow className="hover:bg-muted/30 border-b border-border/30">
                      <TableCell className="font-medium text-emerald-700 dark:text-emerald-400 pl-6">(+) Cobros en Efectivo (Entradas)</TableCell>
                      {presupuestoCaja.map((p) => (
                        <TableCell key={p.periodo} className="text-right font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          +${formatNumber(p.entradasEfectivo)}
                        </TableCell>
                      ))}
                      <TableCell className="text-right font-bold text-emerald-700 dark:text-emerald-400 tabular-nums pr-4">
                        +${formatNumber(presupuestoCaja.reduce((a, b) => a + b.entradasEfectivo, 0))}
                      </TableCell>
                    </TableRow>
                    <TableRow className="hover:bg-muted/30 border-b border-border/30">
                      <TableCell className="font-medium text-rose-700 dark:text-rose-400 pl-6">(-) Desembolsos de Efectivo (Salidas)</TableCell>
                      {presupuestoCaja.map((p) => (
                        <TableCell key={p.periodo} className="text-right font-semibold text-rose-700 dark:text-rose-400 tabular-nums">
                          -${formatNumber(p.salidasEfectivo)}
                        </TableCell>
                      ))}
                      <TableCell className="text-right font-bold text-rose-700 dark:text-rose-400 tabular-nums pr-4">
                        -${formatNumber(presupuestoCaja.reduce((a, b) => a + b.salidasEfectivo, 0))}
                      </TableCell>
                    </TableRow>
                    <TableRow className="bg-blue-50/50 dark:bg-blue-950/30 font-bold border-t border-b border-border">
                      <TableCell className="font-bold text-foreground pl-4">(=) Flujo Neto de Caja del Periodo</TableCell>
                      {presupuestoCaja.map((p) => (
                        <TableCell key={p.periodo} className={`text-right font-bold tabular-nums ${p.flujoNeto >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                          {p.flujoNeto >= 0 ? '+' : '-'}${formatNumber(Math.abs(p.flujoNeto))}
                        </TableCell>
                      ))}
                      <TableCell className={`text-right font-extrabold tabular-nums pr-4 ${totalesAnuales.flujoNetoTotal >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                        {totalesAnuales.flujoNetoTotal >= 0 ? '+' : '-'}${formatNumber(Math.abs(totalesAnuales.flujoNetoTotal))}
                      </TableCell>
                    </TableRow>
                    <TableRow className="hover:bg-muted/30 border-b border-border/30">
                      <TableCell className="font-medium text-muted-foreground pl-6">Saldo Final antes de Financiamiento</TableCell>
                      {presupuestoCaja.map((p) => (
                        <TableCell key={p.periodo} className="text-right tabular-nums text-muted-foreground">
                          ${formatNumber(p.saldoFinalSinFinanciamiento)}
                        </TableCell>
                      ))}
                      <TableCell className="text-right text-muted-foreground pr-4">—</TableCell>
                    </TableRow>
                    <TableRow className="hover:bg-muted/30 border-b border-border/30">
                      <TableCell className="font-semibold text-amber-700 dark:text-amber-400 pl-6">Financiamiento Requerido (Préstamo / Línea)</TableCell>
                      {presupuestoCaja.map((p) => (
                        <TableCell key={p.periodo} className="text-right font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                          {p.financiamientoRequerido > 0 ? `$${formatNumber(p.financiamientoRequerido)}` : '—'}
                        </TableCell>
                      ))}
                      <TableCell className="text-right font-bold text-amber-700 dark:text-amber-400 tabular-nums pr-4">
                        {totalFinanciamientoReq > 0 ? `$${formatNumber(totalFinanciamientoReq)}` : '—'}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                  <TableFooter>
                    <TableRow className="bg-blue-100/70 dark:bg-blue-950/60 font-black text-sm border-t-2 border-blue-900/40">
                      <TableCell className="font-black text-blue-950 dark:text-blue-100 pl-4 py-3">SALDO FINAL DE EFECTIVO DISPONIBLE</TableCell>
                      {presupuestoCaja.map((p) => (
                        <TableCell key={p.periodo} className="text-right font-black text-blue-950 dark:text-blue-100 tabular-nums py-3">
                          ${formatNumber(p.saldoFinalEfectivo)}
                        </TableCell>
                      ))}
                      <TableCell className="text-right font-black text-blue-950 dark:text-blue-100 tabular-nums pr-4 py-3 text-base">
                        ${formatNumber(totalesAnuales.saldoFinalProyectado)}
                      </TableCell>
                    </TableRow>
                  </TableFooter>
                </Table>
              </div>
            </TabsContent>

            {/* TAB 2: PRESUPUESTO DE VENTAS */}
            <TabsContent value="ventas" className="space-y-4 pt-2">
              <div className="rounded-2xl border border-border/80 overflow-x-auto shadow-xs">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/60 border-b">
                      <TableHead className="font-bold text-foreground">Periodo Proyectado</TableHead>
                      <TableHead className="text-right font-bold text-foreground">Ventas al Contado ({cobroContadoPct}%)</TableHead>
                      <TableHead className="text-right font-bold text-foreground">Ventas a Crédito ({100 - cobroContadoPct}%)</TableHead>
                      <TableHead className="text-right font-bold text-primary">Total Ventas Proyectadas</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {presupuestoVentas.map((p) => (
                      <TableRow key={p.periodo} className="hover:bg-muted/30">
                        <TableCell className="font-bold text-foreground">{p.periodo}</TableCell>
                        <TableCell className="text-right font-medium tabular-nums">$ {formatNumber(p.ventasContado)}</TableCell>
                        <TableCell className="text-right font-medium tabular-nums">$ {formatNumber(p.ventasCredito)}</TableCell>
                        <TableCell className="text-right font-extrabold text-foreground tabular-nums">$ {formatNumber(p.ventasTotales)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                  <TableFooter>
                    <TableRow className="bg-muted font-bold text-base">
                      <TableCell className="font-bold">TOTAL ANUAL PROYECTADO</TableCell>
                      <TableCell className="text-right font-bold">$ {formatNumber(presupuestoVentas.reduce((a, b) => a + b.ventasContado, 0))}</TableCell>
                      <TableCell className="text-right font-bold">$ {formatNumber(presupuestoVentas.reduce((a, b) => a + b.ventasCredito, 0))}</TableCell>
                      <TableCell className="text-right font-black text-primary text-base">$ {formatNumber(totalesAnuales.ventasTotales)}</TableCell>
                    </TableRow>
                  </TableFooter>
                </Table>
              </div>
            </TabsContent>

            {/* TAB 3: PRESUPUESTO DE COMPRAS */}
            <TabsContent value="compras" className="space-y-4 pt-2">
              <div className="rounded-2xl border border-border/80 overflow-x-auto shadow-xs">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/60 border-b">
                      <TableHead className="font-bold text-foreground">Periodo</TableHead>
                      <TableHead className="text-right font-bold text-foreground">Costo de Ventas (COGS)</TableHead>
                      <TableHead className="text-right font-bold text-foreground">(+) Inv. Final Deseado</TableHead>
                      <TableHead className="text-right font-bold text-foreground">(-) Inv. Inicial</TableHead>
                      <TableHead className="text-right font-bold text-primary">Compras Requeridas</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {presupuestoCompras.map((p) => (
                      <TableRow key={p.periodo} className="hover:bg-muted/30">
                        <TableCell className="font-bold text-foreground">{p.periodo}</TableCell>
                        <TableCell className="text-right font-medium tabular-nums">$ {formatNumber(p.costoVentas)}</TableCell>
                        <TableCell className="text-right font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">+ $ {formatNumber(p.inventarioFinalDeseado)}</TableCell>
                        <TableCell className="text-right font-medium text-red-600 dark:text-red-400 tabular-nums">- $ {formatNumber(p.inventarioInicial)}</TableCell>
                        <TableCell className="text-right font-extrabold text-foreground tabular-nums">$ {formatNumber(p.comprasRequeridas)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                  <TableFooter>
                    <TableRow className="bg-muted font-bold text-base">
                      <TableCell className="font-bold">TOTALES</TableCell>
                      <TableCell className="text-right font-bold">$ {formatNumber(totalesAnuales.costoVentasTotal)}</TableCell>
                      <TableCell className="text-right text-muted-foreground">—</TableCell>
                      <TableCell className="text-right text-muted-foreground">—</TableCell>
                      <TableCell className="text-right font-black text-primary text-base">$ {formatNumber(totalesAnuales.comprasTotales)}</TableCell>
                    </TableRow>
                  </TableFooter>
                </Table>
              </div>
            </TabsContent>

            {/* TAB 4: GASTOS DE OPERACIÓN */}
            <TabsContent value="gastos" className="space-y-4 pt-2">
              <div className="rounded-2xl border border-border/80 overflow-x-auto shadow-xs">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/60 border-b">
                      <TableHead className="font-bold text-foreground">Periodo</TableHead>
                      <TableHead className="text-right font-bold text-foreground">Gastos Fijos Operativos</TableHead>
                      <TableHead className="text-right font-bold text-foreground">Gastos Variables</TableHead>
                      <TableHead className="text-right font-bold text-primary">Total Gastos Operación</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {presupuestoGastos.map((p) => (
                      <TableRow key={p.periodo} className="hover:bg-muted/30">
                        <TableCell className="font-bold text-foreground">{p.periodo}</TableCell>
                        <TableCell className="text-right font-medium tabular-nums">$ {formatNumber(p.gastosFijos)}</TableCell>
                        <TableCell className="text-right font-medium tabular-nums">$ {formatNumber(p.gastosVariables)}</TableCell>
                        <TableCell className="text-right font-extrabold text-foreground tabular-nums">$ {formatNumber(p.totalGastos)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                  <TableFooter>
                    <TableRow className="bg-muted font-bold text-base">
                      <TableCell className="font-bold">TOTAL GASTOS ANUALES</TableCell>
                      <TableCell className="text-right font-bold">$ {formatNumber(presupuestoGastos.reduce((a, b) => a + b.gastosFijos, 0))}</TableCell>
                      <TableCell className="text-right font-bold">$ {formatNumber(presupuestoGastos.reduce((a, b) => a + b.gastosVariables, 0))}</TableCell>
                      <TableCell className="text-right font-black text-primary text-base">$ {formatNumber(totalesAnuales.gastosTotales)}</TableCell>
                    </TableRow>
                  </TableFooter>
                </Table>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
