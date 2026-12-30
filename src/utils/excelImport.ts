import * as XLSX from 'xlsx';
import { LeaderCsvCategory } from '../types';
import {
  guessCsvCategoryFromFilename,
  parseRawCsvText
} from './leaderVaultStorage';
import { classifyFcrResponse } from './csatDetailForecast';

export interface ImportedSpreadsheetSheet {
  displayName: string;
  category: LeaderCsvCategory;
  rawContent: string;
  headers: string[];
  rowCount: number;
  delimiter: ',' | '\t' | ';';
  fileSize: number;
  sheetName?: string;
  totalVisibleSheets?: number;
}

export interface ParseSpreadsheetOptions {
  autoDetectCategory?: boolean;
  splitMultiSheet?: boolean;
}

const EXCEL_EXT_REGEX = /\.(xlsx|xls|xlsm|xlsb|ods)$/i;
const TEXT_EXT_REGEX = /\.(csv|tsv|txt)$/i;

export function isExcelFilename(fileName: string): boolean {
  return EXCEL_EXT_REGEX.test(fileName.trim());
}

export function isSupportedReportFile(file: File): boolean {
  const name = file.name.trim();
  if (EXCEL_EXT_REGEX.test(name) || TEXT_EXT_REGEX.test(name)) {
    return true;
  }
  const type = (file.type || '').toLowerCase();
  return (
    type.includes('csv') ||
    type.includes('text') ||
    type.includes('spreadsheet') ||
    type.includes('excel') ||
    type.includes('ms-excel')
  );
}

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function rowsToCsvText(headers: string[], rows: string[][]): string {
  const lines = [headers, ...rows].map(row => row.map(cell => escapeCsvCell(cell)).join(','));
  return lines.join('\n');
}

function trimAndAlignTableRows(raw2d: unknown[][]): { headers: string[]; rows: string[][] } | null {
  const stringRows = raw2d
    .map(r => (Array.isArray(r) ? r.map(c => String(c ?? '').replace(/\r?\n/g, ' ').trim()) : []))
    .filter(r => r.some(cell => cell.length > 0));

  if (stringRows.length === 0) return null;

  // Smart header row detection: skip leading report title / filter banner rows (<=2 cells) when a wider header row follows
  let headerRowIdx = 0;
  const maxWidth = Math.max(...stringRows.slice(0, 20).map(r => r.length));
  if (maxWidth >= 3) {
    const firstNonEmptyCount = stringRows[0].filter(c => c.length > 0).length;
    if (firstNonEmptyCount <= 2) {
      const candidateIdx = stringRows
        .slice(0, 10)
        .findIndex(r => r.filter(c => c.length > 0).length >= Math.min(3, maxWidth));
      if (candidateIdx > 0) {
        headerRowIdx = candidateIdx;
      }
    }
  }

  const sliced = stringRows.slice(headerRowIdx);
  if (sliced.length === 0) return null;

  const colCount = Math.max(...sliced.map(r => r.length));
  if (colCount === 0) return null;

  // Find active columns (at least one non-empty cell in header or body)
  const activeColIndices: number[] = [];
  for (let c = 0; c < colCount; c++) {
    const hasData = sliced.some(r => (r[c] || '').length > 0);
    if (hasData) activeColIndices.push(c);
  }
  if (activeColIndices.length === 0) return null;

  const rawHeaderRow = sliced[0];
  const headers = activeColIndices.map((colIdx, pos) => {
    const val = (rawHeaderRow[colIdx] || '').trim();
    return val.length > 0 ? val : `Column ${pos + 1}`;
  });

  const rows = sliced.slice(1).map(r => activeColIndices.map(colIdx => r[colIdx] ?? ''));

  return { headers, rows };
}

function isTinyLookupHelperSheet(headers: string[], rows: string[][]): boolean {
  if (headers.length > 2 || rows.length > 35) return false;
  const joined = headers.join(' ').toLowerCase();
  return (
    (joined.includes('agent') && joined.includes('row labels')) ||
    joined.includes('lookup') ||
    joined.includes('mapping') ||
    joined.includes('alias')
  );
}

