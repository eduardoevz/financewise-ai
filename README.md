**FinanceWise AI**

# De tus estados financieros a una decisión clara

Compara dos períodos, detecta qué cambió en tu negocio y exporta un informe para compartirlo.

[**Abrir FinanceWise AI**](https://financewise-ai.vercel.app/) · [Descargar Excel de ejemplo](https://github.com/eduardoevz/financewise-ai/raw/refs/heads/main/Ejemplo_Analisis_Financiero.xlsx)

Inicia sesión o crea una cuenta para importar el Excel y probar el análisis.

[![Monitor en perspectiva con el gráfico DuPont de FinanceWise AI sobre un fondo azul noche con luces cian y esmeralda. Abre la captura completa del análisis.](docs/assets/portada-financewise.webp)](docs/assets/analisis-financiero.png)

## Del archivo al informe

Las capturas usan los datos ficticios de Comercial Mirador incluidos en el Excel de ejemplo.

### 1. Carga tus estados financieros

Importa un archivo Excel o CSV, ingresa las cifras a mano o escanea una foto.

![Panel de carga con las opciones de entrada manual, importación de Excel y escaneo de fotos](docs/assets/panel-financewise.png)

### 2. Valida el balance

Comprueba que el balance cuadre y corrige la clasificación de las cuentas antes de guardar.

![Validación del balance general con el estado Balance Cuadrado y los importes de ambos períodos](docs/assets/importacion-excel.png)

### 3. Explica qué cambió con DuPont

Consulta cuánto aportaron el margen neto, la rotación de activos y el apalancamiento al cambio en el ROE.

![Gráfico de cascada DuPont con el ROE de ambos períodos y el aporte de sus tres factores](docs/assets/analisis-financiero.png)

En el ejemplo, el ROE subió del **30,00 % al 30,11 %**. La mejora del margen neto compensó los efectos negativos de la rotación de activos y del apalancamiento.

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

Necesitas **Node.js 22 o 24** y npm. Para clonar e iniciar la aplicación, ejecuta estos comandos en la terminal.

```bash
git clone https://github.com/eduardoevz/financewise-ai.git
cd financewise-ai
npm ci
npm run dev
```

También puedes [descargar el código fuente (ZIP)](https://github.com/eduardoevz/financewise-ai/archive/refs/heads/main.zip) y empezar en `npm ci` desde la carpeta que descomprimiste. Abre [localhost:3000](http://localhost:3000) y prueba el [Excel de ejemplo](./Ejemplo_Analisis_Financiero.xlsx). Trae un balance general y un estado de resultados para comparar **2025 y 2024** en córdobas.

<details>
<summary><strong>Configurar Firebase</strong></summary>

Para guardar datos en tu propio proyecto, habilita **Authentication con correo y contraseña** y **Cloud Firestore**. Crea un archivo `.env.local` en la raíz con estos campos y completa la configuración de tu app web de Firebase.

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

<details>
<summary><strong>Configurar Gemini</strong></summary>

Para generar diagnósticos y extraer cifras desde fotos, obtén una clave en [Google AI Studio](https://aistudio.google.com/app/apikey) y agrégala al archivo `.env.local`.

```dotenv
GEMINI_API_KEY=
```

Mantén la clave de Gemini fuera de Git.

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
