**FinanceWise AI**

# De tus estados financieros a una decisión clara

Compara dos períodos, detecta qué cambió en tu negocio y exporta un informe para compartirlo.

[**Abrir FinanceWise AI**](https://financewise-ai.vercel.app/) · [Descargar Excel de ejemplo](https://github.com/eduardoevz/financewise-ai/raw/refs/heads/main/Ejemplo_Analisis_Financiero.xlsx)

La versión web requiere una cuenta. [Sigue la prueba guiada](#prueba-guiada-con-el-excel-de-ejemplo).

[![Monitor en perspectiva con el gráfico DuPont de FinanceWise AI sobre un fondo azul noche con luces cian y esmeralda. Abre la captura completa del análisis.](docs/assets/portada-financewise.webp)](docs/assets/analisis-financiero.png)

## Prueba guiada con el Excel de ejemplo

El archivo contiene el balance general y el estado de resultados de Comercial Mirador, una empresa ficticia, para **2024 y 2025**. Las cifras están en córdobas (NIO).

### 1. Carga tus estados financieros

Descarga el Excel de ejemplo desde el enlace de arriba. Inicia sesión y, en el panel, selecciona **Importar Archivo** y carga `Ejemplo_Analisis_Financiero.xlsx`.

![Panel de carga con las opciones de entrada manual, importación de Excel y escaneo de fotos](docs/assets/panel-financewise.png)

### 2. Valida el balance

Comprueba que aparezca **Balance Cuadrado** y pulsa **Guardar y Analizar**. En el Excel, 2025 es el período actual y 2024 el anterior.

![Validación del balance general con el estado Balance Cuadrado y los importes de ambos períodos](docs/assets/importacion-excel.png)

### 3. Explica qué cambió con DuPont

En el reporte, abre **4. Sistema DuPont** y busca el gráfico de cascada del ROE.

![Gráfico de cascada DuPont con el ROE de ambos períodos y el aporte de sus tres factores](docs/assets/analisis-financiero.png)

El resultado esperado es un aumento del ROE del **30,00 % en 2024 al 30,11 % en 2025**. La mejora del margen neto compensó los efectos negativos de la rotación de activos y del apalancamiento.

[**Ver el informe de ejemplo en PDF**](docs/assets/informe-comercial-mirador.pdf). Los importes que la plantilla marca con `$` están en córdobas (NIO).

Para generar tu copia, selecciona **Exportar Reporte → Imprimir / PDF (.pdf)** y luego **Guardar como PDF** en el diálogo de impresión.

## Qué puedes analizar

- **Compara dos períodos.** Identifica cambios en la liquidez, el endeudamiento y la rentabilidad.
- **Explica cambios en la rentabilidad.** Desglosa la variación del ROE por margen, rotación de activos y apalancamiento.
- **Exporta informes.** Comparte resultados en Excel, Word o PDF.

<details>
<summary><strong>Ver los módulos de análisis</strong></summary>

- **Situación financiera.** Razones de liquidez, actividad, deuda y rentabilidad, análisis vertical y horizontal, DuPont y apalancamiento.
- **Operación y caja.** Punto de equilibrio, origen y aplicación de fondos y flujo de efectivo por método directo e indirecto.
- **Planeación.** Presupuestos, estados proforma y fondos externos requeridos.
- **Seguimiento.** Inventario con kárdex, presupuesto personal e historial de reportes.

</details>

## Instalación local

### 1. Instala las dependencias

Necesitas **Node.js 22 o 24** y npm.

```bash
git clone https://github.com/eduardoevz/financewise-ai.git
cd financewise-ai
npm ci
```

También puedes [descargar el código fuente (ZIP)](https://github.com/eduardoevz/financewise-ai/archive/refs/heads/main.zip) y ejecutar `npm ci` desde la carpeta que descomprimiste.

### 2. Configura el acceso y el almacenamiento

El panel usa Firebase Authentication para iniciar sesión y Firestore para guardar los estados y los reportes. Configura tu propio proyecto de Firebase antes de importar datos desde la instalación local.

<details>
<summary><strong>Configurar Firebase</strong></summary>

Habilita **Authentication con correo y contraseña** y **Cloud Firestore**. Crea un archivo `.env.local` en la raíz con estos campos y completa la configuración de tu app web de Firebase.

```dotenv
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
```

Publica las reglas en **tu propio proyecto** con su ID explícito.

```bash
npx firebase-tools deploy --only firestore:rules --project TU_PROYECTO
```

Las reglas incluidas limitan el acceso a los documentos a su cuenta propietaria. El navegador usa la configuración web de Firebase. Mantén cualquier archivo del SDK de administración fuera de Git.

</details>

### 3. Inicia el servidor local

```bash
npm run dev
```

Abre [localhost:3000](http://localhost:3000), inicia sesión o crea una cuenta en tu proyecto de Firebase y sigue la [prueba guiada](#prueba-guiada-con-el-excel-de-ejemplo) con el [archivo incluido](./Ejemplo_Analisis_Financiero.xlsx).

### 4. Habilita Gemini si quieres usar IA

Gemini permite generar diagnósticos con IA y extraer cifras de fotos. Cuando Gemini no está disponible, el reporte financiero usa un diagnóstico basado en los cálculos de la aplicación.

<details>
<summary><strong>Configurar Gemini</strong></summary>

Para generar diagnósticos y extraer cifras desde fotos, obtén una clave en [Google AI Studio](https://aistudio.google.com/app/apikey) y agrégala al archivo `.env.local`.

```dotenv
GEMINI_API_KEY=
```

Reinicia el servidor después de guardar el archivo y mantén la clave de Gemini fuera de Git.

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
