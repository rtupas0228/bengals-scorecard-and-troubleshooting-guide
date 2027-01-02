import { AgentProfile } from '../types';
import { getCanonicalAgentKey, resolveCanonicalAgentName } from './agentDirectory';
import { classifyFcrResponse, normalizeSurveyDateKey } from './csatDetailForecast';
import { parseNumericValue, parseRawCsvText } from './leaderVaultStorage';
import {
  formatReadableDate,
  SME_TEAM_ROSTER,
  SmeDayRecord,
  TodayPerfRow
} from './smePerformanceHub';

export interface HourlyTrendPoint {
  hourKey: string; // 'HH:MM' 24-hour format e.g. '09:00', '22:00'
  label: string; // e.g. '9:00 AM', '10:00 PM'
  shortLabel: string; // e.g. '9 AM', '10 PM'
  csat: number;
  fcr: number;
  agentRes: number | null;
  source: 'imported' | 'captured' | 'manual';
}

export interface AgentPerfCalcEntry {
  calls: string;
  leads: string;
  sales: string;
  takeRateSurveys: string;
  knowledge: string;
  courteous: string;
  q1: string;
  q2: string;
  q3: string;
  q4: string;
}

export interface ComputedTodayAgentRow {
  agentId: string;
  agentName: string;
  isWorking: boolean;
  calls: number;
  leads: number;
  sales: number;
  takeRateSurveys: number;
  takeRatePct: number;
  surveyCount: number;
  knowledge: number;
  courteous: number;
  csat: number;
  q1: number;
  q2: number;
  q3: number;
  q4: number;
  fcrPct: number | null;
  agentResPct: number | null;
}

export interface TodayPerformanceSummary {
  rows: ComputedTodayAgentRow[];
  grandTotal: {
    calls: number;
    leads: number;
    sales: number;
    takeRateSurveys: number;
    takeRatePct: number;
    surveyCount: number;
    knowledge: number;
    courteous: number;
    csat: number;
    q1: number;
    q2: number;
    q3: number;
    q4: number;
    fcrPct: number | null;
    agentResPct: number | null;
  };
  noSalesAgents: string[];
  noLeadsAgents: string[];
  noCallsAgents: string[];
  fcrRecovery: Array<{ name: string; neededQ1: number }>;
  takeRateRecovery: Array<{ name: string; neededSurveys: number }>;
  mtdTakeRateRecoveryNeeded: number;
}

export function createDefaultTodayPerfEntry(): AgentPerfCalcEntry {
  return {
    calls: '',
    leads: '',
    sales: '',
    takeRateSurveys: '0',
    knowledge: '0.000',
    courteous: '0.000',
    q1: '0',
    q2: '0',
    q3: '0',
    q4: '0'
  };
}

export function formatHourKeyLabels(hourKey: string): { label: string; shortLabel: string } {
  const m = hourKey.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return { label: hourKey, shortLabel: hourKey };
  const h24 = Number(m[1]) % 24;
  const mins = m[2];
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return {
    label: `${h12}:${mins} ${suffix}`,
    shortLabel: mins === '00' ? `${h12} ${suffix}` : `${h12}:${mins} ${suffix}`
  };
}

export function sortHourlyTrendPoints(points: HourlyTrendPoint[]): HourlyTrendPoint[] {
  return [...points].sort((a, b) => a.hourKey.localeCompare(b.hourKey));
}

