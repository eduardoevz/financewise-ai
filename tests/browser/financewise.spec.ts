import { test, expect, devices, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { utils, read } from 'xlsx';

const password = 'ExampleFinance123!';
const authEmulator = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/4UYAAAAASUVORK5CYII=';

async function register(page: Page, email: string) {
  await page.goto('/register');
  await page.getByLabel('Nombre Completo').fill('Contabilidad Prueba');
  await page.getByLabel('Correo Electrónico').fill(email);
  await page.getByLabel('Contraseña').fill(password);
  await page.getByRole('combobox').click();
  await page.getByRole('option', { name: 'Contabilidad' }).click();
  await page.getByRole('button', { name: 'Crear Cuenta' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test('la demo pública muestra los resultados en escritorio y móvil', async ({ page, browser }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Probar demo' }).click();
  await expect(page.getByRole('heading', { name: 'Comercial Mirador' })).toBeVisible();
  await expect(page.getByText('El ROE pasó de 30,00 % a 30,11 %.', { exact: false })).toBeVisible();
  const mobile = await browser.newPage(devices['Pixel 7']);
  try {
    await mobile.goto(page.url());
    await expect(mobile.getByRole('heading', { name: 'Balance cuadrado' })).toBeVisible();
    await expect(mobile.getByText('La rotación de activos restó 1,37 pp.', { exact: false })).toBeVisible();
  } finally {
    await mobile.close();
  }
});

test('importa, exporta y recupera un reporte con aislamiento y cuota de IA', async ({ page, browser, request }) => {
  const owner = 'owner-' + Date.now() + '@example.test';
  const outsider = 'other-' + Date.now() + '@example.test';
  const session = (email: string) => request.post(authEmulator + '/accounts:signInWithPassword?key=demo-key', {
    data: { email, password, returnSecureToken: true },
  });
  await register(page, owner);
  await page.getByRole('link', { name: 'Importar Archivo' }).click();
  await page.getByLabel('Empresa', { exact: true }).fill('Comercial Mirador');
  await page.getByLabel('Moneda', { exact: true }).fill('NIO');
  await page.getByLabel('Etiqueta del período actual').fill('2025');
  await page.getByLabel('Etiqueta del período anterior').fill('2024');
  await page.locator('input[type=file]').setInputFiles('Ejemplo_Analisis_Financiero.xlsx');
  await expect(page.getByText('Balance Cuadrado', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Guardar y Analizar' }).click();
  await expect(page.getByRole('heading', { name: 'Reporte Financiero' })).toBeVisible();
  const reportUrl = page.url();
  const reportId = new URL(reportUrl).searchParams.get('reportId')!;
  const openDupont = async () => {
    await page.getByText('4. Sistema DuPont', { exact: true }).click();
    await expect(page.getByText('La rotación de activos restó 1,37 pp.', { exact: false })).toBeVisible();
  };
  await openDupont();
  async function download(name: RegExp) {
    await page.getByRole('button', { name: 'Exportar Reporte' }).click();
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('menuitem', { name }).click(),
    ]);
    return file;
  }
  const workbookFile = await download(/Libro Excel/);
  const workbook = read(await readFile((await workbookFile.path())!), { type: 'buffer' });
  const workbookMeta = JSON.stringify(utils.sheet_to_json(workbook.Sheets.Resumen, { header: 1 }));
  for (const expected of ['Comercial Mirador', 'NIO', '2024', '2025', 'restó 1,37 pp']) expect(workbookMeta).toContain(expected);
  const word = await download(/Documento Word/);
  expect(word.suggestedFilename()).toMatch(/\.docx$/);
  expect((await readFile((await word.path())!)).subarray(0, 2).toString()).toBe('PK');

  await page.getByRole('button', { name: 'Exportar Reporte' }).click();
  await page.getByRole('menuitem', { name: /Imprimir \/ PDF/ }).click();
  const printable = page.frameLocator('iframe[title="Vista de impresión del informe"]');
  await expect(printable.getByText('La rotación de activos restó 1,37 pp.', { exact: false })).toBeAttached();

  await page.getByRole('button', { name: 'Generar diagnóstico con IA' }).click();
  await expect(page.getByRole('button', { name: 'Reintentar diagnóstico' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Exportar Reporte' })).toBeEnabled();
  await page.getByRole('button', { name: 'Reintentar diagnóstico' }).click();
  await expect(page.getByText('Diagnóstico guardado', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Reporte Financiero' })).toBeVisible();
  await expect(page.getByText('2024 · 2025 · NIO')).toBeVisible();
  await openDupont();

  const otherPage = await browser.newPage({ baseURL: new URL(reportUrl).origin });
  try {
    await register(otherPage, outsider);
    const otherToken = (await (await session(outsider)).json()).idToken;
    const { idToken: ownerToken, localId } = await (await session(owner)).json();
    const diagnosis = '/api/ai/diagnosis';
    expect((await request.post(diagnosis, { data: { reportId } })).status()).toBe(401);
    expect((await request.post(diagnosis, { headers: { Authorization: 'Bearer invalid' }, data: { reportId } })).status()).toBe(401);
    expect((await request.post(diagnosis, { headers: { Authorization: 'Bearer ' + otherToken }, data: { reportId } })).status()).toBe(404);
    const firestore = 'http://127.0.0.1:8080/v1/projects/demo-financewise/databases/(default)/documents';
    expect((await request.get(firestore + '/usuarios/' + localId + '/reportes/' + reportId, {
      headers: { Authorization: 'Bearer ' + otherToken },
    })).status()).toBe(403);
    const auth = { Authorization: 'Bearer ' + ownerToken };
    const endpoint = '/api/ai/extract';
    expect((await request.post(endpoint, { headers: auth, data: { photoDataUri: 'data:image/png;base64,' + 'A'.repeat(4 * 1024 * 1024 + 600) } })).status()).toBe(413);
    expect((await request.post(endpoint, { headers: auth, data: { photoDataUri: 'data:image/gif;base64,AAAA' } })).status()).toBe(400);
    for (let count = 0; count < 8; count++) {
      const result = await request.post(endpoint, { headers: auth, data: { photoDataUri: png } });
      expect(result.status()).toBe(200);
      const output = await result.json();
      expect(output.incomeStatement[0]).toMatchObject({ periodoActual: 0, periodoAnterior: null });
    }
    expect((await request.post(endpoint, { headers: auth, data: { photoDataUri: png } })).status()).toBe(429);
  } finally {
    await otherPage.close();
  }
});
