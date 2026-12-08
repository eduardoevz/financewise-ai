'use client';

// ============================================================================
// PANEL PRINCIPAL DE ANALISIS FINANCIERO INTEGRAL (11 MODULOS)
// ============================================================================
// Esta pantalla es el corazon del analisis financiero del sistema.
// Integra los 11 modulos financieros calculados de manera modular:
//
//  1. Razones Financieras (Liquidez, Actividad, Deuda y Rentabilidad)
//  2. Analisis Vertical y Horizontal (Estructura y variaciones interanuales)
//  3. Punto de Equilibrio (En unidades fisicas y en valor monetario)
//  4. Sistema DuPont (ROE desglosado en Margen, Rotacion y Apalancamiento)
//  5. Apalancamiento Operativo, Financiero y Total (GAO, GAF, GAT)
//  6. Estado de Origen y Aplicacion de Fondos (EAF - Fuentes y Usos)
//  7. Estado de Flujos de Efectivo (EFE - Metodos Directo e Indirecto)
//  8. Planeacion y Presupuestos (Ventas, Compras, Caja y Saldo Minimo)
//  9. Estados Proforma y FER (Proyeccion y Fondos Externos Requeridos)
// 10. Presupuesto Personal (Metodo 50 / 30 / 20)
// 11. Control de Inventarios (Kardex PEPS / Promedio Ponderado)
//
// Ademas, genera el diagnostico con IA y exporta a Excel, Word y PDF.
// ============================================================================

import { useEffect, useState, useMemo, useCallback, Suspense } from 'react';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import type { GenerateFinancialReportOutput } from '@/ai/flows/generate-financial-report';
import { LoadingSpinner } from '@/components/loading-spinner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  ArrowLeft,
  BrainCircuit,
  FileText,
  Scale,
  Zap,
  TrendingUp,
  BarChart,
  Landmark,
  ArrowRightLeft,
  Banknote,
  Percent,
  Download,
  FileSpreadsheet,
  Printer,
  ChevronDown,
  Layers,
  Gauge,
  Sliders,
  Package,
  Calculator,
  Info,
  ShieldCheck,
  CalendarRange,
  Boxes,
  UserCheck,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { RatioCard } from './_components/ratio-card';
const StructuredAIInsights = dynamic(() => import('./_components/structured-ai-insights').then((module) => module.StructuredAIInsights), { loading: () => <LoadingSpinner /> });
const DupontWaterfallChart = dynamic(() => import('./_components/dupont-waterfall-chart').then((module) => module.DupontWaterfallChart), { loading: () => <LoadingSpinner /> });
const BalanceStructureChart = dynamic(() => import('./_components/balance-structure-chart').then((module) => module.BalanceStructureChart), { loading: () => <LoadingSpinner /> });
const BreakEvenChart = dynamic(() => import('./_components/break-even-chart').then((module) => module.BreakEvenChart), { loading: () => <LoadingSpinner /> });
const EFECashFlowTab = dynamic(() => import('./_components/efe-cash-flow-tab').then((module) => module.EFECashFlowTab), { loading: () => <LoadingSpinner /> });
const BudgetPlanningTab = dynamic(() => import('./_components/budget-planning-tab').then((module) => module.BudgetPlanningTab), { loading: () => <LoadingSpinner /> });
const ProformaStatementsTab = dynamic(() => import('./_components/proforma-statements-tab').then((module) => module.ProformaStatementsTab), { loading: () => <LoadingSpinner /> });
const PersonalBudgetTab = dynamic(() => import('./_components/personal-budget-tab').then((module) => module.PersonalBudgetTab), { loading: () => <LoadingSpinner /> });
const InventoryControlTab = dynamic(() => import('./_components/inventory-control-tab').then((module) => module.InventoryControlTab), { loading: () => <LoadingSpinner /> });
const CrossSynthesisTab = dynamic(() => import('./_components/cross-synthesis-tab').then((module) => module.CrossSynthesisTab), { loading: () => <LoadingSpinner /> });
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { requestDiagnosis } from '@/ai/requests';
import { emptyReportMetadata, reportMetadataSchema } from '@/lib/report-metadata';
import type { ExportDataPayload } from '@/lib/financial-export-utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { getFinancialData, updateReportWithAnalysis, getReportsForUser } from '@/lib/firebase/firestore';
import {
  calculateAllRatios,
  calculateVerticalAndHorizontalAnalysis,
  calculateBreakEven,
  calculateLeverage,
  calculateEAF,
  calculateEFE,
  calculateEFEDetailed,
  calculateBudgetPlanning,
  calculateProformaStatements,
  auditFinancialModel,
  crossFinancialAnalysis,
  type AnalysisRow,
  type FinancialAuditReport,
  type FinancialData,
  type CrossFinancialAnalysisResult,
} from '@/lib/finance-calculations';

type FullAnalysisResult = {
  analysis?: GenerateFinancialReportOutput['analysis'];
  ratios: any;
  verticalHorizontal: any;
  breakEven: any;
  leverage: any;
  eaf: any;
  efe: any;
  crossAnalysis?: CrossFinancialAnalysisResult;
  financialData?: FinancialData;
  auditReport?: FinancialAuditReport;
};

