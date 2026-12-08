/**
 * ============================================================================
 * PRUEBAS DE AUTOMATIZACION: SANITIZACION Y SEGURIDAD NUMERICA
 * ============================================================================
 * 
 * Valida que el motor sea a prueba de fallos:
 * 1. Division entre cero nunca lanza excepciones ni retorna Infinity o NaN (safeDiv).
 * 2. Calculo seguro de porcentajes (safePct).
 * 3. Limpieza de strings monetarios con simbolos $ y comas (sanitizeFinancialNumber).
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    safeDiv,
    safePct,
    safeNumber,
    sanitizeFinancialNumber
} from '../src/lib/financial-sanitizer';

describe('SEGURIDAD NUMERICA: safeDiv', () => {
    it('retorna null por defecto ante division entre 0 evitando Infinity', () => {
        assert.strictEqual(safeDiv(100, 0), null);
        assert.strictEqual(safeDiv(0, 0), null);
        assert.strictEqual(safeDiv(-50, 0), null);
    });

    it('retorna el fallback especificado ante division entre 0', () => {
        assert.strictEqual(safeDiv(100, 0, 0), 0);
        assert.strictEqual(safeDiv(50, 0, -1), -1);
    });

    it('retorna null o fallback ante valores nulos, indefinidos o NaN', () => {
        assert.strictEqual(safeDiv(undefined as any, 10, 0), 0);
        assert.strictEqual(safeDiv(10, undefined as any), null);
        assert.strictEqual(safeDiv(NaN, 5, 0), 0);
        assert.strictEqual(safeDiv(5, NaN), null);
    });

    it('calcula divisiones normales con exactitud matematica', () => {
        assert.strictEqual(safeDiv(100, 4), 25);
        assert.strictEqual(safeDiv(50, 2), 25);
    });
});

describe('SEGURIDAD NUMERICA: safePct', () => {
    it('retorna null o fallback si el denominador es 0', () => {
        assert.strictEqual(safePct(50, 0), null);
        assert.strictEqual(safePct(50, 0, 0), 0);
    });

    it('calcula porcentajes multiplicando por 100 de forma precisa', () => {
        // 25 de 100 = 25%
        assert.strictEqual(safePct(25, 100), 25);
        // 50 de 200 = 25%
        assert.strictEqual(safePct(50, 200), 25);
    });
});

describe('LIMPIEZA DE CADENAS MONETARIAS: sanitizeFinancialNumber', () => {
    it('limpia simbolos de moneda, comas y espacios', () => {
        assert.strictEqual(sanitizeFinancialNumber('$ 1,250,500.50'), 1250500.50);
        assert.strictEqual(sanitizeFinancialNumber('-$ 45,000.00'), -45000);
        assert.strictEqual(sanitizeFinancialNumber('(1,500.00)'), -1500);
    });

    it('devuelve 0 ante cadenas vacias o invalidas', () => {
        assert.strictEqual(sanitizeFinancialNumber(''), 0);
        assert.strictEqual(sanitizeFinancialNumber('invalido'), 0);
        assert.strictEqual(sanitizeFinancialNumber(null), 0);
        assert.strictEqual(sanitizeFinancialNumber(undefined), 0);
    });
});
