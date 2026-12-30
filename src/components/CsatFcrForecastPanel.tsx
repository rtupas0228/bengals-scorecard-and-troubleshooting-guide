import React, { useMemo, useState } from 'react';
import { LeaderCsvFileRecord } from '../types';
import {
  analyzeCsatDetailCsv,
  computeNeededCsatSurveys,
  computeNeededFcrSurveys,
  computeNeededTakeRateSurveys,
  CsatDetailColumnMap
} from '../utils/csatDetailForecast';
import { renderLeaderTableToPngBlob } from '../utils/leaderTableImage';
import {
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  SlidersHorizontal,
  Calendar,
  Users,
  Copy,
  Check,
  Camera,
  ImageDown,
  Target,
  Sparkles,
  Table2
} from 'lucide-react';

interface Props {
  file: LeaderCsvFileRecord;
  headers: string[];
  rows: string[][];
  vaultFiles: LeaderCsvFileRecord[];
  onShowToast: (msg: string) => void;
  onOpenShareImageModal?: (modal: {
    dataUrl: string;
    fileName: string;
    blob: Blob;
    renderedRows: number;
    totalRows: number;
    clipboardBlocked: boolean;
  }) => void;
}

export const CsatFcrForecastPanel: React.FC<Props> = ({
  file,
  headers,
  rows,
  vaultFiles,
  onShowToast,
  onOpenShareImageModal
}) => {
  // Targets (matching DEAM scorecard defaults, editable)
  const [csatTarget, setCsatTarget] = useState<number>(4.95);
  const [fcrTargetPct, setFcrTargetPct] = useState<number>(87.0);
  const [agentResTargetPct, setAgentResTargetPct] = useState<number>(90.0);
  const [takeRateTargetPct, setTakeRateTargetPct] = useState<number>(36.0);

  // Manual overrides
  const [manualTeamCalls, setManualTeamCalls] = useState<string>('');
  const [manualAgentCalls, setManualAgentCalls] = useState<Record<string, number>>({});
  const [showColumnMapper, setShowColumnMapper] = useState(false);
  const [colOverrides, setColOverrides] = useState<Partial<CsatDetailColumnMap>>({});

  // Summary Pivot vs Day-to-Day vs Agent Breakdown view
  const [subView, setSubView] = useState<'pivot_summary' | 'day_by_day' | 'agents'>('pivot_summary');
  const [agentFilter, setAgentFilter] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Month-end & What-if Forecast controls
  const [daysElapsedOverride, setDaysElapsedOverride] = useState<string>('');
  const [daysInMonthOverride, setDaysInMonthOverride] = useState<string>('');
  const [extraSurveysOverride, setExtraSurveysOverride] = useState<string>('');
  const [futureFcrAssumption, setFutureFcrAssumption] = useState<string>('');
  const [futureCsatAssumption, setFutureCsatAssumption] = useState<string>('5.00');

  const analysis = useMemo(() => {
    const parsedCalls = manualTeamCalls.trim() !== '' ? Math.max(0, Number(manualTeamCalls) || 0) : null;
    return analyzeCsatDetailCsv(
      headers,
      rows,
      { csatTarget, fcrTargetPct, agentResTargetPct, takeRateTargetPct },
      vaultFiles,
      parsedCalls,
      manualAgentCalls,
      colOverrides
    );
  }, [
    headers,
    rows,
    csatTarget,
    fcrTargetPct,
    agentResTargetPct,
    takeRateTargetPct,
    vaultFiles,
    manualTeamCalls,
    manualAgentCalls,
    colOverrides
  ]);

  // Month-end forecast calculations
  const daysElapsed = Math.max(
    1,
    daysElapsedOverride.trim() !== '' ? Number(daysElapsedOverride) || analysis.detectedDaysCount : analysis.detectedDaysCount
  );
  const daysInMonth = Math.max(
    daysElapsed,
    daysInMonthOverride.trim() !== '' ? Number(daysInMonthOverride) || analysis.detectedDaysInMonth : analysis.detectedDaysInMonth
  );
  const remainingDays = Math.max(0, daysInMonth - daysElapsed);

  const dailySurveyPace = analysis.totalSurveyRows / daysElapsed;
  const projectedExtraSurveys =
    extraSurveysOverride.trim() !== ''
      ? Math.max(0, Math.round(Number(extraSurveysOverride) || 0))
      : Math.round(dailySurveyPace * remainingDays);

  const defaultFutureFcr =
    analysis.recent3DayFcrPct !== null ? analysis.recent3DayFcrPct : analysis.mtdFcrPct;
  const assumedFutureFcrPct =
    futureFcrAssumption.trim() !== ''
      ? Math.min(100, Math.max(0, Number(futureFcrAssumption) || 0))
      : defaultFutureFcr;

  const assumedFutureCsat =
    futureCsatAssumption.trim() !== ''
      ? Math.min(5, Math.max(1, Number(futureCsatAssumption) || 5))
      : 5.0;

  const projectedEomTotalFcr = analysis.totalFcrCount + projectedExtraSurveys;
  const projectedEomQ1 = analysis.q1Count + (projectedExtraSurveys * (assumedFutureFcrPct / 100));
  const forecastedEomFcrPct =
    projectedEomTotalFcr > 0 ? (projectedEomQ1 / projectedEomTotalFcr) * 100 : 0;

  const projectedEomCsatCount = analysis.csatCount + projectedExtraSurveys;
  const projectedEomCsatSum = analysis.csatSum + projectedExtraSurveys * assumedFutureCsat;
  const forecastedEomCsat =
    projectedEomCsatCount > 0 ? projectedEomCsatSum / projectedEomCsatCount : 0;

  const dailyCallsPace = analysis.teamCallsAnswered > 0 ? analysis.teamCallsAnswered / daysElapsed : 0;
  const projectedEomCalls =
    analysis.teamCallsAnswered > 0
      ? Math.round(analysis.teamCallsAnswered + dailyCallsPace * remainingDays)
      : 0;
  const projectedEomSurveys = analysis.totalSurveyRows + projectedExtraSurveys;
  const forecastedEomTakeRatePct =
    projectedEomCalls > 0 ? (projectedEomSurveys / projectedEomCalls) * 100 : null;

  const eomTakeRateNeeded = computeNeededTakeRateSurveys(
    projectedEomSurveys,
    projectedEomCalls,
    takeRateTargetPct
  );
  const eomFcrNeeded = computeNeededFcrSurveys(
    Math.round(projectedEomQ1),
    projectedEomTotalFcr,
    fcrTargetPct
  );
  const eomCsatNeeded = computeNeededCsatSurveys(
    projectedEomCsatSum,
    projectedEomCsatCount,
    csatTarget
  );

  const filteredAgents = useMemo(() => {
    const q = agentFilter.toLowerCase().trim();
    if (!q) return analysis.agents;
    return analysis.agents.filter(a => a.agentName.toLowerCase().includes(q));
  }, [analysis.agents, agentFilter]);

  const filteredSummaryTotals = useMemo(() => {
    if (agentFilter.trim() === '') {
      return {
        surveys: analysis.totalSurveyRows,
        q1KnowAvg: analysis.q1KnowAvg,
        q2CourtAvg: analysis.q2CourtAvg,
        csatAvg: analysis.csatCount > 0 ? analysis.mtdCsatAvg : null,
        q4: analysis.q4Count,
        q3: analysis.q3Count,
        q2: analysis.q2Count,
        q1: analysis.q1Count,
        blankFcr: analysis.blankFcrCount,
        totalFcr: analysis.totalFcrCount,
        agentResPct: analysis.totalFcrCount > 0 ? analysis.mtdAgentResPct : null,
        fcrPct: analysis.totalFcrCount > 0 ? analysis.mtdFcrPct : null
      };
    }

    let surveys = 0;
    let q1 = 0;
    let q2 = 0;
    let q3 = 0;
    let q4 = 0;
    let blankFcr = 0;
    let knowWeighted = 0;
    let knowSurveys = 0;
    let courtWeighted = 0;
    let courtSurveys = 0;
    let csatWeighted = 0;
    let csatCount = 0;

    for (const a of filteredAgents) {
      surveys += a.surveys;
      q1 += a.q1;
      q2 += a.q2;
      q3 += a.q3;
      q4 += a.q4;
      blankFcr += a.blankFcr;
      if (a.q1KnowAvg !== null) {
        knowWeighted += a.q1KnowAvg * a.surveys;
        knowSurveys += a.surveys;
      }
      if (a.q2CourtAvg !== null) {
        courtWeighted += a.q2CourtAvg * a.surveys;
        courtSurveys += a.surveys;
      }
      if (a.csatAvg !== null && a.csatCount > 0) {
        csatWeighted += a.csatAvg * a.csatCount;
        csatCount += a.csatCount;
      }
    }

    const totalFcr = q1 + q2 + q3 + q4;
    return {
      surveys,
      q1KnowAvg: knowSurveys > 0 ? knowWeighted / knowSurveys : null,
      q2CourtAvg: courtSurveys > 0 ? courtWeighted / courtSurveys : null,
      csatAvg: csatCount > 0 ? csatWeighted / csatCount : null,
      q4,
      q3,
      q2,
      q1,
      blankFcr,
      totalFcr,
      agentResPct: totalFcr > 0 ? ((q1 + q2) / totalFcr) * 100 : null,
      fcrPct: totalFcr > 0 ? (q1 / totalFcr) * 100 : null
    };
  }, [agentFilter, analysis, filteredAgents]);

  const handleCopyTsv = (key: string, tsv: string, label: string) => {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(tsv).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
      onShowToast(`Copied ${label} to clipboard (Excel TSV).`);
    });
  };

  const handleCopyDayByDayTsv = () => {
    const head = [
      'Date',
      'Surveys',
      'Q1 (Yes, 1x)',
      'Q2 (Yes, >1x)',
      'Q3 (No, 1x)',
      'Q4 (No, >1x)',
      'Total FCR',
      'Knowledge Avg',
      'Courteous Avg',
      'Daily CSAT',
      'MTD CSAT',
      'Daily FCR %',
      'MTD FCR %',
      'Agent Res % ((Q1+Q2)/Total)',
      'MTD Agent Res %'
    ].join('\t');
    const body = analysis.dayByDay
      .map(d =>
        [
          d.dateLabel,
          d.surveys,
          d.q1,
          d.q2,
          d.q3,
          d.q4,
          d.totalFcr,
          d.dailyQ1KnowAvg !== null ? d.dailyQ1KnowAvg.toFixed(3) : '—',
          d.dailyQ2CourtAvg !== null ? d.dailyQ2CourtAvg.toFixed(3) : '—',
          d.dailyCsatAvg !== null ? d.dailyCsatAvg.toFixed(3) : '—',
          d.runningCsatAvg !== null ? d.runningCsatAvg.toFixed(3) : '—',
          d.dailyFcrPct !== null ? `${d.dailyFcrPct.toFixed(2)}%` : '—',
          d.runningFcrPct !== null ? `${d.runningFcrPct.toFixed(2)}%` : '—',
          d.dailyAgentResPct !== null ? `${d.dailyAgentResPct.toFixed(2)}%` : '—',
          d.runningAgentResPct !== null ? `${d.runningAgentResPct.toFixed(2)}%` : '—'
        ].join('\t')
      )
      .join('\n');
    handleCopyTsv('day', `${head}\n${body}`, 'Day-to-Day Knowledge, Courteous, CSAT, FCR & Agent Resolution');
  };

  const handleCopyPivotSummaryTsv = () => {
    const head = [
      'Row Labels',
      'Count of Pega Case',
      'Q1-Knowledge',
      'Q2-Courtesy',
      'CSAT',
      'Q4',
      'Q3',
      'Q2',
      'Q1',
      '(blank)',
      'Grand Total (FCR)',
      'VR (Agent Res)',
      'FCR'
    ].join('\t');

    const body = filteredAgents
      .map(a =>
        [
          a.agentName,
          a.surveys,
          a.q1KnowAvg !== null ? a.q1KnowAvg.toFixed(3) : '—',
          a.q2CourtAvg !== null ? a.q2CourtAvg.toFixed(3) : '—',
          a.csatAvg !== null ? a.csatAvg.toFixed(3) : '—',
          a.q4,
          a.q3,
          a.q2,
          a.q1,
          a.blankFcr,
          a.totalFcr,
          a.agentResPct !== null ? `${a.agentResPct.toFixed(2)}%` : '—',
          a.fcrPct !== null ? `${a.fcrPct.toFixed(2)}%` : '—'
        ].join('\t')
      )
      .join('\n');

    const grandTotal = [
      'Grand Total',
      filteredSummaryTotals.surveys,
      filteredSummaryTotals.q1KnowAvg !== null ? filteredSummaryTotals.q1KnowAvg.toFixed(3) : '—',
      filteredSummaryTotals.q2CourtAvg !== null ? filteredSummaryTotals.q2CourtAvg.toFixed(3) : '—',
      filteredSummaryTotals.csatAvg !== null ? filteredSummaryTotals.csatAvg.toFixed(3) : '—',
      filteredSummaryTotals.q4,
      filteredSummaryTotals.q3,
      filteredSummaryTotals.q2,
      filteredSummaryTotals.q1,
      filteredSummaryTotals.blankFcr,
      filteredSummaryTotals.totalFcr,
      filteredSummaryTotals.agentResPct !== null ? `${filteredSummaryTotals.agentResPct.toFixed(2)}%` : '—',
      filteredSummaryTotals.fcrPct !== null ? `${filteredSummaryTotals.fcrPct.toFixed(2)}%` : '—'
    ].join('\t');

    handleCopyTsv('pivot', `${head}\n${body}\n${grandTotal}`, 'CSAT & FCR/VR Agent Summary');
  };

  const handleCopyAgentsTsv = () => {
    const head = [
      'Agent Name',
      'Surveys',
      'Calls Answered',
      'Take Rate %',
      `Surveys Needed (Take Rate ${takeRateTargetPct}%)`,
      'Knowledge Avg',
      'Courteous Avg',
      'CSAT Avg',
      `Surveys Needed (CSAT ${csatTarget.toFixed(2)})`,
      'Q1 (Yes, 1x)',
      'Q1+Q2 (Resolved)',
      'Total FCR Count',
      'FCR % (Q1/Total)',
      `Surveys Needed (FCR ${fcrTargetPct}%)`,
      'Agent Resolution % ((Q1+Q2)/Total)',
      `Surveys Needed (Res ${agentResTargetPct}%)`
    ].join('\t');
    const body = filteredAgents
      .map(a =>
        [
          a.agentName,
          a.surveys,
          a.callsAnswered,
          a.takeRatePct !== null ? `${a.takeRatePct.toFixed(2)}%` : '—',
          a.callsAnswered > 0 ? a.surveysNeededTakeRate : '—',
          a.q1KnowAvg !== null ? a.q1KnowAvg.toFixed(3) : '—',
          a.q2CourtAvg !== null ? a.q2CourtAvg.toFixed(3) : '—',
          a.csatAvg !== null ? a.csatAvg.toFixed(3) : '—',
          a.surveysNeededCsat,
          a.q1,
          a.resolvedCount,
          a.totalFcr,
          a.fcrPct !== null ? `${a.fcrPct.toFixed(2)}%` : '—',
          a.surveysNeededFcr,
          a.agentResPct !== null ? `${a.agentResPct.toFixed(2)}%` : '—',
          a.surveysNeededAgentRes
        ].join('\t')
      )
      .join('\n');
    handleCopyTsv('agents', `${head}\n${body}`, 'Per-Agent Averages & Surveys Needed');
  };

  const handleExportForecastPng = async (downloadOnly: boolean) => {
    const isDay = subView === 'day_by_day';
    const isPivot = subView === 'pivot_summary';
    const baseName = file.fileName.replace(/\.[^.]+$/, '');
    const columns = isPivot
      ? [
          { colIndex: 0, displayLabel: 'Row Labels', role: 'agent' as const },
          { colIndex: 1, displayLabel: 'Cases', role: 'kpi' as const },
          { colIndex: 2, displayLabel: 'Q1-Knowledge', role: 'kpi' as const },
          { colIndex: 3, displayLabel: 'Q2-Courtesy', role: 'kpi' as const },
          { colIndex: 4, displayLabel: 'CSAT', role: 'kpi' as const },
          { colIndex: 5, displayLabel: 'Q4', role: 'kpi' as const },
          { colIndex: 6, displayLabel: 'Q3', role: 'kpi' as const },
          { colIndex: 7, displayLabel: 'Q2', role: 'kpi' as const },
          { colIndex: 8, displayLabel: 'Q1', role: 'kpi' as const },
          { colIndex: 9, displayLabel: '(blank)', role: 'kpi' as const },
          { colIndex: 10, displayLabel: 'FCR Total', role: 'kpi' as const },
          { colIndex: 11, displayLabel: 'VR (Agent Res)', role: 'kpi' as const },
          { colIndex: 12, displayLabel: 'FCR', role: 'kpi' as const }
        ]
      : isDay
      ? [
          { colIndex: 0, displayLabel: 'Date', role: 'date' as const },
          { colIndex: 1, displayLabel: 'Surveys', role: 'kpi' as const },
          { colIndex: 2, displayLabel: 'Q1', role: 'kpi' as const },
          { colIndex: 3, displayLabel: 'Q2', role: 'kpi' as const },
          { colIndex: 4, displayLabel: 'Q3', role: 'kpi' as const },
          { colIndex: 5, displayLabel: 'Q4', role: 'kpi' as const },
          { colIndex: 6, displayLabel: 'Knowledge', role: 'kpi' as const },
          { colIndex: 7, displayLabel: 'Courteous', role: 'kpi' as const },
          { colIndex: 8, displayLabel: 'Daily CSAT', role: 'kpi' as const },
          { colIndex: 9, displayLabel: 'MTD CSAT', role: 'kpi' as const },
          { colIndex: 10, displayLabel: 'Daily FCR %', role: 'kpi' as const },
          { colIndex: 11, displayLabel: 'MTD FCR %', role: 'kpi' as const },
          { colIndex: 12, displayLabel: 'Agent Res %', role: 'kpi' as const },
          { colIndex: 13, displayLabel: 'MTD Res %', role: 'kpi' as const }
        ]
      : [
          { colIndex: 0, displayLabel: 'Agent Name', role: 'agent' as const },
          { colIndex: 1, displayLabel: 'Surveys', role: 'kpi' as const },
          { colIndex: 2, displayLabel: 'Calls', role: 'kpi' as const },
          { colIndex: 3, displayLabel: 'Take Rate', role: 'kpi' as const },
          { colIndex: 4, displayLabel: 'Knowledge', role: 'kpi' as const },
          { colIndex: 5, displayLabel: 'Courteous', role: 'kpi' as const },
          { colIndex: 6, displayLabel: 'CSAT', role: 'kpi' as const },
          { colIndex: 7, displayLabel: 'Need (CSAT)', role: 'kpi' as const },
          { colIndex: 8, displayLabel: 'FCR %', role: 'kpi' as const },
          { colIndex: 9, displayLabel: 'Need (FCR)', role: 'kpi' as const },
          { colIndex: 10, displayLabel: 'Agent Res %', role: 'kpi' as const },
          { colIndex: 11, displayLabel: 'Need (Res)', role: 'kpi' as const }
        ];

    const exportRows = isPivot
      ? filteredAgents.map(a => [
          a.agentName,
          String(a.surveys),
          a.q1KnowAvg !== null ? a.q1KnowAvg.toFixed(3) : '--',
          a.q2CourtAvg !== null ? a.q2CourtAvg.toFixed(3) : '--',
          a.csatAvg !== null ? a.csatAvg.toFixed(3) : '--',
          a.q4 > 0 ? String(a.q4) : '',
          a.q3 > 0 ? String(a.q3) : '',
          a.q2 > 0 ? String(a.q2) : '',
          a.q1 > 0 ? String(a.q1) : '',
          a.blankFcr > 0 ? String(a.blankFcr) : '',
          String(a.totalFcr),
          a.agentResPct !== null ? `${a.agentResPct.toFixed(2)}%` : '--',
          a.fcrPct !== null ? `${a.fcrPct.toFixed(2)}%` : '--'
        ])
      : isDay
      ? analysis.dayByDay.map(d => [
          d.dateLabel,
          String(d.surveys),
          String(d.q1),
          String(d.q2),
          String(d.q3),
          String(d.q4),
          d.dailyQ1KnowAvg !== null ? d.dailyQ1KnowAvg.toFixed(2) : '--',
          d.dailyQ2CourtAvg !== null ? d.dailyQ2CourtAvg.toFixed(2) : '--',
          d.dailyCsatAvg !== null ? d.dailyCsatAvg.toFixed(2) : '--',
          d.runningCsatAvg !== null ? d.runningCsatAvg.toFixed(3) : '--',
          d.dailyFcrPct !== null ? `${d.dailyFcrPct.toFixed(1)}%` : '--',
          d.runningFcrPct !== null ? `${d.runningFcrPct.toFixed(2)}%` : '--',
          d.dailyAgentResPct !== null ? `${d.dailyAgentResPct.toFixed(1)}%` : '--',
          d.runningAgentResPct !== null ? `${d.runningAgentResPct.toFixed(2)}%` : '--'
        ])
      : filteredAgents.map(a => [
          a.agentName,
          String(a.surveys),
          a.callsAnswered > 0 ? String(a.callsAnswered) : '--',
          a.takeRatePct !== null ? `${a.takeRatePct.toFixed(1)}%` : '--',
          a.q1KnowAvg !== null ? a.q1KnowAvg.toFixed(2) : '--',
          a.q2CourtAvg !== null ? a.q2CourtAvg.toFixed(2) : '--',
          a.csatAvg !== null ? a.csatAvg.toFixed(2) : '--',
          a.csatCount > 0 ? (a.surveysNeededCsat === 0 ? 'PASS' : `+${a.surveysNeededCsat}`) : '--',
          a.fcrPct !== null ? `${a.fcrPct.toFixed(2)}%` : '--',
          a.totalFcr > 0 ? (a.surveysNeededFcr === 0 ? 'PASS' : `+${a.surveysNeededFcr}`) : '--',
          a.agentResPct !== null ? `${a.agentResPct.toFixed(2)}%` : '--',
          a.totalFcr > 0 ? (a.surveysNeededAgentRes === 0 ? 'PASS' : `+${a.surveysNeededAgentRes}`) : '--'
        ]);

    const avgRow: Record<number, string> = isPivot
      ? {
          0: 'Grand Total',
          1: String(filteredSummaryTotals.surveys),
          2: filteredSummaryTotals.q1KnowAvg !== null ? filteredSummaryTotals.q1KnowAvg.toFixed(3) : '--',
          3: filteredSummaryTotals.q2CourtAvg !== null ? filteredSummaryTotals.q2CourtAvg.toFixed(3) : '--',
          4: filteredSummaryTotals.csatAvg !== null ? filteredSummaryTotals.csatAvg.toFixed(3) : '--',
          5: String(filteredSummaryTotals.q4),
          6: String(filteredSummaryTotals.q3),
          7: String(filteredSummaryTotals.q2),
          8: String(filteredSummaryTotals.q1),
          9: String(filteredSummaryTotals.blankFcr),
          10: String(filteredSummaryTotals.totalFcr),
          11: filteredSummaryTotals.agentResPct !== null ? `${filteredSummaryTotals.agentResPct.toFixed(2)}%` : '--',
          12: filteredSummaryTotals.fcrPct !== null ? `${filteredSummaryTotals.fcrPct.toFixed(2)}%` : '--'
        }
      : isDay
      ? {
          0: 'MTD TOTAL',
          1: String(analysis.totalSurveyRows),
          2: String(analysis.q1Count),
          3: String(analysis.q2Count),
          4: String(analysis.q3Count),
          5: String(analysis.q4Count),
          6: analysis.q1KnowAvg !== null ? analysis.q1KnowAvg.toFixed(3) : '--',
          7: analysis.q2CourtAvg !== null ? analysis.q2CourtAvg.toFixed(3) : '--',
          8: analysis.csatCount > 0 ? analysis.mtdCsatAvg.toFixed(3) : '--',
          9: `EOM ~${forecastedEomCsat.toFixed(3)}`,
          10: `${analysis.mtdFcrPct.toFixed(2)}%`,
          11: `EOM ~${forecastedEomFcrPct.toFixed(2)}%`,
          12: `${analysis.mtdAgentResPct.toFixed(2)}%`,
          13: `${analysis.mtdAgentResPct.toFixed(2)}%`
        }
      : {
          0: 'TEAM AVERAGE / NEED',
          1: String(analysis.totalSurveyRows),
          2: analysis.teamCallsAnswered > 0 ? String(analysis.teamCallsAnswered) : '--',
          3: analysis.mtdTakeRatePct !== null ? `${analysis.mtdTakeRatePct.toFixed(1)}%` : '--',
          4: analysis.q1KnowAvg !== null ? analysis.q1KnowAvg.toFixed(3) : '--',
          5: analysis.q2CourtAvg !== null ? analysis.q2CourtAvg.toFixed(3) : '--',
          6: analysis.csatCount > 0 ? analysis.mtdCsatAvg.toFixed(3) : '--',
          7: analysis.neededSurveysCsat === 0 ? 'PASS' : `+${analysis.neededSurveysCsat}`,
          8: `${analysis.mtdFcrPct.toFixed(2)}%`,
          9: analysis.neededSurveysFcr === 0 ? 'PASS' : `+${analysis.neededSurveysFcr}`,
          10: `${analysis.mtdAgentResPct.toFixed(2)}%`,
          11: analysis.neededSurveysAgentRes === 0 ? 'PASS' : `+${analysis.neededSurveysAgentRes}`
        };

    const rendered = await renderLeaderTableToPngBlob({
      title: isPivot
        ? `CSAT Detail & FCR / VR Summary — ${baseName}`
        : isDay
        ? `Day-to-Day CSAT, Knowledge, Courteous, FCR & Agent Resolution — ${baseName}`
        : `Agent CSAT Detail Averages & Surveys Needed — ${baseName}`,
      subtitle: `Know: ${analysis.q1KnowAvg !== null ? analysis.q1KnowAvg.toFixed(3) : '--'} • Court: ${analysis.q2CourtAvg !== null ? analysis.q2CourtAvg.toFixed(3) : '--'} • CSAT: ${analysis.mtdCsatAvg.toFixed(3)} • VR (Agent Res): ${analysis.mtdAgentResPct.toFixed(2)}% • FCR: ${analysis.mtdFcrPct.toFixed(2)}%`,
      badgeText: isPivot
        ? 'CSAT & FCR/VR Pivot Summary'
        : isDay
        ? 'Day-to-Day Averages'
        : 'CSAT Detail Agent Averages',
      columns,
      rows: exportRows,
      avgRow
    });

    const downloadName = `${baseName}_${isPivot ? 'CSAT_FCR_Summary' : isDay ? 'DayToDay' : 'AgentSurveysNeeded'}_${file.reportDate}.png`;

    if (downloadOnly) {
      const url = URL.createObjectURL(rendered.blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = downloadName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      onShowToast(`Saved ${downloadName}`);
      return;
    }

    let copied = false;
    if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': rendered.blob })]);
        copied = true;
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setCopiedKey('png');
      setTimeout(() => setCopiedKey(null), 2000);
      onShowToast('Forecast image copied to clipboard! Paste (Ctrl+V) to share with agents.');
    } else if (onOpenShareImageModal) {
      onOpenShareImageModal({
        dataUrl: rendered.dataUrl,
        fileName: downloadName,
        blob: rendered.blob,
        renderedRows: rendered.renderedRows,
        totalRows: rendered.totalRows,
        clipboardBlocked: true
      });
    }
  };

  return (
    <div className="p-4 bg-gradient-to-b from-teal-950/25 via-slate-900/60 to-slate-900/30 border-b border-teal-500/30 space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-teal-500/20 border border-teal-500/40 flex items-center justify-center text-teal-300 shrink-0">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-teal-200">
                CSAT Detail Raw &bull; MTD FCR, CSAT &amp; Surveys Needed Forecast
              </h4>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-teal-500/15 text-teal-300 border border-teal-500/30">
                {analysis.totalSurveyRows.toLocaleString()} surveys &bull; {analysis.dayByDay.length} day{analysis.dayByDay.length === 1 ? '' : 's'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              FCR = Q1 &divide; Total FCR Returns (Q1+Q2+Q3+Q4) &bull; Agent Resolution = (Q1 + Q2) &divide; Total FCR Returns &bull; Calls: {analysis.callsSourceLabel}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowColumnMapper(prev => !prev)}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
            showColumnMapper
              ? 'bg-teal-500/20 text-teal-200 border-teal-500/40'
              : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>{showColumnMapper ? 'Hide Column Mapping' : 'Verify / Map Columns'}</span>
        </button>
      </div>

      {/* CSAT Detail Core Averages Strip: Knowledge, Courteous, CSAT, FCR, Agent Resolution */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        <div className="bg-slate-950/85 border border-indigo-500/35 rounded-xl p-3">
          <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">
            Knowledge Avg
          </div>
          <div className="text-xl font-extrabold font-mono text-white mt-0.5">
            {analysis.q1KnowAvg !== null ? analysis.q1KnowAvg.toFixed(3) : '—'}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">
            {analysis.columns.q1KnowCol !== null
              ? headers[analysis.columns.q1KnowCol]
              : 'Map Q1 Knowledge col if needed'}
          </div>
        </div>

        <div className="bg-slate-950/85 border border-purple-500/35 rounded-xl p-3">
          <div className="text-[10px] font-bold uppercase tracking-wider text-purple-300">
            Courteous Avg
          </div>
          <div className="text-xl font-extrabold font-mono text-white mt-0.5">
            {analysis.q2CourtAvg !== null ? analysis.q2CourtAvg.toFixed(3) : '—'}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">
            {analysis.columns.q2CourtCol !== null
              ? headers[analysis.columns.q2CourtCol]
              : 'Map Q2 Courteous col if needed'}
          </div>
        </div>

        <div className="bg-slate-950/85 border border-amber-500/40 rounded-xl p-3">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
              CSAT Avg
            </span>
            {analysis.csatCount > 0 && (
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                  analysis.mtdCsatAvg >= csatTarget
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-rose-500/20 text-rose-300'
                }`}
              >
                {analysis.mtdCsatAvg >= csatTarget ? 'PASS' : `Goal ${csatTarget.toFixed(2)}`}
              </span>
            )}
          </div>
          <div className="text-xl font-extrabold font-mono text-white mt-0.5">
            {analysis.csatCount > 0 ? analysis.mtdCsatAvg.toFixed(3) : '—'}
          </div>
          <div className="text-[10px] text-slate-400 font-mono mt-0.5">
            {analysis.csatCount.toLocaleString()} CSAT responses
          </div>
        </div>

        <div className="bg-slate-950/85 border border-emerald-500/40 rounded-xl p-3">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              FCR Avg
            </span>
            <span
              className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                analysis.mtdFcrPct >= fcrTargetPct
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-rose-500/20 text-rose-300'
              }`}
            >
              {analysis.mtdFcrPct >= fcrTargetPct ? 'PASS' : `+${analysis.neededSurveysFcr} Q1`}
            </span>
          </div>
          <div className="text-xl font-extrabold font-mono text-emerald-300 mt-0.5">
            {analysis.mtdFcrPct.toFixed(2)}%
          </div>
          <div className="text-[10px] text-slate-400 font-mono mt-0.5">
            Q1 ({analysis.q1Count}) &divide; Total FCR ({analysis.totalFcrCount})
          </div>
        </div>

        <div className="bg-slate-950/85 border border-cyan-500/40 rounded-xl p-3">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
              Agent Resolution
            </span>
            <span
              className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                analysis.mtdAgentResPct >= agentResTargetPct
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-rose-500/20 text-rose-300'
              }`}
            >
              {analysis.mtdAgentResPct >= agentResTargetPct
                ? 'PASS'
                : `+${analysis.neededSurveysAgentRes} Q1/Q2`}
            </span>
          </div>
          <div className="text-xl font-extrabold font-mono text-cyan-300 mt-0.5">
            {analysis.mtdAgentResPct.toFixed(2)}%
          </div>
          <div className="text-[10px] text-slate-400 font-mono mt-0.5">
            (Q1+Q2) ({analysis.resolvedCount}) &divide; Total FCR ({analysis.totalFcrCount})
          </div>
        </div>
      </div>

      {analysis.hasBinary01ScoresOnly && (
        <div className="bg-amber-950/40 border border-amber-500/40 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>Why a score shows ~1.000:</strong> One or more selected score columns contain only{' '}
              <span className="font-mono font-bold text-white">0</span> and{' '}
              <span className="font-mono font-bold text-white">1</span> values (e.g. Top-Box flag) instead of 1&ndash;5 ratings.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowColumnMapper(true)}
            className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-600 text-white font-semibold cursor-pointer"
          >
            Check / Switch Columns
          </button>
        </div>
      )}

      {/* Optional Column Override Mapper */}
      {showColumnMapper && (
        <div className="bg-slate-950/90 border border-slate-700 rounded-xl p-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-[11px]">
          {(
            [
              { key: 'dateCol', label: 'Date Column' },
              { key: 'agentCol', label: 'Agent Name Column' },
              { key: 'fcrCol', label: 'FCR (Q1-Q4) Column' },
              { key: 'csatCol', label: 'Overall CSAT Column' },
              { key: 'q1KnowCol', label: 'Knowledge Col' },
              { key: 'q2CourtCol', label: 'Courteous Col' }
            ] as const
          ).map(item => (
            <div key={item.key} className="space-y-1">
              <label className="text-slate-400 font-semibold block">{item.label}</label>
              <select
                value={analysis.columns[item.key] ?? ''}
                onChange={e =>
                  setColOverrides(prev => ({
                    ...prev,
                    [item.key]: e.target.value === '' ? null : Number(e.target.value)
                  }))
                }
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white"
              >
                <option value="">
                  {item.key === 'csatCol' &&
                  analysis.columns.q1KnowCol !== null &&
                  analysis.columns.q2CourtCol !== null
                    ? 'Auto: (Knowledge + Courteous) / 2'
                    : '-- None --'}
                </option>
                {headers.map((h, idx) => (
                  <option key={idx} value={idx}>
                    {h}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}

      {/* Passing Targets & Forecast Simulation Inputs */}
      <div className="bg-slate-950/75 border border-slate-700/80 rounded-xl p-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-2.5 text-[11px]">
        <div className="space-y-1">
          <label className="text-slate-400 font-semibold flex items-center gap-1">
            <Target className="w-3 h-3 text-amber-400" />
            <span>CSAT Pass</span>
          </label>
          <input
            type="number"
            step="0.01"
            min="1"
            max="4.99"
            value={csatTarget}
            onChange={e => setCsatTarget(Math.min(4.99, Math.max(1, Number(e.target.value) || 4.95)))}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-amber-300 font-mono font-bold"
          />
        </div>

        <div className="space-y-1">
          <label className="text-slate-400 font-semibold flex items-center gap-1">
            <Target className="w-3 h-3 text-emerald-400" />
            <span>FCR Pass %</span>
          </label>
          <input
            type="number"
            step="0.5"
            min="1"
            max="99.9"
            value={fcrTargetPct}
            onChange={e => setFcrTargetPct(Math.min(99.9, Math.max(1, Number(e.target.value) || 87)))}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-emerald-300 font-mono font-bold"
          />
        </div>

        <div className="space-y-1">
          <label className="text-slate-400 font-semibold flex items-center gap-1">
            <Target className="w-3 h-3 text-cyan-400" />
            <span>Agent Res %</span>
          </label>
          <input
            type="number"
            step="0.5"
            min="1"
            max="99.9"
            value={agentResTargetPct}
            onChange={e => setAgentResTargetPct(Math.min(99.9, Math.max(1, Number(e.target.value) || 90)))}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-cyan-300 font-mono font-bold"
          />
        </div>

        <div className="space-y-1">
          <label className="text-slate-400 font-semibold flex items-center gap-1">
            <Target className="w-3 h-3 text-sky-400" />
            <span>Take Rate %</span>
          </label>
          <input
            type="number"
            step="0.5"
            min="1"
            max="99"
            value={takeRateTargetPct}
            onChange={e => setTakeRateTargetPct(Math.min(99, Math.max(1, Number(e.target.value) || 36)))}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-sky-300 font-mono font-bold"
          />
        </div>

        <div className="space-y-1">
          <label className="text-slate-400 font-semibold block" title="Auto-loaded from MTD/Yesterday CSV or enter manually">
            MTD Calls Answered
          </label>
          <input
            type="number"
            min="0"
            value={manualTeamCalls}
            onChange={e => setManualTeamCalls(e.target.value)}
            placeholder={analysis.teamCallsAnswered > 0 ? String(analysis.teamCallsAnswered) : 'Enter calls...'}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white font-mono placeholder-slate-400"
          />
        </div>

        <div className="space-y-1">
          <label className="text-slate-400 font-semibold block">Days Elapsed</label>
          <input
            type="number"
            min="1"
            max="31"
            value={daysElapsedOverride}
            onChange={e => setDaysElapsedOverride(e.target.value)}
            placeholder={String(analysis.detectedDaysCount)}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white font-mono placeholder-slate-400"
          />
        </div>

        <div className="space-y-1">
          <label className="text-slate-400 font-semibold block">Month Days</label>
          <input
            type="number"
            min="1"
            max="31"
            value={daysInMonthOverride}
            onChange={e => setDaysInMonthOverride(e.target.value)}
            placeholder={String(analysis.detectedDaysInMonth)}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white font-mono placeholder-slate-400"
          />
        </div>

        <div className="space-y-1">
          <label className="text-slate-400 font-semibold block" title="Forecasted remaining surveys (defaults to current daily pace)">
            +Future Surveys
          </label>
          <input
            type="number"
            min="0"
            value={extraSurveysOverride}
            onChange={e => setExtraSurveysOverride(e.target.value)}
            placeholder={`Auto (${Math.round(dailySurveyPace * remainingDays)})`}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-teal-200 font-mono placeholder-slate-400"
          />
        </div>

        <div className="space-y-1">
          <label className="text-slate-400 font-semibold block" title="Assumed FCR % & CSAT on future surveys">
            Proj FCR% / CSAT
          </label>
          <div className="flex gap-1">
            <input
              type="number"
              step="0.5"
              min="0"
              max="100"
              value={futureFcrAssumption}
              onChange={e => setFutureFcrAssumption(e.target.value)}
              placeholder={defaultFutureFcr.toFixed(0)}
              className="w-1/2 bg-slate-900 border border-slate-700 rounded-lg px-1.5 py-1 text-emerald-200 font-mono text-center"
              title="Projected FCR % for remaining surveys"
            />
            <input
              type="number"
              step="0.05"
              min="1"
              max="5"
              value={futureCsatAssumption}
              onChange={e => setFutureCsatAssumption(e.target.value)}
              className="w-1/2 bg-slate-900 border border-slate-700 rounded-lg px-1.5 py-1 text-amber-200 font-mono text-center"
              title="Projected CSAT for remaining surveys"
            />
          </div>
        </div>
      </div>

      {/* 3 Primary Forecast & Surveys Needed Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* MTD FCR Forecast Card */}
        <div className="bg-slate-900/90 border border-emerald-500/40 rounded-xl p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              MTD FCR &amp; EOM Forecast
            </span>
            {analysis.neededSurveysFcr === 0 ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                <CheckCircle2 className="w-3 h-3" />
                PASSING ({fcrTargetPct}%)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                <AlertTriangle className="w-3 h-3" />
                +{analysis.neededSurveysFcr} Q1 Surveys Needed
              </span>
            )}
          </div>

          <div className="flex items-baseline justify-between">
            <div>
              <div className="text-2xl font-extrabold font-mono text-white">
                {analysis.mtdFcrPct.toFixed(2)}%
              </div>
              <div className="text-[11px] text-slate-400 font-mono">
                Q1 ({analysis.q1Count}) / Total FCR ({analysis.totalFcrCount})
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] text-slate-400 uppercase font-semibold flex items-center justify-end gap-1">
                <Sparkles className="w-3 h-3 text-teal-400" />
                EOM Forecast
              </div>
              <div
                className={`text-lg font-extrabold font-mono ${
                  forecastedEomFcrPct >= fcrTargetPct ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {forecastedEomFcrPct.toFixed(2)}%
              </div>
              <div className="text-[10px] text-slate-500 font-mono">
                {eomFcrNeeded === 0 ? 'EOM On Track' : `+${eomFcrNeeded} EOM gap`}
              </div>
            </div>
          </div>
        </div>

        {/* MTD CSAT Forecast Card */}
        <div className="bg-slate-900/90 border border-amber-500/40 rounded-xl p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              MTD CSAT &amp; EOM Forecast
            </span>
            {analysis.neededSurveysCsat === 0 ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                <CheckCircle2 className="w-3 h-3" />
                PASSING ({csatTarget.toFixed(2)})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                <AlertTriangle className="w-3 h-3" />
                +{analysis.neededSurveysCsat} (5.00) Needed
              </span>
            )}
          </div>

          <div className="flex items-baseline justify-between">
            <div>
              <div className="text-2xl font-extrabold font-mono text-white">
                {analysis.csatCount > 0 ? analysis.mtdCsatAvg.toFixed(3) : '—'}
              </div>
              <div className="text-[11px] text-slate-400 font-mono">
                {analysis.csatCount} surveys
                {analysis.q1KnowAvg !== null && analysis.q2CourtAvg !== null
                  ? ` • Q1:${analysis.q1KnowAvg.toFixed(2)} Q2:${analysis.q2CourtAvg.toFixed(2)}`
                  : ''}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] text-slate-400 uppercase font-semibold flex items-center justify-end gap-1">
                <Sparkles className="w-3 h-3 text-teal-400" />
                EOM Forecast
              </div>
              <div
                className={`text-lg font-extrabold font-mono ${
                  forecastedEomCsat >= csatTarget ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {projectedEomCsatCount > 0 ? forecastedEomCsat.toFixed(3) : '—'}
              </div>
              <div className="text-[10px] text-slate-500 font-mono">
                {eomCsatNeeded === 0 ? 'EOM On Track' : `+${eomCsatNeeded} EOM gap`}
              </div>
            </div>
          </div>
        </div>

        {/* Take Rate Forecast Card */}
        <div className="bg-slate-900/90 border border-sky-500/40 rounded-xl p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
              Take Rate &amp; Surveys Needed
            </span>
            {analysis.teamCallsAnswered === 0 ? (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                Add Calls / MTD CSV
              </span>
            ) : analysis.neededSurveysTakeRate === 0 ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                <CheckCircle2 className="w-3 h-3" />
                PASSING ({takeRateTargetPct}%)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                <AlertTriangle className="w-3 h-3" />
                +{analysis.neededSurveysTakeRate} Surveys Needed
              </span>
            )}
          </div>

          <div className="flex items-baseline justify-between">
            <div>
              <div className="text-2xl font-extrabold font-mono text-white">
                {analysis.mtdTakeRatePct !== null ? `${analysis.mtdTakeRatePct.toFixed(2)}%` : '—'}
              </div>
              <div className="text-[11px] text-slate-400 font-mono">
                {analysis.teamCallsAnswered > 0
                  ? `${analysis.totalSurveyRows} / ${analysis.teamCallsAnswered.toLocaleString()} calls`
                  : `${analysis.totalSurveyRows} surveys (enter MTD calls)`}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] text-slate-400 uppercase font-semibold flex items-center justify-end gap-1">
                <Sparkles className="w-3 h-3 text-teal-400" />
                EOM Forecast
              </div>
              <div
                className={`text-lg font-extrabold font-mono ${
                  forecastedEomTakeRatePct !== null && forecastedEomTakeRatePct >= takeRateTargetPct
                    ? 'text-emerald-300'
                    : 'text-amber-300'
                }`}
              >
                {forecastedEomTakeRatePct !== null ? `${forecastedEomTakeRatePct.toFixed(2)}%` : '—'}
              </div>
              <div className="text-[10px] text-slate-500 font-mono">
                {projectedEomCalls > 0
                  ? eomTakeRateNeeded.onCurrentCalls === 0
                    ? `~${projectedEomSurveys} / ${projectedEomCalls}`
                    : `+${eomTakeRateNeeded.onCurrentCalls} EOM gap`
                  : `Pace: ${dailySurveyPace.toFixed(1)}/day`}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Exact FCR Q1-Q4 Category Breakdown */}
      <div className="bg-slate-950/60 border border-slate-700/80 rounded-xl p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="font-bold uppercase tracking-wider text-slate-300">
            Exact FCR &amp; Agent Resolution Breakdown (Total FCR Returns = {analysis.totalFcrCount.toLocaleString()})
          </span>
          <div className="flex flex-wrap items-center gap-3 font-mono font-bold">
            <span className="text-emerald-300">
              FCR = Q1 ({analysis.q1Count}) &divide; {analysis.totalFcrCount} = {analysis.mtdFcrPct.toFixed(2)}%
            </span>
            <span className="text-cyan-300">
              Agent Res = (Q1+Q2) ({analysis.resolvedCount}) &divide; {analysis.totalFcrCount} = {analysis.mtdAgentResPct.toFixed(2)}%
            </span>
            {analysis.uncategorizedFcrCount > 0 && (
              <span className="text-slate-400 font-normal">
                {analysis.uncategorizedFcrCount} blank/other
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
          {[
            {
              code: 'Q1',
              desc: 'Yes, resolved in one interaction',
              count: analysis.q1Count,
              accent: 'border-emerald-500/40 bg-emerald-950/25 text-emerald-300',
              bar: 'bg-emerald-400'
            },
            {
              code: 'Q2',
              desc: 'Yes, but it took more than one interaction',
              count: analysis.q2Count,
              accent: 'border-sky-500/40 bg-sky-950/25 text-sky-300',
              bar: 'bg-sky-400'
            },
            {
              code: 'Q3',
              desc: 'No, first interaction and not resolved',
              count: analysis.q3Count,
              accent: 'border-amber-500/40 bg-amber-950/25 text-amber-300',
              bar: 'bg-amber-400'
            },
            {
              code: 'Q4',
              desc: 'No, and it took more than one interaction',
              count: analysis.q4Count,
              accent: 'border-rose-500/40 bg-rose-950/25 text-rose-300',
              bar: 'bg-rose-400'
            }
          ].map(bucket => {
            const pct = analysis.totalFcrCount > 0 ? (bucket.count / analysis.totalFcrCount) * 100 : 0;
            return (
              <div key={bucket.code} className={`rounded-xl p-2.5 border ${bucket.accent} space-y-1.5`}>
                <div className="flex items-center justify-between">
                  <span className="font-extrabold font-mono text-xs">{bucket.code}</span>
                  <span className="font-extrabold font-mono text-sm text-white">
                    {bucket.count} <span className="text-[11px] font-normal text-slate-300">({pct.toFixed(1)}%)</span>
                  </span>
                </div>
                <div className="text-[11px] text-slate-200 leading-snug">{bucket.desc}</div>
                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${bucket.bar}`} style={{ width: `${Math.min(100, pct)}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Summary Pivot / Day-to-Day Performance / Per-Agent Surveys Needed Switcher */}
      <div className="bg-slate-950/70 border border-slate-700/80 rounded-xl overflow-hidden">
        <div className="px-3.5 py-2.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-900/70">
          <div className="inline-flex flex-wrap items-center rounded-lg bg-slate-950 border border-slate-700 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setSubView('pivot_summary')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                subView === 'pivot_summary'
                  ? 'bg-[#2f5597] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>CSAT &amp; FCR Summary ({analysis.agents.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSubView('day_by_day')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                subView === 'day_by_day'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Day-to-Day Performance ({analysis.dayByDay.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSubView('agents')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                subView === 'agents'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Agent Needed Surveys ({analysis.agents.length})</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            {(subView === 'pivot_summary' || subView === 'agents') && (
              <input
                type="text"
                value={agentFilter}
                onChange={e => setAgentFilter(e.target.value)}
                placeholder="Filter agent..."
                className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white placeholder-slate-500 w-40"
              />
            )}

            <button
              type="button"
              onClick={() =>
                subView === 'pivot_summary'
                  ? handleCopyPivotSummaryTsv()
                  : subView === 'day_by_day'
                  ? handleCopyDayByDayTsv()
                  : handleCopyAgentsTsv()
              }
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-emerald-300 border border-emerald-500/40 font-semibold cursor-pointer"
            >
              {copiedKey === (subView === 'pivot_summary' ? 'pivot' : subView === 'day_by_day' ? 'day' : 'agents') ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>Copy Excel</span>
            </button>

            <button
              type="button"
              onClick={() => handleExportForecastPng(false)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 font-bold cursor-pointer"
            >
              {copiedKey === 'png' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Camera className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'png' ? 'Copied Image!' : 'Copy as Image'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleExportForecastPng(true)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-sky-300 border border-sky-500/30 font-semibold cursor-pointer"
            >
              <ImageDown className="w-3.5 h-3.5" />
              <span>Save PNG</span>
            </button>
          </div>
        </div>

        {subView === 'pivot_summary' ? (
          <div className="p-3.5 bg-slate-100 grid grid-cols-1 xl:grid-cols-12 gap-4">
            {/* Table 1: Agent CSAT Pivot (Row Labels, Count of Pega Case, Q1-Knowledge, Q2-Courtesy, CSAT) */}
            <div className="xl:col-span-5 bg-white border border-slate-400 shadow-sm overflow-x-auto">
              <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-300 flex items-center justify-between text-[11px] text-slate-600 font-semibold">
                <span>CSAT Detail Summary by Agent</span>
                <span className="font-mono text-[10px] text-slate-500">
                  Red highlight &lt; {csatTarget.toFixed(2)}
                </span>
              </div>
              <table className="w-full text-xs border-collapse text-slate-900">
                <thead>
                  <tr className="bg-[#2f5597] text-white text-[11px]">
                    <th className="py-1.5 px-2.5 text-left font-bold border border-[#1f3c70] whitespace-nowrap">
                      Row Labels
                    </th>
                    <th className="py-1.5 px-2 text-center font-bold border border-[#1f3c70] whitespace-nowrap">
                      Count of Pega Case
                    </th>
                    <th className="py-1.5 px-2 text-center font-bold border border-[#1f3c70] whitespace-nowrap">
                      Q1-Knowledge
                    </th>
                    <th className="py-1.5 px-2 text-center font-bold border border-[#1f3c70] whitespace-nowrap">
                      Q2- Courtesy
                    </th>
                    <th className="py-1.5 px-2 text-center font-bold border border-[#1f3c70] whitespace-nowrap">
                      CSAT
                    </th>
                  </tr>
                </thead>
                <tbody className="text-[12px]">
                  {filteredAgents.map(a => {
                    const knowLow = a.q1KnowAvg !== null && a.q1KnowAvg < csatTarget;
                    const courtLow = a.q2CourtAvg !== null && a.q2CourtAvg < csatTarget;
                    const csatLow = a.csatAvg !== null && a.csatAvg < csatTarget;
                    return (
                      <tr key={a.agentName} className="hover:bg-blue-50/50">
                        <td className="py-1 px-2.5 text-left font-medium text-slate-900 border border-slate-300 whitespace-nowrap">
                          {a.agentName}
                        </td>
                        <td className="py-1 px-2 text-center font-mono text-slate-900 border border-slate-300">
                          {a.surveys}
                        </td>
                        <td
                          className={`py-1 px-2 text-center font-mono border border-slate-300 ${
                            knowLow ? 'bg-[#fde8e8] text-[#c00000] font-semibold' : 'text-slate-900'
                          }`}
                        >
                          {a.q1KnowAvg !== null ? a.q1KnowAvg.toFixed(3) : '—'}
                        </td>
                        <td
                          className={`py-1 px-2 text-center font-mono border border-slate-300 ${
                            courtLow ? 'bg-[#fde8e8] text-[#c00000] font-semibold' : 'text-slate-900'
                          }`}
                        >
                          {a.q2CourtAvg !== null ? a.q2CourtAvg.toFixed(3) : '—'}
                        </td>
                        <td
                          className={`py-1 px-2 text-center font-mono border border-slate-300 ${
                            csatLow ? 'bg-[#fde8e8] text-[#c00000] font-semibold' : 'text-slate-900 font-semibold'
                          }`}
                        >
                          {a.csatAvg !== null ? a.csatAvg.toFixed(3) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-[#2f5597] text-white font-bold text-[12px]">
                    <td className="py-1.5 px-2.5 text-left border border-[#1f3c70] whitespace-nowrap">
                      Grand Total
                    </td>
                    <td className="py-1.5 px-2 text-center font-mono border border-[#1f3c70]">
                      {filteredSummaryTotals.surveys}
                    </td>
                    <td
                      className={`py-1.5 px-2 text-center font-mono border border-[#1f3c70] ${
                        filteredSummaryTotals.q1KnowAvg !== null && filteredSummaryTotals.q1KnowAvg < csatTarget
                          ? 'bg-[#fde8e8] text-[#c00000]'
                          : ''
                      }`}
                    >
                      {filteredSummaryTotals.q1KnowAvg !== null ? filteredSummaryTotals.q1KnowAvg.toFixed(3) : '—'}
                    </td>
                    <td
                      className={`py-1.5 px-2 text-center font-mono border border-[#1f3c70] ${
                        filteredSummaryTotals.q2CourtAvg !== null && filteredSummaryTotals.q2CourtAvg < csatTarget
                          ? 'bg-[#fde8e8] text-[#c00000]'
                          : ''
                      }`}
                    >
                      {filteredSummaryTotals.q2CourtAvg !== null ? filteredSummaryTotals.q2CourtAvg.toFixed(3) : '—'}
                    </td>
                    <td
                      className={`py-1.5 px-2 text-center font-mono border border-[#1f3c70] ${
                        filteredSummaryTotals.csatAvg !== null && filteredSummaryTotals.csatAvg < csatTarget
                          ? 'bg-[#fde8e8] text-[#c00000]'
                          : ''
                      }`}
                    >
                      {filteredSummaryTotals.csatAvg !== null ? filteredSummaryTotals.csatAvg.toFixed(3) : '—'}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Table 2: Agent FCR & VR (Agent Resolution) Breakdown */}
            <div className="xl:col-span-7 bg-white border border-slate-400 shadow-sm overflow-x-auto">
              <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-300 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 font-semibold">
                <span>FCR &amp; VR (Agent Resolution) Breakdown by Agent</span>
                <span className="font-mono text-[10px] text-slate-500">
                  VR = (Q1+Q2)&divide;FCR Total ({agentResTargetPct}% goal) &bull; FCR = Q1&divide;FCR Total ({fcrTargetPct}% goal)
                </span>
              </div>
              <table className="w-full text-xs border-collapse text-slate-900">
                <thead>
                  <tr className="bg-[#2f5597] text-white text-[11px]">
                    <th className="py-1.5 px-2.5 text-left font-bold border border-[#1f3c70] whitespace-nowrap">
                      Row Labels
                    </th>
                    <th className="py-1.5 px-2 text-right font-bold border border-[#1f3c70] whitespace-nowrap">
                      Q4
                    </th>
                    <th className="py-1.5 px-2 text-right font-bold border border-[#1f3c70] whitespace-nowrap">
                      Q3
                    </th>
                    <th className="py-1.5 px-2 text-right font-bold border border-[#1f3c70] whitespace-nowrap">
                      Q2
                    </th>
                    <th className="py-1.5 px-2 text-right font-bold border border-[#1f3c70] whitespace-nowrap">
                      Q1
                    </th>
                    <th
                      className="py-1.5 px-2 text-right font-bold border border-[#1f3c70] whitespace-nowrap bg-[#3a62a8]"
                      title="Surveys without an FCR Q1-Q4 response (excluded from Grand Total FCR Returns)"
                    >
                      (blank)
                    </th>
                    <th
                      className="py-1.5 px-2 text-right font-bold border border-[#1f3c70] whitespace-nowrap"
                      title="Total FCR Returns = Q4 + Q3 + Q2 + Q1"
                    >
                      Grand Total
                    </th>
                    <th
                      className="py-1.5 px-2 text-right font-bold border border-[#1f3c70] whitespace-nowrap"
                      title="VR / Agent Resolution = (Q1 + Q2) / Grand Total FCR Returns"
                    >
                      VR
                    </th>
                    <th
                      className="py-1.5 px-2 text-right font-bold border border-[#1f3c70] whitespace-nowrap"
                      title="FCR = Q1 / Grand Total FCR Returns"
                    >
                      FCR
                    </th>
                  </tr>
                </thead>
                <tbody className="text-[12px]">
                  {filteredAgents.map(a => {
                    const vrLow = a.agentResPct !== null && a.agentResPct < agentResTargetPct;
                    const fcrLow = a.fcrPct !== null && a.fcrPct < fcrTargetPct;
                    return (
                      <tr key={a.agentName} className="hover:bg-blue-50/50">
                        <td className="py-1 px-2.5 text-left font-medium text-slate-900 border border-slate-300 whitespace-nowrap">
                          {a.agentName}
                        </td>
                        <td className="py-1 px-2 text-right font-mono text-slate-900 border border-slate-300">
                          {a.q4 > 0 ? a.q4 : ''}
                        </td>
                        <td className="py-1 px-2 text-right font-mono text-slate-900 border border-slate-300">
                          {a.q3 > 0 ? a.q3 : ''}
                        </td>
                        <td className="py-1 px-2 text-right font-mono text-slate-900 border border-slate-300">
                          {a.q2 > 0 ? a.q2 : ''}
                        </td>
                        <td className="py-1 px-2 text-right font-mono text-slate-900 border border-slate-300 font-semibold">
                          {a.q1 > 0 ? a.q1 : ''}
                        </td>
                        <td className="py-1 px-2 text-right font-mono text-slate-400 italic bg-slate-50/70 border border-slate-300">
                          {a.blankFcr > 0 ? a.blankFcr : ''}
                        </td>
                        <td className="py-1 px-2 text-right font-mono font-bold text-slate-900 border border-slate-300">
                          {a.totalFcr}
                        </td>
                        <td
                          className={`py-1 px-2 text-right font-mono border border-slate-300 font-semibold ${
                            vrLow ? 'bg-[#fde8e8] text-[#c00000]' : 'text-emerald-800 bg-emerald-50/50'
                          }`}
                        >
                          {a.agentResPct !== null ? `${a.agentResPct.toFixed(2)}%` : '—'}
                        </td>
                        <td
                          className={`py-1 px-2 text-right font-mono border border-slate-300 font-semibold ${
                            fcrLow ? 'bg-[#fde8e8] text-[#c00000]' : 'text-emerald-800 bg-emerald-50/50'
                          }`}
                        >
                          {a.fcrPct !== null ? `${a.fcrPct.toFixed(2)}%` : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-100 border-t-2 border-slate-800 font-bold text-slate-900 text-[12px]">
                    <td className="py-1.5 px-2.5 text-left border border-slate-300 whitespace-nowrap">
                      Grand Total
                    </td>
                    <td className="py-1.5 px-2 text-right font-mono border border-slate-300">
                      {filteredSummaryTotals.q4}
                    </td>
                    <td className="py-1.5 px-2 text-right font-mono border border-slate-300">
                      {filteredSummaryTotals.q3}
                    </td>
                    <td className="py-1.5 px-2 text-right font-mono border border-slate-300">
                      {filteredSummaryTotals.q2}
                    </td>
                    <td className="py-1.5 px-2 text-right font-mono border border-slate-300">
                      {filteredSummaryTotals.q1}
                    </td>
                    <td className="py-1.5 px-2 text-right font-mono text-slate-500 italic border border-slate-300">
                      {filteredSummaryTotals.blankFcr}
                    </td>
                    <td className="py-1.5 px-2 text-right font-mono border border-slate-300">
                      {filteredSummaryTotals.totalFcr}
                    </td>
                    <td
                      className={`py-1.5 px-2 text-right font-mono border border-slate-300 ${
                        filteredSummaryTotals.agentResPct !== null &&
                        filteredSummaryTotals.agentResPct < agentResTargetPct
                          ? 'bg-[#fde8e8] text-[#c00000]'
                          : 'text-emerald-800 bg-emerald-50'
                      }`}
                    >
                      {filteredSummaryTotals.agentResPct !== null
                        ? `${filteredSummaryTotals.agentResPct.toFixed(2)}%`
                        : '—'}
                    </td>
                    <td
                      className={`py-1.5 px-2 text-right font-mono border border-slate-300 ${
                        filteredSummaryTotals.fcrPct !== null && filteredSummaryTotals.fcrPct < fcrTargetPct
                          ? 'bg-[#fde8e8] text-[#c00000]'
                          : 'text-emerald-800 bg-emerald-50'
                      }`}
                    >
                      {filteredSummaryTotals.fcrPct !== null
                        ? `${filteredSummaryTotals.fcrPct.toFixed(2)}%`
                        : '—'}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        ) : subView === 'day_by_day' ? (
          <div className="overflow-x-auto max-h-[380px]">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="sticky top-0 bg-slate-900 z-10 border-b border-slate-700 text-[11px]">
                <tr>
                  <th className="py-2 px-3 text-sky-300 font-bold whitespace-nowrap">Date</th>
                  <th className="py-2 px-2 text-right text-slate-300 font-bold whitespace-nowrap">Surveys</th>
                  <th className="py-2 px-2 text-right text-emerald-300 font-bold whitespace-nowrap">Q1 (1x)</th>
                  <th className="py-2 px-2 text-right text-sky-300 font-bold whitespace-nowrap">Q2 (&gt;1x)</th>
                  <th className="py-2 px-2 text-right text-amber-300 font-bold whitespace-nowrap">Q3</th>
                  <th className="py-2 px-2 text-right text-rose-300 font-bold whitespace-nowrap">Q4</th>
                  <th className="py-2 px-2 text-right text-slate-300 font-bold whitespace-nowrap">Total FCR</th>
                  <th className="py-2 px-2.5 text-right text-indigo-300 font-bold whitespace-nowrap">Knowledge</th>
                  <th className="py-2 px-2.5 text-right text-purple-300 font-bold whitespace-nowrap">Courteous</th>
                  <th className="py-2 px-2.5 text-right text-amber-300 font-bold whitespace-nowrap">Daily CSAT</th>
                  <th className="py-2 px-2.5 text-right text-yellow-200 font-bold whitespace-nowrap">MTD CSAT</th>
                  <th className="py-2 px-2.5 text-right text-emerald-300 font-bold whitespace-nowrap">Daily FCR %</th>
                  <th className="py-2 px-2.5 text-right text-teal-300 font-bold whitespace-nowrap">MTD FCR %</th>
                  <th className="py-2 px-2.5 text-right text-cyan-300 font-bold whitespace-nowrap" title="(Q1 + Q2) / Total FCR Returns">
                    Agent Res %
                  </th>
                  <th className="py-2 px-2.5 text-right text-cyan-200 font-bold whitespace-nowrap">MTD Res %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 font-mono text-[11px]">
                {analysis.dayByDay.map(day => (
                  <tr key={day.dateKey} className="hover:bg-slate-800/40">
                    <td className="py-1.5 px-3 text-sky-200 font-semibold whitespace-nowrap">{day.dateLabel}</td>
                    <td className="py-1.5 px-2 text-right text-white">{day.surveys}</td>
                    <td className="py-1.5 px-2 text-right text-emerald-300 font-bold">{day.q1}</td>
                    <td className="py-1.5 px-2 text-right text-sky-300">{day.q2}</td>
                    <td className="py-1.5 px-2 text-right text-amber-300">{day.q3}</td>
                    <td className="py-1.5 px-2 text-right text-rose-300">{day.q4}</td>
                    <td className="py-1.5 px-2 text-right text-slate-300">{day.totalFcr}</td>
                    <td className="py-1.5 px-2.5 text-right text-indigo-200">
                      {day.dailyQ1KnowAvg !== null ? day.dailyQ1KnowAvg.toFixed(3) : '—'}
                    </td>
                    <td className="py-1.5 px-2.5 text-right text-purple-200">
                      {day.dailyQ2CourtAvg !== null ? day.dailyQ2CourtAvg.toFixed(3) : '—'}
                    </td>
                    <td
                      className={`py-1.5 px-2.5 text-right font-bold ${
                        day.dailyCsatAvg !== null && day.dailyCsatAvg >= csatTarget
                          ? 'text-emerald-300'
                          : 'text-amber-300'
                      }`}
                    >
                      {day.dailyCsatAvg !== null ? day.dailyCsatAvg.toFixed(3) : '—'}
                    </td>
                    <td className="py-1.5 px-2.5 text-right font-bold text-yellow-200">
                      {day.runningCsatAvg !== null ? day.runningCsatAvg.toFixed(3) : '—'}
                    </td>
                    <td
                      className={`py-1.5 px-2.5 text-right font-bold ${
                        day.dailyFcrPct !== null && day.dailyFcrPct >= fcrTargetPct
                          ? 'text-emerald-300'
                          : 'text-amber-300'
                      }`}
                    >
                      {day.dailyFcrPct !== null ? `${day.dailyFcrPct.toFixed(2)}%` : '—'}
                    </td>
                    <td className="py-1.5 px-2.5 text-right font-bold text-teal-300">
                      {day.runningFcrPct !== null ? `${day.runningFcrPct.toFixed(2)}%` : '—'}
                    </td>
                    <td
                      className={`py-1.5 px-2.5 text-right font-bold ${
                        day.dailyAgentResPct !== null && day.dailyAgentResPct >= agentResTargetPct
                          ? 'text-emerald-300'
                          : 'text-cyan-300'
                      }`}
                    >
                      {day.dailyAgentResPct !== null ? `${day.dailyAgentResPct.toFixed(2)}%` : '—'}
                    </td>
                    <td className="py-1.5 px-2.5 text-right font-bold text-cyan-200">
                      {day.runningAgentResPct !== null ? `${day.runningAgentResPct.toFixed(2)}%` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="sticky bottom-0 bg-slate-900 border-t-2 border-teal-500/50 font-mono text-[11px] font-bold">
                <tr>
                  <td className="py-2 px-3 text-teal-300 whitespace-nowrap">MTD AVERAGES / EOM</td>
                  <td className="py-2 px-2 text-right text-white">{analysis.totalSurveyRows}</td>
                  <td className="py-2 px-2 text-right text-emerald-300">{analysis.q1Count}</td>
                  <td className="py-2 px-2 text-right text-sky-300">{analysis.q2Count}</td>
                  <td className="py-2 px-2 text-right text-amber-300">{analysis.q3Count}</td>
                  <td className="py-2 px-2 text-right text-rose-300">{analysis.q4Count}</td>
                  <td className="py-2 px-2 text-right text-slate-200">{analysis.totalFcrCount}</td>
                  <td className="py-2 px-2.5 text-right text-indigo-300">
                    {analysis.q1KnowAvg !== null ? analysis.q1KnowAvg.toFixed(3) : '—'}
                  </td>
                  <td className="py-2 px-2.5 text-right text-purple-300">
                    {analysis.q2CourtAvg !== null ? analysis.q2CourtAvg.toFixed(3) : '—'}
                  </td>
                  <td className="py-2 px-2.5 text-right text-amber-300">
                    {analysis.csatCount > 0 ? analysis.mtdCsatAvg.toFixed(3) : '—'}
                  </td>
                  <td className="py-2 px-2.5 text-right text-yellow-200 whitespace-nowrap">
                    EOM ~{forecastedEomCsat.toFixed(3)}
                  </td>
                  <td className="py-2 px-2.5 text-right text-emerald-300">{analysis.mtdFcrPct.toFixed(2)}%</td>
                  <td className="py-2 px-2.5 text-right text-teal-200 whitespace-nowrap">
                    EOM ~{forecastedEomFcrPct.toFixed(2)}%
                  </td>
                  <td className="py-2 px-2.5 text-right text-cyan-300">{analysis.mtdAgentResPct.toFixed(2)}%</td>
                  <td className="py-2 px-2.5 text-right text-cyan-200">{analysis.mtdAgentResPct.toFixed(2)}%</td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[380px]">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="sticky top-0 bg-slate-900 z-10 border-b border-slate-700 text-[11px]">
                <tr>
                  <th className="py-2 px-3 text-amber-300 font-bold whitespace-nowrap">Agent Name</th>
                  <th className="py-2 px-2 text-right text-slate-300 font-bold whitespace-nowrap">Surveys</th>
                  <th className="py-2 px-2 text-right text-slate-300 font-bold whitespace-nowrap">Calls</th>
                  <th className="py-2 px-2 text-right text-sky-300 font-bold whitespace-nowrap">Take Rate</th>
                  <th className="py-2 px-2 text-right text-sky-200 font-bold whitespace-nowrap">Need (TR)</th>
                  <th className="py-2 px-2.5 text-right text-indigo-300 font-bold whitespace-nowrap">Knowledge</th>
                  <th className="py-2 px-2.5 text-right text-purple-300 font-bold whitespace-nowrap">Courteous</th>
                  <th className="py-2 px-2.5 text-right text-amber-300 font-bold whitespace-nowrap">CSAT</th>
                  <th className="py-2 px-2 text-right text-amber-200 font-bold whitespace-nowrap">Need (CSAT)</th>
                  <th className="py-2 px-2 text-right text-emerald-300 font-bold whitespace-nowrap">Q1</th>
                  <th className="py-2 px-2 text-right text-cyan-300 font-bold whitespace-nowrap">Q1+Q2</th>
                  <th className="py-2 px-2 text-right text-slate-300 font-bold whitespace-nowrap">FCR Cnt</th>
                  <th className="py-2 px-2.5 text-right text-emerald-300 font-bold whitespace-nowrap">FCR %</th>
                  <th className="py-2 px-2 text-right text-emerald-200 font-bold whitespace-nowrap">Need (FCR)</th>
                  <th className="py-2 px-2.5 text-right text-cyan-300 font-bold whitespace-nowrap" title="(Q1 + Q2) / Total FCR Returns">
                    Agent Res %
                  </th>
                  <th className="py-2 px-2 text-right text-cyan-200 font-bold whitespace-nowrap">Need (Res)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 font-mono text-[11px]">
                {filteredAgents.map(a => (
                  <tr key={a.agentName} className="hover:bg-slate-800/40">
                    <td className="py-1.5 px-3 text-white font-sans font-semibold whitespace-nowrap">{a.agentName}</td>
                    <td className="py-1.5 px-2 text-right text-slate-200">{a.surveys}</td>
                    <td className="py-1.5 px-2 text-right">
                      <input
                        type="number"
                        min="0"
                        value={manualAgentCalls[a.agentName] ?? (a.callsAnswered || '')}
                        onChange={e => {
                          const val = e.target.value;
                          setManualAgentCalls(prev => {
                            const next = { ...prev };
                            if (val === '') delete next[a.agentName];
                            else next[a.agentName] = Math.max(0, Number(val) || 0);
                            return next;
                          });
                        }}
                        placeholder="0"
                        className="w-16 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-right text-slate-200 font-mono text-[11px]"
                        title="Calls Answered (auto-matched from MTD CSV or edit manually)"
                      />
                    </td>
                    <td className="py-1.5 px-2 text-right text-sky-300">
                      {a.takeRatePct !== null ? `${a.takeRatePct.toFixed(1)}%` : '—'}
                    </td>
                    <td className="py-1.5 px-2 text-right font-bold">
                      {a.callsAnswered <= 0 ? (
                        <span className="text-slate-600">—</span>
                      ) : a.surveysNeededTakeRate === 0 ? (
                        <span className="text-emerald-400">PASS</span>
                      ) : (
                        <span className="text-amber-300">+{a.surveysNeededTakeRate}</span>
                      )}
                    </td>
                    <td className="py-1.5 px-2.5 text-right text-indigo-200 font-semibold">
                      {a.q1KnowAvg !== null ? a.q1KnowAvg.toFixed(3) : '—'}
                    </td>
                    <td className="py-1.5 px-2.5 text-right text-purple-200 font-semibold">
                      {a.q2CourtAvg !== null ? a.q2CourtAvg.toFixed(3) : '—'}
                    </td>
                    <td
                      className={`py-1.5 px-2.5 text-right font-bold ${
                        a.csatAvg !== null && a.csatAvg >= csatTarget ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {a.csatAvg !== null ? a.csatAvg.toFixed(3) : '—'}
                    </td>
                    <td className="py-1.5 px-2 text-right font-bold">
                      {a.csatCount <= 0 ? (
                        <span className="text-slate-600">—</span>
                      ) : a.surveysNeededCsat === 0 ? (
                        <span className="text-emerald-400">PASS</span>
                      ) : (
                        <span className="text-amber-300">+{a.surveysNeededCsat}</span>
                      )}
                    </td>
                    <td className="py-1.5 px-2 text-right text-emerald-300">{a.q1}</td>
                    <td className="py-1.5 px-2 text-right text-cyan-300">{a.resolvedCount}</td>
                    <td className="py-1.5 px-2 text-right text-slate-300">{a.totalFcr}</td>
                    <td
                      className={`py-1.5 px-2.5 text-right font-bold ${
                        a.fcrPct !== null && a.fcrPct >= fcrTargetPct ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {a.fcrPct !== null ? `${a.fcrPct.toFixed(2)}%` : '—'}
                    </td>
                    <td className="py-1.5 px-2 text-right font-bold">
                      {a.totalFcr <= 0 ? (
                        <span className="text-slate-600">—</span>
                      ) : a.surveysNeededFcr === 0 ? (
                        <span className="text-emerald-400">PASS</span>
                      ) : (
                        <span className="text-amber-300">+{a.surveysNeededFcr}</span>
                      )}
                    </td>
                    <td
                      className={`py-1.5 px-2.5 text-right font-bold ${
                        a.agentResPct !== null && a.agentResPct >= agentResTargetPct
                          ? 'text-emerald-300'
                          : 'text-cyan-300'
                      }`}
                    >
                      {a.agentResPct !== null ? `${a.agentResPct.toFixed(2)}%` : '—'}
                    </td>
                    <td className="py-1.5 px-2 text-right font-bold">
                      {a.totalFcr <= 0 ? (
                        <span className="text-slate-600">—</span>
                      ) : a.surveysNeededAgentRes === 0 ? (
                        <span className="text-emerald-400">PASS</span>
                      ) : (
                        <span className="text-amber-300">+{a.surveysNeededAgentRes}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="sticky bottom-0 bg-slate-900 border-t-2 border-indigo-500/50 font-mono text-[11px] font-bold">
                <tr>
                  <td className="py-2 px-3 text-indigo-300 whitespace-nowrap">TEAM AVERAGES</td>
                  <td className="py-2 px-2 text-right text-white">{analysis.totalSurveyRows}</td>
                  <td className="py-2 px-2 text-right text-slate-200">
                    {analysis.teamCallsAnswered > 0 ? analysis.teamCallsAnswered : '—'}
                  </td>
                  <td className="py-2 px-2 text-right text-sky-300">
                    {analysis.mtdTakeRatePct !== null ? `${analysis.mtdTakeRatePct.toFixed(1)}%` : '—'}
                  </td>
                  <td className="py-2 px-2 text-right text-amber-300">
                    {analysis.teamCallsAnswered > 0
                      ? analysis.neededSurveysTakeRate === 0
                        ? 'PASS'
                        : `+${analysis.neededSurveysTakeRate}`
                      : '—'}
                  </td>
                  <td className="py-2 px-2.5 text-right text-indigo-300">
                    {analysis.q1KnowAvg !== null ? analysis.q1KnowAvg.toFixed(3) : '—'}
                  </td>
                  <td className="py-2 px-2.5 text-right text-purple-300">
                    {analysis.q2CourtAvg !== null ? analysis.q2CourtAvg.toFixed(3) : '—'}
                  </td>
                  <td className="py-2 px-2.5 text-right text-amber-300">
                    {analysis.csatCount > 0 ? analysis.mtdCsatAvg.toFixed(3) : '—'}
                  </td>
                  <td className="py-2 px-2 text-right text-emerald-300">
                    {analysis.neededSurveysCsat === 0 ? 'PASS' : `+${analysis.neededSurveysCsat}`}
                  </td>
                  <td className="py-2 px-2 text-right text-emerald-300">{analysis.q1Count}</td>
                  <td className="py-2 px-2 text-right text-cyan-300">{analysis.resolvedCount}</td>
                  <td className="py-2 px-2 text-right text-slate-200">{analysis.totalFcrCount}</td>
                  <td className="py-2 px-2.5 text-right text-emerald-300">{analysis.mtdFcrPct.toFixed(2)}%</td>
                  <td className="py-2 px-2 text-right text-emerald-300">
                    {analysis.neededSurveysFcr === 0 ? 'PASS' : `+${analysis.neededSurveysFcr}`}
                  </td>
                  <td className="py-2 px-2.5 text-right text-cyan-300">{analysis.mtdAgentResPct.toFixed(2)}%</td>
                  <td className="py-2 px-2 text-right text-cyan-200">
                    {analysis.neededSurveysAgentRes === 0 ? 'PASS' : `+${analysis.neededSurveysAgentRes}`}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
