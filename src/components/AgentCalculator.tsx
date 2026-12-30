import React, { useState, useMemo, useEffect } from 'react';
import { AgentProfile } from '../types';
import { DeamAgentScorecardTable } from './DeamAgentScorecardTable';
import {
  AGENT_RES_PHASE_IN_OPTIONS,
  AgentResPhaseIn,
  AgentTenurePlan,
  evaluateAgentQualifiers,
  formatTenureBadge,
  getAgentAbsenceScore,
  getAgentAhtScore,
  getAgentEocScore,
  getAgentKpiBonus,
  getAgentLateScore,
  getAgentP2PScore,
  getAgentPlanConfig,
  getAgentSalesCommission,
  getAgentTransferScore,
  getAgentVoiceResScore,
  getNetsolAcqBonus,
  getTenurePlanFromDays
} from '../utils/deamScoringRules';
import {
  Calculator,
  CheckCircle2,
  AlertTriangle,
  Award,
  DollarSign,
  Star,
  Clock,
  CheckCircle,
  User,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Percent,
  TrendingUp,
  ShieldCheck,
  Calendar
} from 'lucide-react';

interface Props {
  agents: AgentProfile[];
  onShowToast: (msg: string) => void;
  initialAgentId?: string;
}

export const AgentCalculator: React.FC<Props> = ({ agents, onShowToast, initialAgentId }) => {
  const [selectedAgentId, setSelectedAgentId] = useState<string>(initialAgentId || agents[0]?.id || 'agent-boris');

  useEffect(() => {
    if (initialAgentId) {
      setSelectedAgentId(initialAgentId);
    }
  }, [initialAgentId]);

  const activeAgent = useMemo(() => {
    return agents.find(a => a.id === selectedAgentId) || agents[0];
  }, [agents, selectedAgentId]);

  // Tenure plan (auto-detected from activeAgent.tenureDays, manually overridable for what-if simulation)
  const [tenurePlan, setTenurePlan] = useState<AgentTenurePlan>(() =>
    getTenurePlanFromDays(activeAgent?.tenureDays)
  );
  const [resPhaseIn, setResPhaseIn] = useState<AgentResPhaseIn>('dec_26');

  // Derived metrics from agent profile
  const initialData = useMemo(() => {
    if (!activeAgent) {
      return {
        eoc: 4.91,
        aht: 1227,
        voiceRes: 87.5,
        p2p: 88.0,
        transferPct: 15.9,
        absences: 0,
        lates: 0,
        surveyTakeRate: 28.4,
        acqPerCall: 3.66,
        csatDisputeRate: 51.0,
        salesAmount: 0,
        netsolAttainment: 100
      };
    }

    const calls = activeAgent.callsAnswered || 0;
    const acqPerCall =
      activeAgent.acqPerCall !== undefined
        ? activeAgent.acqPerCall
        : calls > 0
        ? Number(((activeAgent.salesAcq || 0) / calls).toFixed(2))
        : 0;
    const totalSales = activeAgent.bookings ?? (activeAgent.salesAcq || 0) + (activeAgent.salesRen || 0);

    return {
      eoc: activeAgent.voiceCsat ?? 0,
      aht: activeAgent.aht ?? 0,
      voiceRes: activeAgent.voiceAgentResolution ?? 0,
      p2p: activeAgent.payToPerformance ?? 0,
      transferPct: activeAgent.transferPercent ?? 0,
      absences: activeAgent.absentCount ?? 0,
      lates: activeAgent.lateCount ?? 0,
      surveyTakeRate: activeAgent.takeRate ?? 0,
      acqPerCall,
      csatDisputeRate: activeAgent.transferToSurveyPercent ?? 0,
      salesAmount: totalSales,
      netsolAttainment: 100
    };
  }, [activeAgent]);

  // Form states
  const [eoc, setEoc] = useState<number>(initialData.eoc);
  const [aht, setAht] = useState<number>(initialData.aht);
  const [voiceRes, setVoiceRes] = useState<number>(initialData.voiceRes);
  const [p2p, setP2p] = useState<number>(initialData.p2p);
  const [transferPct, setTransferPct] = useState<number>(initialData.transferPct);
  const [absences, setAbsences] = useState<number>(initialData.absences);
  const [lates, setLates] = useState<number>(initialData.lates);

  // Qualifiers and Sales
  const [surveyTakeRate, setSurveyTakeRate] = useState<number>(initialData.surveyTakeRate);
  const [acqPerCall, setAcqPerCall] = useState<number>(initialData.acqPerCall);
  const [xfer2Survey, setXfer2Survey] = useState<number>(initialData.csatDisputeRate);
  const [salesAmount, setSalesAmount] = useState<number>(initialData.salesAmount);
  const [netsolAttainment, setNetsolAttainment] = useState<number>(initialData.netsolAttainment);

  const [showMatrix, setShowMatrix] = useState<boolean>(true);

  // Automatically synchronize calculator state & tenure tier when representative changes
  useEffect(() => {
    if (activeAgent) {
      const calls = activeAgent.callsAnswered || 0;
      const acqCalc =
        activeAgent.acqPerCall !== undefined
          ? activeAgent.acqPerCall
          : calls > 0
          ? Number(((activeAgent.salesAcq || 0) / calls).toFixed(2))
          : 0;
      const totSales = activeAgent.bookings ?? (activeAgent.salesAcq || 0) + (activeAgent.salesRen || 0);

      setTenurePlan(getTenurePlanFromDays(activeAgent.tenureDays));
      setEoc(activeAgent.voiceCsat ?? 0);
      setAht(activeAgent.aht ?? 0);
      setVoiceRes(activeAgent.voiceAgentResolution ?? 0);
      setP2p(activeAgent.payToPerformance ?? 0);
      setTransferPct(activeAgent.transferPercent ?? 0);
      setAbsences(activeAgent.absentCount ?? 0);
      setLates(activeAgent.lateCount ?? 0);
      setSurveyTakeRate(activeAgent.takeRate ?? 0);
      setAcqPerCall(acqCalc);
      setXfer2Survey(activeAgent.transferToSurveyPercent ?? 0);
      setSalesAmount(totSales);
      setNetsolAttainment(100);
    }
  }, [selectedAgentId, activeAgent]);

  // Sync to agent handler
  const handleLoadAgent = (id: string) => {
    setSelectedAgentId(id);
    const ag = agents.find(a => a.id === id);
    if (ag) {
      const calls = ag.callsAnswered || 0;
      const acqCalc =
        ag.acqPerCall !== undefined
          ? ag.acqPerCall
          : calls > 0
          ? Number(((ag.salesAcq || 0) / calls).toFixed(2))
          : 0;
      const totSales = ag.bookings ?? (ag.salesAcq || 0) + (ag.salesRen || 0);
      const detectedPlan = getTenurePlanFromDays(ag.tenureDays);

      setTenurePlan(detectedPlan);
      setEoc(ag.voiceCsat ?? 0);
      setAht(ag.aht ?? 0);
      setVoiceRes(ag.voiceAgentResolution ?? 0);
      setP2p(ag.payToPerformance ?? 0);
      setTransferPct(ag.transferPercent ?? 0);
      setAbsences(ag.absentCount ?? 0);
      setLates(ag.lateCount ?? 0);
      setSurveyTakeRate(ag.takeRate ?? 0);
      setAcqPerCall(acqCalc);
      setXfer2Survey(ag.transferToSurveyPercent ?? 0);
      setSalesAmount(totSales);
      setNetsolAttainment(100);
      onShowToast(
        `Loaded official scorecard metrics for ${ag.name} (${formatTenureBadge(ag.tenureDays)})`
      );
    }
  };

  // Active plan configuration
  const planConfig = useMemo(
    () => getAgentPlanConfig(tenurePlan, resPhaseIn),
    [tenurePlan, resPhaseIn]
  );

  // Scores under active tenure plan
  const eocInfo = getAgentEocScore(eoc, tenurePlan);
  const ahtInfo = getAgentAhtScore(aht, tenurePlan);
  const voiceResInfo = getAgentVoiceResScore(voiceRes, tenurePlan);
  const p2pInfo = getAgentP2PScore(p2p);
  const transferInfo = getAgentTransferScore(transferPct, activeAgent?.callsAnswered ?? 1);
  const absenceInfo = getAgentAbsenceScore(absences);
  const lateInfo = getAgentLateScore(lates);

  // Composite KPI Score using exact tenure-plan weights
  const compositeKpiScore = useMemo(() => {
    const w = planConfig.weights;
    const score =
      w.csat * eocInfo.score +
      w.aht * ahtInfo.score +
      w.resolution * voiceResInfo.score +
      w.p2p * p2pInfo.score +
      w.transfer * transferInfo.score +
      w.absent * absenceInfo.score +
      w.late * lateInfo.score;
    return Number(score.toFixed(2));
  }, [planConfig, eocInfo, ahtInfo, voiceResInfo, p2pInfo, transferInfo, absenceInfo, lateInfo]);

  // Official DEAM Tenure-Aligned Qualifiers
  const qualifierEval = useMemo(
    () =>
      evaluateAgentQualifiers({
        plan: tenurePlan,
        phaseIn: resPhaseIn,
        surveyTakeRate,
        acqPerCall,
        agentResolution: voiceRes,
        xfer2Survey
      }),
    [tenurePlan, resPhaseIn, surveyTakeRate, acqPerCall, voiceRes, xfer2Survey]
  );

  const {
    takeRateMet,
    agentResMet,
    acqMet,
    kpiBonusQualified,
    salesCommissionQualified,
    csatDisputeQualified
  } = qualifierEval;

  // Bonuses
  const rawKpiBonus = getAgentKpiBonus(compositeKpiScore);
  const rawSalesBonus = getAgentSalesCommission(salesAmount);
  const netsolBonusInfo = getNetsolAcqBonus(netsolAttainment);

  const finalKpiBonus = kpiBonusQualified ? rawKpiBonus.bonus : 0;
  const baseSalesCommission = salesCommissionQualified ? rawSalesBonus.bonus : 0;
  const netsolAddon = baseSalesCommission * netsolBonusInfo.pctMultiplier;
  const finalSalesBonus = baseSalesCommission + netsolAddon;

  const totalAgentEarnings = finalKpiBonus + finalSalesBonus;

  const detectedPlanForAgent = getTenurePlanFromDays(activeAgent?.tenureDays);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-sky-950/80 to-slate-900 p-5 rounded-2xl border border-sky-500/30 shadow-xl flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <span className="p-2 bg-sky-600/30 border border-sky-500/40 rounded-xl text-sky-400">
                <Calculator className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-black text-white tracking-tight">
                DEAM Voice Agent Scorecard &amp; Incentive Calculator
              </h2>
            </div>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              Aligned with official <strong>DEAM Tenured (91+ days)</strong>,{' '}
              <strong>NH 31–90 days</strong>, and <strong>NH 0–30 days</strong> KPI weights,
              scoring brackets, and mandatory KPI &amp; Sales qualifiers (Survey Take Rate, ACQ
              $/Call, and Agent Resolution phase-in).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
            {/* Agent Picker */}
            <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-700 px-3 py-1.5 rounded-xl">
              <User className="w-4 h-4 text-sky-400" />
              <select
                value={selectedAgentId}
                onChange={e => handleLoadAgent(e.target.value)}
                className="bg-transparent text-xs text-white font-semibold focus:outline-none cursor-pointer"
              >
                {agents.map(a => (
                  <option key={a.id} value={a.id} className="bg-slate-900 text-white">
                    {a.name} ({formatTenureBadge(a.tenureDays)})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowMatrix(!showMatrix)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-750 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700 transition-colors cursor-pointer"
            >
              <Briefcase className="w-3.5 h-3.5 text-sky-400" />
              <span>{showMatrix ? 'Hide Matrix' : 'View Agent Matrix'}</span>
              {showMatrix ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Tenure Plan & Resolution Phase-In Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Tenure Plan:
            </span>
            <div className="inline-flex items-center gap-1 p-1 bg-slate-950/90 border border-slate-700/80 rounded-xl">
              {(
                [
                  { id: 'tenured', label: 'Tenured (91+d)' },
                  { id: 'nh_31_90', label: 'NH 31–90d' },
                  { id: 'nh_0_30', label: 'NH 0–30d' }
                ] as const
              ).map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTenurePlan(opt.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    tenurePlan === opt.id
                      ? opt.id === 'tenured'
                        ? 'bg-sky-600 text-white'
                        : 'bg-amber-600 text-white'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {activeAgent?.tenureDays !== undefined && (
              <span className="text-[11px] text-slate-300 bg-slate-900/90 border border-slate-700 px-2.5 py-1 rounded-lg">
                Actual Tenure:{' '}
                <strong className="text-sky-300">{activeAgent.tenureDays} days</strong>
                {tenurePlan !== detectedPlanForAgent && (
                  <span className="ml-1.5 text-amber-300">(Simulating override)</span>
                )}
              </span>
            )}
          </div>

          {tenurePlan === 'tenured' && (
            <div className="flex items-center gap-2 bg-slate-950/90 border border-amber-500/40 px-3 py-1.5 rounded-xl">
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-[11px] font-bold text-amber-300 whitespace-nowrap">
                Res Phase-in:
              </span>
              <select
                value={resPhaseIn}
                onChange={e => setResPhaseIn(e.target.value as AgentResPhaseIn)}
                className="bg-transparent text-xs text-white font-bold focus:outline-none cursor-pointer"
              >
                {AGENT_RES_PHASE_IN_OPTIONS.map(opt => (
                  <option key={opt.id} value={opt.id} className="bg-slate-900 text-white">
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Metric Cards Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Total Estimated Earnings */}
        <div className="bg-slate-800/95 border border-sky-500/40 rounded-2xl p-4 flex flex-col justify-between shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-28 h-28 bg-sky-500/10 rounded-full blur-2xl -mr-10 -mt-10" />
          <div>
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span className="font-semibold uppercase tracking-wider">Total Agent Earnings</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">
                {planConfig.shortLabel}
              </span>
            </div>
            <div className="text-3xl font-black text-emerald-400 tracking-tight mt-1 tabular-nums">
              ₱{Math.round(totalAgentEarnings).toLocaleString()}{' '}
              <span className="text-xs font-normal text-slate-400">PHP</span>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-700/60 flex items-center justify-between text-[11px]">
            <span className="text-slate-400">Representative:</span>
            <span className="font-semibold text-sky-300">{activeAgent?.name}</span>
          </div>
        </div>

        {/* Composite KPI Score */}
        <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-4 flex flex-col justify-between shadow-lg">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span className="font-semibold uppercase tracking-wider">Composite KPI Score</span>
              <Percent className="w-4 h-4 text-sky-400" />
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span
                className={`text-3xl font-black tracking-tight tabular-nums ${
                  compositeKpiScore >= 95
                    ? 'text-emerald-400'
                    : compositeKpiScore >= 90
                    ? 'text-sky-400'
                    : compositeKpiScore >= 85
                    ? 'text-amber-400'
                    : 'text-rose-400'
                }`}
              >
                {compositeKpiScore}%
              </span>
              <span className="text-xs text-slate-400 font-medium">
                Tier: {rawKpiBonus.tier}
              </span>
            </div>
          </div>
          <div className="w-full bg-slate-700/80 rounded-full h-2 mt-3 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                compositeKpiScore >= 95
                  ? 'bg-emerald-400'
                  : compositeKpiScore >= 85
                  ? 'bg-sky-400'
                  : 'bg-rose-400'
              }`}
              style={{ width: `${Math.min(100, (compositeKpiScore / 115) * 100)}%` }}
            />
          </div>
          <div className="mt-3 pt-3 border-t border-slate-700/60 flex items-center justify-between text-[11px]">
            <span className="text-slate-400">Official Scorecard P2P:</span>
            <span className="font-bold text-indigo-300 tabular-nums">
              {activeAgent?.payToPerformance > 0 ? `${activeAgent.payToPerformance}%` : '—'}
            </span>
          </div>
        </div>

        {/* KPI Bonus */}
        <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-4 flex flex-col justify-between shadow-lg">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span className="font-semibold uppercase tracking-wider">1. KPI Bonus</span>
              <DollarSign className="w-4 h-4 text-amber-400" />
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-amber-300 tabular-nums">
                ₱{finalKpiBonus.toLocaleString()}
              </span>
              <span className="text-xs text-slate-400">PHP (Max ₱5,250)</span>
            </div>
          </div>
          <div className="mt-2 text-[11px]">
            {kpiBonusQualified ? (
              <span className="flex items-center gap-1 text-emerald-400 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Take Rate ≥{planConfig.qualifiers.takeRateMin}% &amp; Res ≥
                  {planConfig.qualifiers.agentResMin}%
                </span>
              </span>
            ) : (
              <span className="flex items-center gap-1 text-rose-400 font-medium">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Needs Take Rate ≥{planConfig.qualifiers.takeRateMin}% &amp; Res ≥
                  {planConfig.qualifiers.agentResMin}%
                </span>
              </span>
            )}
          </div>
        </div>

        {/* Sales Commission */}
        <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-4 flex flex-col justify-between shadow-lg">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span className="font-semibold uppercase tracking-wider">2. Sales Commission</span>
              <Award className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-emerald-300 tabular-nums">
                ₱{Math.round(finalSalesBonus).toLocaleString()}
              </span>
              <span className="text-xs text-slate-400">PHP</span>
            </div>
          </div>
          <div className="mt-2 text-[11px]">
            {salesCommissionQualified ? (
              <span className="flex items-center gap-1 text-emerald-400 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>All 3 Sales Qualifiers Met</span>
              </span>
            ) : (
              <span className="flex items-center gap-1 text-rose-400 font-medium">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Needs TR ≥{planConfig.qualifiers.takeRateMin}%, ACQ ≥$
                  {planConfig.qualifiers.acqPerCallMin.toFixed(2)}, Res ≥
                  {planConfig.qualifiers.agentResMin}%
                </span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main Metric Control Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: 7 Agent KPI Metrics Inputs */}
        <div className="lg:col-span-2 bg-slate-800/80 border border-slate-700/70 rounded-2xl p-5 shadow-xl space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-700">
            <div>
              <h3 className="font-bold text-white text-base">
                Agent KPI Inputs ({planConfig.fullLabel})
              </h3>
              <p className="text-xs text-slate-400">
                Adjust agent performance results to test tenure-specific bracket contributions and
                weighted score.
              </p>
            </div>
            <span className="text-xs text-sky-400 font-semibold bg-sky-500/10 px-2.5 py-1 rounded-lg border border-sky-500/20">
              Total Weights: 100%
            </span>
          </div>

          {/* Official MTD Scorecard Snapshot for selected agent */}
          {activeAgent && (
            <div className="bg-slate-900/80 border border-indigo-500/30 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-300">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                  Official Record ({activeAgent.name}):
                </span>
                <span>
                  Tenure: <strong className="text-sky-300">{formatTenureBadge(activeAgent.tenureDays)}</strong>
                </span>
                <span>
                  Calls: <strong className="text-white">{activeAgent.callsAnswered}</strong>
                </span>
                <span>
                  AHT: <strong className="text-white">{activeAgent.aht}s</strong>
                </span>
                <span>
                  CSAT:{' '}
                  <strong className="text-yellow-400">
                    {activeAgent.voiceCsat > 0 ? activeAgent.voiceCsat.toFixed(2) : '0.00'}
                  </strong>
                </span>
                <span>
                  Res: <strong className="text-emerald-300">{activeAgent.voiceAgentResolution}%</strong>
                </span>
                <span>
                  Take Rate: <strong className="text-sky-300">{activeAgent.takeRate}%</strong>
                </span>
                <span>
                  ACQ/Call:{' '}
                  <strong className="text-amber-300">
                    ${(activeAgent.acqPerCall ?? 0).toFixed(2)}
                  </strong>
                </span>
                <span>
                  Bookings:{' '}
                  <strong className="text-emerald-300">
                    ${(activeAgent.bookings ?? (activeAgent.salesAcq || 0) + (activeAgent.salesRen || 0)).toLocaleString()}
                  </strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleLoadAgent(activeAgent.id)}
                className="px-2.5 py-1 bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/40 text-indigo-200 rounded text-[11px] font-semibold transition-colors cursor-pointer"
              >
                Reset to Official Numbers
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* CSAT / EOC Score */}
            <div className="bg-slate-900/70 p-3.5 rounded-xl border border-slate-750 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Star className="w-4 h-4 text-yellow-400" />
                  <span className="text-xs font-semibold text-white">
                    {planConfig.csatHeader} (Voice CSAT)
                  </span>
                </div>
                <span className="text-[11px] font-bold text-sky-400">
                  Weight: {Math.round(planConfig.weights.csat * 100)}%
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  step="0.01"
                  min="4.5"
                  max="5.0"
                  value={eoc}
                  onChange={e => setEoc(parseFloat(e.target.value) || 0)}
                  className="w-24 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-bold focus:outline-none focus:border-sky-500"
                />
                <div className="flex-1">
                  <input
                    type="range"
                    min="4.70"
                    max="5.00"
                    step="0.01"
                    value={eoc}
                    onChange={e => setEoc(parseFloat(e.target.value))}
                    className="w-full accent-sky-500"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-800">
                <span className="text-slate-400">Bracket: {eocInfo.label}</span>
                <span
                  className={`font-bold ${
                    eocInfo.score <= 50 ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  {eocInfo.score}%
                </span>
              </div>
            </div>

            {/* AHT */}
            <div className="bg-slate-900/70 p-3.5 rounded-xl border border-slate-750 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-sky-400" />
                  <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                    <span>AHT</span>
                    <span className="text-slate-400 text-[11px] font-normal">(Seconds)</span>
                  </span>
                </div>
                <span className="text-[11px] font-bold text-sky-400">
                  Weight: {Math.round(planConfig.weights.aht * 100)}%
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  step="1"
                  min="600"
                  max="1800"
                  value={aht}
                  onChange={e => setAht(parseInt(e.target.value, 10) || 0)}
                  className="w-24 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-bold focus:outline-none focus:border-sky-500"
                />
                <div className="flex-1">
                  <input
                    type="range"
                    min="850"
                    max="1650"
                    step="5"
                    value={aht}
                    onChange={e => setAht(parseInt(e.target.value, 10))}
                    className="w-full accent-sky-500"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-800">
                <span className="text-slate-400">Bracket: {ahtInfo.label}</span>
                <span
                  className={`font-bold ${
                    ahtInfo.score <= 50 ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  {ahtInfo.score}%
                </span>
              </div>
            </div>

            {/* Agent Resolution */}
            <div className="bg-slate-900/70 p-3.5 rounded-xl border border-slate-750 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-semibold text-white">Agent Resolution %</span>
                </div>
                <span className="text-[11px] font-bold text-sky-400">
                  Weight: {Math.round(planConfig.weights.resolution * 100)}%
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  step="0.1"
                  min="50"
                  max="100"
                  value={voiceRes}
                  onChange={e => setVoiceRes(parseFloat(e.target.value) || 0)}
                  className="w-24 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-bold focus:outline-none focus:border-sky-500"
                />
                <div className="flex-1">
                  <input
                    type="range"
                    min="70"
                    max="100"
                    step="0.5"
                    value={voiceRes}
                    onChange={e => setVoiceRes(parseFloat(e.target.value))}
                    className="w-full accent-sky-500"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-800">
                <span className="text-slate-400">Bracket: {voiceResInfo.label}</span>
                <span
                  className={`font-bold ${
                    voiceResInfo.score === 0
                      ? 'text-rose-500'
                      : voiceResInfo.score <= 50
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {voiceResInfo.score}%
                </span>
              </div>
            </div>

            {/* P2P (Pay to Performance) */}
            <div className="bg-slate-900/70 p-3.5 rounded-xl border border-slate-750 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Percent className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-semibold text-white">P2P (Pay to Performance)</span>
                </div>
                <span className="text-[11px] font-bold text-sky-400">Weight: 15%</span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  step="0.1"
                  min="60"
                  max="100"
                  value={p2p}
                  onChange={e => setP2p(parseFloat(e.target.value) || 0)}
                  className="w-24 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-bold focus:outline-none focus:border-sky-500"
                />
                <div className="flex-1">
                  <input
                    type="range"
                    min="70"
                    max="95"
                    step="0.5"
                    value={p2p}
                    onChange={e => setP2p(parseFloat(e.target.value))}
                    className="w-full accent-sky-500"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-800">
                <span className="text-slate-400">Bracket: {p2pInfo.label}</span>
                <span className="font-bold text-emerald-400">{p2pInfo.score}%</span>
              </div>
            </div>

            {/* Transfer % */}
            <div className="bg-slate-900/70 p-3.5 rounded-xl border border-slate-750 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-semibold text-white">Transfer %</span>
                </div>
                <span className="text-[11px] font-bold text-sky-400">Weight: 5%</span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  step="0.1"
                  min="5"
                  max="25"
                  value={transferPct}
                  onChange={e => setTransferPct(parseFloat(e.target.value) || 0)}
                  className="w-24 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-bold focus:outline-none focus:border-sky-500"
                />
                <div className="flex-1">
                  <input
                    type="range"
                    min="10"
                    max="22"
                    step="0.1"
                    value={transferPct}
                    onChange={e => setTransferPct(parseFloat(e.target.value))}
                    className="w-full accent-sky-500"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-800">
                <span className="text-slate-400">Bracket: {transferInfo.label}</span>
                <span
                  className={`font-bold ${
                    transferInfo.score <= 50 ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  {transferInfo.score}%
                </span>
              </div>
            </div>

            {/* Absences & Lates (2x 5% Weight) */}
            <div className="grid grid-cols-2 gap-2">
              {/* No Absent */}
              <div className="bg-slate-900/70 p-3 rounded-xl border border-slate-750 space-y-1.5">
                <div className="flex justify-between text-[11px]">
                  <span className="font-semibold text-white">Absences</span>
                  <span className="text-sky-400 font-bold">5%</span>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {[0, 1, 2, 3].map(cnt => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setAbsences(cnt)}
                      className={`py-1 rounded text-xs font-bold border transition-colors cursor-pointer ${
                        absences === cnt || (cnt === 3 && absences >= 3)
                          ? cnt >= 3
                            ? 'bg-rose-600 text-white border-rose-500'
                            : 'bg-sky-600 text-white border-sky-500'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      {cnt === 3 ? '≥3' : cnt}
                    </button>
                  ))}
                </div>
                <div className="text-[10px] text-emerald-400 font-bold text-right pt-0.5">
                  {absenceInfo.score}%
                </div>
              </div>

              {/* No Late */}
              <div className="bg-slate-900/70 p-3 rounded-xl border border-slate-750 space-y-1.5">
                <div className="flex justify-between text-[11px]">
                  <span className="font-semibold text-white">Lates</span>
                  <span className="text-sky-400 font-bold">5%</span>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {[0, 1, 2, 3].map(cnt => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setLates(cnt)}
                      className={`py-1 rounded text-xs font-bold border transition-colors cursor-pointer ${
                        lates === cnt || (cnt === 3 && lates >= 3)
                          ? cnt >= 3
                            ? 'bg-rose-600 text-white border-rose-500'
                            : 'bg-sky-600 text-white border-sky-500'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      {cnt === 3 ? '≥3' : cnt}
                    </button>
                  ))}
                </div>
                <div className="text-[10px] text-emerald-400 font-bold text-right pt-0.5">
                  {lateInfo.score}%
                </div>
              </div>
            </div>
          </div>

          {/* Sales & Netsol ACQ Section */}
          <div className="pt-3 border-t border-slate-700 space-y-4">
            <h4 className="font-bold text-white text-xs uppercase tracking-wider flex items-center gap-1.5">
              <Award className="w-4 h-4 text-emerald-400" />
              <span>Sales Commission (Post-Recoup Bookings) &amp; Netsol ACQ Target</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Sales Scale */}
              <div className="bg-slate-900/70 p-3.5 rounded-xl border border-emerald-500/30 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold text-white">Total Bookings Amount ($)</span>
                  <span className="text-xs font-bold text-emerald-400">
                    Base: ₱{rawSalesBonus.bonus.toLocaleString()} PHP
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    step="50"
                    min="0"
                    max="15000"
                    value={salesAmount}
                    onChange={e => setSalesAmount(parseFloat(e.target.value) || 0)}
                    className="w-24 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-bold focus:outline-none focus:border-emerald-500"
                  />
                  <div className="flex-1">
                    <input
                      type="range"
                      min="0"
                      max="9000"
                      step="100"
                      value={salesAmount}
                      onChange={e => setSalesAmount(parseFloat(e.target.value))}
                      className="w-full accent-emerald-500"
                    />
                  </div>
                </div>
                <div className="text-[11px] text-slate-400">Tier: {rawSalesBonus.tier}</div>
              </div>

              {/* Netsol ACQ Attainment */}
              <div className="bg-slate-900/70 p-3.5 rounded-xl border border-indigo-500/30 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold text-white">Netsol ACQ Attainment %</span>
                  <span className="text-xs font-bold text-indigo-400">
                    +{Math.round(netsolBonusInfo.pctMultiplier * 100)}% Bonus
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    step="5"
                    min="50"
                    max="300"
                    value={netsolAttainment}
                    onChange={e => setNetsolAttainment(parseFloat(e.target.value) || 0)}
                    className="w-24 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-bold focus:outline-none focus:border-indigo-500"
                  />
                  <div className="flex-1">
                    <input
                      type="range"
                      min="80"
                      max="220"
                      step="5"
                      value={netsolAttainment}
                      onChange={e => setNetsolAttainment(parseFloat(e.target.value))}
                      className="w-full accent-indigo-500"
                    />
                  </div>
                </div>
                <div className="text-[11px] text-slate-400">Attainment: {netsolBonusInfo.tier}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Col: Mandatory Qualifiers Checklist */}
        <div className="space-y-4">
          <div className="bg-slate-800/80 border border-slate-700/70 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-700">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-sky-400" />
                <h4 className="font-bold text-white text-xs uppercase tracking-wider">
                  Mandatory Qualifiers
                </h4>
              </div>
              <span className="text-[10px] font-bold text-sky-300 bg-sky-500/15 px-2 py-0.5 rounded">
                {planConfig.shortLabel}
              </span>
            </div>

            {/* Qualifier 1: KPI Bonus */}
            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-750 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">1. KPI Bonus Qualifier</span>
                {kpiBonusQualified ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                )}
              </div>
              <div className="space-y-1.5 text-[11px] text-slate-300">
                <div className="flex items-center justify-between">
                  <span>• Survey Take Rate:</span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step="0.5"
                      value={surveyTakeRate}
                      onChange={e => setSurveyTakeRate(parseFloat(e.target.value) || 0)}
                      className="w-16 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-xs text-white font-bold"
                    />
                    <span
                      className={
                        takeRateMet ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'
                      }
                    >
                      % (≥{planConfig.qualifiers.takeRateMin}%)
                    </span>
                  </div>
                </div>
                <div className="flex justify-between">
                  <span>• Agent Resolution:</span>
                  <span
                    className={
                      agentResMet ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'
                    }
                  >
                    {voiceRes.toFixed(1)}% (≥{planConfig.qualifiers.agentResMin.toFixed(1)}%)
                  </span>
                </div>
              </div>
              <div
                className={`text-[11px] font-medium pt-0.5 ${
                  kpiBonusQualified ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {kpiBonusQualified
                  ? 'Qualified for KPI Bonus'
                  : 'Disqualified: Both Take Rate & Agent Resolution required'}
              </div>
            </div>

            {/* Qualifier 2: Sales Commission */}
            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-750 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">2. Sales Commission Qualifier</span>
                {salesCommissionQualified ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                )}
              </div>
              <div className="space-y-1.5 text-[11px] text-slate-300">
                <div className="flex justify-between">
                  <span>• Survey Take Rate:</span>
                  <span
                    className={
                      takeRateMet ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'
                    }
                  >
                    {surveyTakeRate.toFixed(1)}% (≥{planConfig.qualifiers.takeRateMin}%)
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span>• ACQ $/Call:</span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step="0.05"
                      value={acqPerCall}
                      onChange={e => setAcqPerCall(parseFloat(e.target.value) || 0)}
                      className="w-16 bg-slate-950 border border-slate-700 rounded px-1 py-0.5 text-xs text-white font-bold"
                    />
                    <span
                      className={acqMet ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}
                    >
                      (≥${planConfig.qualifiers.acqPerCallMin.toFixed(2)})
                    </span>
                  </div>
                </div>
                <div className="flex justify-between">
                  <span>• Agent Resolution:</span>
                  <span
                    className={
                      agentResMet ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'
                    }
                  >
                    {voiceRes.toFixed(1)}% (≥{planConfig.qualifiers.agentResMin.toFixed(1)}%)
                  </span>
                </div>
              </div>
              <div
                className={`text-[11px] font-medium pt-0.5 ${
                  salesCommissionQualified ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {salesCommissionQualified
                  ? 'All 3 Sales qualifiers satisfied'
                  : 'Disqualified: Take Rate, ACQ $/Call & Agent Res required'}
              </div>
            </div>

            {/* Qualifier 3: CSAT Dispute Qualifier */}
            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-750 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">3. CSAT Dispute Qualifier</span>
                {csatDisputeQualified ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                )}
              </div>
              <div className="space-y-1 text-[11px] text-slate-300">
                <div className="flex justify-between">
                  <span>• Survey Take Rate:</span>
                  <span
                    className={
                      takeRateMet ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'
                    }
                  >
                    {surveyTakeRate.toFixed(1)}% (≥{planConfig.qualifiers.takeRateMin}%)
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span>• XFER2SURVEY:</span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step="1"
                      value={xfer2Survey}
                      onChange={e => setXfer2Survey(parseFloat(e.target.value) || 0)}
                      className="w-14 bg-slate-950 border border-slate-700 rounded px-1 py-0.5 text-xs text-white font-bold"
                    />
                    <span
                      className={
                        xfer2Survey >= 50 ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'
                      }
                    >
                      % (≥50%)
                    </span>
                  </div>
                </div>
              </div>
              <div
                className={`text-[11px] font-medium pt-0.5 ${
                  csatDisputeQualified ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {csatDisputeQualified
                  ? 'Eligible to dispute low CSAT surveys'
                  : 'Ineligible for CSAT survey disputes'}
              </div>
            </div>
          </div>

          {/* Weighted Contribution Card */}
          <div className="bg-slate-800/80 border border-slate-700/70 rounded-2xl p-4 shadow-xl space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-white text-xs uppercase tracking-wider">
                Weight Contribution
              </h4>
              <span className="text-[10px] text-slate-400">{planConfig.shortLabel}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-750">
              <span className="text-slate-400">
                {planConfig.csatHeader} ({Math.round(planConfig.weights.csat * 100)}%)
              </span>
              <span className="font-bold text-white tabular-nums">
                +{(planConfig.weights.csat * eocInfo.score).toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-750">
              <span className="text-slate-400">
                AHT ({Math.round(planConfig.weights.aht * 100)}%)
              </span>
              <span className="font-bold text-white tabular-nums">
                +{(planConfig.weights.aht * ahtInfo.score).toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-750">
              <span className="text-slate-400">
                Resolution ({Math.round(planConfig.weights.resolution * 100)}%)
              </span>
              <span className="font-bold text-white tabular-nums">
                +{(planConfig.weights.resolution * voiceResInfo.score).toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-750">
              <span className="text-slate-400">P2P (15%)</span>
              <span className="font-bold text-white tabular-nums">
                +{(planConfig.weights.p2p * p2pInfo.score).toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-750">
              <span className="text-slate-400">Transfer % (5%)</span>
              <span className="font-bold text-white tabular-nums">
                +{(planConfig.weights.transfer * transferInfo.score).toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-750">
              <span className="text-slate-400">No Absent (5%)</span>
              <span className="font-bold text-white tabular-nums">
                +{(planConfig.weights.absent * absenceInfo.score).toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-750">
              <span className="text-slate-400">No Late (5%)</span>
              <span className="font-bold text-white tabular-nums">
                +{(planConfig.weights.late * lateInfo.score).toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between pt-1 font-bold text-sm">
              <span className="text-slate-300">Composite Score:</span>
              <span className="text-sky-300 tabular-nums">{compositeKpiScore}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Official Matrix Reference */}
      {showMatrix && (
        <DeamAgentScorecardTable
          agentName={activeAgent?.name || 'Selected Representative'}
          callsAnswered={activeAgent?.callsAnswered || 0}
          tenureDays={activeAgent?.tenureDays}
          tenurePlan={tenurePlan}
          resPhaseIn={resPhaseIn}
          eoc={eoc}
          aht={aht}
          voiceRes={voiceRes}
          p2p={p2p}
          transferPct={transferPct}
          absences={absences}
          lates={lates}
          salesAmount={salesAmount}
          surveyTakeRate={surveyTakeRate}
          acqPerCall={acqPerCall}
          xfer2Survey={xfer2Survey}
          netsolAttainment={netsolAttainment}
          kpiBonusQualified={kpiBonusQualified}
          salesCommissionQualified={salesCommissionQualified}
          csatDisputeQualified={csatDisputeQualified}
          netsolBonusInfo={netsolBonusInfo}
          finalKpiBonus={finalKpiBonus}
          finalSalesBonus={finalSalesBonus}
          totalAgentEarnings={totalAgentEarnings}
          eocInfo={eocInfo}
          ahtInfo={ahtInfo}
          voiceResInfo={voiceResInfo}
          p2pInfo={p2pInfo}
          transferInfo={transferInfo}
          absenceInfo={absenceInfo}
          lateInfo={lateInfo}
          compositeKpiScore={compositeKpiScore}
          kpiBonus={rawKpiBonus}
          salesBonus={rawSalesBonus}
          onShowToast={onShowToast}
        />
      )}
    </div>
  );
};
