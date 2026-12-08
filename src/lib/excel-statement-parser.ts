/**
 * Lector de estados financieros desde Excel.
 * Extrae filas (cuenta, periodo actual, periodo anterior) de cualquier hoja
 * y las clasifica en Balance General o Estado de Resultados.
 */
import * as XLSX from 'xlsx';
import { isAccountMatch, FINANCIAL_ACCOUNT_PATTERNS, isStrongBalanceSheetAccount, normalizeAccountText } from './finance-accounts';
import { readFinancialAmount } from './financial-sanitizer';

function readCell(value: unknown): number | string | undefined {
  const amount = readFinancialAmount(value);
  return Number.isNaN(amount) ? String(value) : amount;
}

export interface ExtractedRow {
  name: string;
  periodoActual?: number | string;
  periodoAnterior?: number | string;
}

/**
 * Dynamic mapping classifier using semantic vocabulary, fuzzy matching and accounting patterns
 */
export function classifyFinancialAccount(name: string): 'income' | 'balance' {
  // 0. Cuentas inequivocas de balance (activo / pasivo / patrimonio).
  //    Evita que "Inventario" (contiene "venta"), "Pasivos por arrendamientos",
  //    "Activos por impuestos diferidos" o "Utilidades acumuladas" se manden a resultados.
  if (isStrongBalanceSheetAccount(name)) {
    return 'balance';
  }

  // 1. Explicit Taxes Payable / Liabilities with 'pagar' -> Balance Sheet
  if (isAccountMatch(name, [/pagar/i, /cxp/i, /por.*pagar/i, /impuesto.*pagar/i, /isr.*pagar/i, /iva.*pagar/i, /retencion/i])) {
    return 'balance';
  }

  // 2. Explicit Tax Expense (Nominal Income Statement Account) -> Income Statement
  if (isAccountMatch(name, [
    /^impuesto(s)?$/i,
    /impuesto.*renta/i,
    /impuestos.*renta/i,
    /impuesto.*ganancia/i,
    /^isr$/i,
    /gasto.*impuesto/i,
    /provision.*impuesto/i,
    ...FINANCIAL_ACCOUNT_PATTERNS.impuestos,
  ])) {
    return 'income';
  }

  // 3. Other Explicit Income Statement accounts
  const isIncome = isAccountMatch(name, [
    ...FINANCIAL_ACCOUNT_PATTERNS.ventas,
    ...FINANCIAL_ACCOUNT_PATTERNS.costoVentas,
    ...FINANCIAL_ACCOUNT_PATTERNS.utilidadBruta,
    ...FINANCIAL_ACCOUNT_PATTERNS.gastosOperativos,
    ...FINANCIAL_ACCOUNT_PATTERNS.gastosOperativosSubaccounts,
    ...FINANCIAL_ACCOUNT_PATTERNS.utilidadOperativa,
    ...FINANCIAL_ACCOUNT_PATTERNS.gastosFinancieros,
    ...FINANCIAL_ACCOUNT_PATTERNS.utilidadAntesImpuestos,
    ...FINANCIAL_ACCOUNT_PATTERNS.impuestos,
    ...FINANCIAL_ACCOUNT_PATTERNS.utilidadNeta,
    /venta/i, /costo/i, /gasto/i, /ebit/i, /ebt/i,
    /depreciaci/i, /amortizaci/i,
    /impuesto.*renta/i, /isr/i, /impuesto.*ganancia/i,
    /interes/i,
    /sueldo/i, /salario/i, /honorario/i, /alquiler/i, /publicidad/i, /comision/i, /mantenimiento/i,
    /servicio.*publico/i, /flete/i, /seguro/i, /perdida/i, /ganancia/i, /otros.*ingreso/i, /otros.*gasto/i
  ]);

  if (isIncome) {
    return 'income';
  }

  // 4. Default Balance accounts
  return 'balance';
}

/**
 * Extracts structured account rows from a 2D sheet array supporting:
 * - Side-by-side multiple tables (e.g. Balance on left columns, Estado de Resultados on right columns)
 * - Stacked tables in the same sheet
 * - Standard 3-column / 4-column formats (Code, Account Name, Actual, Anterior)
 * - Automatic year sorting (higher year = actual)
 */
