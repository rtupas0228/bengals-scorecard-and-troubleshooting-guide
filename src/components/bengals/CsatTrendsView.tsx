import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { CheckCircle2, XCircle } from 'lucide-react';
import { AgentProfile } from '../../types';
import { DEFAULT_TEAM_LEAD, ParsedCsatDetailDataset } from '../../utils/bengalsMetricsStore';
import { getCanonicalAgentKey } from '../../utils/agentDirectory';
import {
  AGENT_RES_PHASE_IN_OPTIONS,
  AgentResPhaseIn
} from '../../utils/deamScoringRules';
import {
  buildAgentTrajectories,
  buildCsatTrendSeries,
  buildIndividualPassFailTimeline,
  IndividualMetricKey,
  IndividualPassFailPoint,
  IndividualTrendScale,
  TrendGranularity
} from '../../utils/csatTrendsAndRankings';

interface CsatTrendsViewProps {
  csatDataset: ParsedCsatDetailDataset | null;
  csatLoading: boolean;
  csatError: string;
  mergedAgents?: AgentProfile[];
  onGoToTlUpload: () => void;
}

type TrendMode = 'team' | 'agent' | 'individual';
type PassFailStatusFilter = 'all' | 'fail' | 'pass';

function formatDelta(val: number | null, suffix = '', digits = 2): string {
  if (val === null) return '—';
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(digits)}${suffix}`;
}

function formatIndividualValue(value: number | null, metric: IndividualMetricKey): string {
  if (value === null) return '—';
  if (metric === 'csat') return value.toFixed(2);
  return `${value.toFixed(1)}%`;
}

export const CsatTrendsView: React.FC<CsatTrendsViewProps> = ({
  csatDataset,
  csatLoading,
  csatError,
  mergedAgents = [],
  onGoToTlUpload
}) => {
  const [trendMode, setTrendMode] = useState<TrendMode>('team');
  const [granularity, setGranularity] = useState<TrendGranularity>('daily');
  const [selectedTeamLead, setSelectedTeamLead] = useState<string>(DEFAULT_TEAM_LEAD);
  const [selectedAgent, setSelectedAgent] = useState<string>('');

  // Individual Pass / Fail Line controls
  const [individualMetric, setIndividualMetric] = useState<IndividualMetricKey>('csat');
  const [individualScale, setIndividualScale] = useState<IndividualTrendScale>('daily');
  const [phaseIn, setPhaseIn] = useState<AgentResPhaseIn>('dec_26');
  const [statusFilter, setStatusFilter] = useState<PassFailStatusFilter>('all');
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);

  // Keep selectedTeamLead valid when a newly uploaded CSAT CSV has different TLs
  useEffect(() => {
    if (!csatDataset) return;
    if (selectedTeamLead === 'ALL') return;
    const match = csatDataset.teamLeads.find(
      tl => tl.toLowerCase() === selectedTeamLead.toLowerCase()
    );
    if (match) {
      if (match !== selectedTeamLead) setSelectedTeamLead(match);
    } else if (csatDataset.teamLeads.length > 0) {
      const def = csatDataset.teamLeads.find(
        tl => tl.toLowerCase() === DEFAULT_TEAM_LEAD.toLowerCase()
      );
      setSelectedTeamLead(def || 'ALL');
    } else {
      setSelectedTeamLead('ALL');
    }
  }, [csatDataset, selectedTeamLead]);

  const availableAgents = useMemo(() => {
    if (!csatDataset) return [];
    const set = new Set<string>();
    for (const r of csatDataset.rows) {
      if (
        selectedTeamLead !== 'ALL' &&
        r.teamLead.toLowerCase() !== selectedTeamLead.toLowerCase()
      ) {
        continue;
      }
      if (r.agentName && r.agentName !== 'Unassigned') set.add(r.agentName);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [csatDataset, selectedTeamLead]);

  // Auto-select first agent when entering Agent Trend or Individual Pass/Fail mode
  useEffect(() => {
    if ((trendMode === 'agent' || trendMode === 'individual') && availableAgents.length > 0) {
      if (!selectedAgent || !availableAgents.includes(selectedAgent)) {
        setSelectedAgent(availableAgents[0]);
      }
    }
  }, [trendMode, availableAgents, selectedAgent]);

  // Reset selected day filter whenever agent, metric, or scale changes
  useEffect(() => {
    setSelectedDayKey(null);
  }, [selectedAgent, individualMetric, individualScale, selectedTeamLead]);

  // Lookup agent tenureDays from mergedAgents for accurate DEAM Pass/Fail thresholds
  const selectedAgentTenureDays = useMemo(() => {
    if (!selectedAgent) return 365;
    const key = getCanonicalAgentKey(selectedAgent);
    const match = mergedAgents.find(a => getCanonicalAgentKey(a.name) === key);
    return match?.tenureDays ?? 365;
  }, [mergedAgents, selectedAgent]);

  const activeAgentFilter = trendMode === 'agent' && selectedAgent ? selectedAgent : 'ALL';

  const series = useMemo(() => {
    if (!csatDataset) return [];
    return buildCsatTrendSeries(csatDataset.rows, {
      teamLead: selectedTeamLead,
      agentName: activeAgentFilter,
      granularity
    });
  }, [csatDataset, selectedTeamLead, activeAgentFilter, granularity]);

  const trajectories = useMemo(() => {
    if (!csatDataset) return { rows: [], splitLabel: '' };
    return buildAgentTrajectories(csatDataset.rows, selectedTeamLead);
  }, [csatDataset, selectedTeamLead]);

  const individualTimeline = useMemo(() => {
    if (!csatDataset || !selectedAgent) return null;
    return buildIndividualPassFailTimeline({
      rows: csatDataset.rows,
      teamLead: selectedTeamLead,
      agentName: selectedAgent,
      metric: individualMetric,
      scale: individualScale,
      tenureDays: selectedAgentTenureDays,
      phaseIn
    });
  }, [
    csatDataset,
    selectedTeamLead,
    selectedAgent,
    individualMetric,
    individualScale,
    selectedAgentTenureDays,
    phaseIn
  ]);

  // Filtered timestamped survey events for the Individual Pass/Fail detail log
  const filteredIndividualEvents = useMemo(() => {
    if (!individualTimeline) return [];
    return [...individualTimeline.allEvents]
      .reverse() // newest first
      .filter(evt => {
        if (selectedDayKey && evt.dateKey !== selectedDayKey) return false;
        if (statusFilter === 'fail') return evt.passed === false;
        if (statusFilter === 'pass') return evt.passed === true;
        return true;
      });
  }, [individualTimeline, selectedDayKey, statusFilter]);

  // Latest vs Previous non-empty periods for delta cards (Team & Agent vs Team modes)
  const latestComparison = useMemo(() => {
    const populated = series.filter(p => p.surveys > 0);
    if (populated.length === 0) {
      return {
        latest: null,
        prev: null,
        csatDelta: null,
        fcrDelta: null,
        resDelta: null,
        totalSurveys: 0,
        bestCsatPeriod: null
      };
    }
    const latest = populated[populated.length - 1];
    const prev = populated.length >= 2 ? populated[populated.length - 2] : null;
    const totalSurveys = populated.reduce((sum, p) => sum + p.surveys, 0);

    const csatDelta =
      latest.csat !== null && prev?.csat !== null && prev?.csat !== undefined
        ? Number((latest.csat - prev.csat).toFixed(3))
        : null;
    const fcrDelta =
      latest.fcrPct !== null && prev?.fcrPct !== null && prev?.fcrPct !== undefined
        ? Number((latest.fcrPct - prev.fcrPct).toFixed(1))
        : null;
    const resDelta =
      latest.agentResPct !== null && prev?.agentResPct !== null && prev?.agentResPct !== undefined
        ? Number((latest.agentResPct - prev.agentResPct).toFixed(1))
        : null;

    const bestCsatPeriod =
      [...populated]
        .filter(p => p.csat !== null)
        .sort((a, b) => (b.csat ?? 0) - (a.csat ?? 0) || b.surveys - a.surveys)[0] || null;

    return {
      latest,
      prev,
      csatDelta,
      fcrDelta,
      resDelta,
      totalSurveys,
      bestCsatPeriod
    };
  }, [series]);

  if (csatLoading) {
    return (
      <div className="bg-[#f1f5fb] border border-[#d5deeb] rounded-xl p-8 text-center text-sm text-[#495d77]">
        Loading CSAT Detail trend data…
      </div>
    );
  }

  if (csatError || !csatDataset) {
    return (
      <div className="bg-[#fff5f5] border border-[#f5c2c7] rounded-xl p-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#9b2c2c]">
          {csatError || 'No CSAT Detail dataset is loaded yet.'}
        </p>
        <button
          type="button"
          onClick={onGoToTlUpload}
          className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#204f9e] text-white hover:bg-[#173f83] cursor-pointer"
        >
          Upload CSAT Detail CSV
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Mode & Filter Toolbar */}
      <div className="bg-[#f1f5fb] border border-[#d5deeb] rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Team Trend vs Agent Trend vs Individual Pass/Fail Line */}
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-[#d5deeb] rounded-lg">
            <button
              type="button"
              onClick={() => setTrendMode('team')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                trendMode === 'team'
                  ? 'bg-[#204f9e] text-white'
                  : 'text-[#17243a] hover:bg-[#eef2f7]'
              }`}
            >
              Team Trend
            </button>
            <button
              type="button"
              onClick={() => setTrendMode('agent')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                trendMode === 'agent'
                  ? 'bg-[#204f9e] text-white'
                  : 'text-[#17243a] hover:bg-[#eef2f7]'
              }`}
            >
              Agent Trend vs Team
            </button>
            <button
              type="button"
              onClick={() => setTrendMode('individual')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                trendMode === 'individual'
                  ? 'bg-[#204f9e] text-white'
                  : 'text-[#17243a] hover:bg-[#eef2f7]'
              }`}
            >
              Individual Pass / Fail Line
            </button>
          </div>

          {/* Right-side scale toggle */}
          {trendMode === 'individual' ? (
            <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#d5deeb] rounded-lg">
              <button
                type="button"
                onClick={() => setIndividualScale('daily')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  individualScale === 'daily'
                    ? 'bg-[#142541] text-white'
                    : 'text-[#17243a] hover:bg-[#eef2f7]'
                }`}
              >
                By Day (Daily)
              </button>
              <button
                type="button"
                onClick={() => setIndividualScale('survey')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  individualScale === 'survey'
                    ? 'bg-[#142541] text-white'
                    : 'text-[#17243a] hover:bg-[#eef2f7]'
                }`}
              >
                By Survey Time (Day &amp; Time)
              </button>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#d5deeb] rounded-lg">
              <button
                type="button"
                onClick={() => setGranularity('daily')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  granularity === 'daily'
                    ? 'bg-[#142541] text-white'
                    : 'text-[#17243a] hover:bg-[#eef2f7]'
                }`}
              >
                Daily Trend
              </button>
              <button
                type="button"
                onClick={() => setGranularity('weekly')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  granularity === 'weekly'
                    ? 'bg-[#142541] text-white'
                    : 'text-[#17243a] hover:bg-[#eef2f7]'
                }`}
              >
                Weekly Trend
              </button>
            </div>
          )}
        </div>

        <div
          className={`grid grid-cols-1 gap-3 pt-1 ${
            trendMode === 'individual' ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2'
          }`}
        >
          <div>
            <label
              htmlFor="trends-tl-select"
              className="block text-xs font-bold uppercase tracking-[0.06em] text-[#495d77] mb-1"
            >
              Team Scope
            </label>
            <select
              id="trends-tl-select"
              value={selectedTeamLead}
              onChange={e => setSelectedTeamLead(e.target.value)}
              className="w-full rounded-lg border border-[#d5deeb] bg-white px-3 py-2 text-sm text-[#17243a]"
            >
              <option value="ALL">
                All Teams ({csatDataset.rows.length.toLocaleString()} surveys)
              </option>
              {csatDataset.teamLeads.map(tl => (
                <option key={tl} value={tl}>
                  {tl}
                </option>
              ))}
            </select>
          </div>

          {trendMode === 'agent' || trendMode === 'individual' ? (
            <div>
              <label
                htmlFor="trends-agent-select"
                className="block text-xs font-bold uppercase tracking-[0.06em] text-[#495d77] mb-1"
              >
                Select Agent
              </label>
              <select
                id="trends-agent-select"
                value={selectedAgent}
                onChange={e => setSelectedAgent(e.target.value)}
                className="w-full rounded-lg border border-[#d5deeb] bg-white px-3 py-2 text-sm text-[#17243a]"
              >
                {availableAgents.map(name => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex flex-col justify-end">
              <p className="text-xs text-[#495d77] bg-white border border-[#d5deeb] rounded-lg px-3 py-2.5">
                Source: <span className="font-semibold text-[#17243a]">{csatDataset.sourceName}</span>
                {' · '}
                {csatDataset.dates.length} active days tracked
              </p>
            </div>
          )}

          {trendMode === 'individual' && (
            <>
              <div>
                <label
                  htmlFor="individual-metric-select"
                  className="block text-xs font-bold uppercase tracking-[0.06em] text-[#495d77] mb-1"
                >
                  Metric to Track
                </label>
                <select
                  id="individual-metric-select"
                  value={individualMetric}
                  onChange={e => setIndividualMetric(e.target.value as IndividualMetricKey)}
                  className="w-full rounded-lg border border-[#d5deeb] bg-white px-3 py-2 text-sm text-[#17243a]"
                >
                  <option value="csat">Combined CSAT (Pass / Fail)</option>
                  <option value="agentRes">Agent Resolution % (Pass / Fail)</option>
                  <option value="fcr">FCR % (Pass / Fail)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="individual-phasein-select"
                  className="block text-xs font-bold uppercase tracking-[0.06em] text-[#495d77] mb-1"
                >
                  {individualMetric === 'agentRes' ? 'Resolution Phase-in' : 'Active Pass Target'}
                </label>
                {individualMetric === 'agentRes' ? (
                  <select
                    id="individual-phasein-select"
                    value={phaseIn}
                    onChange={e => setPhaseIn(e.target.value as AgentResPhaseIn)}
                    className="w-full rounded-lg border border-[#d5deeb] bg-white px-3 py-2 text-sm text-[#17243a]"
                  >
                    {AGENT_RES_PHASE_IN_OPTIONS.map(opt => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="text-xs font-semibold text-[#17243a] bg-white border border-[#d5deeb] rounded-lg px-3 py-2.5 truncate">
                    {individualTimeline?.targetLabel || '—'}
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* ================= MODE 3: INDIVIDUAL PASS / FAIL LINE TREND ================= */}
      {trendMode === 'individual' && individualTimeline && (
        <div className="space-y-6">
          {/* 4 Pass / Fail Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white border border-[#d5deeb] rounded-xl p-4">
              <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#495d77]">
                {individualScale === 'daily' ? 'Days Passed' : 'Surveys Passed'}
              </p>
              <p className="text-2xl font-extrabold text-[#137333] mt-1 tabular-nums">
                {individualTimeline.passCount} / {individualTimeline.evaluatedCount}
              </p>
              <p className="text-xs text-[#495d77] mt-1 tabular-nums">
                {individualTimeline.passRatePct !== null
                  ? `${individualTimeline.passRatePct.toFixed(1)}% pass rate`
                  : 'No scored surveys'}
                {' · '}
                {individualTimeline.tenureLabel}
              </p>
            </div>

            <div className="bg-white border border-[#d5deeb] rounded-xl p-4">
              <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#495d77]">
                {individualScale === 'daily' ? 'Days Failed' : 'Surveys Failed'}
              </p>
              <p
                className={`text-2xl font-extrabold mt-1 tabular-nums ${
                  individualTimeline.failCount > 0 ? 'text-[#b91c1c]' : 'text-[#137333]'
                }`}
              >
                {individualTimeline.failCount}
              </p>
              <p className="text-xs text-[#495d77] mt-1 truncate">
                {individualTimeline.latestFailPoint
                  ? `Latest fail: ${individualTimeline.latestFailPoint.shortLabel} (${formatIndividualValue(
                      individualTimeline.latestFailPoint.value,
                      individualMetric
                    )})`
                  : 'No failed periods recorded'}
              </p>
            </div>

            <div className="bg-white border border-[#d5deeb] rounded-xl p-4">
              <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#495d77]">
                Current Streak
              </p>
              <p
                className={`text-2xl font-extrabold mt-1 tabular-nums ${
                  individualTimeline.currentStreakType === 'PASS'
                    ? 'text-[#137333]'
                    : individualTimeline.currentStreakType === 'FAIL'
                    ? 'text-[#b91c1c]'
                    : 'text-[#17243a]'
                }`}
              >
                {individualTimeline.currentStreakCount > 0
                  ? `${individualTimeline.currentStreakCount} ${
                      individualTimeline.currentStreakType === 'PASS' ? 'Pass' : 'Fail'
                    }`
                  : '—'}
              </p>
              <p className="text-xs text-[#495d77] mt-1">
                {individualTimeline.currentStreakType === 'PASS'
                  ? `Consecutive passing ${individualScale === 'daily' ? 'days' : 'surveys'}`
                  : individualTimeline.currentStreakType === 'FAIL'
                  ? `Recent dip — review failed ${individualScale === 'daily' ? 'day' : 'survey'} below`
                  : 'No streak yet'}
              </p>
            </div>

            <div className="bg-white border border-[#d5deeb] rounded-xl p-4">
              <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#495d77]">
                Lowest Drop vs Peak
              </p>
              <p className="text-lg font-extrabold text-[#17243a] mt-1 tabular-nums">
                {individualTimeline.worstPoint
                  ? `${individualTimeline.worstPoint.shortLabel} (${formatIndividualValue(
                      individualTimeline.worstPoint.value,
                      individualMetric
                    )})`
                  : '—'}
              </p>
              <p className="text-xs text-[#495d77] mt-1 tabular-nums truncate">
                Best:{' '}
                {individualTimeline.bestPoint
                  ? `${individualTimeline.bestPoint.shortLabel} (${formatIndividualValue(
                      individualTimeline.bestPoint.value,
                      individualMetric
                    )})`
                  : '—'}
              </p>
            </div>
          </div>

          {/* Individual Pass / Fail Line Chart */}
          <section className="bg-white border border-[#d5deeb] rounded-xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#17243a]">
                  {selectedAgent} — Individual{' '}
                  {individualMetric === 'csat'
                    ? 'CSAT'
                    : individualMetric === 'agentRes'
                    ? 'Agent Resolution %'
                    : 'FCR %'}{' '}
                  Pass / Fail Line ({individualScale === 'daily' ? 'By Day' : 'By Survey Time'})
                </h3>
                <p className="text-xs text-[#495d77] mt-0.5">
                  Target: <strong className="text-[#17243a]">{individualTimeline.targetLabel}</strong>{' '}
                  · Green dot = PASS · Red dot = FAIL · Click any dot or day chip below to inspect
                  exact survey time and comments.
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 text-[#137333]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#137333] inline-block" />
                  Pass ({individualTimeline.passCount})
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#b91c1c]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#dc2626] inline-block" />
                  Fail ({individualTimeline.failCount})
                </span>
              </div>
            </div>

            {individualTimeline.points.length === 0 ? (
              <p className="py-12 text-center text-sm text-[#495d77]">
                No scored surveys available for {selectedAgent} in this dataset.
              </p>
            ) : (
              <div className="w-full h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={individualTimeline.points}
                    margin={{ top: 14, right: 24, left: 4, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="shortLabel"
                      tick={{ fontSize: 11, fill: '#495d77' }}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      domain={individualMetric === 'csat' ? [1, 5.15] : [0, 108]}
                      ticks={
                        individualMetric === 'csat'
                          ? [1, 2, 3, 4, 4.5, 4.93, 5]
                          : [0, 25, 50, 75, 83, 100]
                      }
                      tickFormatter={v => (individualMetric === 'csat' ? String(v) : `${v}%`)}
                      tick={{ fontSize: 11, fill: '#495d77' }}
                      width={46}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || payload.length === 0) return null;
                        const pt = payload[0]?.payload as IndividualPassFailPoint | undefined;
                        if (!pt) return null;
                        const isPass = pt.passed === true;
                        const isFail = pt.passed === false;
                        return (
                          <div className="bg-white border border-[#d5deeb] rounded-xl p-3 shadow-md text-xs space-y-1.5 min-w-[210px]">
                            <div className="flex items-center justify-between gap-3">
                              <span className="font-bold text-[#142541]">{pt.label}</span>
                              <span
                                className={`px-2 py-0.5 rounded font-extrabold text-[11px] ${
                                  isPass
                                    ? 'bg-[#eefaf3] text-[#137333]'
                                    : isFail
                                    ? 'bg-[#fff5f5] text-[#b91c1c]'
                                    : 'bg-[#f1f5fb] text-[#495d77]'
                                }`}
                              >
                                {pt.statusLabel}
                              </span>
                            </div>
                            <p className="text-[#495d77]">
                              Time: <strong className="text-[#17243a]">{pt.timeRangeLabel}</strong>
                            </p>
                            <p className="text-[#495d77] tabular-nums">
                              Score:{' '}
                              <strong className={isFail ? 'text-[#b91c1c]' : 'text-[#137333]'}>
                                {formatIndividualValue(pt.value, individualMetric)}
                              </strong>{' '}
                              (Target ≥ {formatIndividualValue(pt.target, individualMetric)})
                            </p>
                            <p className="text-[#495d77] tabular-nums">
                              Surveys: <strong className="text-[#17243a]">{pt.surveys}</strong> (
                              {pt.passSurveys} pass · {pt.failSurveys} fail)
                            </p>
                            <p className="text-[#64748b] tabular-nums">
                              CSAT {pt.csat !== null ? pt.csat.toFixed(2) : '—'} · FCR{' '}
                              {pt.fcrPct !== null ? `${pt.fcrPct.toFixed(1)}%` : '—'} · Res{' '}
                              {pt.agentResPct !== null ? `${pt.agentResPct.toFixed(1)}%` : '—'}
                            </p>
                          </div>
                        );
                      }}
                    />
                    <ReferenceLine
                      y={individualTimeline.target}
                      stroke="#137333"
                      strokeDasharray="5 4"
                      strokeWidth={1.6}
                      label={{
                        value: `PASS ≥ ${formatIndividualValue(
                          individualTimeline.target,
                          individualMetric
                        )}`,
                        position: 'insideTopRight',
                        fill: '#137333',
                        fontSize: 11
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="value"
                      name={`${selectedAgent} ${
                        individualMetric === 'csat'
                          ? 'CSAT'
                          : individualMetric === 'agentRes'
                          ? 'Agent Res %'
                          : 'FCR %'
                      }`}
                      stroke="#204f9e"
                      strokeWidth={2.4}
                      connectNulls
                      dot={dotProps => {
                        const { cx, cy, payload, index } = dotProps as {
                          cx?: number;
                          cy?: number;
                          payload?: IndividualPassFailPoint;
                          index?: number;
                        };
                        if (
                          typeof cx !== 'number' ||
                          typeof cy !== 'number' ||
                          !payload ||
                          payload.value === null
                        ) {
                          return <g key={`empty-${index ?? 0}`} />;
                        }
                        const isSelected = selectedDayKey === payload.dateKey;
                        const fill =
                          payload.passed === false
                            ? '#dc2626'
                            : payload.passed === true
                            ? '#137333'
                            : '#64748b';
                        const radius = isSelected ? 7.5 : payload.passed === false ? 6 : 4.5;
                        return (
                          <circle
                            key={payload.pointKey}
                            cx={cx}
                            cy={cy}
                            r={radius}
                            fill={fill}
                            stroke={isSelected ? '#142541' : '#ffffff'}
                            strokeWidth={isSelected ? 2.5 : 1.5}
                            className="cursor-pointer"
                            onClick={() =>
                              setSelectedDayKey(prev =>
                                prev === payload.dateKey ? null : payload.dateKey
                              )
                            }
                          />
                        );
                      }}
                      activeDot={{ r: 7, stroke: '#142541', strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Quick Clickable Day-by-Day Pass / Fail Strip */}
            {individualTimeline.points.length > 0 && (
              <div className="pt-2 border-t border-[#e5ecf5] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#495d77]">
                    Day-by-Day Pass / Fail Strip (click any day to inspect exact time &amp; survey)
                  </p>
                  {selectedDayKey && (
                    <button
                      type="button"
                      onClick={() => setSelectedDayKey(null)}
                      className="text-xs font-semibold text-[#204f9e] hover:underline cursor-pointer bg-transparent border-0 p-0"
                    >
                      Show all days
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {Array.from(
                    new Map(
                      individualTimeline.points.map(p => [p.dateKey, p])
                    ).values()
                  ).map(dayPt => {
                    // For survey scale, check if any survey on that day failed
                    const dayEvents = individualTimeline.allEvents.filter(
                      e => e.dateKey === dayPt.dateKey
                    );
                    const hasFailOnDay =
                      individualScale === 'daily'
                        ? dayPt.passed === false
                        : dayEvents.some(e => e.passed === false);
                    const isSelected = selectedDayKey === dayPt.dateKey;

                    return (
                      <button
                        key={dayPt.dateKey}
                        type="button"
                        onClick={() =>
                          setSelectedDayKey(prev =>
                            prev === dayPt.dateKey ? null : dayPt.dateKey
                          )
                        }
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                          isSelected
                            ? 'bg-[#142541] text-white border-[#142541]'
                            : hasFailOnDay
                            ? 'bg-[#fff5f5] text-[#b91c1c] border-[#f5c2c7] hover:bg-[#fee2e2]'
                            : 'bg-[#eefaf3] text-[#137333] border-[#b9e6cb] hover:bg-[#dcfce7]'
                        }`}
                      >
                        {hasFailOnDay ? (
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{dayPt.shortLabel.split(' ').slice(0, 2).join(' ')}</span>
                        {individualScale === 'daily' && dayPt.value !== null && (
                          <span className="opacity-85">
                            {formatIndividualValue(dayPt.value, individualMetric)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* Exact Date & Time Pass / Fail Survey Log */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#17243a]">
                  Exact Day &amp; Time Survey Log — {selectedAgent} (
                  {filteredIndividualEvents.length})
                </h3>
                <p className="text-xs text-[#495d77]">
                  {selectedDayKey
                    ? `Filtered to ${selectedDayKey} · Showing exact survey timestamps, scores, and comments.`
                    : 'Every individual survey with exact date, time of day, and Pass / Fail result.'}
                </p>
              </div>

              <div className="inline-flex items-center gap-1 p-1 bg-[#eef2f7] border border-[#d5deeb] rounded-lg">
                {(
                  [
                    { id: 'all', label: `All (${individualTimeline.allEvents.length})` },
                    {
                      id: 'fail',
                      label: `Failed Only (${
                        individualTimeline.allEvents.filter(e => e.passed === false).length
                      })`
                    },
                    {
                      id: 'pass',
                      label: `Passed Only (${
                        individualTimeline.allEvents.filter(e => e.passed === true).length
                      })`
                    }
                  ] as Array<{ id: PassFailStatusFilter; label: string }>
                ).map(item => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setStatusFilter(item.id)}
                    className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      statusFilter === item.id
                        ? item.id === 'fail'
                          ? 'bg-[#b91c1c] text-white'
                          : item.id === 'pass'
                          ? 'bg-[#137333] text-white'
                          : 'bg-[#204f9e] text-white'
                        : 'text-[#17243a] hover:bg-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto max-h-[420px] border border-[#d5deeb] rounded-xl bg-white">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="sticky top-0 bg-[#f1f5fb] border-b border-[#d5deeb]">
                  <tr className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#495d77]">
                    <th className="py-2.5 px-3">Result</th>
                    <th className="py-2.5 px-3">Day &amp; Time</th>
                    <th className="py-2.5 px-2.5 text-right">
                      {individualMetric === 'csat'
                        ? 'CSAT'
                        : individualMetric === 'agentRes'
                        ? 'Agent Res'
                        : 'FCR'}
                    </th>
                    <th className="py-2.5 px-2.5 text-right">Q1 Know</th>
                    <th className="py-2.5 px-2.5 text-right">Q2 Court</th>
                    <th className="py-2.5 px-3">FCR Response</th>
                    <th className="py-2.5 px-3">Pega Case / Category</th>
                    <th className="py-2.5 px-3">Customer Comment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e5ecf5]">
                  {filteredIndividualEvents.map(evt => {
                    const isFail = evt.passed === false;
                    const isPass = evt.passed === true;
                    return (
                      <tr
                        key={evt.id}
                        className={isFail ? 'bg-[#fff5f5]/80 hover:bg-[#fee2e2]/60' : 'hover:bg-[#f8fbff]'}
                      >
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {isFail ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-extrabold text-[11px] bg-[#fee2e2] text-[#b91c1c]">
                              <XCircle className="w-3 h-3" />
                              FAIL
                            </span>
                          ) : isPass ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-extrabold text-[11px] bg-[#dcfce7] text-[#137333]">
                              <CheckCircle2 className="w-3 h-3" />
                              PASS
                            </span>
                          ) : (
                            <span className="text-[#64748b] font-semibold">N/A</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className="font-semibold text-[#17243a]">{evt.shortDate}</span>
                          <span className="block text-[11px] text-[#495d77] tabular-nums">
                            {evt.timeLabel || evt.dateKey}
                          </span>
                        </td>
                        <td
                          className={`py-2.5 px-2.5 text-right tabular-nums font-extrabold whitespace-nowrap ${
                            isFail ? 'text-[#b91c1c]' : isPass ? 'text-[#137333]' : 'text-[#495d77]'
                          }`}
                        >
                          {formatIndividualValue(evt.value, individualMetric)}
                        </td>
                        <td className="py-2.5 px-2.5 text-right tabular-nums text-[#17243a]">
                          {evt.q1Knowledge !== null ? evt.q1Knowledge : '—'}
                        </td>
                        <td className="py-2.5 px-2.5 text-right tabular-nums text-[#17243a]">
                          {evt.q2Courtesy !== null ? evt.q2Courtesy : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-[#495d77] whitespace-nowrap">
                          {evt.fcrBucket !== '—' ? (
                            <>
                              <span className="font-semibold text-[#17243a]">{evt.fcrBucket}</span>{' '}
                              <span className="text-[11px]">({evt.fcrRaw})</span>
                            </>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className="font-semibold text-[#204f9e]">
                            {evt.pegaCase || '—'}
                          </span>
                          <span className="block text-[11px] text-[#64748b]">{evt.category}</span>
                        </td>
                        <td className="py-2.5 px-3 text-[#17243a] max-w-md">
                          {evt.comment || <span className="text-[#94a3b8]">No comment</span>}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredIndividualEvents.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-[#495d77]">
                        No surveys match this filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ================= MODES 1 & 2: TEAM TREND / AGENT VS TEAM ================= */}
      {trendMode !== 'individual' && (
        <>
          {/* Latest Period Delta Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white border border-[#d5deeb] rounded-xl p-4">
              <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#495d77]">
                Latest {granularity === 'weekly' ? 'Week' : 'Day'} CSAT
              </p>
              <p className="text-2xl font-extrabold text-[#17243a] mt-1 tabular-nums">
                {latestComparison.latest?.csat !== null &&
                latestComparison.latest?.csat !== undefined
                  ? latestComparison.latest.csat.toFixed(2)
                  : '—'}
              </p>
              <p className="text-xs text-[#495d77] mt-1 tabular-nums">
                {latestComparison.latest?.shortLabel || '—'} ·{' '}
                <span
                  className={
                    latestComparison.csatDelta === null
                      ? 'text-[#495d77]'
                      : latestComparison.csatDelta >= 0
                      ? 'text-[#137333] font-semibold'
                      : 'text-[#b91c1c] font-semibold'
                  }
                >
                  {latestComparison.csatDelta !== null
                    ? `${formatDelta(latestComparison.csatDelta, '', 2)} vs prior`
                    : 'First period'}
                </span>
              </p>
            </div>

            <div className="bg-white border border-[#d5deeb] rounded-xl p-4">
              <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#495d77]">
                Latest {granularity === 'weekly' ? 'Week' : 'Day'} FCR %
              </p>
              <p className="text-2xl font-extrabold text-[#204f9e] mt-1 tabular-nums">
                {latestComparison.latest?.fcrPct !== null &&
                latestComparison.latest?.fcrPct !== undefined
                  ? `${latestComparison.latest.fcrPct.toFixed(1)}%`
                  : '—'}
              </p>
              <p className="text-xs text-[#495d77] mt-1 tabular-nums">
                {latestComparison.fcrDelta !== null ? (
                  <span
                    className={
                      latestComparison.fcrDelta >= 0
                        ? 'text-[#137333] font-semibold'
                        : 'text-[#b91c1c] font-semibold'
                    }
                  >
                    {formatDelta(latestComparison.fcrDelta, '%', 1)} vs prior
                  </span>
                ) : (
                  'No prior comparison'
                )}
              </p>
            </div>

            <div className="bg-white border border-[#d5deeb] rounded-xl p-4">
              <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#495d77]">
                Latest Agent Res %
              </p>
              <p className="text-2xl font-extrabold text-[#17243a] mt-1 tabular-nums">
                {latestComparison.latest?.agentResPct !== null &&
                latestComparison.latest?.agentResPct !== undefined
                  ? `${latestComparison.latest.agentResPct.toFixed(1)}%`
                  : '—'}
              </p>
              <p className="text-xs text-[#495d77] mt-1 tabular-nums">
                {latestComparison.resDelta !== null ? (
                  <span
                    className={
                      latestComparison.resDelta >= 0
                        ? 'text-[#137333] font-semibold'
                        : 'text-[#b91c1c] font-semibold'
                    }
                  >
                    {formatDelta(latestComparison.resDelta, '%', 1)} vs prior
                  </span>
                ) : (
                  'No prior comparison'
                )}
              </p>
            </div>

            <div className="bg-white border border-[#d5deeb] rounded-xl p-4">
              <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#495d77]">
                Period Volume &amp; Peak
              </p>
              <p className="text-2xl font-extrabold text-[#17243a] mt-1 tabular-nums">
                {latestComparison.totalSurveys.toLocaleString()}
              </p>
              <p className="text-xs text-[#495d77] mt-1 tabular-nums">
                Peak CSAT:{' '}
                {latestComparison.bestCsatPeriod
                  ? `${latestComparison.bestCsatPeriod.shortLabel} (${latestComparison.bestCsatPeriod.csat?.toFixed(
                      2
                    )})`
                  : '—'}
              </p>
            </div>
          </div>

          {/* Chart 1: Combined CSAT Trend */}
          <section className="bg-white border border-[#d5deeb] rounded-xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[#17243a]">
                  {trendMode === 'agent'
                    ? `${selectedAgent} vs Team — Combined CSAT Trend`
                    : `${selectedTeamLead === 'ALL' ? 'All Teams' : selectedTeamLead} — Combined CSAT Trend`}
                </h3>
                <p className="text-xs text-[#495d77]">
                  Official (Knowledge + Courtesy) / 2 · Tenured 100% target line at 4.93
                </p>
              </div>
              <div className="flex items-center gap-3">
                {trendMode === 'agent' && selectedAgent && (
                  <button
                    type="button"
                    onClick={() => setTrendMode('individual')}
                    className="text-xs font-semibold text-[#204f9e] hover:underline cursor-pointer bg-transparent border-0 p-0"
                  >
                    Open {selectedAgent}&apos;s Pass / Fail Line →
                  </button>
                )}
                <span className="text-xs text-[#495d77] tabular-nums">
                  {series.length} {granularity === 'weekly' ? 'weeks' : 'days'}
                </span>
              </div>
            </div>

            {series.length === 0 ? (
              <p className="py-12 text-center text-sm text-[#495d77]">
                No dated surveys available for the current filter.
              </p>
            ) : (
              <div className="w-full h-[270px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={series} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="shortLabel"
                      tick={{ fontSize: 11, fill: '#495d77' }}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      domain={[3.5, 5.05]}
                      ticks={[3.5, 4.0, 4.5, 4.85, 4.93, 5.0]}
                      tick={{ fontSize: 11, fill: '#495d77' }}
                      width={42}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: '#d5deeb',
                        borderRadius: '10px',
                        fontSize: '12px'
                      }}
                      formatter={(value, name) => {
                        const label = String(name ?? '');
                        if (typeof value !== 'number') return ['—', label];
                        return [value.toFixed(3), label];
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <ReferenceLine
                      y={4.93}
                      stroke="#137333"
                      strokeDasharray="4 4"
                      label={{
                        value: '4.93 Target',
                        position: 'insideTopRight',
                        fill: '#137333',
                        fontSize: 11
                      }}
                    />
                    {trendMode === 'agent' && (
                      <Line
                        type="monotone"
                        dataKey="teamCsat"
                        name="Team Avg CSAT"
                        stroke="#94a3b8"
                        strokeWidth={2}
                        strokeDasharray="5 5"
                        dot={false}
                        connectNulls
                      />
                    )}
                    <Line
                      type="monotone"
                      dataKey="csat"
                      name={trendMode === 'agent' ? `${selectedAgent} CSAT` : 'Team CSAT'}
                      stroke="#204f9e"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: '#204f9e' }}
                      activeDot={{ r: 5 }}
                      connectNulls
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* Chart 2: FCR %, Agent Resolution % & Survey Volume */}
          <section className="bg-white border border-[#d5deeb] rounded-xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[#17243a]">
                  FCR %, Agent Resolution % &amp; Survey Volume Trend
                </h3>
                <p className="text-xs text-[#495d77]">
                  Bars show survey count per {granularity === 'weekly' ? 'week' : 'day'} · Lines
                  track FCR % and Agent Resolution % (Dec-26 qualifier line at 83%)
                </p>
              </div>
            </div>

            {series.length > 0 && (
              <div className="w-full h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={series} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="shortLabel"
                      tick={{ fontSize: 11, fill: '#495d77' }}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      yAxisId="pct"
                      domain={[40, 105]}
                      tickFormatter={v => `${v}%`}
                      tick={{ fontSize: 11, fill: '#495d77' }}
                      width={44}
                    />
                    <YAxis
                      yAxisId="vol"
                      orientation="right"
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      width={36}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: '#d5deeb',
                        borderRadius: '10px',
                        fontSize: '12px'
                      }}
                      formatter={(value, name) => {
                        const label = String(name ?? '');
                        if (typeof value !== 'number') return ['—', label];
                        if (label === 'Surveys') return [value, label];
                        return [`${value.toFixed(1)}%`, label];
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <ReferenceLine
                      yAxisId="pct"
                      y={83}
                      stroke="#b45309"
                      strokeDasharray="4 4"
                      label={{
                        value: '83% Res Qual',
                        position: 'insideTopRight',
                        fill: '#b45309',
                        fontSize: 11
                      }}
                    />
                    <Bar
                      yAxisId="vol"
                      dataKey="surveys"
                      name="Surveys"
                      fill="#dbeafe"
                      radius={[4, 4, 0, 0]}
                      barSize={granularity === 'weekly' ? 28 : 14}
                    />
                    <Area
                      yAxisId="pct"
                      type="monotone"
                      dataKey="agentResPct"
                      name="Agent Resolution %"
                      stroke="#137333"
                      fill="#dcfce7"
                      fillOpacity={0.35}
                      strokeWidth={2.2}
                      connectNulls
                    />
                    <Line
                      yAxisId="pct"
                      type="monotone"
                      dataKey="fcrPct"
                      name="FCR %"
                      stroke="#204f9e"
                      strokeWidth={2.2}
                      dot={{ r: 3 }}
                      connectNulls
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* Agent Momentum Matrix (Early vs Recent Period) */}
          <section className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[#17243a]">
                  Agent Trend Momentum ({trajectories.rows.length} Agents)
                </h3>
                <p className="text-xs text-[#495d77]">
                  {trajectories.splitLabel} · Click any agent name to compare vs team, or click
                  Pass/Fail to inspect individual pass/fail days and times.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto border border-[#d5deeb] rounded-xl bg-white">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-[#f1f5fb] border-b border-[#d5deeb] text-[11px] font-bold uppercase tracking-[0.04em] text-[#495d77]">
                    <th className="py-2.5 px-3">Agent</th>
                    {selectedTeamLead === 'ALL' && <th className="py-2.5 px-3">Team Lead</th>}
                    <th className="py-2.5 px-2.5 text-right">Surveys</th>
                    <th className="py-2.5 px-2.5 text-right">Early CSAT</th>
                    <th className="py-2.5 px-2.5 text-right">Recent CSAT</th>
                    <th className="py-2.5 px-2.5 text-right">CSAT Trend</th>
                    <th className="py-2.5 px-2.5 text-right">Early FCR</th>
                    <th className="py-2.5 px-2.5 text-right">Recent FCR</th>
                    <th className="py-2.5 px-2.5 text-right">FCR Trend</th>
                    <th className="py-2.5 px-2.5 text-right">Overall Res</th>
                    <th className="py-2.5 px-3 text-right">Line View</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e5ecf5]">
                  {trajectories.rows.map(row => (
                    <tr key={`${row.teamLead}-${row.agentName}`} className="hover:bg-[#f8fbff]">
                      <td className="py-2.5 px-3 font-semibold text-[#17243a] whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setTrendMode('agent');
                            setSelectedAgent(row.agentName);
                          }}
                          className="text-left font-semibold text-[#142541] hover:text-[#204f9e] hover:underline cursor-pointer bg-transparent border-0 p-0"
                        >
                          {row.agentName}
                        </button>
                      </td>
                      {selectedTeamLead === 'ALL' && (
                        <td className="py-2.5 px-3 text-[#495d77] whitespace-nowrap">
                          {row.teamLead}
                        </td>
                      )}
                      <td className="py-2.5 px-2.5 text-right tabular-nums text-[#17243a]">
                        {row.surveys}
                      </td>
                      <td className="py-2.5 px-2.5 text-right tabular-nums text-[#495d77]">
                        {row.earlyCsat !== null ? row.earlyCsat.toFixed(2) : '—'}
                      </td>
                      <td className="py-2.5 px-2.5 text-right tabular-nums font-semibold text-[#17243a]">
                        {row.recentCsat !== null ? row.recentCsat.toFixed(2) : '—'}
                      </td>
                      <td
                        className={`py-2.5 px-2.5 text-right tabular-nums font-bold ${
                          row.csatDelta === null
                            ? 'text-[#64748b]'
                            : row.csatDelta > 0
                            ? 'text-[#137333]'
                            : row.csatDelta < 0
                            ? 'text-[#b91c1c]'
                            : 'text-[#495d77]'
                        }`}
                      >
                        {row.csatDelta === null
                          ? '—'
                          : `${
                              row.csatDelta > 0 ? 'Up ' : row.csatDelta < 0 ? 'Down ' : 'Flat '
                            }${formatDelta(row.csatDelta, '', 2)}`}
                      </td>
                      <td className="py-2.5 px-2.5 text-right tabular-nums text-[#495d77]">
                        {row.earlyFcrPct !== null ? `${row.earlyFcrPct.toFixed(1)}%` : '—'}
                      </td>
                      <td className="py-2.5 px-2.5 text-right tabular-nums font-semibold text-[#17243a]">
                        {row.recentFcrPct !== null ? `${row.recentFcrPct.toFixed(1)}%` : '—'}
                      </td>
                      <td
                        className={`py-2.5 px-2.5 text-right tabular-nums font-bold ${
                          row.fcrDelta === null
                            ? 'text-[#64748b]'
                            : row.fcrDelta > 0
                            ? 'text-[#137333]'
                            : row.fcrDelta < 0
                            ? 'text-[#b91c1c]'
                            : 'text-[#495d77]'
                        }`}
                      >
                        {row.fcrDelta === null
                          ? '—'
                          : `${
                              row.fcrDelta > 0 ? 'Up ' : row.fcrDelta < 0 ? 'Down ' : 'Flat '
                            }${formatDelta(row.fcrDelta, '%', 1)}`}
                      </td>
                      <td className="py-2.5 px-2.5 text-right tabular-nums font-semibold text-[#204f9e]">
                        {row.overallAgentResPct !== null
                          ? `${row.overallAgentResPct.toFixed(1)}%`
                          : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAgent(row.agentName);
                            setTrendMode('individual');
                          }}
                          className="text-xs font-semibold text-[#204f9e] hover:underline cursor-pointer bg-transparent border-0 p-0"
                        >
                          Pass / Fail
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Period-by-Period Data Table */}
          <section className="space-y-2.5">
            <h3 className="text-base font-bold text-[#17243a]">
              {granularity === 'weekly' ? 'Weekly' : 'Daily'} Period Log
            </h3>
            <div className="overflow-x-auto max-h-[340px] border border-[#d5deeb] rounded-xl bg-white">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="sticky top-0 bg-[#f1f5fb] border-b border-[#d5deeb]">
                  <tr className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#495d77]">
                    <th className="py-2.5 px-3">Period</th>
                    <th className="py-2.5 px-2.5 text-right">Surveys</th>
                    <th className="py-2.5 px-2.5 text-right">Q1 Know</th>
                    <th className="py-2.5 px-2.5 text-right">Q2 Court</th>
                    <th className="py-2.5 px-2.5 text-right">CSAT</th>
                    <th className="py-2.5 px-2.5 text-right">FCR %</th>
                    <th className="py-2.5 px-2.5 text-right">Agent Res %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e5ecf5]">
                  {[...series].reverse().map(p => (
                    <tr key={p.periodKey} className="hover:bg-[#f8fbff]">
                      <td className="py-2 px-3 font-semibold text-[#17243a] whitespace-nowrap">
                        {p.label}
                      </td>
                      <td className="py-2 px-2.5 text-right tabular-nums text-[#17243a]">
                        {p.surveys}
                      </td>
                      <td className="py-2 px-2.5 text-right tabular-nums text-[#495d77]">
                        {p.q1KnowAvg !== null ? p.q1KnowAvg.toFixed(2) : '—'}
                      </td>
                      <td className="py-2 px-2.5 text-right tabular-nums text-[#495d77]">
                        {p.q2CourtAvg !== null ? p.q2CourtAvg.toFixed(2) : '—'}
                      </td>
                      <td className="py-2 px-2.5 text-right tabular-nums font-bold text-[#17243a]">
                        {p.csat !== null ? p.csat.toFixed(2) : '—'}
                      </td>
                      <td className="py-2 px-2.5 text-right tabular-nums font-semibold text-[#204f9e]">
                        {p.fcrPct !== null ? `${p.fcrPct.toFixed(1)}%` : '—'}
                      </td>
                      <td className="py-2 px-2.5 text-right tabular-nums font-semibold text-[#137333]">
                        {p.agentResPct !== null ? `${p.agentResPct.toFixed(1)}%` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
