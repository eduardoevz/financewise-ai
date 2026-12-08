type RatioPeriods = { periodoActual?: number | null; periodoAnterior?: number | null };
type DupontRatios = Partial<Record<string, RatioPeriods>>;

export function compareDupont(ratios?: DupontRatios | null) {
  const current = 'periodoActual';
  const previous = 'periodoAnterior';
  const margin = ratios?.dupont_margen_neta ?? ratios?.margen_utilidad_neta;
  const turnover = ratios?.dupont_rotacion_activos ?? ratios?.rotacion_activos_totales;
  const leverage = ratios?.dupont_apalancamiento;
  const m0 = margin?.[previous], m1 = margin?.[current];
  const t0 = turnover?.[previous], t1 = turnover?.[current];
  const l0 = leverage?.[previous], l1 = leverage?.[current];
  if (m0 == null || m1 == null || t0 == null || t1 == null || l0 == null || l1 == null ||
      ![m0, m1, t0, t1, l0, l1].every(Number.isFinite)) return null;
  return {
    previous: m0 * t0 * l0,
    current: m1 * t1 * l1,
    margin: (m1 - m0) * t0 * l0,
    turnover: m1 * (t1 - t0) * l0,
    leverage: m1 * t1 * (l1 - l0),
  };
}

const decimals = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export function describeDupont(ratios?: DupontRatios | null): string {
  const comparison = compareDupont(ratios);
  if (!comparison) return 'No disponible. Se necesitan los tres factores DuPont de ambos períodos.';
  const contribution = (label: string, factor: number) => {
    const amount = Math.abs(factor * 100);
    if (amount < 0.005) return label + ' no tuvo un efecto apreciable';
    return label + (factor > 0 ? ' aportó ' : ' restó ') + decimals.format(amount) + ' pp';
  };
  return [
    'El ROE pasó de ' + decimals.format(comparison.previous * 100) + ' % a ' + decimals.format(comparison.current * 100) + ' %.',
    contribution('El margen neto', comparison.margin) + '.',
    contribution('La rotación de activos', comparison.turnover) + '.',
    contribution('El apalancamiento', comparison.leverage) + '.',
  ].join(' ');
}
