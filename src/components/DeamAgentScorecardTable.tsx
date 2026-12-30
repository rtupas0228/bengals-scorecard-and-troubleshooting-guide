import React, { useState } from 'react';
import { Copy, Check, Calculator, Award, ArrowUpRight, User } from 'lucide-react';
import {
  AGENT_RES_PHASE_IN_OPTIONS,
  AgentMatrixBracketRow,
  AgentResPhaseIn,
  AgentTenurePlan,
  formatTenureBadge,
  getAgentPlanConfig
} from '../utils/deamScoringRules';

export interface AgentTierInfo {
  score: number;
  label: string;
  tierIndex: number;
}

interface Props {
  agentName: string;
  callsAnswered: number;
  tenureDays?: number;
  tenurePlan?: AgentTenurePlan;
  resPhaseIn?: AgentResPhaseIn;
  eoc: number;
  aht: number;
  voiceRes: number;
  p2p: number;
  transferPct: number;
  absences: number;
  lates: number;
  salesAmount: number;
  surveyTakeRate?: number;
  acqPerCall?: number;
  xfer2Survey?: number;
  netsolAttainment?: number;
  kpiBonusQualified?: boolean;
  salesCommissionQualified?: boolean;
  csatDisputeQualified?: boolean;
  netsolBonusInfo?: { pctMultiplier: number; tier: string };
  finalKpiBonus?: number;
  finalSalesBonus?: number;
  totalAgentEarnings?: number;
  eocInfo: AgentTierInfo;
  ahtInfo: AgentTierInfo;
  voiceResInfo: AgentTierInfo;
  p2pInfo: AgentTierInfo;
  transferInfo: AgentTierInfo;
  absenceInfo: AgentTierInfo;
  lateInfo: AgentTierInfo;
  compositeKpiScore: number;
  kpiBonus: { bonus: number; tier: string; tierIndex: number };
  salesBonus: { bonus: number; tier: string; tierIndex: number };
  onShowToast: (msg: string) => void;
}

const KPI_BONUS_ROWS = [
  { tier: '≥ 95%+', payout: '5250 PHP', isPenalty: false },
  { tier: '90 - 94%', payout: '5000 PHP', isPenalty: false },
  { tier: '87 - 89%', payout: '4500 PHP', isPenalty: false },
  { tier: '85 - 86%', payout: '2500 PHP', isPenalty: false },
  { tier: '80 - 84%', payout: '1975 PHP', isPenalty: false },
  { tier: '≤ 79%', payout: '0 PHP', isPenalty: true }
];

const SALES_COMMISSION_ROWS = [
  { threshold: '7000', payout: 'PHP 8,000.00' },
  { threshold: '6500', payout: 'PHP 7,000.00' },
  { threshold: '6000', payout: 'PHP 6,500.00' },
  { threshold: '5500', payout: 'PHP 6,000.00' },
  { threshold: '5000', payout: 'PHP 5,500.00' },
  { threshold: '4500', payout: 'PHP 5,250.00' },
  { threshold: '4000', payout: 'PHP 4,500.00' },
  { threshold: '3500', payout: 'PHP 4,000.00' },
  { threshold: '2000', payout: 'PHP 3,750.00' },
  { threshold: '1000', payout: 'PHP 2,250.00' },
  { threshold: '500', payout: 'PHP 750.00' },
  { threshold: '0', payout: '0' }
];

function renderBracketCells(
  brackets: AgentMatrixBracketRow[],
  rowIdx: number,
  activeTierIndex: number
) {
  const item = brackets[rowIdx];
  if (!item) {
    return (
      <>
        <td className="py-1.5 px-2 text-center border-r border-slate-800 bg-slate-950/40 text-slate-600">
          -
        </td>
        <td className="py-1.5 px-2 text-center border-r border-slate-800 bg-slate-950/40 text-slate-600">
          -
        </td>
      </>
    );
  }
  const isActive = activeTierIndex === rowIdx;
  if (item.isPenalty) {
    return (
      <>
        <td
          className={`py-1.5 px-2 text-center border-r border-slate-700 font-black bg-[#cc0000] text-white ${
            isActive ? 'ring-2 ring-yellow-400' : ''
          }`}
        >
          {item.range}
        </td>
        <td
          className={`py-1.5 px-2 text-center border-r border-slate-700 font-black bg-[#cc0000] text-white ${
            isActive ? 'ring-2 ring-yellow-400' : ''
          }`}
        >
          {item.score}
        </td>
      </>
    );
  }
  return (
    <>
      <td
        className={`py-1.5 px-2 text-center border-r border-slate-700 ${
          isActive
            ? 'bg-yellow-400/25 ring-2 ring-yellow-400 font-bold text-yellow-300'
            : 'text-slate-200'
        }`}
      >
        {item.range}
      </td>
      <td
        className={`py-1.5 px-2 text-center border-r border-slate-700 font-bold ${
          isActive
            ? 'bg-yellow-400/25 ring-2 ring-yellow-400 text-yellow-300'
            : 'text-slate-200'
        }`}
      >
        {item.score}
      </td>
    </>
  );
}

