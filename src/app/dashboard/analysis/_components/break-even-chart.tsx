'use client';

/**
 * ============================================================================
 * MODULO 03: GRAFICO INTERACTIVO DE PUNTO DE EQUILIBRIO (BREAK-EVEN CHART)
 * ============================================================================
 * 
 * GUIA FACIL PARA TU AMIGA:
 * Este grafico muestra el cruce exacto entre lo que vendes y lo que gastas:
 * - Linea de Costos Fijos: Lo que pagas aunque no vendas nada (renta, sueldos fijos).
 * - Linea de Costos Totales: Costos fijos + lo que cuesta hacer cada producto.
 * - Linea de Ingresos: Todo el dinero que entra por vender.
 * - Punto Verde (Equilibrio): Es el punto donde no ganas ni pierdes ($0 ganancia).
 *   Cualquier venta por encima de ese punto ya es ganancia pura.
 */

import { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceDot,
  ReferenceLine,
  ComposedChart
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Gauge, DollarSign, Package } from 'lucide-react';

interface BreakEvenChartProps {
  breakEvenData?: {
    periodoActual: any;
    periodoAnterior: any;
  } | null;
  breakEvenUnits?: {
    periodoActual: any;
    periodoAnterior: any;
  } | null;
  selectedPeriod?: 'actual' | 'anterior';
  onPeriodChange?: (period: 'actual' | 'anterior') => void;
}

