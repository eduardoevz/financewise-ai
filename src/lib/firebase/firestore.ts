'use client';

import { doc, setDoc, getDoc, serverTimestamp, Timestamp, collection, addDoc, updateDoc, getDocs, query, orderBy, deleteDoc, writeBatch, runTransaction } from 'firebase/firestore';
import { db } from './config';
import type { UserProfile, UserRole } from '@/types';
import type { User } from 'firebase/auth';

type FinancialPeriod = Record<string, number>;

/**
 * Organiza los resultados analíticos y estados financieros en una estructura limpia y modular
 * para su persistencia en Firestore (12 módulos del sistema claramente agrupados y legibles).
 */
export function buildModularReportPayload(
    analysisData: any,
    extraMetadata?: Record<string, any>
): Record<string, any> {
    const cross = analysisData?.crossAnalysis || null;
    const ratios = analysisData?.ratios || null;
    const vh = analysisData?.verticalHorizontal || null;
    const be = analysisData?.breakEven || null;
    const lev = analysisData?.leverage || null;
    const eaf = analysisData?.eaf || null;
    const efe = analysisData?.efe || null;
    const aiAnalysis = analysisData?.analysis || null;
    const audit = analysisData?.auditReport || null;
    const finData = analysisData?.financialData || null;

    const balanceSheet = finData?.balanceSheet || analysisData?.balanceSheet || null;
    const incomeStatement = finData?.incomeStatement || analysisData?.incomeStatement || null;

    // Resumen Ejecutivo de Métricas Clave
    const resumenEjecutivo = {
        saludFinanciera: cross?.diagnosticoGlobal?.saludFinancieraSemaforo || 'VERDE_OPTIMO',
        perfilCorporativo: cross?.diagnosticoGlobal?.perfilCorporativo || 'Estructura Financiera Analizada',
        roe: cross?.matrizCorrelacion?.dupontVsRatios?.roeActual ?? ratios?.rentabilidad_patrimonio_roe?.periodoActual ?? null,
        roa: ratios?.rentabilidad_activo_roa?.periodoActual ?? null,
        margenNeto: ratios?.margen_utilidad_neta?.periodoActual ?? null,
        rotacionActivos: ratios?.rotacion_activos_totales?.periodoActual ?? null,
        razonCorriente: ratios?.razon_circulante?.periodoActual ?? null,
        razonRapida: ratios?.razon_rapida?.periodoActual ?? null,
        capitalDeTrabajoNeto: ratios?.capital_de_trabajo_neto?.periodoActual ?? null,
        razonEndeudamiento: ratios?.razon_endeudamiento?.periodoActual ?? null,
        coberturaIntereses: ratios?.cobertura_intereses?.periodoActual ?? null,
        gao: lev?.periodoActual?.gao ?? null,
        gaf: lev?.periodoActual?.gaf ?? null,
        gat: lev?.periodoActual?.gat ?? null,
        puntoEquilibrioVentas: be?.periodoActual?.puntoEquilibrioVentas ?? null,
        flujoOperativoEFE: efe?.totalOperacion ?? efe?.metodoIndirecto?.totalOperacion ?? null,
        utilidadNeta: incomeStatement?.periodoActual?.utilidad_neta ?? null,
        totalRecomendaciones: cross?.planAccionPriorizado?.length ?? 0,
    };

    // Estructura Organizada por Módulo del Sistema
    const modulos = {
        modulo_01_razones_financieras: {
            titulo: 'Razones Financieras (Liquidez, Solvencia, Actividad y Rentabilidad)',
            codigo: '01-razones-financieras',
            indicadores: ratios,
        },
        modulo_02_analisis_vertical_horizontal: {
            titulo: 'Análisis Vertical y Horizontal',
            codigo: '02-vertical-y-horizontal',
            resultados: vh,
        },
        modulo_03_punto_de_equilibrio: {
            titulo: 'Punto de Equilibrio Operativo',
            codigo: '03-punto-de-equilibrio',
            resultados: be,
        },
        modulo_04_sistema_dupont: {
            titulo: 'Sistema DuPont (ROE, Margen, Rotación y Apalancamiento)',
            codigo: '04-sistema-dupont',
            resultados: cross?.matrizCorrelacion?.dupontVsRatios || null,
        },
        modulo_05_apalancamiento: {
            titulo: 'Apalancamiento Operativo, Financiero y Total (GAO, GAF, GAT)',
            codigo: '05-apalancamiento',
            resultados: lev,
        },
        modulo_06_origen_y_aplicacion_eaf: {
            titulo: 'Estado de Origen y Aplicación de Fondos (EAF)',
            codigo: '06-origen-y-aplicacion-eaf',
            resultados: eaf,
        },
        modulo_07_flujo_de_efectivo_efe: {
            titulo: 'Estado de Flujos de Efectivo (EFE)',
            codigo: '07-flujo-de-efectivo-efe',
            resultados: efe,
        },
        modulo_08_planeacion_y_presupuestos: {
            titulo: 'Planeación y Presupuestos (Maestro y Operativo)',
            codigo: '08-planeacion-y-presupuestos',
            estado: 'activo',
        },
        modulo_09_proforma_y_reporte: {
            titulo: 'Estados Financieros Proforma y FER',
            codigo: '09-proforma-y-reporte',
            estado: 'activo',
        },
        modulo_10_presupuesto_personal: {
            titulo: 'Presupuesto Personal (Regla 50/30/20)',
            codigo: '10-presupuesto-personal',
            estado: 'disponible',
        },
        modulo_11_control_de_inventarios: {
            titulo: 'Control de Inventarios y Kardex',
            codigo: '11-control-de-inventarios',
            estado: 'disponible',
        },
        modulo_12_sintesis_cruzada_diagnostico: {
            titulo: 'Diagnóstico y Síntesis Cruzada Multimódulo',
            codigo: '12-sintesis-cruzada',
            diagnosticoGlobal: cross?.diagnosticoGlobal || null,
            matrizCorrelacion: cross?.matrizCorrelacion || null,
            recomendacionesPriorizadas: cross?.planAccionPriorizado || [],
        },
    };

    return {
        metadatos: {
            titulo: extraMetadata?.titulo || 'Reporte Financiero Corporativo',
            versionEstructura: '2.0-modular',
            totalModulos: 12,
            estado: 'completado',
            resumenEjecutivo,
            ...extraMetadata,
        },
        estadosFinancieros: {
            balanceSheet,
            incomeStatement,
        },
        modulos,
        inteligenciaArtificial: {
            analisisIA: aiAnalysis,
        },
        auditoria: {
            auditReport: audit,
        },
    };
}

