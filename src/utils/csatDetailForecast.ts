import { LeaderCsvFileRecord } from '../types';
import {
  isSummaryOrTotalRow,
  parseNumericValue,
  parseRawCsvText
} from './leaderVaultStorage';
import { getCanonicalAgentKey, resolveCanonicalAgentName } from './agentDirectory';

export type FcrBucket = 'Q1' | 'Q2' | 'Q3' | 'Q4';

export interface CsatDetailColumnMap {
  dateCol: number | null;
  agentCol: number | null;
  fcrCol: number | null;
  csatCol: number | null;
  q1KnowCol: number | null;
  q2CourtCol: number | null;
  callsCol: number | null;
}

export interface CsatForecastTargets {
  csatTarget: number; // default 4.90
  fcrTargetPct: number; // default 85.0
  agentResTargetPct?: number; // default 90.0
  takeRateTargetPct: number; // default 25.0
}

export interface DayByDayPerformanceRow {
  dateKey: string;
  dateLabel: string;
  surveys: number;
  q1: number;
  q2: number;
  q3: number;
  q4: number;
  uncategorizedFcr: number;
  totalFcr: number;
  dailyFcrPct: number | null;
  dailyVrrPct: number | null;
  dailyAgentResPct: number | null;
  dailyCsatAvg: number | null;
  dailyCsatCount: number;
  dailyQ1KnowAvg: number | null;
  dailyQ2CourtAvg: number | null;
  runningSurveys: number;
  runningQ1: number;
  runningQ2: number;
  runningTotalFcr: number;
  runningFcrPct: number | null;
  runningAgentResPct: number | null;
  runningCsatAvg: number | null;
  runningQ1KnowAvg: number | null;
  runningQ2CourtAvg: number | null;
}

export interface AgentForecastRow {
  agentName: string;
  surveys: number;
  callsAnswered: number;
  takeRatePct: number | null;
  surveysNeededTakeRate: number;
  q1: number;
  q2: number;
  q3: number;
  q4: number;
  blankFcr: number;
  resolvedCount: number;
  totalFcr: number;
  fcrPct: number | null;
  vrrPct: number | null;
  agentResPct: number | null;
  surveysNeededFcr: number;
  surveysNeededAgentRes: number;
  csatAvg: number | null;
  csatCount: number;
  q1KnowAvg: number | null;
  q2CourtAvg: number | null;
  surveysNeededCsat: number;
}

export interface CsatDetailAnalysis {
  columns: CsatDetailColumnMap;
  totalSurveyRows: number;
  excludedTotalRows: number;
  q1Count: number;
  q2Count: number;
  q3Count: number;
  q4Count: number;
  blankFcrCount: number;
  resolvedCount: number;
  uncategorizedFcrCount: number;
  totalFcrCount: number;
  mtdFcrPct: number;
  mtdVrrPct: number;
  mtdAgentResPct: number;
  csatCount: number;
  csatSum: number;
  mtdCsatAvg: number;
  q1KnowAvg: number | null;
  q2CourtAvg: number | null;
  teamCallsAnswered: number;
  callsSourceLabel: string;
  mtdTakeRatePct: number | null;
  neededSurveysFcr: number;
  neededSurveysAgentRes: number;
  neededSurveysCsat: number;
  neededSurveysTakeRate: number;
  neededSurveysTakeRateNewCalls: number;
  dayByDay: DayByDayPerformanceRow[];
  agents: AgentForecastRow[];
  detectedDaysCount: number;
  detectedDaysInMonth: number;
  recent3DayFcrPct: number | null;
  recent3DayAgentResPct: number | null;
  recent3DayCsatAvg: number | null;
  hasBinary01ScoresOnly: boolean;
}

/**
 * Exact FCR response categorization:
 * - Q1: Yes, resolved in one interaction
 * - Q2: Yes, but it took more than one interaction
 * - Q3: No, first interaction and not resolved
 * - Q4: No, and it took more than one interaction
 */
