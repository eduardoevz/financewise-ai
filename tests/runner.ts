/**
 * ============================================================================
 * EJECUTOR MAESTRO DE PRUEBAS DE AUTOMATIZACION (TEST RUNNER)
 * ============================================================================
 * 
 * Ejecuta todas las suites de prueba del sistema:
 * - 01-financial-modules.test.ts (11 Modulos Financieros y Formulas)
 * - 02-inventory-validation.test.ts (Reglas de Inventario y Kardex)
 * - 03-sanitizer-and-safety.test.ts (Seguridad Numerica y Sanitizacion)
 * - 04-system-health.test.ts (Salud del Servidor Web Next.js)
 */

import { execSync } from 'node:child_process';

console.log('\n' + '='.repeat(70));
console.log('       SISTEMA FINANCIERO SOFIA - SUITE DE AUTOMATIZACION');
console.log('='.repeat(70));
console.log('Iniciando ejecucion de pruebas automatizadas...\n');

const testFiles = [
    'tests/01-financial-modules.test.ts',
    'tests/02-inventory-validation.test.ts',
    'tests/03-sanitizer-and-safety.test.ts',
    'tests/04-system-health.test.ts',
    'tests/05-excel-walmex-eaf.test.ts',
    'tests/06-walmex-modulos-completos.test.ts'
];

try {
    const cmd = `npx tsx --test ${testFiles.join(' ')}`;
    execSync(cmd, { stdio: 'inherit', cwd: process.cwd() });
    console.log('\n' + '='.repeat(70));
    console.log(' [OK] TODAS LAS PRUEBAS DE AUTOMATIZACION PASARON EXITOSAMENTE (100%)');
    console.log(' Todos los 11 modulos, formulas, inventario y servidor estan perfectos.');
    console.log('='.repeat(70) + '\n');
    process.exit(0);
} catch (error: any) {
    console.log('\n' + '='.repeat(70));
    console.log(' [ALERTA] Algunas pruebas fallaron.');
    console.log('='.repeat(70) + '\n');
    process.exit(1);
}
