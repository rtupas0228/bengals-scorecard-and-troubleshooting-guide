import { AgentProfile, LeaderCsvFileRecord } from '../types';
import {
  extractScorecardAgentRows,
  ParsedCsatSurveyRow,
  ParsedScorecardAgentRow
} from './bengalsMetricsStore';
import { getCanonicalAgentKey } from './agentDirectory';
import {
  AgentResPhaseIn,
  evaluateAgentQualifiers,
  formatTenureBadge,
  getAgentAhtScore,
  getAgentEocScore,
  getAgentP2PScore,
  getAgentPlanConfig,
  getAgentTransferScore,
  getAgentVoiceResScore,
  getTenurePlanFromDays
} from './deamScoringRules';

export type TrendGranularity = 'daily' | 'weekly';
export type RecognitionTimeframe = 'mtd' | 'weekly' | 'daily';

export interface WeekBucketMeta {
  weekKey: string; // YYYY-MM-DD of Monday
  label: string;   // e.g. "Dec 21 – Dec 27"
  shortLabel: string; // e.g. "Wk Dec 21"
  dates: string[];
}

export interface CsatTrendPoint {
  periodKey: string;
  label: string;
  shortLabel: string;
  surveys: number;
  q1KnowAvg: number | null;
  q2CourtAvg: number | null;
  csat: number | null;
  fcrPct: number | null;
  agentResPct: number | null;
  totalFcr: number;
  // Optional team benchmark overlay when viewing an individual agent
  teamCsat?: number | null;
  teamFcrPct?: number | null;
  teamAgentResPct?: number | null;
}

