import React, { useEffect, useMemo, useState } from 'react';
import { Award, Check, Copy, Medal, Trophy } from 'lucide-react';
import { AgentProfile, LeaderCsvFileRecord } from '../../types';
import { DEFAULT_TEAM_LEAD, ParsedCsatDetailDataset } from '../../utils/bengalsMetricsStore';
import {
  AGENT_RES_PHASE_IN_OPTIONS,
  AgentResPhaseIn
} from '../../utils/deamScoringRules';
import {
  buildRecognitionLeaderboards,
  formatRecognitionShoutoutText,
  formatShortDateLabel,
  getAvailableWeekBuckets,
  RecognitionCategoryId,
  RecognitionTimeframe
} from '../../utils/csatTrendsAndRankings';

interface TopAgentsViewProps {
  csatDataset: ParsedCsatDetailDataset | null;
  csatLoading: boolean;
  mergedAgents: AgentProfile[];
  uploadedFiles: LeaderCsvFileRecord[];
  onGoToTlUpload: () => void;
}

const RANK_STYLE: Record<number, { label: string; textClass: string; rowBg: string }> = {
  1: {
    label: '#1',
    textClass: 'text-[#92400e] font-extrabold',
    rowBg: 'bg-[#fffbeb]'
  },
  2: {
    label: '#2',
    textClass: 'text-[#334155] font-bold',
    rowBg: 'bg-[#f8fafc]'
  },
  3: {
    label: '#3',
    textClass: 'text-[#9a3412] font-bold',
    rowBg: 'bg-white'
  }
};

