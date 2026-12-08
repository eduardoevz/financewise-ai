/**
 * Flexible Account Normalization and Semantic Matcher
 * Handles diacritics removal, casing, singular/plural variations,
 * code prefixes, typos, and financial synonym resolution.
 */

export function normalizeAccountText(text: string): string {
  if (!text) return '';
  let str = String(text);

  // 1. Lowercase and trim
  str = str.toLowerCase().trim();

  // 2. Remove diacritics / accents (e.g. á -> a, é -> e, í -> i, ó -> o, ú -> u, ü -> u, ñ -> n)
  str = str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  // 3. Remove accounting code prefixes (e.g., "1.1.01", "101-01", "01.", "1. ", "( - )")
  str = str.replace(/^[\s\(\)\-\*\+\#\d\.\:\;\,\_\/]+/g, '');

  // 4. Replace punctuation, underscores, dashes, slashes with single spaces
  str = str.replace(/[\_\-\/\:\;\,\.\(\)\[\]\{\}\\\*\+\=\?\!\<\>\#\$\%\&\@\"]+/g, ' ');

  // 5. Replace multiple spaces with single space and trim
  return str.replace(/\s+/g, ' ').trim();
}

/**
 * Strips common Spanish plural suffixes for root-level comparison
 * (e.g. 'inventarios' -> 'inventario', 'mercancias' -> 'mercancia', 'clientes' -> 'cliente')
 */
export function getWordRoot(word: string): string {
  let w = normalizeAccountText(word);
  if (w.endsWith('es') && w.length > 4) {
    w = w.slice(0, -2);
  } else if (w.endsWith('s') && w.length > 3 && !w.endsWith('is') && !w.endsWith('as')) {
    w = w.slice(0, -1);
  } else if (w.endsWith('as') && w.length > 4) {
    w = w.slice(0, -1);
  }
  return w;
}

/**
 * Levenshtein distance for fuzzy matching typos (e.g. "invntario" vs "inventario")
 */
export function levenshteinDistance(a: string, b: string): number {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

/**
 * Checks if a candidate account name matches any target keyword or regex
 */
export function isAccountMatch(rawCandidate: string, patterns: (string | RegExp)[]): boolean {
  if (!rawCandidate) return false;
  const normalizedCandidate = normalizeAccountText(rawCandidate);
  if (!normalizedCandidate) return false;

  const candidateRoot = getWordRoot(normalizedCandidate);
  const candidateTokens = normalizedCandidate.split(' ').filter(Boolean);

  for (const pattern of patterns) {
    if (pattern instanceof RegExp) {
      if (pattern.test(rawCandidate) || pattern.test(normalizedCandidate)) {
        return true;
      }
      continue;
    }

    if (typeof pattern === 'string') {
      const normalizedTarget = normalizeAccountText(pattern);
      if (!normalizedTarget) continue;

      // 1. Exact match
      if (normalizedCandidate === normalizedTarget) return true;

      // 2. Root match (handles plural/singular for single words)
      const targetRoot = getWordRoot(normalizedTarget);
      if (candidateRoot === targetRoot) return true;

      // 3. Substring inclusion: candidate includes target phrase
      if (normalizedCandidate.includes(normalizedTarget)) {
        return true;
      }

      // 4. Token-level matching (all target tokens present in candidate)
      const targetTokens = normalizedTarget.split(' ').filter(Boolean);
      if (targetTokens.length > 1) {
        const allTokensPresent = targetTokens.every(tToken => {
          const tRoot = getWordRoot(tToken);
          return candidateTokens.some(cToken => cToken === tToken || getWordRoot(cToken) === tRoot);
        });
        if (allTokensPresent) return true;
      }

      // 5. Fuzzy match for single words with length >= 5 allowing 1 edit
      if (targetTokens.length === 1 && candidateTokens.length === 1) {
        const t = targetTokens[0];
        const c = candidateTokens[0];
        if (Math.abs(t.length - c.length) <= 1 && t.length >= 5) {
          if (levenshteinDistance(t, c) <= 1) return true;
        }
      }
    }
  }

  return false;
}

/**
 * Standard Semantic Groups and Synonyms for Financial Analysis
 */
export const FINANCIAL_ACCOUNT_PATTERNS = {
  efectivo: [
    'efectivo', 'caja', 'banco', 'bancos', 'disponible', 'tesoreria',
    'equivalentes de efectivo', 'caja y bancos', 'caja chica', 'fondos disponibles',
    /efectivo/i, /caja/i, /banco/i, /disponible/i, /tesoreria/i
  ],
  cuentasPorCobrar: [
    'clientes', 'cliente', 'cuentas por cobrar', 'cuenta por cobrar', 'cuentas x cobrar',
    'cxc', 'deudores', 'deudor', 'deudores comerciales', 'deudores diversos',
    'documentos por cobrar', 'doctos por cobrar', 'efectos por cobrar', 'cartera',
    'cartera de creditos', 'facturas por cobrar', 'clientes nacionales', 'clientes extranjeros',
    /cuenta.*cobrar/i, /cxc/i, /cliente/i, /deudor/i, /docto.*cobrar/i, /documento.*cobrar/i, /cartera/i
  ],
  inventario: [
    'inventario', 'inventarios', 'mercancias', 'mercancia', 'mercaderias', 'mercaderia',
    'existencias', 'existencia', 'almacen', 'almacenes', 'stock', 'materias primas',
    'materia prima', 'productos terminados', 'producto terminado', 'produccion en proceso',
    'inventario de mercancias', 'inventario final', 'inventario inicial', 'inventarios netos',
    /inventar/i, /mercanc/i, /mercader/i, /almacen/i, /existenc/i, /stock/i, /materia.*prima/i, /producto.*terminado/i
  ],
  activoCirculante: [
    'total activo circulante', 'total activos circulantes', 'total activo corriente', 'total activos corrientes',
    'activo circulante', 'activos circulantes', 'activo corriente', 'activos corrientes',
    'total de activos circulantes', 'total de activos corrientes', 'suma activo circulante',
    /total.*activo.*(circulante|corriente)/i, /^activo.*(circulante|corriente)/i, /suma.*activo.*(circulante|corriente)/i
  ],
  activoCirculanteSubaccounts: [
    'caja', 'banco', 'bancos', 'efectivo', 'efectivo y equivalentes', 'equivalentes de efectivo', 'clientes', 'cliente', 'cuentas por cobrar', 'cuentas por cobrar comerciales',
    'estimacion cuentas incobrables', 'estimacion para cuentas incobrables', 'estimacion de cuentas incobrables', 'cuentas incobrables',
    'inventarios', 'inventario', 'mercancias', 'mercancia', 'almacen', 'deudores', 'deudores diversos', 'anticipos', 'pagos anticipados',
    'gastos pagados por anticipado', 'seguros pagados por anticipado', 'inversiones temporales', 'valores negociables',
    'iva por cobrar', 'otras cuentas por cobrar', 'impuestos por recuperar', 'otros activos no financieros', 'activos no financieros',
    /caja/i, /banco/i, /efectivo/i, /cliente/i, /cobrar/i, /inventar/i, /mercanc/i, /anticip/i, /deudor/i, /almacen/i, /existenc/i, /incobrable/i, /estimaci.*(cuenta|cobrar|incobrable)/i, /recuperar/i, /a.*favor/i
  ],
  activoNoCirculante: [
    'total activo no circulante', 'total activos no circulantes', 'total activo no corriente', 'total activos no corrientes',
    'total activo fijo', 'total activos fijos', 'activo no circulante', 'activos no circulantes',
    'activo no corriente', 'activos no corrientes', 'activo fijo', 'activos fijos',
    'total de activos no circulantes', 'total de activos fijos', 'total propiedad planta y equipo', 'total otros activos no corrientes',
    /total.*activo.*(no_corriente|no_circulante|fijo)/i, /^activo.*(no_corriente|no_circulante|fijo)/i, /total.*propiedad.*planta/i, /total.*otros.*activos.*no/i
  ],
  activoNoCirculanteSubaccounts: [
    'propiedad planta y equipo', 'maquinaria y equipo', 'inmuebles maquinaria y equipo', 'terrenos', 'terreno', 'edificios', 'edificio', 'edificios y equipos', 'edificios y equipos neto', 'equipo de oficina', 'equipo de oficina y otros equipos', 'equipo de transporte', 'vehiculos', 'vehiculos equipo de transporte', 'equipo de computo', 'depreciacion acumulada', 'activos intangibles',
    'construcciones en proceso', 'construccion en proceso', 'propiedades de inversion', 'propiedad de inversion', 'activos por derechos de uso', 'derechos de uso', 'credito mercantil', 'activos intangibles distintos al credito mercantil', 'activos por impuestos diferidos', 'impuestos por recuperar a largo plazo', 'otros activos financieros no corrientes',
    /propiedad/i, /planta/i, /equipo/i, /maquinaria/i, /vehiculo/i, /transporte/i, /terreno/i, /edificio/i, /inmueble/i, /intangible/i, /depreciaci/i, /amortizaci/i, /construcci/i, /proceso/i, /obra/i, /inversion/i, /credito.*mercantil/i, /plusvalia/i, /goodwill/i, /derecho.*uso/i
  ],
  activoTotal: [
    'total activo', 'total de activos', 'total activos', 'suma del activo', 'suma activo',
    'activo total', 'activos totales', 'total del activo',
    /total.*activo/i, /suma.*activo/i, /activo.*total/i
  ],
  pasivoCirculante: [
    'total pasivo circulante', 'total pasivos circulantes', 'total pasivo corriente', 'total pasivos corrientes',
    'pasivo circulante', 'pasivos circulantes', 'pasivo corriente', 'pasivos corrientes',
    'total de pasivos circulantes', 'total de pasivos corrientes', 'pasivo a corto plazo',
    'total pasivo a corto plazo', 'suma pasivo circulante',
    /total.*pasivo.*(circulante|corriente|corto)/i, /^pasivo.*(circulante|corriente|corto)/i, /suma.*pasivo.*(circulante|corriente)/i
  ],
  pasivoCirculanteSubaccounts: [
    'proveedores', 'proveedor', 'cuentas por pagar', 'cuentas por pagar comerciales', 'cuenta por pagar', 'cxp',
    'cuentas por pagar a partes relacionadas', 'pasivos acumulados e ingresos diferidos', 'iva por pagar', 'retenciones por pagar', 'otras cuentas por pagar', 'impuesto sobre la renta por pagar', 'pasivos por arrendamientos a corto plazo', 'otras provisiones a corto plazo', 'provisiones a corto plazo',
    'documentos por pagar', 'documentos por pagar a corto plazo', 'doctos por pagar', 'acreedores', 'acreedores diversos', 'impuestos por pagar', 'impuesto por pagar', 'sueldos por pagar', 'gastos acumulados por pagar',
    /proveedor/i, /cuenta.*pagar/i, /cxp/i, /documento.*pagar/i, /docto.*pagar/i, /acreedor/i, /impuesto.*pagar/i, /isr.*pagar/i, /iva.*pagar/i, /retencion/i, /sueldo.*pagar/i, /gasto.*acumulado/i, /pasivo.*acumulado/i, /ingreso.*diferido/i, /partes.*relacionadas/i, /arrendamiento.*(corto|cp)/i, /provision/i
  ],
  pasivoNoCirculante: [
    'total pasivo no circulante', 'total pasivos no circulantes', 'total pasivo no corriente', 'total pasivos no corrientes',
    'total pasivo fijo', 'total pasivo a largo plazo', 'total pasivos a largo plazo',
    'pasivo no circulante', 'pasivos no circulantes', 'pasivo no corriente', 'pasivos no corrientes',
    'pasivo a largo plazo', 'pasivos a largo plazo', 'deuda a largo plazo',
    /total.*pasivo.*(no_corriente|largo_plazo|fijo|no_circulante)/i, /^pasivo.*(no_corriente|largo_plazo|no_circulante)/i
  ],
  pasivoNoCirculanteSubaccounts: [
    'prestamos bancarios lp', 'prestamos bancarios a largo plazo', 'prestamos bancarios', 'hipotecas por pagar', 'bonos por pagar', 'deuda lp', 'documentos por pagar lp', 'documentos por pagar a largo plazo',
    'proveedores y otras cuentas por pagar a largo plazo', 'impuestos por pagar a largo plazo', 'pasivos por arrendamientos a largo plazo', 'provisiones por beneficios a los empleados', 'beneficios a los empleados', 'pasivo por impuestos diferidos',
    /largo.*plazo/i, /hipoteca/i, /bonos/i, /deuda.*lp/i, /prestamo/i, /arrendamiento.*(largo|lp)/i, /beneficio.*empleado/i, /laboral/i, /pasivo.*impuesto.*diferido/i
  ],
  pasivoTotal: [
    'total pasivo', 'total de pasivos', 'total pasivos', 'suma del pasivo', 'suma pasivo',
    'pasivo total', 'pasivos totales', 'total del pasivo',
    /total.*pasivo/i, /suma.*pasivo/i, /pasivo.*total/i
  ],
  capitalContable: [
    'total capital contable', 'total patrimonio', 'total patrimonio neto', 'capital contable',
    'patrimonio neto', 'total capital y reservas', 'patrimonio total',
    /total.*(capital|patrimonio)/i, /^capital.*contable/i, /^patrimonio.*neto/i
  ],
  capitalContableSubaccounts: [
    'capital social', 'patrimonio', 'capital y reservas', 'utilidades retenidas', 'utilidades acumuladas', 'utilidades acumuladas incluye la utilidad del ejercicio', 'resultado del ejercicio', 'superavit', 'reserva legal', 'acciones preferentes', 'acciones comunes',
    'prima en emision de acciones', 'otros resultados integrales acumulados', 'otro resultado integral', 'resultados integrales acumulados',
    /capital.*social/i, /accion/i, /reserva/i, /utilidad.*retenida/i, /utilidad.*acumulada/i, /resultado.*ejercicio/i, /prima.*emision/i, /resultado.*integral/i, /superavit/i, /ori\b/i
  ],
  ventas: [
    'ventas netas', 'ventas', 'ventas totales', 'ventas brutas', 'ingresos operacionales',
    'ingresos operativos', 'ingresos por actividades ordinarias', 'ingresos totales',
    'ingresos por ventas', 'ingresos netos', 'ingresos', 'facturacion', 'total ingresos',
    'ingreso por ventas', 'ingresos de operacion', 'ingreso de actividades ordinarias', 'ingresos por arrendamiento', 'otros ingresos',
    /ventas.*neta/i, /ventas/i, /ingreso.*oper/i, /ingreso.*ordina/i, /ingreso.*tot/i, /ingreso.*vent/i, /ingreso.*neto/i, /ingreso/i, /facturaci/i, /actividades.*ordinarias/i, /arrendamiento/i
  ],
  costoVentas: [
    'costo de ventas', 'costo ventas', 'costo de lo vendido', 'costo de mercancia vendida',
    'costo de mercancias vendidas', 'costos de ventas', 'costo de venta', 'costo mercaderias',
    'costo de servicios',
    /costo.*venta/i, /costo.*vendid/i, /costo.*mercanc/i, /costo.*producci/i, /costo.*servicio/i
  ],
  utilidadBruta: [
    'utilidad bruta', 'margen bruto', 'ganancia bruta', 'resultado bruto', 'beneficio bruto', 'utilidad bruta en ventas',
    /utilidad.*bruta/i, /ganancia.*bruta/i, /margen.*bruto/i
  ],
  gastosOperativos: [
    'total gastos de operacion', 'total gastos de administracion y ventas', 'total gastos operativos',
    'total gastos operacionales', 'gastos de operacion', 'gastos operativos', 'gastos operacionales',
    'gastos generales y administrativos', 'gastos de administracion y ventas', 'total gasto de operacion',
    /total.*gasto.*operaci/i, /total.*gasto.*(admin|venta)/i, /^gastos.*operaci/i, /^gastos.*operat/i
  ],
  gastosOperativosSubaccounts: [
    'gastos de administracion', 'gastos de venta', 'gastos administrativos', 'gastos de comercializacion',
    'gastos de mercadeo', 'depreciacion', 'depreciacion y amortizacion', 'sueldos y salarios', 'otros gastos', 'otros ingresos de operacion',
    /gasto.*admin/i, /gasto.*vent/i, /gasto.*comercia/i, /depreciaci/i, /amortizaci/i
  ],
  utilidadOperativa: [
    'utilidad de operacion', 'utilidad operativa', 'resultado operativo', 'ebit',
    'ganancia operativa', 'resultado de explotacion', 'beneficio operativo', 'utilidad operacional',
    /utilidad.*operaci/i, /utilidad.*operacional/i, /resultado.*operat/i, /^ebit$/i
  ],
  gastosFinancieros: [
    'gastos financieros intereses', 'gastos financieros (intereses)', 'gastos financieros', 'costos financieros',
    'intereses', 'gastos por intereses', 'intereses pagados', 'resultado financiero', 'otros egresos', 'total otros egresos neto', 'total otros egresos',
    /gasto.*financier/i, /costo.*financier/i, /gasto.*interes/i, /interes.*pagad/i, /^interes/i, /otro.*egreso/i, /egreso/i
  ],
  utilidadAntesImpuestos: [
    'utilidad antes de impuestos', 'utilidad antes impuestos', 'resultado antes de impuestos',
    'ebt', 'ganancia antes de impuestos', 'utilidad antes de i/r', 'utilidad antes de ir',
    /utilidad.*antes.*impuesto/i, /resultado.*antes/i, /^ebt$/i, /\bi\s*\/\s*r\b/i, /antes.*de.*i.*r/i
  ],
  impuestos: [
    'impuestos', 'impuesto', 'impuesto sobre la renta', 'impuestos sobre la renta', 'isr', 'impuesto a las ganancias',
    'impuestos a las ganancias', 'provision para impuestos', 'gasto por impuesto a la renta', 'gasto por impuestos',
    'impuesto a la renta', 'impuestos a la utilidad', 'impuesto a la utilidad',
    /^impuesto(s)?$/i, /impuesto.*renta/i, /impuesto.*ganancia/i, /impuesto.*utilidad/i, /^isr$/i, /gasto.*impuesto/i, /provision.*impuesto/i
  ],
  utilidadNeta: [
    'utilidad neta', 'utilidad del ejercicio', 'resultado del ejercicio', 'ganancia neta',
    'resultado neto', 'beneficio neto', 'ganancia del periodo', 'utilidad neta del ejercicio',
    /utilidad.*neta/i, /resultado.*ejercicio/i, /ganancia.*neta/i, /resultado.*neto/i
  ]
};

/**
 * Palabras que identifican sin ambiguedad una cuenta del BALANCE GENERAL
 * (activo, pasivo o patrimonio), aunque su nombre contenga palabras que
 * tambien aparecen en el Estado de Resultados ("impuesto", "ingreso",
 * "arrendamiento", "utilidad", o "venta" dentro de "inVENTArio").
 */
const STRONG_BALANCE_PATTERNS: RegExp[] = [
  /\bactivos?\b/, /\bpasivos?\b/, /\bpatrimonio\b/, /capital social/, /prima .*emision/,
  /resultados? integral/, /utilidad(es)? (retenida|acumulada)/, /\breserva/,
  /por cobrar/, /por pagar/, /por recuperar/, /\ba favor\b/, /diferid/, /anticipad/,
  /\binventari/, /\bexistencias?\b/, /\balmacen/,
  /\bcaja\b/, /\bbancos?\b/, /equivalentes? de efectivo/, /\bclientes?\b/, /\bdeudor/,
  /\bproveedor/, /\bacreedor/, /\bretencion/, /\bhipoteca/, /\bprestamos?\b/, /\bbonos\b/,
  /(corto|largo) plazo/, /provision(es)? por beneficio/, /beneficios? a (los )?empleados/,
  /credito mercantil/, /derechos? de uso/, /construcci\w* en proceso/,
  /propiedad(es)?,? (planta|de inversion)/, /\bterrenos?\b/, /\bedificios?\b/, /\bvehiculos?\b/,
  /equipo de (oficina|transporte|computo|reparto)/, /maquinaria/,
  /(depreciaci|amortizaci)\w* acumulada/, /\bintangibles?\b/
];

/** Cuentas que empiezan como partida de resultados (gasto, costo, ingreso, venta...). */
const INCOME_STATEMENT_PREFIX = /^(gastos?|costos?|ingresos?|ventas?|utilidad (bruta|neta|operacional|de operacion|antes)|perdida)\b/;

/**
 * true si el nombre corresponde claramente a una cuenta de Balance General.
 * Ej.: "Inventario", "Impuesto sobre la renta por pagar", "Activos por impuestos diferidos",
 *      "Pasivos por arrendamientos a largo plazo", "Utilidades acumuladas (incluye ...)".
 * false para "Gasto por impuestos diferidos", "Ingresos por arrendamiento", "Costo de ventas".
 */
export function isStrongBalanceSheetAccount(name: string): boolean {
  const norm = normalizeAccountText(name);
  if (!norm) return false;
  if (INCOME_STATEMENT_PREFIX.test(norm)) return false;
  return STRONG_BALANCE_PATTERNS.some(p => p.test(norm));
}

export const slugify = (text: string) => {
  if (!text) return '';
  const normalized = normalizeAccountText(text);
  return normalized.replace(/\s+/g, '_').replace(/^_|_$/g, '');
};