export function classifyFcrResponse(cell: string): FcrBucket | null {
  if (!cell) return null;
  const norm = cell
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();

  if (!norm || norm === '-' || norm === '--' || norm === 'n/a' || norm === 'na') {
    return null;
  }

  // Exact labels first (normalize punctuation such as commas/periods)
  const cleanPunct = norm.replace(/[.,]/g, '').replace(/\s+/g, ' ').trim();
  if (
    cleanPunct === 'yes resolved in one interaction'
  ) {
    return 'Q1';
  }
  if (
    cleanPunct === 'yes but it took more than one interaction'
  ) {
    return 'Q2';
  }
  if (
    cleanPunct === 'no first interaction and not resolved' ||
    cleanPunct === 'no this is my first interaction and it is not resolved'
  ) {
    return 'Q3';
  }
  if (
    cleanPunct === 'no and it took more than one interaction' ||
    cleanPunct === 'no i have contacted you more than once and it is still not resolved'
  ) {
    return 'Q4';
  }

  // Shorthand tokens (Q1/Q2/Q3/Q4) - ignore fiscal quarter labels like "Q1 2026" or "Q1-26"
  const isQuarterLabel = /^q[1-4][\s\-/]*(20\d{2}|19\d{2}|fy\d*|quarter|\d{2}$)/i.test(norm);
  if (!isQuarterLabel) {
    if (/^q1(\b|:|\s|-)/.test(norm)) return 'Q1';
    if (/^q2(\b|:|\s|-)/.test(norm)) return 'Q2';
    if (/^q3(\b|:|\s|-)/.test(norm)) return 'Q3';
    if (/^q4(\b|:|\s|-)/.test(norm)) return 'Q4';
  }

  // Semantic phrasing fallbacks
  const hasYes = /\byes\b/.test(norm);
  const hasNo = /\bno\b/.test(norm);
  const hasMoreThanOne =
    norm.includes('more than one') ||
    norm.includes('more than once') ||
    norm.includes('took more') ||
    norm.includes('multiple interaction') ||
    norm.includes('>1');
  const hasOneInteraction =
    norm.includes('one interaction') ||
    norm.includes('1 interaction') ||
    norm.includes('single interaction');

  if (hasYes && !hasMoreThanOne && (hasOneInteraction || (norm.includes('resolved') && !norm.includes('not resolved')))) {
    return 'Q1';
  }
  if (hasYes && hasMoreThanOne) {
    return 'Q2';
  }
  if (hasNo && !hasMoreThanOne && (norm.includes('first interaction') || norm.includes('not resolved'))) {
    return 'Q3';
  }
  if (hasNo && hasMoreThanOne) {
    return 'Q4';
  }

  return null;
}

