/**
 * ============================================================================
 * PRUEBAS DE AUTOMATIZACION: VALIDACIONES DE CONTROL DE INVENTARIOS Y KARDEX
 * ============================================================================
 * 
 * Valida las reglas de negocio especificas solicitadas por el usuario:
 * 1. Stock inicial no puede ser negativo ni 0.
 * 2. Solo se permiten numeros en stock, costo y stock minimo (rechaza letras).
 * 3. Normalizacion de nombres a minusculas (ej: "AguA" -> "agua").
 * 4. Control de ventas: no vender mas de lo disponible, reduccion de stock.
 * 5. Semafaro de estados: AGOTADO, CRITICO, REORDEN, OPTIMO.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calculateInventoryControl, InventoryProduct } from '../src/lib/finance-calculations/index';

describe('VALIDACION DE INVENTARIOS: Reglas de Entrada de Datos', () => {
    // Funcion emuladora de la validacion del formulario de la interfaz
    const validateProductInputs = (data: {
        sku: string;
        nombre: string;
        stock: any;
        costo: any;
        stockMin: any;
        existingProducts: Partial<InventoryProduct>[];
    }) => {
        const errors: Record<string, string> = {};

        // 1. SKU
        const trimmedSku = data.sku.trim().toUpperCase();
        if (!trimmedSku) {
            errors.sku = 'El codigo SKU es obligatorio.';
        } else if (trimmedSku.length < 2) {
            errors.sku = 'El SKU debe tener al menos 2 caracteres.';
        } else if (data.existingProducts.some(p => p.sku?.trim().toUpperCase() === trimmedSku)) {
            errors.sku = `El codigo SKU "${trimmedSku}" ya esta registrado.`;
        }

        // 2. Nombre en minusculas
        const trimmedNombre = data.nombre.trim().toLowerCase();
        if (!trimmedNombre) {
            errors.nombre = 'La descripcion es obligatoria.';
        } else if (trimmedNombre.length < 2) {
            errors.nombre = 'El nombre debe tener al menos 2 caracteres.';
        }

        // 3. Stock Inicial: No negativo, no cero, no letras
        if (data.stock === '' || data.stock === undefined || data.stock === null) {
            errors.stock = 'El stock inicial es obligatorio.';
        } else {
            const num = Number(data.stock);
            if (isNaN(num)) {
                errors.stock = 'Solo se permiten numeros (sin letras).';
            } else if (num <= 0) {
                errors.stock = 'El stock inicial debe ser mayor a 0 (no puede ser 0 ni negativo).';
            } else if (!Number.isInteger(num)) {
                errors.stock = 'El stock debe ser un numero entero sin decimales.';
            }
        }

        // 4. Costo Unitario: No negativo, no cero, no letras
        if (data.costo === '' || data.costo === undefined || data.costo === null) {
            errors.costo = 'El costo unitario es obligatorio.';
        } else {
            const num = Number(data.costo);
            if (isNaN(num)) {
                errors.costo = 'Solo se permiten numeros (sin letras).';
            } else if (num <= 0) {
                errors.costo = 'El costo unitario debe ser mayor a 0.';
            }
        }

        // 5. Stock Minimo: No negativo, no letras
        if (data.stockMin === '' || data.stockMin === undefined || data.stockMin === null) {
            errors.stockMin = 'El stock minimo es obligatorio.';
        } else {
            const num = Number(data.stockMin);
            if (isNaN(num)) {
                errors.stockMin = 'Solo se permiten numeros (sin letras).';
            } else if (num < 0) {
                errors.stockMin = 'El stock minimo no puede ser negativo.';
            }
        }

        return {
            isValid: Object.keys(errors).length === 0,
            errors,
            normalizedNombre: trimmedNombre,
            normalizedSku: trimmedSku
        };
    };

    it('rechaza stock inicial igual a 0 o negativo', () => {
        const valZero = validateProductInputs({
            sku: 'SKU-001',
            nombre: 'AguA Mineral',
            stock: 0,
            costo: 15,
            stockMin: 10,
            existingProducts: []
        });
        assert.strictEqual(valZero.isValid, false);
        assert.ok(valZero.errors.stock.includes('no puede ser 0 ni negativo'));

        const valNegative = validateProductInputs({
            sku: 'SKU-002',
            nombre: 'AguA Mineral',
            stock: -25,
            costo: 15,
            stockMin: 10,
            existingProducts: []
        });
        assert.strictEqual(valNegative.isValid, false);
        assert.ok(valNegative.errors.stock.includes('no puede ser 0 ni negativo'));
    });

    it('rechaza letras en campos numericos (stock, costo, stock minimo)', () => {
        const valLetters = validateProductInputs({
            sku: 'SKU-003',
            nombre: 'Refresco',
            stock: 'abc',
            costo: 'diez',
            stockMin: 'veinte',
            existingProducts: []
        });
        assert.strictEqual(valLetters.isValid, false);
        assert.ok(valLetters.errors.stock.includes('sin letras'));
        assert.ok(valLetters.errors.costo.includes('sin letras'));
        assert.ok(valLetters.errors.stockMin.includes('sin letras'));
    });

    it('convierte automaticamente nombres con mayusculas/minusculas a minusculas', () => {
        const val1 = validateProductInputs({
            sku: 'SKU-004',
            nombre: 'AguA Purificada EmbOtellada',
            stock: 100,
            costo: 12.5,
            stockMin: 20,
            existingProducts: []
        });
        assert.strictEqual(val1.isValid, true);
        assert.strictEqual(val1.normalizedNombre, 'agua purificada embotellada');

        // Tambien probado con el motor calculateInventoryControl
        const inv = calculateInventoryControl([
            { id: '1', sku: 'SKU-004', nombre: 'AguA De Manantial', existenciaInicial: 50, entradas: 0, salidas: 0, costoUnitario: 10 }
        ]);
        assert.strictEqual(inv.productos[0].nombre, 'agua de manantial');
    });

    it('rechaza SKU duplicado en el inventario', () => {
        const existing: Partial<InventoryProduct>[] = [
            { id: '1', sku: 'PROD-100', nombre: 'leche entera', existenciaInicial: 50 }
        ];

        const valDup = validateProductInputs({
            sku: 'PROD-100',
            nombre: 'leche descremada',
            stock: 30,
            costo: 22,
            stockMin: 10,
            existingProducts: existing
        });
        assert.strictEqual(valDup.isValid, false);
        assert.ok(valDup.errors.sku.includes('ya esta registrado'));
    });
});

describe('OPERACIONES DE KARDEX Y SALIDAS: Movimientos y Alertas', () => {
    it('descuenta correctamente existencias tras una venta', () => {
        const productoInicial: Partial<InventoryProduct> = {
            id: '1',
            sku: 'SKU-500',
            nombre: 'cereal de avena',
            existenciaInicial: 100,
            entradas: 20,
            salidas: 0,
            costoUnitario: 35,
            stockMinimo: 15,
        };

        // Calculo inicial
        const inv1 = calculateInventoryControl([productoInicial]);
        assert.strictEqual(inv1.productos[0].existenciaFinal, 120);

        // Se registra una venta de 45 unidades (salidas = 45)
        const productoConVenta: Partial<InventoryProduct> = {
            ...productoInicial,
            salidas: 45
        };

        const inv2 = calculateInventoryControl([productoConVenta]);
        // Existencia Final = 100 + 20 - 45 = 75
        assert.strictEqual(inv2.productos[0].existenciaFinal, 75);
        // Valuacion = 75 * 35 = 2625
        assert.strictEqual(inv2.productos[0].valorInventario, 2625);
    });

    it('previene existencias negativas si las salidas intentan superar el stock disponible', () => {
        const productoSobrevendido: Partial<InventoryProduct> = {
            id: '2',
            sku: 'SKU-501',
            nombre: 'aceite vegetal',
            existenciaInicial: 10,
            entradas: 0,
            salidas: 50, // intento de vender 50 teniendo solo 10
            costoUnitario: 40,
            stockMinimo: 5,
        };

        const inv = calculateInventoryControl([productoSobrevendido]);
        // Math.max garantiza que la existencia fisica no baje de 0
        assert.strictEqual(inv.productos[0].existenciaFinal, 0);
        assert.strictEqual(inv.productos[0].estado, 'AGOTADO');
        assert.strictEqual(inv.productos[0].valorInventario, 0);
    });

    it('asigna correctamente las categorias del semaforo de alertas', () => {
        const productos = [
            // Agotado: 0 unidades
            { id: '1', sku: 'A1', nombre: 'item 1', existenciaInicial: 0, entradas: 0, salidas: 0, stockMinimo: 10 },
            // Critico: menor o igual a stock minimo (8 <= 10)
            { id: '2', sku: 'A2', nombre: 'item 2', existenciaInicial: 8, entradas: 0, salidas: 0, stockMinimo: 10 },
            // Reorden: en zona preventiva (12 <= 10 + 3)
            { id: '3', sku: 'A3', nombre: 'item 3', existenciaInicial: 12, entradas: 0, salidas: 0, stockMinimo: 10 },
            // Optimo: holgado (> 13)
            { id: '4', sku: 'A4', nombre: 'item 4', existenciaInicial: 30, entradas: 0, salidas: 0, stockMinimo: 10 },
        ];

        const inv = calculateInventoryControl(productos);
        assert.strictEqual(inv.productos[0].estado, 'AGOTADO');
        assert.strictEqual(inv.productos[1].estado, 'CRITICO');
        assert.strictEqual(inv.productos[2].estado, 'REORDEN');
        assert.strictEqual(inv.productos[3].estado, 'OPTIMO');
    });
});