export const TopAgentsView: React.FC<TopAgentsViewProps> = ({
  csatDataset,
  csatLoading,
  mergedAgents,
  uploadedFiles,
  onGoToTlUpload
}) => {
  const [timeframe, setTimeframe] = useState<RecognitionTimeframe>('mtd');
  const [selectedTeamLead, setSelectedTeamLead] = useState<string>(DEFAULT_TEAM_LEAD);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedWeekKey, setSelectedWeekKey] = useState<string>('');
  const [phaseIn, setPhaseIn] = useState<AgentResPhaseIn>('dec_26');
  const [activeFullBoardId, setActiveFullBoardId] = useState<RecognitionCategoryId>('kpi');
  const [copiedShoutout, setCopiedShoutout] = useState<boolean>(false);

  const availableDates = useMemo(() => csatDataset?.dates || [], [csatDataset]);
  const availableWeeks = useMemo(
    () => getAvailableWeekBuckets(availableDates),
    [availableDates]
  );

  // Sync default date & week to latest available in CSAT Detail CSV
  useEffect(() => {
    if (availableDates.length > 0 && (!selectedDate || !availableDates.includes(selectedDate))) {
      setSelectedDate(availableDates[0]);
    }
  }, [availableDates, selectedDate]);

  useEffect(() => {
    if (
      availableWeeks.length > 0 &&
      (!selectedWeekKey || !availableWeeks.some(w => w.weekKey === selectedWeekKey))
    ) {
      setSelectedWeekKey(availableWeeks[0].weekKey);
    }
  }, [availableWeeks, selectedWeekKey]);

  // Keep selectedTeamLead valid across uploaded CSVs
  useEffect(() => {
    if (!csatDataset || selectedTeamLead === 'ALL') return;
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

  const boards = useMemo(() => {
    return buildRecognitionLeaderboards({
      timeframe,
      selectedDate,
      selectedWeekKey,
      teamLead: selectedTeamLead,
      csatRows: csatDataset?.rows || [],
      mergedAgents,
      uploadedFiles,
      phaseIn
    });
  }, [
    timeframe,
    selectedDate,
    selectedWeekKey,
    selectedTeamLead,
    csatDataset,
    mergedAgents,
    uploadedFiles,
    phaseIn
  ]);

  const timeframeLabel = useMemo(() => {
    if (timeframe === 'daily') {
      return selectedDate ? `Daily · ${formatShortDateLabel(selectedDate)}` : 'Daily';
    }
    if (timeframe === 'weekly') {
      const wk = availableWeeks.find(w => w.weekKey === selectedWeekKey);
      return wk ? `Weekly · ${wk.label}` : 'Weekly';
    }
    return 'Month-to-Date (MTD)';
  }, [timeframe, selectedDate, selectedWeekKey, availableWeeks]);

  // Count how many #1 and Top-3 podium finishes each agent earned across all 7 categories
  const overallHonorees = useMemo(() => {
    const counts = new Map<
      string,
      { agentName: string; firstPlaces: string[]; podiumCount: number; points: number }
    >();

    for (const board of boards) {
      board.top3.forEach(entry => {
        const key = entry.agentName.toLowerCase();
        let rec = counts.get(key);
        if (!rec) {
          rec = { agentName: entry.agentName, firstPlaces: [], podiumCount: 0, points: 0 };
          counts.set(key, rec);
        }
        rec.podiumCount += 1;
        rec.points += entry.rank === 1 ? 3 : entry.rank === 2 ? 2 : 1;
        if (entry.rank === 1) {
          rec.firstPlaces.push(board.title.replace(/^Top 3\s+/, ''));
        }
      });
    }

    return Array.from(counts.values())
      .sort((a, b) => b.points - a.points || b.firstPlaces.length - a.firstPlaces.length)
      .slice(0, 3);
  }, [boards]);

  const activeFullBoard = useMemo(
    () => boards.find(b => b.id === activeFullBoardId) || boards[0],
    [boards, activeFullBoardId]
  );

  const handleCopyShoutout = async () => {
    const text = formatRecognitionShoutoutText(
      boards,
      timeframeLabel,
      selectedTeamLead === 'ALL' ? 'All Teams' : selectedTeamLead
    );
    try {
      await navigator.clipboard.writeText(text);
      setCopiedShoutout(true);
      window.setTimeout(() => setCopiedShoutout(false), 2500);
    } catch {
      // Fallback for restricted clipboard contexts
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedShoutout(true);
      window.setTimeout(() => setCopiedShoutout(false), 2500);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#d5deeb]">
        <div>
          <p className="text-[13px] font-extrabold uppercase tracking-[0.09em] text-[#204f9e]">
            Top Agents Recognition
          </p>
          <h2 className="text-[clamp(1.4rem,3vw,2rem)] font-extrabold leading-[1.15] text-[#17243a] mt-1">
            Top 3 Performers Across KPI, Quality &amp; Sales
          </h2>
          <p className="text-sm text-[#495d77] mt-1">
            Recognizing top performers in CSAT, FCR, AHT, Overall KPI, Total Sales, ACQ, and
            Renewal · {timeframeLabel}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyShoutout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold rounded-lg bg-[#204f9e] text-white hover:bg-[#173f83] transition-colors cursor-pointer whitespace-nowrap"
          >
            {copiedShoutout ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copiedShoutout ? 'Shoutout Copied' : 'Copy Shoutout'}</span>
          </button>
          <button
            type="button"
            onClick={onGoToTlUpload}
            className="px-3.5 py-2 text-sm font-semibold rounded-lg bg-[#f1f5fb] border border-[#d5deeb] text-[#204f9e] hover:bg-[#e5effd] transition-colors cursor-pointer whitespace-nowrap"
          >
            Upload CSVs
          </button>
        </div>
      </div>

      {/* Timeframe & Filter Toolbar */}
      <div className="bg-[#f1f5fb] border border-[#d5deeb] rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* MTD / Weekly / Daily segmented control */}
          <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#d5deeb] rounded-lg">
            {(
              [
                { id: 'mtd', label: 'MTD' },
                { id: 'weekly', label: 'Weekly' },
                { id: 'daily', label: 'Daily' }
              ] as Array<{ id: RecognitionTimeframe; label: string }>
            ).map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTimeframe(item.id)}
                className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  timeframe === item.id
                    ? 'bg-[#204f9e] text-white'
                    : 'text-[#17243a] hover:bg-[#eef2f7]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor="top-agents-phasein"
              className="text-xs font-bold text-[#495d77] whitespace-nowrap"
            >
              KPI Res Phase-in:
            </label>
            <select
              id="top-agents-phasein"
              value={phaseIn}
              onChange={e => setPhaseIn(e.target.value as AgentResPhaseIn)}
              className="rounded-lg border border-[#d5deeb] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#17243a]"
            >
              {AGENT_RES_PHASE_IN_OPTIONS.map(opt => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
          <div>
            <label
              htmlFor="top-agents-tl"
              className="block text-xs font-bold uppercase tracking-[0.06em] text-[#495d77] mb-1"
            >
              CSAT &amp; FCR Team Scope
            </label>
            <select
              id="top-agents-tl"
              value={selectedTeamLead}
              onChange={e => setSelectedTeamLead(e.target.value)}
              className="w-full rounded-lg border border-[#d5deeb] bg-white px-3 py-2 text-sm text-[#17243a]"
            >
              <option value="ALL">All Teams (CSAT Detail)</option>
              {(csatDataset?.teamLeads || []).map(tl => (
                <option key={tl} value={tl}>
                  {tl}
                </option>
              ))}
            </select>
          </div>

          {timeframe === 'weekly' && (
            <div>
              <label
                htmlFor="top-agents-week"
                className="block text-xs font-bold uppercase tracking-[0.06em] text-[#495d77] mb-1"
              >
                Select Week
              </label>
              <select
                id="top-agents-week"
                value={selectedWeekKey}
                onChange={e => setSelectedWeekKey(e.target.value)}
                className="w-full rounded-lg border border-[#d5deeb] bg-white px-3 py-2 text-sm text-[#17243a]"
              >
                {availableWeeks.map(wk => (
                  <option key={wk.weekKey} value={wk.weekKey}>
                    {wk.label} ({wk.dates.length} days)
                  </option>
                ))}
              </select>
            </div>
          )}

          {timeframe === 'daily' && (
            <div>
              <label
                htmlFor="top-agents-date"
                className="block text-xs font-bold uppercase tracking-[0.06em] text-[#495d77] mb-1"
              >
                Select Date
              </label>
              <select
                id="top-agents-date"
                value={selectedDate}
                onChange={e => setSelectedDate(e.target.value)}
                className="w-full rounded-lg border border-[#d5deeb] bg-white px-3 py-2 text-sm text-[#17243a]"
              >
                {availableDates.map(d => (
                  <option key={d} value={d}>
                    {d} ({formatShortDateLabel(d)})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex flex-col justify-end">
            <p className="text-xs text-[#495d77] bg-white border border-[#d5deeb] rounded-lg px-3 py-2.5 truncate">
              CSAT source:{' '}
              <span className="font-semibold text-[#17243a]">
                {csatDataset ? csatDataset.sourceName : csatLoading ? 'Loading…' : 'Not loaded'}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Overall Multi-Category Recognition Spotlight */}
      {overallHonorees.length > 0 && (
        <section className="bg-[#142541] text-white rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#f59e0b]" />
              <h3 className="text-base font-extrabold tracking-tight">
                Overall Standout Performers · {timeframeLabel}
              </h3>
            </div>
            <span className="text-xs text-[#a9caff]">
              Ranked by total Top-3 podium finishes across all 7 categories
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {overallHonorees.map((honoree, idx) => (
              <div
                key={honoree.agentName}
                className="bg-white/10 border border-white/15 rounded-lg p-3.5 space-y-1"
              >
                <div className="flex items-center justify-between text-xs text-[#a9caff]">
                  <span className="font-bold">
                    {idx === 0 ? '1st Overall' : idx === 1 ? '2nd Overall' : '3rd Overall'}
                  </span>
                  <span className="tabular-nums font-semibold">
                    {honoree.podiumCount} Top-3 finish{honoree.podiumCount === 1 ? '' : 'es'}
                  </span>
                </div>
                <p className="text-base font-extrabold text-white truncate">{honoree.agentName}</p>
                <p className="text-xs text-slate-300">
                  {honoree.firstPlaces.length > 0
                    ? `#1 in ${honoree.firstPlaces.join(', ')}`
                    : `${honoree.points} recognition points across categories`}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 7 Category Top-3 Recognition Boards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {boards.map(board => (
          <div
            key={board.id}
            className="bg-white border border-[#d5deeb] rounded-xl overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="px-4 py-3 bg-[#f1f5fb] border-b border-[#d5deeb] flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-[#142541] flex items-center gap-1.5">
                    {board.id === 'kpi' || board.id === 'sales' ? (
                      <Trophy className="w-4 h-4 text-[#204f9e]" />
                    ) : board.id === 'csat' || board.id === 'fcr' ? (
                      <Award className="w-4 h-4 text-[#137333]" />
                    ) : (
                      <Medal className="w-4 h-4 text-[#b45309]" />
                    )}
                    <span>{board.title}</span>
                  </h3>
                  <p className="text-xs text-[#495d77] mt-0.5">{board.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveFullBoardId(board.id)}
                  className="text-xs font-semibold text-[#204f9e] hover:underline cursor-pointer bg-transparent border-0 p-0 whitespace-nowrap"
                >
                  Full list
                </button>
              </div>

              {board.top3.length === 0 ? (
                <div className="p-5 text-center text-xs text-[#495d77]">
                  No qualifying entries for this period.
                </div>
              ) : (
                <div className="divide-y divide-[#e5ecf5]">
                  {board.top3.map(entry => {
                    const style = RANK_STYLE[entry.rank] || RANK_STYLE[3];
                    return (
                      <div
                        key={`${board.id}-${entry.agentName}`}
                        className={`px-4 py-3 flex items-center justify-between gap-3 ${style.rowBg}`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className={`text-xs tabular-nums w-6 shrink-0 ${style.textClass}`}>
                              {style.label}
                            </span>
                            <span className="text-sm font-bold text-[#17243a] truncate">
                              {entry.agentName}
                            </span>
                          </div>
                          <p className="text-xs text-[#495d77] pl-8 truncate">
                            {entry.tenureLabel} · {entry.secondaryDetail}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-base font-extrabold text-[#142541] tabular-nums">
                            {entry.formattedValue}
                          </p>
                          <p className="text-[11px] text-[#64748b]">{board.unitLabel}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="px-4 py-2 bg-[#f9fbfe] border-t border-[#e5ecf5] text-[11px] text-[#64748b] truncate">
              {board.sourceNote}
            </div>
          </div>
        ))}
      </section>

      {/* Full Roster Ranking Drilldown Table */}
      {activeFullBoard && (
        <section className="space-y-3 pt-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#17243a]">
                Full Rankings — {activeFullBoard.title.replace(/^Top 3\s+/, '')} (
                {activeFullBoard.allRanked.length})
              </h3>
              <p className="text-xs text-[#495d77]">{activeFullBoard.sourceNote}</p>
            </div>

            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#eef2f7] border border-[#d5deeb] rounded-lg">
              {boards.map(b => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setActiveFullBoardId(b.id)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    activeFullBoardId === b.id
                      ? 'bg-[#204f9e] text-white'
                      : 'text-[#17243a] hover:bg-white'
                  }`}
                >
                  {b.title.replace(/^Top 3\s+/, '')}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto border border-[#d5deeb] rounded-xl bg-white">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-[#f1f5fb] border-b border-[#d5deeb] text-[11px] font-bold uppercase tracking-[0.04em] text-[#495d77]">
                  <th className="py-2.5 px-3 w-14">Rank</th>
                  <th className="py-2.5 px-3">Agent</th>
                  <th className="py-2.5 px-3">Tenure / Team</th>
                  <th className="py-2.5 px-3 text-right">{activeFullBoard.unitLabel}</th>
                  <th className="py-2.5 px-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5ecf5]">
                {activeFullBoard.allRanked.map(entry => (
                  <tr
                    key={`${activeFullBoard.id}-full-${entry.agentName}`}
                    className={entry.rank <= 3 ? 'bg-[#f8fbff]' : 'hover:bg-[#f8fbff]'}
                  >
                    <td className="py-2.5 px-3 tabular-nums font-extrabold text-[#142541]">
                      #{entry.rank}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-[#17243a] whitespace-nowrap">
                      {entry.agentName}
                    </td>
                    <td className="py-2.5 px-3 text-[#495d77] whitespace-nowrap">
                      {entry.tenureLabel}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums font-extrabold text-[#204f9e] whitespace-nowrap">
                      {entry.formattedValue}
                    </td>
                    <td className="py-2.5 px-3 text-[#495d77]">{entry.secondaryDetail}</td>
                  </tr>
                ))}
                {activeFullBoard.allRanked.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-[#495d77]">
                      No agents match the selected period and team filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