function normHeader(h: string): string {
  return (h || '').toLowerCase().replace(/[_/]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function findCol(headers: string[], matchers: Array<(h: string) => number>): number | null {
  let bestIdx: number | null = null;
  let bestScore = 0;
  for (let i = 0; i < headers.length; i++) {
    const h = headers[i];
    for (const m of matchers) {
      const score = m(h);
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
  }
  return bestIdx;
}

function extractHourKeyFromRawTimestamp(rawDate: string): string | null {
  const str = (rawDate || '').trim();
  if (!str) return null;

  // Match 12h time like "10:15:00 AM" or "9:05 PM"
  const m12 = str.match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*(am|pm)\b/i);
  if (m12) {
    let h = Number(m12[1]);
    const meridiem = m12[3].toLowerCase();
    if (meridiem === 'pm' && h < 12) h += 12;
    if (meridiem === 'am' && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:00`;
  }

  // Match 24h time like "2026-12-30 14:25:00" or "T09:15:00"
  const m24 = str.match(/(?:T|\s)(\d{1,2}):(\d{2})(?::\d{2})?/);
  if (m24) {
    const h = Number(m24[1]) % 24;
    return `${String(h).padStart(2, '0')}:00`;
  }

  const dt = new Date(str);
  if (!Number.isNaN(dt.getTime())) {
    return `${String(dt.getHours()).padStart(2, '0')}:00`;
  }
  return null;
}

export interface HourlyImportResult {
  mode: 'survey_detail' | 'agent_scorecard';
  matchedAgentsCount: number;
  importedRowCount: number;
  usedDateLabel?: string;
  updatedEntries: Record<string, AgentPerfCalcEntry>;
  trendPoints: HourlyTrendPoint[] | null;
  todayPerfRows: TodayPerfRow[];
}

export function importHourlyScorecardOrSurveyFile(
  rawContent: string,
  selectedDate: string,
  existingEntries: Record<string, AgentPerfCalcEntry>
): HourlyImportResult {
  const { headers, rows } = parseRawCsvText(rawContent);
  const nh = headers.map(normHeader);

  const agentCol = findCol(nh, [
    h => (h === 'agent name' || h === 'agent' ? 100 : 0),
    h => (h === 'representative' || h === 'rep name' || h === 'user' ? 90 : 0),
    h => (h.includes('agent') && !h.includes('id') && !h.includes('resolution') ? 75 : 0)
  ]);

  const dateCol = findCol(nh, [
    h => (h === 'date' || h === 'created date' || h === 'survey date' || h === 'interaction date' ? 100 : 0),
    h => (h.includes('date') && !h.includes('refresh') ? 80 : 0)
  ]);
  const q1KnowCol = findCol(nh, [
    h => (h === 'q1 - knowledge' || h === 'q1 knowledge' || h === 'knowledge' ? 100 : 0),
    h => (h.includes('knowledge') ? 85 : 0)
  ]);
  const q2CourtCol = findCol(nh, [
    h => (h === 'q2 - courtesy' || h === 'q2 courtesy' || h === 'courteous' || h === 'courtesy' ? 100 : 0),
    h => (h.includes('courtes') ? 85 : 0)
  ]);
  const q3FcrRawCol = findCol(nh, [
    h => (h === 'q3 - fcr' || h === 'q3 fcr' || h === 'fcr response' ? 100 : 0),
    h => (h.includes('q3') && h.includes('fcr') ? 95 : 0)
  ]);
  const callsCol = findCol(nh, [
    h => (h === 'calls' || h === 'calls answered' || h === 'voice answered' || h === 'answered' ? 100 : 0),
    h => (h.includes('calls') && !h.includes('per') && !h.includes('$') ? 80 : 0)
  ]);
  const leadsCol = findCol(nh, [
    h => (h === 'leads' || h === 'lead count' || h === 'leads submitted' ? 100 : 0),
    h => (h.includes('lead') && !h.includes('team lead') ? 80 : 0)
  ]);
  const salesCol = findCol(nh, [
    h => (h === 'sales' || h === 'bookings' || h === 'total bookings' || h === 'acq sales' ? 100 : 0),
    h => (h.includes('sales') || h.includes('bookings') ? 75 : 0)
  ]);
  const takeRateSurveysCol = findCol(nh, [
    h => (h === 'take rate surveys' || h === 'survey returns' || h === 'survey count' || h === 'surveys' ? 100 : 0),
    h => (h.includes('survey') && (h.includes('count') || h.includes('return') || h.includes('take')) ? 85 : 0)
  ]);
  const csatCol = findCol(nh, [
    h => (h === 'csat' || h === 'voice csat' || h === 'eoc' ? 100 : 0),
    h => (h.includes('csat') && !h.includes('count') ? 80 : 0)
  ]);
  const q1CountCol = findCol(nh, [h => (h === 'q1' ? 100 : 0)]);
  const q2CountCol = findCol(nh, [h => (h === 'q2' ? 100 : 0)]);
  const q3CountCol = findCol(nh, [h => (h === 'q3' ? 100 : 0)]);
  const q4CountCol = findCol(nh, [h => (h === 'q4' ? 100 : 0)]);

  // Detect Survey Detail mode: has Q3 - FCR text column or (Date + Q1 Knowledge + no Calls column)
  const isSurveyDetail =
    agentCol !== null &&
    (q3FcrRawCol !== null || (dateCol !== null && q1KnowCol !== null && callsCol === null && q1CountCol === null));

  const rosterByKey = new Map<string, string>();
  for (const a of SME_TEAM_ROSTER) {
    rosterByKey.set(getCanonicalAgentKey(a.name), a.id);
  }

  const nextEntries: Record<string, AgentPerfCalcEntry> = {};
  for (const a of SME_TEAM_ROSTER) {
    nextEntries[a.id] = existingEntries[a.id]
      ? { ...existingEntries[a.id] }
      : createDefaultTodayPerfEntry();
  }

  if (isSurveyDetail && agentCol !== null) {
    // Parse all survey rows with date + hour
    interface ParsedSurveyItem {
      dateKey: string;
      hourKey: string | null;
      agentId: string | null;
      agentName: string;
      know: number | null;
      court: number | null;
      bucket: 'Q1' | 'Q2' | 'Q3' | 'Q4' | null;
    }

    const items: ParsedSurveyItem[] = [];
    for (const row of rows) {
      const rawAgent = (row[agentCol] || '').trim();
      if (!rawAgent || /^(total|grand total|team total)$/i.test(rawAgent)) continue;
      const canonical = resolveCanonicalAgentName(rawAgent);
      const agentId = rosterByKey.get(getCanonicalAgentKey(canonical)) || null;
      const rawDate = dateCol !== null ? (row[dateCol] || '').trim() : '';
      const dateKey = rawDate ? normalizeSurveyDateKey(rawDate).key : selectedDate;
      const hourKey = rawDate ? extractHourKeyFromRawTimestamp(rawDate) : null;

      const knowRaw = q1KnowCol !== null ? parseNumericValue(row[q1KnowCol] || '') : null;
      const courtRaw = q2CourtCol !== null ? parseNumericValue(row[q2CourtCol] || '') : null;
      const know = knowRaw !== null && knowRaw >= 1 && knowRaw <= 5 ? knowRaw : null;
      const court = courtRaw !== null && courtRaw >= 1 && courtRaw <= 5 ? courtRaw : null;
      const fcrText = q3FcrRawCol !== null ? (row[q3FcrRawCol] || '').trim() : '';
      const bucket = fcrText ? classifyFcrResponse(fcrText) : null;

      items.push({
        dateKey,
        hourKey,
        agentId,
        agentName: canonical,
        know,
        court,
        bucket
      });
    }

    // Choose surveys for selectedDate; if none match selectedDate, use the most recent valid date in the file
    let activeItems = items.filter(it => it.dateKey === selectedDate);
    let usedDateLabel = selectedDate;
    if (activeItems.length === 0 && items.length > 0) {
      const validDates = Array.from(
        new Set(items.map(i => i.dateKey).filter(d => d && d !== 'unknown'))
      ).sort();
      const latestDate = validDates[validDates.length - 1];
      if (latestDate) {
        activeItems = items.filter(it => it.dateKey === latestDate);
        usedDateLabel = latestDate;
      } else {
        activeItems = items;
      }
    }

    // Aggregate per agent (reset survey fields for roster agents so re-import is clean, preserving Calls/Leads/Sales!)
    const agentAcc = new Map<
      string,
      {
        surveys: number;
        knowSum: number;
        knowCnt: number;
        courtSum: number;
        courtCnt: number;
        q1: number;
        q2: number;
        q3: number;
        q4: number;
      }
    >();

    // Also aggregate by hour for running Hourly CSAT, FCR & Voice Agent Resolution Trend
    const byHour = new Map<
      string,
      {
        csatSum: number;
        csatCnt: number;
        q1: number;
        q2: number;
        q3: number;
        q4: number;
      }
    >();

    for (const it of activeItems) {
      if (it.agentId) {
        const acc = agentAcc.get(it.agentId) || {
          surveys: 0,
          knowSum: 0,
          knowCnt: 0,
          courtSum: 0,
          courtCnt: 0,
          q1: 0,
          q2: 0,
          q3: 0,
          q4: 0
        };
        acc.surveys++;
        if (it.know !== null) {
          acc.knowSum += it.know;
          acc.knowCnt++;
        }
        if (it.court !== null) {
          acc.courtSum += it.court;
          acc.courtCnt++;
        }
        if (it.bucket === 'Q1') acc.q1++;
        else if (it.bucket === 'Q2') acc.q2++;
        else if (it.bucket === 'Q3') acc.q3++;
        else if (it.bucket === 'Q4') acc.q4++;
        agentAcc.set(it.agentId, acc);
      }

      if (it.hourKey) {
        const hAcc = byHour.get(it.hourKey) || {
          csatSum: 0,
          csatCnt: 0,
          q1: 0,
          q2: 0,
          q3: 0,
          q4: 0
        };
        if (it.know !== null && it.court !== null) {
          hAcc.csatSum += (it.know + it.court) / 2;
          hAcc.csatCnt++;
        } else if (it.know !== null || it.court !== null) {
          hAcc.csatSum += (it.know ?? it.court) as number;
          hAcc.csatCnt++;
        }
        if (it.bucket === 'Q1') hAcc.q1++;
        else if (it.bucket === 'Q2') hAcc.q2++;
        else if (it.bucket === 'Q3') hAcc.q3++;
        else if (it.bucket === 'Q4') hAcc.q4++;
        byHour.set(it.hourKey, hAcc);
      }
    }

    let matchedAgentsCount = 0;
    for (const a of SME_TEAM_ROSTER) {
      const acc = agentAcc.get(a.id);
      if (acc) {
        matchedAgentsCount++;
        nextEntries[a.id] = {
          ...nextEntries[a.id],
          takeRateSurveys: String(acc.surveys),
          knowledge: acc.knowCnt > 0 ? (acc.knowSum / acc.knowCnt).toFixed(3) : '0.000',
          courteous: acc.courtCnt > 0 ? (acc.courtSum / acc.courtCnt).toFixed(3) : '0.000',
          q1: String(acc.q1),
          q2: String(acc.q2),
          q3: String(acc.q3),
          q4: String(acc.q4)
        };
      } else {
        nextEntries[a.id] = {
          ...nextEntries[a.id],
          takeRateSurveys: '0',
          knowledge: '0.000',
          courteous: '0.000',
          q1: '0',
          q2: '0',
          q3: '0',
          q4: '0'
        };
      }
    }

    // Build running cumulative Hourly Trend points
    const sortedHours = Array.from(byHour.keys()).sort();
    let runCsatSum = 0;
    let runCsatCnt = 0;
    let runQ1 = 0;
    let runQ2 = 0;
    let runQ3 = 0;
    let runQ4 = 0;

    const trendPoints: HourlyTrendPoint[] = sortedHours.map(hk => {
      const h = byHour.get(hk)!;
      runCsatSum += h.csatSum;
      runCsatCnt += h.csatCnt;
      runQ1 += h.q1;
      runQ2 += h.q2;
      runQ3 += h.q3;
      runQ4 += h.q4;
      const runTotal = runQ1 + runQ2 + runQ3 + runQ4;
      const { label, shortLabel } = formatHourKeyLabels(hk);
      return {
        hourKey: hk,
        label,
        shortLabel,
        csat: runCsatCnt > 0 ? Number((runCsatSum / runCsatCnt).toFixed(3)) : 0,
        fcr: runTotal > 0 ? Number(((runQ1 / runTotal) * 100).toFixed(2)) : 0,
        agentRes: runTotal > 0 ? Number((((runQ1 + runQ2) / runTotal) * 100).toFixed(2)) : null,
        source: 'imported'
      };
    });

    return {
      mode: 'survey_detail',
      matchedAgentsCount,
      importedRowCount: activeItems.length,
      usedDateLabel,
      updatedEntries: nextEntries,
      trendPoints: trendPoints.length > 0 ? trendPoints : null,
      todayPerfRows: entriesToTodayPerfRows(nextEntries)
    };
  }

  // Otherwise: Agent Scorecard / Performance Table CSV
  let matchedAgentsCount = 0;
  if (agentCol !== null) {
    for (const row of rows) {
      const rawAgent = (row[agentCol] || '').trim();
      if (!rawAgent || /^(total|grand total|team total|average|summary)$/i.test(rawAgent)) continue;
      const canonical = resolveCanonicalAgentName(rawAgent);
      const agentId = rosterByKey.get(getCanonicalAgentKey(canonical));
      if (!agentId) continue;

      matchedAgentsCount++;
      const cur = nextEntries[agentId];
      const calls = callsCol !== null ? parseNumericValue(row[callsCol] || '') : null;
      const leads = leadsCol !== null ? parseNumericValue(row[leadsCol] || '') : null;
      const sales = salesCol !== null ? parseNumericValue(row[salesCol] || '') : null;
      const surveys =
        takeRateSurveysCol !== null ? parseNumericValue(row[takeRateSurveysCol] || '') : null;
      const know = q1KnowCol !== null ? parseNumericValue(row[q1KnowCol] || '') : null;
      const court = q2CourtCol !== null ? parseNumericValue(row[q2CourtCol] || '') : null;
      const directCsat = csatCol !== null ? parseNumericValue(row[csatCol] || '') : null;
      const q1 = q1CountCol !== null ? parseNumericValue(row[q1CountCol] || '') : null;
      const q2 = q2CountCol !== null ? parseNumericValue(row[q2CountCol] || '') : null;
      const q3 = q3CountCol !== null ? parseNumericValue(row[q3CountCol] || '') : null;
      const q4 = q4CountCol !== null ? parseNumericValue(row[q4CountCol] || '') : null;

      const effKnow = know !== null ? know : directCsat !== null ? directCsat : null;
      const effCourt = court !== null ? court : directCsat !== null ? directCsat : null;

      nextEntries[agentId] = {
        calls: calls !== null ? String(Math.round(calls)) : cur.calls,
        leads: leads !== null ? String(Math.round(leads)) : cur.leads,
        sales: sales !== null ? String(Math.round(sales)) : cur.sales,
        takeRateSurveys: surveys !== null ? String(Math.round(surveys)) : cur.takeRateSurveys,
        knowledge: effKnow !== null ? effKnow.toFixed(3) : cur.knowledge,
        courteous: effCourt !== null ? effCourt.toFixed(3) : cur.courteous,
        q1: q1 !== null ? String(Math.round(q1)) : cur.q1,
        q2: q2 !== null ? String(Math.round(q2)) : cur.q2,
        q3: q3 !== null ? String(Math.round(q3)) : cur.q3,
        q4: q4 !== null ? String(Math.round(q4)) : cur.q4
      };
    }
  }

  return {
    mode: 'agent_scorecard',
    matchedAgentsCount,
    importedRowCount: matchedAgentsCount,
    updatedEntries: nextEntries,
    trendPoints: null,
    todayPerfRows: entriesToTodayPerfRows(nextEntries)
  };
}

export function entriesToTodayPerfRows(
  entries: Record<string, AgentPerfCalcEntry>
): TodayPerfRow[] {
  return SME_TEAM_ROSTER.map(agent => {
    const e = entries[agent.id] || createDefaultTodayPerfEntry();
    const calls = Math.max(0, Math.round(parseNumericValue(e.calls) || 0));
    const leads = Math.max(0, Math.round(parseNumericValue(e.leads) || 0));
    const sales = Math.max(0, parseNumericValue(e.sales) || 0);
    const takeRateSurveys = Math.max(0, Math.round(parseNumericValue(e.takeRateSurveys) || 0));
    const q1 = Math.max(0, Math.round(parseNumericValue(e.q1) || 0));
    const q2 = Math.max(0, Math.round(parseNumericValue(e.q2) || 0));
    const q3 = Math.max(0, Math.round(parseNumericValue(e.q3) || 0));
    const q4 = Math.max(0, Math.round(parseNumericValue(e.q4) || 0));
    const fcrTotal = q1 + q2 + q3 + q4;
    const surveys = Math.max(fcrTotal, takeRateSurveys);
    const know = parseNumericValue(e.knowledge) || 0;
    const court = parseNumericValue(e.courteous) || 0;
    const csat = know > 0 && court > 0 ? Number(((know + court) / 2).toFixed(3)) : know > 0 ? know : court > 0 ? court : null;

    return {
      agentName: agent.name,
      calls,
      leads,
      sales,
      takeRatePct: calls > 0 ? Number(((takeRateSurveys / calls) * 100).toFixed(2)) : null,
      surveys,
      q1Know: know > 0 ? know : null,
      q2Court: court > 0 ? court : null,
      csat,
      q1,
      q2,
      q3,
      q4,
      fcrPct: fcrTotal > 0 ? Number(((q1 / fcrTotal) * 100).toFixed(2)) : null,
      agentResPct: fcrTotal > 0 ? Number((((q1 + q2) / fcrTotal) * 100).toFixed(2)) : null,
      ahtSec: null
    };
  }).filter(r => r.calls > 0 || r.surveys > 0 || r.leads > 0 || r.sales > 0);
}

export function computeTodayPerformanceSummary(
  day: SmeDayRecord,
  mergedAgents: AgentProfile[]
): TodayPerformanceSummary {
  const entries = day.todayPerfEntries || {};

  let totCalls = 0;
  let totLeads = 0;
  let totSales = 0;
  let totTrSurveys = 0;
  let totSurveys = 0;
  let knowWeightSum = 0;
  let knowWeightDen = 0;
  let courtWeightSum = 0;
  let courtWeightDen = 0;
  let csatWeightSum = 0;
  let csatWeightDen = 0;
  let totQ1 = 0;
  let totQ2 = 0;
  let totQ3 = 0;
  let totQ4 = 0;

  const noSalesAgents: string[] = [];
  const noLeadsAgents: string[] = [];
  const noCallsAgents: string[] = [];
  const fcrRecovery: Array<{ name: string; neededQ1: number }> = [];
  const takeRateRecovery: Array<{ name: string; neededSurveys: number }> = [];

  const rows: ComputedTodayAgentRow[] = SME_TEAM_ROSTER.map(agent => {
    const e = entries[agent.id] || createDefaultTodayPerfEntry();
    const attStatus = day.attendance[agent.id]?.status || 'PRESENT';
    const isWorking = attStatus === 'PRESENT' || attStatus === 'LATE / TARDY' || attStatus === 'UNDERTIME';

    const calls = Math.max(0, Math.round(parseNumericValue(e.calls) || 0));
    const leads = Math.max(0, Math.round(parseNumericValue(e.leads) || 0));
    const sales = Math.max(0, parseNumericValue(e.sales) || 0);
    const takeRateSurveys = Math.max(0, Math.round(parseNumericValue(e.takeRateSurveys) || 0));
    const q1 = Math.max(0, Math.round(parseNumericValue(e.q1) || 0));
    const q2 = Math.max(0, Math.round(parseNumericValue(e.q2) || 0));
    const q3 = Math.max(0, Math.round(parseNumericValue(e.q3) || 0));
    const q4 = Math.max(0, Math.round(parseNumericValue(e.q4) || 0));
    const fcrTotal = q1 + q2 + q3 + q4;
    const surveyCount = fcrTotal > 0 ? fcrTotal : takeRateSurveys;

    const knowledge = Math.max(0, Math.min(5, parseNumericValue(e.knowledge) || 0));
    const courteous = Math.max(0, Math.min(5, parseNumericValue(e.courteous) || 0));
    const csat =
      knowledge > 0 && courteous > 0
        ? Number(((knowledge + courteous) / 2).toFixed(3))
        : knowledge > 0
        ? Number(knowledge.toFixed(3))
        : courteous > 0
        ? Number(courteous.toFixed(3))
        : 0;

    const takeRatePct = calls > 0 ? Number(((takeRateSurveys / calls) * 100).toFixed(2)) : 0;
    const fcrPct = fcrTotal > 0 ? Number(((q1 / fcrTotal) * 100).toFixed(2)) : null;
    const agentResPct = fcrTotal > 0 ? Number((((q1 + q2) / fcrTotal) * 100).toFixed(2)) : null;

    totCalls += calls;
    totLeads += leads;
    totSales += sales;
    totTrSurveys += takeRateSurveys;
    totSurveys += surveyCount;
    totQ1 += q1;
    totQ2 += q2;
    totQ3 += q3;
    totQ4 += q4;

    const w = surveyCount > 0 ? surveyCount : knowledge > 0 || courteous > 0 ? 1 : 0;
    if (knowledge > 0 && w > 0) {
      knowWeightSum += knowledge * w;
      knowWeightDen += w;
    }
    if (courteous > 0 && w > 0) {
      courtWeightSum += courteous * w;
      courtWeightDen += w;
    }
    if (csat > 0 && w > 0) {
      csatWeightSum += csat * w;
      csatWeightDen += w;
    }

    if (isWorking) {
      if (sales <= 0) noSalesAgents.push(agent.name);
      if (leads <= 0) noLeadsAgents.push(agent.name);
      if (calls <= 0) noCallsAgents.push(agent.name);
    }

    // FCR recovery to 87%: (q1 + x) / (fcrTotal + x) >= 0.87 => x >= (0.87*fcrTotal - q1) / 0.13
    if (fcrTotal > 0 && fcrPct !== null && fcrPct < 87) {
      const neededQ1 = Math.max(1, Math.ceil((0.87 * fcrTotal - q1) / 0.13));
      fcrRecovery.push({ name: agent.name, neededQ1 });
    }

    // Take Rate recovery to 36%: (takeRateSurveys + x) / calls >= 0.36 (for current calls) or additional returns needed
    if (calls > 0 && takeRatePct < 36) {
      const neededSurveys = Math.max(1, Math.ceil((0.36 * calls - takeRateSurveys) / 0.64));
      takeRateRecovery.push({ name: agent.name, neededSurveys });
    }

    return {
      agentId: agent.id,
      agentName: agent.name,
      isWorking,
      calls,
      leads,
      sales,
      takeRateSurveys,
      takeRatePct,
      surveyCount,
      knowledge,
      courteous,
      csat,
      q1,
      q2,
      q3,
      q4,
      fcrPct,
      agentResPct
    };
  });

  const totFcrDen = totQ1 + totQ2 + totQ3 + totQ4;

  // Team MTD Take Rate recovery to 36%
  const mtdTotalCalls = mergedAgents.reduce((s, a) => s + (a.callsAnswered || 0), 0);
  const mtdEstReturns = mergedAgents.reduce(
    (s, a) => s + ((a.takeRate || 0) / 100) * (a.callsAnswered || 0),
    0
  );
  const combinedCalls = mtdTotalCalls + totCalls;
  const combinedReturns = mtdEstReturns + totTrSurveys;
  const mtdTakeRateRecoveryNeeded =
    combinedCalls > 0 && combinedReturns / combinedCalls < 0.36
      ? Math.max(0, Math.ceil((0.36 * combinedCalls - combinedReturns) / 0.64))
      : 0;

  return {
    rows,
    grandTotal: {
      calls: totCalls,
      leads: totLeads,
      sales: totSales,
      takeRateSurveys: totTrSurveys,
      takeRatePct: totCalls > 0 ? Number(((totTrSurveys / totCalls) * 100).toFixed(2)) : 0,
      surveyCount: totSurveys,
      knowledge: knowWeightDen > 0 ? Number((knowWeightSum / knowWeightDen).toFixed(3)) : 0,
      courteous: courtWeightDen > 0 ? Number((courtWeightSum / courtWeightDen).toFixed(3)) : 0,
      csat: csatWeightDen > 0 ? Number((csatWeightSum / csatWeightDen).toFixed(3)) : 0,
      q1: totQ1,
      q2: totQ2,
      q3: totQ3,
      q4: totQ4,
      fcrPct: totFcrDen > 0 ? Number(((totQ1 / totFcrDen) * 100).toFixed(2)) : null,
      agentResPct: totFcrDen > 0 ? Number((((totQ1 + totQ2) / totFcrDen) * 100).toFixed(2)) : null
    },
    noSalesAgents,
    noLeadsAgents,
    noCallsAgents,
    fcrRecovery,
    takeRateRecovery,
    mtdTakeRateRecoveryNeeded
  };
}

// ---------------- High-DPI Canvas Renderers (Copy / Download PNG Image) ----------------

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function renderHourlyTrendToCanvas(
  canvas: HTMLCanvasElement,
  dateKey: string,
  points: HourlyTrendPoint[]
): void {
  const dpr = 2;
  const width = 1120;
  const hasAgentRes = points.some(p => p.agentRes !== null);
  const panelCount = hasAgentRes ? 3 : 2;
  const panelH = 225;
  const panelGap = 20;
  const topHeaderH = 92;
  const bottomPad = 28;
  const height = topHeaderH + panelCount * panelH + (panelCount - 1) * panelGap + bottomPad;

  canvas.width = width * dpr;
  canvas.height = height * dpr;
  canvas.style.width = '100%';
  canvas.style.height = 'auto';

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(dpr, dpr);

  // Outer black background
  ctx.fillStyle = '#05070c';
  drawRoundedRect(ctx, 0, 0, width, height, 18);
  ctx.fill();

  // Header text
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 28px Inter, system-ui, -apple-system, sans-serif';
  ctx.fillText('BENGALS HOURLY CSAT & FCR TREND', 34, 46);

  const nowStr = new Date().toLocaleString('en-US', {
    month: '2-digit',
    day: '2-digit',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });
  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 13px Inter, system-ui, -apple-system, sans-serif';
  ctx.fillText(`${formatReadableDate(dateKey)} • Generated ${nowStr}`, 34, 70);

  const drawPanel = (opts: {
    index: number;
    title: string;
    subtitle: string;
    minVal: number;
    maxVal: number;
    targetVal: number;
    ticks: number[];
    formatTick: (v: number) => string;
    formatValue: (v: number) => string;
    getVal: (p: HourlyTrendPoint) => number | null;
  }) => {
    const px = 28;
    const py = topHeaderH + opts.index * (panelH + panelGap);
    const pw = width - 56;
    const ph = panelH;

    // Panel border & fill
    ctx.fillStyle = '#090d16';
    drawRoundedRect(ctx, px, py, pw, ph, 14);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Panel Title
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 18px Inter, system-ui, -apple-system, sans-serif';
    ctx.fillText(opts.title, px + 22, py + 32);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 12px Inter, system-ui, -apple-system, sans-serif';
    ctx.fillText(opts.subtitle, px + 22, py + 52);

    const chartLeft = px + 76;
    const chartRight = px + pw - 52;
    const chartTop = py + 76;
    const chartBottom = py + ph - 26;
    const chartW = chartRight - chartLeft;
    const chartH = chartBottom - chartTop;

    const valToY = (v: number) => {
      const clamped = Math.max(opts.minVal, Math.min(opts.maxVal, v));
      const ratio = (clamped - opts.minVal) / Math.max(0.0001, opts.maxVal - opts.minVal);
      return chartBottom - ratio * chartH;
    };

    // Grid lines & Y ticks
    ctx.font = '600 11px Inter, system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const t of opts.ticks) {
      const y = valToY(t);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(chartLeft, y);
      ctx.lineTo(chartRight, y);
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.fillText(opts.formatTick(t), chartLeft - 12, y);
    }

    // Dashed target line
    const targetY = valToY(opts.targetVal);
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(chartLeft, targetY);
    ctx.lineTo(chartRight, targetY);
    ctx.stroke();
    ctx.restore();

    const validPts = points
      .map(p => ({ p, val: opts.getVal(p) }))
      .filter((x): x is { p: HourlyTrendPoint; val: number } => x.val !== null);

    if (validPts.length === 0) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#64748b';
      ctx.font = '500 13px Inter, system-ui, -apple-system, sans-serif';
      ctx.fillText(
        'Upload a Survey Detail file or click "Capture current scorecard" to plot hourly points',
        px + pw / 2,
        chartTop + chartH / 2
      );
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      return;
    }

    const coords = validPts.map((item, idx) => {
      const x =
        validPts.length === 1
          ? chartLeft + chartW / 2
          : chartLeft + 24 + (idx / (validPts.length - 1)) * (chartW - 48);
      const y = valToY(item.val);
      return { ...item, x, y };
    });

    // Connecting blue trend line
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    coords.forEach((c, idx) => {
      if (idx === 0) ctx.moveTo(c.x, c.y);
      else ctx.lineTo(c.x, c.y);
    });
    ctx.stroke();

    // Dots & green/red badges
    for (const c of coords) {
      const pass = c.val >= opts.targetVal;
      ctx.fillStyle = '#60a5fa';
      ctx.beginPath();
      ctx.arc(c.x, c.y, 5, 0, Math.PI * 2);
      ctx.fill();

      const badgeW = 76;
      const badgeH = 38;
      const bx = Math.max(chartLeft - 6, Math.min(chartRight - badgeW + 6, c.x - badgeW / 2));
      const by = Math.max(py + 58, Math.min(chartBottom - badgeH + 6, c.y - badgeH / 2));

      ctx.fillStyle = pass ? '#86cf87' : '#f48c95';
      drawRoundedRect(ctx, bx, by, badgeW, badgeH, 7);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 11px Inter, system-ui, -apple-system, sans-serif';
      ctx.fillText(c.p.shortLabel, bx + badgeW / 2, by + 13);
      ctx.font = '800 12px Inter, system-ui, -apple-system, sans-serif';
      ctx.fillText(opts.formatValue(c.val), bx + badgeW / 2, by + 27);
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  };

  drawPanel({
    index: 0,
    title: 'HOURLY CSAT',
    subtitle: 'Running team CSAT from timestamped survey results • Target 4.95',
    minVal: 4.5,
    maxVal: 5.05,
    targetVal: 4.95,
    ticks: [5.0, 4.75, 4.5],
    formatTick: v => v.toFixed(2),
    formatValue: v => v.toFixed(3),
    getVal: p => (p.csat > 0 ? p.csat : null)
  });

  drawPanel({
    index: 1,
    title: 'HOURLY FCR %',
    subtitle: 'Running team FCR (Q1) from timestamped survey results • Target 87.0%',
    minVal: 0,
    maxVal: 105,
    targetVal: 87,
    ticks: [100, 75, 50, 25, 0],
    formatTick: v => `${v}%`,
    formatValue: v => `${v.toFixed(2)}%`,
    getVal: p => p.fcr
  });

  if (hasAgentRes) {
    drawPanel({
      index: 2,
      title: 'HOURLY VOICE AGENT RESOLUTION %',
      subtitle: 'Running share of Q1 + Q2 surveys • Target 95.0%',
      minVal: 0,
      maxVal: 105,
      targetVal: 95,
      ticks: [100, 75, 50, 25, 0],
      formatTick: v => `${v}%`,
      formatValue: v => `${v.toFixed(2)}%`,
      getVal: p => p.agentRes
    });
  }
}

export async function copyCanvasAsPng(canvas: HTMLCanvasElement): Promise<boolean> {
  return new Promise(resolve => {
    canvas.toBlob(async blob => {
      if (!blob) {
        resolve(false);
        return;
      }
      try {
        if (navigator.clipboard && 'ClipboardItem' in window) {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          resolve(true);
          return;
        }
      } catch {
        // Fallback below
      }
      resolve(false);
    }, 'image/png');
  });
}

export function downloadCanvasAsPng(canvas: HTMLCanvasElement, fileName: string): void {
  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
}

export function renderScorecardTableToCanvas(opts: {
  title: string;
  subtitle: string;
  headers: string[];
  rows: Array<{
    cells: string[];
    cellBg?: Array<string | undefined>;
    cellColor?: Array<string | undefined>;
    bold?: boolean;
  }>;
}): HTMLCanvasElement {
  const dpr = 2;
  const colWidths = opts.headers.map((h, i) => {
    if (i === 0) return 195;
    if (h.length > 12) return 105;
    if (h.length > 8) return 90;
    return 74;
  });
  const tableW = colWidths.reduce((s, w) => s + w, 0);
  const padX = 24;
  const width = tableW + padX * 2;
  const headerH = 68;
  const tableHeadH = 44;
  const rowH = 34;
  const height = headerH + tableHeadH + opts.rows.length * rowH + 28;

  const canvas = document.createElement('canvas');
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(dpr, dpr);

  // White card bg
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Title
  ctx.fillStyle = '#142541';
  ctx.font = '800 20px Inter, system-ui, -apple-system, sans-serif';
  ctx.fillText(opts.title, padX, 32);
  ctx.fillStyle = '#495d77';
  ctx.font = '500 12px Inter, system-ui, -apple-system, sans-serif';
  ctx.fillText(opts.subtitle, padX, 52);

  // Dark Navy Table Header
  let y = headerH;
  ctx.fillStyle = '#143668';
  ctx.fillRect(padX, y, tableW, tableHeadH);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 11px Inter, system-ui, -apple-system, sans-serif';
  ctx.textBaseline = 'middle';
  let x = padX;
  opts.headers.forEach((h, i) => {
    ctx.textAlign = i === 0 ? 'left' : 'center';
    ctx.fillText(h.toUpperCase(), i === 0 ? x + 12 : x + colWidths[i] / 2, y + tableHeadH / 2);
    x += colWidths[i];
  });

  y += tableHeadH;
  opts.rows.forEach((r, rIdx) => {
    const isTotal = Boolean(r.bold);
    ctx.fillStyle = isTotal ? '#eef3fa' : rIdx % 2 === 1 ? '#f8fbff' : '#ffffff';
    ctx.fillRect(padX, y, tableW, rowH);

    let cx = padX;
    r.cells.forEach((val, cIdx) => {
      const bg = r.cellBg?.[cIdx];
      if (bg) {
        ctx.fillStyle = bg;
        ctx.fillRect(cx, y, colWidths[cIdx], rowH);
      }
      ctx.fillStyle = r.cellColor?.[cIdx] || (isTotal ? '#142541' : '#17243a');
      ctx.font = `${isTotal || cIdx === 0 ? '700' : '600'} 12px Inter, system-ui, -apple-system, sans-serif`;
      ctx.textAlign = cIdx === 0 ? 'left' : 'center';
      ctx.fillText(val, cIdx === 0 ? cx + 12 : cx + colWidths[cIdx] / 2, y + rowH / 2);
      cx += colWidths[cIdx];
    });

    ctx.strokeStyle = isTotal ? '#94a3b8' : '#e2e8f0';
    ctx.lineWidth = isTotal ? 1.5 : 1;
    ctx.beginPath();
    ctx.moveTo(padX, y + rowH);
    ctx.lineTo(padX + tableW, y + rowH);
    ctx.stroke();

    y += rowH;
  });

  return canvas;
}

export function downloadAgentPerformanceTemplateCsv(): void {
  const headers = [
    'Agent Name',
    'Calls',
    'Leads',
    'Sales',
    'Take Rate Surveys',
    'Knowledge',
    'Courteous',
    'Q1',
    'Q2',
    'Q3',
    'Q4'
  ];
  const lines = [
    headers.join(','),
    ...SME_TEAM_ROSTER.map(a => `${a.name},0,0,0,0,5.000,5.000,0,0,0,0`)
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'bengals-today-performance-template.csv';
  link.click();
  URL.revokeObjectURL(url);
}
