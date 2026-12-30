import { LeaderCsvCategory, LeaderCsvFileRecord } from '../types';

export const LEADER_CODE_HASH_STORAGE_KEY = 'support_tracker_leader_vault_code_hash_v1';
const DB_NAME = 'SupportTrackerLeaderVaultDB';
const DB_VERSION = 1;
const STORE_NAME = 'csv_files';

// Default Leader Passcode: "DEAM2026" (can be changed anytime inside the unlocked vault)
const DEFAULT_LEADER_CODE = 'DEAM2026';

export const LEADER_CSV_CATEGORIES: Array<{
  id: LeaderCsvCategory;
  label: string;
  shortLabel: string;
  description: string;
  accentClass: string;
  badgeClass: string;
}> = [
  {
    id: 'yesterday',
    label: "Yesterday's Performance",
    shortLabel: 'Yesterday',
    description: 'Daily shift scorecard, calls, AHT, CSAT, FCR, VRR & sales from previous shift.',
    accentClass: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-500/30'
  },
  {
    id: 'mtd',
    label: 'MTD Performance',
    shortLabel: 'MTD',
    description: 'Month-to-date cumulative agent & team KPIs, revenue, leads & quality metrics.',
    accentClass: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
  },
  {
    id: 'csat_detail',
    label: 'CSAT Detail Raw',
    shortLabel: 'CSAT Detail',
    description: 'Raw survey responses (Q1-Q4 FCR & CSAT) for Day-to-Day & MTD FCR/CSAT/Take Rate forecasting.',
    accentClass: 'border-teal-500/40 bg-teal-500/10 text-teal-300',
    badgeClass: 'bg-teal-500/20 text-teal-300 border-teal-500/30'
  },
  {
    id: 'call_categories',
    label: 'Call Categories',
    shortLabel: 'Call Categories',
    description: 'Raw call disposition, issue type, product/domain & reason breakdowns.',
    accentClass: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-300',
    badgeClass: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
  },
  {
    id: 'transfer_raw',
    label: 'Transfer Raw Files',
    shortLabel: 'Transfer Raw',
    description: 'Raw call transfer logs, warm/cold transfer targets, queue routes & survey drops.',
    accentClass: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/30'
  },
  {
    id: 'wow',
    label: 'WoW Performance',
    shortLabel: 'WoW',
    description: 'Week-over-Week trend comparisons across volume, AHT, CSAT, FCR & conversion.',
    accentClass: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/30'
  },
  {
    id: 'dod',
    label: 'Day-on-Day Performance',
    shortLabel: 'Day-on-Day',
    description: 'Day-over-Day variance tracking for intraday shifts, leads, sales & recovery.',
    accentClass: 'border-purple-500/40 bg-purple-500/10 text-purple-300',
    badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-500/30'
  }
];

export function guessCsvCategoryFromFilename(fileName: string): LeaderCsvCategory {
  const lower = fileName.toLowerCase();
  if (lower.includes('csat') || lower.includes('survey') || lower.includes('pega')) return 'csat_detail';
  if (lower.includes('transfer') || lower.includes('xfer')) return 'transfer_raw';
  if (lower.includes('categor') || lower.includes('dispos') || lower.includes('reason')) return 'call_categories';
  if (lower.includes('wow') || lower.includes('week')) return 'wow';
  if (lower.includes('dod') || lower.includes('day_on_day') || lower.includes('day-on-day') || lower.includes('daily')) return 'dod';
  if (lower.includes('mtd') || lower.includes('month')) return 'mtd';
  if (lower.includes('yesterday') || lower.includes('yday') || lower.includes('prev')) return 'yesterday';
  return 'yesterday';
}

