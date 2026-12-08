import * as XLSX from 'xlsx';
import * as fs from 'fs';
import { slugify, normalizeAccountText } from '../src/lib/finance-accounts';
import { sanitizeFinancialNumber } from '../src/lib/financial-sanitizer';

const parseFinancialNumber = sanitizeFinancialNumber;

interface ExtractedRow {
  name: string;
  periodoActual: number;
  periodoAnterior: number;
}

function parseSheetWithSections(raw2D: any[][]): { balanceRows: ExtractedRow[]; incomeRows: ExtractedRow[] } {
  const balanceRows: ExtractedRow[] = [];
  const incomeRows: ExtractedRow[] = [];

  // 1. Check if the sheet has explicit section markers for Balance and Income
  let balanceStartRow = -1;
  let incomeStartRow = -1;

  for (let r = 0; r < raw2D.length; r++) {
    const row = raw2D[r];
    if (!Array.isArray(row)) continue;
    const firstCell = String(row[0] || '').trim();
    const allRowText = row.slice(0, 3).map(c => String(c || '').trim()).join(' ');

    if (/balance\s*general|estado\s*de\s*situaci[oó]n\s*financiera/i.test(firstCell) && !/fuente|nota/i.test(firstCell)) {
      if (balanceStartRow === -1) balanceStartRow = r;
    }
    if (/estado\s*de\s*resultados|estado\s*de\s*rendimiento|p[eé]rdidas\s*y\s*ganancias|estado\s*de\s*ingresos/i.test(firstCell) && !/fuente|nota/i.test(firstCell)) {
      if (incomeStartRow === -1) incomeStartRow = r;
    }
  }

  console.log(`Detected section split: Balance at row ${balanceStartRow}, Income at row ${incomeStartRow}`);

  // Helper to extract rows from a slice of raw2D
  const extractSlice = (sliceRows: any[][]): ExtractedRow[] => {
    if (!sliceRows || sliceRows.length === 0) return [];
    const nonEmpty = sliceRows.filter(r => Array.isArray(r) && r.some(c => c !== null && c !== undefined && String(c).trim() !== ''));
    if (nonEmpty.length === 0) return [];

    // Find header with years
    let actCol = 1;
    let antCol = 2;
    let nameCol = 0;
    let startRow = 0;

    for (let r = 0; r < Math.min(10, nonEmpty.length); r++) {
      const row = nonEmpty[r];
      const years: { col: number; year: number }[] = [];
      for (let c = 0; c < row.length; c++) {
        const val = String(row[c] || '').trim();
        const m = val.match(/\b(19\d\d|20\d\d)\b/);
        if (m) {
          years.push({ col: c, year: parseInt(m[1], 10) });
        }
      }
      if (years.length >= 2) {
        years.sort((a, b) => b.year - a.year);
        actCol = years[0].col;
        antCol = years[1].col;
        nameCol = Math.max(0, Math.min(years[0].col, years[1].col) - 1);
        startRow = r + 1;
        break;
      }
    }

    const items: ExtractedRow[] = [];
    const skipRegex = /^(fuente|walmart|walmex|empresa|balance general|estado de resultado|al \d|por el periodo|por los a|expresado en|cifras en|\(expresado|auditor|informe|moneda|periodo fiscal|a[ñn]o terminado|nota)/i;

    for (let r = startRow; r < nonEmpty.length; r++) {
      const row = nonEmpty[r];
      let rawName = String(row[nameCol] ?? '').trim();
      if (!rawName) continue;
      if (skipRegex.test(rawName)) continue;
      if (/^(cuenta|descripci|concepto|nombre|partida|rubro|codigo)$/i.test(rawName)) continue;

      const actVal = parseFinancialNumber(row[actCol]);
      const antVal = parseFinancialNumber(row[antCol]);

      // Ignore section titles that have no monetary value (0 in both)
      if (actVal === 0 && antVal === 0) {
        continue;
      }

      items.push({
        name: rawName,
        periodoActual: actVal,
        periodoAnterior: antVal,
      });
    }

    return items;
  };

  if (balanceStartRow !== -1 && incomeStartRow !== -1) {
    if (balanceStartRow < incomeStartRow) {
      const bsSlice = raw2D.slice(balanceStartRow, incomeStartRow);
      const isSlice = raw2D.slice(incomeStartRow);
      balanceRows.push(...extractSlice(bsSlice));
      incomeRows.push(...extractSlice(isSlice));
    } else {
      const isSlice = raw2D.slice(incomeStartRow, balanceStartRow);
      const bsSlice = raw2D.slice(balanceStartRow);
      incomeRows.push(...extractSlice(isSlice));
      balanceRows.push(...extractSlice(bsSlice));
    }
  }

  return { balanceRows, incomeRows };
}

const csvContent = fs.readFileSync('C:\\Users\\Dell 7480\\.gemini\\antigravity\\brain\\8384887c-557d-4a89-82f8-f0ffb17818bc\\scratch\\walmart.csv', 'utf8');
const wb = XLSX.read(csvContent, { type: 'string' });
const ws = wb.Sheets[wb.SheetNames[0]];
const raw2D: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

const result = parseSheetWithSections(raw2D);
console.log('Balance rows extracted:', result.balanceRows.length);
console.log('Income rows extracted:', result.incomeRows.length);

console.log('\n--- Balance rows ---');
result.balanceRows.forEach(r => console.log('BS:', r.name, '=>', r.periodoActual, r.periodoAnterior));

console.log('\n--- Income rows ---');
result.incomeRows.forEach(r => console.log('IS:', r.name, '=>', r.periodoActual, r.periodoAnterior));