export function BreakEvenChart({
  breakEvenData,
  breakEvenUnits,
  selectedPeriod: externalPeriod,
  onPeriodChange,
}: BreakEvenChartProps) {
  const [internalPeriod, setInternalPeriod] = useState<'actual' | 'anterior'>('actual');
  const selectedPeriod = externalPeriod ?? internalPeriod;
  const handlePeriodChange = (period: 'actual' | 'anterior') => {
    if (onPeriodChange) {
      onPeriodChange(period);
    } else {
      setInternalPeriod(period);
    }
  };
  const [viewMode, setViewMode] = useState<'money' | 'units'>('money');

  const be = selectedPeriod === 'actual' ? breakEvenData?.periodoActual : breakEvenData?.periodoAnterior;
  const beUnit = selectedPeriod === 'actual' ? breakEvenUnits?.periodoActual : breakEvenUnits?.periodoAnterior;

  const ventas = Number(be?.ventas ?? 0);
  const costosFijos = Number(be?.costosFijos ?? 0);
  const costosVariables = Number(be?.costosVariables ?? 0);
  const peVentas = Number(be?.puntoEquilibrioVentas ?? 0);
  const razonMC = Number(be?.razonMargenContribucion ?? 0);

  const cvRatio = ventas > 0 ? costosVariables / ventas : (razonMC > 0 ? 1 - razonMC : 0.6);
  const cvPercent = Math.round(cvRatio * 100);
  const marginPercent = Math.round((razonMC > 0 ? razonMC : (1 - cvRatio)) * 100);

  const pvu = Number(beUnit?.pvu ?? (ventas > 0 ? 100 : 0));
  const cvu = Number(beUnit?.costoVariableUnitario ?? (ventas > 0 ? (costosVariables / ventas) * pvu : 0));
  const peUnidades = Number(beUnit?.peUnidades ?? (pvu - cvu > 0 ? Math.round(costosFijos / (pvu - cvu)) : 0));
  const ventasUnidades = Number(beUnit?.ventasUnidades ?? (pvu > 0 ? Math.round(ventas / pvu) : 0));

  const formatCurrency = (val: number) => `$${Number(val).toLocaleString('es-ES', { maximumFractionDigits: 0 })}`;

  const peX = viewMode === 'units' ? peUnidades : Math.round(peVentas);
  const peY = Math.round(peVentas);
  const currentSalesX = viewMode === 'units' ? ventasUnidades : Math.round(ventas);
  const currentSalesY = Math.round(ventas);

  // Helper para generar ticks óptimos y proporcionales (5 a 6 ticks limpios)
  function calculateNiceTicks(maxValue: number, targetCount = 6): { ticks: number[]; domainMax: number } {
    if (maxValue <= 0) {
      return { ticks: [0, 20, 40, 60, 80, 100], domainMax: 100 };
    }
    const rawStep = maxValue / targetCount;
    const power = Math.floor(Math.log10(rawStep));
    const magnitude = Math.pow(10, power);
    const normalized = rawStep / magnitude;

    let niceStepNorm: number;
    if (normalized < 1.5) {
      niceStepNorm = 1;
    } else if (normalized < 3.5) {
      niceStepNorm = 2;
    } else if (normalized < 7.5) {
      niceStepNorm = 5;
    } else {
      niceStepNorm = 10;
    }

    const step = niceStepNorm * magnitude;
    const domainMax = Math.ceil(maxValue / step) * step;
    const ticks: number[] = [];
    for (let val = 0; val <= domainMax + step * 0.001; val += step) {
      ticks.push(Math.round(val));
    }
    return { ticks, domainMax };
  }

  // Formato compacto financiero para el eje Y: $0, $500M, $1B, etc.
  const formatCompactCurrency = (val: number) => {
    if (val === 0) return '$0';
    const abs = Math.abs(val);
    const sign = val < 0 ? '-' : '';

    if (abs >= 1_000_000_000) {
      const num = abs / 1_000_000_000;
      const formatted = num % 1 === 0 ? num.toFixed(0) : num.toFixed(1).replace('.', ',');
      return `${sign}$${formatted}B`;
    }
    if (abs >= 1_000_000) {
      const num = abs / 1_000_000;
      const formatted = num % 1 === 0 ? num.toFixed(0) : num.toFixed(1).replace('.', ',');
      return `${sign}$${formatted}M`;
    }
    if (abs >= 1_000) {
      const num = abs / 1_000;
      const formatted = num % 1 === 0 ? num.toFixed(0) : num.toFixed(1).replace('.', ',');
      return `${sign}$${formatted}k`;
    }
    return `${sign}$${abs.toLocaleString('es-ES')}`;
  };

  const formatXAxisValue = (val: number, isUnits: boolean) => {
    if (isUnits) {
      if (val === 0) return '0 u';
      const abs = Math.abs(val);
      if (abs >= 1_000_000) {
        const num = abs / 1_000_000;
        return `${num % 1 === 0 ? num.toFixed(0) : num.toFixed(1).replace('.', ',')}M u`;
      }
      if (abs >= 1_000) {
        const num = abs / 1_000;
        return `${num % 1 === 0 ? num.toFixed(0) : num.toFixed(1).replace('.', ',')}k u`;
      }
      return `${val.toLocaleString('es-ES')} u`;
    }
    return formatCompactCurrency(val);
  };

  // Construct precise mathematical data points from 0 to maxSales
  const { chartData, ticksX, ticksY, domainMaxX, domainMaxY } = useMemo(() => {
    if (!be || ventas <= 0) {
      return {
        chartData: [],
        ticksX: [0, 500000000, 1000000000, 1500000000, 2000000000],
        ticksY: [0, 500000000, 1000000000, 1500000000, 2000000000],
        domainMaxX: 2000000000,
        domainMaxY: 2000000000,
      };
    }

    const maxX = Math.max(ventas * 1.15, peVentas > 0 ? peVentas * 1.25 : ventas, 1000000);
    const maxUnits = Math.max(ventasUnidades * 1.15, peUnidades > 0 ? peUnidades * 1.25 : 1000);

    const targetMaxX = viewMode === 'units' ? maxUnits : maxX;
    const maxYVal = Math.max(ventas * 1.15, peVentas > 0 ? peVentas * 1.25 : ventas, costosFijos * 1.3, 1000000);

    // Cálculo dinámico inteligente de 5 a 6 ticks espaciados uniformemente
    const { ticks: computedTicksY, domainMax: computedDomainMaxY } = calculateNiceTicks(maxYVal, 6);
    const { ticks: computedTicksX, domainMax: computedDomainMaxX } = calculateNiceTicks(targetMaxX, 6);

    // Build dense points for completely straight, flawless linear lines
    const numSteps = 40;
    const stepSize = computedDomainMaxX / numSteps;
    const xSet = new Set<number>();
    for (let i = 0; i <= numSteps; i++) {
      xSet.add(Math.round(i * stepSize));
    }
    if (peX > 0 && peX <= computedDomainMaxX) xSet.add(peX);
    if (currentSalesX > 0 && currentSalesX <= computedDomainMaxX) xSet.add(currentSalesX);

    const sortedX = Array.from(xSet).sort((a, b) => a - b);

    const points = sortedX.map((x) => {
      let ingresosVal = 0;
      let cTotalesVal = 0;
      const cFijosVal = costosFijos;

      if (viewMode === 'units') {
        ingresosVal = x * pvu;
        cTotalesVal = costosFijos + x * cvu;
      } else {
        ingresosVal = x;
        cTotalesVal = costosFijos + x * cvRatio;
      }

      return {
        xValue: x,
        ingresos: Math.round(ingresosVal),
        costosTotales: Math.round(cTotalesVal),
        costosFijos: Math.round(cFijosVal),
        utilidad: Math.round(ingresosVal - cTotalesVal),
      };
    });

    return {
      chartData: points,
      ticksX: computedTicksX,
      ticksY: computedTicksY,
      domainMaxX: computedDomainMaxX,
      domainMaxY: computedDomainMaxY,
    };
  }, [be, ventas, costosFijos, costosVariables, peVentas, pvu, cvu, peUnidades, ventasUnidades, viewMode, cvRatio, peX, currentSalesX]);

  return (
    <Card className="rounded-3xl border border-border/80 bg-card shadow-xs overflow-hidden">
      <CardHeader className="p-5 md:p-6 pb-4 border-b border-border/60 bg-muted/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2.5 text-base md:text-lg font-bold">
              <Gauge className="h-5 w-5 text-primary" />
              Gráfico de Punto de Equilibrio
            </CardTitle>
            <CardDescription className="text-xs">
              Relación lineal entre Costos Fijos, Costos Totales e Ingresos por Ventas.
            </CardDescription>
          </div>

          <div className="flex items-center gap-2">
            {/* Selector de Periodo */}
            <div className="flex rounded-lg border bg-background p-0.5 text-xs">
              <button
                onClick={() => handlePeriodChange('actual')}
                className={`px-3 py-1.5 rounded-md font-semibold transition-all ${
                  selectedPeriod === 'actual' ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Periodo Actual
              </button>
              <button
                onClick={() => handlePeriodChange('anterior')}
                className={`px-3 py-1.5 rounded-md font-semibold transition-all ${
                  selectedPeriod === 'anterior' ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Periodo Anterior
              </button>
            </div>

            {/* Selector de Unidades vs Dinero */}
            {beUnit?.pvu && (
              <div className="flex rounded-lg border bg-background p-0.5 text-xs">
                <button
                  onClick={() => setViewMode('money')}
                  className={`px-2.5 py-1.5 rounded-md font-semibold transition-all ${
                    viewMode === 'money' ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted-foreground'
                  }`}
                  title="Valores Monetarios ($)"
                >
                  <DollarSign className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setViewMode('units')}
                  className={`px-2.5 py-1.5 rounded-md font-semibold transition-all ${
                    viewMode === 'units' ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted-foreground'
                  }`}
                  title="Unidades Físicas (u)"
                >
                  <Package className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-5 md:p-6 space-y-4">
        {/* Leyenda Superior Idéntica a la Imagen de Referencia */}
        <div className="flex flex-wrap items-center justify-center gap-6 py-2 text-xs font-semibold text-foreground">
          {/* Costos Fijos */}
          <div className="flex items-center gap-2">
            <span className="flex items-center justify-center">
              <span className="w-3.5 border-t-2 border-dashed border-[#ea580c]"></span>
              <span className="h-2 w-2 rounded-full border-2 border-[#ea580c] bg-background -ml-2.5 mr-0.5"></span>
              <span className="w-3.5 border-t-2 border-dashed border-[#ea580c]"></span>
            </span>
            <span>Costos Fijos (Dash)</span>
          </div>

          {/* Costos Totales */}
          <div className="flex items-center gap-2">
            <span className="flex items-center justify-center">
              <span className="w-3.5 h-0.5 bg-[#dc2626]"></span>
              <span className="h-2 w-2 rounded-full border-2 border-[#dc2626] bg-background -ml-2.5 mr-0.5"></span>
              <span className="w-3.5 h-0.5 bg-[#dc2626]"></span>
            </span>
            <span>Costos Totales (Solid, CV: {cvPercent}%)</span>
          </div>

          {/* Ingresos Totales */}
          <div className="flex items-center gap-2">
            <span className="flex items-center justify-center">
              <span className="w-3.5 h-0.5 bg-[#2563eb]"></span>
              <span className="h-2 w-2 rounded-full bg-[#2563eb] -ml-2.5 mr-0.5"></span>
              <span className="w-3.5 h-0.5 bg-[#2563eb]"></span>
            </span>
            <span>Ingresos Totales (Solid, Margen: {marginPercent}%)</span>
          </div>
        </div>

        {/* Gráfico Recharts con Renderizado Idéntico */}
        <div className="h-[430px] w-full pt-1">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={chartData}
              margin={{ top: 25, right: 35, left: 10, bottom: 25 }}
            >
              {/* Cuadrícula sutil punteada */}
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#94a3b830"
                vertical={true}
                horizontal={true}
              />

              <XAxis
                type="number"
                dataKey="xValue"
                domain={[0, domainMaxX]}
                ticks={ticksX}
                tickFormatter={(val) => formatXAxisValue(val, viewMode === 'units')}
                tick={{ fontSize: 11, fill: '#475569', fontWeight: 600 }}
                axisLine={{ stroke: '#94a3b860' }}
                tickLine={{ stroke: '#94a3b860' }}
                dy={6}
              />

              <YAxis
                type="number"
                domain={[0, domainMaxY]}
                ticks={ticksY}
                tickFormatter={formatCompactCurrency}
                tick={{ fontSize: 11, fill: '#475569', fontWeight: 600 }}
                axisLine={{ stroke: '#94a3b860' }}
                tickLine={{ stroke: '#94a3b860' }}
                width={70}
                dx={-4}
              />

              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    const isProfit = data.utilidad >= 0;
                    return (
                      <div className="rounded-xl border bg-background/95 backdrop-blur-md p-3 shadow-lg text-xs space-y-1.5 border-border min-w-[220px]">
                        <div className="font-bold text-foreground border-b pb-1 flex justify-between">
                          <span>{viewMode === 'units' ? 'Producción:' : 'Ventas:'}</span>
                          <span className="text-primary font-bold">
                            {viewMode === 'units' ? `${Number(data.xValue).toLocaleString('es-ES')} u` : formatCurrency(data.xValue)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[#2563eb] font-semibold">
                          <span>Ingresos:</span>
                          <span className="tabular-nums">{formatCurrency(data.ingresos)}</span>
                        </div>
                        <div className="flex items-center justify-between text-[#dc2626] font-semibold">
                          <span>Costos Totales:</span>
                          <span className="tabular-nums">{formatCurrency(data.costosTotales)}</span>
                        </div>
                        <div className="flex items-center justify-between text-[#ea580c] font-medium">
                          <span>Costos Fijos:</span>
                          <span className="tabular-nums">{formatCurrency(data.costosFijos)}</span>
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t font-bold">
                          <span className={isProfit ? 'text-emerald-600' : 'text-red-600'}>
                            {isProfit ? 'Utilidad:' : 'Pérdida:'}
                          </span>
                          <span className={isProfit ? 'text-emerald-600' : 'text-red-600'}>
                            {formatCurrency(Math.abs(data.utilidad))}
                          </span>
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />

              {/* 1. Línea de Costos Fijos (Naranja punteada) */}
              <Line
                type="linear"
                dataKey="costosFijos"
                stroke="#ea580c"
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={false}
                isAnimationActive={false}
              />

              {/* 2. Línea de Costos Totales (Roja sólida) */}
              <Line
                type="linear"
                dataKey="costosTotales"
                stroke="#dc2626"
                strokeWidth={2.5}
                dot={false}
                isAnimationActive={false}
              />

              {/* 3. Línea de Ingresos Totales (Azul sólida) */}
              <Line
                type="linear"
                dataKey="ingresos"
                stroke="#2563eb"
                strokeWidth={3}
                dot={false}
                isAnimationActive={false}
              />

              {/* 4. Línea Vertical de Punto de Equilibrio (PE) */}
              {peVentas > 0 && (
                <>
                  <ReferenceLine
                    x={peX}
                    stroke="#475569"
                    strokeWidth={1.5}
                    strokeDasharray="3 3"
                    label={{
                      value: 'PE',
                      position: 'bottom',
                      fill: '#1e293b',
                      fontSize: 12,
                      fontWeight: 800,
                      offset: 12
                    }}
                  />
                  {/* Punto de Intersección PE */}
                  <ReferenceDot
                    x={peX}
                    y={peY}
                    r={5.5}
                    fill="#334155"
                    stroke="#ffffff"
                    strokeWidth={2}
                  />
                </>
              )}

              {/* 5. Línea Vertical de Ventas Actual */}
              {ventas > 0 && (
                <>
                  <ReferenceLine
                    x={currentSalesX}
                    stroke="#475569"
                    strokeWidth={1.5}
                    strokeDasharray="3 3"
                    label={{
                      value: 'Ventas Actual',
                      position: 'top',
                      fill: '#1d4ed8',
                      fontSize: 11,
                      fontWeight: 700,
                      offset: 8
                    }}
                  />
                  {/* Punto de Ventas Actuales */}
                  <ReferenceDot
                    x={currentSalesX}
                    y={currentSalesY}
                    r={5.5}
                    fill="#2563eb"
                    stroke="#ffffff"
                    strokeWidth={2}
                  />
                </>
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
