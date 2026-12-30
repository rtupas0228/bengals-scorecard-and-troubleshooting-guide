import { LeaderCsvFileRecord } from '../types';
import {
  getCanonicalAgentKey,
  isDeamRosterAgent,
  isRtupasSupervisor,
  normalizeSupervisorKey,
  findBestSupervisorColumn,
  resolveCanonicalAgentName
} from './agentDirectory';
import {
  classifyFcrResponse,
  computeNeededFcrSurveys,
  normalizeSurveyDateKey,
  parseRatingScore,
  profileScoreColumn
} from './csatDetailForecast';
import { isSummaryOrTotalRow, parseNumericValue, parseRawCsvText } from './leaderVaultStorage';

export interface ScorecardTargets {
  csatTarget: number;        // e.g. 4.95
  fcrTargetPct: number;      // e.g. 87
  agentResTargetPct?: number; // e.g. 90
  takeRateTargetPct: number; // e.g. 36
}

export interface AgentScorecardRow {
  agentKey: string;
  agentName: string;
  caseCount: number;
  knowledgeAvg: number | null;
  courteousAvg: number | null;
  csatAvg: number | null;
  calls: number;
  leads: number;
  sales: number;
  takeRateSurveys: number;
  takeRatePct: number | null;
  q1Count: number;
  q2Count: number;
  totalFcrCount: number;
  fcrPct: number | null;
  agentResolutionPct: number | null;
  q1NeededForTarget: number;
  surveysNeededForTarget: number;
  mtdCalls: number;
  mtdSurveys: number;
  mtdTakeRatePct: number | null;
  neededTodayForMtdTarget: number;
}

export interface ScorecardColumnOverrides {
  knowledgeCol?: number | null;
  courteousCol?: number | null;
  csatCol?: number | null;
  fcrQCol?: number | null;
  fcrNumCol?: number | null;
  callsCol?: number | null;
  leadsCol?: number | null;
  salesCol?: number | null;
}

export interface AgentScorecardSummary {
  rows: AgentScorecardRow[];
  grandTotal: {
    caseCount: number;
    knowledgeAvg: number | null;
    courteousAvg: number | null;
    csatAvg: number | null;
    calls: number;
    leads: number;
    sales: number;
    takeRateSurveys: number;
    takeRatePct: number | null;
    fcrPct: number | null;
    agentResolutionPct: number | null;
    q1NeededForTarget: number;
    surveysNeededForTarget: number;
    mtdCalls: number;
    mtdTakeRatePct: number | null;
    neededTodayForMtdTarget: number;
  };
  mtdSourceName: string | null;
  callsSourceName: string | null;
  dateFilterValues: string[];
  detectedColumns: {
    knowledgeCol: number | null;
    courteousCol: number | null;
    csatCol: number | null;
    fcrQCol: number | null;
    fcrNumCol: number | null;
    callsCol: number | null;
    leadsCol: number | null;
    salesCol: number | null;
  };
  binary01Columns: string[];
}