// Static helper functions & dictionary moved outside component to prevent render reallocations
const formatNumber = (value?: number | null) => {
  if (value === undefined || value === null || !isFinite(value)) return '-';
  return value.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const formatPercent = (value?: number | null, showSign = false) => {
  if (value === undefined || value === null || !isFinite(value)) return '-';
  const prefix = showSign && value > 0 ? '+' : '';
  return `${prefix}${value.toFixed(2)}%`;
};

const formatRatio = (value?: number | null, type: 'decimal' | 'percentage' | 'days' | 'currency' = 'decimal') => {
  if (value === undefined || value === null || !isFinite(value)) return '-';
  if (type === 'percentage') return `${(value * 100).toFixed(2)}%`;
  if (type === 'days') return `${value.toFixed(1)} días`;
  if (type === 'currency') return `$${formatNumber(value)}`;
  return value.toFixed(2);
};

const getHeatmapBadgeClass = (value?: number | null) => {
  if (value === undefined || value === null || !isFinite(value)) return 'text-muted-foreground';
  if (value > 50) return 'bg-emerald-500/25 text-emerald-800 dark:text-emerald-300 border-emerald-500/40 shadow-xs font-bold';
  if (value > 20) return 'bg-emerald-500/18 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 font-semibold';
  if (value > 0) return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20 font-semibold';
  if (value < -50) return 'bg-rose-500/25 text-rose-800 dark:text-rose-300 border-rose-500/40 shadow-xs font-bold';
  if (value < -20) return 'bg-rose-500/18 text-rose-700 dark:text-rose-300 border-rose-500/30 font-semibold';
  if (value < 0) return 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20 font-semibold';
  return 'bg-muted/40 text-muted-foreground border-border/50 font-medium';
};

const ACCOUNT_LABELS: Record<string, string> = {
  // Activo Circulante
  efectivo: 'Efectivo y equivalentes de efectivo',
  efectivo_y_equivalentes: 'Efectivo y equivalentes de efectivo',
  efectivo_y_equivalentes_de_efectivo: 'Efectivo y equivalentes de efectivo',
  caja_y_bancos: 'Caja y bancos',
  caja: 'Caja',
  bancos: 'Bancos',
  cuentas_por_cobrar: 'Cuentas por cobrar comerciales',
  cuentas_por_cobrar_comerciales: 'Cuentas por cobrar comerciales',
  clientes: 'Cuentas por cobrar comerciales',
  estimacion_cuentas_incobrables: 'Estimación para cuentas incobrables',
  estimacion_para_cuentas_incobrables: 'Estimación para cuentas incobrables',
  estimacion_de_cuentas_incobrables: 'Estimación para cuentas incobrables',
  provision_cuentas_incobrables: 'Estimación para cuentas incobrables',
  inventarios: 'Inventarios',
  inventario: 'Inventarios',
  pagos_anticipados: 'Pagos anticipados',
  gastos_pagados_por_anticipado: 'Pagos anticipados',
  total_activo_circulante: 'Total activo circulante',
  total_activo_corriente: 'Total activo circulante',

  // Activo No Circulante
  terrenos: 'Terrenos',
  terreno: 'Terrenos',
  edificios_y_equipos: 'Edificios y equipos (neto)',
  edificios_y_equipos_neto: 'Edificios y equipos (neto)',
  propiedad_planta_y_equipo: 'Propiedad, planta y equipo (neto)',
  propiedad_planta_y_equipo_neto: 'Propiedad, planta y equipo (neto)',
  depreciacion_acumulada: 'Depreciación acumulada',
  total_activo_no_circulante: 'Total activo no circulante',
  total_activo_no_corriente: 'Total activo no circulante',
  total_activo_fijo: 'Total activo no circulante',
  total_activo: 'TOTAL ACTIVO',
  total_activos: 'TOTAL ACTIVO',
  activo_total: 'TOTAL ACTIVO',

  // Pasivo Circulante
  cuentas_por_pagar: 'Cuentas por pagar comerciales',
  cuentas_por_pagar_comerciales: 'Cuentas por pagar comerciales',
  proveedores: 'Cuentas por pagar comerciales',
  documentos_por_pagar: 'Documentos por pagar a corto plazo',
  documentos_por_pagar_a_corto_plazo: 'Documentos por pagar a corto plazo',
  impuestos_por_pagar: 'Impuestos por pagar',
  impuesto_por_pagar: 'Impuestos por pagar',
  gastos_acumulados_por_pagar: 'Gastos acumulados por pagar',
  total_pasivo_circulante: 'Total pasivo circulante',
  total_pasivo_corriente: 'Total pasivo circulante',

  // Pasivo No Circulante
  prestamos_bancarios_a_largo_plazo: 'Préstamos bancarios a largo plazo',
  deuda_a_largo_plazo: 'Préstamos bancarios a largo plazo',
  pasivos_a_largo_plazo: 'Préstamos bancarios a largo plazo',
  documentos_por_pagar_a_largo_plazo: 'Documentos por pagar a largo plazo',
  total_pasivo_no_circulante: 'Total pasivo no circulante',
  total_pasivo_no_corriente: 'Total pasivo no circulante',
  total_pasivo_fijo: 'Total pasivo no circulante',
  total_pasivo: 'TOTAL PASIVO',
  total_pasivos: 'TOTAL PASIVO',
  pasivo_total: 'TOTAL PASIVO',

  // Capital Contable
  capital_social: 'Capital social',
  utilidades_retenidas: 'Utilidades retenidas',
  utilidades_acumuladas: 'Utilidades retenidas',
  resultado_del_ejercicio: 'Resultado del ejercicio',
  total_capital_contable: 'TOTAL CAPITAL CONTABLE',
  total_patrimonio: 'TOTAL CAPITAL CONTABLE',
  total_pasivo_y_capital: 'TOTAL PASIVO Y CAPITAL',
  total_pasivo_y_patrimonio: 'TOTAL PASIVO Y CAPITAL',

  // Estado de Resultados
  ventas: 'Ventas netas',
  ventas_netas: 'Ventas netas',
  ingresos_por_ventas: 'Ventas netas',
  ingresos_operacionales: 'Ventas netas',
  costo_de_ventas: 'Costo de ventas',
  costo_ventas: 'Costo de ventas',
  utilidad_bruta: 'UTILIDAD BRUTA',
  margen_bruto: 'UTILIDAD BRUTA',
  gastos_de_venta: 'Gastos de venta',
  gastos_de_administracion: 'Gastos de administración',
  gastos_operativos: 'Gastos de operación',
  depreciacion_y_amortizacion: 'Depreciación y amortización',
  depreciacion: 'Depreciación y amortización',
  utilidad_operativa: 'UTILIDAD OPERATIVA',
  utilidad_de_operacion: 'UTILIDAD OPERATIVA',
  ebit: 'UTILIDAD OPERATIVA',
  gastos_financieros: 'Gastos financieros',
  intereses: 'Gastos financieros',
  utilidad_antes_de_impuestos: 'UTILIDAD ANTES DE IMPUESTOS',
  utilidad_antes_impuestos: 'UTILIDAD ANTES DE IMPUESTOS',
  ebt: 'UTILIDAD ANTES DE IMPUESTOS',
  impuesto_sobre_la_renta: 'Impuesto sobre la renta',
  impuestos: 'Impuesto sobre la renta',
  utilidad_neta: 'UTILIDAD NETA',
  resultado_neto: 'UTILIDAD NETA',
};

const LOWER_WORDS = new Set(['y', 'e', 'o', 'u', 'de', 'del', 'a', 'al', 'en', 'por', 'con', 'para', 'sobre', 'sin', 'la', 'las', 'el', 'los']);

function AnalysisCore() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const { user, loading: authLoading } = useAuth();

  const [activeTab, setActiveTab] = useState<string>('ratios');
  const [analysisResult, setAnalysisResult] = useState<FullAnalysisResult | null>(null);
  const [reportMetadata, setReportMetadata] = useState(emptyReportMetadata);
  const [loadedReportId, setLoadedReportId] = useState<string | null>(null);
  const [diagnosisStatus, setDiagnosisStatus] = useState<'idle' | 'pending' | 'error'>('idle');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Unit Break-Even state (Precio de Venta Unitario)
  const [unitPriceActual, setUnitPriceActual] = useState<string>('');
  const [unitPriceAnterior, setUnitPriceAnterior] = useState<string>('');
  const [breakEvenViewMode, setBreakEvenViewMode] = useState<'money' | 'units' | 'both'>('money');
  const [breakEvenPeriod, setBreakEvenPeriod] = useState<'actual' | 'anterior'>('actual');

  // Determine whether a valid unit price is configured
  const hasUnitPrice = useMemo(() => {
    if (!unitPriceActual) return false;
    const val = parseFloat(unitPriceActual.replace(',', '.'));
    return !isNaN(val) && isFinite(val) && val > 0;
  }, [unitPriceActual]);

  // Fallback to 'money' view mode if unit price is not configured
  useEffect(() => {
    if (!hasUnitPrice && breakEvenViewMode !== 'money') {
      setBreakEvenViewMode('money');
    }
  }, [hasUnitPrice, breakEvenViewMode]);

  const reportId = searchParams.get('reportId');

  useEffect(() => {
    if (reportId && typeof window !== 'undefined') {
      try {
        sessionStorage.setItem('lastAnalysisReportId', reportId);
      } catch (e) {
        // ignore
      }
    }
  }, [reportId]);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      router.replace('/login');
      return;
    }

    const runAnalysis = async () => {
      try {
        setLoading(true);
        setError(null);

        let activeReportId = reportId;

        if (!activeReportId && typeof window !== 'undefined') {
          activeReportId = sessionStorage.getItem('lastAnalysisReportId');
        }

        if (!activeReportId) {
          const userReports = await getReportsForUser(user.uid);
          if (userReports && userReports.length > 0) {
            activeReportId = userReports[0].id;
          }
        }

        if (!activeReportId) {
          toast({
            title: 'Sin datos para analizar',
            description: 'Por favor, sube un archivo Excel o ingresa los estados financieros para iniciar el análisis.',
          });
          router.replace('/dashboard/upload/excel');
          return;
        }

        if (typeof window !== 'undefined' && activeReportId) {
          try {
            sessionStorage.setItem('lastAnalysisReportId', activeReportId);
          } catch (e) {
            // ignore
          }
        }

        const financialDataFromDb = await getFinancialData(user.uid, activeReportId);
        if (!financialDataFromDb) {
          throw new Error('No se pudieron cargar los datos financieros desde la base de datos.');
        }

        const balanceSheet = financialDataFromDb.balanceSheet || financialDataFromDb.financialData?.balanceSheet || { periodoActual: {}, periodoAnterior: {} };
        const incomeStatement = financialDataFromDb.incomeStatement || financialDataFromDb.financialData?.incomeStatement || { periodoActual: {}, periodoAnterior: {} };

        const financialData = {
          balanceSheet,
          incomeStatement,
        };

        // Calculate all analytical modules client-side
        const ratios = calculateAllRatios(financialData);
        const verticalHorizontal = calculateVerticalAndHorizontalAnalysis(financialData);
        const breakEven = calculateBreakEven(financialData);
        const leverage = calculateLeverage(financialData);
        const eaf = calculateEAF(financialData.balanceSheet, financialData.incomeStatement);
        const efe = calculateEFE(financialData.balanceSheet, financialData.incomeStatement);
        const auditReport = auditFinancialModel(financialData);
        const crossAnalysis = crossFinancialAnalysis({
          financialData,
          ratios,
          verticalHorizontal,
          breakEven,
          leverage,
          eaf,
          efe,
        });

        const parsedMetadata = reportMetadataSchema.safeParse({ ...emptyReportMetadata, ...financialDataFromDb.metadatos });
        setReportMetadata(parsedMetadata.success ? parsedMetadata.data : emptyReportMetadata);
        setLoadedReportId(activeReportId);
        setDiagnosisStatus('idle');
        const fullResult: FullAnalysisResult = {
          analysis: financialDataFromDb.analysis ?? undefined,
          ratios,
          verticalHorizontal,
          breakEven,
          leverage,
          eaf,
          efe,
          crossAnalysis,
          financialData,
          auditReport,
        };
        setAnalysisResult(fullResult);
        if (!financialDataFromDb.modulos) {
          updateReportWithAnalysis(user.uid, activeReportId, fullResult).catch((err) => {
            console.warn('No se pudieron guardar los cálculos:', err);
          });
        }

        // Auto-detect unit price if present in income statement accounts
        const findPriceInAccounts = (accounts: any[]) => {
          if (!accounts || !Array.isArray(accounts)) return null;
          const found = accounts.find((acc: any) => {
            const name = (acc.accountName || acc.name || '').toLowerCase();
            return name.includes('precio unitario') || name.includes('precio de venta') || name.includes('precio venta') || name.includes('pvu');
          });
          if (found) {
            return {
              actual: found.periodoActual ? String(found.periodoActual) : '',
              anterior: found.periodoAnterior ? String(found.periodoAnterior) : '',
            };
          }
          return null;
        };

        const detectedPrice = findPriceInAccounts(financialDataFromDb.incomeStatement);
        if (detectedPrice) {
          if (detectedPrice.actual) setUnitPriceActual(detectedPrice.actual);
          if (detectedPrice.anterior) setUnitPriceAnterior(detectedPrice.anterior);
        }
      } catch (e: any) {
        console.error('Error al generar el reporte:', e);
        setError('Hubo un error al generar el análisis de IA. Por favor, intenta de nuevo. ' + (e.message || ''));
        toast({
          variant: 'destructive',
          title: 'Análisis Fallido',
          description: 'No se pudo generar el reporte. ' + (e.message || ''),
        });
      } finally {
        setLoading(false);
      }
    };

    runAnalysis();
  }, [reportId, user, authLoading, router, toast]);

  const formatAccountName = useCallback((name: string) => {
    if (!name) return '';
    const cleanKey = name.toLowerCase().trim().replace(/[\s-]+/g, '_');
    if (ACCOUNT_LABELS[cleanKey]) {
      return ACCOUNT_LABELS[cleanKey];
    }
    if (name === name.toUpperCase() && name.length > 4) {
      return name;
    }
    const parts = name.replace(/_/g, ' ').split(' ');
    return parts
      .map((w, idx) => {
        const lower = w.toLowerCase();
        if (idx > 0 && LOWER_WORDS.has(lower)) {
          return lower;
        }
        return lower.charAt(0).toUpperCase() + lower.slice(1);
      })
      .join(' ');
  }, []);

  const { liquidityRatios, activityRatios, debtRatios, profitabilityRatios, dupontRatios } = useMemo(() => {
    if (!analysisResult?.ratios) {
      return { liquidityRatios: [], activityRatios: [], debtRatios: [], profitabilityRatios: [], dupontRatios: [] };
    }

    const ratios = analysisResult.ratios;

    return {
      liquidityRatios: [
        {
          title: 'Razón Corriente',
          valueActual: formatRatio(ratios.razon_circulante?.periodoActual),
          valueAnterior: formatRatio(ratios.razon_circulante?.periodoAnterior),
          description: 'Activo Circulante / Pasivo Circulante. Mide la capacidad de la empresa para hacer frente a sus obligaciones a corto plazo.',
        },
        {
          title: 'Prueba Ácida',
          valueActual: formatRatio(ratios.razon_rapida?.periodoActual),
          valueAnterior: formatRatio(ratios.razon_rapida?.periodoAnterior),
          description: '(Activo Circulante - Inventarios) / Pasivo Circulante. Mide la liquidez inmediata sin depender de la venta de inventarios.',
        },
        {
          title: 'Capital de Trabajo Neto',
          valueActual: `$${formatNumber(ratios.capital_de_trabajo_neto?.periodoActual)}`,
          valueAnterior: `$${formatNumber(ratios.capital_de_trabajo_neto?.periodoAnterior)}`,
          description: 'Activo Circulante - Pasivo Circulante. Recursos disponibles tras cubrir los pasivos a corto plazo.',
        },
      ],
      debtRatios: [
        {
          title: 'Razón de Endeudamiento',
          valueActual: formatRatio(ratios.razon_endeudamiento?.periodoActual, 'percentage'),
          valueAnterior: formatRatio(ratios.razon_endeudamiento?.periodoAnterior, 'percentage'),
          description: 'Pasivo Total / Activo Total. Mide el grado en que la empresa está financiada mediante deudas.',
        },
        {
          title: 'Estructura de Capital (Deuda a Capital)',
          valueActual: formatRatio(ratios.razon_pasivo_capital?.periodoActual),
          valueAnterior: formatRatio(ratios.razon_pasivo_capital?.periodoAnterior),
          description: 'Pasivo Total / Capital Contable. Mide la relación entre el financiamiento con deuda y los recursos propios.',
        },
        {
          title: 'Cobertura de Intereses',
          valueActual: formatRatio(ratios.cobertura_intereses?.periodoActual),
          valueAnterior: formatRatio(ratios.cobertura_intereses?.periodoAnterior),
          description: 'Utilidad de Operación / Gastos Financieros. Capacidad para cubrir los gastos financieros con la utilidad operativa.',
        },
      ],
      activityRatios: [
        {
          title: 'Rotación de Inventarios',
          valueActual: formatRatio(ratios.rotacion_inventarios?.periodoActual),
          valueAnterior: formatRatio(ratios.rotacion_inventarios?.periodoAnterior),
          description: 'Costo de Ventas / Inventarios. Veces que el inventario se vende y repone en el año.',
        },
        {
          title: 'Días de Inventario',
          valueActual: formatRatio(ratios.dias_inventario?.periodoActual, 'days'),
          valueAnterior: formatRatio(ratios.dias_inventario?.periodoAnterior, 'days'),
          description: '365 / Rotación de Inventarios. Días promedio que permanece el inventario en la empresa.',
        },
        {
          title: 'Rotación de Cuentas por Cobrar',
          valueActual: formatRatio(ratios.rotacion_cuentas_por_cobrar?.periodoActual),
          valueAnterior: formatRatio(ratios.rotacion_cuentas_por_cobrar?.periodoAnterior),
          description: 'Ventas Netas / Cuentas por Cobrar Comerciales. Veces que las cuentas por cobrar se convierten en efectivo.',
        },
        {
          title: 'Días de Cobro',
          valueActual: formatRatio(ratios.dias_cobro?.periodoActual ?? ratios.periodo_promedio_cobro?.periodoActual, 'days'),
          valueAnterior: formatRatio(ratios.dias_cobro?.periodoAnterior ?? ratios.periodo_promedio_cobro?.periodoAnterior, 'days'),
          description: '365 / Rotación de Cuentas por Cobrar. Días promedio que tarda la empresa en cobrar a sus clientes.',
        },
        {
          title: 'Rotación de Activos Totales',
          valueActual: formatRatio(ratios.rotacion_activos_totales?.periodoActual),
          valueAnterior: formatRatio(ratios.rotacion_activos_totales?.periodoAnterior),
          description: 'Ventas Netas / Activos Totales. Eficiencia con la que los activos generan ingresos por ventas.',
        },
      ],
      profitabilityRatios: [
        {
          title: 'Margen Bruto',
          valueActual: formatRatio(ratios.margen_utilidad_bruta?.periodoActual, 'percentage'),
          valueAnterior: formatRatio(ratios.margen_utilidad_bruta?.periodoAnterior, 'percentage'),
          description: 'Utilidad Bruta / Ventas Netas. Porcentaje de utilidad tras deducir el costo de ventas.',
        },
        {
          title: 'Margen Operativo',
          valueActual: formatRatio(ratios.margen_utilidad_operativa?.periodoActual, 'percentage'),
          valueAnterior: formatRatio(ratios.margen_utilidad_operativa?.periodoAnterior, 'percentage'),
          description: 'Utilidad de Operación / Ventas Netas. Rendimiento operativo generado por las ventas.',
        },
        {
          title: 'Margen Neto',
          valueActual: formatRatio(ratios.margen_utilidad_neta?.periodoActual, 'percentage'),
          valueAnterior: formatRatio(ratios.margen_utilidad_neta?.periodoAnterior, 'percentage'),
          description: 'Utilidad Neta / Ventas Netas. Ganancia neta final generada por cada unidad de venta.',
        },
        {
          title: 'ROA (Rendimiento sobre los Activos)',
          valueActual: formatRatio(ratios.rentabilidad_activo_roa?.periodoActual, 'percentage'),
          valueAnterior: formatRatio(ratios.rentabilidad_activo_roa?.periodoAnterior, 'percentage'),
          description: 'Utilidad Neta / Activos Totales. Capacidad de los activos totales para generar utilidades netas.',
        },
        {
          title: 'ROE (Rendimiento sobre el Capital)',
          valueActual: formatRatio(ratios.rentabilidad_patrimonio_roe?.periodoActual, 'percentage'),
          valueAnterior: formatRatio(ratios.rentabilidad_patrimonio_roe?.periodoAnterior, 'percentage'),
          description: 'Utilidad Neta / Capital Contable. Rendimiento que obtienen los accionistas sobre su capital invertido.',
        },
      ],
      dupontRatios: [
        {
          title: '1. Margen Neto (Rentabilidad)',
          valueActual: formatRatio(ratios.dupont_margen_neta?.periodoActual, 'percentage'),
          valueAnterior: formatRatio(ratios.dupont_margen_neta?.periodoAnterior, 'percentage'),
          description: 'Utilidad Neta / Ventas. Mide la eficiencia operativa y control de costos sobre las ventas.',
        },
        {
          title: '2. Rotación de Activos (Eficiencia)',
          valueActual: formatRatio(ratios.dupont_rotacion_activos?.periodoActual),
          valueAnterior: formatRatio(ratios.dupont_rotacion_activos?.periodoAnterior),
          description: 'Ventas Netas / Activos Totales. Mide qué tan productivos son los activos para generar ventas.',
        },
        {
          title: '3. Multiplicador de Capital (Apalancamiento)',
          valueActual: formatRatio(ratios.dupont_apalancamiento?.periodoActual),
          valueAnterior: formatRatio(ratios.dupont_apalancamiento?.periodoAnterior),
          description: 'Activo Total / Capital Contable. Mide el uso de recursos externos frente al patrimonio.',
        },
        {
          title: 'ROE DuPont = (1) × (2) × (3)',
          valueActual: formatRatio(ratios.dupont_roe?.periodoActual, 'percentage'),
          valueAnterior: formatRatio(ratios.dupont_roe?.periodoAnterior, 'percentage'),
          description: 'Rentabilidad sobre el patrimonio resultante de los 3 factores combinados.',
        },
      ],
    };
  }, [analysisResult]);

  const analysisData = analysisResult?.analysis;
  const vhData = analysisResult?.verticalHorizontal;
  const beData = analysisResult?.breakEven;
  const levData = analysisResult?.leverage;
  const eafData = analysisResult?.eaf;
  const efeData = analysisResult?.efe;

  const efeDetailed = useMemo(() => {
    if (!analysisResult?.financialData?.balanceSheet || !analysisResult?.financialData?.incomeStatement) return null;
    return calculateEFEDetailed(analysisResult.financialData.balanceSheet, analysisResult.financialData.incomeStatement);
  }, [analysisResult]);

  const formatUnits = (value?: number | null) => {
    if (value === undefined || value === null || !isFinite(value)) return '-';
    return `${Math.round(value).toLocaleString('es-ES')} u`;
  };

  const breakEvenUnits = useMemo(() => {
    if (!beData) return null;

    const parseVal = (str: string) => {
      if (!str) return null;
      const clean = str.replace(/[^0-9.,-]/g, '').replace(',', '.');
      const num = parseFloat(clean);
      return !isNaN(num) && num > 0 ? num : null;
    };

    const pvuActual = parseVal(unitPriceActual);
    const pvuAnterior = parseVal(unitPriceAnterior);

    const calcForPeriod = (bePeriod: any, pvu: number | null) => {
      if (!bePeriod) return null;

      const ventasDinero = bePeriod.ventas ?? 0;
      const cvDinero = bePeriod.costosVariables ?? 0;
      const cfDinero = bePeriod.costosFijos ?? 0;
      const peDinero = bePeriod.puntoEquilibrioVentas ?? null;
      const msDinero = bePeriod.margenSeguridadMonto ?? null;

      if (!pvu || pvu <= 0) {
        return {
          pvu: null,
          peUnidades: null,
          margenSeguridadUnidades: null,
          ventasUnidades: null,
          costoVariableUnitario: null,
          margenContribucionUnitario: null,
        };
      }

      // Unidades vendidas estimadas = Ventas / PVU
      const ventasUnidades = ventasDinero > 0 ? ventasDinero / pvu : null;
      
      // Costo Variable Unitario (CVU)
      const cvu = ventasDinero > 0 ? (cvDinero / ventasDinero) * pvu : null;
      
      // Margen de Contribución Unitario (MCU) = PVU - CVU
      const mcu = cvu !== null ? pvu - cvu : null;

      // Punto de Equilibrio en Unidades = PE Dinero / PVU = CF / MCU
      const peUnidades = peDinero !== null ? Math.ceil(peDinero / pvu) : (mcu && mcu > 0 ? Math.ceil(cfDinero / mcu) : null);

      // Margen de Seguridad en Unidades = MS Dinero / PVU
      const margenSeguridadUnidades = msDinero !== null ? Math.round(msDinero / pvu) : null;

      return {
        pvu,
        peUnidades,
        margenSeguridadUnidades,
        ventasUnidades: ventasUnidades !== null ? Math.round(ventasUnidades) : null,
        costoVariableUnitario: cvu,
        margenContribucionUnitario: mcu,
      };
    };

    return {
      periodoActual: calcForPeriod(beData.periodoActual, pvuActual),
      periodoAnterior: calcForPeriod(beData.periodoAnterior, pvuAnterior),
    };
  }, [beData, unitPriceActual, unitPriceAnterior]);

  const budgetPlanningData = useMemo(() => {
    if (!analysisResult?.financialData) return null;
    return calculateBudgetPlanning(analysisResult.financialData);
  }, [analysisResult]);

  const proformaData = useMemo(() => {
    return calculateProformaStatements(analysisResult?.financialData, 10, 100, false);
  }, [analysisResult]);

  const runDiagnosis = async () => {
    if (!user || !analysisResult || !loadedReportId || diagnosisStatus === 'pending') return;
    setDiagnosisStatus('pending');
    try {
      const result = await requestDiagnosis(await user.getIdToken(), loadedReportId);
      const analysis = { ...result.analysis, crossAnalysis: analysisResult.crossAnalysis };
      const nextResult = { ...analysisResult, analysis };
      await updateReportWithAnalysis(user.uid, loadedReportId, nextResult);
      setAnalysisResult(nextResult);
      setDiagnosisStatus('idle');
      toast({ title: 'Diagnóstico guardado' });
    } catch (failure) {
      setDiagnosisStatus('error');
      toast({ variant: 'destructive', title: 'No se pudo generar el diagnóstico',
        description: failure instanceof Error ? failure.message : undefined });
    }
  };

  const exportPayload = useMemo<ExportDataPayload>(() => {
    return {
      companyName: reportMetadata.empresa || undefined,
      currency: reportMetadata.moneda || undefined,
      currentPeriod: reportMetadata.periodoActual || undefined,
      previousPeriod: reportMetadata.periodoAnterior || undefined,
      reportDate: new Date().toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' }),
      ratios: analysisResult?.ratios,
      verticalHorizontal: vhData || { balanceSheet: [], incomeStatement: [] },
      breakEven: beData,
      breakEvenUnits: breakEvenUnits,
      leverage: levData,
      eaf: eafData,
      efe: efeData,
      efeDetailed: efeDetailed,
      budgetPlanning: budgetPlanningData,
      proforma: proformaData,
      financialData: analysisResult?.financialData,
      analysisAI: analysisData,
    };
  }, [reportMetadata, analysisResult, vhData, beData, breakEvenUnits, levData, eafData, efeData, efeDetailed, budgetPlanningData, proformaData, analysisData]);

  if (loading || authLoading) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-6 bg-background text-foreground">
        <BrainCircuit className="h-16 w-16 text-primary animate-pulse" />
        <h1 className="text-3xl font-bold tracking-tight">Analizando tus finanzas...</h1>
        <LoadingSpinner className="h-12 w-12 text-primary mt-4" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-screen items-center justify-center bg-background p-4">
        <Card className="max-w-lg w-full text-center">
          <CardHeader>
            <CardTitle className="text-destructive">Análisis Fallido</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link href="/dashboard/upload/excel">
                <ArrowLeft className="mr-2 h-4 w-4" /> Volver a intentar
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground pb-12">
      <main className="w-full max-w-[1720px] mx-auto px-3 sm:px-6 md:px-8 py-5 space-y-6">
        {/* Header Superior Corporativo */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card border border-border/80 rounded-2xl p-4 md:px-6 shadow-xs backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-3 md:gap-4">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-all px-3 py-2 rounded-xl bg-muted/40 border border-border/80"
            >
              <ArrowLeft size={14} />
              Volver al Panel
            </Link>
            <div className="h-5 w-px bg-border hidden sm:block" />
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-blue-600/10 text-blue-600 dark:text-blue-400">
                <BrainCircuit className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl md:text-2xl font-extrabold tracking-tight text-foreground">
                  Reporte Financiero
                </h1>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
            {/* Botón Exportar Reporte */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="default"
                  className="rounded-xl font-bold text-xs h-10 shadow-xs bg-[#1d4ed8] hover:bg-[#1e40af] text-white flex items-center gap-2 px-4 transition-all shadow-blue-500/20 shadow-md"
                >
                  <Download className="h-4 w-4" />
                  <span>Exportar Reporte</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-80" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64 p-2 rounded-2xl shadow-xl border border-border bg-card">
                <DropdownMenuItem
                  onClick={async () => {
                    const { exportToExcel } = await import('@/lib/financial-export-utils');
                    exportToExcel(exportPayload);
                    toast({
                      title: 'Excel generado',
                      description: 'Se descargo el libro Excel (.xlsx) con los 11 modulos completos y dictamen.',
                    });
                  }}
                  className="flex items-center gap-2.5 py-2.5 px-3 rounded-xl cursor-pointer hover:bg-emerald-500/10 font-medium text-xs text-foreground transition-colors"
                >
                  <FileSpreadsheet className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div className="flex flex-col">
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">Libro Excel (.xlsx)</span>
                    <span className="text-[10px] text-muted-foreground">11 modulos completos, EFE, Presupuestos, Proforma e Inventarios</span>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={async () => {
                    const { exportToWord } = await import('@/lib/financial-export-utils');
                    await exportToWord(exportPayload);
                    toast({
                      title: 'Word generado',
                      description: 'Se descargo el informe corporativo (.docx) con los 11 modulos y conclusiones.',
                    });
                  }}
                  className="flex items-center gap-2.5 py-2.5 px-3 rounded-xl cursor-pointer hover:bg-blue-500/10 font-medium text-xs text-foreground transition-colors"
                >
                  <FileText className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <div className="flex flex-col">
                    <span className="font-bold text-blue-700 dark:text-blue-400">Documento Word (.docx)</span>
                    <span className="text-[10px] text-muted-foreground">Reporte directivo integral con 11 modulos</span>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={async () => {
                    const { exportToPDF } = await import('@/lib/financial-export-utils');
                    toast({
                      title: 'Preparando PDF',
                      description: 'Abriendo vista de impresion con el informe de los 11 modulos y dictamen.',
                    });
                    exportToPDF(exportPayload);
                  }}
                  className="flex items-center gap-2.5 py-2.5 px-3 rounded-xl cursor-pointer hover:bg-rose-500/10 font-medium text-xs text-foreground transition-colors"
                >
                  <Printer className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />
                  <div className="flex flex-col">
                    <span className="font-bold text-rose-700 dark:text-rose-400">Imprimir / PDF (.pdf)</span>
                    <span className="text-[10px] text-muted-foreground">Diseno limpio con 11 modulos completos</span>
                  </div>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button asChild variant="outline" className="rounded-xl border-border hover:bg-muted font-semibold text-xs h-10 shadow-xs">
              <Link href={reportId ? `/dashboard/reports?returnReportId=${reportId}` : '/dashboard/reports'}>
                <FileText className="mr-2 h-4 w-4 text-muted-foreground" /> Historial
              </Link>
            </Button>
          </div>
        </header>

        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
          <div>
            <p className="font-semibold">{reportMetadata.empresa || 'Empresa analizada'}</p>
            <p className="text-sm text-muted-foreground">
              {reportMetadata.periodoAnterior || 'Período anterior'} · {reportMetadata.periodoActual || 'Período actual'}
              {reportMetadata.moneda ? ' · ' + reportMetadata.moneda : ''}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">Al solicitar el diagnóstico, se envían a Gemini las cuentas, cifras e indicadores de este reporte.</p>
          </div>
          <Button onClick={runDiagnosis} disabled={diagnosisStatus === 'pending'}>
            {diagnosisStatus === 'pending' ? 'Generando diagnóstico…' : diagnosisStatus === 'error' ? 'Reintentar diagnóstico' : 'Generar diagnóstico con IA'}
          </Button>
        </section>

        {/* Layout en 2 Columnas: Sidebar Lateral Izquierdo + Panel Principal Derecho */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            {/* SIDEBAR LATERAL IZQUIERDO */}
            <aside className="w-full lg:w-72 xl:w-80 shrink-0 lg:sticky lg:top-4">
              <div className="rounded-2xl border border-border/80 bg-card p-3 shadow-xs flex flex-col max-h-[calc(100vh-2rem)]">
                <div className="flex items-center justify-between px-3 py-2 border-b border-border/50 shrink-0 mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Módulos de Análisis
                  </span>
                  <Badge variant="outline" className="text-[10px] font-bold text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-900 bg-blue-50/80 dark:bg-blue-950/40">
                    12 Módulos
                  </Badge>
                </div>

                <div className="overflow-y-auto custom-scrollbar pr-1.5 flex-1 min-h-0">
                  <TabsList className="flex flex-col w-full h-auto bg-transparent p-0 gap-1.5">
                    {/* Módulo Diagnóstico */}
                    <TabsTrigger
                      value="synthesis"
                      className="w-full justify-start text-left p-2.5 rounded-xl data-[state=active]:bg-[#1d4ed8] data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-blue-600/20 data-[state=inactive]:hover:bg-blue-50/60 data-[state=inactive]:text-foreground transition-all flex items-center gap-3 group shadow-none"
                    >
                      <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-600 group-data-[state=active]:bg-white/20 group-data-[state=active]:text-white shrink-0">
                        <Sparkles className="h-4 w-4" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-bold">Diagnóstico</span>
                        <span className="text-[10px] text-muted-foreground group-data-[state=active]:text-blue-100 truncate">
                          Síntesis & Correlación
                        </span>
                      </div>
                    </TabsTrigger>

                    {/* Módulo 1 */}
                    <TabsTrigger
                      value="ratios"
                      className="w-full justify-start text-left p-2.5 rounded-xl data-[state=active]:bg-[#1d4ed8] data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-blue-600/20 data-[state=inactive]:hover:bg-blue-50/60 data-[state=inactive]:text-foreground transition-all flex items-center gap-3 group shadow-none"
                    >
                      <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-600 group-data-[state=active]:bg-white/20 group-data-[state=active]:text-white shrink-0">
                        <Scale className="h-4 w-4" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-bold">1. Razones Financieras</span>
                        <span className="text-[10px] text-muted-foreground group-data-[state=active]:text-blue-100 truncate">
                          Liquidez, Actividad, Deuda, Retorno
                        </span>
                      </div>
                    </TabsTrigger>

                    {/* Módulo 2 */}
                    <TabsTrigger
                      value="verticalHorizontal"
                      className="w-full justify-start text-left p-2.5 rounded-xl data-[state=active]:bg-[#1d4ed8] data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-blue-600/20 data-[state=inactive]:hover:bg-blue-50/60 data-[state=inactive]:text-foreground transition-all flex items-center gap-3 group shadow-none"
                    >
                      <div className="p-1.5 rounded-lg bg-sky-500/10 text-sky-600 group-data-[state=active]:bg-white/20 group-data-[state=active]:text-white shrink-0">
                        <Layers className="h-4 w-4" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-bold">2. Vertical y Horizontal</span>
                        <span className="text-[10px] text-muted-foreground group-data-[state=active]:text-blue-100 truncate">
                          Estructuras & Variaciones
                        </span>
                      </div>
                    </TabsTrigger>

                    {/* Módulo 3 */}
                    <TabsTrigger
                      value="breakEven"
                      className="w-full justify-start text-left p-2.5 rounded-xl data-[state=active]:bg-[#1d4ed8] data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-blue-600/20 data-[state=inactive]:hover:bg-blue-50/60 data-[state=inactive]:text-foreground transition-all flex items-center gap-3 group shadow-none"
                    >
                      <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600 group-data-[state=active]:bg-white/20 group-data-[state=active]:text-white shrink-0">
                        <Gauge className="h-4 w-4" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-bold">3. Punto de Equilibrio</span>
                        <span className="text-[10px] text-muted-foreground group-data-[state=active]:text-blue-100 truncate">
                          Monetario y en Unidades
                        </span>
                      </div>
                    </TabsTrigger>

                    {/* Módulo 4 */}
                    <TabsTrigger
                      value="dupont"
                      className="w-full justify-start text-left p-2.5 rounded-xl data-[state=active]:bg-[#1d4ed8] data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-blue-600/20 data-[state=inactive]:hover:bg-blue-50/60 data-[state=inactive]:text-foreground transition-all flex items-center gap-3 group shadow-none"
                    >
                      <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 group-data-[state=active]:bg-white/20 group-data-[state=active]:text-white shrink-0">
                        <BarChart className="h-4 w-4" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-bold">4. Sistema DuPont</span>
                        <span className="text-[10px] text-muted-foreground group-data-[state=active]:text-blue-100 truncate">
                          Desglose 3 Factores ROE
                        </span>
                      </div>
                    </TabsTrigger>

                    {/* Módulo 5 */}
                    <TabsTrigger
                      value="leverage"
                      className="w-full justify-start text-left p-2.5 rounded-xl data-[state=active]:bg-[#1d4ed8] data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-blue-600/20 data-[state=inactive]:hover:bg-blue-50/60 data-[state=inactive]:text-foreground transition-all flex items-center gap-3 group shadow-none"
                    >
                      <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600 group-data-[state=active]:bg-white/20 group-data-[state=active]:text-white shrink-0">
                        <Sliders className="h-4 w-4" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-bold">5. Apalancamiento</span>
                        <span className="text-[10px] text-muted-foreground group-data-[state=active]:text-blue-100 truncate">
                          Sensibilidad GAO, GAF, GAT
                        </span>
                      </div>
                    </TabsTrigger>

                    {/* Módulo 6 */}
                    <TabsTrigger
                      value="flows"
                      className="w-full justify-start text-left p-2.5 rounded-xl data-[state=active]:bg-[#1d4ed8] data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-blue-600/20 data-[state=inactive]:hover:bg-blue-50/60 data-[state=inactive]:text-foreground transition-all flex items-center gap-3 group shadow-none"
                    >
                      <div className="p-1.5 rounded-lg bg-teal-500/10 text-teal-600 group-data-[state=active]:bg-white/20 group-data-[state=active]:text-white shrink-0">
                        <ArrowRightLeft className="h-4 w-4" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-bold">6. Origen y Aplicación (EAF)</span>
                        <span className="text-[10px] text-muted-foreground group-data-[state=active]:text-blue-100 truncate">
                          Fuentes & Usos de Fondos
                        </span>
                      </div>
                    </TabsTrigger>

                    {/* Módulo 7 */}
                    <TabsTrigger
                      value="efe"
                      className="w-full justify-start text-left p-2.5 rounded-xl data-[state=active]:bg-[#1d4ed8] data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-blue-600/20 data-[state=inactive]:hover:bg-blue-50/60 data-[state=inactive]:text-foreground transition-all flex items-center gap-3 group shadow-none"
                    >
                      <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 group-data-[state=active]:bg-white/20 group-data-[state=active]:text-white shrink-0">
                        <Banknote className="h-4 w-4" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-bold">7. Flujo de Efectivo (EFE)</span>
                        <span className="text-[10px] text-muted-foreground group-data-[state=active]:text-blue-100 truncate">
                          Directo e Indirecto
                        </span>
                      </div>
                    </TabsTrigger>

                    {/* Módulo 8 */}
                    <TabsTrigger
                      value="budget"
                      className="w-full justify-start text-left p-2.5 rounded-xl data-[state=active]:bg-[#1d4ed8] data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-blue-600/20 data-[state=inactive]:hover:bg-blue-50/60 data-[state=inactive]:text-foreground transition-all flex items-center gap-3 group shadow-none"
                    >
                      <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600 group-data-[state=active]:bg-white/20 group-data-[state=active]:text-white shrink-0">
                        <CalendarRange className="h-4 w-4" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-bold">8. Planeación y Presupuestos</span>
                        <span className="text-[10px] text-muted-foreground group-data-[state=active]:text-blue-100 truncate">
                          Ventas, Compras, Caja
                        </span>
                      </div>
                    </TabsTrigger>

                    {/* Módulo 9 */}
                    <TabsTrigger
                      value="proforma"
                      className="w-full justify-start text-left p-2.5 rounded-xl data-[state=active]:bg-[#1d4ed8] data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-blue-600/20 data-[state=inactive]:hover:bg-blue-50/60 data-[state=inactive]:text-foreground transition-all flex items-center gap-3 group shadow-none"
                    >
                      <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-600 group-data-[state=active]:bg-white/20 group-data-[state=active]:text-white shrink-0">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-bold">9. Proforma & Reporte</span>
                        <span className="text-[10px] text-muted-foreground group-data-[state=active]:text-blue-100 truncate">
                          FER, Balance & Resultados
                        </span>
                      </div>
                    </TabsTrigger>

                    {/* Módulo 10 */}
                    <TabsTrigger
                      value="personalBudget"
                      className="w-full justify-start text-left p-2.5 rounded-xl data-[state=active]:bg-[#1d4ed8] data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-blue-600/20 data-[state=inactive]:hover:bg-blue-50/60 data-[state=inactive]:text-foreground transition-all flex items-center gap-3 group shadow-none"
                    >
                      <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 group-data-[state=active]:bg-white/20 group-data-[state=active]:text-white shrink-0">
                        <UserCheck className="h-4 w-4" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-bold">10. Presupuesto Personal</span>
                        <span className="text-[10px] text-muted-foreground group-data-[state=active]:text-blue-100 truncate">
                          Regla 50/30/20
                        </span>
                      </div>
                    </TabsTrigger>

                    {/* Módulo 11 */}
                    <TabsTrigger
                      value="inventory"
                      className="w-full justify-start text-left p-2.5 rounded-xl data-[state=active]:bg-[#1d4ed8] data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-blue-600/20 data-[state=inactive]:hover:bg-blue-50/60 data-[state=inactive]:text-foreground transition-all flex items-center gap-3 group shadow-none"
                    >
                      <div className="p-1.5 rounded-lg bg-orange-500/10 text-orange-600 group-data-[state=active]:bg-white/20 group-data-[state=active]:text-white shrink-0">
                        <Boxes className="h-4 w-4" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-bold">11. Control de Inventarios</span>
                        <span className="text-[10px] text-muted-foreground group-data-[state=active]:text-blue-100 truncate">
                          Kárdex & Stock Mínimo
                        </span>
                      </div>
                    </TabsTrigger>
                  </TabsList>
                </div>
              </div>
            </aside>

            {/* PANEL PRINCIPAL DE CONTENIDO */}
            <div className="flex-1 min-w-0 space-y-6 w-full">
              {/* TAB DIAGNÓSTICO: SÍNTESIS CRUZADA E INTELIGENCIA FINANCIERA */}
              <TabsContent value="synthesis" className="space-y-6 m-0">
                <CrossSynthesisTab
                  crossData={analysisResult?.crossAnalysis || analysisResult?.analysis?.crossAnalysis}
                  formatNumber={formatNumber}
                  onNavigateTab={(tabKey) => setActiveTab(tabKey)}
                />
              </TabsContent>

              {/* TAB 1: RAZONES FINANCIERAS */}
              <TabsContent value="ratios" className="space-y-6 m-0">
                {/* 1. Liquidez y Solvencia Inmediata */}
                <div className="rounded-3xl border border-border/80 bg-card shadow-xs overflow-hidden">
                  <div className="p-6 md:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60">
                    <div className="flex items-center gap-3.5">
                      <div className="p-3 rounded-2xl bg-blue-500/10 text-blue-700 dark:text-blue-400 shrink-0">
                        <Scale className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-lg md:text-xl font-bold tracking-tight text-foreground">
                          1. Análisis de Liquidez y Solvencia Inmediata
                        </h2>
                        <p className="text-xs md:text-sm text-muted-foreground mt-0.5">
                          Capacidad para cubrir compromisos y deudas de corto plazo.
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline" className="text-xs font-semibold px-3 py-1 bg-muted/40 text-muted-foreground border-border/80 self-start sm:self-center">
                      3 Indicadores
                    </Badge>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead className="bg-[#f0f7ff]/70 dark:bg-slate-900/60 border-b border-border/80 text-xs font-bold text-slate-700 dark:text-slate-300">
                        <tr>
                          <th className="py-4 px-6 font-bold w-[28%] min-w-[200px]">Razón Financiera</th>
                          <th className="py-4 px-6 font-bold text-center min-w-[150px] whitespace-nowrap">Período Actual</th>
                          <th className="py-4 px-6 font-bold text-center min-w-[150px] whitespace-nowrap">Período Anterior</th>
                          <th className="py-4 px-6 font-bold w-[45%] min-w-[280px]">Interpretación / Fórmula</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {liquidityRatios.map((r, idx) => (
                          <tr key={idx} className="hover:bg-muted/15 transition-colors">
                            <td className="py-5 px-6 font-bold text-foreground">
                              <div className="flex items-center gap-2.5">
                                <span className="h-2 w-2 rounded-full bg-[#23395d] shrink-0" />
                                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">{r.title}</span>
                              </div>
                            </td>
                            <td className="py-5 px-6 text-center font-extrabold text-slate-900 dark:text-white text-base sm:text-lg tabular-nums whitespace-nowrap">
                              {r.valueActual}
                            </td>
                            <td className="py-5 px-6 text-center font-bold text-slate-600 dark:text-slate-400 text-sm sm:text-base tabular-nums whitespace-nowrap">
                              {r.valueAnterior}
                            </td>
                            <td className="py-5 px-6 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                              {r.description}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {analysisData?.liquidity && (
                    <div className="p-6 md:p-8 bg-slate-50/60 dark:bg-slate-900/40 border-t border-border/60">
                      <StructuredAIInsights
                        title="Evaluación de Liquidez y Solvencia Inmediata"
                        description="Capacidad de pago a corto plazo, capital de trabajo y análisis de fondos ociosos."
                        data={analysisData.liquidity}
                      />
                    </div>
                  )}
                </div>

                {/* 2. Actividad y Eficiencia Operativa */}
                <div className="rounded-3xl border border-border/80 bg-card shadow-xs overflow-hidden">
                  <div className="p-6 md:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60">
                    <div className="flex items-center gap-3.5">
                      <div className="p-3 rounded-2xl bg-sky-500/10 text-sky-700 dark:text-sky-400 shrink-0">
                        <Zap className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-lg md:text-xl font-bold tracking-tight text-foreground">
                          2. Análisis de Actividad y Eficiencia Operativa
                        </h2>
                        <p className="text-xs md:text-sm text-muted-foreground mt-0.5">
                          Eficiencia en el manejo y rotación de inventarios, cobranza y activos totales.
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline" className="text-xs font-semibold px-3 py-1 bg-muted/40 text-muted-foreground border-border/80 self-start sm:self-center">
                      5 Indicadores
                    </Badge>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead className="bg-[#f0f7ff]/70 dark:bg-slate-900/60 border-b border-border/80 text-xs font-bold text-slate-700 dark:text-slate-300">
                        <tr>
                          <th className="py-4 px-6 font-bold w-[28%] min-w-[200px]">Razón Financiera</th>
                          <th className="py-4 px-6 font-bold text-center min-w-[150px] whitespace-nowrap">Período Actual</th>
                          <th className="py-4 px-6 font-bold text-center min-w-[150px] whitespace-nowrap">Período Anterior</th>
                          <th className="py-4 px-6 font-bold w-[45%] min-w-[280px]">Interpretación / Fórmula</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {activityRatios.map((r, idx) => (
                          <tr key={idx} className="hover:bg-muted/15 transition-colors">
                            <td className="py-5 px-6 font-bold text-foreground">
                              <div className="flex items-center gap-2.5">
                                <span className="h-2 w-2 rounded-full bg-[#23395d] shrink-0" />
                                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">{r.title}</span>
                              </div>
                            </td>
                            <td className="py-5 px-6 text-center font-extrabold text-slate-900 dark:text-white text-base sm:text-lg tabular-nums whitespace-nowrap">
                              {r.valueActual}
                            </td>
                            <td className="py-5 px-6 text-center font-bold text-slate-600 dark:text-slate-400 text-sm sm:text-base tabular-nums whitespace-nowrap">
                              {r.valueAnterior}
                            </td>
                            <td className="py-5 px-6 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                              {r.description}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {analysisData?.activity && (
                    <div className="p-6 md:p-8 bg-slate-50/60 dark:bg-slate-900/40 border-t border-border/60">
                      <StructuredAIInsights
                        title="Evaluación de Actividad y Rotación Operativa"
                        description="Desglose por ciclo operativo: días de inventario, velocidad de cobro y productividad de activos."
                        data={analysisData.activity}
                      />
                    </div>
                  )}
                </div>

                {/* 3. Endeudamiento y Solvencia */}
                <div className="rounded-3xl border border-border/80 bg-card shadow-xs overflow-hidden">
                  <div className="p-6 md:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60">
                    <div className="flex items-center gap-3.5">
                      <div className="p-3 rounded-2xl bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 shrink-0">
                        <Landmark className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-lg md:text-xl font-bold tracking-tight text-foreground">
                          3. Análisis de Endeudamiento y Solvencia
                        </h2>
                        <p className="text-xs md:text-sm text-muted-foreground mt-0.5">
                          Estructura de financiamiento con terceros, apalancamiento patrimonial y cobertura de compromisos.
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline" className="text-xs font-semibold px-3 py-1 bg-muted/40 text-muted-foreground border-border/80 self-start sm:self-center">
                      3 Indicadores
                    </Badge>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead className="bg-[#f0f7ff]/70 dark:bg-slate-900/60 border-b border-border/80 text-xs font-bold text-slate-700 dark:text-slate-300">
                        <tr>
                          <th className="py-4 px-6 font-bold w-[28%] min-w-[200px]">Razón Financiera</th>
                          <th className="py-4 px-6 font-bold text-center min-w-[150px] whitespace-nowrap">Período Actual</th>
                          <th className="py-4 px-6 font-bold text-center min-w-[150px] whitespace-nowrap">Período Anterior</th>
                          <th className="py-4 px-6 font-bold w-[45%] min-w-[280px]">Interpretación / Fórmula</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {debtRatios.map((r, idx) => (
                          <tr key={idx} className="hover:bg-muted/15 transition-colors">
                            <td className="py-5 px-6 font-bold text-foreground">
                              <div className="flex items-center gap-2.5">
                                <span className="h-2 w-2 rounded-full bg-[#23395d] shrink-0" />
                                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">{r.title}</span>
                              </div>
                            </td>
                            <td className="py-5 px-6 text-center font-extrabold text-slate-900 dark:text-white text-base sm:text-lg tabular-nums whitespace-nowrap">
                              {r.valueActual}
                            </td>
                            <td className="py-5 px-6 text-center font-bold text-slate-600 dark:text-slate-400 text-sm sm:text-base tabular-nums whitespace-nowrap">
                              {r.valueAnterior}
                            </td>
                            <td className="py-5 px-6 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                              {r.description}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {analysisData?.debt && (
                    <div className="p-6 md:p-8 bg-slate-50/60 dark:bg-slate-900/40 border-t border-border/60">
                      <StructuredAIInsights
                        title="Evaluación de Endeudamiento y Solvencia"
                        description="Riesgo crediticio, proporción de deuda financiera y capacidad de cobertura de intereses."
                        data={analysisData.debt}
                      />
                    </div>
                  )}
                </div>

                {/* 4. Rentabilidad y Retorno */}
                <div className="rounded-3xl border border-border/80 bg-card shadow-xs overflow-hidden">
                  <div className="p-6 md:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60">
                    <div className="flex items-center gap-3.5">
                      <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 shrink-0">
                        <TrendingUp className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-lg md:text-xl font-bold tracking-tight text-foreground">
                          4. Análisis de Rentabilidad
                        </h2>
                        <p className="text-xs md:text-sm text-muted-foreground mt-0.5">
                          Capacidad de generar utilidades sobre ventas, activos (ROA) y patrimonio (ROE).
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline" className="text-xs font-semibold px-3 py-1 bg-muted/40 text-muted-foreground border-border/80 self-start sm:self-center">
                      5 Indicadores
                    </Badge>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead className="bg-[#f0f7ff]/70 dark:bg-slate-900/60 border-b border-border/80 text-xs font-bold text-slate-700 dark:text-slate-300">
                        <tr>
                          <th className="py-4 px-6 font-bold w-[28%] min-w-[200px]">Razón Financiera</th>
                          <th className="py-4 px-6 font-bold text-center min-w-[150px] whitespace-nowrap">Período Actual</th>
                          <th className="py-4 px-6 font-bold text-center min-w-[150px] whitespace-nowrap">Período Anterior</th>
                          <th className="py-4 px-6 font-bold w-[45%] min-w-[280px]">Interpretación / Fórmula</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {profitabilityRatios.map((r, idx) => (
                          <tr key={idx} className="hover:bg-muted/15 transition-colors">
                            <td className="py-5 px-6 font-bold text-foreground">
                              <div className="flex items-center gap-2.5">
                                <span className="h-2 w-2 rounded-full bg-[#23395d] shrink-0" />
                                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">{r.title}</span>
                              </div>
                            </td>
                            <td className="py-5 px-6 text-center font-extrabold text-slate-900 dark:text-white text-base sm:text-lg tabular-nums whitespace-nowrap">
                              {r.valueActual}
                            </td>
                            <td className="py-5 px-6 text-center font-bold text-slate-600 dark:text-slate-400 text-sm sm:text-base tabular-nums whitespace-nowrap">
                              {r.valueAnterior}
                            </td>
                            <td className="py-5 px-6 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                              {r.description}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {analysisData?.profitability && (
                    <div className="p-6 md:p-8 bg-slate-50/60 dark:bg-slate-900/40 border-t border-border/60">
                      <StructuredAIInsights
                        title="Evaluación de Rentabilidad y Márgenes"
                        description="Eficiencia en costos (Margen Bruto/Operativo/Neto) y retorno sobre capital invertido."
                        data={analysisData.profitability}
                      />
                    </div>
                  )}
                </div>
              </TabsContent>

            {/* TAB 2: ANÁLISIS VERTICAL Y HORIZONTAL */}
            <TabsContent value="verticalHorizontal" className="space-y-6 m-0">
              <Card className="rounded-3xl border border-border/80 bg-card shadow-xs overflow-hidden">
                <CardHeader className="p-6 md:p-8 border-b border-border/60">
                  <div className="flex items-center gap-3.5">
                    <div className="p-3 rounded-2xl bg-sky-500/10 text-sky-700 dark:text-sky-400 shrink-0">
                      <Layers className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="text-lg md:text-xl font-bold tracking-tight text-foreground">
                        2. Análisis Vertical y Horizontal
                      </CardTitle>
                      <CardDescription className="text-xs md:text-sm text-muted-foreground mt-0.5">
                        Comparación estructural porcentual (Vertical) y variación nominal y porcentual entre periodos (Horizontal).
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-6 md:p-8 space-y-6">
                  <Tabs defaultValue="vh-balance" className="space-y-4">
                    <TabsList className="grid w-full max-w-md grid-cols-2">
                      <TabsTrigger value="vh-balance">Balance General</TabsTrigger>
                      <TabsTrigger value="vh-income">Estado de Resultados</TabsTrigger>
                    </TabsList>

                    {/* Balance General VH */}
                    <TabsContent value="vh-balance" className="pt-2">
                      <div className="rounded-md border overflow-x-auto">
                        <Table className="w-full text-sm border-collapse">
                          <TableHeader>
                            <TableRow className="bg-muted/80 border-b text-xs">
                              <TableHead className="w-[30%] min-w-[200px] font-bold">
                                Cuenta
                              </TableHead>
                              <TableHead className="text-right font-bold">
                                Período Actual
                              </TableHead>
                              <TableHead className="text-right font-bold">
                                Vert. Act.
                              </TableHead>
                              <TableHead className="text-right font-bold">
                                Período Anterior
                              </TableHead>
                              <TableHead className="text-right font-bold">
                                Vert. Ant.
                              </TableHead>
                              <TableHead className="text-right font-bold">
                                Var. Absoluta
                              </TableHead>
                              <TableHead className="text-right font-bold">
                                Var. Porcentual (%)
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {vhData?.balanceSheet?.map((row: AnalysisRow, idx: number) => {
                              if (row.isHeader) {
                                return (
                                  <TableRow key={`bs-h-${idx}`} className="bg-muted/90 hover:bg-muted/90 border-t-2 border-b">
                                    <TableCell colSpan={7} className="py-2.5 px-4 font-bold text-xs uppercase tracking-wider text-foreground">
                                      {formatAccountName(row.cuenta)}
                                    </TableCell>
                                  </TableRow>
                                );
                              }

                              const isGrandTotal = row.isGrandTotal;
                              const isTotal = row.isTotal;

                              return (
                                <TableRow
                                  key={`bs-${row.cuenta}-${idx}`}
                                  className={`transition-colors ${
                                    isGrandTotal
                                      ? 'bg-primary/10 hover:bg-primary/15 font-extrabold text-base border-t-2 border-b-2 border-primary/40'
                                      : isTotal
                                      ? 'bg-muted/40 hover:bg-muted/50 font-bold border-t border-b'
                                      : 'hover:bg-muted/20'
                                  }`}
                                >
                                  <TableCell className={`${isGrandTotal ? 'font-extrabold text-primary' : isTotal ? 'font-bold' : 'pl-6 font-medium text-foreground/90'}`}>
                                    {formatAccountName(row.cuenta)}
                                  </TableCell>
                                  <TableCell className="text-right font-medium">{formatNumber(row.periodoActual)}</TableCell>
                                  <TableCell className="text-right font-medium">
                                    {formatPercent(row.verticalActual)}
                                  </TableCell>
                                  <TableCell className="text-right text-muted-foreground">{formatNumber(row.periodoAnterior)}</TableCell>
                                  <TableCell className="text-right text-muted-foreground">
                                    {formatPercent(row.verticalAnterior)}
                                  </TableCell>
                                  <TableCell
                                    className={`text-right font-semibold ${
                                      row.variacionAbsoluta !== null && row.variacionAbsoluta > 0
                                        ? 'text-emerald-600'
                                        : row.variacionAbsoluta !== null && row.variacionAbsoluta < 0
                                        ? 'text-red-600'
                                        : ''
                                    }`}
                                  >
                                    {row.variacionAbsoluta !== null
                                      ? `${row.variacionAbsoluta > 0 ? '+' : ''}${formatNumber(row.variacionAbsoluta)}`
                                      : '-'}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    {row.variacionRelativa !== null ? (
                                      <Badge
                                        variant="outline"
                                        className={getHeatmapBadgeClass(row.variacionRelativa)}
                                      >
                                        {formatPercent(row.variacionRelativa, true)}
                                      </Badge>
                                    ) : (
                                      <span className="text-muted-foreground">-</span>
                                    )}
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </div>
                    </TabsContent>

                    {/* Estado de Resultados VH */}
                    <TabsContent value="vh-income" className="pt-2">
                      <div className="rounded-md border overflow-x-auto">
                        <Table className="w-full text-sm border-collapse">
                          <TableHeader>
                            <TableRow className="bg-muted/80 border-b text-xs">
                              <TableHead className="w-[30%] min-w-[200px] font-bold">
                                Cuenta
                              </TableHead>
                              <TableHead className="text-right font-bold">
                                Período Actual
                              </TableHead>
                              <TableHead className="text-right font-bold">
                                Vert. Act.
                              </TableHead>
                              <TableHead className="text-right font-bold">
                                Período Anterior
                              </TableHead>
                              <TableHead className="text-right font-bold">
                                Vert. Ant.
                              </TableHead>
                              <TableHead className="text-right font-bold">
                                Var. Absoluta
                              </TableHead>
                              <TableHead className="text-right font-bold">
                                Var. Porcentual (%)
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {vhData?.incomeStatement?.map((row: AnalysisRow, idx: number) => {
                              if (row.isHeader) {
                                return (
                                  <TableRow key={`is-h-${idx}`} className="bg-muted/90 hover:bg-muted/90 border-t-2 border-b">
                                    <TableCell colSpan={7} className="py-2.5 px-4 font-bold text-xs uppercase tracking-wider text-foreground">
                                      {formatAccountName(row.cuenta)}
                                    </TableCell>
                                  </TableRow>
                                );
                              }

                              const isGrandTotal = row.isGrandTotal;
                              const isTotal = row.isTotal;

                              return (
                                <TableRow
                                  key={`is-${row.cuenta}-${idx}`}
                                  className={`transition-colors ${
                                    isGrandTotal
                                      ? 'bg-primary/10 hover:bg-primary/15 font-extrabold text-base border-t-2 border-b-2 border-primary/40'
                                      : isTotal
                                      ? 'bg-muted/40 hover:bg-muted/50 font-bold border-t border-b'
                                      : 'hover:bg-muted/20'
                                  }`}
                                >
                                  <TableCell className={`${isGrandTotal ? 'font-extrabold text-primary' : isTotal ? 'font-bold' : 'pl-6 font-medium text-foreground/90'}`}>
                                    {formatAccountName(row.cuenta)}
                                  </TableCell>
                                  <TableCell className="text-right font-medium">{formatNumber(row.periodoActual)}</TableCell>
                                  <TableCell className="text-right font-medium">
                                    {formatPercent(row.verticalActual)}
                                  </TableCell>
                                  <TableCell className="text-right text-muted-foreground">{formatNumber(row.periodoAnterior)}</TableCell>
                                  <TableCell className="text-right text-muted-foreground">
                                    {formatPercent(row.verticalAnterior)}
                                  </TableCell>
                                  <TableCell
                                    className={`text-right font-semibold ${
                                      row.variacionAbsoluta !== null && row.variacionAbsoluta > 0
                                        ? 'text-emerald-600'
                                        : row.variacionAbsoluta !== null && row.variacionAbsoluta < 0
                                        ? 'text-red-600'
                                        : ''
                                    }`}
                                  >
                                    {row.variacionAbsoluta !== null
                                      ? `${row.variacionAbsoluta > 0 ? '+' : ''}${formatNumber(row.variacionAbsoluta)}`
                                      : '-'}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    {row.variacionRelativa !== null ? (
                                      <Badge
                                        variant="outline"
                                        className={getHeatmapBadgeClass(row.variacionRelativa)}
                                      >
                                        {formatPercent(row.variacionRelativa, true)}
                                      </Badge>
                                    ) : (
                                      <span className="text-muted-foreground">-</span>
                                    )}
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </div>
                    </TabsContent>
                  </Tabs>

                  {analysisData?.verticalHorizontal && (
                    <StructuredAIInsights
                      title="Evaluación de Estructura y Variaciones Interanuales"
                      description="Concentración patrimonial y fluctuaciones nominales y relativas clave."
                      data={analysisData.verticalHorizontal}
                    />
                  )}

                  {/* Gráfico de Barras Apiladas: Estructura del Balance */}
                  <BalanceStructureChart vhData={vhData} financialData={analysisResult?.financialData} />
                </CardContent>
              </Card>
            </TabsContent>

            {/* TAB 3: PUNTO DE EQUILIBRIO */}
            <TabsContent value="breakEven" className="space-y-6 m-0">
              <Card className="rounded-3xl border border-border/80 bg-card shadow-xs overflow-hidden">
                <CardHeader className="p-6 md:p-8 border-b border-border/60">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="p-3 rounded-2xl bg-amber-500/10 text-amber-700 dark:text-amber-400 shrink-0">
                        <Gauge className="h-5 w-5" />
                      </div>
                      <div>
                        <CardTitle className="text-lg md:text-xl font-bold tracking-tight text-foreground">
                          3. Análisis de Punto de Equilibrio (Break-Even)
                        </CardTitle>
                        <CardDescription className="text-xs md:text-sm text-muted-foreground mt-0.5">
                          Nivel mínimo de ventas necesario para cubrir la totalidad de costos fijos y variables sin pérdidas.
                        </CardDescription>
                      </div>
                    </div>

                    {/* Selector de Modo de Visualización */}
                    <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
                      <div className="flex items-center bg-muted/60 p-1 rounded-xl border border-border/80">
                        <Button
                          type="button"
                          size="sm"
                          variant={breakEvenViewMode === 'money' ? 'default' : 'ghost'}
                          className="h-8 px-3 text-xs font-semibold rounded-lg"
                          onClick={() => setBreakEvenViewMode('money')}
                        >
                          <Banknote className="mr-1.5 h-3.5 w-3.5" /> En Dinero ($)
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={breakEvenViewMode === 'units' ? 'default' : 'ghost'}
                          className={`h-8 px-3 text-xs font-semibold rounded-lg transition-all ${
                            !hasUnitPrice ? 'opacity-50 cursor-not-allowed text-muted-foreground' : ''
                          }`}
                          disabled={!hasUnitPrice}
                          onClick={() => hasUnitPrice && setBreakEvenViewMode('units')}
                          title={!hasUnitPrice ? 'Se requiere precio unitario (PVU)' : 'Punto de equilibrio en unidades físicas'}
                        >
                          <Package className="mr-1.5 h-3.5 w-3.5" /> En Unidades (u)
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={breakEvenViewMode === 'both' ? 'default' : 'ghost'}
                          className={`h-8 px-3 text-xs font-semibold rounded-lg transition-all ${
                            !hasUnitPrice ? 'opacity-50 cursor-not-allowed text-muted-foreground' : ''
                          }`}
                          disabled={!hasUnitPrice}
                          onClick={() => hasUnitPrice && setBreakEvenViewMode('both')}
                          title={!hasUnitPrice ? 'Se requiere precio unitario (PVU)' : 'Punto de equilibrio monetario y en unidades'}
                        >
                          <Sliders className="mr-1.5 h-3.5 w-3.5" /> Combinado ($ + u)
                        </Button>
                      </div>

                      {!hasUnitPrice && (
                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-400 text-xs font-semibold whitespace-nowrap shrink-0 shadow-xs">
                          <Info className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                          <span>Se requiere precio</span>
                        </div>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Panel de Configuración de Precio de Venta Unitario (PVU) */}
                  <div className="p-4 sm:p-5 rounded-2xl border border-blue-100 dark:border-blue-900/40 bg-blue-50/40 dark:bg-blue-950/20 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Calculator className="h-4 w-4 text-primary" />
                        <span className="text-sm font-bold text-foreground">Definir Precio de Venta Unitario (PVU)</span>
                        {!hasUnitPrice ? (
                          <Badge variant="outline" className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 border-amber-500/30 bg-amber-500/10 whitespace-nowrap py-0.5 px-2.5 rounded-lg">
                            Se requiere precio para unidades
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10 whitespace-nowrap py-0.5 px-2.5 rounded-lg">
                            Precio Configurado
                          </Badge>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground">
                        Calcula automáticamente unidades mínimas, MCU y volumen físico.
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-muted-foreground flex items-center justify-between">
                          <span>Precio Unitario - Periodo Actual ($)</span>
                          {unitPriceActual && (
                            <span className="text-[11px] text-primary font-bold">
                              $ {parseFloat(unitPriceActual.replace(',', '.') || '0').toLocaleString('es-ES', { minimumFractionDigits: 2 })}
                            </span>
                          )}
                        </label>
                        <Input
                          type="number"
                          step="any"
                          min="0.01"
                          placeholder="Ej. 1250.00"
                          value={unitPriceActual}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setUnitPriceActual(e.target.value)}
                          className="h-9 bg-background font-medium"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-muted-foreground flex items-center justify-between">
                          <span>Precio Unitario - Periodo Anterior ($)</span>
                          {unitPriceAnterior && (
                            <span className="text-[11px] text-muted-foreground font-bold">
                              $ {parseFloat(unitPriceAnterior.replace(',', '.') || '0').toLocaleString('es-ES', { minimumFractionDigits: 2 })}
                            </span>
                          )}
                        </label>
                        <Input
                          type="number"
                          step="any"
                          min="0.01"
                          placeholder="Ej. 1100.00 (opcional)"
                          value={unitPriceAnterior}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setUnitPriceAnterior(e.target.value)}
                          className="h-9 bg-background font-medium"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Grid de 4 Métricas Comparativas (Actual vs Anterior sin solapamientos) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    {/* Tarjeta 1: Punto de Equilibrio */}
                    <div className="p-4 sm:p-5 rounded-2xl border border-border/80 bg-card shadow-xs flex flex-col justify-between space-y-3 min-w-0 overflow-hidden">
                      <div className="flex items-start justify-between gap-2 pb-2 border-b border-border/60 min-h-[44px]">
                        <span className="text-xs sm:text-sm font-bold text-foreground leading-tight">
                          {breakEvenViewMode === 'units' ? 'Punto de Equilibrio (u)' : breakEvenViewMode === 'both' ? 'Punto de Equilibrio' : 'Punto de Equilibrio ($)'}
                        </span>
                        <Badge variant="outline" className="text-[10px] font-semibold bg-blue-50/80 text-blue-700 border-blue-200/80 dark:bg-blue-950/40 dark:text-blue-300 shrink-0 whitespace-nowrap">
                          {breakEvenViewMode === 'units' ? 'Unidades Mínimas' : 'Ventas Mínimas'}
                        </Badge>
                      </div>
                      <div className="space-y-2 min-w-0">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-0.5">Periodo Actual</span>
                          <div className="text-lg sm:text-xl xl:text-2xl font-black text-primary tabular-nums tracking-tight whitespace-nowrap min-w-0 truncate" title={breakEvenViewMode === 'money' && beData?.periodoActual?.puntoEquilibrioVentas !== null ? `$${formatNumber(beData?.periodoActual?.puntoEquilibrioVentas)}` : undefined}>
                            {breakEvenViewMode === 'money' && (beData?.periodoActual?.puntoEquilibrioVentas !== null ? `$${formatNumber(beData?.periodoActual?.puntoEquilibrioVentas)}` : '-')}
                            {breakEvenViewMode === 'units' && (breakEvenUnits?.periodoActual?.peUnidades !== null ? `${formatUnits(breakEvenUnits?.periodoActual?.peUnidades)} u` : (unitPriceActual ? '-' : 'Definir PVU'))}
                            {breakEvenViewMode === 'both' && (
                              <div>
                                <div>{beData?.periodoActual?.puntoEquilibrioVentas !== null ? `$${formatNumber(beData?.periodoActual?.puntoEquilibrioVentas)}` : '-'}</div>
                                <div className="text-xs font-bold text-muted-foreground mt-0.5">
                                  {breakEvenUnits?.periodoActual?.peUnidades !== null ? `${formatUnits(breakEvenUnits?.periodoActual?.peUnidades)} u` : ''}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
                          <span className="font-medium">Anterior:</span>
                          <span className="font-semibold text-foreground/80 tabular-nums whitespace-nowrap">
                            {breakEvenViewMode === 'money' && (beData?.periodoAnterior?.puntoEquilibrioVentas !== null ? `$${formatNumber(beData?.periodoAnterior?.puntoEquilibrioVentas)}` : '-')}
                            {breakEvenViewMode === 'units' && (breakEvenUnits?.periodoAnterior?.peUnidades !== null ? `${formatUnits(breakEvenUnits?.periodoAnterior?.peUnidades)} u` : '-')}
                            {breakEvenViewMode === 'both' && (beData?.periodoAnterior?.puntoEquilibrioVentas !== null ? `$${formatNumber(beData?.periodoAnterior?.puntoEquilibrioVentas)}` : '-')}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Tarjeta 2: Margen de Seguridad */}
                    <div className="p-4 sm:p-5 rounded-2xl border border-border/80 bg-card shadow-xs flex flex-col justify-between space-y-3 min-w-0 overflow-hidden">
                      <div className="flex items-start justify-between gap-2 pb-2 border-b border-border/60 min-h-[44px]">
                        <span className="text-xs sm:text-sm font-bold text-foreground leading-tight">
                          {breakEvenViewMode === 'units' ? 'Margen Seguridad (u)' : breakEvenViewMode === 'both' ? 'Margen de Seguridad' : 'Margen de Seguridad ($)'}
                        </span>
                        <Badge variant="outline" className="text-[10px] font-semibold bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 shrink-0 whitespace-nowrap">
                          {breakEvenViewMode === 'units' ? 'Colchón (u)' : 'Colchón ($)'}
                        </Badge>
                      </div>
                      <div className="space-y-2 min-w-0">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-0.5">Periodo Actual</span>
                          <div className="text-lg sm:text-xl xl:text-2xl font-black text-foreground tabular-nums tracking-tight whitespace-nowrap min-w-0 truncate" title={breakEvenViewMode === 'money' && beData?.periodoActual?.margenSeguridadMonto !== null ? `$${formatNumber(beData?.periodoActual?.margenSeguridadMonto)}` : undefined}>
                            {breakEvenViewMode === 'money' && (beData?.periodoActual?.margenSeguridadMonto !== null ? `$${formatNumber(beData?.periodoActual?.margenSeguridadMonto)}` : '-')}
                            {breakEvenViewMode === 'units' && (breakEvenUnits?.periodoActual?.margenSeguridadUnidades !== null ? `${formatUnits(breakEvenUnits?.periodoActual?.margenSeguridadUnidades)} u` : '-')}
                            {breakEvenViewMode === 'both' && (
                              <div>
                                <div>{beData?.periodoActual?.margenSeguridadMonto !== null ? `$${formatNumber(beData?.periodoActual?.margenSeguridadMonto)}` : '-'}</div>
                                <div className="text-xs font-bold text-muted-foreground mt-0.5">
                                  {breakEvenUnits?.periodoActual?.margenSeguridadUnidades !== null ? `${formatUnits(breakEvenUnits?.periodoActual?.margenSeguridadUnidades)} u` : ''}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
                          <span className="font-medium">Anterior:</span>
                          <span className="font-semibold text-foreground/80 tabular-nums whitespace-nowrap">
                            {breakEvenViewMode === 'money' && (beData?.periodoAnterior?.margenSeguridadMonto !== null ? `$${formatNumber(beData?.periodoAnterior?.margenSeguridadMonto)}` : '-')}
                            {breakEvenViewMode === 'units' && (breakEvenUnits?.periodoAnterior?.margenSeguridadUnidades !== null ? `${formatUnits(breakEvenUnits?.periodoAnterior?.margenSeguridadUnidades)} u` : '-')}
                            {breakEvenViewMode === 'both' && (beData?.periodoAnterior?.margenSeguridadMonto !== null ? `$${formatNumber(beData?.periodoAnterior?.margenSeguridadMonto)}` : '-')}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Tarjeta 3: Margen de Contribución */}
                    <div className="p-4 sm:p-5 rounded-2xl border border-border/80 bg-card shadow-xs flex flex-col justify-between space-y-3 min-w-0 overflow-hidden">
                      <div className="flex items-start justify-between gap-2 pb-2 border-b border-border/60 min-h-[44px]">
                        <span className="text-xs sm:text-sm font-bold text-foreground leading-tight">
                          {breakEvenViewMode === 'units' ? 'Margen Contrib. Unitario (MCU)' : breakEvenViewMode === 'both' ? 'Margen Contribución' : 'Margen Contribución ($)'}
                        </span>
                        <Badge variant="outline" className="text-[10px] font-semibold bg-emerald-50/80 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 shrink-0 whitespace-nowrap">
                          {breakEvenViewMode === 'units' ? 'PVU - CVU' : 'Ventas - C.V.'}
                        </Badge>
                      </div>
                      <div className="space-y-2 min-w-0">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-0.5">Periodo Actual</span>
                          <div className="text-lg sm:text-xl xl:text-2xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums tracking-tight whitespace-nowrap min-w-0 truncate" title={breakEvenViewMode === 'money' && beData?.periodoActual?.margenContribucion !== null ? `$${formatNumber(beData?.periodoActual?.margenContribucion)}` : undefined}>
                            {breakEvenViewMode === 'money' && (beData?.periodoActual?.margenContribucion !== null ? `$${formatNumber(beData?.periodoActual?.margenContribucion)}` : '-')}
                            {breakEvenViewMode === 'units' && (breakEvenUnits?.periodoActual?.margenContribucionUnitario !== null ? `$${formatNumber(breakEvenUnits?.periodoActual?.margenContribucionUnitario)}` : '-')}
                            {breakEvenViewMode === 'both' && (
                              <div>
                                <div>{beData?.periodoActual?.margenContribucion !== null ? `$${formatNumber(beData?.periodoActual?.margenContribucion)}` : '-'}</div>
                                <div className="text-xs font-bold text-muted-foreground mt-0.5">
                                  MCU: {breakEvenUnits?.periodoActual?.margenContribucionUnitario !== null ? `$${formatNumber(breakEvenUnits?.periodoActual?.margenContribucionUnitario)}` : '-'}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
                          <span className="font-medium">Anterior:</span>
                          <span className="font-semibold text-foreground/80 tabular-nums whitespace-nowrap">
                            {breakEvenViewMode === 'money' && (beData?.periodoAnterior?.margenContribucion !== null ? `$${formatNumber(beData?.periodoAnterior?.margenContribucion)}` : '-')}
                            {breakEvenViewMode === 'units' && (breakEvenUnits?.periodoAnterior?.margenContribucionUnitario !== null ? `$${formatNumber(breakEvenUnits?.periodoAnterior?.margenContribucionUnitario)}` : '-')}
                            {breakEvenViewMode === 'both' && (beData?.periodoAnterior?.margenContribucion !== null ? `$${formatNumber(beData?.periodoAnterior?.margenContribucion)}` : '-')}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Tarjeta 4: Razón Contribución / Ventas Físicas */}
                    <div className="p-4 sm:p-5 rounded-2xl border border-border/80 bg-card shadow-xs flex flex-col justify-between space-y-3 min-w-0 overflow-hidden">
                      <div className="flex items-start justify-between gap-2 pb-2 border-b border-border/60 min-h-[44px]">
                        <span className="text-xs sm:text-sm font-bold text-foreground leading-tight">
                          {breakEvenViewMode === 'units' ? 'Ventas Totales (u)' : breakEvenViewMode === 'both' ? 'Razón MC / Ventas (u)' : 'Razón Contribución (%)'}
                        </span>
                        <Badge variant="outline" className="text-[10px] font-semibold bg-purple-50/80 text-purple-700 border-purple-200/80 dark:bg-purple-950/40 dark:text-purple-300 shrink-0 whitespace-nowrap">
                          {breakEvenViewMode === 'units' ? 'Volumen Físico' : 'MC / Ventas'}
                        </Badge>
                      </div>
                      <div className="space-y-2 min-w-0">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-0.5">Periodo Actual</span>
                          <div className="text-lg sm:text-xl xl:text-2xl font-black text-foreground tabular-nums tracking-tight whitespace-nowrap min-w-0 truncate">
                            {breakEvenViewMode === 'money' && (formatPercent((beData?.periodoActual?.razonMargenContribucion ?? null) !== null ? (beData?.periodoActual?.razonMargenContribucion * 100) : null))}
                            {breakEvenViewMode === 'units' && (breakEvenUnits?.periodoActual?.ventasUnidades !== null ? formatUnits(breakEvenUnits?.periodoActual?.ventasUnidades) : '-')}
                            {breakEvenViewMode === 'both' && (
                              <div>
                                <div>{formatPercent((beData?.periodoActual?.razonMargenContribucion ?? null) !== null ? (beData?.periodoActual?.razonMargenContribucion * 100) : null)}</div>
                                <div className="text-xs font-bold text-muted-foreground mt-0.5">
                                  Vol: {breakEvenUnits?.periodoActual?.ventasUnidades !== null ? formatUnits(breakEvenUnits?.periodoActual?.ventasUnidades) : '-'}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
                          <span className="font-medium">Anterior:</span>
                          <span className="font-semibold text-foreground/80 tabular-nums whitespace-nowrap">
                            {breakEvenViewMode === 'money' && (formatPercent((beData?.periodoAnterior?.razonMargenContribucion ?? null) !== null ? (beData?.periodoAnterior?.razonMargenContribucion * 100) : null))}
                            {breakEvenViewMode === 'units' && (breakEvenUnits?.periodoAnterior?.ventasUnidades !== null ? formatUnits(breakEvenUnits?.periodoAnterior?.ventasUnidades) : '-')}
                            {breakEvenViewMode === 'both' && (formatPercent((beData?.periodoAnterior?.razonMargenContribucion ?? null) !== null ? (beData?.periodoAnterior?.razonMargenContribucion * 100) : null))}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Tabla de Estructura de Costos Base */}
                  <div className="rounded-xl border overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/70">
                          <TableHead className="font-bold">Componente Financiero de Costos</TableHead>
                          <TableHead className="text-right font-bold">Periodo Anterior ($)</TableHead>
                          <TableHead className="text-right font-bold">Periodo Actual ($)</TableHead>
                          <TableHead className="text-right font-bold">Variación ($)</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <TableRow>
                          <TableCell className="font-medium">Ventas Netas Totales</TableCell>
                          <TableCell className="text-right text-muted-foreground">{formatNumber(beData?.periodoAnterior?.ventas)}</TableCell>
                          <TableCell className="text-right font-semibold">{formatNumber(beData?.periodoActual?.ventas)}</TableCell>
                          <TableCell className="text-right font-semibold">
                            {beData?.periodoActual?.ventas !== null && beData?.periodoAnterior?.ventas !== null
                              ? `${beData.periodoActual.ventas - beData.periodoAnterior.ventas > 0 ? '+' : ''}${formatNumber(beData.periodoActual.ventas - beData.periodoAnterior.ventas)}`
                              : '-'}
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell className="font-medium text-red-600">Costos Variables (Costo de Ventas)</TableCell>
                          <TableCell className="text-right text-muted-foreground">{formatNumber(beData?.periodoAnterior?.costosVariables)}</TableCell>
                          <TableCell className="text-right font-semibold text-red-600">{formatNumber(beData?.periodoActual?.costosVariables)}</TableCell>
                          <TableCell className="text-right">
                            {beData?.periodoActual?.costosVariables !== null && beData?.periodoAnterior?.costosVariables !== null
                              ? `${beData.periodoActual.costosVariables - beData.periodoAnterior.costosVariables > 0 ? '+' : ''}${formatNumber(beData.periodoActual.costosVariables - beData.periodoAnterior.costosVariables)}`
                              : '-'}
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell className="font-medium text-orange-600">Costos y Gastos Fijos (Operación)</TableCell>
                          <TableCell className="text-right text-muted-foreground">{formatNumber(beData?.periodoAnterior?.costosFijos)}</TableCell>
                          <TableCell className="text-right font-semibold text-orange-600">{formatNumber(beData?.periodoActual?.costosFijos)}</TableCell>
                          <TableCell className="text-right">
                            {beData?.periodoActual?.costosFijos !== null && beData?.periodoAnterior?.costosFijos !== null
                              ? `${beData.periodoActual.costosFijos - beData.periodoAnterior.costosFijos > 0 ? '+' : ''}${formatNumber(beData.periodoActual.costosFijos - beData.periodoAnterior.costosFijos)}`
                              : '-'}
                          </TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>

                  {/* Tabla de Métricas Unitarias (cuando se ha definido PVU) */}
                  {(unitPriceActual || unitPriceAnterior || breakEvenViewMode !== 'money') && (
                    <div className="rounded-xl border overflow-x-auto bg-muted/10">
                      <div className="px-4 py-3 border-b bg-muted/40 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Package className="h-4 w-4 text-primary" />
                          <span className="text-sm font-semibold text-foreground">Desglose Unitario y Físico (Unit Economics)</span>
                        </div>
                        <Badge variant="outline">Unidades y Precios</Badge>
                      </div>
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/30">
                            <TableHead className="font-bold">Métrica Unitaria</TableHead>
                            <TableHead className="text-right font-bold">Periodo Anterior</TableHead>
                            <TableHead className="text-right font-bold">Periodo Actual</TableHead>
                            <TableHead className="text-right font-bold">Variación</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          <TableRow>
                            <TableCell className="font-medium">Precio de Venta Unitario (PVU)</TableCell>
                            <TableCell className="text-right text-muted-foreground whitespace-nowrap">
                              {breakEvenUnits?.periodoAnterior?.pvu ? `$${formatNumber(breakEvenUnits.periodoAnterior.pvu)}` : '-'}
                            </TableCell>
                            <TableCell className="text-right font-semibold text-primary whitespace-nowrap">
                              {breakEvenUnits?.periodoActual?.pvu ? `$${formatNumber(breakEvenUnits.periodoActual.pvu)}` : '-'}
                            </TableCell>
                            <TableCell className="text-right whitespace-nowrap">
                              {breakEvenUnits?.periodoActual?.pvu && breakEvenUnits?.periodoAnterior?.pvu
                                ? `${breakEvenUnits.periodoActual.pvu - breakEvenUnits.periodoAnterior.pvu > 0 ? '+' : ''}$${formatNumber(breakEvenUnits.periodoActual.pvu - breakEvenUnits.periodoAnterior.pvu)}`
                                : '-'}
                            </TableCell>
                          </TableRow>
                          <TableRow>
                            <TableCell className="font-medium text-red-600">Costo Variable Unitario (CVU)</TableCell>
                            <TableCell className="text-right text-muted-foreground whitespace-nowrap">
                              {breakEvenUnits?.periodoAnterior?.costoVariableUnitario ? `$${formatNumber(breakEvenUnits.periodoAnterior.costoVariableUnitario)}` : '-'}
                            </TableCell>
                            <TableCell className="text-right font-semibold text-red-600 whitespace-nowrap">
                              {breakEvenUnits?.periodoActual?.costoVariableUnitario ? `$${formatNumber(breakEvenUnits.periodoActual.costoVariableUnitario)}` : '-'}
                            </TableCell>
                            <TableCell className="text-right whitespace-nowrap">
                              {breakEvenUnits?.periodoActual?.costoVariableUnitario && breakEvenUnits?.periodoAnterior?.costoVariableUnitario
                                ? `${breakEvenUnits.periodoActual.costoVariableUnitario - breakEvenUnits.periodoAnterior.costoVariableUnitario > 0 ? '+' : ''}$${formatNumber(breakEvenUnits.periodoActual.costoVariableUnitario - breakEvenUnits.periodoAnterior.costoVariableUnitario)}`
                                : '-'}
                            </TableCell>
                          </TableRow>
                          <TableRow>
                            <TableCell className="font-medium text-emerald-600 dark:text-emerald-400">Margen de Contribución Unitario (MCU = PVU - CVU)</TableCell>
                            <TableCell className="text-right text-muted-foreground whitespace-nowrap">
                              {breakEvenUnits?.periodoAnterior?.margenContribucionUnitario ? `$${formatNumber(breakEvenUnits.periodoAnterior.margenContribucionUnitario)}` : '-'}
                            </TableCell>
                            <TableCell className="text-right font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                              {breakEvenUnits?.periodoActual?.margenContribucionUnitario ? `$${formatNumber(breakEvenUnits.periodoActual.margenContribucionUnitario)}` : '-'}
                            </TableCell>
                            <TableCell className="text-right whitespace-nowrap">
                              {breakEvenUnits?.periodoActual?.margenContribucionUnitario && breakEvenUnits?.periodoAnterior?.margenContribucionUnitario
                                ? `${breakEvenUnits.periodoActual.margenContribucionUnitario - breakEvenUnits.periodoAnterior.margenContribucionUnitario > 0 ? '+' : ''}$${formatNumber(breakEvenUnits.periodoActual.margenContribucionUnitario - breakEvenUnits.periodoAnterior.margenContribucionUnitario)}`
                                : '-'}
                            </TableCell>
                          </TableRow>
                          <TableRow>
                            <TableCell className="font-medium">Ventas Totales en Unidades (Físicas)</TableCell>
                            <TableCell className="text-right text-muted-foreground">
                              {formatUnits(breakEvenUnits?.periodoAnterior?.ventasUnidades)}
                            </TableCell>
                            <TableCell className="text-right font-semibold">
                              {formatUnits(breakEvenUnits?.periodoActual?.ventasUnidades)}
                            </TableCell>
                            <TableCell className="text-right">
                              {breakEvenUnits?.periodoActual?.ventasUnidades && breakEvenUnits?.periodoAnterior?.ventasUnidades
                                ? `${breakEvenUnits.periodoActual.ventasUnidades - breakEvenUnits.periodoAnterior.ventasUnidades > 0 ? '+' : ''}${formatUnits(breakEvenUnits.periodoActual.ventasUnidades - breakEvenUnits.periodoAnterior.ventasUnidades)}`
                                : '-'}
                            </TableCell>
                          </TableRow>
                          <TableRow className="bg-primary/5">
                            <TableCell className="font-bold text-primary">Punto de Equilibrio en Unidades (PE Físico)</TableCell>
                            <TableCell className="text-right text-muted-foreground font-semibold">
                              {formatUnits(breakEvenUnits?.periodoAnterior?.peUnidades)}
                            </TableCell>
                            <TableCell className="text-right font-bold text-primary">
                              {formatUnits(breakEvenUnits?.periodoActual?.peUnidades)}
                            </TableCell>
                            <TableCell className="text-right font-semibold">
                              {breakEvenUnits?.periodoActual?.peUnidades && breakEvenUnits?.periodoAnterior?.peUnidades
                                ? `${breakEvenUnits.periodoActual.peUnidades - breakEvenUnits.periodoAnterior.peUnidades > 0 ? '+' : ''}${formatUnits(breakEvenUnits.periodoActual.peUnidades - breakEvenUnits.periodoAnterior.peUnidades)}`
                                : '-'}
                            </TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </div>
                  )}

                  {analysisData?.breakEven && (
                    <StructuredAIInsights
                      title="Evaluación de Punto de Equilibrio y Margen de Seguridad"
                      description="Sensibilidad operativa, colchón de absorción de caídas de ventas y fijación estratégica de precios."
                      data={analysisData.breakEven}
                    />
                  )}

                  {/* SECCIÓN DE LA GRÁFICA: Tarjetas Arriba, Gráfica en Medio, Zonas Abajo */}
                  {(() => {
                    const currentBe = breakEvenPeriod === 'actual' ? beData?.periodoActual : beData?.periodoAnterior;
                    const currentUnits = breakEvenPeriod === 'actual' ? breakEvenUnits?.periodoActual : breakEvenUnits?.periodoAnterior;
                    const currentUnitPrice = breakEvenPeriod === 'actual' ? unitPriceActual : unitPriceAnterior;

                    const ventas = currentBe?.ventas ?? 0;
                    const peVentas = currentBe?.puntoEquilibrioVentas ?? 0;
                    const msMonto = currentBe?.margenSeguridadMonto ?? (ventas > 0 ? (ventas - peVentas) : null);
                    const msPct = ventas > 0 && msMonto !== null ? (msMonto / ventas) * 100 : (currentBe?.margenSeguridadPorcentaje ?? 0);
                    const razonMargenContrib = currentBe?.razonMargenContribucion ?? (ventas > 0 && currentBe?.margenContribucion !== null ? (currentBe?.margenContribucion ?? 0) / ventas : 0);
                    const utilidadPorDolar = razonMargenContrib > 0 ? razonMargenContrib.toFixed(2) : '0.40';
                    const gaugeAngle = (Math.min(Math.max(msPct, 0), 100) / 100) * 180 - 90;

                    return (
                      <div className="space-y-5 pt-2">
                        {/* ARRIBA DE LA GRÁFICA: 3 Tarjetas de Resumen Ejecutivo */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {/* Tarjeta 1: Punto de Equilibrio */}
                          <div className="p-5 rounded-2xl border border-border/80 bg-card shadow-xs flex flex-col justify-between min-h-[120px]">
                            <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center justify-between">
                              <span>{breakEvenViewMode === 'units' ? 'PUNTO DE EQUILIBRIO (u)' : breakEvenViewMode === 'both' ? 'PUNTO DE EQUILIBRIO ($ + u)' : 'PUNTO DE EQUILIBRIO ($)'}</span>
                              <span className="text-[10px] lowercase font-medium text-muted-foreground">({breakEvenPeriod === 'actual' ? 'periodo actual' : 'periodo anterior'})</span>
                            </div>
                            <div className="text-xl sm:text-2xl lg:text-3xl font-black text-[#1e3a8a] dark:text-blue-400 tabular-nums tracking-tight my-1 whitespace-nowrap min-w-0">
                              {breakEvenViewMode === 'money' && (currentBe?.puntoEquilibrioVentas !== null && currentBe?.puntoEquilibrioVentas !== undefined ? `$${formatNumber(currentBe?.puntoEquilibrioVentas)}` : '-')}
                              {breakEvenViewMode === 'units' && (currentUnits?.peUnidades !== null && currentUnits?.peUnidades !== undefined ? `${formatUnits(currentUnits?.peUnidades)} u` : (currentUnitPrice ? '-' : 'Definir PVU'))}
                              {breakEvenViewMode === 'both' && (
                                <div>
                                  <div>{currentBe?.puntoEquilibrioVentas !== null && currentBe?.puntoEquilibrioVentas !== undefined ? `$${formatNumber(currentBe?.puntoEquilibrioVentas)}` : '-'}</div>
                                  <div className="text-sm font-bold text-muted-foreground mt-0.5">
                                    {currentUnits?.peUnidades !== null && currentUnits?.peUnidades !== undefined ? `${formatUnits(currentUnits?.peUnidades)} u` : ''}
                                  </div>
                                </div>
                              )}
                            </div>
                            <div className="text-xs text-muted-foreground font-medium">
                              {breakEvenViewMode === 'units' ? 'Unidades mínimas sin pérdida' : 'Ventas mínimas sin pérdida'}
                            </div>
                          </div>

                          {/* Tarjeta 2: Margen de Seguridad con Tacómetro / Gauge */}
                          <div className="p-5 rounded-2xl border border-border/80 bg-card shadow-xs flex flex-col justify-between min-h-[120px]">
                            <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center justify-between">
                              <span>MARGEN DE SEGURIDAD</span>
                              <span className="text-[10px] lowercase font-medium text-muted-foreground">({breakEvenPeriod === 'actual' ? 'periodo actual' : 'periodo anterior'})</span>
                            </div>
                            <div className="flex items-center justify-between gap-3 my-1">
                              <div>
                                <div className="text-2xl sm:text-3xl font-black text-foreground tabular-nums tracking-tight">
                                  {formatPercent(msPct)}
                                </div>
                                <div className="text-xs text-muted-foreground font-medium mt-1 whitespace-nowrap">
                                  {msMonto !== null ? `$${formatNumber(msMonto)} sobre PE` : '-'}
                                </div>
                              </div>
                              <div className="relative w-16 h-10 flex items-end justify-center shrink-0">
                                <svg viewBox="0 0 100 55" className="w-full h-full overflow-visible">
                                  <path
                                    d="M 10 50 A 40 40 0 0 1 90 50"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="10"
                                    strokeLinecap="round"
                                    className="text-slate-200 dark:text-slate-800"
                                  />
                                  <path
                                    d="M 10 50 A 40 40 0 0 1 90 50"
                                    fill="none"
                                    stroke="#ea580c"
                                    strokeWidth="10"
                                    strokeLinecap="round"
                                    strokeDasharray="125.6"
                                    strokeDashoffset={125.6 * (1 - Math.min(Math.max(msPct, 0), 100) / 100)}
                                  />
                                  <circle cx="50" cy="50" r="4.5" fill="#1e293b" className="dark:fill-slate-200" />
                                  <g transform={`rotate(${gaugeAngle} 50 50)`}>
                                    <line x1="50" y1="50" x2="50" y2="17" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" className="dark:stroke-slate-200" />
                                  </g>
                                </svg>
                              </div>
                            </div>
                          </div>

                          {/* Tarjeta 3: Costos Fijos Totales */}
                          <div className="p-5 rounded-2xl border border-border/80 bg-card shadow-xs flex flex-col justify-between min-h-[120px]">
                            <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center justify-between">
                              <span>COSTOS FIJOS TOTALES</span>
                              <span className="text-[10px] lowercase font-medium text-muted-foreground">({breakEvenPeriod === 'actual' ? 'periodo actual' : 'periodo anterior'})</span>
                            </div>
                            <div className="flex items-center gap-2.5 text-2xl sm:text-3xl font-black text-foreground tabular-nums tracking-tight my-1">
                              <svg className="h-7 w-7 text-slate-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <ellipse cx="12" cy="5" rx="9" ry="3" />
                                <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
                                <path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3" />
                              </svg>
                              <span className="whitespace-nowrap">
                                {currentBe?.costosFijos !== null && currentBe?.costosFijos !== undefined ? `$${formatNumber(currentBe?.costosFijos)}` : '-'}
                              </span>
                            </div>
                            <div className="text-xs text-muted-foreground font-medium">
                              Gastos de Operación
                            </div>
                          </div>
                        </div>

                        {/* EN MEDIO: Gráfico Clásico de Punto de Equilibrio */}
                        <BreakEvenChart
                          breakEvenData={beData}
                          breakEvenUnits={breakEvenUnits}
                          selectedPeriod={breakEvenPeriod}
                          onPeriodChange={setBreakEvenPeriod}
                        />

                        {/* DEBAJO DE LA GRÁFICA: 2 Banners de Zonas (Ganancia y Pérdida) */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Zona de Ganancia */}
                          <div className="p-4 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/25 border border-emerald-200/80 dark:border-emerald-800/40 text-emerald-950 dark:text-emerald-200 space-y-1">
                            <div className="flex items-center gap-2 font-bold text-sm text-emerald-900 dark:text-emerald-300">
                              <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              <span>Zona de Ganancia (Ventas &gt; PE)</span>
                            </div>
                            <p className="text-xs sm:text-sm text-emerald-800 dark:text-emerald-300/90 leading-relaxed">
                              Al superar ventas de <strong>$ {formatNumber(currentBe?.puntoEquilibrioVentas)}</strong>, cada $1 adicional genera <strong>$ {utilidadPorDolar}</strong> de utilidad neta.
                            </p>
                          </div>

                          {/* Zona de Pérdida */}
                          <div className="p-4 rounded-2xl bg-rose-50/80 dark:bg-rose-950/25 border border-rose-200/80 dark:border-rose-800/40 text-rose-950 dark:text-rose-200 space-y-1">
                            <div className="flex items-center gap-2 font-bold text-sm text-rose-900 dark:text-rose-300">
                              <ShieldCheck className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />
                              <span>Zona de Pérdida (Ventas &lt; PE)</span>
                            </div>
                            <p className="text-xs sm:text-sm text-rose-800 dark:text-rose-300/90 leading-relaxed">
                              Con ventas por debajo de <strong>$ {formatNumber(currentBe?.puntoEquilibrioVentas)}</strong>, los ingresos no logran cubrir los costos fijos (<strong>$ {formatNumber(currentBe?.costosFijos)}</strong>).
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })()}</CardContent>
              </Card>
            </TabsContent>

            {/* TAB 4: SISTEMA DUPONT */}
            <TabsContent value="dupont" className="space-y-6 m-0">
              <div className="rounded-3xl border border-border/80 bg-card shadow-xs overflow-hidden">
                <div className="p-6 md:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60">
                  <div className="flex items-center gap-3.5">
                    <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 shrink-0">
                      <BarChart className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-lg md:text-xl font-bold tracking-tight text-foreground">
                        Sistema DuPont (Desglose del ROE)
                      </h2>
                      <p className="text-xs md:text-sm text-muted-foreground mt-0.5">
                        Descompone la Rentabilidad sobre el Patrimonio en Eficiencia Operativa, Productividad de Activos y Apalancamiento Financiero.
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-xs font-semibold px-3 py-1 bg-muted/40 text-muted-foreground border-border/80 self-start sm:self-center">
                    4 Factores
                  </Badge>
                </div>

                <div className="p-6 md:p-8 space-y-6">
                  {/* Banner de Fórmula Estilizado */}
                  <div className="p-4 md:p-5 bg-blue-50/60 dark:bg-blue-950/20 rounded-2xl border border-blue-200/70 dark:border-blue-900/40 text-center font-mono text-xs sm:text-sm md:text-base text-foreground font-semibold">
                    <strong>ROE</strong> = Margen Neto (%) × Rotación de Activos (veces) × Multiplicador de Capital
                  </div>

                  {/* 4 Cards de Factores DuPont */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {dupontRatios.map((ratio) => (
                      <RatioCard key={ratio.title} {...ratio} />
                    ))}
                  </div>

                  {/* Conclusiones / Evaluación de IA */}
                  {analysisData?.dupont && (
                    <StructuredAIInsights
                      title="Evaluación del Desglose DuPont (ROE)"
                      description="Análisis del motor principal de rentabilidad (Margen Neto × Rotación de Activos × Multiplicador de Capital)."
                      data={analysisData.dupont}
                    />
                  )}

                  {/* Gráfico de Cascada (Waterfall) al final, debajo de las conclusiones */}
                  <DupontWaterfallChart ratios={analysisResult?.ratios} />
                </div>
              </div>
            </TabsContent>

            {/* TAB 5: APALANCAMIENTO */}
            <TabsContent value="leverage" className="space-y-6 m-0">
              <Card className="rounded-3xl border border-border/80 bg-card shadow-xs overflow-hidden">
                <CardHeader className="p-6 md:p-8 border-b border-border/60">
                  <div className="flex items-center gap-3.5">
                    <div className="p-3 rounded-2xl bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 shrink-0">
                      <Sliders className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="text-lg md:text-xl font-bold tracking-tight text-foreground">
                        5. Análisis de Apalancamiento (Operativo, Financiero y Total)
                      </CardTitle>
                      <CardDescription className="text-xs md:text-sm text-muted-foreground mt-0.5">
                        Evalúa la sensibilidad y riesgo de la empresa ante variaciones en el volumen de ventas y deudas financieras.
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-6 md:p-8 space-y-6">
                  {/* Tarjetas de Apalancamiento con tipografía unificada */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* GAO */}
                    <div className="p-5 rounded-xl border bg-card shadow-sm flex flex-col justify-between space-y-4">
                      <div>
                        <div className="flex items-center justify-between pb-2 border-b border-border/60">
                          <span className="text-xs font-bold text-muted-foreground uppercase">Apalancamiento Operativo</span>
                          <Badge variant="outline">GAO</Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-2 pt-3">
                          <div className="flex flex-col min-w-0">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Actual</span>
                            <span className="text-xl sm:text-2xl font-bold text-foreground whitespace-nowrap tabular-nums tracking-tight" title={levData?.periodoActual?.gao !== null ? `${levData?.periodoActual?.gao?.toFixed(2)}` : '-'}>
                              {levData?.periodoActual?.gao !== null ? `${levData?.periodoActual?.gao?.toFixed(2)}` : '-'}
                            </span>
                          </div>
                          <div className="flex flex-col min-w-0 border-l border-border/60 pl-2.5">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Anterior</span>
                            <span className="text-xl sm:text-2xl font-bold text-muted-foreground whitespace-nowrap tabular-nums tracking-tight" title={levData?.periodoAnterior?.gao !== null ? `${levData?.periodoAnterior?.gao?.toFixed(2)}` : '-'}>
                              {levData?.periodoAnterior?.gao !== null ? `${levData?.periodoAnterior?.gao?.toFixed(2)}` : '-'}
                            </span>
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground pt-2 border-t border-border/40">
                        Fórmula: <strong>Margen de Contribución / Utilidad de Operación (UAII)</strong>
                      </p>
                    </div>

                    {/* GAF */}
                    <div className="p-5 rounded-xl border bg-card shadow-sm flex flex-col justify-between space-y-4">
                      <div>
                        <div className="flex items-center justify-between pb-2 border-b border-border/60">
                          <span className="text-xs font-bold text-muted-foreground uppercase">Apalancamiento Financiero</span>
                          <Badge variant="outline">GAF</Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-2 pt-3">
                          <div className="flex flex-col min-w-0">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Actual</span>
                            <span className="text-xl sm:text-2xl font-bold text-foreground whitespace-nowrap tabular-nums tracking-tight" title={levData?.periodoActual?.gaf !== null ? `${levData?.periodoActual?.gaf?.toFixed(2)}` : '-'}>
                              {levData?.periodoActual?.gaf !== null ? `${levData?.periodoActual?.gaf?.toFixed(2)}` : '-'}
                            </span>
                          </div>
                          <div className="flex flex-col min-w-0 border-l border-border/60 pl-2.5">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Anterior</span>
                            <span className="text-xl sm:text-2xl font-bold text-muted-foreground whitespace-nowrap tabular-nums tracking-tight" title={levData?.periodoAnterior?.gaf !== null ? `${levData?.periodoAnterior?.gaf?.toFixed(2)}` : '-'}>
                              {levData?.periodoAnterior?.gaf !== null ? `${levData?.periodoAnterior?.gaf?.toFixed(2)}` : '-'}
                            </span>
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground pt-2 border-t border-border/40">
                        Fórmula: <strong>Utilidad de Operación (UAII) / Utilidad Antes de Impuestos (UAI)</strong>
                      </p>
                    </div>

                    {/* GAT */}
                    <div className="p-5 rounded-xl border bg-card shadow-sm flex flex-col justify-between space-y-4">
                      <div>
                        <div className="flex items-center justify-between pb-2 border-b border-border/60">
                          <span className="text-xs font-bold text-muted-foreground uppercase">Apalancamiento Total</span>
                          <Badge variant="secondary">GAT</Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-2 pt-3">
                          <div className="flex flex-col min-w-0">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Actual</span>
                            <span className="text-xl sm:text-2xl font-bold text-primary whitespace-nowrap tabular-nums tracking-tight" title={levData?.periodoActual?.gat !== null ? `${levData?.periodoActual?.gat?.toFixed(2)}` : '-'}>
                              {levData?.periodoActual?.gat !== null ? `${levData?.periodoActual?.gat?.toFixed(2)}` : '-'}
                            </span>
                          </div>
                          <div className="flex flex-col min-w-0 border-l border-border/60 pl-2.5">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Anterior</span>
                            <span className="text-xl sm:text-2xl font-bold text-muted-foreground whitespace-nowrap tabular-nums tracking-tight" title={levData?.periodoAnterior?.gat !== null ? `${levData?.periodoAnterior?.gat?.toFixed(2)}` : '-'}>
                              {levData?.periodoAnterior?.gat !== null ? `${levData?.periodoAnterior?.gat?.toFixed(2)}` : '-'}
                            </span>
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground pt-2 border-t border-border/40">
                        Fórmula: <strong>GAO × GAF</strong> o <strong>Margen de Contribución / Utilidad Antes de Impuestos</strong>
                      </p>
                    </div>
                  </div>

                  {analysisData?.leverage && (
                    <StructuredAIInsights
                      title="Evaluación de Grados de Apalancamiento (GAO, GAF, GAT)"
                      description="Sensibilidad operativa ante variaciones en ventas y sensibilidad financiera ante costos de deuda."
                      data={analysisData.leverage}
                    />
                  )}
                </CardContent>
              </Card>
            </TabsContent>


            {/* TAB 6: ESTADO DE ORIGEN Y APLICACIÓN (EAF) */}
            <TabsContent value="flows" className="space-y-6 m-0">
              {eafData && (
                <Card className="rounded-3xl border border-border/80 bg-card shadow-xs overflow-hidden">
                  <CardHeader className="p-6 md:p-8 border-b border-border/60">
                    <div className="flex items-center gap-3.5">
                      <div className="p-3 rounded-2xl bg-teal-500/10 text-teal-700 dark:text-teal-400 shrink-0">
                        <ArrowRightLeft className="h-5 w-5" />
                      </div>
                      <div>
                        <CardTitle className="text-lg md:text-xl font-bold tracking-tight text-foreground">
                          6. Estado de Origen y Aplicación de Fondos (EAF)
                        </CardTitle>
                        <CardDescription className="text-xs md:text-sm text-muted-foreground mt-0.5">
                          Muestra detalladamente cómo la empresa generó fondos (Orígenes) y cómo los utilizó (Aplicaciones) entre ambos períodos.
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-6 md:p-8 space-y-6">
                    <div className="rounded-lg border overflow-x-auto shadow-sm">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/60 border-b">
                            <TableHead className="font-bold text-foreground">Cuenta</TableHead>
                            <TableHead className="text-right font-bold text-foreground">Periodo Actual</TableHead>
                            <TableHead className="text-right font-bold text-foreground">Periodo Anterior</TableHead>
                            <TableHead className="text-right font-bold text-foreground">Variación</TableHead>
                            <TableHead className="text-right font-bold text-emerald-600 dark:text-emerald-400">Origen</TableHead>
                            <TableHead className="text-right font-bold text-red-600 dark:text-red-400">Aplicación</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {eafData.activos?.length > 0 && (
                            <TableRow className="bg-muted/80 hover:bg-muted/80 border-b font-bold">
                              <TableCell colSpan={6} className="text-xs tracking-wider uppercase text-muted-foreground py-2 font-bold">
                                ACTIVOS
                              </TableCell>
                            </TableRow>
                          )}
                          {eafData.activos?.map((item: any) => (
                            <TableRow key={`activo-${item.cuenta}`} className="hover:bg-muted/30">
                              <TableCell className="font-medium text-foreground">{formatAccountName(item.cuenta)}</TableCell>
                              <TableCell className="text-right">{formatNumber(item.periodoActual)}</TableCell>
                              <TableCell className="text-right">{formatNumber(item.periodoAnterior)}</TableCell>
                              <TableCell className="text-right font-medium">{formatNumber(item.cambio)}</TableCell>
                              <TableCell className="text-right font-medium text-emerald-600 dark:text-emerald-400">
                                {item.origen > 0 ? formatNumber(item.origen) : '—'}
                              </TableCell>
                              <TableCell className="text-right font-medium text-red-600 dark:text-red-400">
                                {item.aplicacion > 0 ? formatNumber(item.aplicacion) : '—'}
                              </TableCell>
                            </TableRow>
                          ))}

                          {eafData.pasivos?.length > 0 && (
                            <TableRow className="bg-muted/80 hover:bg-muted/80 border-b font-bold">
                              <TableCell colSpan={6} className="text-xs tracking-wider uppercase text-muted-foreground py-2 font-bold">
                                PASIVOS
                              </TableCell>
                            </TableRow>
                          )}
                          {eafData.pasivos?.map((item: any) => (
                            <TableRow key={`pasivo-${item.cuenta}`} className="hover:bg-muted/30">
                              <TableCell className="font-medium text-foreground">{formatAccountName(item.cuenta)}</TableCell>
                              <TableCell className="text-right">{formatNumber(item.periodoActual)}</TableCell>
                              <TableCell className="text-right">{formatNumber(item.periodoAnterior)}</TableCell>
                              <TableCell className="text-right font-medium">{formatNumber(item.cambio)}</TableCell>
                              <TableCell className="text-right font-medium text-emerald-600 dark:text-emerald-400">
                                {item.origen > 0 ? formatNumber(item.origen) : '—'}
                              </TableCell>
                              <TableCell className="text-right font-medium text-red-600 dark:text-red-400">
                                {item.aplicacion > 0 ? formatNumber(item.aplicacion) : '—'}
                              </TableCell>
                            </TableRow>
                          ))}

                          {eafData.capitalContable?.length > 0 && (
                            <TableRow className="bg-muted/80 hover:bg-muted/80 border-b font-bold">
                              <TableCell colSpan={6} className="text-xs tracking-wider uppercase text-muted-foreground py-2 font-bold">
                                CAPITAL CONTABLE
                              </TableCell>
                            </TableRow>
                          )}
                          {eafData.capitalContable?.map((item: any) => (
                            <TableRow key={`capital-${item.cuenta}`} className="hover:bg-muted/30">
                              <TableCell className="font-medium text-foreground">{formatAccountName(item.cuenta)}</TableCell>
                              <TableCell className="text-right">{formatNumber(item.periodoActual)}</TableCell>
                              <TableCell className="text-right">{formatNumber(item.periodoAnterior)}</TableCell>
                              <TableCell className="text-right font-medium">{formatNumber(item.cambio)}</TableCell>
                              <TableCell className="text-right font-medium text-emerald-600 dark:text-emerald-400">
                                {item.origen > 0 ? formatNumber(item.origen) : '—'}
                              </TableCell>
                              <TableCell className="text-right font-medium text-red-600 dark:text-red-400">
                                {item.aplicacion > 0 ? formatNumber(item.aplicacion) : '—'}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                        <TableFooter>
                          <TableRow className="bg-muted font-bold text-base border-t-2 border-primary/20">
                            <TableCell colSpan={4} className="font-bold text-foreground">
                              TOTALES (Incluyendo Efectivo)
                            </TableCell>
                            <TableCell className="text-right text-emerald-600 dark:text-emerald-400 font-extrabold text-base">
                              {formatNumber(eafData.totalOrigen)}
                            </TableCell>
                            <TableCell className="text-right text-red-600 dark:text-red-400 font-extrabold text-base">
                              {formatNumber(eafData.totalAplicacion)}
                            </TableCell>
                          </TableRow>
                        </TableFooter>
                      </Table>
                    </div>

                    <div className="rounded-lg border bg-muted/40 p-4 text-xs text-muted-foreground space-y-1.5">
                      <p className="font-semibold text-foreground text-sm">Reglas Fundamentales del EAF:</p>
                      <ul className="list-disc list-inside space-y-1">
                        <li><strong>Activos:</strong> Un aumento es una <span className="text-red-600 dark:text-red-400 font-semibold">Aplicación</span> (uso de fondos) y una disminución es un <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Origen</span> (generación de fondos).</li>
                        <li><strong>Pasivos y Capital:</strong> Un aumento es un <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Origen</span> (financiamiento recibido) y una disminución es una <span className="text-red-600 dark:text-red-400 font-semibold">Aplicación</span> (desembolso / amortización).</li>
                      </ul>
                    </div>

                    {analysisData?.eaf && (
                      <StructuredAIInsights
                        title="Evaluación de Fuentes y Aplicaciones de Fondos (EAF)"
                        description="Origen de los recursos financieros y su destino de inversión o amortización."
                        data={analysisData.eaf}
                      />
                    )}
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* TAB 7: ESTADO DE FLUJOS DE EFECTIVO (EFE DUAL: DIRECTO / INDIRECTO) */}
            <TabsContent value="efe" className="space-y-6 m-0">
              <EFECashFlowTab
                efeDetailed={efeDetailed}
                formatNumber={formatNumber}
                efeAnalysis={analysisData?.efe}
              />
            </TabsContent>

            {/* TAB 8: PLANEACIÓN Y PRESUPUESTOS MAESTROS */}
            <TabsContent value="budget" className="space-y-6 m-0">
              <BudgetPlanningTab financialData={analysisResult?.financialData} formatNumber={formatNumber} />
            </TabsContent>

            {/* TAB 9: ESTADOS PROFORMA Y REPORTE INTEGRADO */}
            <TabsContent value="proforma" className="space-y-6 m-0">
              <ProformaStatementsTab financialData={analysisResult?.financialData} formatNumber={formatNumber} />
            </TabsContent>

            {/* TAB 10: PRESUPUESTO PERSONAL COMPLEMENTARIO */}
            <TabsContent value="personalBudget" className="space-y-6 m-0">
              <PersonalBudgetTab formatNumber={formatNumber} userId={user?.uid} />
            </TabsContent>

            {/* TAB 11: CONTROL BÁSICO DE INVENTARIOS */}
            <TabsContent value="inventory" className="space-y-6 m-0">
              <InventoryControlTab formatNumber={formatNumber} userId={user?.uid} />
            </TabsContent>
            </div>
          </div>
        </Tabs>
      </main>
    </div>
  );
}

export default function AnalysisPage() {
  return (
    <Suspense fallback={<div>Cargando...</div>}>
      <AnalysisCore />
    </Suspense>
  );
}
