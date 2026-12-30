import { AgentProfile, LeaderCsvFileRecord } from '../types';
import {
  isSummaryOrTotalRow,
  parseDurationSeconds,
  parseNumericValue,
  parseRawCsvText
} from './leaderVaultStorage';
import {
  classifyFcrResponse,
  FcrBucket,
  normalizeSurveyDateKey
} from './csatDetailForecast';
import { getCanonicalAgentKey, resolveCanonicalAgentName } from './agentDirectory';

function normalizeHeaderText(header: string): string {
  return (header || '')
    .toLowerCase()
    .replace(/[_/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const DEFAULT_CSAT_CSV_URL =
  '/assets/aistudio/_Voice__CSAT_Detail_Full_Data_data_-_2026-12-30T092220.810_29a311bf.csv';
export const DEFAULT_CSAT_FILE_NAME = '[Voice] CSAT Detail_Full Data_data - 2026-12-30.csv';
export const DEFAULT_TEAM_LEAD = 'Rinalyn Tupas';

export interface ParsedCsatSurveyRow {
  id: string;
  dateKey: string;
  dateLabel: string;
  timeLabel: string;
  timestampMs: number | null;
  pegaCase: string;
  queueName: string;
  category: string;
  subcategory: string;
  agentName: string;
  teamLead: string;
  q1Knowledge: number | null;
  q2Courtesy: number | null;
  fcrBucket: FcrBucket | null;
  fcrRaw: string;
  comment: string;
  isDuplicate: boolean;
}

export interface ParsedCsatDetailDataset {
  sourceName: string;
  sourceType: 'bundled' | 'uploaded';
  uploadedAt?: string;
  rows: ParsedCsatSurveyRow[];
  teamLeads: string[];
  dates: string[];
}

export interface AgentCsatSummaryRow {
  agentName: string;
  teamLead: string;
  surveys: number;
  q1KnowCount: number;
  q1KnowAvg: number | null;
  q2CourtCount: number;
  q2CourtAvg: number | null;
  csatAvg: number | null;
  q1: number;
  q2: number;
  q3: number;
  q4: number;
  blankFcr: number;
  totalFcr: number;
  fcrPct: number | null;
  agentResPct: number | null;
}

export interface CsatDetailSummary {
  totalSurveys: number;
  q1KnowCount: number;
  q1KnowAvg: number | null;
  q2CourtCount: number;
  q2CourtAvg: number | null;
  csatAvg: number | null;
  q1: number;
  q2: number;
  q3: number;
  q4: number;
  blankFcr: number;
  totalFcr: number;
  fcrPct: number | null;
  agentResPct: number | null;
  agents: AgentCsatSummaryRow[];
  filteredRows: ParsedCsatSurveyRow[];
}

function findColumnIndex(
  normalizedHeaders: string[],
  matchers: Array<(h: string) => number>
): number | null {
  let bestIdx: number | null = null;
  let bestScore = 0;

  for (let i = 0; i < normalizedHeaders.length; i++) {
    const h = normalizedHeaders[i];
    for (const matcher of matchers) {
      const score = matcher(h);
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
  }
  return bestIdx;
}

function parseSurveyRating(raw: string): number | null {
  const num = parseNumericValue(raw);
  if (num === null) return null;
  // Valid 1-5 CSAT scale (ignore 0 or negative blank markers)
  if (num >= 1 && num <= 5) return num;
  return null;
}

function parseSurveyTimeInfo(rawTimestamp: string): {
  timeLabel: string;
  timestampMs: number | null;
} {
  const s = (rawTimestamp || '').trim();
  if (!s) return { timeLabel: '', timestampMs: null };

  // Extract explicit HH:MM[:SS] [AM/PM] time component if present
  const timeMatch = s.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?/i);
  let timeLabel = '';
  if (timeMatch) {
    let hour = Number(timeMatch[1]);
    const min = timeMatch[2];
    const ampm = timeMatch[4] ? timeMatch[4].toUpperCase() : '';
    if (ampm) {
      timeLabel = `${hour}:${min} ${ampm}`;
    } else {
      const suffix = hour >= 12 ? 'PM' : 'AM';
      const h12 = hour % 12 === 0 ? 12 : hour % 12;
      timeLabel = `${h12}:${min} ${suffix}`;
    }
  }

  const parsedMs = Date.parse(s);
  return {
    timeLabel,
    timestampMs: Number.isNaN(parsedMs) ? null : parsedMs
  };
}

export function parseCsatDetailDataset(
  rawText: string,
  sourceName: string,
  sourceType: 'bundled' | 'uploaded',
  uploadedAt?: string
): ParsedCsatDetailDataset {
  const { headers, rows } = parseRawCsvText(rawText);
  const normHeaders = headers.map(normalizeHeaderText);

  const dateCol = findColumnIndex(normHeaders, [
    h => (h === 'date' ? 100 : 0),
    h => (h === 'created date' ? 95 : 0),
    h => (h.includes('survey date') || h.includes('interaction date') ? 90 : 0),
    h => (h.includes('date') && !h.includes('update') && !h.includes('range') ? 70 : 0)
  ]);

  const timestampCol = findColumnIndex(normHeaders, [
    h => (h === 'created date' ? 100 : 0),
    h => (h.includes('created date') && !h.includes('ist') && !h.includes('perth') ? 95 : 0),
    h => (h.includes('timestamp') && !h.includes('refresh') ? 85 : 0),
    h => (h === 'date' ? 50 : 0)
  ]);

  const pegaCol = findColumnIndex(normHeaders, [
    h => (h === 'pega case' || h === 'case number' || h === 'case id' ? 100 : 0),
    h => (h.includes('pega') && h.includes('case') ? 95 : 0)
  ]);

  const queueCol = findColumnIndex(normHeaders, [
    h => (h === 'queue name' || h === 'queue' ? 100 : 0),
    h => (h.includes('queue') ? 80 : 0)
  ]);

  const categoryCol = findColumnIndex(normHeaders, [
    h => (h === 'pega category' || h === 'category' ? 100 : 0),
    h => (h.includes('category') && !h.includes('sub') ? 80 : 0)
  ]);

  const subcategoryCol = findColumnIndex(normHeaders, [
    h => (h === 'pega subcategory' || h === 'subcategory' ? 100 : 0),
    h => (h.includes('subcategor') ? 85 : 0)
  ]);

  const agentCol = findColumnIndex(normHeaders, [
    h => (h === 'agent name' ? 100 : 0),
    h => (h === 'agent' || h === 'representative' || h === 'rep name' ? 90 : 0),
    h => (h.includes('agent') && !h.includes('id') && !h.includes('resolution') ? 75 : 0)
  ]);

  const teamLeadCol = findColumnIndex(normHeaders, [
    h => (h === 'team lead' ? 100 : 0),
    h => (h === 'supervisor 2' || h === 'supervisor' || h === 'tl' ? 90 : 0),
    h => (h.includes('team lead') || h.includes('supervisor') || h.includes('manager') ? 80 : 0)
  ]);

  const q1Col = findColumnIndex(normHeaders, [
    h => (h === 'q1 - knowledge' || h === 'q1 knowledge' ? 100 : 0),
    h => (h.includes('knowledge') || h.startsWith('q1') ? 85 : 0)
  ]);

  const q2Col = findColumnIndex(normHeaders, [
    h => (h === 'q2 - courtesy' || h === 'q2 courtesy' ? 100 : 0),
    h => (h.includes('courtesy') || h.startsWith('q2') ? 85 : 0)
  ]);

  const fcrCol = findColumnIndex(normHeaders, [
    h => (h === 'q3 - fcr' || h === 'q3 fcr' ? 100 : 0),
    h => (h.includes('fcr') && !h.includes('pct') && !h.includes('%') ? 90 : 0),
    h => (h.startsWith('q3') ? 80 : 0)
  ]);

  const commentCol = findColumnIndex(normHeaders, [
    h => (h === 'q4 - comment' || h === 'q4 comment' ? 100 : 0),
    h => (h.includes('comment') || h.includes('verbatim') || h.includes('feedback') ? 85 : 0)
  ]);

  const duplicateCol = findColumnIndex(normHeaders, [
    h => (h.includes('duplicate') ? 100 : 0)
  ]);

  const parsedRows: ParsedCsatSurveyRow[] = [];
  const tlSet = new Set<string>();
  const dateSet = new Set<string>();

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length === 0 || isSummaryOrTotalRow(row)) continue;

    const rawAgent = agentCol !== null ? (row[agentCol] || '').trim() : '';
    const rawTl = teamLeadCol !== null ? (row[teamLeadCol] || '').trim() : '';
    const rawDate = dateCol !== null ? (row[dateCol] || '').trim() : '';
    const rawTimestamp = timestampCol !== null ? (row[timestampCol] || '').trim() : rawDate;
    const dateInfo = normalizeSurveyDateKey(rawDate || rawTimestamp);
    const timeInfo = parseSurveyTimeInfo(rawTimestamp || rawDate);
    const fcrRaw = fcrCol !== null ? (row[fcrCol] || '').trim() : '';
    const q1Val = q1Col !== null ? parseSurveyRating(row[q1Col] || '') : null;
    const q2Val = q2Col !== null ? parseSurveyRating(row[q2Col] || '') : null;
    const fcrBucket = classifyFcrResponse(fcrRaw);
    const comment = commentCol !== null ? (row[commentCol] || '').trim() : '';
    const dupText = duplicateCol !== null ? (row[duplicateCol] || '').trim().toLowerCase() : '';
    const isDuplicate = dupText === 'true' || dupText === 'yes' || dupText === '1';

    // Skip rows that have neither agent nor survey metrics
    if (!rawAgent && q1Val === null && q2Val === null && fcrBucket === null) continue;

    const agentName = rawAgent ? resolveCanonicalAgentName(rawAgent) : 'Unassigned';
    const teamLead = rawTl || 'Unassigned';

    if (teamLead !== 'Unassigned') tlSet.add(teamLead);
    if (dateInfo.key !== 'unknown') dateSet.add(dateInfo.key);

    parsedRows.push({
      id: `${i}-${pegaCol !== null ? row[pegaCol] || '' : i}`,
      dateKey: dateInfo.key,
      dateLabel: dateInfo.label,
      timeLabel: timeInfo.timeLabel,
      timestampMs: timeInfo.timestampMs,
      pegaCase: pegaCol !== null ? (row[pegaCol] || '').trim() : '',
      queueName: queueCol !== null ? (row[queueCol] || '').trim() : '',
      category: categoryCol !== null ? (row[categoryCol] || '').trim() : '',
      subcategory: subcategoryCol !== null ? (row[subcategoryCol] || '').trim() : '',
      agentName,
      teamLead,
      q1Knowledge: q1Val,
      q2Courtesy: q2Val,
      fcrBucket,
      fcrRaw,
      comment,
      isDuplicate
    });
  }

  const teamLeads = Array.from(tlSet).sort((a, b) => {
    if (a.toLowerCase() === DEFAULT_TEAM_LEAD.toLowerCase()) return -1;
    if (b.toLowerCase() === DEFAULT_TEAM_LEAD.toLowerCase()) return 1;
    return a.localeCompare(b);
  });

  const dates = Array.from(dateSet).sort((a, b) => b.localeCompare(a));

  return {
    sourceName,
    sourceType,
    uploadedAt,
    rows: parsedRows,
    teamLeads,
    dates
  };
}

export function summarizeCsatDetail(
  rows: ParsedCsatSurveyRow[],
  filters: {
    teamLead?: string;
    agentName?: string;
    dateKey?: string;
    excludeDuplicates?: boolean;
  } = {}
): CsatDetailSummary {
  const { teamLead = 'ALL', agentName = 'ALL', dateKey = 'ALL', excludeDuplicates = false } = filters;

  const filtered = rows.filter(r => {
    if (excludeDuplicates && r.isDuplicate) return false;
    if (teamLead !== 'ALL' && r.teamLead.toLowerCase() !== teamLead.toLowerCase()) return false;
    if (agentName !== 'ALL' && getCanonicalAgentKey(r.agentName) !== getCanonicalAgentKey(agentName)) return false;
    if (dateKey !== 'ALL' && r.dateKey !== dateKey) return false;
    return true;
  });

  let q1KnowSum = 0;
  let q1KnowCount = 0;
  let q2CourtSum = 0;
  let q2CourtCount = 0;
  let q1 = 0;
  let q2 = 0;
  let q3 = 0;
  let q4 = 0;
  let blankFcr = 0;

  const byAgent = new Map<
    string,
    {
      agentName: string;
      teamLead: string;
      surveys: number;
      q1KnowSum: number;
      q1KnowCount: number;
      q2CourtSum: number;
      q2CourtCount: number;
      q1: number;
      q2: number;
      q3: number;
      q4: number;
      blankFcr: number;
    }
  >();

  for (const r of filtered) {
    if (r.q1Knowledge !== null) {
      q1KnowSum += r.q1Knowledge;
      q1KnowCount++;
    }
    if (r.q2Courtesy !== null) {
      q2CourtSum += r.q2Courtesy;
      q2CourtCount++;
    }
    if (r.fcrBucket === 'Q1') q1++;
    else if (r.fcrBucket === 'Q2') q2++;
    else if (r.fcrBucket === 'Q3') q3++;
    else if (r.fcrBucket === 'Q4') q4++;
    else blankFcr++;

    const key = getCanonicalAgentKey(r.agentName) || r.agentName.toLowerCase();
    let entry = byAgent.get(key);
    if (!entry) {
      entry = {
        agentName: r.agentName,
        teamLead: r.teamLead,
        surveys: 0,
        q1KnowSum: 0,
        q1KnowCount: 0,
        q2CourtSum: 0,
        q2CourtCount: 0,
        q1: 0,
        q2: 0,
        q3: 0,
        q4: 0,
        blankFcr: 0
      };
      byAgent.set(key, entry);
    }

    entry.surveys++;
    if (r.q1Knowledge !== null) {
      entry.q1KnowSum += r.q1Knowledge;
      entry.q1KnowCount++;
    }
    if (r.q2Courtesy !== null) {
      entry.q2CourtSum += r.q2Courtesy;
      entry.q2CourtCount++;
    }
    if (r.fcrBucket === 'Q1') entry.q1++;
    else if (r.fcrBucket === 'Q2') entry.q2++;
    else if (r.fcrBucket === 'Q3') entry.q3++;
    else if (r.fcrBucket === 'Q4') entry.q4++;
    else entry.blankFcr++;
  }

  const q1KnowAvg = q1KnowCount > 0 ? q1KnowSum / q1KnowCount : null;
  const q2CourtAvg = q2CourtCount > 0 ? q2CourtSum / q2CourtCount : null;
  // Official rule: CSAT = (Knowledge Avg + Courtesy Avg) / 2
  const csatAvg =
    q1KnowAvg !== null && q2CourtAvg !== null
      ? (q1KnowAvg + q2CourtAvg) / 2
      : q1KnowAvg ?? q2CourtAvg;

  const totalFcr = q1 + q2 + q3 + q4;
  const fcrPct = totalFcr > 0 ? (q1 / totalFcr) * 100 : null;
  // Official rule: Agent Resolution = (Q1 + Q2) / Total FCR returns
  const agentResPct = totalFcr > 0 ? ((q1 + q2) / totalFcr) * 100 : null;

  const agents: AgentCsatSummaryRow[] = Array.from(byAgent.values())
    .map(a => {
      const aQ1Know = a.q1KnowCount > 0 ? a.q1KnowSum / a.q1KnowCount : null;
      const aQ2Court = a.q2CourtCount > 0 ? a.q2CourtSum / a.q2CourtCount : null;
      const aCsat =
        aQ1Know !== null && aQ2Court !== null ? (aQ1Know + aQ2Court) / 2 : aQ1Know ?? aQ2Court;
      const aTotalFcr = a.q1 + a.q2 + a.q3 + a.q4;
      const aFcrPct = aTotalFcr > 0 ? (a.q1 / aTotalFcr) * 100 : null;
      const aAgentResPct = aTotalFcr > 0 ? ((a.q1 + a.q2) / aTotalFcr) * 100 : null;

      return {
        agentName: a.agentName,
        teamLead: a.teamLead,
        surveys: a.surveys,
        q1KnowCount: a.q1KnowCount,
        q1KnowAvg: aQ1Know,
        q2CourtCount: a.q2CourtCount,
        q2CourtAvg: aQ2Court,
        csatAvg: aCsat,
        q1: a.q1,
        q2: a.q2,
        q3: a.q3,
        q4: a.q4,
        blankFcr: a.blankFcr,
        totalFcr: aTotalFcr,
        fcrPct: aFcrPct,
        agentResPct: aAgentResPct
      };
    })
    .sort((a, b) => b.surveys - a.surveys || a.agentName.localeCompare(b.agentName));

  return {
    totalSurveys: filtered.length,
    q1KnowCount,
    q1KnowAvg,
    q2CourtCount,
    q2CourtAvg,
    csatAvg,
    q1,
    q2,
    q3,
    q4,
    blankFcr,
    totalFcr,
    fcrPct,
    agentResPct,
    agents,
    filteredRows: filtered
  };
}

export interface ParsedScorecardAgentRow {
  agentName: string;
  tenureDays?: number;
  tenureYears?: number;
  callsAnswered?: number;
  aht?: number;
  csat?: number;
  fcrPct?: number;
  agentResPct?: number;
  p2pPct?: number;
  transferPct?: number;
  transferToSurveyPct?: number;
  takeRatePct?: number;
  salesAcq?: number;
  acqPerCall?: number;
  salesRen?: number;
  bookings?: number;
  leads?: number;
}

function parsePercentMaybeDecimal(raw: string): number | undefined {
  const num = parseNumericValue(raw);
  if (num === null) return undefined;
  if (!raw.includes('%') && num > 0 && num <= 1) {
    return Number((num * 100).toFixed(2));
  }
  return Number(num.toFixed(2));
}

export function extractScorecardAgentRows(record: LeaderCsvFileRecord): ParsedScorecardAgentRow[] {
  const { headers, rows } = parseRawCsvText(record.rawContent);
  const norm = headers.map(normalizeHeaderText);

  const agentCol = findColumnIndex(norm, [
    h => (h === 'agent name' || h === 'representative' || h === 'rep name' ? 100 : 0),
    h => (h === 'agent' || h === 'employee name' || h === 'name' ? 85 : 0)
  ]);

  if (agentCol === null) return [];

  const callsCol = findColumnIndex(norm, [
    h => (h === 'voice answered' || h === 'calls answered' || h === 'calls' ? 100 : 0),
    h => (h.includes('answered') && !h.includes('aht') && !h.includes('rate') ? 85 : 0)
  ]);
  const ahtCol = findColumnIndex(norm, [
    h => (h === 'aht' || h === 'voice answered aht' || h === 'average handle time' ? 100 : 0),
    h => (h.includes('aht') || h.includes('handle time') ? 85 : 0)
  ]);
  const csatCol = findColumnIndex(norm, [
    h => (h === 'voice csat' || h === 'csat' || h === 'eoc' ? 100 : 0),
    h => (h.includes('csat') && !h.includes('count') && !h.includes('dispute') ? 80 : 0)
  ]);
  const fcrCol = findColumnIndex(norm, [
    h => (h === 'voice fcr' || h === 'fcr' || h === 'fcr %' ? 100 : 0),
    h => (h.includes('fcr') && !h.includes('count') && !h.includes('q3') ? 80 : 0)
  ]);
  const agentResCol = findColumnIndex(norm, [
    h => (h === 'voice agent resolution' || h === 'agent resolution' || h === 'vrr' ? 100 : 0),
    h => (h.includes('resolution') ? 85 : 0)
  ]);
  const p2pCol = findColumnIndex(norm, [
    h => (h === 'pay to performance' || h === 'p2p' || h === 'p2p %' ? 100 : 0),
    h => (h.includes('p2p') || h.includes('pay to perf') ? 85 : 0)
  ]);
  const transferCol = findColumnIndex(norm, [
    h => (h === 'transfer' || h === 'transfer %' || h === 'transfer rate' ? 100 : 0),
    h => (h.includes('transfer') && !h.includes('survey') && !h.includes('count') ? 80 : 0)
  ]);
  const xferSurveyCol = findColumnIndex(norm, [
    h => (h === 'transfer to survey' || h === 'transfer to survey %' ? 100 : 0),
    h => ((h.includes('transfer') || h.includes('xfer')) && h.includes('survey') ? 90 : 0)
  ]);
  const takeRateCol = findColumnIndex(norm, [
    h => (h === 'take rate' || h === 'voice answered take rate' ? 100 : 0),
    h => (h.includes('take rate') ? 85 : 0)
  ]);
  const tenureDaysCol = findColumnIndex(norm, [
    h => (h.includes('tenure') && h.includes('day') ? 100 : 0),
    h => (h === 'tenure days' ? 95 : 0)
  ]);
  const tenureYearsCol = findColumnIndex(norm, [
    h => (h.includes('tenure') && h.includes('year') ? 100 : 0)
  ]);
  const acqCol = findColumnIndex(norm, [
    h => (h.includes('acq + cross') && h.includes('post recoup') && !h.includes('per contact') ? 100 : 0),
    h => (h === 'sales acq' || h === 'acq' || h === 'acquisition' ? 95 : 0),
    h => (h.includes('acq') && !h.includes('per call') && !h.includes('per contact') ? 80 : 0)
  ]);
  const acqPerCallCol = findColumnIndex(norm, [
    h => (h.includes('acq + cross') && h.includes('per contact') ? 100 : 0),
    h => (h.includes('acq') && (h.includes('per call') || h.includes('per contact')) ? 95 : 0)
  ]);
  const renCol = findColumnIndex(norm, [
    h => (h.includes('revenue - ren') && h.includes('post recoup') && !h.includes('per contact') ? 100 : 0),
    h => (h === 'sales ren' || h === 'ren' || h === 'renewal' || h === 'renewals' ? 95 : 0),
    h => (h.includes('renew') && !h.includes('per contact') ? 80 : 0)
  ]);
  const bookingsCol = findColumnIndex(norm, [
    h => (h.includes('bookings') && h.includes('post recoup') && !h.includes('per contact') ? 100 : 0),
    h => (h === 'bookings' || h === 'total sales' ? 85 : 0)
  ]);
  const leadsCol = findColumnIndex(norm, [
    h => (h === 'leads' || h === 'lead count' || h === 'mtd leads' ? 100 : 0),
    h => (h.includes('lead') && !h.includes('team') ? 80 : 0)
  ]);

  const result: ParsedScorecardAgentRow[] = [];

  for (const row of rows) {
    if (!row || isSummaryOrTotalRow(row)) continue;
    const rawName = (row[agentCol] || '').trim();
    if (!rawName) continue;
    const agentName = resolveCanonicalAgentName(rawName);

    const parsed: ParsedScorecardAgentRow = { agentName };
    if (tenureDaysCol !== null) {
      const v = parseNumericValue(row[tenureDaysCol] || '');
      if (v !== null && v > 0) parsed.tenureDays = Math.round(v);
    }
    if (tenureYearsCol !== null) {
      const v = parseNumericValue(row[tenureYearsCol] || '');
      if (v !== null && v >= 0) parsed.tenureYears = Number(v.toFixed(1));
    }
    if (callsCol !== null) {
      const v = parseNumericValue(row[callsCol] || '');
      if (v !== null) parsed.callsAnswered = Math.round(v);
    }
    if (ahtCol !== null) {
      const v = parseDurationSeconds(row[ahtCol] || '');
      if (v !== null) parsed.aht = Math.round(v);
    }
    if (csatCol !== null) {
      const v = parseNumericValue(row[csatCol] || '');
      if (v !== null && v > 0 && v <= 5) parsed.csat = Number(v.toFixed(3));
    }
    if (fcrCol !== null) parsed.fcrPct = parsePercentMaybeDecimal(row[fcrCol] || '');
    if (agentResCol !== null) parsed.agentResPct = parsePercentMaybeDecimal(row[agentResCol] || '');
    if (p2pCol !== null) parsed.p2pPct = parsePercentMaybeDecimal(row[p2pCol] || '');
    if (transferCol !== null) parsed.transferPct = parsePercentMaybeDecimal(row[transferCol] || '');
    if (xferSurveyCol !== null) parsed.transferToSurveyPct = parsePercentMaybeDecimal(row[xferSurveyCol] || '');
    if (takeRateCol !== null) parsed.takeRatePct = parsePercentMaybeDecimal(row[takeRateCol] || '');
    if (acqCol !== null) {
      const v = parseNumericValue(row[acqCol] || '');
      if (v !== null) parsed.salesAcq = Number(v.toFixed(2));
    }
    if (acqPerCallCol !== null) {
      const v = parseNumericValue(row[acqPerCallCol] || '');
      if (v !== null) parsed.acqPerCall = Number(v.toFixed(2));
    }
    if (renCol !== null) {
      const v = parseNumericValue(row[renCol] || '');
      if (v !== null) parsed.salesRen = Number(v.toFixed(2));
    }
    if (bookingsCol !== null) {
      const v = parseNumericValue(row[bookingsCol] || '');
      if (v !== null) parsed.bookings = Number(v.toFixed(2));
    }
    if (leadsCol !== null) {
      const v = parseNumericValue(row[leadsCol] || '');
      if (v !== null) parsed.leads = Math.round(v);
    }

    result.push(parsed);
  }

  return result;
}

export function mergeLiveMetricsIntoAgents(
  baseAgents: AgentProfile[],
  csatSummary: CsatDetailSummary | null,
  scorecardRecord: LeaderCsvFileRecord | null,
  overrideOfficialCsat = false
): AgentProfile[] {
  const scorecardMap = new Map<string, ParsedScorecardAgentRow>();
  if (scorecardRecord) {
    const scRows = extractScorecardAgentRows(scorecardRecord);
    for (const r of scRows) {
      scorecardMap.set(getCanonicalAgentKey(r.agentName), r);
    }
  }

  const csatMap = new Map<string, AgentCsatSummaryRow>();
  if (csatSummary) {
    for (const a of csatSummary.agents) {
      csatMap.set(getCanonicalAgentKey(a.agentName), a);
    }
  }

  return baseAgents.map(agent => {
    const key = getCanonicalAgentKey(agent.name);
    const csatRow = csatMap.get(key);
    const scRow = scorecardMap.get(key);

    if (!csatRow && !scRow) return agent;

    const updated: AgentProfile = { ...agent };

    if (scRow) {
      if (scRow.tenureDays !== undefined) updated.tenureDays = scRow.tenureDays;
      if (scRow.tenureYears !== undefined) updated.tenureYears = scRow.tenureYears;
      if (scRow.callsAnswered !== undefined) {
        updated.callsAnswered = scRow.callsAnswered;
        updated.voiceAnswered = scRow.callsAnswered;
      }
      if (scRow.aht !== undefined) {
        updated.aht = scRow.aht;
        updated.voiceAnsweredAht = scRow.aht;
      }
      if (scRow.csat !== undefined) updated.voiceCsat = scRow.csat;
      if (scRow.fcrPct !== undefined) {
        updated.voiceFcr = scRow.fcrPct;
        updated.fcrResolved = scRow.fcrPct;
      }
      if (scRow.agentResPct !== undefined) updated.voiceAgentResolution = scRow.agentResPct;
      if (scRow.p2pPct !== undefined) updated.payToPerformance = scRow.p2pPct;
      if (scRow.transferPct !== undefined) updated.transferPercent = scRow.transferPct;
      if (scRow.transferToSurveyPct !== undefined) updated.transferToSurveyPercent = scRow.transferToSurveyPct;
      if (scRow.takeRatePct !== undefined) updated.takeRate = scRow.takeRatePct;
      if (scRow.salesAcq !== undefined) {
        updated.salesAcq = scRow.salesAcq;
        updated.salesAcqRunning = scRow.salesAcq;
      }
      if (scRow.acqPerCall !== undefined) {
        updated.acqPerCall = scRow.acqPerCall;
      } else if (scRow.salesAcq !== undefined && updated.callsAnswered > 0) {
        updated.acqPerCall = Number((scRow.salesAcq / updated.callsAnswered).toFixed(2));
      }
      if (scRow.salesRen !== undefined) {
        updated.salesRen = scRow.salesRen;
        updated.salesRenRunning = scRow.salesRen;
      }
      if (scRow.bookings !== undefined) {
        updated.bookings = scRow.bookings;
      }
      if (scRow.leads !== undefined) {
        updated.leads = scRow.leads;
        updated.leadCountRunning = scRow.leads;
      }
    }

    if (csatRow) {
      updated.pegaCasesCount = csatRow.surveys;
      updated.csatCount = csatRow.surveys;
      if (csatRow.q1KnowAvg !== null) updated.q1Knowledge = Number(csatRow.q1KnowAvg.toFixed(3));
      if (csatRow.q2CourtAvg !== null) updated.q2Courtesy = Number(csatRow.q2CourtAvg.toFixed(3));
      if (overrideOfficialCsat) {
        if (csatRow.csatAvg !== null) updated.voiceCsat = Number(csatRow.csatAvg.toFixed(3));
        if (csatRow.fcrPct !== null) {
          updated.voiceFcr = Number(csatRow.fcrPct.toFixed(2));
          updated.fcrResolved = Number(csatRow.fcrPct.toFixed(2));
          updated.fcrTotal = csatRow.totalFcr;
        }
        if (csatRow.agentResPct !== null) {
          updated.voiceAgentResolution = Number(csatRow.agentResPct.toFixed(2));
        }
      }
    }

    return updated;
  });
}