function normH(h: string): string {
  return h.toLowerCase().replace(/[_/]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function detectColumnsForScorecard(headers: string[], rows: string[][]) {
  const nh = headers.map(normH);
  const sample = rows.slice(0, 120);

  let agentCol: number | null = null;
  let bestAgent = 0;
  nh.forEach((h, i) => {
    if (/resolution|count|id|score|avg|supervisor|manager|lead|report/.test(h)) return;
    let s = 0;
    if (h === 'agent name' || h === 'representative' || h === 'rep name') s = 100;
    else if (h === 'agent' || h === 'employee name' || h === 'handled by' || h === 'owner' || h === 'row labels') s = 90;
    else if (h.includes('agent') && h.includes('name')) s = 85;
    else if (h === 'name') s = 65;
    if (s > bestAgent) {
      bestAgent = s;
      agentCol = i;
    }
  });

  // FCR Q1-Q4 text column vs numeric % column
  let fcrQCol: number | null = null;
  let bestFcrQHits = 0;
  for (let c = 0; c < headers.length; c++) {
    let hits = 0;
    for (const r of sample) {
      if (classifyFcrResponse(r[c] ?? '') !== null) hits++;
    }
    if (hits > bestFcrQHits) {
      bestFcrQHits = hits;
      fcrQCol = c;
    }
  }
  if (bestFcrQHits < 2) fcrQCol = null;

  let fcrNumCol: number | null = null;
  if (fcrQCol === null) {
    let bestFcrNum = 0;
    nh.forEach((h, i) => {
      if (i === agentCol || /needed|target/.test(h)) return;
      let s = 0;
      if (h === 'fcr' || h === 'voice fcr' || h === 'fcr %') s = 100;
      else if (h.includes('fcr')) s = 85;
      if (s > bestFcrNum) {
        bestFcrNum = s;
        fcrNumCol = i;
      }
    });
  }

  let agentResNumCol: number | null = null;
  let bestAgentRes = 0;
  nh.forEach((h, i) => {
    if (i === agentCol || i === fcrQCol || i === fcrNumCol || /needed|target/.test(h)) return;
    let s = 0;
    if (h === 'agent resolution' || h === 'voice agent resolution' || h === 'agent resolution %') s = 100;
    else if (h.includes('agent resolution') || h === 'vrr') s = 85;
    if (s > bestAgentRes) {
      bestAgentRes = s;
      agentResNumCol = i;
    }
  });

  const nonScoreWords = /needed|target|flag|pass|fail|binary|top\s*box|met|eligible|count|survey|id|comment|text|verbatim|reason|notes|aht|duration|calls|leads|sales|revenue|transfer|take\s*rate/;

  let knowledgeCol: number | null = null;
  let bestKnowScore = -999;
  let courteousCol: number | null = null;
  let bestCourtScore = -999;

  nh.forEach((h, i) => {
    if (i === agentCol || i === fcrQCol || i === fcrNumCol || i === agentResNumCol) return;
    if (nonScoreWords.test(h)) return;
    const prof = profileScoreColumn(sample, i);
    if (!prof.isNumericScoreCol) return;
    const scaleBonus = prof.hasReal1To5Scale ? 200 : prof.isBinary01Only ? -80 : 0;

    if ((h.includes('know') || h.includes('q1')) && !h.includes('courte')) {
      let base = 0;
      if (h === 'knowledge' || h === 'q1 knowledge' || h === 'q1 - knowledge' || h === 'knowledge score' || h === 'knowledge rating') base = 100;
      else if (h.includes('know')) base = 85;
      else if (/\bq1\b/.test(h)) base = 55;
      const total = base + scaleBonus;
      if (base > 0 && total > bestKnowScore) {
        bestKnowScore = total;
        knowledgeCol = i;
      }
    }

    if ((h.includes('courte') || h.includes('q2')) && !h.includes('know')) {
      let base = 0;
      if (h === 'courteous' || h === 'courtesy' || h === 'q2 courteous' || h === 'q2 courtesy' || h === 'q2 - courteous' || h === 'courteous score') base = 100;
      else if (h.includes('courte')) base = 85;
      else if (/\bq2\b/.test(h)) base = 55;
      const total = base + scaleBonus;
      if (base > 0 && total > bestCourtScore) {
        bestCourtScore = total;
        courteousCol = i;
      }
    }
  });

  let csatCol: number | null = null;
  let bestCsat = -999;
  let bestCsatIsBinary = false;
  nh.forEach((h, i) => {
    if ([agentCol, fcrQCol, fcrNumCol, agentResNumCol, knowledgeCol, courteousCol].includes(i)) return;
    if (nonScoreWords.test(h)) return;
    const prof = profileScoreColumn(sample, i);
    if (!prof.isNumericScoreCol) return;
    const scaleBonus = prof.hasReal1To5Scale ? 200 : prof.isBinary01Only ? -80 : 0;

    let base = 0;
    if (h === 'csat' || h === 'voice csat' || h === 'overall csat' || h === 'csat score' || h === 'overall satisfaction') base = 100;
    else if (h.includes('csat') || h.includes('satisfaction') || h === 'eoc') base = 85;
    else if (h.includes('score') || h.includes('rating')) base = 60;
    const total = base + scaleBonus;
    if (base > 0 && total > bestCsat) {
      bestCsat = total;
      csatCol = i;
      bestCsatIsBinary = prof.isBinary01Only;
    }
  });

  const knowAndCourtAre1To5 =
    knowledgeCol !== null &&
    courteousCol !== null &&
    (profileScoreColumn(sample, knowledgeCol).hasReal1To5Scale ||
      profileScoreColumn(sample, courteousCol).hasReal1To5Scale);
  const knowOrCourtIs1To5 =
    (knowledgeCol !== null && profileScoreColumn(sample, knowledgeCol).hasReal1To5Scale) ||
    (courteousCol !== null && profileScoreColumn(sample, courteousCol).hasReal1To5Scale);
  if (knowAndCourtAre1To5 || (csatCol !== null && bestCsatIsBinary && knowOrCourtIs1To5)) {
    csatCol = null;
  }

  let callsCol: number | null = null;
  let bestCalls = 0;
  nh.forEach((h, i) => {
    if ([agentCol, fcrQCol, knowledgeCol, courteousCol, csatCol].includes(i)) return;
    if (/mtd|aht|rate|%|per\s*contact|transfer|score|needed/.test(h)) return;
    let s = 0;
    if (h === 'calls' || h === 'calls answered' || h === 'voice answered' || h === 'answered contacts') s = 100;
    else if (h.includes('answered') && (h.includes('call') || h.includes('contact') || h.includes('voice'))) s = 90;
    else if (h === 'contacts' || h === 'interactions') s = 75;
    if (s > bestCalls) {
      bestCalls = s;
      callsCol = i;
    }
  });

  let leadsCol: number | null = null;
  let bestLeads = 0;
  nh.forEach((h, i) => {
    if (i === agentCol || /per\s*contact|rate|%|needed|target/.test(h)) return;
    let s = 0;
    if (h === 'leads' || h === 'lead count' || h === 'total leads') s = 100;
    else if (h === 'optys' || h === 'opportunities') s = 85;
    else if (h.includes('lead') && !h.includes('team lead')) s = 75;
    if (s > bestLeads) {
      bestLeads = s;
      leadsCol = i;
    }
  });

  let salesCol: number | null = null;
  let bestSales = 0;
  nh.forEach((h, i) => {
    if (i === agentCol || /per\s*contact|per\s*call|rate|%|needed|target|orders/.test(h)) return;
    let s = 0;
    if (h === 'sales' || h === 'total sales' || h === 'total revenue') s = 100;
    else if (h.includes('revenue') && h.includes('acq') && h.includes('cross')) s = 80;
    else if (h.includes('sales') || h.includes('revenue')) s = 70;
    if (s > bestSales) {
      bestSales = s;
      salesCol = i;
    }
  });

  let caseOrSurveyCountCol: number | null = null;
  let bestSurveyCol = 0;
  nh.forEach((h, i) => {
    if ([agentCol, fcrQCol, knowledgeCol, courteousCol, csatCol, callsCol, leadsCol, salesCol].includes(i)) return;
    if (/needed|rate|%/.test(h)) return;
    let s = 0;
    if (h === 'take rate surveys' || h === 'surveys' || h === 'survey count' || h === 'csat count') s = 100;
    else if (h === 'case id' || h === 'cases' || h === 'case count') s = 90;
    if (s > bestSurveyCol) {
      bestSurveyCol = s;
      caseOrSurveyCountCol = i;
    }
  });

  let takeRateCol: number | null = null;
  nh.forEach((h, i) => {
    if (/mtd|needed|survey/.test(h)) return;
    if (h === 'take rate' || h === 'take rate %' || h.includes('take rate')) {
      takeRateCol = i;
    }
  });

  let mtdCallsCol: number | null = null;
  let mtdTakeRateCol: number | null = null;
  nh.forEach((h, i) => {
    if (h === 'mtd calls' || (h.includes('mtd') && h.includes('call'))) mtdCallsCol = i;
    if (h === 'mtd take rate' || (h.includes('mtd') && h.includes('take rate'))) mtdTakeRateCol = i;
  });

  let dateCol: number | null = null;
  nh.forEach((h, i) => {
    if (dateCol !== null) return;
    if (h === 'date' || h === 'survey date' || h === 'interaction date' || h === 'shift date') {
      dateCol = i;
    }
  });

  return {
    agentCol,
    fcrQCol,
    fcrNumCol,
    agentResNumCol,
    knowledgeCol,
    courteousCol,
    csatCol,
    callsCol,
    leadsCol,
    salesCol,
    caseOrSurveyCountCol,
    takeRateCol,
    mtdCallsCol,
    mtdTakeRateCol,
    dateCol
  };
}

function filterExternalFileRowsBySupervisor(
  headers: string[],
  rows: string[][],
  supervisorFilterKey: string
): string[][] {
  const nonTotal = rows.filter(r => !isSummaryOrTotalRow(r));
  if (supervisorFilterKey === 'all') return nonTotal;

  const supIdx = findBestSupervisorColumn(headers);
  if (supIdx !== null) {
    return nonTotal.filter(r => {
      const val = (r[supIdx] ?? '').trim();
      if (!val) return false;
      if (supervisorFilterKey === '__rtupas__') return isRtupasSupervisor(val);
      return normalizeSupervisorKey(val) === supervisorFilterKey;
    });
  }

  // Fallback for files without supervisor column when filtering to rtupas
  if (supervisorFilterKey === '__rtupas__' || supervisorFilterKey === '__deam_roster__') {
    const agentCol = detectColumnsForScorecard(headers, nonTotal).agentCol;
    if (agentCol !== null) {
      const filtered = nonTotal.filter(r => isDeamRosterAgent(r[agentCol] ?? ''));
      if (filtered.length > 0) return filtered;
    }
  }

  return nonTotal;
}

interface AgentExternalStats {
  calls: number;
  leads: number;
  sales: number;
  surveys: number;
  takeRatePct: number | null;
}

function extractAgentStatsMap(
  file: LeaderCsvFileRecord,
  supervisorFilterKey: string
): Map<string, AgentExternalStats> {
  const parsed = parseRawCsvText(file.rawContent);
  const rows = filterExternalFileRowsBySupervisor(parsed.headers, parsed.rows, supervisorFilterKey);
  const cols = detectColumnsForScorecard(parsed.headers, rows);
  const map = new Map<string, AgentExternalStats>();
  if (cols.agentCol === null) return map;

  for (const r of rows) {
    const rawAgent = (r[cols.agentCol] ?? '').trim();
    if (!rawAgent) continue;
    const key = getCanonicalAgentKey(rawAgent);
    if (!key) continue;

    const existing = map.get(key) || { calls: 0, leads: 0, sales: 0, surveys: 0, takeRatePct: null };
    const callsVal = cols.callsCol !== null ? parseNumericValue(r[cols.callsCol] ?? '') : null;
    const leadsVal = cols.leadsCol !== null ? parseNumericValue(r[cols.leadsCol] ?? '') : null;
    const salesVal = cols.salesCol !== null ? parseNumericValue(r[cols.salesCol] ?? '') : null;
    const survVal = cols.caseOrSurveyCountCol !== null ? parseNumericValue(r[cols.caseOrSurveyCountCol] ?? '') : null;
    const trVal = cols.takeRateCol !== null ? parseNumericValue(r[cols.takeRateCol] ?? '') : null;

    if (callsVal !== null && callsVal >= 0) existing.calls += callsVal;
    if (leadsVal !== null && leadsVal >= 0) existing.leads += leadsVal;
    if (salesVal !== null) existing.sales += salesVal;
    if (survVal !== null && survVal >= 0) existing.surveys += survVal;
    if (trVal !== null && trVal >= 0) existing.takeRatePct = trVal;

    map.set(key, existing);
  }

  // Fill derived surveys if takeRatePct & calls exist without explicit surveys
  for (const [, stat] of map) {
    if (stat.surveys === 0 && stat.calls > 0 && stat.takeRatePct !== null) {
      stat.surveys = Math.round((stat.takeRatePct / 100) * stat.calls);
    }
    if (stat.takeRatePct === null && stat.calls > 0 && stat.surveys > 0) {
      stat.takeRatePct = (stat.surveys / stat.calls) * 100;
    }
  }

  return map;
}

export function buildAgentPerformanceScorecard(
  activeFile: LeaderCsvFileRecord,
  headers: string[],
  scopedRows: string[][],
  vaultFiles: LeaderCsvFileRecord[],
  targets: ScorecardTargets,
  supervisorFilterKey: string,
  selectedDateFilter: string = 'all',
  columnOverrides?: ScorecardColumnOverrides
): AgentScorecardSummary {
  const cleanRows = scopedRows.filter(r => !isSummaryOrTotalRow(r));
  const autoCols = detectColumnsForScorecard(headers, cleanRows);
  const cols = {
    ...autoCols,
    knowledgeCol: columnOverrides?.knowledgeCol !== undefined ? columnOverrides.knowledgeCol : autoCols.knowledgeCol,
    courteousCol: columnOverrides?.courteousCol !== undefined ? columnOverrides.courteousCol : autoCols.courteousCol,
    csatCol: columnOverrides?.csatCol !== undefined ? columnOverrides.csatCol : autoCols.csatCol,
    fcrQCol: columnOverrides?.fcrQCol !== undefined ? columnOverrides.fcrQCol : autoCols.fcrQCol,
    fcrNumCol: columnOverrides?.fcrNumCol !== undefined ? columnOverrides.fcrNumCol : autoCols.fcrNumCol,
    callsCol: columnOverrides?.callsCol !== undefined ? columnOverrides.callsCol : autoCols.callsCol,
    leadsCol: columnOverrides?.leadsCol !== undefined ? columnOverrides.leadsCol : autoCols.leadsCol,
    salesCol: columnOverrides?.salesCol !== undefined ? columnOverrides.salesCol : autoCols.salesCol
  };

  // Collect available dates for optional single-day filter (like "Today's Performance")
  const dateSet = new Set<string>();
  if (cols.dateCol !== null) {
    for (const r of cleanRows) {
      const info = normalizeSurveyDateKey(r[cols.dateCol] ?? '');
      if (/^\d{4}-\d{2}-\d{2}$/.test(info.key)) {
        dateSet.add(info.key);
      }
    }
  }
  const dateFilterValues = Array.from(dateSet).sort();

  const targetRows =
    selectedDateFilter !== 'all' && cols.dateCol !== null
      ? cleanRows.filter(r => normalizeSurveyDateKey(r[cols.dateCol!] ?? '').key === selectedDateFilter)
      : cleanRows;

  // Cross-link MTD Performance file & Yesterday/Shift calls file if available
  const mtdFile = vaultFiles.find(f => f.category === 'mtd' && f.id !== activeFile.id) || (activeFile.category === 'mtd' ? activeFile : null);
  const callsFile =
    (activeFile.category !== 'csat_detail' ? activeFile : null) ||
    vaultFiles.find(f => f.category === 'yesterday' && f.id !== activeFile.id) ||
    vaultFiles.find(f => f.category === 'dod' && f.id !== activeFile.id) ||
    null;

  const mtdMap = mtdFile ? extractAgentStatsMap(mtdFile, supervisorFilterKey) : new Map<string, AgentExternalStats>();
  const shiftCallsMap =
    callsFile && callsFile.id !== activeFile.id
      ? extractAgentStatsMap(callsFile, supervisorFilterKey)
      : new Map<string, AgentExternalStats>();

  // Detect whether caseOrSurveyCountCol holds Case IDs (strings or unique case numbers) vs numeric survey counts
  const rowCountPerAgent = new Map<string, number>();
  if (cols.agentCol !== null) {
    for (const r of targetRows) {
      const rawAgent = (r[cols.agentCol] ?? '').trim();
      if (!rawAgent) continue;
      const k = getCanonicalAgentKey(rawAgent);
      rowCountPerAgent.set(k, (rowCountPerAgent.get(k) || 0) + 1);
    }
  }
  const hasMultipleRowsPerAgent = Array.from(rowCountPerAgent.values()).some(v => v > 1);

  interface Acc {
    agentKey: string;
    agentName: string;
    rowCount: number;
    explicitSurveysSum: number;
    hasExplicitSurveys: boolean;
    knowSum: number;
    knowCount: number;
    courtSum: number;
    courtCount: number;
    csatSum: number;
    csatCount: number;
    callsSum: number;
    hasCalls: boolean;
    leadsSum: number;
    hasLeads: boolean;
    salesSum: number;
    hasSales: boolean;
    q1Count: number;
    q2Count: number;
    totalFcrCount: number;
    fcrPctWeightedSum: number;
    fcrPctWeight: number;
    agentResPctWeightedSum: number;
    agentResPctWeight: number;
    explicitTakeRateWeightedSum: number;
    explicitTakeRateWeight: number;
    mtdCallsSum: number;
    hasMtdCalls: boolean;
    mtdTrWeightedSum: number;
    mtdTrWeight: number;
  }

  const accMap = new Map<string, Acc>();

  for (const r of targetRows) {
    const rawAgent = cols.agentCol !== null ? (r[cols.agentCol] ?? '').trim() : 'All Agents';
    if (!rawAgent) continue;
    const agentName = resolveCanonicalAgentName(rawAgent);
    const agentKey = getCanonicalAgentKey(agentName) || agentName.toLowerCase();

    let acc = accMap.get(agentKey);
    if (!acc) {
      acc = {
        agentKey,
        agentName,
        rowCount: 0,
        explicitSurveysSum: 0,
        hasExplicitSurveys: false,
        knowSum: 0,
        knowCount: 0,
        courtSum: 0,
        courtCount: 0,
        csatSum: 0,
        csatCount: 0,
        callsSum: 0,
        hasCalls: false,
        leadsSum: 0,
        hasLeads: false,
        salesSum: 0,
        hasSales: false,
        q1Count: 0,
        q2Count: 0,
        totalFcrCount: 0,
        fcrPctWeightedSum: 0,
        fcrPctWeight: 0,
        agentResPctWeightedSum: 0,
        agentResPctWeight: 0,
        explicitTakeRateWeightedSum: 0,
        explicitTakeRateWeight: 0,
        mtdCallsSum: 0,
        hasMtdCalls: false,
        mtdTrWeightedSum: 0,
        mtdTrWeight: 0
      };
      accMap.set(agentKey, acc);
    }

    acc.rowCount++;

    // Determine row weight (1 for raw case rows, or survey count for summary rows)
    let rowSurveyCount = 1;
    if (!hasMultipleRowsPerAgent && cols.caseOrSurveyCountCol !== null) {
      const cnt = parseNumericValue(r[cols.caseOrSurveyCountCol] ?? '');
      if (cnt !== null && cnt >= 0) {
        rowSurveyCount = cnt;
        acc.explicitSurveysSum += cnt;
        acc.hasExplicitSurveys = true;
      }
    }

    const kVal = cols.knowledgeCol !== null ? parseRatingScore(r[cols.knowledgeCol] ?? '') : null;
    const cVal = cols.courteousCol !== null ? parseRatingScore(r[cols.courteousCol] ?? '') : null;
    let csatVal = cols.csatCol !== null ? parseRatingScore(r[cols.csatCol] ?? '') : null;
    if (csatVal === null && (kVal !== null || cVal !== null)) {
      if (kVal !== null && cVal !== null) csatVal = (kVal + cVal) / 2;
      else if (kVal !== null) csatVal = kVal;
      else if (cVal !== null) csatVal = cVal;
    }

    const w = Math.max(1, rowSurveyCount);
    if (kVal !== null && kVal >= 0 && kVal <= 5.01) {
      acc.knowSum += kVal * w;
      acc.knowCount += w;
    }
    if (cVal !== null && cVal >= 0 && cVal <= 5.01) {
      acc.courtSum += cVal * w;
      acc.courtCount += w;
    }
    if (csatVal !== null && csatVal >= 0 && csatVal <= 5.01) {
      acc.csatSum += csatVal * w;
      acc.csatCount += w;
    }

    if (cols.fcrQCol !== null) {
      const bucket = classifyFcrResponse(r[cols.fcrQCol] ?? '');
      if (bucket !== null) {
        acc.totalFcrCount++;
        if (bucket === 'Q1') acc.q1Count++;
        else if (bucket === 'Q2') acc.q2Count++;
      }
    } else {
      if (cols.fcrNumCol !== null) {
        const fVal = parseNumericValue(r[cols.fcrNumCol] ?? '');
        if (fVal !== null && fVal >= 0 && fVal <= 100) {
          acc.fcrPctWeightedSum += fVal * w;
          acc.fcrPctWeight += w;
        }
      }
      if (cols.agentResNumCol !== null) {
        const arVal = parseNumericValue(r[cols.agentResNumCol] ?? '');
        if (arVal !== null && arVal >= 0 && arVal <= 100) {
          acc.agentResPctWeightedSum += arVal * w;
          acc.agentResPctWeight += w;
        }
      }
    }

    if (cols.callsCol !== null) {
      const v = parseNumericValue(r[cols.callsCol] ?? '');
      if (v !== null && v >= 0) {
        acc.callsSum += v;
        acc.hasCalls = true;
      }
    }
    if (cols.leadsCol !== null) {
      const v = parseNumericValue(r[cols.leadsCol] ?? '');
      if (v !== null && v >= 0) {
        acc.leadsSum += v;
        acc.hasLeads = true;
      }
    }
    if (cols.salesCol !== null) {
      const v = parseNumericValue(r[cols.salesCol] ?? '');
      if (v !== null) {
        acc.salesSum += v;
        acc.hasSales = true;
      }
    }
    if (cols.takeRateCol !== null) {
      const v = parseNumericValue(r[cols.takeRateCol] ?? '');
      if (v !== null && v >= 0 && v <= 100) {
        acc.explicitTakeRateWeightedSum += v;
        acc.explicitTakeRateWeight++;
      }
    }
    if (cols.mtdCallsCol !== null) {
      const v = parseNumericValue(r[cols.mtdCallsCol] ?? '');
      if (v !== null && v >= 0) {
        acc.mtdCallsSum += v;
        acc.hasMtdCalls = true;
      }
    }
    if (cols.mtdTakeRateCol !== null) {
      const v = parseNumericValue(r[cols.mtdTakeRateCol] ?? '');
      if (v !== null && v >= 0 && v <= 100) {
        acc.mtdTrWeightedSum += v;
        acc.mtdTrWeight++;
      }
    }
  }

  let totalCases = 0;
  let totalKnowSum = 0;
  let totalKnowWeight = 0;
  let totalCourtSum = 0;
  let totalCourtWeight = 0;
  let totalCsatSum = 0;
  let totalCsatWeight = 0;
  let totalCalls = 0;
  let totalLeads = 0;
  let totalSales = 0;
  let totalSurveys = 0;
  let totalQ1All = 0;
  let totalQ2All = 0;
  let totalFcrAll = 0;
  let totalFcrPctWeightedSum = 0;
  let totalFcrPctWeight = 0;
  let totalAgentResPctWeightedSum = 0;
  let totalAgentResPctWeight = 0;
  let totalMtdCalls = 0;
  let totalMtdSurveys = 0;
  let totalQ1NeededSum = 0;
  let totalSurveysNeededSum = 0;
  let totalNeededTodayMtdSum = 0;

  const builtRows: AgentScorecardRow[] = Array.from(accMap.values())
    .map(acc => {
      const shiftExt = shiftCallsMap.get(acc.agentKey);
      const mtdExt = mtdMap.get(acc.agentKey);

      const caseCount = acc.hasExplicitSurveys ? Math.round(acc.explicitSurveysSum) : acc.rowCount;
      const takeRateSurveys = caseCount;

      const calls = acc.hasCalls ? Math.round(acc.callsSum) : Math.round(shiftExt?.calls ?? 0);
      const leads = acc.hasLeads ? Math.round(acc.leadsSum) : Math.round(shiftExt?.leads ?? 0);
      const sales = acc.hasSales ? acc.salesSum : (shiftExt?.sales ?? 0);

      const knowledgeAvg = acc.knowCount > 0 ? acc.knowSum / acc.knowCount : null;
      const courteousAvg = acc.courtCount > 0 ? acc.courtSum / acc.courtCount : null;
      const csatAvg =
        cols.csatCol === null && knowledgeAvg !== null && courteousAvg !== null
          ? (knowledgeAvg + courteousAvg) / 2
          : acc.csatCount > 0
          ? acc.csatSum / acc.csatCount
          : null;

      let fcrPct: number | null = null;
      let agentResolutionPct: number | null = null;
      let effectiveQ1 = acc.q1Count;
      let effectiveFcrTotal = acc.totalFcrCount;

      if (acc.totalFcrCount > 0) {
        fcrPct = (acc.q1Count / acc.totalFcrCount) * 100;
        agentResolutionPct = ((acc.q1Count + acc.q2Count) / acc.totalFcrCount) * 100;
      } else {
        if (acc.fcrPctWeight > 0) {
          fcrPct = acc.fcrPctWeightedSum / acc.fcrPctWeight;
          if (caseCount > 0) {
            effectiveFcrTotal = caseCount;
            effectiveQ1 = Math.round((fcrPct / 100) * caseCount);
          }
        }
        if (acc.agentResPctWeight > 0) {
          agentResolutionPct = acc.agentResPctWeightedSum / acc.agentResPctWeight;
        }
      }

      const takeRatePct =
        calls > 0
          ? (takeRateSurveys / calls) * 100
          : acc.explicitTakeRateWeight > 0
          ? acc.explicitTakeRateWeightedSum / acc.explicitTakeRateWeight
          : null;

      const q1NeededForTarget =
        effectiveFcrTotal > 0
          ? computeNeededFcrSurveys(effectiveQ1, effectiveFcrTotal, targets.fcrTargetPct)
          : 0;

      const surveysNeededForTarget =
        calls > 0
          ? Math.max(0, Math.ceil((targets.takeRateTargetPct / 100) * calls) - takeRateSurveys)
          : 0;

      const mtdCalls = acc.hasMtdCalls ? Math.round(acc.mtdCallsSum) : Math.round(mtdExt?.calls ?? 0);
      const mtdTakeRatePct =
        acc.mtdTrWeight > 0
          ? acc.mtdTrWeightedSum / acc.mtdTrWeight
          : mtdExt?.takeRatePct ?? null;

      const mtdSurveys =
        mtdExt?.surveys && mtdExt.surveys > 0
          ? mtdExt.surveys
          : mtdCalls > 0 && mtdTakeRatePct !== null
          ? Math.round((mtdTakeRatePct / 100) * mtdCalls)
          : 0;

      const neededTodayForMtdTarget =
        mtdCalls > 0
          ? Math.max(0, Math.ceil((targets.takeRateTargetPct / 100) * mtdCalls) - mtdSurveys)
          : 0;

      // Accumulate Grand Totals
      totalCases += caseCount;
      totalKnowSum += acc.knowSum;
      totalKnowWeight += acc.knowCount;
      totalCourtSum += acc.courtSum;
      totalCourtWeight += acc.courtCount;
      totalCsatSum += acc.csatSum;
      totalCsatWeight += acc.csatCount;
      totalCalls += calls;
      totalLeads += leads;
      totalSales += sales;
      totalSurveys += takeRateSurveys;
      if (acc.totalFcrCount > 0) {
        totalQ1All += acc.q1Count;
        totalQ2All += acc.q2Count;
        totalFcrAll += acc.totalFcrCount;
      } else {
        if (fcrPct !== null) {
          totalFcrPctWeightedSum += fcrPct * Math.max(1, caseCount);
          totalFcrPctWeight += Math.max(1, caseCount);
        }
        if (agentResolutionPct !== null) {
          totalAgentResPctWeightedSum += agentResolutionPct * Math.max(1, caseCount);
          totalAgentResPctWeight += Math.max(1, caseCount);
        }
      }
      totalMtdCalls += mtdCalls;
      totalMtdSurveys += mtdSurveys;
      totalQ1NeededSum += q1NeededForTarget;
      totalSurveysNeededSum += surveysNeededForTarget;
      totalNeededTodayMtdSum += neededTodayForMtdTarget;

      return {
        agentKey: acc.agentKey,
        agentName: acc.agentName,
        caseCount,
        knowledgeAvg,
        courteousAvg,
        csatAvg,
        calls,
        leads,
        sales,
        takeRateSurveys,
        takeRatePct,
        q1Count: effectiveQ1,
        q2Count: acc.q2Count,
        totalFcrCount: effectiveFcrTotal,
        fcrPct,
        agentResolutionPct,
        q1NeededForTarget,
        surveysNeededForTarget,
        mtdCalls,
        mtdSurveys,
        mtdTakeRatePct,
        neededTodayForMtdTarget
      };
    })
    .sort((a, b) => a.agentName.localeCompare(b.agentName));

  // If external MTD file contains team totals across all matching supervisor agents, capture full MTD total when needed
  let mtdTeamCallsTotal = totalMtdCalls;
  let mtdTeamSurveysTotal = totalMtdSurveys;
  if (mtdMap.size > builtRows.length && builtRows.length > 0) {
    let extraCalls = 0;
    let extraSurveys = 0;
    for (const [, stat] of mtdMap) {
      extraCalls += stat.calls;
      extraSurveys += stat.surveys;
    }
    if (extraCalls > totalMtdCalls) {
      mtdTeamCallsTotal = Math.round(extraCalls);
      mtdTeamSurveysTotal = Math.round(extraSurveys);
    }
  }

  const grandKnow = totalKnowWeight > 0 ? totalKnowSum / totalKnowWeight : null;
  const grandCourt = totalCourtWeight > 0 ? totalCourtSum / totalCourtWeight : null;
  const grandCsat =
    cols.csatCol === null && grandKnow !== null && grandCourt !== null
      ? (grandKnow + grandCourt) / 2
      : totalCsatWeight > 0
      ? totalCsatSum / totalCsatWeight
      : null;
  const grandTakeRate = totalCalls > 0 ? (totalSurveys / totalCalls) * 100 : null;
  const grandFcr =
    totalFcrAll > 0
      ? (totalQ1All / totalFcrAll) * 100
      : totalFcrPctWeight > 0
      ? totalFcrPctWeightedSum / totalFcrPctWeight
      : null;
  const grandAgentRes =
    totalFcrAll > 0
      ? ((totalQ1All + totalQ2All) / totalFcrAll) * 100
      : totalAgentResPctWeight > 0
      ? totalAgentResPctWeightedSum / totalAgentResPctWeight
      : null;

  const grandMtdTakeRate =
    mtdTeamCallsTotal > 0 && mtdTeamSurveysTotal > 0
      ? (mtdTeamSurveysTotal / mtdTeamCallsTotal) * 100
      : null;

  const grandQ1Needed =
    totalFcrAll > 0
      ? computeNeededFcrSurveys(totalQ1All, totalFcrAll, targets.fcrTargetPct)
      : totalQ1NeededSum;

  const grandSurveysNeeded =
    totalCalls > 0
      ? Math.max(0, Math.ceil((targets.takeRateTargetPct / 100) * totalCalls) - totalSurveys)
      : totalSurveysNeededSum;

  const grandNeededTodayMtd =
    mtdTeamCallsTotal > 0
      ? Math.max(0, Math.ceil((targets.takeRateTargetPct / 100) * mtdTeamCallsTotal) - mtdTeamSurveysTotal)
      : totalNeededTodayMtdSum;

  const binary01Columns: string[] = [];
  [
    { label: 'Knowledge', idx: cols.knowledgeCol },
    { label: 'Courteous', idx: cols.courteousCol },
    { label: 'CSAT', idx: cols.csatCol }
  ].forEach(item => {
    if (item.idx !== null && profileScoreColumn(targetRows, item.idx).isBinary01Only) {
      binary01Columns.push(`${item.label} ("${headers[item.idx] || `Col ${item.idx + 1}`}")`);
    }
  });

  return {
    rows: builtRows,
    grandTotal: {
      caseCount: totalCases,
      knowledgeAvg: grandKnow,
      courteousAvg: grandCourt,
      csatAvg: grandCsat,
      calls: totalCalls,
      leads: totalLeads,
      sales: Math.round(totalSales),
      takeRateSurveys: totalSurveys,
      takeRatePct: grandTakeRate,
      fcrPct: grandFcr,
      agentResolutionPct: grandAgentRes,
      q1NeededForTarget: grandQ1Needed,
      surveysNeededForTarget: grandSurveysNeeded,
      mtdCalls: mtdTeamCallsTotal,
      mtdTakeRatePct: grandMtdTakeRate,
      neededTodayForMtdTarget: grandNeededTodayMtd
    },
    mtdSourceName: mtdFile ? mtdFile.fileName : null,
    callsSourceName: callsFile ? callsFile.fileName : null,
    dateFilterValues,
    detectedColumns: {
      knowledgeCol: cols.knowledgeCol,
      courteousCol: cols.courteousCol,
      csatCol: cols.csatCol,
      fcrQCol: cols.fcrQCol,
      fcrNumCol: cols.fcrNumCol,
      callsCol: cols.callsCol,
      leadsCol: cols.leadsCol,
      salesCol: cols.salesCol
    },
    binary01Columns
  };
}

/**
 * Renders the crisp conditional-formatted white/blue/green/red Executive Agent Scorecard PNG
 * matching the exact layout of the team leader screenshot.
 */
export async function renderAgentScorecardPngBlob(options: {
  title: string;
  subtitle: string;
  scorecard: AgentScorecardSummary;
  targets: ScorecardTargets;
}): Promise<{ blob: Blob; dataUrl: string; renderedRows: number }> {
  const { title, subtitle, scorecard, targets } = options;

  const agentResGoal = targets.agentResTargetPct ?? 90;

  const cols = [
    { label: 'Agent Name', width: 175, align: 'left' as const },
    { label: 'Case ID', width: 68, align: 'center' as const },
    { label: 'Knowledge', width: 84, align: 'center' as const },
    { label: 'Courteous', width: 84, align: 'center' as const },
    { label: 'CSAT', width: 76, align: 'center' as const },
    { label: 'Calls', width: 64, align: 'center' as const },
    { label: 'Leads', width: 64, align: 'center' as const },
    { label: 'Sales', width: 74, align: 'center' as const },
    { label: 'Take Rate Surveys', width: 102, align: 'center' as const },
    { label: 'Take Rate', width: 84, align: 'center' as const },
    { label: 'FCR', width: 78, align: 'center' as const },
    { label: 'Agent Resolution', width: 104, align: 'center' as const },
    { label: `Q1 Needed for ${targets.fcrTargetPct}%`, width: 102, align: 'center' as const },
    { label: `Surveys Needed for ${targets.takeRateTargetPct}%`, width: 114, align: 'center' as const },
    { label: 'MTD Calls', width: 80, align: 'center' as const },
    { label: 'MTD Take Rate', width: 94, align: 'center' as const },
    { label: `Needed Today for ${targets.takeRateTargetPct}% MTD`, width: 114, align: 'center' as const }
  ];

  const padX = 24;
  const padY = 22;
  const titleAreaH = 66;
  const headerH = 44;
  const rowH = 34;
  const rowsCount = scorecard.rows.length;
  const totalWidth = padX * 2 + cols.reduce((s, c) => s + c.width, 0);
  const totalHeight = padY * 2 + titleAreaH + headerH + (rowsCount + 1) * rowH + 8;

  const dpr = Math.min(2, window.devicePixelRatio || 2);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(totalWidth * dpr);
  canvas.height = Math.round(totalHeight * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.scale(dpr, dpr);

  // Clean light canvas background matching the reference scorecard
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, totalWidth, totalHeight);

  // Title & subtitle
  ctx.fillStyle = '#1e3a8a';
  ctx.font = 'bold 20px "Inter", "Segoe UI", system-ui, sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText(title, padX, padY);

  ctx.fillStyle = '#475569';
  ctx.font = '12px "Inter", "Segoe UI", system-ui, sans-serif';
  ctx.fillText(subtitle, padX, padY + 28);
  ctx.fillText('Red cells are outside target.', padX, padY + 45);

  const tableTop = padY + titleAreaH;

  // Blue header bar
  ctx.fillStyle = '#3b6fd8';
  ctx.fillRect(padX, tableTop, totalWidth - padX * 2, headerH);

  let x = padX;
  cols.forEach(col => {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, tableTop, col.width, headerH);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Wrap long 2-line header text cleanly
    const words = col.label.split(' ');
    if (words.length >= 2 && col.width < 130 && col.label.length > 10) {
      const mid = Math.ceil(words.length / 2);
      ctx.fillText(words.slice(0, mid).join(' '), x + col.width / 2, tableTop + headerH / 2 - 7, col.width - 8);
      ctx.fillText(words.slice(mid).join(' '), x + col.width / 2, tableTop + headerH / 2 + 7, col.width - 8);
    } else {
      ctx.fillText(col.label, x + col.width / 2, tableTop + headerH / 2, col.width - 10);
    }
    x += col.width;
  });

  const drawCell = (
    cx: number,
    cy: number,
    cw: number,
    ch: number,
    text: string,
    opts: { bg?: string; color?: string; bold?: boolean; align?: 'left' | 'center' }
  ) => {
    ctx.fillStyle = opts.bg || '#ffffff';
    ctx.fillRect(cx, cy, cw, ch);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(cx, cy, cw, ch);

    ctx.fillStyle = opts.color || '#0f172a';
    ctx.font = `${opts.bold ? 'bold ' : ''}11.5px "Inter", "Segoe UI", system-ui, sans-serif`;
    ctx.textBaseline = 'middle';
    if (opts.align === 'left') {
      ctx.textAlign = 'left';
      ctx.fillText(text, cx + 10, cy + ch / 2, cw - 16);
    } else {
      ctx.textAlign = 'center';
      ctx.fillText(text, cx + cw / 2, cy + ch / 2, cw - 10);
    }
  };

  const GREEN_BG = '#e6f4ea';
  const GREEN_TXT = '#137333';
  const RED_BG = '#fce8e6';
  const RED_TXT = '#c5221f';

  // Data rows
  scorecard.rows.forEach((row, rIdx) => {
    const ry = tableTop + headerH + rIdx * rowH;
    const baseBg = rIdx % 2 === 0 ? '#ffffff' : '#f8fafc';
    let rx = padX;

    const cells: Array<{ text: string; bg?: string; color?: string; bold?: boolean; align?: 'left' | 'center' }> = [
      { text: row.agentName, bg: baseBg, bold: true, align: 'left' },
      { text: String(row.caseCount), bg: baseBg },
      { text: row.knowledgeAvg !== null ? row.knowledgeAvg.toFixed(3) : '—', bg: baseBg },
      { text: row.courteousAvg !== null ? row.courteousAvg.toFixed(3) : '—', bg: baseBg },
      {
        text: row.csatAvg !== null ? row.csatAvg.toFixed(3) : '—',
        bg: row.csatAvg !== null ? (row.csatAvg >= targets.csatTarget ? GREEN_BG : RED_BG) : baseBg,
        color: row.csatAvg !== null ? (row.csatAvg >= targets.csatTarget ? GREEN_TXT : RED_TXT) : '#475569'
      },
      { text: String(row.calls), bg: baseBg },
      {
        text: String(row.leads),
        bg: row.leads > 0 ? GREEN_BG : RED_BG,
        color: row.leads > 0 ? GREEN_TXT : RED_TXT
      },
      {
        text: row.sales > 0 ? String(Math.round(row.sales)) : '0',
        bg: row.sales > 0 ? GREEN_BG : RED_BG,
        color: row.sales > 0 ? GREEN_TXT : RED_TXT
      },
      { text: String(row.takeRateSurveys), bg: baseBg },
      {
        text: row.takeRatePct !== null ? `${row.takeRatePct.toFixed(2)}%` : '—',
        bg: row.takeRatePct !== null ? (row.takeRatePct >= targets.takeRateTargetPct ? GREEN_BG : RED_BG) : baseBg,
        color: row.takeRatePct !== null ? (row.takeRatePct >= targets.takeRateTargetPct ? GREEN_TXT : RED_TXT) : '#475569'
      },
      {
        text: row.fcrPct !== null ? `${row.fcrPct.toFixed(2)}%` : '—',
        bg: row.fcrPct !== null ? (row.fcrPct >= targets.fcrTargetPct ? GREEN_BG : RED_BG) : baseBg,
        color: row.fcrPct !== null ? (row.fcrPct >= targets.fcrTargetPct ? GREEN_TXT : RED_TXT) : '#475569'
      },
      {
        text: row.agentResolutionPct !== null ? `${row.agentResolutionPct.toFixed(2)}%` : '—',
        bg: row.agentResolutionPct !== null ? (row.agentResolutionPct >= agentResGoal ? GREEN_BG : RED_BG) : baseBg,
        color: row.agentResolutionPct !== null ? (row.agentResolutionPct >= agentResGoal ? GREEN_TXT : RED_TXT) : '#475569'
      },
      {
        text: String(row.q1NeededForTarget),
        bg: row.q1NeededForTarget === 0 ? GREEN_BG : RED_BG,
        color: row.q1NeededForTarget === 0 ? GREEN_TXT : RED_TXT
      },
      {
        text: String(row.surveysNeededForTarget),
        bg: row.surveysNeededForTarget === 0 ? GREEN_BG : RED_BG,
        color: row.surveysNeededForTarget === 0 ? GREEN_TXT : RED_TXT
      },
      { text: row.mtdCalls > 0 ? String(row.mtdCalls) : '—', bg: baseBg },
      {
        text: row.mtdTakeRatePct !== null ? `${row.mtdTakeRatePct.toFixed(2)}%` : '—',
        bg: row.mtdTakeRatePct !== null ? (row.mtdTakeRatePct >= targets.takeRateTargetPct ? GREEN_BG : RED_BG) : baseBg,
        color: row.mtdTakeRatePct !== null ? (row.mtdTakeRatePct >= targets.takeRateTargetPct ? GREEN_TXT : RED_TXT) : '#475569'
      },
      {
        text: row.mtdCalls > 0 ? String(row.neededTodayForMtdTarget) : '—',
        bg: row.mtdCalls > 0 ? (row.neededTodayForMtdTarget === 0 ? GREEN_BG : RED_BG) : baseBg,
        color: row.mtdCalls > 0 ? (row.neededTodayForMtdTarget === 0 ? GREEN_TXT : RED_TXT) : '#475569'
      }
    ];

    cols.forEach((col, cIdx) => {
      drawCell(rx, ry, col.width, rowH, cells[cIdx].text, {
        bg: cells[cIdx].bg,
        color: cells[cIdx].color,
        bold: cells[cIdx].bold,
        align: col.align
      });
      rx += col.width;
    });
  });

  // Grand Total Row
  const g = scorecard.grandTotal;
  const gy = tableTop + headerH + rowsCount * rowH;
  const GT_BG = '#e8f1fa';
  let gx = padX;

  const gtCells: Array<{ text: string; bg?: string; color?: string }> = [
    { text: 'Grand Total', bg: GT_BG },
    { text: String(g.caseCount), bg: GT_BG },
    { text: g.knowledgeAvg !== null ? g.knowledgeAvg.toFixed(3) : '—', bg: GT_BG },
    { text: g.courteousAvg !== null ? g.courteousAvg.toFixed(3) : '—', bg: GT_BG },
    {
      text: g.csatAvg !== null ? g.csatAvg.toFixed(3) : '—',
      bg: g.csatAvg !== null ? (g.csatAvg >= targets.csatTarget ? GREEN_BG : RED_BG) : GT_BG,
      color: g.csatAvg !== null ? (g.csatAvg >= targets.csatTarget ? GREEN_TXT : RED_TXT) : '#0f172a'
    },
    { text: String(g.calls), bg: GT_BG },
    { text: String(g.leads), bg: g.leads > 0 ? GREEN_BG : RED_BG, color: g.leads > 0 ? GREEN_TXT : RED_TXT },
    { text: String(g.sales), bg: g.sales > 0 ? GREEN_BG : RED_BG, color: g.sales > 0 ? GREEN_TXT : RED_TXT },
    { text: String(g.takeRateSurveys), bg: GT_BG },
    {
      text: g.takeRatePct !== null ? `${g.takeRatePct.toFixed(2)}%` : '—',
      bg: g.takeRatePct !== null ? (g.takeRatePct >= targets.takeRateTargetPct ? GREEN_BG : RED_BG) : GT_BG,
      color: g.takeRatePct !== null ? (g.takeRatePct >= targets.takeRateTargetPct ? GREEN_TXT : RED_TXT) : '#0f172a'
    },
    {
      text: g.fcrPct !== null ? `${g.fcrPct.toFixed(2)}%` : '—',
      bg: g.fcrPct !== null ? (g.fcrPct >= targets.fcrTargetPct ? GREEN_BG : RED_BG) : GT_BG,
      color: g.fcrPct !== null ? (g.fcrPct >= targets.fcrTargetPct ? GREEN_TXT : RED_TXT) : '#0f172a'
    },
    {
      text: g.agentResolutionPct !== null ? `${g.agentResolutionPct.toFixed(2)}%` : '—',
      bg: g.agentResolutionPct !== null ? (g.agentResolutionPct >= agentResGoal ? GREEN_BG : RED_BG) : GT_BG,
      color: g.agentResolutionPct !== null ? (g.agentResolutionPct >= agentResGoal ? GREEN_TXT : RED_TXT) : '#0f172a'
    },
    { text: String(g.q1NeededForTarget), bg: RED_BG, color: RED_TXT },
    { text: String(g.surveysNeededForTarget), bg: g.surveysNeededForTarget === 0 ? GREEN_BG : RED_BG, color: g.surveysNeededForTarget === 0 ? GREEN_TXT : RED_TXT },
    { text: g.mtdCalls > 0 ? String(g.mtdCalls) : '—', bg: GT_BG },
    {
      text: g.mtdTakeRatePct !== null ? `${g.mtdTakeRatePct.toFixed(2)}%` : '—',
      bg: g.mtdTakeRatePct !== null ? (g.mtdTakeRatePct >= targets.takeRateTargetPct ? GREEN_BG : RED_BG) : GT_BG,
      color: g.mtdTakeRatePct !== null ? (g.mtdTakeRatePct >= targets.takeRateTargetPct ? GREEN_TXT : RED_TXT) : '#0f172a'
    },
    {
      text: g.mtdCalls > 0 ? String(g.neededTodayForMtdTarget) : '—',
      bg: g.mtdCalls > 0 ? (g.neededTodayForMtdTarget === 0 ? GREEN_BG : RED_BG) : GT_BG,
      color: g.mtdCalls > 0 ? (g.neededTodayForMtdTarget === 0 ? GREEN_TXT : RED_TXT) : '#0f172a'
    }
  ];

  cols.forEach((col, cIdx) => {
    drawCell(gx, gy, col.width, rowH, gtCells[cIdx].text, {
      bg: gtCells[cIdx].bg,
      color: gtCells[cIdx].color,
      bold: true,
      align: col.align
    });
    gx += col.width;
  });

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png');
  });

  return { blob, dataUrl, renderedRows: rowsCount };
}