export async function saveFinancialData(
    userId: string, 
    financialData: { 
        balanceSheet: {
            periodoActual: FinancialPeriod,
            periodoAnterior: FinancialPeriod,
        }, 
        incomeStatement: {
            periodoActual: FinancialPeriod,
            periodoAnterior: FinancialPeriod,
        },
    },
    metadata?: {
        titulo?: string;
        origen?: string;
        empresa?: string;
        moneda?: string;
        periodoActual?: string;
        periodoAnterior?: string;
    }
): Promise<string> {
    const cleanFinancialData = JSON.parse(JSON.stringify(financialData));
    const reportRef = await addDoc(collection(db, 'usuarios', userId, 'reportes'), {
        metadatos: {
            titulo: metadata?.titulo || 'Reporte Financiero Corporativo',
            origen: metadata?.origen || 'carga',
            empresa: metadata?.empresa || 'Empresa',
            moneda: metadata?.moneda || '',
            periodoActual: metadata?.periodoActual || '',
            periodoAnterior: metadata?.periodoAnterior || '',
            userId: userId,
            fechaCreacion: serverTimestamp(),
            versionEstructura: '2.0-modular',
            estado: 'inicial',
            totalModulos: 12,
        },
        estadosFinancieros: {
            balanceSheet: cleanFinancialData.balanceSheet,
            incomeStatement: cleanFinancialData.incomeStatement,
        },
        // Compatibilidad retroactiva directa
        ...cleanFinancialData,
        fechaCreacion: serverTimestamp(),
        userId: userId,
    });
    return reportRef.id;
}

export async function updateReportWithAnalysis(userId: string, reportId: string, analysisData: any): Promise<void> {
    const reportRef = doc(db, 'usuarios', userId, 'reportes', reportId);
    
    // Generar la estructura modular ordenada por módulo
    const modularPayload = buildModularReportPayload(analysisData);

    // Remove any undefined properties recursively to prevent Firestore 'Unsupported field value: undefined' errors
    const sanitizedData = JSON.parse(JSON.stringify(analysisData));
    const sanitizedModular = JSON.parse(JSON.stringify(modularPayload));

    const { metadatos, ...sections } = sanitizedModular;
    const metadataUpdates = Object.fromEntries(
        Object.entries(metadatos).filter(([key]) => key !== 'titulo').map(([key, value]) => ['metadatos.' + key, value])
    );
    await updateDoc(reportRef, {
        ...sections,
        ...metadataUpdates,
        // Compatibilidad retroactiva completa para que ninguna vista previa o consulta antigua falle
        ...sanitizedData,
        fechaAnalisis: serverTimestamp(),
    });
}