export function normalizeSurveyDateKey(raw: string): { key: string; label: string } {
  const trimmed = (raw || '').trim();
  if (!trimmed) return { key: 'unknown', label: 'No Date' };

  // Strip time component if ISO/space timestamp e.g. 2026-11-18T14:22:00 or 2026-11-18 14:22
  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s].*)?$/);
  if (isoMatch) {
    const y = isoMatch[1];
    const m = isoMatch[2].padStart(2, '0');
    const d = isoMatch[3].padStart(2, '0');
    return { key: `${y}-${m}-${d}`, label: `${y}-${m}-${d}` };
  }

  // MM/DD/YYYY or M/D/YY (with optional time)
  const slashMatch = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})(?:\s.*)?$/);
  if (slashMatch) {
    const p1 = Number(slashMatch[1]);
    const p2 = Number(slashMatch[2]);
    let year = Number(slashMatch[3]);
    if (year < 100) year += 2000;
    // Assume MM/DD/YYYY unless p1 > 12
    const month = p1 > 12 ? p2 : p1;
    const day = p1 > 12 ? p1 : p2;
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const m = String(month).padStart(2, '0');
      const d = String(day).padStart(2, '0');
      return { key: `${year}-${m}-${d}`, label: `${year}-${m}-${d}` };
    }
  }

  // General Date.parse fallback (e.g. "Nov 18, 2026")
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime()) && parsed.getFullYear() >= 2000 && parsed.getFullYear() <= 2100) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return { key: `${y}-${m}-${d}`, label: `${y}-${m}-${d}` };
  }

  return { key: `raw:${trimmed}`, label: trimmed };
}

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[_/]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export function parseRatingScore(cell: string): number | null {
  if (!cell) return null;
  const trimmed = cell.trim();
  if (!trimmed || trimmed.includes('%')) return null;
  const direct = parseNumericValue(trimmed);
  if (direct !== null) {
    return direct >= 0 && direct <= 5.01 ? direct : null;
  }
  // Handle labeled Likert strings like "5 - Very Satisfied" or "4 (Agree)"
  const labeled = trimmed.match(/^([1-5](?:\.\d+)?)\s*(?:[-–—:/(]|$)/);
  if (labeled) {
    const n = Number(labeled[1]);
    if (Number.isFinite(n) && n >= 0 && n <= 5.01) return n;
  }
  return null;
}

export interface ScoreColumnProfile {
  isNumericScoreCol: boolean;
  hasReal1To5Scale: boolean;
  isBinary01Only: boolean;
}

export function profileScoreColumn(rows: string[][], colIdx: number): ScoreColumnProfile {
  let nonEmpty = 0;
  let valid = 0;
  let above1 = 0;
  let binary01 = 0;
  let percentCells = 0;

  for (const r of rows.slice(0, 150)) {
    const raw = (r[colIdx] ?? '').trim();
    if (!raw) continue;
    nonEmpty++;
    if (raw.includes('%')) {
      percentCells++;
      continue;
    }
    const n = parseRatingScore(raw);
    if (n !== null) {
      valid++;
      if (n > 1.001 && n <= 5.01) above1++;
      if (Math.abs(n) < 0.001 || Math.abs(n - 1) < 0.001) binary01++;
    }
  }

  const isNumericScoreCol =
    nonEmpty > 0 && valid > 0 && percentCells === 0 && valid / nonEmpty >= 0.7;
  const hasReal1To5Scale = isNumericScoreCol && above1 > 0;
  const isBinary01Only = isNumericScoreCol && above1 === 0 && binary01 / valid >= 0.9;

  return { isNumericScoreCol, hasReal1To5Scale, isBinary01Only };
}

export function detectCsatDetailColumns(headers: string[], rows: string[][]): CsatDetailColumnMap {
  const normHeaders = headers.map(normalizeHeader);
  const sampleRows = rows.slice(0, 150);

  // 1. Detect FCR Q1-Q4 response column (inspect values first!)
  let fcrCol: number | null = null;
  let bestFcrHits = 0;
  for (let c = 0; c < headers.length; c++) {
    let hits = 0;
    for (const r of sampleRows) {
      if (classifyFcrResponse(r[c] ?? '') !== null) hits++;
    }
    if (hits > bestFcrHits) {
      bestFcrHits = hits;
      fcrCol = c;
    }
  }
  if (fcrCol === null) {
    let bestScore = 0;
    normHeaders.forEach((h, idx) => {
      let s = 0;
      if (h === 'fcr' || h === 'fcr response' || h === 'fcr status') s = 100;
      else if (h.includes('fcr') && !h.includes('needed') && !h.includes('%')) s = 85;
      else if (h.includes('resolved') || h.includes('first call')) s = 75;
      if (s > bestScore) {
        bestScore = s;
        fcrCol = idx;
      }
    });
  }

  // 2. Detect Agent Name column
  let agentCol: number | null = null;
  let bestAgentScore = 0;
  normHeaders.forEach((h, idx) => {
    if (idx === fcrCol) return;
    let s = 0;
    if (h === 'agent name' || h === 'representative' || h === 'rep name') s = 100;
    else if (h === 'agent' || h === 'employee name' || h === 'handled by' || h === 'owner') s = 90;
    else if (h.includes('agent') && !/resolution|count|id|score|avg/.test(h)) s = 80;
    else if (h === 'name') s = 65;
    if (s > bestAgentScore) {
      bestAgentScore = s;
      agentCol = idx;
    }
  });

  // 3. Detect Date column
  let dateCol: number | null = null;
  let bestDateScore = 0;
  normHeaders.forEach((h, idx) => {
    if (idx === fcrCol || idx === agentCol) return;
    let s = 0;
    if (h === 'survey date' || h === 'interaction date' || h === 'created date' || h === 'date') s = 100;
    else if (h.includes('date') && !h.includes('update')) s = 90;
    else if (h.includes('created') || h.includes('submitted') || h.includes('timestamp')) s = 80;
    if (s > 0) {
      let dateHits = 0;
      for (const r of sampleRows.slice(0, 20)) {
        const res = normalizeSurveyDateKey(r[idx] ?? '');
        if (/^\d{4}-\d{2}-\d{2}$/.test(res.key)) dateHits++;
      }
      const totalScore = s + (dateHits > 0 ? 20 : 0);
      if (totalScore > bestDateScore) {
        bestDateScore = totalScore;
        dateCol = idx;
      }
    }
  });

  const nonScoreWords = /needed|target|flag|pass|fail|binary|top\s*box|met|eligible|count|survey|id|comment|text|verbatim|reason|notes/;

  // 4. Detect Q1 Knowledge & Q2 Courteous/Courtesy columns (strongly prefer 1-5 scale over 0/1 flags)
  let q1KnowCol: number | null = null;
  let bestKnowScore = -999;
  let q2CourtCol: number | null = null;
  let bestCourtScore = -999;

  normHeaders.forEach((h, idx) => {
    if (idx === fcrCol || idx === agentCol || idx === dateCol) return;
    if (nonScoreWords.test(h)) return;
    const prof = profileScoreColumn(sampleRows, idx);
    if (!prof.isNumericScoreCol) return;
    const scaleBonus = prof.hasReal1To5Scale ? 200 : prof.isBinary01Only ? -80 : 0;

    if ((h.includes('know') || h.includes('q1')) && !h.includes('courte')) {
      let base = 0;
      if (h === 'knowledge' || h === 'q1 knowledge' || h === 'q1 - knowledge' || h === 'knowledge score') base = 100;
      else if (h.includes('know')) base = 85;
      else if (/\bq1\b/.test(h)) base = 55;
      const total = base + scaleBonus;
      if (base > 0 && total > bestKnowScore) {
        bestKnowScore = total;
        q1KnowCol = idx;
      }
    }

    if ((h.includes('courte') || h.includes('q2')) && !h.includes('know')) {
      let base = 0;
      if (h === 'courteous' || h === 'courtesy' || h === 'q2 courteous' || h === 'q2 courtesy' || h === 'q2 - courteous') base = 100;
      else if (h.includes('courte')) base = 85;
      else if (/\bq2\b/.test(h)) base = 55;
      const total = base + scaleBonus;
      if (base > 0 && total > bestCourtScore) {
        bestCourtScore = total;
        q2CourtCol = idx;
      }
    }
  });

  // 5. Detect Overall CSAT score column (strongly prefer 1-5 scale over 0/1 flags)
  let csatCol: number | null = null;
  let bestCsatScore = -999;
  let bestCsatIsBinary = false;
  normHeaders.forEach((h, idx) => {
    if (idx === fcrCol || idx === agentCol || idx === dateCol || idx === q1KnowCol || idx === q2CourtCol) return;
    if (nonScoreWords.test(h)) return;
    const prof = profileScoreColumn(sampleRows, idx);
    if (!prof.isNumericScoreCol) return;
    const scaleBonus = prof.hasReal1To5Scale ? 200 : prof.isBinary01Only ? -80 : 0;

    let base = 0;
    if (h === 'csat' || h === 'overall csat' || h === 'csat score' || h === 'voice csat' || h === 'overall satisfaction') base = 100;
    else if (h.includes('csat') || h.includes('satisfaction') || h === 'eoc') base = 85;
    else if (h.includes('score') || h.includes('rating')) base = 60;
    const total = base + scaleBonus;
    if (base > 0 && total > bestCsatScore) {
      bestCsatScore = total;
      csatCol = idx;
      bestCsatIsBinary = prof.isBinary01Only;
    }
  });

  // When both Knowledge & Courteous have real 1-5 ratings (Pega CSAT Detail raw exports),
  // CSAT is always (Knowledge + Courteous) / 2. Avoid mis-binding CSAT to secondary survey
  // score columns (e.g. Company/Product/Effort rating) or 0/1 flags unless manually overridden.
  const knowAndCourtAre1To5 =
    q1KnowCol !== null &&
    q2CourtCol !== null &&
    (profileScoreColumn(sampleRows, q1KnowCol).hasReal1To5Scale ||
      profileScoreColumn(sampleRows, q2CourtCol).hasReal1To5Scale);
  const knowOrCourtIs1To5 =
    (q1KnowCol !== null && profileScoreColumn(sampleRows, q1KnowCol).hasReal1To5Scale) ||
    (q2CourtCol !== null && profileScoreColumn(sampleRows, q2CourtCol).hasReal1To5Scale);
  if (knowAndCourtAre1To5 || (csatCol !== null && bestCsatIsBinary && knowOrCourtIs1To5)) {
    csatCol = null;
  }

  // 6. Optional Calls column
  let callsCol: number | null = null;
  let bestCallsScore = 0;
  normHeaders.forEach((h, idx) => {
    if ([fcrCol, agentCol, dateCol, csatCol, q1KnowCol, q2CourtCol].includes(idx)) return;
    let s = 0;
    if (h === 'voice answered' || h === 'calls answered') s = 100;
    else if (h === 'calls' || h === 'contacts' || h === 'interactions') s = 85;
    if (s > bestCallsScore) {
      bestCallsScore = s;
      callsCol = idx;
    }
  });

  return { dateCol, agentCol, fcrCol, csatCol, q1KnowCol, q2CourtCol, callsCol };
}

function cleanAgentKey(name: string): string {
  return getCanonicalAgentKey(name);
}

export function extractVaultCallsReference(vaultFiles: LeaderCsvFileRecord[]): {
  teamCalls: number;
  callsByAgent: Map<string, number>;
  sourceLabel: string;
} {
  const priorityOrder: Array<LeaderCsvFileRecord['category']> = ['mtd', 'yesterday', 'dod'];
  let chosenFile: LeaderCsvFileRecord | null = null;

  for (const cat of priorityOrder) {
    const match = vaultFiles.find(f => f.category === cat);
    if (match) {
      chosenFile = match;
      break;
    }
  }

  if (!chosenFile) {
    return { teamCalls: 0, callsByAgent: new Map(), sourceLabel: 'Manual / Not linked' };
  }

  const parsed = parseRawCsvText(chosenFile.rawContent);
  const norm = parsed.headers.map(normalizeHeader);

  let agentIdx: number | null = null;
  let agentBest = 0;
  norm.forEach((h, idx) => {
    let s = 0;
    if (h === 'agent name' || h === 'representative') s = 100;
    else if (h === 'agent' || h === 'name' || h === 'row labels') s = 80;
    if (s > agentBest) {
      agentBest = s;
      agentIdx = idx;
    }
  });

  let callsIdx: number | null = null;
  let callsBest = 0;
  norm.forEach((h, idx) => {
    if (idx === agentIdx) return;
    if (/aht|rate|%|per\s*contact|transfer|score/.test(h)) return;
    let s = 0;
    if (h === 'voice answered' || h === 'calls answered' || h === 'answered contacts') s = 100;
    else if (h.includes('answered') && (h.includes('call') || h.includes('contact') || h.includes('voice'))) s = 92;
    else if (h === 'calls' || h === 'contacts' || h === 'interactions') s = 80;
    if (s > callsBest) {
      callsBest = s;
      callsIdx = idx;
    }
  });

  if (callsIdx === null) {
    return { teamCalls: 0, callsByAgent: new Map(), sourceLabel: 'No Calls column in MTD/Yesterday CSV' };
  }

  let teamCalls = 0;
  const callsByAgent = new Map<string, number>();

  for (const row of parsed.rows) {
    if (isSummaryOrTotalRow(row)) continue;
    const callsVal = parseNumericValue(row[callsIdx] ?? '');
    if (callsVal === null || callsVal < 0) continue;
    teamCalls += callsVal;
    if (agentIdx !== null) {
      const name = (row[agentIdx] ?? '').trim();
      if (name) {
        const key = cleanAgentKey(name);
        callsByAgent.set(key, (callsByAgent.get(key) || 0) + callsVal);
      }
    }
  }

  return {
    teamCalls: Math.round(teamCalls),
    callsByAgent,
    sourceLabel: chosenFile.fileName
  };
}

export function computeNeededFcrSurveys(q1: number, totalFcr: number, targetPct: number): number {
  if (totalFcr <= 0 || targetPct >= 100) return 0;
  const currentPct = (q1 / totalFcr) * 100;
  if (currentPct >= targetPct) return 0;
  const T = targetPct / 100;
  return Math.max(0, Math.ceil((T * totalFcr - q1) / (1 - T)));
}

export function computeNeededCsatSurveys(csatSum: number, csatCount: number, targetCsat: number): number {
  if (csatCount <= 0 || targetCsat >= 5.0) return 0;
  const current = csatSum / csatCount;
  if (current >= targetCsat) return 0;
  return Math.max(0, Math.ceil((targetCsat * csatCount - csatSum) / (5.0 - targetCsat)));
}

export function computeNeededTakeRateSurveys(surveys: number, calls: number, targetPct: number): {
  onCurrentCalls: number;
  withNewCalls: number;
} {
  if (calls <= 0 || targetPct <= 0) return { onCurrentCalls: 0, withNewCalls: 0 };
  const currentRate = (surveys / calls) * 100;
  if (currentRate >= targetPct) return { onCurrentCalls: 0, withNewCalls: 0 };
  const T = targetPct / 100;
  const onCurrentCalls = Math.max(0, Math.ceil(T * calls) - surveys);
  const withNewCalls = T < 1 ? Math.max(0, Math.ceil((T * calls - surveys) / (1 - T))) : 0;
  return { onCurrentCalls, withNewCalls };
}

export function analyzeCsatDetailCsv(
  headers: string[],
  rows: string[][],
  targets: CsatForecastTargets,
  vaultFiles: LeaderCsvFileRecord[],
  manualTeamCallsOverride?: number | null,
  manualAgentCallsOverrides?: Record<string, number>,
  manualColumnOverrides?: Partial<CsatDetailColumnMap>
): CsatDetailAnalysis {
  const autoCols = detectCsatDetailColumns(headers, rows);
  const columns: CsatDetailColumnMap = {
    dateCol: manualColumnOverrides?.dateCol !== undefined ? manualColumnOverrides.dateCol : autoCols.dateCol,
    agentCol: manualColumnOverrides?.agentCol !== undefined ? manualColumnOverrides.agentCol : autoCols.agentCol,
    fcrCol: manualColumnOverrides?.fcrCol !== undefined ? manualColumnOverrides.fcrCol : autoCols.fcrCol,
    csatCol: manualColumnOverrides?.csatCol !== undefined ? manualColumnOverrides.csatCol : autoCols.csatCol,
    q1KnowCol: manualColumnOverrides?.q1KnowCol !== undefined ? manualColumnOverrides.q1KnowCol : autoCols.q1KnowCol,
    q2CourtCol: manualColumnOverrides?.q2CourtCol !== undefined ? manualColumnOverrides.q2CourtCol : autoCols.q2CourtCol,
    callsCol: manualColumnOverrides?.callsCol !== undefined ? manualColumnOverrides.callsCol : autoCols.callsCol
  };

  const callsRef = extractVaultCallsReference(vaultFiles);

  let excludedTotalRows = 0;
  const validRows = rows.filter(r => {
    if (isSummaryOrTotalRow(r)) {
      excludedTotalRows++;
      return false;
    }
    return true;
  });

  let q1Count = 0;
  let q2Count = 0;
  let q3Count = 0;
  let q4Count = 0;
  let uncategorizedFcrCount = 0;
  let csatSum = 0;
  let csatCount = 0;
  let q1KnowSum = 0;
  let q1KnowCount = 0;
  let q2CourtSum = 0;
  let q2CourtCount = 0;

  interface DayAcc {
    dateKey: string;
    dateLabel: string;
    surveys: number;
    q1: number;
    q2: number;
    q3: number;
    q4: number;
    uncategorizedFcr: number;
    csatSum: number;
    csatCount: number;
    q1KnowSum: number;
    q1KnowCount: number;
    q2CourtSum: number;
    q2CourtCount: number;
  }

  interface AgentAcc {
    agentName: string;
    surveys: number;
    q1: number;
    q2: number;
    q3: number;
    q4: number;
    csatSum: number;
    csatCount: number;
    q1KnowSum: number;
    q1KnowCount: number;
    q2CourtSum: number;
    q2CourtCount: number;
    rowCallsSum: number;
  }

  const dayMap = new Map<string, DayAcc>();
  const agentMap = new Map<string, AgentAcc>();

  for (const row of validRows) {
    const dateInfo =
      columns.dateCol !== null
        ? normalizeSurveyDateKey(row[columns.dateCol] ?? '')
        : { key: 'all', label: 'All Dates' };

    const rawAgentName =
      columns.agentCol !== null
        ? (row[columns.agentCol] ?? '').trim()
        : '';
    const agentName =
      columns.agentCol !== null
        ? (rawAgentName ? resolveCanonicalAgentName(rawAgentName) : 'Unassigned')
        : 'All Agents';

    const fcrBucket =
      columns.fcrCol !== null ? classifyFcrResponse(row[columns.fcrCol] ?? '') : null;

    const kVal = columns.q1KnowCol !== null ? parseRatingScore(row[columns.q1KnowCol] ?? '') : null;
    const cVal = columns.q2CourtCol !== null ? parseRatingScore(row[columns.q2CourtCol] ?? '') : null;
    let rowCsat = columns.csatCol !== null ? parseRatingScore(row[columns.csatCol] ?? '') : null;

    if (rowCsat === null) {
      if (kVal !== null && cVal !== null) rowCsat = (kVal + cVal) / 2;
      else if (kVal !== null) rowCsat = kVal;
      else if (cVal !== null) rowCsat = cVal;
    }

    if (fcrBucket === 'Q1') q1Count++;
    else if (fcrBucket === 'Q2') q2Count++;
    else if (fcrBucket === 'Q3') q3Count++;
    else if (fcrBucket === 'Q4') q4Count++;
    else if (columns.fcrCol !== null && (row[columns.fcrCol] ?? '').trim()) uncategorizedFcrCount++;

    if (rowCsat !== null && rowCsat >= 0 && rowCsat <= 5.01) {
      csatSum += rowCsat;
      csatCount++;
    }
    if (kVal !== null && kVal >= 0 && kVal <= 5.01) {
      q1KnowSum += kVal;
      q1KnowCount++;
    }
    if (cVal !== null && cVal >= 0 && cVal <= 5.01) {
      q2CourtSum += cVal;
      q2CourtCount++;
    }

    // Day accumulator
    let dAcc = dayMap.get(dateInfo.key);
    if (!dAcc) {
      dAcc = {
        dateKey: dateInfo.key,
        dateLabel: dateInfo.label,
        surveys: 0,
        q1: 0,
        q2: 0,
        q3: 0,
        q4: 0,
        uncategorizedFcr: 0,
        csatSum: 0,
        csatCount: 0,
        q1KnowSum: 0,
        q1KnowCount: 0,
        q2CourtSum: 0,
        q2CourtCount: 0
      };
      dayMap.set(dateInfo.key, dAcc);
    }
    dAcc.surveys++;
    if (fcrBucket === 'Q1') dAcc.q1++;
    else if (fcrBucket === 'Q2') dAcc.q2++;
    else if (fcrBucket === 'Q3') dAcc.q3++;
    else if (fcrBucket === 'Q4') dAcc.q4++;
    else if (columns.fcrCol !== null && (row[columns.fcrCol] ?? '').trim()) dAcc.uncategorizedFcr++;
    if (rowCsat !== null && rowCsat >= 0 && rowCsat <= 5.01) {
      dAcc.csatSum += rowCsat;
      dAcc.csatCount++;
    }
    if (kVal !== null && kVal >= 0 && kVal <= 5.01) {
      dAcc.q1KnowSum += kVal;
      dAcc.q1KnowCount++;
    }
    if (cVal !== null && cVal >= 0 && cVal <= 5.01) {
      dAcc.q2CourtSum += cVal;
      dAcc.q2CourtCount++;
    }

    // Agent accumulator
    let aAcc = agentMap.get(agentName);
    if (!aAcc) {
      aAcc = {
        agentName,
        surveys: 0,
        q1: 0,
        q2: 0,
        q3: 0,
        q4: 0,
        csatSum: 0,
        csatCount: 0,
        q1KnowSum: 0,
        q1KnowCount: 0,
        q2CourtSum: 0,
        q2CourtCount: 0,
        rowCallsSum: 0
      };
      agentMap.set(agentName, aAcc);
    }
    aAcc.surveys++;
    if (fcrBucket === 'Q1') aAcc.q1++;
    else if (fcrBucket === 'Q2') aAcc.q2++;
    else if (fcrBucket === 'Q3') aAcc.q3++;
    else if (fcrBucket === 'Q4') aAcc.q4++;
    if (rowCsat !== null && rowCsat >= 0 && rowCsat <= 5.01) {
      aAcc.csatSum += rowCsat;
      aAcc.csatCount++;
    }
    if (kVal !== null && kVal >= 0 && kVal <= 5.01) {
      aAcc.q1KnowSum += kVal;
      aAcc.q1KnowCount++;
    }
    if (cVal !== null && cVal >= 0 && cVal <= 5.01) {
      aAcc.q2CourtSum += cVal;
      aAcc.q2CourtCount++;
    }
    if (columns.callsCol !== null) {
      const c = parseNumericValue(row[columns.callsCol] ?? '');
      if (c !== null && c > 0) aAcc.rowCallsSum += c;
    }
  }

  // Chronological Day-to-Day Performance with running MTD FCR, Agent Resolution & CSAT
  const sortedDays = Array.from(dayMap.values()).sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  let runSurveys = 0;
  let runQ1 = 0;
  let runQ2 = 0;
  let runTotalFcr = 0;
  let runCsatSum = 0;
  let runCsatCount = 0;
  let runKnowSum = 0;
  let runKnowCount = 0;
  let runCourtSum = 0;
  let runCourtCount = 0;

  const dayByDay: DayByDayPerformanceRow[] = sortedDays.map(d => {
    const totalFcr = d.q1 + d.q2 + d.q3 + d.q4;
    const dailyAgentResPct = totalFcr > 0 ? ((d.q1 + d.q2) / totalFcr) * 100 : null;
    runSurveys += d.surveys;
    runQ1 += d.q1;
    runQ2 += d.q2;
    runTotalFcr += totalFcr;
    runCsatSum += d.csatSum;
    runCsatCount += d.csatCount;
    runKnowSum += d.q1KnowSum;
    runKnowCount += d.q1KnowCount;
    runCourtSum += d.q2CourtSum;
    runCourtCount += d.q2CourtCount;

    const dailyQ1KnowAvg = d.q1KnowCount > 0 ? d.q1KnowSum / d.q1KnowCount : null;
    const dailyQ2CourtAvg = d.q2CourtCount > 0 ? d.q2CourtSum / d.q2CourtCount : null;
    const dailyCsatAvg =
      columns.csatCol === null && dailyQ1KnowAvg !== null && dailyQ2CourtAvg !== null
        ? (dailyQ1KnowAvg + dailyQ2CourtAvg) / 2
        : d.csatCount > 0
        ? d.csatSum / d.csatCount
        : null;

    const runningQ1KnowAvg = runKnowCount > 0 ? runKnowSum / runKnowCount : null;
    const runningQ2CourtAvg = runCourtCount > 0 ? runCourtSum / runCourtCount : null;
    const runningCsatAvg =
      columns.csatCol === null && runningQ1KnowAvg !== null && runningQ2CourtAvg !== null
        ? (runningQ1KnowAvg + runningQ2CourtAvg) / 2
        : runCsatCount > 0
        ? runCsatSum / runCsatCount
        : null;

    return {
      dateKey: d.dateKey,
      dateLabel: d.dateLabel,
      surveys: d.surveys,
      q1: d.q1,
      q2: d.q2,
      q3: d.q3,
      q4: d.q4,
      uncategorizedFcr: d.uncategorizedFcr,
      totalFcr,
      dailyFcrPct: totalFcr > 0 ? (d.q1 / totalFcr) * 100 : null,
      dailyVrrPct: dailyAgentResPct,
      dailyAgentResPct,
      dailyCsatAvg,
      dailyCsatCount: d.csatCount,
      dailyQ1KnowAvg,
      dailyQ2CourtAvg,
      runningSurveys: runSurveys,
      runningQ1: runQ1,
      runningQ2: runQ2,
      runningTotalFcr: runTotalFcr,
      runningFcrPct: runTotalFcr > 0 ? (runQ1 / runTotalFcr) * 100 : null,
      runningAgentResPct: runTotalFcr > 0 ? ((runQ1 + runQ2) / runTotalFcr) * 100 : null,
      runningCsatAvg,
      runningQ1KnowAvg,
      runningQ2CourtAvg
    };
  });

  // Recent 3-day pace
  const datedDays = dayByDay.filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d.dateKey));
  const recentDays = datedDays.slice(-3);
  const recent3Q1 = recentDays.reduce((s, d) => s + d.q1, 0);
  const recent3Q1Q2 = recentDays.reduce((s, d) => s + d.q1 + d.q2, 0);
  const recent3FcrTotal = recentDays.reduce((s, d) => s + d.totalFcr, 0);
  const recent3CsatSum = sortedDays
    .filter(d => recentDays.some(r => r.dateKey === d.dateKey))
    .reduce((s, d) => s + d.csatSum, 0);
  const recent3CsatCount = recentDays.reduce((s, d) => s + d.dailyCsatCount, 0);

  // Days in month detection
  let detectedDaysInMonth = 30;
  if (datedDays.length > 0) {
    const last = datedDays[datedDays.length - 1].dateKey;
    const [yStr, mStr] = last.split('-');
    const y = Number(yStr);
    const m = Number(mStr);
    if (y > 2000 && m >= 1 && m <= 12) {
      detectedDaysInMonth = new Date(y, m, 0).getDate();
    }
  }

  const agentResTargetPct = targets.agentResTargetPct ?? 90.0;

  // Per-Agent Breakdown & Needed Surveys
  const agents: AgentForecastRow[] = Array.from(agentMap.values())
    .map(a => {
      const totalFcr = a.q1 + a.q2 + a.q3 + a.q4;
      const resolvedCount = a.q1 + a.q2;
      const fcrPct = totalFcr > 0 ? (a.q1 / totalFcr) * 100 : null;
      const agentResPct = totalFcr > 0 ? (resolvedCount / totalFcr) * 100 : null;
      const q1KnowAvg = a.q1KnowCount > 0 ? a.q1KnowSum / a.q1KnowCount : null;
      const q2CourtAvg = a.q2CourtCount > 0 ? a.q2CourtSum / a.q2CourtCount : null;
      const csatAvg =
        columns.csatCol === null && q1KnowAvg !== null && q2CourtAvg !== null
          ? (q1KnowAvg + q2CourtAvg) / 2
          : a.csatCount > 0
          ? a.csatSum / a.csatCount
          : null;
      const effectiveAgentCsatSum = csatAvg !== null && a.csatCount > 0 ? csatAvg * a.csatCount : a.csatSum;

      const overrideCalls = manualAgentCallsOverrides?.[a.agentName];
      const matchedVaultCalls = callsRef.callsByAgent.get(cleanAgentKey(a.agentName)) || 0;
      const callsAnswered =
        overrideCalls !== undefined
          ? overrideCalls
          : matchedVaultCalls > 0
          ? matchedVaultCalls
          : a.rowCallsSum;

      const takeRatePct = callsAnswered > 0 ? (a.surveys / callsAnswered) * 100 : null;
      const neededTr = computeNeededTakeRateSurveys(a.surveys, callsAnswered, targets.takeRateTargetPct);

      return {
        agentName: a.agentName,
        surveys: a.surveys,
        callsAnswered,
        takeRatePct,
        surveysNeededTakeRate: neededTr.onCurrentCalls,
        q1: a.q1,
        q2: a.q2,
        q3: a.q3,
        q4: a.q4,
        blankFcr: Math.max(0, a.surveys - totalFcr),
        resolvedCount,
        totalFcr,
        fcrPct,
        vrrPct: agentResPct,
        agentResPct,
        surveysNeededFcr: computeNeededFcrSurveys(a.q1, totalFcr, targets.fcrTargetPct),
        surveysNeededAgentRes: computeNeededFcrSurveys(resolvedCount, totalFcr, agentResTargetPct),
        csatAvg,
        csatCount: a.csatCount,
        q1KnowAvg,
        q2CourtAvg,
        surveysNeededCsat: computeNeededCsatSurveys(effectiveAgentCsatSum, a.csatCount, targets.csatTarget)
      };
    })
    .sort((a, b) => a.agentName.localeCompare(b.agentName));

  const totalFcrCount = q1Count + q2Count + q3Count + q4Count;
  const blankFcrCount = Math.max(0, validRows.length - totalFcrCount);
  const resolvedCount = q1Count + q2Count;
  const mtdFcrPct = totalFcrCount > 0 ? (q1Count / totalFcrCount) * 100 : 0;
  const mtdAgentResPct = totalFcrCount > 0 ? (resolvedCount / totalFcrCount) * 100 : 0;
  const q1KnowAvg = q1KnowCount > 0 ? q1KnowSum / q1KnowCount : null;
  const q2CourtAvg = q2CourtCount > 0 ? q2CourtSum / q2CourtCount : null;
  const mtdCsatAvg =
    columns.csatCol === null && q1KnowAvg !== null && q2CourtAvg !== null
      ? (q1KnowAvg + q2CourtAvg) / 2
      : csatCount > 0
      ? csatSum / csatCount
      : 0;
  const effectiveCsatSum =
    columns.csatCol === null && q1KnowAvg !== null && q2CourtAvg !== null && csatCount > 0
      ? mtdCsatAvg * csatCount
      : csatSum;

  const summedAgentCalls = agents.reduce((s, a) => s + a.callsAnswered, 0);
  const teamCallsAnswered =
    manualTeamCallsOverride !== null && manualTeamCallsOverride !== undefined
      ? manualTeamCallsOverride
      : callsRef.teamCalls > 0
      ? callsRef.teamCalls
      : summedAgentCalls;

  const mtdTakeRatePct = teamCallsAnswered > 0 ? (validRows.length / teamCallsAnswered) * 100 : null;
  const teamTrNeeded = computeNeededTakeRateSurveys(validRows.length, teamCallsAnswered, targets.takeRateTargetPct);

  return {
    columns,
    totalSurveyRows: validRows.length,
    excludedTotalRows,
    q1Count,
    q2Count,
    q3Count,
    q4Count,
    blankFcrCount,
    resolvedCount,
    uncategorizedFcrCount,
    totalFcrCount,
    mtdFcrPct,
    mtdVrrPct: mtdAgentResPct,
    mtdAgentResPct,
    csatCount,
    csatSum: effectiveCsatSum,
    mtdCsatAvg,
    q1KnowAvg,
    q2CourtAvg,
    teamCallsAnswered,
    callsSourceLabel:
      manualTeamCallsOverride !== null && manualTeamCallsOverride !== undefined
        ? 'Manual input'
        : callsRef.sourceLabel,
    mtdTakeRatePct,
    neededSurveysFcr: computeNeededFcrSurveys(q1Count, totalFcrCount, targets.fcrTargetPct),
    neededSurveysAgentRes: computeNeededFcrSurveys(resolvedCount, totalFcrCount, agentResTargetPct),
    neededSurveysCsat: computeNeededCsatSurveys(effectiveCsatSum, csatCount, targets.csatTarget),
    neededSurveysTakeRate: teamTrNeeded.onCurrentCalls,
    neededSurveysTakeRateNewCalls: teamTrNeeded.withNewCalls,
    dayByDay,
    agents,
    detectedDaysCount: Math.max(1, datedDays.length),
    detectedDaysInMonth,
    recent3DayFcrPct: recent3FcrTotal > 0 ? (recent3Q1 / recent3FcrTotal) * 100 : null,
    recent3DayAgentResPct: recent3FcrTotal > 0 ? (recent3Q1Q2 / recent3FcrTotal) * 100 : null,
    recent3DayCsatAvg: recent3CsatCount > 0 ? recent3CsatSum / recent3CsatCount : null,
    hasBinary01ScoresOnly:
      [columns.q1KnowCol, columns.q2CourtCol, columns.csatCol]
        .filter((c): c is number => c !== null)
        .some(c => profileScoreColumn(validRows, c).isBinary01Only)
  };
}
