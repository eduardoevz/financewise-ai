<div align="center">

# FinanceWise AI

**Convierte tus estados financieros en decisiones que puedes explicar.**

Importa un Excel, compara dos períodos y explora qué cambió en la liquidez, la rentabilidad y el flujo de efectivo. Todo en un panel en español.

[**↓ Descargar ZIP**](https://github.com/eduardoevz/financewise-ai/archive/refs/heads/main.zip) · [Instalación local](#instalación-local) · [Excel de ejemplo](./Ejemplo_Analisis_Financiero.xlsx)

`12 módulos de análisis` · `Excel, CSV y foto` · `Informes exportables`

</div>

![Cascada DuPont de FinanceWise AI con el aporte del margen, la rotación de activos y el apalancamiento a la variación del ROE](docs/assets/analisis-financiero.png)

*Captura de la aplicación con los datos ficticios de Comercial Mirador, incluidos en el Excel de ejemplo.*

## Del archivo al informe

1. **Carga tus estados.** Usa un archivo `.xlsx`, `.xls` o `.csv`, ingresa las cifras manualmente o usa la extracción por foto con Gemini.
2. **Revisa el cuadre.** Confirma las cuentas detectadas, sus importes y los dos períodos antes de guardar. Puedes corregir la clasificación en pantalla.
3. **Explica los cambios.** Compara indicadores, revisa el diagnóstico y exporta el informe para compartirlo.

![Vista de importación de FinanceWise AI con el balance y el estado de resultados del Excel de ejemplo](docs/assets/importacion-excel.png)

## Qué puedes analizar

- **Situación financiera.** Razones de liquidez, actividad, deuda y rentabilidad, análisis vertical y horizontal, DuPont y apalancamiento.
- **Operación y caja.** Punto de equilibrio, origen y aplicación de fondos y flujo de efectivo por método directo e indirecto.
- **Planeación.** Presupuestos, estados proforma y fondos externos requeridos.
- **Seguimiento.** Inventario con kárdex, presupuesto personal, historial de reportes y exportación a Excel, Word y PDF.

![Panel inicial de FinanceWise AI con las opciones para importar un Excel, capturar datos manualmente y escanear una foto](docs/assets/panel-financewise.png)

## Instalación local

Necesitas **Node.js 22 o 24** y npm. Para clonar e iniciar la aplicación, ejecuta estos comandos en la terminal.

```bash
git clone https://github.com/eduardoevz/financewise-ai.git
cd financewise-ai
npm ci
npm run dev
```

Si descargaste el ZIP, empieza en `npm ci` desde la carpeta que descomprimiste. Abre [localhost:3000](http://localhost:3000) y prueba el [Excel de ejemplo](./Ejemplo_Analisis_Financiero.xlsx). Trae un balance general y un estado de resultados para comparar **2025 y 2024** en córdobas.

<details>
<summary><strong>Configurar Firebase y Gemini</strong></summary>

Para guardar datos en tu propio proyecto, habilita **Authentication con correo y contraseña** y **Cloud Firestore**. Crea un archivo `.env.local` en la raíz con estos campos y completa la configuración de tu app web de Firebase.

```dotenv
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
GEMINI_API_KEY=
```

Configura `GEMINI_API_KEY` para generar diagnósticos y extraer cifras desde fotos. Puedes obtenerla en [Google AI Studio](https://aistudio.google.com/app/apikey).

Publica las reglas en **tu propio proyecto** con su ID explícito.

```bash
npx firebase-tools deploy --only firestore:rules --project TU_PROYECTO
```

Las reglas incluidas limitan el acceso a los documentos a su cuenta propietaria. El navegador usa la configuración web de Firebase. Mantén la clave de Gemini y cualquier archivo del SDK de administración fuera de Git.

</details>

<details>
<summary><strong>Pruebas y compilación</strong></summary>

```bash
npm run test:unit
npm run typecheck
npm run build
```

Con el servidor en el puerto 3000, usa `npm test` para ejecutar la suite completa.

</details>

---

**Tecnología** · Next.js · TypeScript · Firebase · Genkit · Gemini

**Equipo** · [Eduardo Velásquez](https://github.com/eduardoevz) · [Francisco Pilarte](https://github.com/franciscopilarte)
