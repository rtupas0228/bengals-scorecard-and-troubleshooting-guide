import React, { useEffect, useMemo, useState } from 'react';
import { AgentProfile, LeaderCsvFileRecord } from '../../types';
import {
  DEFAULT_TEAM_LEAD,
  extractScorecardAgentRows,
  ParsedCsatDetailDataset,
  summarizeCsatDetail
} from '../../utils/bengalsMetricsStore';
import { getCanonicalAgentKey } from '../../utils/agentDirectory';
import {
  OFFICIAL_MTD_SCORECARD_ROWS,
  OFFICIAL_MTD_SCORECARD_TOTAL
} from '../../yesterdayData';
import {
  AGENT_RES_PHASE_IN_OPTIONS,
  AgentResPhaseIn,
  evaluateAgentQualifiers,
  formatTenureBadge,
  getAgentPlanConfig,
  getTenurePlanFromDays
} from '../../utils/deamScoringRules';
import { AgentCalculator } from '../AgentCalculator';
import { CsatTrendsView } from './CsatTrendsView';

interface AgentMetricsViewProps {
  csatDataset: ParsedCsatDetailDataset | null;
  csatLoading: boolean;
  csatError: string;
  activeScorecardFile: LeaderCsvFileRecord | null;
  mergedAgents: AgentProfile[];
  onGoToTlUpload: () => void;
}

type AgentMetricsTab = 'mtd-scorecard' | 'csat-fcr' | 'trends' | 'calculator';
type FeedbackFilter = 'all' | 'comments' | 'opportunities';

function cellTone(passed: boolean): string {
  return passed
    ? 'bg-[#e6f4ea] text-[#137333] font-bold'
    : 'bg-[#fce8e6] text-[#b91c1c] font-bold';
}

