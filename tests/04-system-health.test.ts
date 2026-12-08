/**
 * ============================================================================
 * PRUEBAS DE AUTOMATIZACION: INTEGRACION Y SALUD DEL SERVIDOR WEB
 * ============================================================================
 * 
 * Verifica que el servidor Next.js este activo y responda con codigo 200 OK
 * en las rutas principales de la aplicacion web.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

describe('INTEGRACION Y SALUD DEL SERVIDOR WEB (Next.js)', () => {
    const baseUrl = 'http://localhost:3000';

    it('la pagina principal (landing / home) responde HTTP 200 OK', async () => {
        try {
            const res = await fetch(`${baseUrl}/`, { method: 'GET' });
            assert.strictEqual(res.status, 200, 'Debe responder con codigo 200 OK');
            const html = await res.text();
            assert.ok(html.length > 0, 'Debe devolver contenido HTML valido');
        } catch (err: any) {
            assert.fail(`El servidor web en ${baseUrl} no respondio: ${err.message}`);
        }
    });

    it('el modulo de analisis financiero responde HTTP 200 OK', async () => {
        try {
            const res = await fetch(`${baseUrl}/dashboard/analysis`, { method: 'GET' });
            assert.strictEqual(res.status, 200, 'Debe responder con codigo 200 OK');
            const html = await res.text();
            assert.ok(html.length > 0, 'Debe devolver contenido HTML valido');
        } catch (err: any) {
            assert.fail(`La ruta /dashboard/analysis no respondio: ${err.message}`);
        }
    });

    it('el tiempo de respuesta es veloz (menor a 2500ms)', async () => {
        const start = Date.now();
        const res = await fetch(`${baseUrl}/`, { method: 'HEAD' });
        const elapsed = Date.now() - start;
        assert.ok(res.ok);
        assert.ok(elapsed < 2500, `El tiempo de respuesta fue de ${elapsed}ms (debe ser menor a 2500ms)`);
    });
});