export async function getFinancialData(userId: string, reportId: string): Promise<any | null> {
    const reportRef = doc(db, 'usuarios', userId, 'reportes', reportId);
    const reportSnap = await getDoc(reportRef);

    if (reportSnap.exists()) {
        const data = reportSnap.data();
        
        // Mapeo transparente para soportar tanto documentos nuevos modulares como antiguos planos
        const balanceSheet = data.balanceSheet || data.estadosFinancieros?.balanceSheet;
        const incomeStatement = data.incomeStatement || data.estadosFinancieros?.incomeStatement;
        const ratios = data.ratios || data.modulos?.modulo_01_razones_financieras?.indicadores;
        const verticalHorizontal = data.verticalHorizontal || data.modulos?.modulo_02_analisis_vertical_horizontal?.resultados;
        const breakEven = data.breakEven || data.modulos?.modulo_03_punto_de_equilibrio?.resultados;
        const leverage = data.leverage || data.modulos?.modulo_05_apalancamiento?.resultados;
        const eaf = data.eaf || data.modulos?.modulo_06_origen_y_aplicacion_eaf?.resultados;
        const efe = data.efe || data.modulos?.modulo_07_flujo_de_efectivo_efe?.resultados;
        const crossAnalysis = data.crossAnalysis || data.modulos?.modulo_12_sintesis_cruzada_diagnostico?.resultados || data.modulos?.modulo_12_sintesis_cruzada_diagnostico;
        const analysis = data.analysis || data.inteligenciaArtificial?.analisisIA;
        const auditReport = data.auditReport || data.auditoria?.auditReport;

        return {
            id: reportSnap.id,
            ...data,
            balanceSheet,
            incomeStatement,
            ratios,
            verticalHorizontal,
            breakEven,
            leverage,
            eaf,
            efe,
            crossAnalysis,
            analysis,
            auditReport,
        };
    }
    return null;
}

export async function getReportsForUser(userId: string): Promise<any[]> {
    const reportsQuery = query(collection(db, 'usuarios', userId, 'reportes'), orderBy('fechaCreacion', 'desc'));
    const querySnapshot = await getDocs(reportsQuery);
    
    const reports: any[] = [];
    querySnapshot.forEach((docSnap) => {
        reports.push({ id: docSnap.id, ...docSnap.data() });
    });

    return reports;
}

export async function deleteReport(userId: string, reportId: string): Promise<void> {
    const reportRef = doc(db, 'usuarios', userId, 'reportes', reportId);
    await deleteDoc(reportRef);
}

export async function deleteAllReportsForUser(userId: string): Promise<void> {
    const reportsQuery = query(collection(db, 'usuarios', userId, 'reportes'));
    const querySnapshot = await getDocs(reportsQuery);
    
    const batch = writeBatch(db);
    querySnapshot.forEach((docSnap) => {
        batch.delete(docSnap.ref);
    });
    
    await batch.commit();
}

export async function createUserProfile(
  user: User,
  nombre: string,
  areaDeTrabajo: UserRole,
  onlyIfMissing = false,
): Promise<void> {
  if (!user.email) throw new Error('La cuenta no tiene un correo electrónico.');
  const correo = user.email;
  const userRef = doc(db, 'usuarios', user.uid);
  await runTransaction(db, async (transaction) => {
    const profile = await transaction.get(userRef);
    if (!profile.exists()) {
      transaction.set(userRef, { nombre, correo, areaDeTrabajo, fechaRegistro: serverTimestamp() });
    } else if (!onlyIfMissing) {
      transaction.update(userRef, { nombre, areaDeTrabajo });
    }
  });
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const userRef = doc(db, 'usuarios', uid);
  const userSnap = await getDoc(userRef);
  if (!userSnap.exists()) return null;

  const data = userSnap.data();
  const rawDate = data.fechaRegistro;
  let timestamp = Date.now();
  if (rawDate && typeof rawDate.toMillis === 'function') {
    timestamp = rawDate.toMillis();
  } else if (rawDate && typeof rawDate.toDate === 'function') {
    timestamp = rawDate.toDate().getTime();
  } else if (typeof rawDate === 'number') {
    timestamp = rawDate;
  } else if (typeof rawDate === 'string') {
    timestamp = new Date(rawDate).getTime() || Date.now();
  }

  return {
    uid,
    nombre: data.nombre || 'Usuario',
    correo: data.correo || '',
    areaDeTrabajo: data.areaDeTrabajo || 'contabilidad',
    fechaRegistro: timestamp,
  };
}

export async function savePersonalBudget(userId: string, data: { ingresoNeto: number; items: any[] }): Promise<void> {
  const budgetRef = doc(db, 'usuarios', userId, 'presupuestoPersonal', 'principal');
  await setDoc(budgetRef, {
    ...data,
    fechaActualizacion: serverTimestamp(),
  });
}

export async function getPersonalBudget(userId: string): Promise<{ ingresoNeto: number; items: any[] } | null> {
  const budgetRef = doc(db, 'usuarios', userId, 'presupuestoPersonal', 'principal');
  const budgetSnap = await getDoc(budgetRef);
  if (budgetSnap.exists()) {
    const data = budgetSnap.data();
    return {
      ingresoNeto: data.ingresoNeto ?? 0,
      items: Array.isArray(data.items) ? data.items : [],
    };
  }
  return null;
}

export async function saveInventory(userId: string, products: any[]): Promise<void> {
  const invRef = doc(db, 'usuarios', userId, 'inventario', 'principal');
  await setDoc(invRef, {
    products,
    fechaActualizacion: serverTimestamp(),
  });
}

export async function getInventory(userId: string): Promise<any[] | null> {
  const invRef = doc(db, 'usuarios', userId, 'inventario', 'principal');
  const invSnap = await getDoc(invRef);
  if (invSnap.exists()) {
    const data = invSnap.data();
    return Array.isArray(data.products) ? data.products : [];
  }
  return null;
}