export function extractAllTablesFromSheet(rows: any[][]): ExtractedRow[] {
  if (!rows || rows.length === 0) return [];

  const nonEmptyRows = rows.filter(r => Array.isArray(r) && r.some(cell => cell !== null && cell !== undefined && String(cell).trim() !== ''));
  if (nonEmptyRows.length === 0) return [];

  const maxCols = Math.max(...nonEmptyRows.map(r => r.length));
  if (maxCols === 0) return [];

  const columnBlocks: { nameCol: number; actualCol: number; anteriorCol: number; startRow: number }[] = [];
  const candidateHeaders: { rowIdx: number; nameCol: number; actualCol: number; anteriorCol: number }[] = [];

  // Strategy 1: Look for explicit header rows across all columns in top 30 rows
  for (let r = 0; r < Math.min(30, nonEmptyRows.length); r++) {
    const row = nonEmptyRows[r];
    const yearCols: { col: number; year: number }[] = [];
    const nameCols: number[] = [];
    const actualCols: number[] = [];
    const anteriorCols: number[] = [];

    for (let c = 0; c < row.length; c++) {
      const cell = String(row[c] || '').trim().toLowerCase();
      if (!cell) continue;

      if (/^(cuenta|concepto|descripci|partida|rubro|nombre|detalle|item|rubros|código y cuenta|cuentas)/i.test(cell)) {
        nameCols.push(c);
      } else if (/\b(actual|presente|corriente|cierre|año actual)\b/i.test(cell) || (cell.includes('periodo') && cell.includes('actual'))) {
        actualCols.push(c);
      } else if (/\b(anterior|previo|pasado|año anterior)\b/i.test(cell) || (cell.includes('periodo') && cell.includes('anterior'))) {
        anteriorCols.push(c);
      }

      const yearMatch = cell.match(/\b(19\d\d|20\d\d)\b/);
      if (yearMatch) {
        yearCols.push({ col: c, year: parseInt(yearMatch[1], 10) });
      }
    }

    if (nameCols.length > 0) {
      for (const nCol of nameCols) {
        const nextNCol = nameCols.find(x => x > nCol) ?? maxCols;
        const localYears = yearCols.filter(y => y.col > nCol && y.col < nextNCol).sort((a, b) => b.year - a.year);
        const localActual = actualCols.find(a => a > nCol && a < nextNCol);
        const localAnterior = anteriorCols.find(a => a > nCol && a < nextNCol);

        let act = -1;
        let ant = -1;

        if (localYears.length >= 2) {
          act = localYears[0].col;
          ant = localYears[1].col;
        } else if (localActual !== undefined && localAnterior !== undefined) {
          act = localActual;
          ant = localAnterior;
        } else if (localYears.length === 1) {
          act = localYears[0].col;
          ant = localAnterior ?? -1;
        } else if (localActual !== undefined) {
          act = localActual;
        } else {
          act = nCol + 1;
          ant = nCol + 2;
        }

        if (act >= 0 && act !== nCol && ant !== nCol && act !== ant && act < maxCols && ant < maxCols) {
          candidateHeaders.push({ rowIdx: r, nameCol: nCol, actualCol: act, anteriorCol: ant });
        }
      }
    } else if (yearCols.length >= 2) {
      yearCols.sort((a, b) => a.col - b.col);
      for (let i = 0; i < yearCols.length; i += 2) {
        const y1 = yearCols[i];
        const y2 = yearCols[i + 1];
        if (!y2) continue;

        const leftCol = Math.max(0, Math.min(y1.col, y2.col) - 1);
        const actCol = y1.year >= y2.year ? y1.col : y2.col;
        const antCol = y1.year < y2.year ? y1.col : y2.col;

        candidateHeaders.push({ rowIdx: r, nameCol: leftCol, actualCol: actCol, anteriorCol: antCol });
      }
    }
  }

  // De-duplicate candidate headers by column groups
  const seenColPairs = new Set<string>();
  for (const h of candidateHeaders) {
    const key = `${h.nameCol}-${h.actualCol}-${h.anteriorCol}`;
    if (!seenColPairs.has(key)) {
      seenColPairs.add(key);
      columnBlocks.push({ nameCol: h.nameCol, actualCol: h.actualCol, anteriorCol: h.anteriorCol, startRow: h.rowIdx + 1 });
    }
  }

  // Strategy 2: If no candidate headers found, detect column structure heuristically
  if (columnBlocks.length === 0) {
    let bestNameCol = 0;
    let bestActCol = 1;
    let bestAntCol = 2;

    let col0IsCode = 0;
    let col1IsText = 0;
    for (let r = 0; r < Math.min(15, nonEmptyRows.length); r++) {
      const c0 = String(nonEmptyRows[r][0] || '').trim();
      const c1 = String(nonEmptyRows[r][1] || '').trim();
      if (/^\d+(\.\d+)*$/.test(c0)) col0IsCode++;
      if (c1.length > 3 && /[a-zA-ZáéíóúÁÉÍÓÚñÑ]/.test(c1)) col1IsText++;
    }

    if (col0IsCode >= 2 && col1IsText >= 2) {
      bestNameCol = 1;
      bestActCol = 2;
      bestAntCol = 3;
    }

    columnBlocks.push({ nameCol: bestNameCol, actualCol: bestActCol, anteriorCol: bestAntCol, startRow: 0 });
  }

  const allExtracted: ExtractedRow[] = [];
  const titleBlacklistRegex = /^(comercial|empresa|balance general|estado de resultado|al \d|por el periodo|por los a|expresado en|cifras en|\(expresado|auditor|informe|moneda|periodo fiscal|fuente\s*:|nota\s*:|notas?\s+a\s+los|a[ñn]o terminado)/i;

  for (const block of columnBlocks) {
    const { nameCol, actualCol, anteriorCol, startRow } = block;

    for (let r = startRow; r < nonEmptyRows.length; r++) {
      const row = nonEmptyRows[r];
      if (!Array.isArray(row) || row.length === 0) continue;

      let rawName = String(row[nameCol] ?? '').trim();
      if (!rawName) continue;

      // If name is purely code (e.g. "1101"), check if next column has description
      if (/^\d+(\.\d+)*$/.test(rawName) && row[nameCol + 1] && typeof row[nameCol + 1] === 'string' && /[a-zA-Z]/.test(String(row[nameCol + 1]))) {
        rawName = String(row[nameCol + 1]).trim();
      }

      // Skip metadata / titles
      if (titleBlacklistRegex.test(rawName)) continue;
      // Skip repeated header words
      if (/^(cuenta|descripci|concepto|nombre|partida|rubro|código|codigo)$/i.test(rawName)) continue;

      const actVal = readCell(row[actualCol]);
      const antVal = anteriorCol < 0 ? undefined : readCell(row[anteriorCol]);

      // Filter out pure section titles that have no numbers
      const isPureCategoryHeader = (actVal === undefined && antVal === undefined) &&
        /^(activo|activos|activo circulante|activo corriente|activo no circulante|activo fijo|pasivo|pasivos|pasivo circulante|pasivo corriente|pasivo no circulante|capital|patrimonio|capital contable|gastos de operaci|gastos operativos|otros ingresos y gastos)$/i.test(rawName);

      if (!isPureCategoryHeader) {
        allExtracted.push({
          name: rawName,
          periodoActual: actVal,
          periodoAnterior: antVal,
        });
      }
    }
  }

  return allExtracted;
}


type StatementKind = 'balance' | 'income';

const BALANCE_TITLE_REGEX = /^(balance general|balance de situacion|estado de situacion financiera|estado de posicion financiera)\b/;
const INCOME_TITLE_REGEX = /^(estado de resultados?|estado de perdidas y ganancias|perdidas y ganancias|estado de rendimiento|estado de ingresos y gastos)\b/;

/** Tipo de estado segun el NOMBRE DE LA HOJA (ej. "Balance_General", "Estado_Resultados", "ER", "BG"). */
function detectSheetKind(sheetName: string): StatementKind | null {
  const n = normalizeAccountText(sheetName);
  const isBalance = /\b(balance|bg|situacion|posicion)\b/.test(n);
  const isIncome = /\b(resultados?|er|pyg|perdidas|ganancias|rendimiento|income)\b/.test(n);
  if (isBalance && !isIncome) return 'balance';
  if (isIncome && !isBalance) return 'income';
  return null;
}

/** Tipo de estado si la fila es un TITULO de seccion ("BALANCE GENERAL", "ESTADO DE RESULTADOS"). */
function detectTitleRowKind(row: any[]): StatementKind | 'both' | null {
  if (!Array.isArray(row)) return null;
  let found: StatementKind | null = null;
  for (const cell of row) {
    if (typeof cell === 'number') return null; // una fila con montos no es un titulo
    const n = normalizeAccountText(String(cell ?? ''));
    if (!n) continue;
    const kind: StatementKind | null = BALANCE_TITLE_REGEX.test(n) ? 'balance' : INCOME_TITLE_REGEX.test(n) ? 'income' : null;
    if (kind && found && kind !== found) return 'both';
    if (kind) found = kind;
  }
  return found;
}

/**
 * Divide una hoja en secciones segun sus titulos. Si la hoja tiene
 * "BALANCE GENERAL" y mas abajo "ESTADO DE RESULTADOS", cada bloque se
 * etiqueta con su tipo. Si no hay titulos claros se usa el nombre de la hoja.
 */
function splitSheetIntoSections(raw2D: any[][], sheetName: string): { kind: StatementKind | null; rows: any[][] }[] {
  const titles: { rowIdx: number; kind: StatementKind }[] = [];
  for (let r = 0; r < raw2D.length; r++) {
    const kind = detectTitleRowKind(raw2D[r]);
    if (kind === 'both') {
      // Tablas lado a lado: no se puede dividir por filas, se clasifica cuenta por cuenta
      return [{ kind: null, rows: raw2D }];
    }
    if (kind && (titles.length === 0 || titles[titles.length - 1].kind !== kind)) {
      titles.push({ rowIdx: r, kind });
    }
  }

  const sheetKind = detectSheetKind(sheetName);
  if (titles.length <= 1) {
    return [{ kind: titles[0]?.kind ?? sheetKind, rows: raw2D }];
  }

  const sections: { kind: StatementKind | null; rows: any[][] }[] = [];
  // Filas antes del primer titulo (normalmente solo el nombre de la empresa)
  if (titles[0].rowIdx > 0) {
    sections.push({ kind: sheetKind, rows: raw2D.slice(0, titles[0].rowIdx) });
  }
  titles.forEach((t, i) => {
    const end = i + 1 < titles.length ? titles[i + 1].rowIdx : raw2D.length;
    sections.push({ kind: t.kind, rows: raw2D.slice(t.rowIdx, end) });
  });
  return sections;
}

/**
 * Lee TODAS las hojas del libro y devuelve las filas separadas en
 * Balance General y Estado de Resultados (sin duplicados).
 *
 * Prioridad de clasificacion:
 *  1. Titulo de la seccion dentro de la hoja ("BALANCE GENERAL" / "ESTADO DE RESULTADOS").
 *  2. Nombre de la hoja ("Balance_General" / "Estado_Resultados").
 *  3. Solo si la hoja no indica nada: clasificacion por nombre de cuenta.
 *
 * Asi una cuenta como "Inventario" o "Pasivos por arrendamientos a largo plazo"
 * que esta en la hoja del Balance SIEMPRE queda en el Balance.
 */
export function parseWorkbookStatements(workbook: XLSX.WorkBook): { balanceRows: ExtractedRow[]; incomeRows: ExtractedRow[] } {
  let balanceRows: ExtractedRow[] = [];
  let incomeRows: ExtractedRow[] = [];

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;

    const raw2D: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

    for (const section of splitSheetIntoSections(raw2D, sheetName)) {
      const extracted = extractAllTablesFromSheet(section.rows);
      for (const item of extracted) {
        const kind = section.kind ?? classifyFinancialAccount(item.name);
        if (kind === 'income') {
          incomeRows.push(item);
        } else {
          balanceRows.push(item);
        }
      }
    }
  }

  const deduplicateRows = (list: ExtractedRow[]) => {
    const seen = new Set<string>();
    const result: ExtractedRow[] = [];
    for (const r of list) {
      const key = `${r.name.trim().toLowerCase()}_${r.periodoActual}_${r.periodoAnterior}`;
      if (!seen.has(key)) {
        seen.add(key);
        result.push(r);
      }
    }
    return result;
  };

  balanceRows = deduplicateRows(balanceRows);
  incomeRows = deduplicateRows(incomeRows);

  return { balanceRows, incomeRows };
}