export async function hashLeaderCode(code: string): Promise<string> {
  const normalized = code.trim();
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const encoder = new TextEncoder();
    const data = encoder.encode(`leader-vault-salt::${normalized}`);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback deterministic hash for non-HTTPS local environments
  let hash = 2166136261;
  const salted = `leader-vault-salt::${normalized}`;
  for (let i = 0; i < salted.length; i++) {
    hash ^= salted.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv1a_${(hash >>> 0).toString(16)}`;
}

export async function verifyLeaderCode(inputCode: string): Promise<boolean> {
  const trimmed = inputCode.trim();
  if (!trimmed) return false;
  const inputHash = await hashLeaderCode(trimmed);
  let storedHash: string | null = null;
  try {
    storedHash = localStorage.getItem(LEADER_CODE_HASH_STORAGE_KEY);
  } catch {
    storedHash = null;
  }
  if (!storedHash) {
    const defaultHash = await hashLeaderCode(DEFAULT_LEADER_CODE);
    return inputHash === defaultHash;
  }
  return inputHash === storedHash;
}

export async function updateLeaderCode(newCode: string): Promise<void> {
  const trimmed = newCode.trim();
  if (trimmed.length < 4) {
    throw new Error('Access code must be at least 4 characters.');
  }
  const newHash = await hashLeaderCode(trimmed);
  localStorage.setItem(LEADER_CODE_HASH_STORAGE_KEY, newHash);
}

export async function resetLeaderCodeToDefault(): Promise<void> {
  localStorage.removeItem(LEADER_CODE_HASH_STORAGE_KEY);
}

// IndexedDB helper for persistent multi-MB CSV storage
function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('category', 'category', { unique: false });
        store.createIndex('uploadedAt', 'uploadedAt', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open Leader Vault database.'));
  });
}

export async function getAllLeaderCsvFiles(): Promise<LeaderCsvFileRecord[]> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => {
      const items = (req.result as LeaderCsvFileRecord[]) || [];
      items.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
      resolve(items);
    };
    req.onerror = () => reject(req.error || new Error('Failed to load stored CSV files.'));
  });
}

export async function saveLeaderCsvFile(record: LeaderCsvFileRecord): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Failed to save CSV file.'));
  });
}

export async function deleteLeaderCsvFile(id: string): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Failed to delete CSV file.'));
  });
}

export interface ParsedCsvData {
  headers: string[];
  rows: string[][];
  delimiter: ',' | '\t' | ';';
}

export function detectDelimiter(sampleText: string): ',' | '\t' | ';' {
  const firstLine = sampleText.split(/\r?\n/).find(l => l.trim().length > 0) || '';
  const tabCount = (firstLine.match(/\t/g) || []).length;
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semiCount = (firstLine.match(/;/g) || []).length;
  if (tabCount > commaCount && tabCount >= semiCount) return '\t';
  if (semiCount > commaCount && semiCount > tabCount) return ';';
  return ',';
}

export function parseRawCsvText(rawText: string): ParsedCsvData {
  const cleaned = rawText.replace(/^\uFEFF/, '');
  const delimiter = detectDelimiter(cleaned);
  const allRows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const char = cleaned[i];
    const nextChar = cleaned[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentField += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === delimiter) {
        currentRow.push(currentField.trim());
        currentField = '';
      } else if (char === '\r' && nextChar === '\n') {
        currentRow.push(currentField.trim());
        if (currentRow.some(cell => cell.length > 0)) {
          allRows.push(currentRow);
        }
        currentRow = [];
        currentField = '';
        i++;
      } else if (char === '\n' || char === '\r') {
        currentRow.push(currentField.trim());
        if (currentRow.some(cell => cell.length > 0)) {
          allRows.push(currentRow);
        }
        currentRow = [];
        currentField = '';
      } else {
        currentField += char;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some(cell => cell.length > 0)) {
      allRows.push(currentRow);
    }
  }

  if (allRows.length === 0) {
    return { headers: [], rows: [], delimiter };
  }

  const rawHeaders = allRows[0];
  const colCount = Math.max(
    rawHeaders.length,
    ...allRows.slice(1, 50).map(r => r.length)
  );

  const headers = Array.from({ length: colCount }, (_, idx) => {
    const h = rawHeaders[idx];
    return h && h.length > 0 ? h : `Column ${idx + 1}`;
  });

  const rows = allRows.slice(1).map(row =>
    Array.from({ length: colCount }, (_, idx) => row[idx] ?? '')
  );

  return { headers, rows, delimiter };
}

export function parseNumericValue(cell: string): number | null {
  if (!cell) return null;
  const trimmed = cell.trim();
  if (!trimmed || trimmed === '-' || trimmed === '--' || trimmed === 'N/A' || trimmed === 'n/a') return null;
  const isParenNeg = /^\(.*\)$/.test(trimmed);
  const cleaned = trimmed.replace(/[$€£¥,\s%()]/g, '');
  if (!cleaned || !/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return null;
  return isParenNeg ? -Math.abs(num) : num;
}

export function parseDurationSeconds(cell: string): number | null {
  if (!cell) return null;
  const trimmed = cell.trim();
  if (!trimmed || trimmed === '-' || trimmed === '--' || trimmed === 'N/A') return null;

  // Match hh:mm:ss or mm:ss
  const hmsMatch = trimmed.match(/^(\d+):(\d{1,2}):(\d{1,2})$/);
  if (hmsMatch) {
    const h = Number(hmsMatch[1]);
    const m = Number(hmsMatch[2]);
    const s = Number(hmsMatch[3]);
    return h * 3600 + m * 60 + s;
  }
  const msMatch = trimmed.match(/^(\d+):(\d{1,2})$/);
  if (msMatch) {
    const m = Number(msMatch[1]);
    const s = Number(msMatch[2]);
    return m * 60 + s;
  }

  return parseNumericValue(trimmed);
}

export function formatDurationCompact(seconds: number): string {
  const rounded = Math.round(seconds);
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function isSummaryOrTotalRow(row: string[]): boolean {
  if (!row || row.length === 0) return false;
  const firstNonEmpty = row.find(c => (c || '').trim().length > 0)?.trim().toLowerCase() || '';
  if (!firstNonEmpty) return false;
  const normalized = firstNonEmpty.replace(/[:\-–—]/g, ' ').replace(/\s+/g, ' ').trim();
  const exactMarkers = [
    'total',
    'grand total',
    'team total',
    'floor total',
    'overall',
    'all agents',
    'subtotal',
    'sub total',
    'average',
    'avg',
    'team average',
    'floor average',
    'summary'
  ];
  if (exactMarkers.includes(normalized)) return true;
  if (/^(grand\s+total|team\s+total|floor\s+total|total\s+all|overall\s+total)\b/.test(normalized)) {
    return true;
  }
  return false;
}

export interface CsvColumnSummary {
  header: string;
  colIndex: number;
  kind: 'numeric' | 'categorical';
  nonEmptyCount: number;
  sum?: number;
  avg?: number;
  min?: number;
  max?: number;
  isCurrency?: boolean;
  isPercent?: boolean;
  isDuration?: boolean;
  topValues?: Array<{ value: string; count: number; pct: number }>;
}

export function summarizeCsvColumns(
  headers: string[],
  rows: string[][],
  excludeTotalRows = true
): CsvColumnSummary[] {
  const dataRows = excludeTotalRows ? rows.filter(r => !isSummaryOrTotalRow(r)) : rows;
  const activeRows = dataRows.length > 0 ? dataRows : rows;

  return headers.map((header, colIndex) => {
    const lowerHeader = header.toLowerCase();
    const headerLooksAht = /\baht\b|handle\s*time/.test(lowerHeader);
    let nonEmptyCount = 0;
    let numericCount = 0;
    let currencyHints = 0;
    let percentHints = 0;
    let durationHints = 0;
    let sum = 0;
    let min = Infinity;
    let max = -Infinity;
    const freqMap = new Map<string, number>();

    for (let r = 0; r < activeRows.length; r++) {
      const raw = (activeRows[r]?.[colIndex] || '').trim();
      if (!raw) continue;
      nonEmptyCount++;

      if (raw.includes('$')) currencyHints++;
      if (raw.includes('%')) percentHints++;
      if (/^\d+:\d{1,2}(:\d{1,2})?$/.test(raw)) durationHints++;

      const num = headerLooksAht || durationHints > 0
        ? parseDurationSeconds(raw)
        : parseNumericValue(raw);

      if (num !== null) {
        numericCount++;
        sum += num;
        if (num < min) min = num;
        if (num > max) max = num;
      }

      if (freqMap.size < 500 || freqMap.has(raw)) {
        freqMap.set(raw, (freqMap.get(raw) || 0) + 1);
      }
    }

    const isNumeric = nonEmptyCount > 0 && numericCount / nonEmptyCount >= 0.75;
    if (isNumeric) {
      const headerLooksPercent =
        /%|rate|fcr|resolution|vrr|pay\s*to\s*perf|p2p|transfer(?!.*(count|id|queue|reason))/.test(lowerHeader);
      const headerLooksCurrency =
        /\$|rev|revenue|sales|acq|ren|bookings|per\s*contact|\/\s*contact|\/\s*call/.test(lowerHeader) &&
        !headerLooksPercent;

      // Normalize 0..1 decimal ratios (like 0.762 -> 76.2%) when header is a percentage KPI and no % symbol was present
      const shouldScaleRatioToPct =
        percentHints === 0 &&
        headerLooksPercent &&
        max > 0 &&
        max <= 1.0 &&
        !/csat/.test(lowerHeader);

      const scale = shouldScaleRatioToPct ? 100 : 1;

      return {
        header,
        colIndex,
        kind: 'numeric',
        nonEmptyCount,
        sum: sum * scale,
        avg: numericCount > 0 ? (sum / numericCount) * scale : 0,
        min: min === Infinity ? 0 : min * scale,
        max: max === -Infinity ? 0 : max * scale,
        isCurrency: currencyHints > 0 || headerLooksCurrency,
        isPercent: percentHints > 0 || headerLooksPercent,
        isDuration: durationHints > 0 || headerLooksAht
      };
    }

    const topValues = Array.from(freqMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([value, count]) => ({
        value,
        count,
        pct: nonEmptyCount > 0 ? (count / nonEmptyCount) * 100 : 0
      }));

    return {
      header,
      colIndex,
      kind: 'categorical',
      nonEmptyCount,
      topValues
    };
  });
}

export type CoreKpiId =
  | 'answered_aht'
  | 'csat'
  | 'fcr'
  | 'agent_resolution'
  | 'pay_to_performance'
  | 'rev_acq_cross_post_recoup'
  | 'rev_cross_post_recoup'
  | 'ren_post_recoup'
  | 'bookings_per_contact'
  | 'acq_cross_per_contact_pr'
  | 'ren_per_contact'
  | 'transfer'
  | 'transfer_to_survey'
  | 'take_rate';

export type CoreKpiFormat = 'duration' | 'score' | 'percent' | 'currency';

export interface CoreKpiDefinition {
  id: CoreKpiId;
  label: string;
  format: CoreKpiFormat;
  group: 'voice' | 'quality' | 'revenue' | 'per_contact' | 'conversion';
  scoreHeader: (normalizedHeader: string) => number;
}

function normalizeHeaderText(header: string): string {
  return header
    .toLowerCase()
    .replace(/[_/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const LEADER_CORE_KPIS: CoreKpiDefinition[] = [
  {
    id: 'answered_aht',
    label: 'Answered AHT',
    format: 'duration',
    group: 'voice',
    scoreHeader: h => {
      if (h === 'answered aht' || h === 'voice answered aht') return 100;
      if (h.includes('answered') && h.includes('aht')) return 95;
      if (h.includes('aht') || h.includes('handle time')) return 80;
      return 0;
    }
  },
  {
    id: 'csat',
    label: 'CSAT',
    format: 'score',
    group: 'quality',
    scoreHeader: h => {
      if (/count|survey|cases|response|target|needed/.test(h)) return 0;
      if (h === 'csat' || h === 'voice csat') return 100;
      if (h.includes('csat')) return 90;
      return 0;
    }
  },
  {
    id: 'fcr',
    label: 'FCR',
    format: 'percent',
    group: 'quality',
    scoreHeader: h => {
      if (/needed|survey|target|count/.test(h)) return 0;
      if (h === 'fcr' || h === 'voice fcr' || h === 'fcr %') return 100;
      if (h.includes('fcr') || h.includes('first call resolution')) return 90;
      return 0;
    }
  },
  {
    id: 'agent_resolution',
    label: 'Agent Resolution',
    format: 'percent',
    group: 'quality',
    scoreHeader: h => {
      if (/needed|survey|target|count/.test(h)) return 0;
      if (h === 'agent resolution' || h === 'voice agent resolution') return 100;
      if (h.includes('agent resolution') || h.includes('agent res') || h === 'vrr') return 90;
      if (h.includes('resolution')) return 70;
      return 0;
    }
  },
  {
    id: 'pay_to_performance',
    label: 'Pay to Performance',
    format: 'percent',
    group: 'quality',
    scoreHeader: h => {
      if (h === 'pay to performance' || h === 'status - pay to performance' || h === 'status pay to performance') return 100;
      if (h.includes('pay to performance') || h.includes('pay-to-performance') || h === 'p2p') return 92;
      return 0;
    }
  },
  {
    id: 'rev_acq_cross_post_recoup',
    label: 'Revenue Acq+ Cross (Post Recoup)',
    format: 'currency',
    group: 'revenue',
    scoreHeader: h => {
      if (/per contact|per call|per interaction|needed|target/.test(h)) return 0;
      if (h.includes('acq') && h.includes('cross') && (h.includes('post recoup') || h.includes('recoup'))) return 100;
      if (h.includes('acq') && h.includes('cross')) return 92;
      if (h.includes('acq') && (h.includes('post recoup') || h.includes('revenue'))) return 80;
      return 0;
    }
  },
  {
    id: 'rev_cross_post_recoup',
    label: 'Revenue Cross Post Recoup',
    format: 'currency',
    group: 'revenue',
    scoreHeader: h => {
      if (h.includes('acq') || /per contact|per call|per interaction|needed|target/.test(h)) return 0;
      if (h.includes('cross') && (h.includes('post recoup') || h.includes('recoup') || h.includes('(pr)'))) return 100;
      if (h.includes('cross') && (h.includes('revenue') || h.includes('rev'))) return 90;
      if (h === 'cross' || h === 'xs' || h.includes('cross sell')) return 75;
      return 0;
    }
  },
  {
    id: 'ren_post_recoup',
    label: 'Ren Post Recoup',
    format: 'currency',
    group: 'revenue',
    scoreHeader: h => {
      if (/per contact|per call|per interaction|needed|target|rate/.test(h)) return 0;
      const hasRen = /\bren\b|renewal/.test(h);
      if (!hasRen) return 0;
      if (h.includes('post recoup') || h.includes('recoup') || h.includes('(pr)')) return 100;
      if (h.includes('revenue') || h.includes('rev') || h.includes('sales')) return 85;
      if (h === 'ren' || h === 'renewal' || h === 'renewals') return 75;
      return 0;
    }
  },
  {
    id: 'bookings_per_contact',
    label: 'Bookings Per Contact',
    format: 'currency',
    group: 'per_contact',
    scoreHeader: h => {
      if (h === 'bookings per contact' || h === 'booking per contact') return 100;
      if (h.includes('booking') && (h.includes('per contact') || h.includes('contact') || h.includes('interaction'))) return 95;
      if (h.includes('per interaction') || h.includes('$ per interaction')) return 80;
      return 0;
    }
  },
  {
    id: 'acq_cross_per_contact_pr',
    label: 'Acq + Cross Per Contact (PR)',
    format: 'currency',
    group: 'per_contact',
    scoreHeader: h => {
      if (!h.includes('acq')) return 0;
      const isPerUnit = h.includes('per contact') || h.includes('contact') || h.includes('per call') || h.includes('interaction');
      if (!isPerUnit) return 0;
      if (h.includes('cross') && (h.includes('(pr)') || h.includes('pr') || h.includes('post recoup'))) return 100;
      if (h.includes('cross')) return 92;
      return 82;
    }
  },
  {
    id: 'ren_per_contact',
    label: 'Ren Per Contact',
    format: 'currency',
    group: 'per_contact',
    scoreHeader: h => {
      const hasRen = /\bren\b|renewal/.test(h);
      const isPerUnit = h.includes('per contact') || h.includes('contact') || h.includes('per call') || h.includes('interaction');
      if (!hasRen || !isPerUnit) return 0;
      if (h === 'ren per contact' || h === 'renewal per contact') return 100;
      return 90;
    }
  },
  {
    id: 'transfer',
    label: 'Transfer',
    format: 'percent',
    group: 'conversion',
    scoreHeader: h => {
      if (h.includes('survey') || /count|id|queue|reason|category|target|destination/.test(h)) return 0;
      if (h === 'transfer' || h === 'transfer %' || h === 'transfer rate') return 100;
      if (h.includes('transfer')) return 85;
      return 0;
    }
  },
  {
    id: 'transfer_to_survey',
    label: 'Transfer to Survey',
    format: 'percent',
    group: 'conversion',
    scoreHeader: h => {
      if (h === 'transfer to survey' || h === 'transfer to survey %') return 100;
      if ((h.includes('transfer') || h.includes('xfer')) && h.includes('survey')) return 95;
      if (h.includes('survey transfer')) return 90;
      return 0;
    }
  },
  {
    id: 'take_rate',
    label: 'Take Rate',
    format: 'percent',
    group: 'conversion',
    scoreHeader: h => {
      if (h === 'take rate' || h === 'voice answered take rate') return 100;
      if (h.includes('take rate')) return 95;
      return 0;
    }
  }
];

export interface CoreKpiAverageResult {
  id: CoreKpiId;
  label: string;
  format: CoreKpiFormat;
  group: CoreKpiDefinition['group'];
  matchedHeader: string | null;
  matchedColIndex: number | null;
  count: number;
  avg: number | null;
  sum: number | null;
  min: number | null;
  max: number | null;
  formattedAvg: string;
  formattedSum: string;
  formattedMin: string;
  formattedMax: string;
  subDetail?: string;
}

export interface CoreKpiComputationSummary {
  results: CoreKpiAverageResult[];
  matchedCount: number;
  dataRowCount: number;
  excludedTotalRowCount: number;
}

export function formatKpiNumericValue(value: number, format: CoreKpiFormat): string {
  if (!Number.isFinite(value)) return '—';
  switch (format) {
    case 'duration':
      return `${value.toLocaleString('en-US', { maximumFractionDigits: 1 })}s`;
    case 'score':
      return value.toFixed(2);
    case 'percent':
      return `${value.toFixed(2)}%`;
    case 'currency':
      return `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
}

export function computeCoreKpiAverages(
  headers: string[],
  rows: string[][],
  excludeTotalRows = true
): CoreKpiComputationSummary {
  let excludedTotalRowCount = 0;
  const filteredRows = rows.filter(r => {
    if (excludeTotalRows && isSummaryOrTotalRow(r)) {
      excludedTotalRowCount++;
      return false;
    }
    return true;
  });

  const activeRows = filteredRows.length > 0 ? filteredRows : rows;
  const normalizedHeaders = headers.map(normalizeHeaderText);
  const usedCols = new Set<number>();

  const results: CoreKpiAverageResult[] = LEADER_CORE_KPIS.map(kpi => {
    let bestCol: number | null = null;
    let bestScore = 0;

    for (let idx = 0; idx < normalizedHeaders.length; idx++) {
      if (usedCols.has(idx)) continue;
      const score = kpi.scoreHeader(normalizedHeaders[idx]);
      if (score > bestScore) {
        bestScore = score;
        bestCol = idx;
      }
    }

    if (bestCol === null || bestScore === 0) {
      return {
        id: kpi.id,
        label: kpi.label,
        format: kpi.format,
        group: kpi.group,
        matchedHeader: null,
        matchedColIndex: null,
        count: 0,
        avg: null,
        sum: null,
        min: null,
        max: null,
        formattedAvg: '—',
        formattedSum: '—',
        formattedMin: '—',
        formattedMax: '—'
      };
    }

    usedCols.add(bestCol);

    let count = 0;
    let sum = 0;
    let min = Infinity;
    let max = -Infinity;
    let percentHints = 0;

    for (let r = 0; r < activeRows.length; r++) {
      const raw = (activeRows[r]?.[bestCol] || '').trim();
      if (!raw) continue;
      if (raw.includes('%')) percentHints++;

      const val =
        kpi.format === 'duration'
          ? parseDurationSeconds(raw)
          : parseNumericValue(raw);

      if (val !== null) {
        count++;
        sum += val;
        if (val < min) min = val;
        if (val > max) max = val;
      }
    }

    if (count === 0) {
      return {
        id: kpi.id,
        label: kpi.label,
        format: kpi.format,
        group: kpi.group,
        matchedHeader: headers[bestCol],
        matchedColIndex: bestCol,
        count: 0,
        avg: null,
        sum: null,
        min: null,
        max: null,
        formattedAvg: '—',
        formattedSum: '—',
        formattedMin: '—',
        formattedMax: '—'
      };
    }

    // Scale 0..1 decimal ratios to percentage when needed
    const scale =
      kpi.format === 'percent' && percentHints === 0 && max > 0 && max <= 1.0 ? 100 : 1;

    const scaledSum = sum * scale;
    const avg = (sum / count) * scale;
    const scaledMin = min * scale;
    const scaledMax = max * scale;

    return {
      id: kpi.id,
      label: kpi.label,
      format: kpi.format,
      group: kpi.group,
      matchedHeader: headers[bestCol],
      matchedColIndex: bestCol,
      count,
      avg,
      sum: scaledSum,
      min: scaledMin,
      max: scaledMax,
      formattedAvg: formatKpiNumericValue(avg, kpi.format),
      formattedSum: formatKpiNumericValue(scaledSum, kpi.format),
      formattedMin: formatKpiNumericValue(scaledMin, kpi.format),
      formattedMax: formatKpiNumericValue(scaledMax, kpi.format),
      subDetail: kpi.format === 'duration' ? `${formatDurationCompact(avg)} mm:ss` : undefined
    };
  });

  return {
    results,
    matchedCount: results.filter(r => r.matchedColIndex !== null && r.count > 0).length,
    dataRowCount: activeRows.length,
    excludedTotalRowCount
  };
}

export interface FocusedTableColumn {
  colIndex: number;
  header: string;
  displayLabel: string;
  role: 'agent' | 'date' | 'kpi';
}

export function buildFocusedCoreColumns(headers: string[]): FocusedTableColumn[] {
  const normalized = headers.map(normalizeHeaderText);
  const used = new Set<number>();
  const cols: FocusedTableColumn[] = [];

  // 1. Agent Name column
  let agentIdx: number | null = null;
  let agentBest = 0;
  normalized.forEach((h, idx) => {
    let score = 0;
    if (h === 'agent name' || h === 'representative' || h === 'rep name') score = 100;
    else if (h === 'agent' || h === 'employee name' || h === 'full name') score = 90;
    else if (h.includes('agent') && !/resolution|count|id|score|avg|average|rate/.test(h)) score = 80;
    else if (h === 'name') score = 70;
    if (score > agentBest) {
      agentBest = score;
      agentIdx = idx;
    }
  });
  if (agentIdx !== null) {
    used.add(agentIdx);
    cols.push({
      colIndex: agentIdx,
      header: headers[agentIdx],
      displayLabel: 'Agent Name',
      role: 'agent'
    });
  }

  // 2. Date Range column
  let dateIdx: number | null = null;
  let dateBest = 0;
  normalized.forEach((h, idx) => {
    if (used.has(idx)) return;
    let score = 0;
    if (h === 'date range') score = 100;
    else if (h.includes('date range') || h.includes('report date') || h.includes('date period')) score = 95;
    else if (h === 'date' || h === 'period' || h === 'week' || h === 'shift date') score = 85;
    else if (h.includes('date') || h.includes('period')) score = 75;
    if (score > dateBest) {
      dateBest = score;
      dateIdx = idx;
    }
  });
  if (dateIdx !== null) {
    used.add(dateIdx);
    cols.push({
      colIndex: dateIdx,
      header: headers[dateIdx],
      displayLabel: 'Date Range',
      role: 'date'
    });
  }

  // 3. The 14 requested Core KPI columns in exact order
  for (const kpi of LEADER_CORE_KPIS) {
    let bestCol: number | null = null;
    let bestScore = 0;
    for (let idx = 0; idx < normalized.length; idx++) {
      if (used.has(idx)) continue;
      const score = kpi.scoreHeader(normalized[idx]);
      if (score > bestScore) {
        bestScore = score;
        bestCol = idx;
      }
    }
    if (bestCol !== null && bestScore > 0) {
      used.add(bestCol);
      cols.push({
        colIndex: bestCol,
        header: headers[bestCol],
        displayLabel: kpi.label,
        role: 'kpi'
      });
    }
  }

  return cols;
}

/**
 * 10-Column Executive Scorecard preset matching:
 * Agent Name, Voice Answered, Voice Answered AHT, Voice CSAT, Voice FCR,
 * Voice Agent Resolution, Pay to Performance, Transfer %, Transfer to Survey %, Voice Answered Take Rate
 */
export function buildQualityScorecardColumns(headers: string[]): FocusedTableColumn[] {
  const normalized = headers.map(normalizeHeaderText);
  const used = new Set<number>();
  const cols: FocusedTableColumn[] = [];

  const pickByScore = (scorer: (h: string) => number, displayLabel: string, role: 'agent' | 'date' | 'kpi') => {
    let bestCol: number | null = null;
    let bestScore = 0;
    for (let i = 0; i < normalized.length; i++) {
      if (used.has(i)) continue;
      const s = scorer(normalized[i]);
      if (s > bestScore) {
        bestScore = s;
        bestCol = i;
      }
    }
    if (bestCol !== null && bestScore > 0) {
      used.add(bestCol);
      cols.push({ colIndex: bestCol, header: headers[bestCol], displayLabel, role });
    }
  };

  pickByScore(h => {
    if (h === 'agent name' || h === 'representative' || h === 'rep name') return 100;
    if (h === 'agent' || h === 'employee name' || h === 'full name') return 90;
    if (h.includes('agent') && !/resolution|count|id|score|avg|average|rate/.test(h)) return 80;
    if (h === 'name') return 70;
    return 0;
  }, 'Agent Name', 'agent');

  pickByScore(h => {
    if (/aht|rate|%|per\s*contact|transfer|score|revenue|sales|needed/.test(h)) return 0;
    if (h === 'voice answered' || h === 'calls answered' || h === 'answered contacts') return 100;
    if (h.includes('answered') && (h.includes('voice') || h.includes('call') || h.includes('contact'))) return 90;
    if (h === 'calls' || h === 'contacts' || h === 'interactions') return 75;
    return 0;
  }, 'Voice Answered', 'kpi');

  const scorecardKpiIds: Array<{ id: string; label: string }> = [
    { id: 'answered_aht', label: 'Voice Answered AHT' },
    { id: 'csat', label: 'Voice CSAT' },
    { id: 'fcr', label: 'Voice FCR' },
    { id: 'agent_resolution', label: 'Voice Agent Resolution' },
    { id: 'pay_to_performance', label: 'Pay to Performance' },
    { id: 'transfer', label: 'Transfer %' },
    { id: 'transfer_to_survey', label: 'Transfer to Survey %' },
    { id: 'take_rate', label: 'Voice Answered Take Rate' }
  ];

  for (const item of scorecardKpiIds) {
    const kpiDef = LEADER_CORE_KPIS.find(k => k.id === item.id);
    if (!kpiDef) continue;
    pickByScore(kpiDef.scoreHeader, item.label, 'kpi');
  }

  return cols;
}

export interface TableScorecardTargets {
  ahtMax: number;
  csatMin: number;
  fcrMin: number;
  agentResMin: number;
  p2pMin: number;
  transferMax: number;
  transferSurveyMin: number;
  takeRateMin: number;
}

export const DEFAULT_TABLE_SCORECARD_TARGETS: TableScorecardTargets = {
  ahtMax: 1600,
  csatMin: 4.95,
  fcrMin: 87.0,
  agentResMin: 90.0,
  p2pMin: 87.0,
  transferMax: 14.5,
  transferSurveyMin: 50.0,
  takeRateMin: 36.0
};

export type CellTargetStatus = 'pass' | 'fail' | 'neutral';

export function evaluateTableCellStatus(
  headerOrLabel: string,
  rawValue: string,
  targets: TableScorecardTargets
): CellTargetStatus {
  const h = normalizeHeaderText(headerOrLabel);
  const trimmed = (rawValue || '').trim();
  if (!trimmed || trimmed === '—' || trimmed === '--' || trimmed === '-') return 'neutral';

  // Answered AHT (lower is better)
  if (h.includes('aht') || h.includes('handle time')) {
    const sec = parseDurationSeconds(trimmed);
    if (sec === null) return 'neutral';
    return sec <= targets.ahtMax ? 'pass' : 'fail';
  }

  // CSAT (1-5 scale)
  if (h.includes('csat') && !/count|survey|needed|target|date/.test(h)) {
    const val = parseNumericValue(trimmed);
    if (val === null) return 'neutral';
    return val >= targets.csatMin ? 'pass' : 'fail';
  }

  // FCR %
  if (h.includes('fcr') && !/needed|count|target/.test(h)) {
    let val = parseNumericValue(trimmed);
    if (val === null) return 'neutral';
    if (!trimmed.includes('%') && val > 0 && val <= 1.0) val *= 100;
    return val >= targets.fcrMin ? 'pass' : 'fail';
  }

  // Agent Resolution / VRR %
  if (h.includes('agent resolution') || h === 'vrr' || (h.includes('resolution') && !h.includes('needed'))) {
    let val = parseNumericValue(trimmed);
    if (val === null) return 'neutral';
    if (!trimmed.includes('%') && val > 0 && val <= 1.0) val *= 100;
    return val >= targets.agentResMin ? 'pass' : 'fail';
  }

  // Pay to Performance %
  if (h.includes('pay to performance') || h === 'p2p' || h.includes('overall score')) {
    let val = parseNumericValue(trimmed);
    if (val === null) return 'neutral';
    if (!trimmed.includes('%') && val > 0 && val <= 1.0) val *= 100;
    return val >= targets.p2pMin ? 'pass' : 'fail';
  }

  // Transfer to Survey % (must check BEFORE generic transfer)
  if ((h.includes('transfer') || h.includes('xfer')) && h.includes('survey')) {
    let val = parseNumericValue(trimmed);
    if (val === null) return 'neutral';
    if (!trimmed.includes('%') && val > 0 && val <= 1.0) val *= 100;
    return val >= targets.transferSurveyMin ? 'pass' : 'fail';
  }

  // Overall Transfer % (lower is better)
  if ((h === 'transfer' || h === 'transfer %' || h.includes('transfer')) && !/count|queue|target/.test(h)) {
    let val = parseNumericValue(trimmed);
    if (val === null) return 'neutral';
    if (!trimmed.includes('%') && val > 0 && val <= 1.0) val *= 100;
    return val <= targets.transferMax ? 'pass' : 'fail';
  }

  // Take Rate %
  if (h.includes('take rate') && !/survey|needed|calls/.test(h)) {
    let val = parseNumericValue(trimmed);
    if (val === null) return 'neutral';
    if (!trimmed.includes('%') && val > 0 && val <= 1.0) val *= 100;
    return val >= targets.takeRateMin ? 'pass' : 'fail';
  }

  return 'neutral';
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
