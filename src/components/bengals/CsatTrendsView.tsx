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
import { DEFAULT_TEAM_LEAD, ParsedCsatDetailDataset } from '../../utils/bengalsMetricsStore';
import {
  buildAgentTrajectories,
  buildCsatTrendSeries,
  TrendGranularity
} from '../../utils/csatTrendsAndRankings';

interface CsatTrendsViewProps {
  csatDataset: ParsedCsatDetailDataset | null;
  csatLoading: boolean;
  csatError: string;
  onGoToTlUpload: () => void;
}

type TrendMode = 'team' | 'agent';

function formatDelta(val: number | null, suffix = '', digits = 2): string {
  if (val === null) return '—';
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(digits)}${suffix}`;
}

export const CsatTrendsView: React.FC<CsatTrendsViewProps> = ({
  csatDataset,
  csatLoading,
  csatError,
  onGoToTlUpload
}) => {
  const [trendMode, setTrendMode] = useState<TrendMode>('team');
  const [granularity, setGranularity] = useState<TrendGranularity>('daily');
  const [selectedTeamLead, setSelectedTeamLead] = useState<string>(DEFAULT_TEAM_LEAD);
  const [selectedAgent, setSelectedAgent] = useState<string>('');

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

  // Auto-select first agent when switching into Agent Trend mode
  useEffect(() => {
    if (trendMode === 'agent' && availableAgents.length > 0) {
      if (!selectedAgent || !availableAgents.includes(selectedAgent)) {
        setSelectedAgent(availableAgents[0]);
      }
    }
  }, [trendMode, availableAgents, selectedAgent]);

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

  // Latest vs Previous non-empty periods for delta cards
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

    const bestCsatPeriod = [...populated]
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
          {/* Team Trend vs Agent Trend */}
          <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#d5deeb] rounded-lg">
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
          </div>

          {/* Daily vs Weekly Granularity */}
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
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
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
              <option value="ALL">All Teams ({csatDataset.rows.length.toLocaleString()} surveys)</option>
              {csatDataset.teamLeads.map(tl => (
                <option key={tl} value={tl}>
                  {tl}
                </option>
              ))}
            </select>
          </div>

          {trendMode === 'agent' ? (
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
        </div>
      </div>

      {/* Latest Period Delta Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-[#d5deeb] rounded-xl p-4">
          <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#495d77]">
            Latest {granularity === 'weekly' ? 'Week' : 'Day'} CSAT
          </p>
          <p className="text-2xl font-extrabold text-[#17243a] mt-1 tabular-nums">
            {latestComparison.latest?.csat !== null && latestComparison.latest?.csat !== undefined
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
            {latestComparison.latest?.fcrPct !== null && latestComparison.latest?.fcrPct !== undefined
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
              ? `${latestComparison.bestCsatPeriod.shortLabel} (${latestComparison.bestCsatPeriod.csat?.toFixed(2)})`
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
          <span className="text-xs text-[#495d77] tabular-nums">
            {series.length} {granularity === 'weekly' ? 'weeks' : 'days'}
          </span>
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
                  label={{ value: '4.93 Target', position: 'insideTopRight', fill: '#137333', fontSize: 11 }}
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
              Bars show survey count per {granularity === 'weekly' ? 'week' : 'day'} · Lines track
              FCR % and Agent Resolution % (Dec-26 qualifier line at 83%)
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
                  label={{ value: '83% Res Qual', position: 'insideTopRight', fill: '#b45309', fontSize: 11 }}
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
              {trajectories.splitLabel} · Click any agent name to inspect their chart above.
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
                    <td className="py-2.5 px-3 text-[#495d77] whitespace-nowrap">{row.teamLead}</td>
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
                      : `${row.csatDelta > 0 ? 'Up ' : row.csatDelta < 0 ? 'Down ' : 'Flat '}${formatDelta(
                          row.csatDelta,
                          '',
                          2
                        )}`}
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
                      : `${row.fcrDelta > 0 ? 'Up ' : row.fcrDelta < 0 ? 'Down ' : 'Flat '}${formatDelta(
                          row.fcrDelta,
                          '%',
                          1
                        )}`}
                  </td>
                  <td className="py-2.5 px-2.5 text-right tabular-nums font-semibold text-[#204f9e]">
                    {row.overallAgentResPct !== null ? `${row.overallAgentResPct.toFixed(1)}%` : '—'}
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
                  <td className="py-2 px-2.5 text-right tabular-nums text-[#17243a]">{p.surveys}</td>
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
    </div>
  );
};