export const DeamAgentScorecardTable: React.FC<Props> = ({
  agentName,
  callsAnswered,
  tenureDays,
  tenurePlan = 'tenured',
  resPhaseIn = 'dec_26',
  eoc,
  aht,
  voiceRes,
  p2p,
  transferPct,
  absences,
  lates,
  salesAmount,
  surveyTakeRate = 28.4,
  acqPerCall = 0,
  netsolAttainment = 100,
  kpiBonusQualified = true,
  salesCommissionQualified = false,
  netsolBonusInfo = { pctMultiplier: 0.1, tier: '100%-130% (+10% Bonus)' },
  finalKpiBonus,
  finalSalesBonus,
  eocInfo,
  ahtInfo,
  voiceResInfo,
  p2pInfo,
  transferInfo,
  absenceInfo,
  lateInfo,
  compositeKpiScore,
  kpiBonus,
  salesBonus,
  onShowToast
}) => {
  const [copied, setCopied] = useState(false);

  const planConfig = getAgentPlanConfig(tenurePlan, resPhaseIn);
  const w = planConfig.weights;
  const q = planConfig.qualifiers;

  // Updated Dec 30 Team MTD Floor baselines
  const floorBenchmarks = {
    aht: 1227,
    csat: 4.92,
    voiceRes: 87.5,
    p2p: 88.0,
    transferPct: 15.9
  };

  const getNetsolRowIdx = (attainment: number): number => {
    if (attainment >= 200) return 0;
    if (attainment >= 161) return 1;
    if (attainment >= 131) return 2;
    if (attainment >= 100) return 3;
    return -1;
  };
  const activeNetsolIdx = getNetsolRowIdx(netsolAttainment);

  const handleCopyTsv = () => {
    const rows: string[] = [
      `${planConfig.matrixTitle}\t\t\t\t\t\t\t\t\t\t\t\t\t\tKPI Bonus`,
      `${planConfig.csatHeader}\t\tAHT\t\tResolution\t\tP2P\t\tTransfer %\t\tNo Absent\t\tNo Late`,
      `${Math.round(w.csat * 100)}%\t\t${Math.round(w.aht * 100)}%\t\t${Math.round(
        w.resolution * 100
      )}%\t\t15%\t\t5%\t\t5%\t\t5%`
    ];
    for (let i = 0; i < 7; i++) {
      const c = planConfig.brackets.csat[i];
      const a = planConfig.brackets.aht[i];
      const r = planConfig.brackets.resolution[i];
      const p = planConfig.brackets.p2p[i];
      const t = planConfig.brackets.transfer[i];
      const ab = planConfig.brackets.absent[i];
      const lt = planConfig.brackets.late[i];
      const kb = KPI_BONUS_ROWS[i];
      rows.push(
        [
          c ? `${c.range}\t${c.score}` : '\t',
          a ? `${a.range}\t${a.score}` : '\t',
          r ? `${r.range}\t${r.score}` : '\t',
          p ? `${p.range}\t${p.score}` : '\t',
          t ? `${t.range}\t${t.score}` : '\t',
          ab ? `${ab.range}\t${ab.score}` : '\t',
          lt ? `${lt.range}\t${lt.score}` : '\t',
          kb ? `${kb.tier}\t${kb.payout}` : '\t'
        ].join('\t')
      );
    }
    rows.push('');
    rows.push('QUALIFIERS\tSurvey Take Rate\tACQ $/call\tAgent Resolution');
    rows.push(`KPI Bonus Qualifier\t${q.takeRateMin}%\t\t${q.agentResMin}%`);
    rows.push(
      `Sales Commission Qualifier\t${q.takeRateMin}%\t$${q.acqPerCallMin.toFixed(2)}\t${q.agentResMin}%`
    );

    navigator.clipboard.writeText(rows.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    onShowToast(`Copied official ${planConfig.fullLabel} matrix (TSV)!`);
  };

  const handleCopyCalculation = () => {
    const summary = [
      `=== DEAM AGENT SCORECARD CALCULATION (${planConfig.fullLabel}) ===`,
      `Representative: ${agentName} (${callsAnswered} calls · ${formatTenureBadge(tenureDays)})`,
      `Composite KPI Score: ${compositeKpiScore}% (${kpiBonus.tier})`,
      `KPI Bonus: ₱${(finalKpiBonus ?? kpiBonus.bonus).toLocaleString()} PHP ${
        kpiBonusQualified
          ? '(QUALIFIED)'
          : `(DISQUALIFIED — Needs Take Rate ≥${q.takeRateMin}% & Agent Res ≥${q.agentResMin}%)`
      }`,
      `Sales Commission ($${salesAmount.toLocaleString()} Bookings): ₱${(
        finalSalesBonus ?? salesBonus.bonus
      ).toLocaleString()} PHP ${
        salesCommissionQualified
          ? '(QUALIFIED)'
          : `(DISQUALIFIED — Needs Take Rate ≥${q.takeRateMin}%, ACQ ≥$${q.acqPerCallMin.toFixed(
              2
            )}, Agent Res ≥${q.agentResMin}%)`
      }`,
      `Netsol ACQ Attainment (${netsolAttainment}%): ${netsolBonusInfo.tier}`,
      `Total Estimated Payout: ₱${(
        (finalKpiBonus ?? kpiBonus.bonus) + (finalSalesBonus ?? salesBonus.bonus)
      ).toLocaleString()} PHP`,
      '',
      'DETAILED SCORE BREAKDOWN:',
      `• ${planConfig.csatHeader} (${Math.round(w.csat * 100)}%): ${
        eoc > 0 ? eoc.toFixed(2) : 'No Surveys'
      } → ${eocInfo.label} = ${(w.csat * eocInfo.score).toFixed(2)}%`,
      `• Agent AHT (${Math.round(w.aht * 100)}%): ${Math.round(aht)}s → ${ahtInfo.label} = ${(
        w.aht * ahtInfo.score
      ).toFixed(2)}%`,
      `• Resolution (${Math.round(w.resolution * 100)}%): ${voiceRes.toFixed(1)}% → ${
        voiceResInfo.label
      } = ${(w.resolution * voiceResInfo.score).toFixed(2)}%`,
      `• P2P (15%): ${p2p.toFixed(1)}% → ${p2pInfo.label} = ${(0.15 * p2pInfo.score).toFixed(2)}%`,
      `• Transfer % (5%): ${transferPct.toFixed(1)}% → ${transferInfo.label} = ${(
        0.05 * transferInfo.score
      ).toFixed(2)}%`,
      `• No Absent (5%): ${absences} → ${absenceInfo.label} = ${(
        0.05 * absenceInfo.score
      ).toFixed(2)}%`,
      `• No Late (5%): ${lates} → ${lateInfo.label} = ${(0.05 * lateInfo.score).toFixed(2)}%`,
      '--------------------------------------------------',
      `TOTAL WEIGHTED SCORE = ${compositeKpiScore}%`
    ].join('\n');

    navigator.clipboard.writeText(summary);
    onShowToast(`Agent Scorecard Calculation for ${agentName} copied!`);
  };

  return (
    <div className="space-y-6">
      {/* Master DEAM Voice Official Matrix */}
      <div className="bg-slate-900 border-2 border-sky-500/50 rounded-2xl overflow-hidden shadow-2xl">
        {/* Top Title & Toolbar */}
        <div className="bg-[#001538] px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-sky-600/40">
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 className="text-yellow-400 font-black tracking-wider text-sm sm:text-base uppercase drop-shadow-sm font-sans">
              {planConfig.matrixTitle}
            </h3>
            <span className="text-[11px] text-sky-200 font-medium px-2.5 py-1 rounded bg-sky-950/90 border border-sky-500/40 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-sky-400" />
              <span>
                Agent: <strong className="text-white">{agentName}</strong>
              </span>
              <span className="text-slate-400 font-normal">
                ({callsAnswered} calls · {formatTenureBadge(tenureDays)})
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyTsv}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-sky-900/80 hover:bg-sky-800 text-white border border-sky-400/50 transition-all cursor-pointer"
              title="Copy spreadsheet table formatted for Excel or Google Sheets"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy Matrix (TSV)'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopyCalculation}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white transition-all cursor-pointer"
              title="Copy detailed calculation breakdown"
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>Copy Math</span>
            </button>
          </div>
        </div>

        {/* Master Matrix Grid */}
        <div className="overflow-x-auto">
          <table className="w-full text-[11px] border-collapse font-sans min-w-[1060px]">
            <thead>
              <tr className="border-b border-slate-700">
                <th
                  colSpan={14}
                  className="py-2.5 px-3 bg-[#001040] text-yellow-300 font-black text-sm text-center uppercase tracking-widest border-r border-slate-700"
                >
                  {planConfig.matrixTitle}
                </th>
                <th
                  colSpan={2}
                  className="py-2.5 px-2 bg-[#00509d] text-yellow-300 font-black text-xs text-center border-r border-slate-700"
                >
                  KPI Bonus
                </th>
                <th
                  colSpan={2}
                  className="py-2.5 px-2 bg-[#495057] text-white font-bold text-xs text-center"
                >
                  Sales Commission
                </th>
              </tr>

              {/* Row 2: Metric Names */}
              <tr className="text-white font-bold text-center border-b border-slate-700 text-xs">
                <th colSpan={2} className="py-2 px-2 border-r border-slate-600 bg-[#0094d8]">
                  {planConfig.csatHeader}
                </th>
                <th colSpan={2} className="py-2 px-2 border-r border-slate-600 bg-[#0094d8]">
                  AHT
                </th>
                <th colSpan={2} className="py-2 px-2 border-r border-slate-600 bg-[#0094d8]">
                  Resolution
                </th>
                <th colSpan={2} className="py-2 px-2 border-r border-slate-600 bg-[#0094d8]">
                  P2P
                </th>
                <th colSpan={2} className="py-2 px-2 border-r border-slate-600 bg-[#0094d8]">
                  Transfer %
                </th>
                <th colSpan={2} className="py-2 px-2 border-r border-slate-600 bg-[#0094d8]">
                  No Absent
                </th>
                <th colSpan={2} className="py-2 px-2 border-r border-slate-600 bg-[#0094d8]">
                  No Late
                </th>
                <th colSpan={2} className="py-2 px-2 border-r border-slate-700 bg-[#003f7a]">
                  Score → PHP
                </th>
                <th colSpan={2} className="py-2 px-2 bg-[#343a40]">
                  Bookings → PHP
                </th>
              </tr>

              {/* Row 3: Metric Weights */}
              <tr className="text-white font-bold text-center border-b border-slate-700 text-xs font-mono">
                <th colSpan={2} className="py-1 px-2 border-r border-slate-600 bg-[#007bb8]">
                  {Math.round(w.csat * 100)}%
                </th>
                <th colSpan={2} className="py-1 px-2 border-r border-slate-600 bg-[#007bb8]">
                  {Math.round(w.aht * 100)}%
                </th>
                <th colSpan={2} className="py-1 px-2 border-r border-slate-600 bg-[#007bb8]">
                  {Math.round(w.resolution * 100)}%
                </th>
                <th colSpan={2} className="py-1 px-2 border-r border-slate-600 bg-[#007bb8]">
                  15%
                </th>
                <th colSpan={2} className="py-1 px-2 border-r border-slate-600 bg-[#007bb8]">
                  5%
                </th>
                <th colSpan={2} className="py-1 px-2 border-r border-slate-600 bg-[#007bb8]">
                  5%
                </th>
                <th colSpan={2} className="py-1 px-2 border-r border-slate-600 bg-[#007bb8]">
                  5%
                </th>
                <th colSpan={2} className="py-1 px-2 border-r border-slate-700 bg-[#003466]"></th>
                <th colSpan={2} className="py-1 px-2 bg-[#2b3035]"></th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-700/80 font-mono text-[11px]">
              {[0, 1, 2, 3, 4, 5, 6].map(rowIdx => {
                const kb = KPI_BONUS_ROWS[rowIdx];
                const sc = SALES_COMMISSION_ROWS[rowIdx];
                return (
                  <tr key={rowIdx} className="bg-slate-900/90 hover:bg-slate-800/60">
                    {renderBracketCells(planConfig.brackets.csat, rowIdx, eocInfo.tierIndex)}
                    {renderBracketCells(planConfig.brackets.aht, rowIdx, ahtInfo.tierIndex)}
                    {renderBracketCells(
                      planConfig.brackets.resolution,
                      rowIdx,
                      voiceResInfo.tierIndex
                    )}
                    {renderBracketCells(planConfig.brackets.p2p, rowIdx, p2pInfo.tierIndex)}
                    {renderBracketCells(
                      planConfig.brackets.transfer,
                      rowIdx,
                      transferInfo.tierIndex
                    )}
                    {renderBracketCells(
                      planConfig.brackets.absent,
                      rowIdx,
                      absenceInfo.tierIndex
                    )}
                    {renderBracketCells(planConfig.brackets.late, rowIdx, lateInfo.tierIndex)}

                    {/* KPI Bonus column */}
                    {kb ? (
                      kb.isPenalty ? (
                        <>
                          <td
                            className={`py-1.5 px-2 text-center border-r border-slate-700 font-black bg-[#cc0000] text-white ${
                              kpiBonus.tierIndex === rowIdx ? 'ring-2 ring-yellow-400' : ''
                            }`}
                          >
                            {kb.tier}
                          </td>
                          <td
                            className={`py-1.5 px-2 text-center border-r border-slate-700 font-black bg-[#cc0000] text-white ${
                              kpiBonus.tierIndex === rowIdx ? 'ring-2 ring-yellow-400' : ''
                            }`}
                          >
                            {kb.payout}
                          </td>
                        </>
                      ) : (
                        <>
                          <td
                            className={`py-1.5 px-2 text-center border-r border-slate-700 ${
                              kpiBonus.tierIndex === rowIdx
                                ? 'bg-yellow-400/25 ring-2 ring-yellow-400 font-bold text-yellow-300'
                                : 'text-slate-300'
                            }`}
                          >
                            {kb.tier}
                          </td>
                          <td
                            className={`py-1.5 px-2 text-center border-r border-slate-700 font-black ${
                              kpiBonus.tierIndex === rowIdx
                                ? 'bg-yellow-400/25 ring-2 ring-yellow-400 text-yellow-300'
                                : 'text-white'
                            }`}
                          >
                            {kb.payout}
                          </td>
                        </>
                      )
                    ) : (
                      <td
                        colSpan={2}
                        className="py-1.5 px-2 text-center border-r border-slate-700 bg-[#004080] text-white font-black text-[10px]"
                      >
                        NETSOL ACQ BONUS
                      </td>
                    )}

                    {/* Sales Commission column */}
                    <td
                      className={`py-1.5 px-2 text-center border-r border-slate-700 ${
                        salesBonus.tierIndex === rowIdx
                          ? 'bg-emerald-500/25 ring-2 ring-emerald-400 font-bold text-emerald-300'
                          : 'text-slate-300'
                      }`}
                    >
                      {sc.threshold}
                    </td>
                    <td
                      className={`py-1.5 px-2 text-center font-bold ${
                        salesBonus.tierIndex === rowIdx
                          ? 'bg-emerald-500/25 ring-2 ring-emerald-400 text-emerald-300'
                          : 'text-emerald-400'
                      }`}
                    >
                      {sc.payout}
                    </td>
                  </tr>
                );
              })}

              {/* Official Qualifiers + Netsol ACQ Tiers + Remaining Sales Tiers */}
              <tr className="bg-slate-900/90">
                <td
                  colSpan={2}
                  className="py-1.5 px-2 text-center border-r border-slate-600 bg-slate-950 text-white font-black uppercase"
                >
                  QUALIFIERS
                </td>
                <td
                  colSpan={2}
                  className="py-1.5 px-2 text-center border-r border-slate-600 bg-slate-950 text-white font-black"
                >
                  Survey Take Rate
                </td>
                <td
                  colSpan={2}
                  className="py-1.5 px-2 text-center border-r border-slate-600 bg-slate-950 text-white font-black"
                >
                  ACQ $/call
                </td>
                <td
                  colSpan={2}
                  className="py-1.5 px-2 text-center border-r border-slate-600 bg-slate-950 text-white font-black"
                >
                  Agent Resolution
                </td>
                <td
                  colSpan={6}
                  className="py-1.5 px-2 text-center border-r border-slate-800 bg-slate-950/40 text-slate-400 text-[10px]"
                >
                  {tenurePlan === 'nh_31_90'
                    ? 'At 91+ tenure, agents move to DEAM Tenured plan qualifiers'
                    : tenurePlan === 'tenured'
                    ? 'Agent Resolution Qualifier follows monthly Phase-in schedule below'
                    : 'New Hire 0–30 days ramp qualifiers'}
                </td>
                <td
                  className={`py-1.5 px-2 text-center border-r border-slate-700 font-bold ${
                    activeNetsolIdx === 0
                      ? 'bg-indigo-500/30 text-indigo-200 ring-2 ring-indigo-400'
                      : 'text-slate-300'
                  }`}
                >
                  200%
                </td>
                <td
                  className={`py-1.5 px-2 text-center border-r border-slate-700 font-black ${
                    activeNetsolIdx === 0
                      ? 'bg-indigo-500/30 text-indigo-200 ring-2 ring-indigo-400'
                      : 'text-indigo-300'
                  }`}
                >
                  40% BONUS
                </td>
                <td
                  className={`py-1.5 px-2 text-center border-r border-slate-700 ${
                    salesBonus.tierIndex === 7
                      ? 'bg-emerald-500/25 ring-2 ring-emerald-400 font-bold text-emerald-300'
                      : 'text-slate-300'
                  }`}
                >
                  3500
                </td>
                <td
                  className={`py-1.5 px-2 text-center font-bold ${
                    salesBonus.tierIndex === 7
                      ? 'bg-emerald-500/25 ring-2 ring-emerald-400 text-emerald-300'
                      : 'text-emerald-400'
                  }`}
                >
                  PHP 4,000.00
                </td>
              </tr>

              {/* KPI Bonus Qualifier Row */}
              <tr className="bg-slate-900/90">
                <td
                  colSpan={2}
                  className="py-1.5 px-2 border-r border-slate-700 bg-slate-800 text-white font-bold text-center"
                >
                  KPI Bonus Qualifier
                </td>
                <td
                  colSpan={2}
                  className={`py-1.5 px-2 text-center border-r border-slate-700 font-black ${
                    surveyTakeRate >= q.takeRateMin
                      ? 'text-emerald-400 bg-emerald-950/40'
                      : 'text-rose-400 bg-rose-950/40'
                  }`}
                >
                  {q.takeRateMin}% {surveyTakeRate >= q.takeRateMin ? '✓' : '✗'}
                </td>
                <td colSpan={2} className="py-1.5 px-2 text-center border-r border-slate-700 text-slate-500">
                  —
                </td>
                <td
                  colSpan={2}
                  className={`py-1.5 px-2 text-center border-r border-slate-700 font-black ${
                    voiceRes >= q.agentResMin
                      ? 'text-emerald-400 bg-emerald-950/40'
                      : 'text-rose-400 bg-rose-950/40'
                  }`}
                >
                  {q.agentResMin.toFixed(1)}% {voiceRes >= q.agentResMin ? '✓' : '✗'}
                </td>
                <td colSpan={6} className="py-1.5 px-2 text-center border-r border-slate-800 bg-slate-950/40 text-slate-600">
                  -
                </td>
                <td
                  className={`py-1.5 px-2 text-center border-r border-slate-700 font-bold ${
                    activeNetsolIdx === 1
                      ? 'bg-indigo-500/30 text-indigo-200 ring-2 ring-indigo-400'
                      : 'text-slate-300'
                  }`}
                >
                  161%-200%
                </td>
                <td
                  className={`py-1.5 px-2 text-center border-r border-slate-700 font-black ${
                    activeNetsolIdx === 1
                      ? 'bg-indigo-500/30 text-indigo-200 ring-2 ring-indigo-400'
                      : 'text-indigo-300'
                  }`}
                >
                  30% BONUS
                </td>
                <td
                  className={`py-1.5 px-2 text-center border-r border-slate-700 ${
                    salesBonus.tierIndex === 8
                      ? 'bg-emerald-500/25 ring-2 ring-emerald-400 font-bold text-emerald-300'
                      : 'text-slate-300'
                  }`}
                >
                  2000
                </td>
                <td
                  className={`py-1.5 px-2 text-center font-bold ${
                    salesBonus.tierIndex === 8
                      ? 'bg-emerald-500/25 ring-2 ring-emerald-400 text-emerald-300'
                      : 'text-emerald-400'
                  }`}
                >
                  PHP 3,750.00
                </td>
              </tr>

              {/* Sales Commission Qualifier Row */}
              <tr className="bg-slate-900/90">
                <td
                  colSpan={2}
                  className="py-1.5 px-2 border-r border-slate-700 bg-slate-800 text-white font-bold text-center"
                >
                  Sales Commission Qualifier
                </td>
                <td
                  colSpan={2}
                  className={`py-1.5 px-2 text-center border-r border-slate-700 font-black ${
                    surveyTakeRate >= q.takeRateMin
                      ? 'text-emerald-400 bg-emerald-950/40'
                      : 'text-rose-400 bg-rose-950/40'
                  }`}
                >
                  {q.takeRateMin}% {surveyTakeRate >= q.takeRateMin ? '✓' : '✗'}
                </td>
                <td
                  colSpan={2}
                  className={`py-1.5 px-2 text-center border-r border-slate-700 font-black ${
                    acqPerCall >= q.acqPerCallMin
                      ? 'text-emerald-400 bg-emerald-950/40'
                      : 'text-rose-400 bg-rose-950/40'
                  }`}
                >
                  ${q.acqPerCallMin.toFixed(2)} {acqPerCall >= q.acqPerCallMin ? '✓' : '✗'}
                </td>
                <td
                  colSpan={2}
                  className={`py-1.5 px-2 text-center border-r border-slate-700 font-black ${
                    voiceRes >= q.agentResMin
                      ? 'text-emerald-400 bg-emerald-950/40'
                      : 'text-rose-400 bg-rose-950/40'
                  }`}
                >
                  {q.agentResMin.toFixed(1)}% {voiceRes >= q.agentResMin ? '✓' : '✗'}
                </td>
                <td colSpan={6} className="py-1.5 px-2 text-center border-r border-slate-800 bg-slate-950/40 text-slate-600">
                  -
                </td>
                <td
                  className={`py-1.5 px-2 text-center border-r border-slate-700 font-bold ${
                    activeNetsolIdx === 2
                      ? 'bg-indigo-500/30 text-indigo-200 ring-2 ring-indigo-400'
                      : 'text-slate-300'
                  }`}
                >
                  131%-160%
                </td>
                <td
                  className={`py-1.5 px-2 text-center border-r border-slate-700 font-black ${
                    activeNetsolIdx === 2
                      ? 'bg-indigo-500/30 text-indigo-200 ring-2 ring-indigo-400'
                      : 'text-indigo-300'
                  }`}
                >
                  20% BONUS
                </td>
                <td
                  className={`py-1.5 px-2 text-center border-r border-slate-700 ${
                    salesBonus.tierIndex === 9
                      ? 'bg-emerald-500/25 ring-2 ring-emerald-400 font-bold text-emerald-300'
                      : 'text-slate-300'
                  }`}
                >
                  1000
                </td>
                <td
                  className={`py-1.5 px-2 text-center font-bold ${
                    salesBonus.tierIndex === 9
                      ? 'bg-emerald-500/25 ring-2 ring-emerald-400 text-emerald-300'
                      : 'text-emerald-400'
                  }`}
                >
                  PHP 2,250.00
                </td>
              </tr>

              {/* Netsol 100-130% & Sales 500 */}
              <tr className="bg-slate-900/90">
                <td colSpan={14} className="py-1.5 px-2 border-r border-slate-800 bg-slate-950/50">
                  {tenurePlan === 'tenured' && (
                    <div className="flex flex-wrap items-center gap-2 text-[10px]">
                      <span className="px-2 py-0.5 rounded bg-orange-600 text-white font-black uppercase">
                        Agent Resolution Qualifier — Phase-in:
                      </span>
                      {AGENT_RES_PHASE_IN_OPTIONS.map(opt => (
                        <span
                          key={opt.id}
                          className={`px-2 py-0.5 rounded border ${
                            resPhaseIn === opt.id
                              ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-bold'
                              : 'bg-slate-900 border-slate-700 text-slate-400'
                          }`}
                        >
                          {opt.shortLabel}: {opt.threshold.toFixed(1)}%
                        </span>
                      ))}
                    </div>
                  )}
                </td>
                <td
                  className={`py-1.5 px-2 text-center border-r border-slate-700 font-bold ${
                    activeNetsolIdx === 3
                      ? 'bg-indigo-500/30 text-indigo-200 ring-2 ring-indigo-400'
                      : 'text-slate-300'
                  }`}
                >
                  100%-130%
                </td>
                <td
                  className={`py-1.5 px-2 text-center border-r border-slate-700 font-black ${
                    activeNetsolIdx === 3
                      ? 'bg-indigo-500/30 text-indigo-200 ring-2 ring-indigo-400'
                      : 'text-indigo-300'
                  }`}
                >
                  10% BONUS
                </td>
                <td
                  className={`py-1.5 px-2 text-center border-r border-slate-700 ${
                    salesBonus.tierIndex === 10
                      ? 'bg-emerald-500/25 ring-2 ring-emerald-400 font-bold text-emerald-300'
                      : 'text-slate-300'
                  }`}
                >
                  500
                </td>
                <td
                  className={`py-1.5 px-2 text-center font-bold ${
                    salesBonus.tierIndex === 10
                      ? 'bg-emerald-500/25 ring-2 ring-emerald-400 text-emerald-300'
                      : 'text-emerald-400'
                  }`}
                >
                  PHP 750.00
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Step-by-Step Calculation Ledger & Floor Benchmark Breakdown */}
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-sky-500/10 rounded-lg text-sky-400 border border-sky-500/20">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-white text-base">
                Agent Mathematical Ledger ({planConfig.fullLabel})
              </h4>
              <p className="text-xs text-slate-400">
                Audit breakdown for <strong className="text-sky-300">{agentName}</strong> measured
                against Dec 30 MTD team baselines.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs px-2.5 py-1 bg-slate-800 text-slate-300 rounded-lg border border-slate-700">
              Team AHT: <strong className="text-white">{floorBenchmarks.aht}s</strong>
            </span>
            <span className="text-xs px-2.5 py-1 bg-slate-800 text-slate-300 rounded-lg border border-slate-700">
              Team CSAT: <strong className="text-white">{floorBenchmarks.csat.toFixed(2)}</strong>
            </span>
            <span className="text-xs px-2.5 py-1 bg-slate-800 text-slate-300 rounded-lg border border-slate-700">
              Team Res: <strong className="text-white">{floorBenchmarks.voiceRes}%</strong>
            </span>
          </div>
        </div>

        {/* Breakdown Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-[11px] font-semibold">
                <th className="py-2.5 px-3">Metric Name</th>
                <th className="py-2.5 px-3">Agent Actual</th>
                <th className="py-2.5 px-3">Team MTD</th>
                <th className="py-2.5 px-3">Team Delta</th>
                <th className="py-2.5 px-3 text-center">Scorecard Bracket</th>
                <th className="py-2.5 px-3 text-center">Score %</th>
                <th className="py-2.5 px-3 text-center">Weight</th>
                <th className="py-2.5 px-3 text-right">Weighted Contribution</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300">
              <tr className="hover:bg-slate-800/40">
                <td className="py-2.5 px-3 font-semibold text-white">{planConfig.csatHeader}</td>
                <td className="py-2.5 px-3 text-sky-300 font-bold tabular-nums">
                  {eoc > 0 ? eoc.toFixed(2) : '0.00'}
                </td>
                <td className="py-2.5 px-3 text-slate-400 tabular-nums">
                  {floorBenchmarks.csat.toFixed(2)}
                </td>
                <td className="py-2.5 px-3 tabular-nums">
                  {eoc >= floorBenchmarks.csat ? (
                    <span className="text-emerald-400 font-semibold inline-flex items-center gap-0.5">
                      +{(eoc - floorBenchmarks.csat).toFixed(2)}
                      <ArrowUpRight className="w-3 h-3" />
                    </span>
                  ) : (
                    <span className="text-rose-400 font-semibold">
                      {(eoc - floorBenchmarks.csat).toFixed(2)}
                    </span>
                  )}
                </td>
                <td className="py-2.5 px-3 text-center text-slate-300">{eocInfo.label}</td>
                <td className="py-2.5 px-3 text-center font-bold text-sky-400">{eocInfo.score}%</td>
                <td className="py-2.5 px-3 text-center text-slate-400 font-medium">
                  {Math.round(w.csat * 100)}%
                </td>
                <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-400">
                  +{(w.csat * eocInfo.score).toFixed(2)}%
                </td>
              </tr>

              <tr className="hover:bg-slate-800/40">
                <td className="py-2.5 px-3 font-semibold text-white">AHT</td>
                <td className="py-2.5 px-3 text-sky-300 font-bold tabular-nums">
                  {Math.round(aht)}s
                </td>
                <td className="py-2.5 px-3 text-slate-400 tabular-nums">{floorBenchmarks.aht}s</td>
                <td className="py-2.5 px-3 tabular-nums">
                  {aht <= floorBenchmarks.aht ? (
                    <span className="text-emerald-400 font-semibold inline-flex items-center gap-0.5">
                      {Math.round(floorBenchmarks.aht - aht)}s faster
                      <ArrowUpRight className="w-3 h-3" />
                    </span>
                  ) : (
                    <span className="text-rose-400 font-semibold">
                      +{Math.round(aht - floorBenchmarks.aht)}s slower
                    </span>
                  )}
                </td>
                <td className="py-2.5 px-3 text-center text-slate-300">{ahtInfo.label}</td>
                <td
                  className={`py-2.5 px-3 text-center font-bold ${
                    ahtInfo.score <= 50 ? 'text-rose-400' : 'text-sky-400'
                  }`}
                >
                  {ahtInfo.score}%
                </td>
                <td className="py-2.5 px-3 text-center text-slate-400 font-medium">
                  {Math.round(w.aht * 100)}%
                </td>
                <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-400">
                  +{(w.aht * ahtInfo.score).toFixed(2)}%
                </td>
              </tr>

              <tr className="hover:bg-slate-800/40">
                <td className="py-2.5 px-3 font-semibold text-white">Agent Resolution</td>
                <td className="py-2.5 px-3 text-sky-300 font-bold tabular-nums">
                  {voiceRes.toFixed(1)}%
                </td>
                <td className="py-2.5 px-3 text-slate-400 tabular-nums">
                  {floorBenchmarks.voiceRes.toFixed(1)}%
                </td>
                <td className="py-2.5 px-3 tabular-nums">
                  {voiceRes >= floorBenchmarks.voiceRes ? (
                    <span className="text-emerald-400 font-semibold">
                      +{(voiceRes - floorBenchmarks.voiceRes).toFixed(1)}%
                    </span>
                  ) : (
                    <span className="text-rose-400 font-semibold">
                      {(voiceRes - floorBenchmarks.voiceRes).toFixed(1)}%
                    </span>
                  )}
                </td>
                <td className="py-2.5 px-3 text-center text-slate-300">{voiceResInfo.label}</td>
                <td
                  className={`py-2.5 px-3 text-center font-bold ${
                    voiceResInfo.score === 0 ? 'text-rose-400' : 'text-sky-400'
                  }`}
                >
                  {voiceResInfo.score}%
                </td>
                <td className="py-2.5 px-3 text-center text-slate-400 font-medium">
                  {Math.round(w.resolution * 100)}%
                </td>
                <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-400">
                  +{(w.resolution * voiceResInfo.score).toFixed(2)}%
                </td>
              </tr>

              <tr className="hover:bg-slate-800/40">
                <td className="py-2.5 px-3 font-semibold text-white">P2P (Pay to Performance)</td>
                <td className="py-2.5 px-3 text-orange-300 font-bold tabular-nums">
                  {p2p.toFixed(1)}%
                </td>
                <td className="py-2.5 px-3 text-slate-400 tabular-nums">
                  {floorBenchmarks.p2p.toFixed(1)}%
                </td>
                <td className="py-2.5 px-3 tabular-nums">
                  {p2p >= floorBenchmarks.p2p ? (
                    <span className="text-emerald-400 font-semibold">
                      +{(p2p - floorBenchmarks.p2p).toFixed(1)}%
                    </span>
                  ) : (
                    <span className="text-rose-400 font-semibold">
                      {(p2p - floorBenchmarks.p2p).toFixed(1)}%
                    </span>
                  )}
                </td>
                <td className="py-2.5 px-3 text-center text-slate-300">{p2pInfo.label}</td>
                <td className="py-2.5 px-3 text-center font-bold text-orange-400">
                  {p2pInfo.score}%
                </td>
                <td className="py-2.5 px-3 text-center text-slate-400 font-medium">15%</td>
                <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-400">
                  +{(0.15 * p2pInfo.score).toFixed(2)}%
                </td>
              </tr>

              <tr className="hover:bg-slate-800/40">
                <td className="py-2.5 px-3 font-semibold text-white">Transfer %</td>
                <td className="py-2.5 px-3 text-sky-300 font-bold tabular-nums">
                  {transferPct.toFixed(1)}%
                </td>
                <td className="py-2.5 px-3 text-slate-400 tabular-nums">
                  {floorBenchmarks.transferPct.toFixed(1)}%
                </td>
                <td className="py-2.5 px-3 tabular-nums">
                  {transferPct <= floorBenchmarks.transferPct ? (
                    <span className="text-emerald-400 font-semibold">
                      -{(floorBenchmarks.transferPct - transferPct).toFixed(1)}% lower
                    </span>
                  ) : (
                    <span className="text-rose-400 font-semibold">
                      +{(transferPct - floorBenchmarks.transferPct).toFixed(1)}% higher
                    </span>
                  )}
                </td>
                <td className="py-2.5 px-3 text-center text-slate-300">{transferInfo.label}</td>
                <td className="py-2.5 px-3 text-center font-bold text-sky-400">
                  {transferInfo.score}%
                </td>
                <td className="py-2.5 px-3 text-center text-slate-400 font-medium">5%</td>
                <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-400">
                  +{(0.05 * transferInfo.score).toFixed(2)}%
                </td>
              </tr>

              <tr className="hover:bg-slate-800/40">
                <td className="py-2.5 px-3 font-semibold text-white">No Absent</td>
                <td className="py-2.5 px-3 text-sky-300 font-bold">{absences}</td>
                <td className="py-2.5 px-3 text-slate-400">0</td>
                <td className="py-2.5 px-3">
                  {absences === 0 ? (
                    <span className="text-emerald-400 font-semibold">Flawless</span>
                  ) : (
                    <span className="text-amber-400 font-semibold">{absences} absent</span>
                  )}
                </td>
                <td className="py-2.5 px-3 text-center text-slate-300">{absenceInfo.label}</td>
                <td className="py-2.5 px-3 text-center font-bold text-sky-400">
                  {absenceInfo.score}%
                </td>
                <td className="py-2.5 px-3 text-center text-slate-400 font-medium">5%</td>
                <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-400">
                  +{(0.05 * absenceInfo.score).toFixed(2)}%
                </td>
              </tr>

              <tr className="hover:bg-slate-800/40">
                <td className="py-2.5 px-3 font-semibold text-white">No Late</td>
                <td className="py-2.5 px-3 text-sky-300 font-bold">{lates}</td>
                <td className="py-2.5 px-3 text-slate-400">0</td>
                <td className="py-2.5 px-3">
                  {lates === 0 ? (
                    <span className="text-emerald-400 font-semibold">Flawless</span>
                  ) : (
                    <span className="text-amber-400 font-semibold">{lates} late</span>
                  )}
                </td>
                <td className="py-2.5 px-3 text-center text-slate-300">{lateInfo.label}</td>
                <td className="py-2.5 px-3 text-center font-bold text-sky-400">{lateInfo.score}%</td>
                <td className="py-2.5 px-3 text-center text-slate-400 font-medium">5%</td>
                <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-400">
                  +{(0.05 * lateInfo.score).toFixed(2)}%
                </td>
              </tr>
            </tbody>

            <tfoot>
              <tr className="border-t-2 border-slate-700 bg-slate-950/90 font-bold">
                <td colSpan={6} className="py-3 px-3 text-right text-slate-300 text-xs">
                  Composite Weighted KPI Score ({planConfig.shortLabel}):
                </td>
                <td className="py-3 px-3 text-center text-slate-400 font-mono">100%</td>
                <td className="py-3 px-3 text-right font-mono text-base text-yellow-400">
                  {compositeKpiScore.toFixed(2)}%
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Qualifiers & Incentive Payout Summary Banner */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <div className="bg-slate-950/70 border border-indigo-500/30 rounded-xl p-3 flex items-center justify-between">
            <div>
              <span className="text-[11px] text-slate-400 block">Qualified KPI Bonus</span>
              <span className="text-xs text-indigo-300 font-semibold">
                {kpiBonus.tier} ({kpiBonusQualified ? 'Qualified' : 'Disqualified'})
              </span>
            </div>
            <div className="text-right font-bold text-indigo-300 text-lg font-mono">
              ₱{(finalKpiBonus ?? kpiBonus.bonus).toLocaleString()}{' '}
              <span className="text-xs font-normal text-slate-400">PHP</span>
            </div>
          </div>

          <div className="bg-slate-950/70 border border-emerald-500/30 rounded-xl p-3 flex items-center justify-between">
            <div>
              <span className="text-[11px] text-slate-400 block">Sales Commission</span>
              <span className="text-xs text-emerald-400 font-semibold">
                ${salesAmount.toLocaleString()} ({salesCommissionQualified ? 'Qualified' : 'Pending'})
              </span>
            </div>
            <div className="text-right font-bold text-emerald-400 text-lg font-mono">
              ₱{(finalSalesBonus ?? salesBonus.bonus).toLocaleString()}{' '}
              <span className="text-xs font-normal text-slate-400">PHP</span>
            </div>
          </div>

          <div className="bg-gradient-to-br from-indigo-950/80 to-slate-950 border border-yellow-500/40 rounded-xl p-3 flex items-center justify-between shadow-lg">
            <div>
              <span className="text-[11px] text-yellow-300 font-semibold block">
                Total Estimated Take-Home
              </span>
              <span className="text-[10px] text-slate-400">KPI Bonus + Sales Commission</span>
            </div>
            <div className="text-right font-black text-yellow-400 text-xl font-mono">
              ₱{((finalKpiBonus ?? kpiBonus.bonus) + (finalSalesBonus ?? salesBonus.bonus)).toLocaleString()}{' '}
              <span className="text-xs font-normal text-slate-400">PHP</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