export interface AgentTrajectoryRow {
  agentName: string;
  teamLead: string;
  surveys: number;
  earlySurveys: number;
  recentSurveys: number;
  earlyCsat: number | null;
  recentCsat: number | null;
  csatDelta: number | null;
  earlyFcrPct: number | null;
  recentFcrPct: number | null;
  fcrDelta: number | null;
  overallCsat: number | null;
  overallFcrPct: number | null;
  overallAgentResPct: number | null;
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatShortDateLabel(dateKey: string): string {
  const m = dateKey.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return dateKey;
  const monthIdx = Math.max(0, Math.min(11, Number(m[2]) - 1));
  const day = Number(m[3]);
  return `${MONTH_SHORT[monthIdx]} ${day}`;
}

/**
 * Returns the Monday dateKey (YYYY-MM-DD) for a given YYYY-MM-DD date string using UTC
 * so timezone offsets never shift survey dates across days.
 */
export function getWeekStartKey(dateKey: string): string {
  const m = dateKey.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return 'unknown';
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (Number.isNaN(dt.getTime())) return 'unknown';
  const day = dt.getUTCDay(); // 0=Sun, 1=Mon, ...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  dt.setUTCDate(dt.getUTCDate() + diffToMonday);
  const y = dt.getUTCFullYear();
  const mo = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${mo}-${d}`;
}

export function getWeekEndKey(weekStartKey: string): string {
  const m = weekStartKey.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return weekStartKey;
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  dt.setUTCDate(dt.getUTCDate() + 6);
  const y = dt.getUTCFullYear();
  const mo = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${mo}-${d}`;
}

export function getAvailableWeekBuckets(dates: string[]): WeekBucketMeta[] {
  const map = new Map<string, Set<string>>();
  for (const d of dates) {
    if (!d || d === 'unknown') continue;
    const wk = getWeekStartKey(d);
    if (wk === 'unknown') continue;
    if (!map.has(wk)) map.set(wk, new Set());
    map.get(wk)!.add(d);
  }

  return Array.from(map.entries())
    .sort((a, b) => b[0].localeCompare(a[0])) // newest week first
    .map(([weekKey, dateSet]) => {
      const sortedDates = Array.from(dateSet).sort();
      const endKey = getWeekEndKey(weekKey);
      return {
        weekKey,
        label: `${formatShortDateLabel(weekKey)} – ${formatShortDateLabel(endKey)}`,
        shortLabel: `Wk ${formatShortDateLabel(weekKey)}`,
        dates: sortedDates
      };
    });
}

function aggregateRows(rows: ParsedCsatSurveyRow[]): {
  surveys: number;
  q1KnowAvg: number | null;
  q2CourtAvg: number | null;
  csat: number | null;
  fcrPct: number | null;
  agentResPct: number | null;
  totalFcr: number;
} {
  let q1Sum = 0;
  let q1Cnt = 0;
  let q2Sum = 0;
  let q2Cnt = 0;
  let fcr1 = 0;
  let fcr2 = 0;
  let fcr3 = 0;
  let fcr4 = 0;

  for (const r of rows) {
    if (r.q1Knowledge !== null) {
      q1Sum += r.q1Knowledge;
      q1Cnt++;
    }
    if (r.q2Courtesy !== null) {
      q2Sum += r.q2Courtesy;
      q2Cnt++;
    }
    if (r.fcrBucket === 'Q1') fcr1++;
    else if (r.fcrBucket === 'Q2') fcr2++;
    else if (r.fcrBucket === 'Q3') fcr3++;
    else if (r.fcrBucket === 'Q4') fcr4++;
  }

  const q1KnowAvg = q1Cnt > 0 ? Number((q1Sum / q1Cnt).toFixed(3)) : null;
  const q2CourtAvg = q2Cnt > 0 ? Number((q2Sum / q2Cnt).toFixed(3)) : null;
  const csat =
    q1KnowAvg !== null && q2CourtAvg !== null
      ? Number(((q1KnowAvg + q2CourtAvg) / 2).toFixed(3))
      : q1KnowAvg ?? q2CourtAvg;

  const totalFcr = fcr1 + fcr2 + fcr3 + fcr4;
  const fcrPct = totalFcr > 0 ? Number(((fcr1 / totalFcr) * 100).toFixed(2)) : null;
  const agentResPct = totalFcr > 0 ? Number((((fcr1 + fcr2) / totalFcr) * 100).toFixed(2)) : null;

  return {
    surveys: rows.length,
    q1KnowAvg,
    q2CourtAvg,
    csat,
    fcrPct,
    agentResPct,
    totalFcr
  };
}

/**
 * Builds chronological Daily or Weekly trend points from CSAT Detail rows.
 * When `agentName` is provided (not 'ALL'), overlays the Team average for the same periods.
 */
export function buildCsatTrendSeries(
  rows: ParsedCsatSurveyRow[],
  options: {
    teamLead: string;
    agentName: string;
    granularity: TrendGranularity;
  }
): CsatTrendPoint[] {
  const { teamLead, agentName, granularity } = options;

  const teamFiltered = rows.filter(r => {
    if (!r.dateKey || r.dateKey === 'unknown') return false;
    if (teamLead !== 'ALL' && r.teamLead.toLowerCase() !== teamLead.toLowerCase()) return false;
    return true;
  });

  const teamBuckets = new Map<string, ParsedCsatSurveyRow[]>();
  const agentBuckets = new Map<string, ParsedCsatSurveyRow[]>();
  const targetAgentKey = agentName !== 'ALL' ? getCanonicalAgentKey(agentName) : null;

  for (const r of teamFiltered) {
    const bucketKey = granularity === 'weekly' ? getWeekStartKey(r.dateKey) : r.dateKey;
    if (bucketKey === 'unknown') continue;

    if (!teamBuckets.has(bucketKey)) teamBuckets.set(bucketKey, []);
    teamBuckets.get(bucketKey)!.push(r);

    if (targetAgentKey && getCanonicalAgentKey(r.agentName) === targetAgentKey) {
      if (!agentBuckets.has(bucketKey)) agentBuckets.set(bucketKey, []);
      agentBuckets.get(bucketKey)!.push(r);
    }
  }

  const periodKeys = Array.from(teamBuckets.keys()).sort((a, b) => a.localeCompare(b));

  return periodKeys.map(periodKey => {
    const label =
      granularity === 'weekly'
        ? `${formatShortDateLabel(periodKey)} – ${formatShortDateLabel(getWeekEndKey(periodKey))}`
        : formatShortDateLabel(periodKey);
    const shortLabel =
      granularity === 'weekly' ? `Wk ${formatShortDateLabel(periodKey)}` : formatShortDateLabel(periodKey);

    const teamAgg = aggregateRows(teamBuckets.get(periodKey) || []);

    if (!targetAgentKey) {
      return {
        periodKey,
        label,
        shortLabel,
        ...teamAgg
      };
    }

    const agentRows = agentBuckets.get(periodKey) || [];
    const agentAgg = aggregateRows(agentRows);

    return {
      periodKey,
      label,
      shortLabel,
      ...agentAgg,
      teamCsat: teamAgg.csat,
      teamFcrPct: teamAgg.fcrPct,
      teamAgentResPct: teamAgg.agentResPct
    };
  });
}

/**
 * Computes Early-Period vs Recent-Period momentum for every agent under the selected team.
 */
export function buildAgentTrajectories(
  rows: ParsedCsatSurveyRow[],
  teamLead: string
): { rows: AgentTrajectoryRow[]; splitLabel: string } {
  const teamFiltered = rows.filter(r => {
    if (!r.dateKey || r.dateKey === 'unknown') return false;
    if (teamLead !== 'ALL' && r.teamLead.toLowerCase() !== teamLead.toLowerCase()) return false;
    return true;
  });

  const uniqueDates = Array.from(new Set(teamFiltered.map(r => r.dateKey))).sort();
  if (uniqueDates.length === 0) {
    return { rows: [], splitLabel: '' };
  }

  const splitIdx = Math.max(1, Math.floor(uniqueDates.length / 2));
  const splitDate = uniqueDates[splitIdx] || uniqueDates[uniqueDates.length - 1];
  const splitLabel = `Early (${formatShortDateLabel(uniqueDates[0])}–${formatShortDateLabel(
    uniqueDates[splitIdx - 1]
  )}) vs Recent (${formatShortDateLabel(splitDate)}–${formatShortDateLabel(
    uniqueDates[uniqueDates.length - 1]
  )})`;

  const byAgent = new Map<
    string,
    { agentName: string; teamLead: string; all: ParsedCsatSurveyRow[]; early: ParsedCsatSurveyRow[]; recent: ParsedCsatSurveyRow[] }
  >();

  for (const r of teamFiltered) {
    if (!r.agentName || r.agentName === 'Unassigned') continue;
    const key = getCanonicalAgentKey(r.agentName);
    let entry = byAgent.get(key);
    if (!entry) {
      entry = { agentName: r.agentName, teamLead: r.teamLead, all: [], early: [], recent: [] };
      byAgent.set(key, entry);
    }
    entry.all.push(r);
    if (r.dateKey < splitDate) entry.early.push(r);
    else entry.recent.push(r);
  }

  const result: AgentTrajectoryRow[] = Array.from(byAgent.values())
    .map(entry => {
      const overall = aggregateRows(entry.all);
      const early = aggregateRows(entry.early);
      const recent = aggregateRows(entry.recent);
      const csatDelta =
        early.csat !== null && recent.csat !== null
          ? Number((recent.csat - early.csat).toFixed(3))
          : null;
      const fcrDelta =
        early.fcrPct !== null && recent.fcrPct !== null
          ? Number((recent.fcrPct - early.fcrPct).toFixed(1))
          : null;

      return {
        agentName: entry.agentName,
        teamLead: entry.teamLead,
        surveys: overall.surveys,
        earlySurveys: early.surveys,
        recentSurveys: recent.surveys,
        earlyCsat: early.csat,
        recentCsat: recent.csat,
        csatDelta,
        earlyFcrPct: early.fcrPct,
        recentFcrPct: recent.fcrPct,
        fcrDelta,
        overallCsat: overall.csat,
        overallFcrPct: overall.fcrPct,
        overallAgentResPct: overall.agentResPct
      };
    })
    .sort((a, b) => (b.overallCsat ?? 0) - (a.overallCsat ?? 0) || b.surveys - a.surveys);

  return { rows: result, splitLabel };
}

// ---------------- Top Agents Recognition (Top 3 across 7 Metrics) ----------------

export type RecognitionCategoryId =
  | 'csat'
  | 'fcr'
  | 'aht'
  | 'kpi'
  | 'sales'
  | 'acq'
  | 'renewal';

export interface RankedAgentEntry {
  rank: number;
  agentName: string;
  teamLead: string;
  tenureLabel: string;
  value: number;
  formattedValue: string;
  secondaryDetail: string;
  qualifierBadge?: 'KPI Pass' | 'Sales Pass' | 'Building';
}

export interface RecognitionCategoryBoard {
  id: RecognitionCategoryId;
  title: string;
  subtitle: string;
  unitLabel: string;
  sourceNote: string;
  top3: RankedAgentEntry[];
  allRanked: RankedAgentEntry[];
}

export function computeAgentCompositeKpiScore(
  agent: AgentProfile,
  phaseIn: AgentResPhaseIn = 'dec_26'
): { score: number; kpiQualified: boolean; salesQualified: boolean; planLabel: string } {
  const plan = getTenurePlanFromDays(agent.tenureDays ?? 365);
  const cfg = getAgentPlanConfig(plan, phaseIn);

  const eoc = getAgentEocScore(agent.voiceCsat, plan).score;
  const aht = getAgentAhtScore(agent.voiceAnsweredAht || agent.aht, plan).score;
  const res = getAgentVoiceResScore(agent.voiceAgentResolution, plan).score;
  const p2p = getAgentP2PScore(agent.payToPerformance).score;
  const xfer = getAgentTransferScore(agent.transferPercent).score;
  const absent = agent.absentCount === 0 ? 100 : agent.absentCount === 1 ? 75 : agent.absentCount === 2 ? 50 : 0;
  const late = agent.lateCount === 0 ? 100 : agent.lateCount === 1 ? 75 : agent.lateCount === 2 ? 50 : 0;

  const composite =
    cfg.weights.csat * eoc +
    cfg.weights.aht * aht +
    cfg.weights.resolution * res +
    cfg.weights.p2p * p2p +
    cfg.weights.transfer * xfer +
    cfg.weights.absent * absent +
    cfg.weights.late * late;

  const acqPerCall =
    agent.acqPerCall ??
    (agent.callsAnswered > 0 ? agent.salesAcq / agent.callsAnswered : 0);

  const q = evaluateAgentQualifiers({
    plan,
    phaseIn,
    surveyTakeRate: agent.takeRate,
    acqPerCall,
    agentResolution: agent.voiceAgentResolution,
    xfer2Survey: agent.transferToSurveyPercent
  });

  return {
    score: Number(composite.toFixed(1)),
    kpiQualified: q.kpiBonusQualified,
    salesQualified: q.salesCommissionQualified,
    planLabel: formatTenureBadge(agent.tenureDays ?? 365)
  };
}

function formatAhtDuration(sec: number): string {
  const rounded = Math.round(sec);
  const m = Math.floor(rounded / 60);
  const s = rounded % 60;
  return `${m}:${String(s).padStart(2, '0')} (${rounded}s)`;
}

function buildScorecardAgentProfilesForPeriod(
  baseAgents: AgentProfile[],
  periodFile: LeaderCsvFileRecord | null
): { agents: AgentProfile[]; usedUploadedPeriodFile: boolean; fileName: string | null } {
  if (!periodFile) {
    return { agents: baseAgents, usedUploadedPeriodFile: false, fileName: null };
  }

  const rows = extractScorecardAgentRows(periodFile);
  if (rows.length === 0) {
    return { agents: baseAgents, usedUploadedPeriodFile: false, fileName: null };
  }

  const baseMap = new Map<string, AgentProfile>();
  for (const a of baseAgents) {
    baseMap.set(getCanonicalAgentKey(a.name), a);
  }

  const mapped: AgentProfile[] = rows.map((sc: ParsedScorecardAgentRow, idx: number) => {
    const existing = baseMap.get(getCanonicalAgentKey(sc.agentName));
    const calls = sc.callsAnswered ?? existing?.callsAnswered ?? 0;
    const acq = sc.salesAcq ?? existing?.salesAcq ?? 0;
    const ren = sc.salesRen ?? existing?.salesRen ?? 0;
    const bookings = sc.bookings ?? (acq + ren);
    const acqPerCall = sc.acqPerCall ?? (calls > 0 ? Number((acq / calls).toFixed(2)) : 0);

    return {
      ...(existing || {
        id: `sc-${idx}`,
        name: sc.agentName,
        callsAnswered: 0,
        aht: 0,
        voiceAnsweredAht: 0,
        voiceAnswered: 0,
        fcrResolved: 0,
        fcrTotal: 0,
        voiceFcr: 0,
        voiceAgentResolution: 0,
        csatPoints: 0,
        csatCount: 0,
        voiceCsat: 0,
        pegaCasesCount: 0,
        q1Knowledge: 0,
        q2Courtesy: 0,
        takeRate: 0,
        takeRateConverted: 0,
        takeRateTotal: 0,
        payToPerformance: 0,
        transferPercent: 0,
        transferToSurveyPercent: 0,
        salesAcq: 0,
        salesAcqRunning: 0,
        salesAcqNeeded: 0,
        salesRen: 0,
        salesRenRunning: 0,
        salesRenNeeded: 0,
        leads: 0,
        leadCountRunning: 0,
        leadTarget: 0,
        surveysNeededMtd: 0,
        surveysNeededForVRR: 0,
        surveysNeededForFCR: 0,
        absentCount: 0,
        lateCount: 0
      }),
      name: existing?.name || sc.agentName,
      tenureDays: sc.tenureDays ?? existing?.tenureDays ?? 365,
      callsAnswered: calls,
      voiceAnswered: calls,
      aht: sc.aht ?? existing?.aht ?? 0,
      voiceAnsweredAht: sc.aht ?? existing?.voiceAnsweredAht ?? 0,
      voiceCsat: sc.csat ?? existing?.voiceCsat ?? 0,
      voiceFcr: sc.fcrPct ?? existing?.voiceFcr ?? 0,
      fcrResolved: sc.fcrPct ?? existing?.fcrResolved ?? 0,
      voiceAgentResolution: sc.agentResPct ?? existing?.voiceAgentResolution ?? 0,
      payToPerformance: sc.p2pPct ?? existing?.payToPerformance ?? 0,
      transferPercent: sc.transferPct ?? existing?.transferPercent ?? 0,
      transferToSurveyPercent: sc.transferToSurveyPct ?? existing?.transferToSurveyPercent ?? 0,
      takeRate: sc.takeRatePct ?? existing?.takeRate ?? 0,
      salesAcq: acq,
      acqPerCall,
      salesRen: ren,
      bookings
    };
  });

  return {
    agents: mapped,
    usedUploadedPeriodFile: true,
    fileName: periodFile.fileName
  };
}

export function buildRecognitionLeaderboards(params: {
  timeframe: RecognitionTimeframe;
  selectedDate: string;
  selectedWeekKey: string;
  teamLead: string;
  csatRows: ParsedCsatSurveyRow[];
  mergedAgents: AgentProfile[];
  uploadedFiles: LeaderCsvFileRecord[];
  phaseIn?: AgentResPhaseIn;
  minSurveysForCsatFcr?: number;
}): RecognitionCategoryBoard[] {
  const {
    timeframe,
    selectedDate,
    selectedWeekKey,
    teamLead,
    csatRows,
    mergedAgents,
    uploadedFiles,
    phaseIn = 'dec_26',
    minSurveysForCsatFcr = 1
  } = params;

  // Lookup agent tenure by canonical name
  const tenureLookup = new Map<string, number>();
  for (const a of mergedAgents) {
    if (a.tenureDays !== undefined) {
      tenureLookup.set(getCanonicalAgentKey(a.name), a.tenureDays);
    }
  }

  // 1. Filter CSAT Detail rows by timeframe + team lead
  const filteredCsatRows = csatRows.filter(r => {
    if (!r.agentName || r.agentName === 'Unassigned') return false;
    if (teamLead !== 'ALL' && r.teamLead.toLowerCase() !== teamLead.toLowerCase()) return false;
    if (timeframe === 'daily' && selectedDate && r.dateKey !== selectedDate) return false;
    if (timeframe === 'weekly' && selectedWeekKey && getWeekStartKey(r.dateKey) !== selectedWeekKey) {
      return false;
    }
    return true;
  });

  // Group CSAT rows by agent
  const csatByAgent = new Map<string, { agentName: string; teamLead: string; rows: ParsedCsatSurveyRow[] }>();
  for (const r of filteredCsatRows) {
    const key = getCanonicalAgentKey(r.agentName);
    let entry = csatByAgent.get(key);
    if (!entry) {
      entry = { agentName: r.agentName, teamLead: r.teamLead, rows: [] };
      csatByAgent.set(key, entry);
    }
    entry.rows.push(r);
  }

  const csatPeriodLabel =
    timeframe === 'daily'
      ? selectedDate
        ? `Daily CSAT Detail (${formatShortDateLabel(selectedDate)})`
        : 'Daily CSAT Detail'
      : timeframe === 'weekly'
      ? selectedWeekKey
        ? `Weekly CSAT Detail (${formatShortDateLabel(selectedWeekKey)} – ${formatShortDateLabel(
            getWeekEndKey(selectedWeekKey)
          )})`
        : 'Weekly CSAT Detail'
      : 'MTD CSAT Detail';

  // Build CSAT & FCR agent list from CSAT Detail
  const csatAggList = Array.from(csatByAgent.values()).map(entry => {
    const agg = aggregateRows(entry.rows);
    const tenureDays = tenureLookup.get(getCanonicalAgentKey(entry.agentName));
    return {
      agentName: entry.agentName,
      teamLead: entry.teamLead,
      tenureLabel: tenureDays !== undefined ? formatTenureBadge(tenureDays) : entry.teamLead,
      ...agg
    };
  });

  // Effective minimum survey threshold (relax automatically if Daily has low volume)
  const effectiveMinSurveys =
    timeframe === 'mtd' ? Math.max(minSurveysForCsatFcr, 3) : Math.max(1, minSurveysForCsatFcr);

  const csatRanked: RankedAgentEntry[] = csatAggList
    .filter(a => a.csat !== null && a.surveys >= effectiveMinSurveys)
    .sort((a, b) => (b.csat ?? 0) - (a.csat ?? 0) || b.surveys - a.surveys || a.agentName.localeCompare(b.agentName))
    .map((a, idx) => ({
      rank: idx + 1,
      agentName: a.agentName,
      teamLead: a.teamLead,
      tenureLabel: a.tenureLabel,
      value: a.csat ?? 0,
      formattedValue: (a.csat ?? 0).toFixed(2),
      secondaryDetail: `${a.surveys} survey${a.surveys === 1 ? '' : 's'} · Exact ${(a.csat ?? 0).toFixed(3)}`
    }));

  const fcrRanked: RankedAgentEntry[] = csatAggList
    .filter(a => a.fcrPct !== null && a.totalFcr >= effectiveMinSurveys)
    .sort(
      (a, b) =>
        (b.fcrPct ?? 0) - (a.fcrPct ?? 0) ||
        b.totalFcr - a.totalFcr ||
        (b.agentResPct ?? 0) - (a.agentResPct ?? 0) ||
        a.agentName.localeCompare(b.agentName)
    )
    .map((a, idx) => ({
      rank: idx + 1,
      agentName: a.agentName,
      teamLead: a.teamLead,
      tenureLabel: a.tenureLabel,
      value: a.fcrPct ?? 0,
      formattedValue: `${(a.fcrPct ?? 0).toFixed(1)}%`,
      secondaryDetail: `${a.totalFcr} FCR return${a.totalFcr === 1 ? '' : 's'} · Res ${(
        a.agentResPct ?? 0
      ).toFixed(1)}%`
    }));

  // 2. Pick matching Scorecard CSV for AHT, KPI, Sales (Bookings), ACQ, Renewal
  const matchingScorecardFile =
    timeframe === 'daily'
      ? uploadedFiles.find(f => f.category === 'yesterday' || f.category === 'dod') || null
      : timeframe === 'weekly'
      ? uploadedFiles.find(f => f.category === 'wow') || null
      : uploadedFiles.find(f => f.category === 'mtd') || null;

  const { agents: scAgents, usedUploadedPeriodFile, fileName: scFileName } =
    buildScorecardAgentProfilesForPeriod(mergedAgents, matchingScorecardFile);

  const activeScAgents = scAgents.filter(a => (a.callsAnswered || 0) > 0);
  const scSourceNote = usedUploadedPeriodFile
    ? `From uploaded ${timeframe.toUpperCase()} scorecard (${scFileName})`
    : timeframe === 'mtd'
    ? 'From active MTD Scorecard (Dec 01–29)'
    : `Latest MTD Scorecard shown · Upload a ${
        timeframe === 'daily' ? 'Yesterday / Day-on-Day' : 'WoW / Weekly'
      } Scorecard CSV for period-specific data`;

  // AHT (lowest seconds is best!)
  const ahtRanked: RankedAgentEntry[] = activeScAgents
    .filter(a => (a.voiceAnsweredAht || a.aht) > 0)
    .sort((a, b) => (a.voiceAnsweredAht || a.aht) - (b.voiceAnsweredAht || b.aht))
    .map((a, idx) => {
      const ahtSec = a.voiceAnsweredAht || a.aht;
      return {
        rank: idx + 1,
        agentName: a.name,
        teamLead: 'Rinalyn Tupas',
        tenureLabel: formatTenureBadge(a.tenureDays ?? 365),
        value: ahtSec,
        formattedValue: `${Math.round(ahtSec)}s`,
        secondaryDetail: `${formatAhtDuration(ahtSec)} · ${a.callsAnswered} calls`
      };
    });

  // KPI Score (tenure-aligned DEAM composite score %)
  const kpiRanked: RankedAgentEntry[] = activeScAgents
    .map(a => ({
      agent: a,
      kpi: computeAgentCompositeKpiScore(a, phaseIn)
    }))
    .sort(
      (a, b) =>
        b.kpi.score - a.kpi.score ||
        (b.kpi.kpiQualified ? 1 : 0) - (a.kpi.kpiQualified ? 1 : 0) ||
        b.agent.voiceCsat - a.agent.voiceCsat
    )
    .map(({ agent, kpi }, idx) => ({
      rank: idx + 1,
      agentName: agent.name,
      teamLead: 'Rinalyn Tupas',
      tenureLabel: kpi.planLabel,
      value: kpi.score,
      formattedValue: `${kpi.score.toFixed(1)}%`,
      secondaryDetail: `CSAT ${agent.voiceCsat.toFixed(2)} · Res ${agent.voiceAgentResolution.toFixed(
        1
      )}% · ${kpi.kpiQualified ? 'KPI Qual Pass' : 'KPI Qual Miss'}`,
      qualifierBadge: kpi.kpiQualified ? 'KPI Pass' : 'Building'
    }));

  // Sales (Total Post-Recoup Bookings)
  const salesRanked: RankedAgentEntry[] = activeScAgents
    .map(a => {
      const bookings = a.bookings ?? (a.salesAcq || 0) + (a.salesRen || 0);
      const perCall = a.callsAnswered > 0 ? bookings / a.callsAnswered : 0;
      return { agent: a, bookings, perCall };
    })
    .sort((a, b) => b.bookings - a.bookings)
    .map(({ agent, bookings, perCall }, idx) => ({
      rank: idx + 1,
      agentName: agent.name,
      teamLead: 'Rinalyn Tupas',
      tenureLabel: formatTenureBadge(agent.tenureDays ?? 365),
      value: bookings,
      formattedValue: `$${Math.round(bookings).toLocaleString()}`,
      secondaryDetail: `$${perCall.toFixed(2)}/call · ACQ $${Math.round(
        agent.salesAcq
      ).toLocaleString()} + REN $${Math.round(agent.salesRen).toLocaleString()}`
    }));

  // ACQ (Post-Recoup ACQ + Cross)
  const acqRanked: RankedAgentEntry[] = activeScAgents
    .map(a => {
      const acq = a.salesAcq || 0;
      const acqPerCall = a.acqPerCall ?? (a.callsAnswered > 0 ? acq / a.callsAnswered : 0);
      return { agent: a, acq, acqPerCall };
    })
    .sort((a, b) => b.acq - a.acq || b.acqPerCall - a.acqPerCall)
    .map(({ agent, acq, acqPerCall }, idx) => ({
      rank: idx + 1,
      agentName: agent.name,
      teamLead: 'Rinalyn Tupas',
      tenureLabel: formatTenureBadge(agent.tenureDays ?? 365),
      value: acq,
      formattedValue: `$${Math.round(acq).toLocaleString()}`,
      secondaryDetail: `$${acqPerCall.toFixed(2)}/call · ${agent.callsAnswered} calls`
    }));

  // Renewal (Post-Recoup REN)
  const renewalRanked: RankedAgentEntry[] = activeScAgents
    .map(a => {
      const ren = a.salesRen || 0;
      const renPerCall = a.callsAnswered > 0 ? ren / a.callsAnswered : 0;
      return { agent: a, ren, renPerCall };
    })
    .sort((a, b) => b.ren - a.ren)
    .map(({ agent, ren, renPerCall }, idx) => ({
      rank: idx + 1,
      agentName: agent.name,
      teamLead: 'Rinalyn Tupas',
      tenureLabel: formatTenureBadge(agent.tenureDays ?? 365),
      value: ren,
      formattedValue: `$${Math.round(ren).toLocaleString()}`,
      secondaryDetail: `$${renPerCall.toFixed(2)}/call · ${agent.callsAnswered} calls`
    }));

  return [
    {
      id: 'csat',
      title: 'Top 3 CSAT',
      subtitle: 'Highest Combined Voice CSAT (Knowledge + Courtesy)',
      unitLabel: 'Score',
      sourceNote: csatPeriodLabel,
      top3: csatRanked.slice(0, 3),
      allRanked: csatRanked
    },
    {
      id: 'fcr',
      title: 'Top 3 FCR',
      subtitle: 'Highest First Call Resolution % (Q1 / FCR Returns)',
      unitLabel: 'FCR %',
      sourceNote: csatPeriodLabel,
      top3: fcrRanked.slice(0, 3),
      allRanked: fcrRanked
    },
    {
      id: 'aht',
      title: 'Top 3 AHT',
      subtitle: 'Fastest Average Handle Time (Lowest Seconds)',
      unitLabel: 'Seconds',
      sourceNote: scSourceNote,
      top3: ahtRanked.slice(0, 3),
      allRanked: ahtRanked
    },
    {
      id: 'kpi',
      title: 'Top 3 Overall KPI',
      subtitle: 'Highest Tenure-Aligned DEAM Composite KPI Score',
      unitLabel: 'KPI %',
      sourceNote: scSourceNote,
      top3: kpiRanked.slice(0, 3),
      allRanked: kpiRanked
    },
    {
      id: 'sales',
      title: 'Top 3 Total Sales',
      subtitle: 'Highest Post-Recoup Total Bookings (ACQ + REN)',
      unitLabel: 'Bookings',
      sourceNote: scSourceNote,
      top3: salesRanked.slice(0, 3),
      allRanked: salesRanked
    },
    {
      id: 'acq',
      title: 'Top 3 ACQ + Cross',
      subtitle: 'Highest Post-Recoup Acquisition & Cross-Sell Revenue',
      unitLabel: 'ACQ $',
      sourceNote: scSourceNote,
      top3: acqRanked.slice(0, 3),
      allRanked: acqRanked
    },
    {
      id: 'renewal',
      title: 'Top 3 Renewal',
      subtitle: 'Highest Post-Recoup Renewal (REN) Revenue',
      unitLabel: 'REN $',
      sourceNote: scSourceNote,
      top3: renewalRanked.slice(0, 3),
      allRanked: renewalRanked
    }
  ];
}

export function formatRecognitionShoutoutText(
  boards: RecognitionCategoryBoard[],
  timeframeLabel: string,
  teamLabel: string
): string {
  const lines: string[] = [
    `BENGALS TOP AGENTS RECOGNITION — ${timeframeLabel} (${teamLabel})`,
    '============================================================'
  ];

  for (const board of boards) {
    lines.push('');
    lines.push(`${board.title.toUpperCase()} (${board.sourceNote})`);
    if (board.top3.length === 0) {
      lines.push('  No qualifying records for this period.');
      continue;
    }
    board.top3.forEach(entry => {
      const medal = entry.rank === 1 ? '#1' : entry.rank === 2 ? '#2' : '#3';
      lines.push(`  ${medal} ${entry.agentName} — ${entry.formattedValue} (${entry.secondaryDetail})`);
    });
  }

  return lines.join('\n');
}
