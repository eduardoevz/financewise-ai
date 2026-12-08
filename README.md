# 📊 Finanzas1 Project - Sistema Integral de Análisis Financiero

Plataforma web profesional para análisis financiero automatizado, cálculo de ratios, análisis vertical/horizontal, apalancamiento, punto de equilibrio y generación de informes ejecutivos con Inteligencia Artificial (Gemini).

---

## 🚀 Cómo Replicar y Ejecutar en Cualquier Computadora

### 📋 Requisitos Previos
1. **Node.js** (Versión 18.x, 20.x o superior):
   - Descárgalo gratis desde [https://nodejs.org/](https://nodejs.org/) (se recomienda la versión **LTS**).
2. *(Opcional)* **Git** para clonar el repositorio.

---

### 💻 Método 1: Ejecución Rápida en Windows (1 Clic)
Si descargaste o copiaste la carpeta del proyecto a una PC con Windows:
1. Simplemente haz **doble clic en `iniciar_proyecto.bat`**.
2. El script automáticamente:
   - Verificará que Node.js esté instalado.
   - Creará el archivo `.env.local` si no existe.
   - Instalará todas las dependencias necesarias (`npm install`).
   - Abrirá la aplicación en tu navegador web en `http://localhost:3000`.

---

### 🍏 Método 2: Ejecución en macOS / Linux
En la terminal dentro de la carpeta del proyecto:
```bash
chmod +x iniciar_proyecto.sh
./iniciar_proyecto.sh
```

---

### 🛠️ Método 3: Comandos Manuales Estándar (Cualquier Sistema)
Si prefieres usar la consola o terminal:

1. **Instalar dependencias:**
   ```bash
   npm install
   ```

2. **Configurar variables de entorno (Opcional):**
   ```bash
   cp .env.example .env.local
   ```
   *(Edita `.env.local` y coloca tu `GEMINI_API_KEY` para activar el motor de IA)*.

3. **Iniciar en Modo Desarrollo:**
   ```bash
   npm run dev
   ```
   Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

4. **Compilar y Ejecutar en Modo Producción:**
   ```bash
   npm run build
   npm start
   ```

---

### 🐳 Método 4: Usando Docker (Opcional)
Si tienes Docker instalado:
```bash
docker compose up -d --build
```
La aplicación estará disponible de inmediato en `http://localhost:3000`.

---

## 📁 Estructura del Proyecto

- `src/app/` - Enrutamiento y páginas de la aplicación (Next.js App Router):
  - `(auth)/`, `login/`, `register/`, `welcome/` - Autenticación y gestión de perfiles de usuario.
  - `dashboard/` - Panel de control y vistas principales:
    - `upload/excel` - Importación inteligente de balances y estados de resultados desde Excel.
    - `upload/manual` y `upload/photo` - Carga manual y extracción OCR.
    - `reports` - Historial de reportes y exportación (.xlsx, .docx, .pdf).
    - `analysis` - Dashboard interactivo con los 11 módulos de análisis financiero:
      1. **Razones Financieras**: Liquidez, Actividad, Deuda y Rentabilidad.
      2. **Análisis Vertical & Horizontal**: Estructuras relativas y variaciones interanuales.
      3. **Punto de Equilibrio**: Umbral operativo en valor monetario ($) y unidades físicas (u).
      4. **Sistema DuPont**: Desglose de los 3 factores del ROE con gráfico de cascada.
      5. **Apalancamiento**: Grados de Apalancamiento GAO, GAF y GAT con análisis de sensibilidad.
      6. **Origen y Aplicación (EAF)**: Fuentes y usos de fondos entre períodos con reglas contables.
      7. **Flujo de Efectivo (EFE)**: Métodos Directo e Indirecto con conciliación de saldos.
      8. **Planeación y Presupuestos**: Presupuesto maestro trimestral (T1-T4) de ventas, compras y caja.
      9. **Estados Proforma & FER**: Estados proyectados y cálculo de Fondos Externos Necesarios.
      10. **Presupuesto Personal**: Control de finanzas personales bajo la regla 50/30/20.
      11. **Control de Inventarios**: Kárdex, valoración y alertas de punto de reorden.
- `src/ai/` - Motor de Inteligencia Artificial (Google Gemini + Genkit) para diagnósticos estratégicos y dictámenes automáticos.
- `src/components/` - Componentes reutilizables de interfaz de usuario (shadcn/ui + Tailwind CSS).
- `src/context/` & `src/hooks/` - Estado global de autenticación Firebase (`useAuth`) y notificaciones (`useToast`).
- `src/lib/` - Motor de cálculos y utilidades del sistema:
  - `finance-calculations.ts` - Fórmulas maestras de ratios, EFE dual, proforma, presupuestos, etc.
  - `financial-standardizer.ts` - Normalización y mapeo canónico de cuentas contables.
  - `financial-audit.ts` - Auditoría automática de cuadratura patrimonial.
  - `financial-export-utils.ts` - Generador de libros Excel, informes Word y reportes PDF.
  - `firebase/` - Integración con Firebase Authentication y Cloud Firestore.

---

## ❓ Preguntas Frecuentes y Solución de Problemas

#### ¿Por qué `npx build` o `npm run build` fallaba en otras computadoras?
Anteriormente, el script de compilación requería variables de entorno con sintaxis Unix (`NODE_ENV=production`), lo cual generaba errores en terminales Windows nativas. Ahora el comando está universalmente estandarizado como `next build` y es compatible con Windows, Mac y Linux sin configuración adicional.

#### ¿Necesito una clave de API para usar el sistema?
El sistema financiero (fórmulas, razones, estados de resultados, balances, apalancamiento, punto de equilibrio y exportaciones a Excel/Word/PDF) funciona **100% sin necesidad de claves**. Para activar el redactor de dictámenes con Inteligencia Artificial, solo añade una clave gratuita de [Google AI Studio](https://aistudio.google.com/app/apikey) en el archivo `.env.local`.