export const AgentMetricsView: React.FC<AgentMetricsViewProps> = ({
  csatDataset,
  csatLoading,
  csatError,
  activeScorecardFile,
  mergedAgents,
  onGoToTlUpload
}) => {
  const [activeTab, setActiveTab] = useState<AgentMetricsTab>('mtd-scorecard');
  const [selectedTeamLead, setSelectedTeamLead] = useState<string>(DEFAULT_TEAM_LEAD);
  const [selectedAgent, setSelectedAgent] = useState<string>('ALL');
  const [selectedDate, setSelectedDate] = useState<string>('ALL');
  const [feedbackFilter, setFeedbackFilter] = useState<FeedbackFilter>('comments');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [visibleRowLimit, setVisibleRowLimit] = useState<number>(30);
  const [calculatorAgentId, setCalculatorAgentId] = useState<string | undefined>(undefined);
  const [mtdPhaseIn, setMtdPhaseIn] = useState<AgentResPhaseIn>('dec_26');
  const [toastMsg, setToastMsg] = useState<string>('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg(prev => (prev === msg ? '' : prev));
    }, 3500);
  };

  // Ensure default team lead matches available team leads in the loaded CSV
  useEffect(() => {
    if (!csatDataset) return;
    if (selectedTeamLead === 'ALL') return;
    const match = csatDataset.teamLeads.find(
      tl => tl.toLowerCase() === selectedTeamLead.toLowerCase()
    );
    if (match) {
      if (match !== selectedTeamLead) setSelectedTeamLead(match);
    } else if (csatDataset.teamLeads.length > 0) {
      const defaultMatch = csatDataset.teamLeads.find(
        tl => tl.toLowerCase() === DEFAULT_TEAM_LEAD.toLowerCase()
      );
      setSelectedTeamLead(defaultMatch || 'ALL');
    } else {
      setSelectedTeamLead('ALL');
    }
  }, [csatDataset, selectedTeamLead]);

  // Agents available under selected Team Lead
  const availableAgents = useMemo(() => {
    if (!csatDataset) return [];
    const set = new Set<string>();
    for (const row of csatDataset.rows) {
      if (
        selectedTeamLead !== 'ALL' &&
        row.teamLead.toLowerCase() !== selectedTeamLead.toLowerCase()
      ) {
        continue;
      }
      if (row.agentName && row.agentName !== 'Unassigned') {
        set.add(row.agentName);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [csatDataset, selectedTeamLead]);

  // Reset selectedAgent when changing team lead if agent is not in that team
  useEffect(() => {
    if (selectedAgent !== 'ALL' && !availableAgents.includes(selectedAgent)) {
      setSelectedAgent('ALL');
    }
  }, [availableAgents, selectedAgent]);

  const summary = useMemo(() => {
    if (!csatDataset) return null;
    return summarizeCsatDetail(csatDataset.rows, {
      teamLead: selectedTeamLead,
      agentName: selectedAgent,
      dateKey: selectedDate
    });
  }, [csatDataset, selectedTeamLead, selectedAgent, selectedDate]);

  const uploadedScorecardRows = useMemo(() => {
    if (!activeScorecardFile) return [];
    return extractScorecardAgentRows(activeScorecardFile);
  }, [activeScorecardFile]);

  const feedbackRows = useMemo(() => {
    if (!summary) return [];
    const q = searchQuery.trim().toLowerCase();
    return summary.filteredRows.filter(row => {
      if (feedbackFilter === 'comments' && !row.comment) return false;
      if (feedbackFilter === 'opportunities') {
        const isLowScore =
          (row.q1Knowledge !== null && row.q1Knowledge < 5) ||
          (row.q2Courtesy !== null && row.q2Courtesy < 5);
        const isUnresolved = row.fcrBucket === 'Q3' || row.fcrBucket === 'Q4';
        if (!isLowScore && !isUnresolved) return false;
      }
      if (q) {
        const hay = `${row.pegaCase} ${row.agentName} ${row.category} ${row.subcategory} ${row.comment} ${row.fcrRaw}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [summary, feedbackFilter, searchQuery]);

  const openAgentInCalculator = (agentName: string) => {
    const targetKey = getCanonicalAgentKey(agentName);
    const found = mergedAgents.find(a => getCanonicalAgentKey(a.name) === targetKey);
    if (found) {
      setCalculatorAgentId(found.id);
    }
    setActiveTab('calculator');
  };

  const formatScore = (val: number | null, digits = 2) =>
    val === null ? '—' : val.toFixed(digits);
  const formatPct = (val: number | null) =>
    val === null ? '—' : `${val.toFixed(2)}%`;

  const fcrTotal = summary?.totalFcr || 0;
  const pctOfFcr = (count: number) => (fcrTotal > 0 ? (count / fcrTotal) * 100 : 0);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#d5deeb]">
        <div>
          <p className="text-[13px] font-extrabold uppercase tracking-[0.09em] text-[#204f9e]">
            Agent Metrics
          </p>
          <h2 className="text-[clamp(1.4rem,3vw,2rem)] font-extrabold leading-[1.15] text-[#17243a] mt-1">
            MTD Scorecard, CSAT Detail &amp; Agent Calculator
          </h2>
          <p className="text-sm text-[#495d77] mt-1">
            MTD Scorecard:{' '}
            <span className="font-semibold text-[#17243a]">
              {activeScorecardFile
                ? activeScorecardFile.fileName
                : 'Official MTD Score (Dec 01–31 · 2,156 Calls)'}
            </span>
            {csatDataset && (
              <>
                {' '}
                · CSAT Detail:{' '}
                <span className="font-semibold text-[#17243a]">{csatDataset.sourceName}</span>
              </>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToTlUpload}
          className="px-3.5 py-2 text-sm font-semibold rounded-lg bg-[#f1f5fb] border border-[#d5deeb] text-[#204f9e] hover:bg-[#e5effd] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          Upload Updated CSVs (TL/SME)
        </button>
      </div>

      {/* Sub-tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#eef2f7] border border-[#d5deeb] rounded-lg">
        <button
          type="button"
          onClick={() => setActiveTab('mtd-scorecard')}
          className={`px-3.5 py-1.5 text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'mtd-scorecard'
              ? 'bg-[#204f9e] text-white'
              : 'text-[#17243a] hover:bg-white'
          }`}
        >
          MTD Scorecard
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('csat-fcr')}
          className={`px-3.5 py-1.5 text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'csat-fcr'
              ? 'bg-[#204f9e] text-white'
              : 'text-[#17243a] hover:bg-white'
          }`}
        >
          CSAT &amp; FCR Detail
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('trends')}
          className={`px-3.5 py-1.5 text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'trends'
              ? 'bg-[#204f9e] text-white'
              : 'text-[#17243a] hover:bg-white'
          }`}
        >
          Agent &amp; Team Trends
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('calculator')}
          className={`px-3.5 py-1.5 text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'calculator'
              ? 'bg-[#204f9e] text-white'
              : 'text-[#17243a] hover:bg-white'
          }`}
        >
          Agent Score &amp; Bonus Calculator
        </button>
      </div>

      {toastMsg && (
        <p
          className="text-sm font-medium text-[#204f9e] bg-[#eef5ff] border border-[#c6dbf7] rounded-lg px-3.5 py-2"
          role="status"
        >
          {toastMsg}
        </p>
      )}

      {/* TAB 1: Official MTD Scorecard */}
      {activeTab === 'mtd-scorecard' && (
        <div className="space-y-5">
          {/* Team MTD KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="bg-white border border-[#d5deeb] rounded-xl p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#495d77]">
                Voice Answered
              </p>
              <p className="text-2xl font-extrabold text-[#17243a] mt-1 tabular-nums">
                {OFFICIAL_MTD_SCORECARD_TOTAL.voiceAnswered.toLocaleString()}
              </p>
              <p className="text-xs text-[#495d77] mt-0.5 tabular-nums">
                AHT {OFFICIAL_MTD_SCORECARD_TOTAL.voiceAnsweredAht.toLocaleString()}s
              </p>
            </div>

            <div className="bg-white border border-[#d5deeb] rounded-xl p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#495d77]">
                Voice CSAT
              </p>
              <p className="text-2xl font-extrabold text-[#17243a] mt-1 tabular-nums">
                {OFFICIAL_MTD_SCORECARD_TOTAL.voiceCsat.toFixed(2)}
              </p>
              <p className="text-xs text-[#495d77] mt-0.5">Tenured Target ≥ 4.93</p>
            </div>

            <div className="bg-white border border-[#d5deeb] rounded-xl p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#495d77]">
                Agent Res / FCR
              </p>
              <p className="text-2xl font-extrabold text-[#204f9e] mt-1 tabular-nums">
                {OFFICIAL_MTD_SCORECARD_TOTAL.voiceAgentResolution.toFixed(2)}%
              </p>
              <p className="text-xs text-[#495d77] mt-0.5 tabular-nums">
                FCR {OFFICIAL_MTD_SCORECARD_TOTAL.voiceFcr.toFixed(2)}%
              </p>
            </div>

            <div className="bg-white border border-[#d5deeb] rounded-xl p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#495d77]">
                Pay to Performance
              </p>
              <p className="text-2xl font-extrabold text-[#137333] mt-1 tabular-nums">
                {OFFICIAL_MTD_SCORECARD_TOTAL.payToPerformance.toFixed(2)}%
              </p>
              <p className="text-xs text-[#495d77] mt-0.5 tabular-nums">
                Transfer {OFFICIAL_MTD_SCORECARD_TOTAL.transferPercent.toFixed(2)}%
              </p>
            </div>

            <div className="bg-white border border-[#d5deeb] rounded-xl p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#495d77]">
                Take Rate / Xfer2Sur
              </p>
              <p className="text-2xl font-extrabold text-[#17243a] mt-1 tabular-nums">
                {OFFICIAL_MTD_SCORECARD_TOTAL.voiceAnsweredTakeRate.toFixed(2)}%
              </p>
              <p className="text-xs text-[#495d77] mt-0.5 tabular-nums">
                Xfer2Sur {OFFICIAL_MTD_SCORECARD_TOTAL.transferToSurveyPercent.toFixed(2)}%
              </p>
            </div>

            <div className="bg-white border border-[#d5deeb] rounded-xl p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#495d77]">
                Post-Recoup Bookings
              </p>
              <p className="text-2xl font-extrabold text-[#137333] mt-1 tabular-nums">
                ${OFFICIAL_MTD_SCORECARD_TOTAL.bookings.toLocaleString()}
              </p>
              <p className="text-xs text-[#495d77] mt-0.5 tabular-nums">
                ACQ/Call ${OFFICIAL_MTD_SCORECARD_TOTAL.acqPerCall.toFixed(2)}
              </p>
            </div>
          </div>

          {/* Official Color-Coded MTD Scorecard Table with Tenure & Qualifiers */}
          <section className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#17243a]">
                  Official MTD Score Breakdown ({OFFICIAL_MTD_SCORECARD_ROWS.length} Agents · Tenure
                  &amp; Qualifier Aligned)
                </h3>
                <p className="text-xs text-[#495d77]">
                  Tenured (91+d): TR ≥36%, ACQ ≥$5.85 · NH 31–90d (Carlo, Jera): TR ≥29%, Res ≥82%,
                  ACQ ≥$4.00 · Click any agent to open Calculator.
                </p>
              </div>
              <div className="flex items-center gap-2 bg-[#f1f5fb] border border-[#d5deeb] rounded-lg px-2.5 py-1.5">
                <label
                  htmlFor="mtd-phase-in-select"
                  className="text-xs font-bold text-[#495d77] whitespace-nowrap"
                >
                  Tenured Res Phase-in:
                </label>
                <select
                  id="mtd-phase-in-select"
                  value={mtdPhaseIn}
                  onChange={e => setMtdPhaseIn(e.target.value as AgentResPhaseIn)}
                  className="rounded border border-[#d5deeb] bg-white px-2 py-1 text-xs font-bold text-[#17243a]"
                >
                  {AGENT_RES_PHASE_IN_OPTIONS.map(opt => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto border border-[#d5deeb] rounded-xl bg-white">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-[#142541] text-white text-[11px] font-bold uppercase tracking-[0.04em]">
                    <th className="py-3 px-3 whitespace-nowrap">Agent Name</th>
                    <th className="py-3 px-2.5 whitespace-nowrap">Tenure / Plan</th>
                    <th className="py-3 px-2 text-right whitespace-nowrap">Calls</th>
                    <th className="py-3 px-2 text-right whitespace-nowrap">AHT</th>
                    <th className="py-3 px-2 text-right whitespace-nowrap">CSAT</th>
                    <th className="py-3 px-2 text-right whitespace-nowrap">FCR</th>
                    <th className="py-3 px-2 text-right whitespace-nowrap">Agent Res</th>
                    <th className="py-3 px-2 text-right whitespace-nowrap">P2P</th>
                    <th className="py-3 px-2 text-right whitespace-nowrap">Xfer %</th>
                    <th className="py-3 px-2 text-right whitespace-nowrap">Take Rate</th>
                    <th className="py-3 px-2 text-right whitespace-nowrap">ACQ $/Call</th>
                    <th className="py-3 px-2 text-right whitespace-nowrap">Bookings</th>
                    <th className="py-3 px-2 text-center whitespace-nowrap">KPI Qual</th>
                    <th className="py-3 px-2 text-center whitespace-nowrap">Sales Qual</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d5deeb]">
                  {OFFICIAL_MTD_SCORECARD_ROWS.map(row => {
                    const plan = getTenurePlanFromDays(row.tenureDays);
                    const cfg = getAgentPlanConfig(plan, mtdPhaseIn);
                    const qEval = evaluateAgentQualifiers({
                      plan,
                      phaseIn: mtdPhaseIn,
                      surveyTakeRate: row.voiceAnsweredTakeRate,
                      acqPerCall: row.acqPerCall,
                      agentResolution: row.voiceAgentResolution,
                      xfer2Survey: row.transferToSurveyPercent
                    });
                    const isOffline = row.voiceAnswered === 0;

                    return (
                      <tr key={row.id} className="hover:brightness-[0.98] transition-all">
                        <td className="py-2.5 px-3 bg-white font-bold text-[#142541] whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openAgentInCalculator(row.canonicalName)}
                            className="text-left font-bold text-[#142541] hover:text-[#204f9e] hover:underline cursor-pointer bg-transparent border-0 p-0"
                          >
                            {row.displayName}
                          </button>
                        </td>
                        <td className="py-2.5 px-2.5 bg-white whitespace-nowrap text-[#495d77] font-semibold">
                          <span
                            className={
                              plan === 'tenured'
                                ? 'text-[#204f9e]'
                                : 'text-[#b45309]'
                            }
                          >
                            {formatTenureBadge(row.tenureDays)}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 bg-white text-right tabular-nums font-bold text-[#17243a]">
                          {row.voiceAnswered.toLocaleString()}
                        </td>
                        <td
                          className={`py-2.5 px-2 text-right tabular-nums ${
                            isOffline
                              ? 'bg-[#f8fafc] text-[#64748b]'
                              : cellTone(row.voiceAnsweredAht <= cfg.targets.ahtPass)
                          }`}
                          title={`100% AHT target for ${cfg.shortLabel}: ≤ ${cfg.targets.ahtPass}s`}
                        >
                          {row.voiceAnsweredAht.toLocaleString()}
                        </td>
                        <td
                          className={`py-2.5 px-2 text-right tabular-nums ${
                            isOffline
                              ? 'bg-[#f8fafc] text-[#64748b]'
                              : cellTone(row.voiceCsat >= cfg.targets.csatPass)
                          }`}
                          title={`100% CSAT target for ${cfg.shortLabel}: ≥ ${cfg.targets.csatPass.toFixed(2)}`}
                        >
                          {row.voiceCsat.toFixed(2)}
                        </td>
                        <td
                          className={`py-2.5 px-2 text-right tabular-nums ${
                            isOffline
                              ? 'bg-[#f8fafc] text-[#64748b]'
                              : cellTone(row.voiceFcr >= 87.0)
                          }`}
                        >
                          {row.voiceFcr.toFixed(2)}%
                        </td>
                        <td
                          className={`py-2.5 px-2 text-right tabular-nums ${
                            isOffline
                              ? 'bg-[#f8fafc] text-[#64748b]'
                              : cellTone(qEval.agentResMet)
                          }`}
                          title={`Qualifier minimum for ${cfg.shortLabel}: ≥ ${cfg.qualifiers.agentResMin.toFixed(1)}%`}
                        >
                          {row.voiceAgentResolution.toFixed(2)}%
                        </td>
                        <td
                          className={`py-2.5 px-2 text-right tabular-nums ${
                            isOffline
                              ? 'bg-[#f8fafc] text-[#64748b]'
                              : cellTone(row.payToPerformance >= 87.0)
                          }`}
                        >
                          {row.payToPerformance.toFixed(2)}%
                        </td>
                        <td
                          className={`py-2.5 px-2 text-right tabular-nums ${
                            isOffline
                              ? 'bg-[#f8fafc] text-[#64748b]'
                              : cellTone(row.transferPercent <= 13.9)
                          }`}
                        >
                          {row.transferPercent.toFixed(2)}%
                        </td>
                        <td
                          className={`py-2.5 px-2 text-right tabular-nums ${
                            isOffline
                              ? 'bg-[#f8fafc] text-[#64748b]'
                              : cellTone(qEval.takeRateMet)
                          }`}
                          title={`Qualifier minimum for ${cfg.shortLabel}: ≥ ${cfg.qualifiers.takeRateMin}%`}
                        >
                          {row.voiceAnsweredTakeRate.toFixed(2)}%
                        </td>
                        <td
                          className={`py-2.5 px-2 text-right tabular-nums ${
                            isOffline
                              ? 'bg-[#f8fafc] text-[#64748b]'
                              : cellTone(qEval.acqMet)
                          }`}
                          title={`Sales Qualifier minimum for ${cfg.shortLabel}: ≥ $${cfg.qualifiers.acqPerCallMin.toFixed(2)}`}
                        >
                          ${row.acqPerCall.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-2 bg-white text-right tabular-nums font-bold text-[#17243a]">
                          ${row.bookings.toLocaleString()}
                        </td>
                        <td
                          className={`py-2.5 px-2 text-center whitespace-nowrap ${
                            isOffline
                              ? 'bg-[#f8fafc] text-[#64748b]'
                              : cellTone(qEval.kpiBonusQualified)
                          }`}
                        >
                          {isOffline ? '—' : qEval.kpiBonusQualified ? 'Pass' : 'Miss'}
                        </td>
                        <td
                          className={`py-2.5 px-2 text-center whitespace-nowrap ${
                            isOffline
                              ? 'bg-[#f8fafc] text-[#64748b]'
                              : cellTone(qEval.salesCommissionQualified)
                          }`}
                        >
                          {isOffline ? '—' : qEval.salesCommissionQualified ? 'Pass' : 'Miss'}
                        </td>
                      </tr>
                    );
                  })}

                  {/* Total Row */}
                  <tr className="border-t-2 border-[#142541]">
                    <td className="py-3 px-3 bg-[#eef4fb] font-extrabold text-[#142541]">Total</td>
                    <td className="py-3 px-2.5 bg-[#eef4fb] text-xs font-semibold text-[#495d77] whitespace-nowrap">
                      8 Tenured · 2 NH
                    </td>
                    <td className="py-3 px-2 bg-[#eef4fb] text-right tabular-nums font-extrabold text-[#142541]">
                      {OFFICIAL_MTD_SCORECARD_TOTAL.voiceAnswered.toLocaleString()}
                    </td>
                    <td
                      className={`py-3 px-2 text-right tabular-nums font-extrabold ${cellTone(
                        OFFICIAL_MTD_SCORECARD_TOTAL.voiceAnsweredAht <= 1000
                      )}`}
                    >
                      {OFFICIAL_MTD_SCORECARD_TOTAL.voiceAnsweredAht.toLocaleString()}
                    </td>
                    <td
                      className={`py-3 px-2 text-right tabular-nums font-extrabold ${cellTone(
                        OFFICIAL_MTD_SCORECARD_TOTAL.voiceCsat >= 4.93
                      )}`}
                    >
                      {OFFICIAL_MTD_SCORECARD_TOTAL.voiceCsat.toFixed(2)}
                    </td>
                    <td
                      className={`py-3 px-2 text-right tabular-nums font-extrabold ${cellTone(
                        OFFICIAL_MTD_SCORECARD_TOTAL.voiceFcr >= 87.0
                      )}`}
                    >
                      {OFFICIAL_MTD_SCORECARD_TOTAL.voiceFcr.toFixed(2)}%
                    </td>
                    <td
                      className={`py-3 px-2 text-right tabular-nums font-extrabold ${cellTone(
                        OFFICIAL_MTD_SCORECARD_TOTAL.voiceAgentResolution >= 83.0
                      )}`}
                    >
                      {OFFICIAL_MTD_SCORECARD_TOTAL.voiceAgentResolution.toFixed(2)}%
                    </td>
                    <td
                      className={`py-3 px-2 text-right tabular-nums font-extrabold ${cellTone(
                        OFFICIAL_MTD_SCORECARD_TOTAL.payToPerformance >= 87.0
                      )}`}
                    >
                      {OFFICIAL_MTD_SCORECARD_TOTAL.payToPerformance.toFixed(2)}%
                    </td>
                    <td
                      className={`py-3 px-2 text-right tabular-nums font-extrabold ${cellTone(
                        OFFICIAL_MTD_SCORECARD_TOTAL.transferPercent <= 13.9
                      )}`}
                    >
                      {OFFICIAL_MTD_SCORECARD_TOTAL.transferPercent.toFixed(2)}%
                    </td>
                    <td
                      className={`py-3 px-2 text-right tabular-nums font-extrabold ${cellTone(
                        OFFICIAL_MTD_SCORECARD_TOTAL.voiceAnsweredTakeRate >= 36.0
                      )}`}
                    >
                      {OFFICIAL_MTD_SCORECARD_TOTAL.voiceAnsweredTakeRate.toFixed(2)}%
                    </td>
                    <td
                      className={`py-3 px-2 text-right tabular-nums font-extrabold ${cellTone(
                        OFFICIAL_MTD_SCORECARD_TOTAL.acqPerCall >= 5.85
                      )}`}
                    >
                      ${OFFICIAL_MTD_SCORECARD_TOTAL.acqPerCall.toFixed(2)}
                    </td>
                    <td className="py-3 px-2 bg-[#eef4fb] text-right tabular-nums font-extrabold text-[#142541]">
                      ${OFFICIAL_MTD_SCORECARD_TOTAL.bookings.toLocaleString()}
                    </td>
                    <td colSpan={2} className="py-3 px-2 bg-[#eef4fb] text-center text-xs font-bold text-[#495d77]">
                      Dec 01–31 MTD
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Uploaded Scorecard CSV Overlay (if TL/SME uploaded a newer file) */}
          {activeScorecardFile && uploadedScorecardRows.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[#17243a]">
                  Uploaded Scorecard CSV ({activeScorecardFile.fileName})
                </h3>
                <span className="text-xs text-[#495d77]">
                  Uploaded {activeScorecardFile.reportDate}
                </span>
              </div>
              <div className="overflow-x-auto border border-[#d5deeb] rounded-xl bg-white">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="bg-[#f1f5fb] border-b border-[#d5deeb] text-xs font-bold uppercase tracking-[0.04em] text-[#495d77]">
                      <th className="py-2.5 px-3">Agent</th>
                      <th className="py-2.5 px-2.5 text-right">Calls</th>
                      <th className="py-2.5 px-2.5 text-right">AHT</th>
                      <th className="py-2.5 px-2.5 text-right">CSAT</th>
                      <th className="py-2.5 px-2.5 text-right">FCR %</th>
                      <th className="py-2.5 px-2.5 text-right">Agent Res</th>
                      <th className="py-2.5 px-2.5 text-right">P2P %</th>
                      <th className="py-2.5 px-2.5 text-right">Transfer %</th>
                      <th className="py-2.5 px-2.5 text-right">Take Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e5ecf5]">
                    {uploadedScorecardRows.map((row, i) => (
                      <tr key={`${row.agentName}-${i}`} className="hover:bg-[#f8fbff]">
                        <td className="py-2 px-3 font-semibold text-[#17243a] whitespace-nowrap">
                          {row.agentName}
                        </td>
                        <td className="py-2 px-2.5 text-right tabular-nums">
                          {row.callsAnswered ?? '—'}
                        </td>
                        <td className="py-2 px-2.5 text-right tabular-nums">
                          {row.aht !== undefined ? `${row.aht}s` : '—'}
                        </td>
                        <td className="py-2 px-2.5 text-right tabular-nums">
                          {row.csat !== undefined ? row.csat.toFixed(2) : '—'}
                        </td>
                        <td className="py-2 px-2.5 text-right tabular-nums">
                          {row.fcrPct !== undefined ? `${row.fcrPct.toFixed(2)}%` : '—'}
                        </td>
                        <td className="py-2 px-2.5 text-right tabular-nums">
                          {row.agentResPct !== undefined ? `${row.agentResPct.toFixed(2)}%` : '—'}
                        </td>
                        <td className="py-2 px-2.5 text-right tabular-nums">
                          {row.p2pPct !== undefined ? `${row.p2pPct.toFixed(2)}%` : '—'}
                        </td>
                        <td className="py-2 px-2.5 text-right tabular-nums">
                          {row.transferPct !== undefined ? `${row.transferPct.toFixed(2)}%` : '—'}
                        </td>
                        <td className="py-2 px-2.5 text-right tabular-nums">
                          {row.takeRatePct !== undefined ? `${row.takeRatePct.toFixed(2)}%` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 2: Agent Calculator */}
      {activeTab === 'calculator' && (
        <div className="space-y-3">
          <div className="bg-[#f1f5fb] border border-[#d5deeb] rounded-xl px-4 py-3 text-sm text-[#495d77]">
            Agent Calculator is pre-synced with the latest official MTD Scorecard
            {activeScorecardFile ? ` and ${activeScorecardFile.fileName}` : ''}. Select any agent
            below or adjust inputs to simulate KPI scores and payouts.
          </div>
          <div className="rounded-xl bg-slate-950 p-4 border border-[#d5deeb]">
            <AgentCalculator
              agents={mergedAgents}
              onShowToast={showToast}
              initialAgentId={calculatorAgentId}
            />
          </div>
        </div>
      )}

      {/* TAB 2.5: Agent & Team Trends (CSAT Detail Driven) */}
      {activeTab === 'trends' && (
        <CsatTrendsView
          csatDataset={csatDataset}
          csatLoading={csatLoading}
          csatError={csatError}
          mergedAgents={mergedAgents}
          onGoToTlUpload={onGoToTlUpload}
        />
      )}

      {/* TAB 3: CSAT & FCR Detail */}
      {activeTab === 'csat-fcr' &&
        (csatLoading ? (
          <div className="bg-[#f1f5fb] border border-[#d5deeb] rounded-xl p-8 text-center text-sm text-[#495d77]">
            Loading CSAT Detail dataset…
          </div>
        ) : csatError ? (
          <div className="bg-[#fff5f5] border border-[#f5c2c7] rounded-xl p-5 text-sm text-[#9b2c2c]">
            {csatError}
          </div>
        ) : summary ? (
          <div className="space-y-6">
            {/* Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#f1f5fb] border border-[#d5deeb] rounded-xl p-4">
              <div>
                <label
                  htmlFor="agent-metrics-tl"
                  className="block text-xs font-bold uppercase tracking-[0.06em] text-[#495d77] mb-1"
                >
                  Team Lead
                </label>
                <select
                  id="agent-metrics-tl"
                  value={selectedTeamLead}
                  onChange={e => {
                    setSelectedTeamLead(e.target.value);
                    setSelectedAgent('ALL');
                    setVisibleRowLimit(30);
                  }}
                  className="w-full rounded-lg border border-[#d5deeb] bg-white px-3 py-2 text-sm text-[#17243a]"
                >
                  <option value="ALL">All Teams ({csatDataset?.rows.length || 0} surveys)</option>
                  {(csatDataset?.teamLeads || []).map(tl => (
                    <option key={tl} value={tl}>
                      {tl}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="agent-metrics-agent"
                  className="block text-xs font-bold uppercase tracking-[0.06em] text-[#495d77] mb-1"
                >
                  Agent
                </label>
                <select
                  id="agent-metrics-agent"
                  value={selectedAgent}
                  onChange={e => {
                    setSelectedAgent(e.target.value);
                    setVisibleRowLimit(30);
                  }}
                  className="w-full rounded-lg border border-[#d5deeb] bg-white px-3 py-2 text-sm text-[#17243a]"
                >
                  <option value="ALL">All Agents ({availableAgents.length})</option>
                  {availableAgents.map(name => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="agent-metrics-date"
                  className="block text-xs font-bold uppercase tracking-[0.06em] text-[#495d77] mb-1"
                >
                  Survey Date
                </label>
                <select
                  id="agent-metrics-date"
                  value={selectedDate}
                  onChange={e => {
                    setSelectedDate(e.target.value);
                    setVisibleRowLimit(30);
                  }}
                  className="w-full rounded-lg border border-[#d5deeb] bg-white px-3 py-2 text-sm text-[#17243a]"
                >
                  <option value="ALL">All Dates ({csatDataset?.dates.length || 0} days)</option>
                  {(csatDataset?.dates || []).map(d => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Primary KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
              <div className="bg-white border border-[#d5deeb] rounded-xl p-4">
                <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#495d77]">
                  Combined CSAT
                </p>
                <p className="text-2xl font-extrabold text-[#17243a] mt-1 tabular-nums">
                  {formatScore(summary.csatAvg, 2)}
                </p>
                <p className="text-xs text-[#495d77] mt-1 tabular-nums">
                  Exact {formatScore(summary.csatAvg, 3)} · (Know + Court) / 2
                </p>
              </div>

              <div className="bg-white border border-[#d5deeb] rounded-xl p-4">
                <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#495d77]">
                  Q1 Knowledge
                </p>
                <p className="text-2xl font-extrabold text-[#17243a] mt-1 tabular-nums">
                  {formatScore(summary.q1KnowAvg, 2)}
                </p>
                <p className="text-xs text-[#495d77] mt-1 tabular-nums">
                  Exact {formatScore(summary.q1KnowAvg, 3)} · {summary.q1KnowCount} ratings
                </p>
              </div>

              <div className="bg-white border border-[#d5deeb] rounded-xl p-4">
                <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#495d77]">
                  Q2 Courtesy
                </p>
                <p className="text-2xl font-extrabold text-[#17243a] mt-1 tabular-nums">
                  {formatScore(summary.q2CourtAvg, 2)}
                </p>
                <p className="text-xs text-[#495d77] mt-1 tabular-nums">
                  Exact {formatScore(summary.q2CourtAvg, 3)} · {summary.q2CourtCount} ratings
                </p>
              </div>

              <div className="bg-white border border-[#d5deeb] rounded-xl p-4">
                <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#495d77]">
                  FCR % (Q1 / Returns)
                </p>
                <p className="text-2xl font-extrabold text-[#204f9e] mt-1 tabular-nums">
                  {formatPct(summary.fcrPct)}
                </p>
                <p className="text-xs text-[#495d77] mt-1 tabular-nums">
                  {summary.q1} of {summary.totalFcr} FCR returns
                </p>
              </div>

              <div className="bg-white border border-[#d5deeb] rounded-xl p-4">
                <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#495d77]">
                  Agent Resolution %
                </p>
                <p className="text-2xl font-extrabold text-[#17243a] mt-1 tabular-nums">
                  {formatPct(summary.agentResPct)}
                </p>
                <p className="text-xs text-[#495d77] mt-1 tabular-nums">
                  (Q1 + Q2): {summary.q1 + summary.q2} / {summary.totalFcr}
                </p>
              </div>

              <div className="bg-white border border-[#d5deeb] rounded-xl p-4">
                <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#495d77]">
                  Total Surveys
                </p>
                <p className="text-2xl font-extrabold text-[#17243a] mt-1 tabular-nums">
                  {summary.totalSurveys.toLocaleString()}
                </p>
                <p className="text-xs text-[#495d77] mt-1 tabular-nums">
                  {summary.totalFcr} FCR · {summary.blankFcr} blank FCR
                </p>
              </div>
            </div>

            {/* FCR Distribution Bar */}
            <div className="bg-[#f1f5fb] border border-[#d5deeb] rounded-xl p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#17243a]">
                <span>Q3 FCR Response Breakdown</span>
                <span className="text-[#495d77] tabular-nums">
                  Q1: {summary.q1} ({pctOfFcr(summary.q1).toFixed(1)}%) · Q2: {summary.q2} (
                  {pctOfFcr(summary.q2).toFixed(1)}%) · Q3: {summary.q3} (
                  {pctOfFcr(summary.q3).toFixed(1)}%) · Q4: {summary.q4} (
                  {pctOfFcr(summary.q4).toFixed(1)}%) · Blank: {summary.blankFcr}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full overflow-hidden bg-white border border-[#d5deeb] flex">
                {fcrTotal > 0 && (
                  <>
                    <div
                      style={{ width: `${pctOfFcr(summary.q1)}%` }}
                      className="bg-[#1b7f4b] h-full"
                      title={`Q1 Resolved in 1: ${summary.q1}`}
                    />
                    <div
                      style={{ width: `${pctOfFcr(summary.q2)}%` }}
                      className="bg-[#204f9e] h-full"
                      title={`Q2 Resolved >1: ${summary.q2}`}
                    />
                    <div
                      style={{ width: `${pctOfFcr(summary.q3)}%` }}
                      className="bg-[#d97706] h-full"
                      title={`Q3 First & Unresolved: ${summary.q3}`}
                    />
                    <div
                      style={{ width: `${pctOfFcr(summary.q4)}%` }}
                      className="bg-[#b91c1c] h-full"
                      title={`Q4 >1 & Unresolved: ${summary.q4}`}
                    />
                  </>
                )}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#495d77]">
                <span>Q1 = Yes, resolved in 1</span>
                <span>Q2 = Yes, took &gt;1</span>
                <span>Q3 = No, 1st interaction</span>
                <span>Q4 = No, contacted &gt;1</span>
              </div>
            </div>

            {/* Agent Breakdown Table */}
            <section className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[#17243a]">
                  Agent CSAT &amp; FCR Breakdown ({summary.agents.length})
                </h3>
                <span className="text-xs text-[#495d77]">
                  Click Calculator on any row to simulate bonus &amp; score
                </span>
              </div>

              <div className="overflow-x-auto border border-[#d5deeb] rounded-xl bg-white">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="bg-[#f1f5fb] border-b border-[#d5deeb] text-xs font-bold uppercase tracking-[0.04em] text-[#495d77]">
                      <th className="py-2.5 px-3">Agent</th>
                      {selectedTeamLead === 'ALL' && <th className="py-2.5 px-3">Team Lead</th>}
                      <th className="py-2.5 px-2.5 text-right">Surveys</th>
                      <th className="py-2.5 px-2.5 text-right">Know</th>
                      <th className="py-2.5 px-2.5 text-right">Court</th>
                      <th className="py-2.5 px-2.5 text-right">CSAT</th>
                      <th className="py-2.5 px-2 text-right">Q1</th>
                      <th className="py-2.5 px-2 text-right">Q2</th>
                      <th className="py-2.5 px-2 text-right">Q3</th>
                      <th className="py-2.5 px-2 text-right">Q4</th>
                      <th className="py-2.5 px-2.5 text-right">FCR %</th>
                      <th className="py-2.5 px-2.5 text-right">Agent Res</th>
                      <th className="py-2.5 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e5ecf5]">
                    {summary.agents.map(agent => (
                      <tr key={`${agent.teamLead}-${agent.agentName}`} className="hover:bg-[#f8fbff]">
                        <td className="py-2.5 px-3 font-semibold text-[#17243a] whitespace-nowrap">
                          {agent.agentName}
                        </td>
                        {selectedTeamLead === 'ALL' && (
                          <td className="py-2.5 px-3 text-[#495d77] whitespace-nowrap">
                            {agent.teamLead}
                          </td>
                        )}
                        <td className="py-2.5 px-2.5 text-right tabular-nums text-[#17243a]">
                          {agent.surveys}
                        </td>
                        <td className="py-2.5 px-2.5 text-right tabular-nums text-[#495d77]">
                          {formatScore(agent.q1KnowAvg, 2)}
                        </td>
                        <td className="py-2.5 px-2.5 text-right tabular-nums text-[#495d77]">
                          {formatScore(agent.q2CourtAvg, 2)}
                        </td>
                        <td className="py-2.5 px-2.5 text-right tabular-nums font-bold text-[#17243a]">
                          {formatScore(agent.csatAvg, 2)}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-[#1b7f4b]">
                          {agent.q1}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-[#204f9e]">
                          {agent.q2}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-[#b45309]">
                          {agent.q3}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-[#b91c1c]">
                          {agent.q4}
                        </td>
                        <td className="py-2.5 px-2.5 text-right tabular-nums font-semibold text-[#204f9e]">
                          {formatPct(agent.fcrPct)}
                        </td>
                        <td className="py-2.5 px-2.5 text-right tabular-nums font-semibold text-[#17243a]">
                          {formatPct(agent.agentResPct)}
                        </td>
                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openAgentInCalculator(agent.agentName)}
                            className="text-xs font-semibold text-[#204f9e] hover:underline cursor-pointer bg-transparent border-0 p-0"
                          >
                            Calculator
                          </button>
                        </td>
                      </tr>
                    ))}
                    {summary.agents.length === 0 && (
                      <tr>
                        <td colSpan={13} className="py-6 text-center text-[#495d77]">
                          No survey records match the selected filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Survey Comments & Case Detail */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-base font-bold text-[#17243a]">
                  Survey Feedback &amp; Case Log ({feedbackRows.length})
                </h3>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-1 p-0.5 bg-[#eef2f7] border border-[#d5deeb] rounded-lg text-xs">
                    {(
                      [
                        { id: 'comments', label: 'With Comments' },
                        { id: 'opportunities', label: 'DSAT / Unresolved' },
                        { id: 'all', label: 'All Surveys' }
                      ] as const
                    ).map(opt => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setFeedbackFilter(opt.id);
                          setVisibleRowLimit(30);
                        }}
                        className={`px-2.5 py-1 font-semibold rounded-md cursor-pointer transition-colors ${
                          feedbackFilter === opt.id
                            ? 'bg-[#204f9e] text-white'
                            : 'text-[#17243a] hover:bg-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <input
                    type="search"
                    value={searchQuery}
                    onChange={e => {
                      setSearchQuery(e.target.value);
                      setVisibleRowLimit(30);
                    }}
                    placeholder="Search case, agent, comment…"
                    className="rounded-lg border border-[#d5deeb] bg-white px-3 py-1.5 text-sm text-[#17243a] w-56"
                  />
                </div>
              </div>

              <div className="overflow-x-auto border border-[#d5deeb] rounded-xl bg-white">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="bg-[#f1f5fb] border-b border-[#d5deeb] text-xs font-bold uppercase tracking-[0.04em] text-[#495d77]">
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Case</th>
                      <th className="py-2.5 px-3">Agent</th>
                      <th className="py-2.5 px-2 text-right">Know</th>
                      <th className="py-2.5 px-2 text-right">Court</th>
                      <th className="py-2.5 px-2.5">FCR</th>
                      <th className="py-2.5 px-3">Comment / Category</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e5ecf5]">
                    {feedbackRows.slice(0, visibleRowLimit).map(row => (
                      <tr key={row.id} className="hover:bg-[#f8fbff] align-top">
                        <td className="py-2.5 px-3 text-xs text-[#495d77] whitespace-nowrap tabular-nums">
                          {row.dateLabel}
                        </td>
                        <td className="py-2.5 px-3 text-xs font-mono text-[#17243a] whitespace-nowrap">
                          {row.pegaCase || '—'}
                        </td>
                        <td className="py-2.5 px-3 font-medium text-[#17243a] whitespace-nowrap">
                          {row.agentName}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums font-semibold">
                          {row.q1Knowledge ?? '—'}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums font-semibold">
                          {row.q2Courtesy ?? '—'}
                        </td>
                        <td className="py-2.5 px-2.5 text-xs font-bold whitespace-nowrap">
                          <span
                            className={
                              row.fcrBucket === 'Q1'
                                ? 'text-[#1b7f4b]'
                                : row.fcrBucket === 'Q2'
                                ? 'text-[#204f9e]'
                                : row.fcrBucket === 'Q3'
                                ? 'text-[#b45309]'
                                : row.fcrBucket === 'Q4'
                                ? 'text-[#b91c1c]'
                                : 'text-[#64748b]'
                            }
                          >
                            {row.fcrBucket || 'Blank'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-[#17243a] max-w-md">
                          {row.comment ? (
                            <p className="text-sm leading-snug">{row.comment}</p>
                          ) : (
                            <span className="text-xs text-[#64748b]">No verbatim comment</span>
                          )}
                          {(row.category || row.subcategory) && (
                            <p className="text-xs text-[#495d77] mt-0.5">
                              {[row.category, row.subcategory].filter(Boolean).join(' › ')}
                            </p>
                          )}
                        </td>
                      </tr>
                    ))}
                    {feedbackRows.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-6 text-center text-[#495d77]">
                          No survey entries match this filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {feedbackRows.length > visibleRowLimit && (
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVisibleRowLimit(prev => prev + 50)}
                    className="px-4 py-2 text-sm font-semibold rounded-lg bg-white border border-[#d5deeb] text-[#204f9e] hover:bg-[#ebf2fd] transition-colors cursor-pointer"
                  >
                    Show more ({feedbackRows.length - visibleRowLimit} remaining)
                  </button>
                </div>
              )}
            </section>
          </div>
        ) : null)}
    </div>
  );
};