function sheetMatchesSelectedCategory(sheetName: string, category: LeaderCsvCategory): boolean {
  const lower = sheetName.toLowerCase();
  switch (category) {
    case 'dod':
      return lower.includes('dod') || lower.includes('day on day') || lower.includes('day-on-day') || lower.includes('daily');
    case 'wow':
      return lower.includes('wow') || lower.includes('week');
    case 'mtd':
      return lower.includes('mtd') || lower.includes('month');
    case 'yesterday':
      return lower.includes('yesterday') || lower.includes('yday') || lower.includes('prev');
    case 'csat_detail':
      return lower.includes('csat') || lower.includes('survey') || lower.includes('fcr') || lower.includes('pega');
    case 'transfer_raw':
      return lower.includes('transfer') || lower.includes('xfer');
    case 'call_categories':
      return lower.includes('categor') || lower.includes('dispos') || lower.includes('reason');
    default:
      return false;
  }
}

function detectCategoryFromContentOrName(
  nameHint: string,
  headers: string[],
  rows: string[][],
  fallback: LeaderCsvCategory
): LeaderCsvCategory {
  const lower = nameHint.toLowerCase();
  if (
    lower.includes('dod') ||
    lower.includes('day_on_day') ||
    lower.includes('day-on-day') ||
    lower.includes('day on day')
  ) {
    return 'dod';
  }
  if (lower.includes('wow') || lower.includes('week')) return 'wow';
  if (lower.includes('transfer') || lower.includes('xfer')) return 'transfer_raw';
  if (lower.includes('categor') || lower.includes('dispos') || lower.includes('reason')) return 'call_categories';
  if (lower.includes('mtd') || lower.includes('month')) return 'mtd';
  if (lower.includes('yesterday') || lower.includes('yday') || lower.includes('prev')) return 'yesterday';
  if (lower.includes('csat') || lower.includes('survey') || lower.includes('pega')) return 'csat_detail';

  // Only classify as csat_detail from content if there are genuine Q1-Q4 FCR response strings
  const sampleRows = rows.slice(0, 50);
  for (let c = 0; c < headers.length; c++) {
    let fcrHits = 0;
    const distinctBuckets = new Set<string>();
    for (const r of sampleRows) {
      const bucket = classifyFcrResponse(r[c] ?? '');
      if (bucket !== null) {
        fcrHits++;
        distinctBuckets.add(bucket);
      }
    }
    if (fcrHits >= 3 && distinctBuckets.size >= 2) {
      return 'csat_detail';
    }
  }

  return fallback || guessCsvCategoryFromFilename(nameHint);
}

