/**
 * ============================================================================
 * MOTOR CENTRAL DE CALCULOS FINANCIEROS (FACADE / BARREL RE-EXPORT)
 * ============================================================================
 * 
 * Este archivo actua como punto de enlace y compatibilidad hacia atras (backward compatibility)
 * para toda la aplicacion, re-exportando de manera transparente la arquitectura modular
 * dividida en 11 submodulos independientes ubicada en: `src/lib/finance-calculations/`.
 * 
 * ESTRUCTURA DE LOS 11 MODULOS REFACTORIZADOS:
 * - 01-razones-financieras (Liquidez, Actividad, Deuda, Retorno)
 * - 02-vertical-y-horizontal (Estructuras y Variaciones)
 * - 03-punto-de-equilibrio (Monetario y en Unidades)
 * - 04-sistema-dupont (Desglose de 3 factores ROE)
 * - 05-apalancamiento (Sensibilidad GAO, GAF, GAT)
 * - 06-origen-y-aplicacion-eaf (Fuentes y Usos de Fondos)
 * - 07-flujo-de-efectivo-efe (Directo e Indirecto)
 * - 08-planeacion-y-presupuestos (Ventas, Compras, Caja)
 * - 09-proforma-y-reporte (FER, Balance y Resultados)
 * - 10-presupuesto-personal (Regla 50/30/20)
 * - 11-control-de-inventarios (Kardex y Stock Minimo)
 */

export * from './finance-calculations/index';
