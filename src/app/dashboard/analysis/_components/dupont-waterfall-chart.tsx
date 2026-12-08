'use client';

/**
 * ============================================================================
 * MODULO 04: GRAFICO EN CASCADA SISTEMA DUPONT (WATERFALL CHART)
 * ============================================================================
 * 
 * GUIA FACIL PARA TU AMIGA:
 * Este grafico explica por que cambio la ganancia de los socios (ROE) de un anio a otro:
 * - Efecto Margen: Si ganaron mas dinero por cada venta limpia.
 * - Efecto Rotacion: Si vendieron mas rapido sus inventarios y usaron mejor los activos.
 * - Efecto Apalancamiento: Si la deuda con bancos ayudo o afecto el resultado final.
 */

import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Layers, Info } from 'lucide-react';

interface DupontWaterfallChartProps {
  ratios: any;
}

export function DupontWaterfallChart({ ratios }: DupontWaterfallChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const {
    roeAnt,
    roeAct,
    deltaRoe,
    efectoMargen,
    efectoRotacion,
    efectoApalancamiento,
    steps,
    maxVal,
    yTicks,
  } = useMemo(() => {
    const rAnt: number = Number(ratios?.dupont_roe?.periodoAnterior ?? ratios?.rentabilidad_patrimonio_roe?.periodoAnterior ?? 0.1269);
    const rAct: number = Number(ratios?.dupont_roe?.periodoActual ?? ratios?.rentabilidad_patrimonio_roe?.periodoActual ?? 0.1838);

    const mAnt: number = Number(ratios?.dupont_margen_neta?.periodoAnterior ?? ratios?.margen_utilidad_neta?.periodoAnterior ?? 0.088);
    const mAct: number = Number(ratios?.dupont_margen_neta?.periodoActual ?? ratios?.margen_utilidad_neta?.periodoActual ?? 0.120);

    const rotAnt: number = Number(ratios?.dupont_rotacion_activos?.periodoAnterior ?? ratios?.rotacion_activos_totales?.periodoAnterior ?? 0.85);
    const rotAct: number = Number(ratios?.dupont_rotacion_activos?.periodoActual ?? ratios?.rotacion_activos_totales?.periodoActual ?? 0.95);

    const apalAnt: number = Number(ratios?.dupont_apalancamiento?.periodoAnterior ?? 1.70);
    const apalAct: number = Number(ratios?.dupont_apalancamiento?.periodoActual ?? 1.61);

    // Sequential Decomposition Order (Margen Neto -> Rotación de Activos -> Multiplicador de Capital)
    const effMargen = (mAct - mAnt) * rotAnt * apalAnt;
    const effRotacion = mAct * (rotAct - rotAnt) * apalAnt;
    const effApalancamiento = mAct * rotAct * (apalAct - apalAnt);

    const rAntPct = rAnt * 100;
    const rActPct = rAct * 100;
    const effMargenPct = effMargen * 100;
    const effRotacionPct = effRotacion * 100;
    const effApalancamientoPct = effApalancamiento * 100;
    const dRoe = rActPct - rAntPct;

    // Step calculations
    let currentLevel = rAntPct;

    // Step 0: ROE Inicial
    const s0 = {
      name: 'ROE Inicial',
      shortName: 'ROE Ant.',
      startVal: 0,
      endVal: rAntPct,
      deltaVal: rAntPct,
      type: 'initial' as const,
      color: '#334155', // Slate dark
      impact: 'Nivel base del periodo anterior',
      displayLabel: `${rAntPct.toFixed(2)}%`,
    };

    // Step 1: Margen Neto
    const startMargen = currentLevel;
    const endMargen = currentLevel + effMargenPct;
    currentLevel = endMargen;
    const s1 = {
      name: 'Efecto Margen Neto',
      shortName: 'Margen Neto',
      startVal: startMargen,
      endVal: endMargen,
      deltaVal: effMargenPct,
      type: effMargenPct >= 0 ? ('positive' as const) : ('negative' as const),
      color: effMargenPct >= 0 ? '#10b981' : '#ef4444',
      impact: effMargenPct >= 0 ? 'Incrementa el ROE total.' : 'Reduce el ROE total.',
      displayLabel: `${effMargenPct >= 0 ? '+' : ''}${effMargenPct.toFixed(2)} pp`,
    };

    // Step 2: Rotación de Activos
    const startRot = currentLevel;
    const endRot = currentLevel + effRotacionPct;
    currentLevel = endRot;
    const s2 = {
      name: 'Efecto Rotación Activos',
      shortName: 'Rot. Activos',
      startVal: startRot,
      endVal: endRot,
      deltaVal: effRotacionPct,
      type: effRotacionPct >= 0 ? ('positive' as const) : ('negative' as const),
      color: effRotacionPct >= 0 ? '#10b981' : '#ef4444',
      impact: effRotacionPct >= 0 ? 'Incrementa el ROE total.' : 'Reduce el ROE total.',
      displayLabel: `${effRotacionPct >= 0 ? '+' : ''}${effRotacionPct.toFixed(2)} pp`,
    };

    // Step 3: Apalancamiento
    const startApal = currentLevel;
    const endApal = currentLevel + effApalancamientoPct;
    currentLevel = endApal;
    const s3 = {
      name: 'Efecto Apalancamiento',
      shortName: 'Multiplicador',
      startVal: startApal,
      endVal: endApal,
      deltaVal: effApalancamientoPct,
      type: effApalancamientoPct >= 0 ? ('positive' as const) : ('negative' as const),
      color: effApalancamientoPct >= 0 ? '#10b981' : '#ef4444',
      impact: effApalancamientoPct >= 0 ? 'Incrementa el ROE total.' : 'Reduce el ROE total.',
      displayLabel: `${effApalancamientoPct >= 0 ? '+' : ''}${effApalancamientoPct.toFixed(2)} pp`,
    };

    // Step 4: ROE Final
    const s4 = {
      name: 'ROE Final',
      shortName: 'ROE Act.',
      startVal: 0,
      endVal: rActPct,
      deltaVal: rActPct,
      type: 'final' as const,
      color: '#334155', // Slate dark
      impact: 'Rendimiento sobre capital alcanzado',
      displayLabel: `${rActPct.toFixed(2)}%`,
    };

    const allSteps = [s0, s1, s2, s3, s4];
    const highestVal = Math.max(rAntPct, rActPct, endMargen, endRot, endApal, 20);
    const tickStep = highestVal > 30 ? 10 : 6;
    const calculatedMax = Math.ceil((highestVal + 3) / tickStep) * tickStep;

    const ticks: number[] = [];
    for (let t = 0; t <= calculatedMax; t += tickStep) {
      ticks.push(t);
    }

    return {
      roeAnt: rAntPct,
      roeAct: rActPct,
      deltaRoe: dRoe,
      efectoMargen: effMargenPct,
      efectoRotacion: effRotacionPct,
      efectoApalancamiento: effApalancamientoPct,
      steps: allSteps,
      maxVal: calculatedMax,
      yTicks: ticks.reverse(), // Top to bottom
    };
  }, [ratios]);

  // Chart dimensions
  const svgWidth = 850;
  const svgHeight = 350;
  const padLeft = 55;
  const padRight = 30;
  const padTop = 50;
  const padBottom = 45;
  const plotWidth = svgWidth - padLeft - padRight;
  const plotHeight = svgHeight - padTop - padBottom;

  const getY = (val: number) => {
    const ratio = Math.max(0, Math.min(val, maxVal)) / maxVal;
    return padTop + plotHeight * (1 - ratio);
  };

  const numCols = steps.length;
  const colWidth = plotWidth / numCols;
  const barWidth = Math.min(colWidth * 0.72, 110);

  return (
    <Card className="rounded-3xl border border-border/80 bg-card shadow-xs overflow-hidden mt-6">
      <CardHeader className="p-6 md:p-8 pb-4 border-b border-border/60">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
                <Layers className="h-5 w-5" />
              </div>
              <CardTitle className="text-lg md:text-xl font-bold text-foreground">
                Descomposición en Cascada del ROE (DuPont Waterfall)
              </CardTitle>
              <Badge variant="outline" className="text-xs font-semibold text-blue-700 bg-blue-50 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/60">
                Variación de {roeAnt.toFixed(2)}% a {roeAct.toFixed(2)}% ({deltaRoe >= 0 ? '+' : ''}{deltaRoe.toFixed(2)} pp)
              </Badge>
            </div>
            <CardDescription className="text-xs sm:text-sm text-muted-foreground mt-1">
              Muestra exactamente cuánto aportó cada uno de los 3 pilares DuPont a la variación interanual del rendimiento sobre el capital.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6 md:p-8 space-y-6">
        {/* Waterfall SVG Chart */}
        <div className="relative w-full overflow-x-auto">
          <div className="min-w-[650px] w-full">
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="w-full h-auto select-none"
              style={{ maxHeight: '360px' }}
            >
              {/* Background Grid Lines & Y-Axis Labels */}
              {yTicks.map((tickVal) => {
                const y = getY(tickVal);
                return (
                  <g key={`ytick-${tickVal}`}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={svgWidth - padRight}
                      y2={y}
                      stroke="currentColor"
                      strokeWidth="1"
                      strokeDasharray={tickVal === 0 ? '0' : '4 4'}
                      className={tickVal === 0 ? 'text-border' : 'text-border/40'}
                    />
                    <text
                      x={padLeft - 12}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="12"
                      fontWeight="500"
                      className="fill-muted-foreground"
                    >
                      {tickVal}%
                    </text>
                  </g>
                );
              })}

              {/* Connecting Dashed Lines between bars */}
              {steps.slice(0, -1).map((step, i) => {
                const nextStep = steps[i + 1];
                const xCurrentRight = padLeft + i * colWidth + (colWidth - barWidth) / 2 + barWidth;
                const xNextLeft = padLeft + (i + 1) * colWidth + (colWidth - barWidth) / 2;
                const yLevel = getY(step.endVal);

                return (
                  <line
                    key={`conn-${i}`}
                    x1={xCurrentRight}
                    y1={yLevel}
                    x2={xNextLeft}
                    y2={yLevel}
                    stroke="#94a3b8"
                    strokeWidth="1.75"
                    strokeDasharray="4 4"
                  />
                );
              })}

              {/* Waterfall Bars */}
              {steps.map((step, i) => {
                const x = padLeft + i * colWidth + (colWidth - barWidth) / 2;
                const isPillar = step.type === 'initial' || step.type === 'final';
                
                const isHovered = hoveredIdx === i;

                if (isPillar) {
                  const yTop = getY(step.endVal);
                  const height = Math.max(getY(0) - yTop, 20);

                  return (
                    <g
                      key={`bar-${i}`}
                      className="cursor-pointer transition-all duration-200"
                      onMouseEnter={() => setHoveredIdx(i)}
                      onMouseLeave={() => setHoveredIdx(null)}
                    >
                      {/* Pillar Rectangle */}
                      <rect
                        x={x}
                        y={yTop}
                        width={barWidth}
                        height={height}
                        rx={8}
                        ry={8}
                        fill={step.color}
                        opacity={hoveredIdx !== null && hoveredIdx !== i ? 0.7 : 1}
                        filter={isHovered ? 'drop-shadow(0 4px 8px rgba(0,0,0,0.2))' : 'none'}
                        className="transition-all duration-150"
                      />

                      {/* Value text inside the pillar */}
                      <text
                        x={x + barWidth / 2}
                        y={yTop + Math.min(height / 2, 30)}
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize="13.5"
                        fontWeight="800"
                        className="pointer-events-none tracking-tight tabular-nums"
                      >
                        {step.displayLabel}
                      </text>

                      {/* X-Axis Column Label */}
                      <text
                        x={x + barWidth / 2}
                        y={svgHeight - 14}
                        textAnchor="middle"
                        fontSize="12.5"
                        fontWeight="600"
                        className={isHovered ? 'fill-foreground font-bold' : 'fill-muted-foreground'}
                      >
                        {step.shortName}
                      </text>
                    </g>
                  );
                }

                // Intermediate Delta Floating Steps
                const topVal = Math.max(step.startVal, step.endVal);
                const bottomVal = Math.min(step.startVal, step.endVal);
                const yTop = getY(topVal);
                const yBottom = getY(bottomVal);
                const rawHeight = Math.abs(yBottom - yTop);
                const barHeight = Math.max(rawHeight, 10);
                const barY = step.deltaVal < 0 ? yTop : yBottom - barHeight;
                const badgeWidth = 78;
                const badgeHeight = 24;
                const badgeY = barY - 32;

                return (
                  <g
                    key={`bar-${i}`}
                    className="cursor-pointer transition-all duration-200"
                    onMouseEnter={() => setHoveredIdx(i)}
                    onMouseLeave={() => setHoveredIdx(null)}
                  >
                    {/* Floating Step Bar */}
                    <rect
                      x={x}
                      y={barY}
                      width={barWidth}
                      height={barHeight}
                      rx={5}
                      ry={5}
                      fill={step.color}
                      opacity={hoveredIdx !== null && hoveredIdx !== i ? 0.7 : 0.95}
                      filter={isHovered ? 'drop-shadow(0 4px 6px rgba(0,0,0,0.18))' : 'none'}
                      className="transition-all duration-150"
                    />

                    {/* Floating Delta Badge above the bar (Sin cortes de texto) */}
                    <g className="pointer-events-none">
                      {/* Capsule pill background */}
                      <rect
                        x={x + (barWidth - badgeWidth) / 2}
                        y={badgeY}
                        width={badgeWidth}
                        height={badgeHeight}
                        rx={12}
                        fill={step.color}
                        className="shadow-md"
                      />
                      {/* Pointer triangle from badge to bar */}
                      <path
                        d={`M ${x + barWidth / 2 - 4} ${barY - 8} L ${x + barWidth / 2 + 4} ${barY - 8} L ${x + barWidth / 2} ${barY - 2} Z`}
                        fill={step.color}
                      />
                      {/* Value text inside the badge */}
                      <text
                        x={x + barWidth / 2}
                        y={badgeY + badgeHeight / 2}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="#ffffff"
                        fontSize="11.5"
                        fontWeight="800"
                        className="tabular-nums tracking-tight"
                      >
                        {step.displayLabel}
                      </text>
                    </g>

                    {/* X-Axis Column Label */}
                    <text
                      x={x + barWidth / 2}
                      y={svgHeight - 14}
                      textAnchor="middle"
                      fontSize="12.5"
                      fontWeight="600"
                      className={isHovered ? 'fill-foreground font-bold' : 'fill-muted-foreground'}
                    >
                      {step.shortName}
                    </text>
                  </g>
                );
              })}

              {/* Baseline */}
              <line
                x1={padLeft}
                y1={getY(0)}
                x2={svgWidth - padRight}
                y2={getY(0)}
                stroke="currentColor"
                strokeWidth="1.5"
                className="text-border"
              />
            </svg>

            {/* Interactive Tooltip Card when hovering */}
            {hoveredIdx !== null && (
              <div
                className="absolute z-20 pointer-events-none transition-all duration-150 transform -translate-x-1/2 -translate-y-full"
                style={{
                  left: `${((padLeft + hoveredIdx * colWidth + colWidth / 2) / svgWidth) * 100}%`,
                  top: `${Math.max((getY(Math.max(steps[hoveredIdx].startVal, steps[hoveredIdx].endVal)) / svgHeight) * 100 - 4, 15)}%`,
                }}
              >
                <div className="bg-card/95 backdrop-blur-sm text-card-foreground border border-border shadow-xl rounded-xl p-3 text-xs space-y-1 min-w-[200px]">
                  <p className="font-bold text-sm text-foreground">{steps[hoveredIdx].name}</p>
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-muted-foreground font-medium">Contribución:</span>
                    <span className="font-bold text-sm tabular-nums" style={{ color: steps[hoveredIdx].color }}>
                      {steps[hoveredIdx].displayLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground pt-1 border-t border-border/60">
                    {steps[hoveredIdx].impact}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 4 Effect Metric Cards Underneath */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 pt-2">
          {/* Card 1: ROE Inicial */}
          <div className="p-4 sm:p-5 rounded-2xl border border-border/80 bg-card shadow-xs flex flex-col justify-between space-y-2 min-w-0 overflow-hidden">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground truncate">ROE INICIAL</span>
            <span className="text-xl sm:text-2xl font-black text-blue-600 dark:text-blue-400 tabular-nums tracking-tight truncate">
              {roeAnt.toFixed(2)}%
            </span>
            <span className="text-xs text-muted-foreground font-medium truncate">Período Anterior</span>
          </div>

          {/* Card 2: Efecto Margen */}
          <div className="p-4 sm:p-5 rounded-2xl border border-border/80 bg-card shadow-xs flex flex-col justify-between space-y-2 min-w-0 overflow-hidden">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground truncate">EFECTO MARGEN</span>
            <span className={`text-xl sm:text-2xl font-black tabular-nums tracking-tight truncate ${efectoMargen >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600'}`}>
              {efectoMargen >= 0 ? '+' : ''}{efectoMargen.toFixed(2)} pp
            </span>
            <span className="text-xs text-muted-foreground font-medium truncate">Rentabilidad Ventas</span>
          </div>

          {/* Card 3: Efecto Rotación */}
          <div className="p-4 sm:p-5 rounded-2xl border border-border/80 bg-card shadow-xs flex flex-col justify-between space-y-2 min-w-0 overflow-hidden">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground truncate">EFECTO ROTACIÓN</span>
            <span className={`text-xl sm:text-2xl font-black tabular-nums tracking-tight truncate ${efectoRotacion >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600'}`}>
              {efectoRotacion >= 0 ? '+' : ''}{efectoRotacion.toFixed(2)} pp
            </span>
            <span className="text-xs text-muted-foreground font-medium truncate">Productividad Activos</span>
          </div>

          {/* Card 4: Efecto Apalancamiento */}
          <div className="p-4 sm:p-5 rounded-2xl border border-border/80 bg-card shadow-xs flex flex-col justify-between space-y-2 min-w-0 overflow-hidden">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground truncate">EFECTO APALANCAMIENTO</span>
            <span className={`text-xl sm:text-2xl font-black tabular-nums tracking-tight truncate ${efectoApalancamiento >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600'}`}>
              {efectoApalancamiento >= 0 ? '+' : ''}{efectoApalancamiento.toFixed(2)} pp
            </span>
            <span className="text-xs text-muted-foreground font-medium truncate">Multiplicador Capital</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