export async function parseUploadedSpreadsheetFile(
  file: File,
  selectedCategory: LeaderCsvCategory,
  optionsOrBatch: boolean | ParseSpreadsheetOptions = {}
): Promise<ImportedSpreadsheetSheet[]> {
  const opts: ParseSpreadsheetOptions =
    typeof optionsOrBatch === 'boolean'
      ? { autoDetectCategory: optionsOrBatch, splitMultiSheet: false }
      : optionsOrBatch;

  const autoDetect = Boolean(opts.autoDetectCategory);
  const splitMultiSheet = Boolean(opts.splitMultiSheet);

  if (isExcelFilename(file.name)) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, {
      type: 'array',
      cellNF: true,
      cellText: true,
      cellDates: false
    });

    const sheetMetaList = workbook.Workbook?.Sheets || [];
    const hasAnyVisible = workbook.SheetNames.some((_, idx) => {
      const hiddenFlag = sheetMetaList[idx]?.Hidden ?? 0;
      return hiddenFlag === 0;
    });

    const extractedSheets: Array<{
      sheetName: string;
      headers: string[];
      rows: string[][];
      isLookup: boolean;
    }> = [];

    workbook.SheetNames.forEach((sheetName, idx) => {
      const hiddenFlag = sheetMetaList[idx]?.Hidden ?? 0;
      if (hasAnyVisible && hiddenFlag !== 0) {
        // Skip hidden / very-hidden internal helper tabs when visible tabs exist
        return;
      }

      const sheet = workbook.Sheets[sheetName];
      if (!sheet) return;
      const raw2d = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
        header: 1,
        raw: false,
        defval: '',
        dateNF: 'yyyy-mm-dd'
      });
      const cleaned = trimAndAlignTableRows(raw2d);
      if (cleaned && cleaned.headers.length > 0 && cleaned.rows.length > 0) {
        extractedSheets.push({
          sheetName,
          ...cleaned,
          isLookup: isTinyLookupHelperSheet(cleaned.headers, cleaned.rows)
        });
      }
    });

    if (extractedSheets.length === 0) {
      throw new Error(`No tabular data rows found inside Excel file "${file.name}".`);
    }

    const nonLookupSheets = extractedSheets.filter(s => !s.isLookup);
    const candidateSheets = nonLookupSheets.length > 0 ? nonLookupSheets : extractedSheets;

    if (!splitMultiSheet) {
      // Single-report mode (1 Excel file = 1 Vault report)
      let chosen = candidateSheets[0];

      if (candidateSheets.length > 1) {
        const nameMatch = candidateSheets.find(s =>
          sheetMatchesSelectedCategory(s.sheetName, selectedCategory)
        );
        if (nameMatch) {
          chosen = nameMatch;
        } else {
          // Prefer the main sheet with real rows (avoiding tiny 1-row banner sheets)
          const substantial = candidateSheets.filter(s => s.rows.length >= 2);
          if (substantial.length > 0) {
            chosen = substantial[0];
          }
        }
      }

      const rawContent = rowsToCsvText(chosen.headers, chosen.rows);
      const category = autoDetect
        ? detectCategoryFromContentOrName(
            `${file.name} ${chosen.sheetName}`,
            chosen.headers,
            chosen.rows,
            selectedCategory
          )
        : selectedCategory;

      return [
        {
          displayName: file.name,
          category,
          rawContent,
          headers: chosen.headers,
          rowCount: chosen.rows.length,
          delimiter: ',',
          fileSize: file.size,
          sheetName: chosen.sheetName,
          totalVisibleSheets: candidateSheets.length
        }
      ];
    }

    // Split multi-sheet mode (when explicitly enabled by leader)
    const multiSheet = candidateSheets.length > 1;
    const dotIdx = file.name.lastIndexOf('.');
    const baseName = dotIdx > 0 ? file.name.slice(0, dotIdx) : file.name;
    const ext = dotIdx > 0 ? file.name.slice(dotIdx) : '.xlsx';

    return candidateSheets.map(item => {
      const rawContent = rowsToCsvText(item.headers, item.rows);
      const displayName = multiSheet ? `${baseName} [${item.sheetName}]${ext}` : file.name;
      const category = autoDetect
        ? detectCategoryFromContentOrName(
            `${file.name} ${item.sheetName}`,
            item.headers,
            item.rows,
            selectedCategory
          )
        : selectedCategory;

      return {
        displayName,
        category,
        rawContent,
        headers: item.headers,
        rowCount: item.rows.length,
        delimiter: ',',
        fileSize: multiSheet ? new Blob([rawContent]).size : file.size,
        sheetName: item.sheetName,
        totalVisibleSheets: candidateSheets.length
      };
    });
  }

  // Standard CSV / TSV / TXT text file
  const rawContent = await file.text();
  const parsed = parseRawCsvText(rawContent);
  const category = autoDetect
    ? detectCategoryFromContentOrName(file.name, parsed.headers, parsed.rows, selectedCategory)
    : selectedCategory;

  return [
    {
      displayName: file.name,
      category,
      rawContent,
      headers: parsed.headers,
      rowCount: parsed.rows.length,
      delimiter: parsed.delimiter,
      fileSize: file.size
    }
  ];
}
