import React, { useState } from 'react';
import { AgentProfile } from '../types';
import {
  computeSurveysNeededForRate,
  computeSurveysNeededForCsat,
  getSurveysNeededStatus,
  formatPercent,
  formatScore,
  getInitials,
  DEFAULT_SURVEY_RATE_BENCHMARK,
  DEFAULT_SURVEY_CSAT_BENCHMARK
} from '../utils';
import {
  Copy,
  Check,
  FileCheck,
  Plus,
  Minus,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Filter,
  Search,
  RotateCcw,
  Edit3,
  Table,
  ArrowUpDown,
  Calculator,
  Sliders,
  ExternalLink
} from 'lucide-react';
import { OFFICIAL_SURVEYS_NEEDED_MAP } from './SurveysNeededEditorModal';

interface Props {
  agents: AgentProfile[];
  teamMetrics: {
    totalCalls: number;
    totalSurveys: number;
    grandTotalSurveysNeededVrr: number;
    grandTotalSurveysNeededFcr: number;
    grandTotalSurveysNeededEoc: number;
    avgFcr?: number;
    avgVoiceRes?: number;
    avgCsat?: number;
  };
  onUpdateAgentSurveyNeeded?: (agentId: string, field: 'surveysNeededForVRR' | 'surveysNeededForFCR' | 'surveysNeededForEOC', value: number) => void;
  onBatchUpdateAgents?: (updatedAgents: AgentProfile[]) => void;
  onOpenSurveysModal?: () => void;
  onShowToast: (msg: string) => void;
  searchQuery?: string;
  onSelectAgent?: (agent: AgentProfile) => void;
}

export const OfficialSurveysNeededTable: React.FC<Props> = ({
  agents,
  teamMetrics,
  onUpdateAgentSurveyNeeded,
  onBatchUpdateAgents,
  onOpenSurveysModal,
  onShowToast,
  searchQuery = '',
  onSelectAgent
}) => {
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<'excel' | 'interactive' | 'cards'>('excel');
  const [filterMode, setFilterMode] = useState<'all' | 'deficit' | 'on_target'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'vrr' | 'fcr' | 'eoc' | 'total'>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [localSearch, setLocalSearch] = useState('');
  const [quickEdit, setQuickEdit] = useState(false);

  // Search filtering
  const activeQuery = (searchQuery || localSearch).toLowerCase().trim();
  const searchFiltered = agents.filter(a =>
    !activeQuery || a.name.toLowerCase().includes(activeQuery)
  );

  // Deficit status filtering
  const filteredAgents = searchFiltered.filter(a => {
    const vrr = a.surveysNeededForVRR || 0;
    const fcr = a.surveysNeededForFCR || 0;
    const eoc = a.surveysNeededForEOC || 0;
    const totalDeficit = Math.max(0, vrr) + Math.max(0, fcr) + Math.max(0, eoc);
    if (filterMode === 'deficit') return totalDeficit > 0;
    if (filterMode === 'on_target') return totalDeficit === 0;
    return true;
  });

  // Sorting
  const sortedAgents = [...filteredAgents].sort((a, b) => {
    if (sortBy === 'name') {
      return sortAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name);
    }
    const aVrr = a.surveysNeededForVRR || 0;
    const bVrr = b.surveysNeededForVRR || 0;
    if (sortBy === 'vrr') {
      return sortAsc ? aVrr - bVrr : bVrr - aVrr;
    }
    const aFcr = a.surveysNeededForFCR || 0;
    const bFcr = b.surveysNeededForFCR || 0;
    if (sortBy === 'fcr') {
      return sortAsc ? aFcr - bFcr : bFcr - aFcr;
    }
    const aEoc = a.surveysNeededForEOC || 0;
    const bEoc = b.surveysNeededForEOC || 0;
    if (sortBy === 'eoc') {
      return sortAsc ? aEoc - bEoc : bEoc - aEoc;
    }
    const aTotal = Math.max(0, aVrr) + Math.max(0, aFcr) + Math.max(0, aEoc);
    const bTotal = Math.max(0, bVrr) + Math.max(0, bFcr) + Math.max(0, bEoc);
    return sortAsc ? aTotal - bTotal : bTotal - aTotal;
  });

  // Totals calculations
  const totalAgents = agents.length;
  const totalVrrNeeded = agents.reduce((sum, a) => sum + (a.surveysNeededForVRR || 0), 0);
  const totalFcrNeeded = agents.reduce((sum, a) => sum + (a.surveysNeededForFCR || 0), 0);
  const totalEocNeeded = agents.reduce((sum, a) => sum + (a.surveysNeededForEOC || 0), 0);
  const totalNetDeficit = totalVrrNeeded + totalFcrNeeded + totalEocNeeded;

  const repsWithDeficit = agents.filter(a => {
    const vrr = a.surveysNeededForVRR || 0;
    const fcr = a.surveysNeededForFCR || 0;
    const eoc = a.surveysNeededForEOC || 0;
    return (vrr > 0) || (fcr > 0) || (eoc > 0);
  }).length;

  const repsOnTarget = totalAgents - repsWithDeficit;

  // Copy 1:1 Excel PivotTable TSV
  const handleCopyPivotTable = () => {
    const header = ['Row Labels', 'SURVEYS NEEDED FOR VRR', 'SURVEYS NEEDED FOR FCR', 'SURVEYS NEEDED FOR EOC'].join('\t');
    const rows = sortedAgents.map(a =>
      `${a.name}\t${a.surveysNeededForVRR ?? 0}\t${a.surveysNeededForFCR ?? 0}\t${a.surveysNeededForEOC ?? 0}`
    );
    const totalRow = `Grand Total\t${totalVrrNeeded}\t${totalFcrNeeded}\t${totalEocNeeded}`;
    const tsv = [header, ...rows, totalRow].join('\n');

    if (navigator.clipboard) {
      navigator.clipboard.writeText(tsv).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        onShowToast(`Official Surveys Needed PivotTable copied to clipboard (VRR: +${totalVrrNeeded}, FCR: +${totalFcrNeeded})!`);
      });
    }
  };

  const handleHeaderSort = (field: 'name' | 'vrr' | 'fcr' | 'eoc' | 'total') => {
    if (sortBy === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortBy(field);
      setSortAsc(field === 'name');
    }
  };

  // Adjust survey deficit delta (+1 or -1)
  const handleAdjust = (agentId: string, field: 'surveysNeededForVRR' | 'surveysNeededForFCR' | 'surveysNeededForEOC', delta: number) => {
    const targetAgent = agents.find(a => a.id === agentId);
    if (!targetAgent) return;
    const currentVal = targetAgent[field] ?? 0;
    const newVal = Math.max(0, currentVal + delta);
    if (onUpdateAgentSurveyNeeded) {
      onUpdateAgentSurveyNeeded(agentId, field, newVal);
    }
  };

  // Auto-Compute all deficits from 85% VRR & FCR benchmarks
  const handleAutoComputeDeficits = () => {
    if (!onBatchUpdateAgents) {
      onShowToast('Auto-compute handler not configured.');
      return;
    }
    const updated = agents.map(a => {
      const sample = (a.pegaCasesCount || 0) > 0 ? a.pegaCasesCount : (a.callsAnswered > 0 ? 1 : 0);
      if (sample <= 0) {
        return {
          ...a,
          surveysNeededForVRR: 0,
          surveysNeededForFCR: 0,
          surveysNeededForEOC: 0
        };
      }
      const vrrNeeded = computeSurveysNeededForRate(a.voiceAgentResolution ?? 100, sample, DEFAULT_SURVEY_RATE_BENCHMARK);
      const fcrNeeded = computeSurveysNeededForRate(a.voiceFcr ?? 100, sample, DEFAULT_SURVEY_RATE_BENCHMARK);
      const eocNeeded = computeSurveysNeededForCsat(a.voiceCsat ?? 5.0, sample, DEFAULT_SURVEY_CSAT_BENCHMARK);
      return {
        ...a,
        surveysNeededForVRR: vrrNeeded,
        surveysNeededForFCR: fcrNeeded,
        surveysNeededForEOC: eocNeeded
      };
    });
    onBatchUpdateAgents(updated);
    onShowToast('Auto-calculated surveys needed across all representatives (85% VRR & FCR targets)!');
  };

  // Clear all deficits (All on target)
  const handleClearDeficits = () => {
    if (!onBatchUpdateAgents) return;
    const cleared = agents.map(a => ({
      ...a,
      surveysNeededForVRR: 0,
      surveysNeededForFCR: 0,
      surveysNeededForEOC: 0
    }));
    onBatchUpdateAgents(cleared);
    onShowToast('Cleared all survey deficits (0 needed • all reps on target).');
  };

  return (
    <div className="space-y-4">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
        {/* Surveys for VRR */}
        <div className="bg-slate-850 border border-slate-700/80 rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Surveys for VRR</div>
            <div className="text-2xl font-black text-amber-400 font-mono tracking-tight mt-0.5">
              +{totalVrrNeeded}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Benchmark: {DEFAULT_SURVEY_RATE_BENCHMARK}% VRR
            </div>
          </div>
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* Surveys for FCR */}
        <div className="bg-slate-850 border border-slate-700/80 rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Surveys for FCR</div>
            <div className="text-2xl font-black text-rose-400 font-mono tracking-tight mt-0.5">
              +{totalFcrNeeded}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Benchmark: {DEFAULT_SURVEY_RATE_BENCHMARK}% FCR
            </div>
          </div>
          <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>

        {/* Surveys for EOC */}
        <div className="bg-slate-850 border border-slate-700/80 rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Surveys for EOC</div>
            <div className="text-2xl font-black text-sky-400 font-mono tracking-tight mt-0.5">
              +{totalEocNeeded}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Target CSAT: {DEFAULT_SURVEY_CSAT_BENCHMARK.toFixed(2)}
            </div>
          </div>
          <div className="p-3 bg-sky-500/10 border border-sky-500/20 rounded-xl text-sky-400">
            <FileCheck className="w-5 h-5" />
          </div>
        </div>

        {/* Reps in Deficit */}
        <div className="bg-slate-850 border border-slate-700/80 rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Reps in Deficit</div>
            <div className="text-2xl font-black text-indigo-300 font-mono tracking-tight mt-0.5">
              {repsWithDeficit} <span className="text-sm font-normal text-slate-400">/ {totalAgents}</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              {repsOnTarget} Reps On Target
            </div>
          </div>
          <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400">
            <Filter className="w-5 h-5" />
          </div>
        </div>

        {/* Total Floor Deficit */}
        <div className="bg-slate-850 border border-slate-700/80 rounded-xl p-4 shadow-sm flex items-center justify-between col-span-2 md:col-span-1">
          <div>
            <div className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Total Deficit</div>
            <div className="text-2xl font-black text-rose-300 font-mono tracking-tight mt-0.5">
              +{totalNetDeficit}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              {teamMetrics.totalSurveys} Completed Surveys
            </div>
          </div>
          <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400">
            <Sliders className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="bg-slate-800/95 border border-slate-700 rounded-xl overflow-hidden shadow-2xl">
        {/* Excel Title Bar */}
        <div className="bg-[#107C41] text-white px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs font-semibold select-none shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 bg-white text-[#107C41] font-black rounded flex items-center justify-center text-xs shadow-xs">
              X
            </div>
            <div>
              <h3 className="font-bold text-sm tracking-wide text-white">
                Surveys Needed to Hit Target • VRR, FCR &amp; EOC (Official 1:1 PivotTable)
              </h3>
              <p className="text-[11px] text-emerald-100 font-normal">
                Benchmark: 85.00% Resolution Rate for VRR &amp; FCR &bull; 4.900 CSAT for EOC &bull; PivotTable1 Format
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* View Mode Toggle */}
            <div className="bg-black/30 border border-white/20 rounded-lg p-0.5 flex text-xs">
              <button
                onClick={() => setViewMode('excel')}
                className={`px-3 py-1 rounded-md font-medium transition-all ${
                  viewMode === 'excel'
                    ? 'bg-emerald-800 text-white shadow-sm font-semibold'
                    : 'text-emerald-100 hover:text-white'
                }`}
              >
                1:1 Excel Pivot
              </button>
              <button
                onClick={() => setViewMode('interactive')}
                className={`px-3 py-1 rounded-md font-medium transition-all ${
                  viewMode === 'interactive'
                    ? 'bg-white text-[#107C41] shadow-sm font-semibold'
                    : 'text-emerald-100 hover:text-white'
                }`}
              >
                Interactive Table
              </button>
              <button
                onClick={() => setViewMode('cards')}
                className={`px-3 py-1 rounded-md font-medium transition-all ${
                  viewMode === 'cards'
                    ? 'bg-white text-[#107C41] shadow-sm font-semibold'
                    : 'text-emerald-100 hover:text-white'
                }`}
              >
                Cards View
              </button>
            </div>

            {/* Quick Edit Toggle */}
            <button
              onClick={() => setQuickEdit(!quickEdit)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                quickEdit
                  ? 'bg-amber-400 text-slate-950 border-amber-300 font-bold shadow-sm'
                  : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
              }`}
              title="Toggle inline quick input fields in the table"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{quickEdit ? 'Done Editing' : 'Quick Edit'}</span>
            </button>

            {/* Auto-Compute Deficits Button */}
            <button
              onClick={handleAutoComputeDeficits}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 shadow transition-all cursor-pointer"
              title="Auto-calculate needed surveys from 85% VRR & FCR benchmarks"
            >
              <Calculator className="w-3.5 h-3.5 text-slate-950" />
              <span>Auto-Compute (85% Target)</span>
            </button>

            {/* Clear / Reset Deficits */}
            <button
              onClick={handleClearDeficits}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-black/30 hover:bg-black/50 text-emerald-100 hover:text-white border border-white/20 transition-all cursor-pointer"
              title="Reset all deficits to 0 (all reps on target)"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Zero All</span>
            </button>

            {/* Sync Official Pivot Table Preset Button */}
            <button
              onClick={() => {
                if (onBatchUpdateAgents) {
                  const updated = agents.map(a => {
                    const norm = a.name.toLowerCase().trim();
                    const preset = OFFICIAL_SURVEYS_NEEDED_MAP[norm];
                    if (preset) {
                      return {
                        ...a,
                        surveysNeededForVRR: preset.vrr,
                        surveysNeededForFCR: preset.fcr,
                        surveysNeededForEOC: preset.eoc
                      };
                    }
                    return a;
                  });
                  onBatchUpdateAgents(updated);
                  onShowToast('✓ Applied official Excel Pivot Table: 16 VRR / 103 FCR / 38 EOC Surveys Needed!');
                }
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-400 text-slate-950 hover:bg-amber-300 shadow transition-all cursor-pointer"
              title="Sync all representatives to the official 16 VRR / 103 FCR / 38 EOC Pivot Table breakdown"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Sync 16/103/38 Preset</span>
            </button>

            {/* Open Update Modal */}
            {onOpenSurveysModal && (
              <button
                onClick={onOpenSurveysModal}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-400/40 transition-all cursor-pointer"
                title="Paste PivotTable data from Excel or edit with wizard"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Bulk Paste / Wizard</span>
              </button>
            )}

            {/* Copy Table Button */}
            <button
              onClick={handleCopyPivotTable}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-[#107C41] hover:bg-emerald-50 shadow transition-all cursor-pointer"
              title="Copy official 1:1 Excel PivotTable tab-separated values"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700 font-bold">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#107C41]" />
                  <span>Copy 1:1 Pivot Table</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Toolbar: Search & Filters */}
        <div className="bg-slate-900/80 px-4 py-2.5 border-b border-slate-700/80 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-slate-400 font-semibold uppercase tracking-wider text-[11px]">Filter:</span>
            <button
              onClick={() => setFilterMode('all')}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                filterMode === 'all'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              All Reps ({totalAgents})
            </button>
            <button
              onClick={() => setFilterMode('deficit')}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                filterMode === 'deficit'
                  ? 'bg-rose-600 text-white shadow font-bold'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              Needs Surveys ({repsWithDeficit})
            </button>
            <button
              onClick={() => setFilterMode('on_target')}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                filterMode === 'on_target'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              On Target ({repsOnTarget})
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search representative..."
                value={localSearch}
                onChange={e => setLocalSearch(e.target.value)}
                className="bg-slate-800/90 text-white text-xs pl-8 pr-3 py-1 rounded-lg border border-slate-700 focus:outline-hidden focus:border-emerald-500 w-44 md:w-56"
              />
            </div>
            {localSearch && (
              <button
                onClick={() => setLocalSearch('')}
                className="text-slate-400 hover:text-white text-xs"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* 1:1 Excel Pivot Spreadsheet View */}
        {viewMode === 'excel' && (
          <div className="p-4 bg-slate-950/70 flex flex-col items-center">
            <div className="w-full max-w-4xl bg-white text-slate-900 rounded-lg shadow-2xl border border-slate-300 overflow-hidden font-sans">
              {/* Inner Ribbon Header */}
              <div className="bg-[#2F5597] text-white px-4 py-2 flex items-center justify-between text-xs font-semibold select-none">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 bg-white text-[#2F5597] font-black rounded flex items-center justify-center text-xs shadow-xs">
                    P
                  </div>
                  <span>Surveys Needed for VRR, FCR &amp; EOC • PivotTable1</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[11px] bg-white/20 px-2 py-0.5 rounded font-mono">
                    {sortedAgents.length} Reps Shown &bull; Floor VRR: +{totalVrrNeeded} &bull; FCR: +{totalFcrNeeded}
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse font-sans">
                  <thead>
                    <tr className="bg-[#1F4E79] text-white font-bold text-xs select-none border-b border-black">
                      <th
                        onClick={() => handleHeaderSort('name')}
                        className="py-2.5 px-3 border border-slate-300 w-2/5 cursor-pointer hover:bg-sky-800 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1">
                            Row Labels
                            <ArrowUpDown className="w-3 h-3 text-sky-200" />
                          </span>
                          <span className="text-[10px] text-sky-200 font-normal">▼</span>
                        </div>
                      </th>
                      <th
                        onClick={() => handleHeaderSort('vrr')}
                        className="py-2.5 px-3 border border-slate-300 border-l-2 border-l-emerald-600 text-right w-1/5 font-bold tracking-tight cursor-pointer hover:bg-sky-800 transition-colors"
                      >
                        <div className="flex items-center justify-end gap-1">
                          <span>SURVEYS NEEDED FOR VRR</span>
                          <ArrowUpDown className="w-3 h-3 text-sky-200" />
                        </div>
                      </th>
                      <th
                        onClick={() => handleHeaderSort('fcr')}
                        className="py-2.5 px-3 border border-slate-300 border-l-2 border-l-black text-right w-1/5 font-bold tracking-tight cursor-pointer hover:bg-sky-800 transition-colors"
                      >
                        <div className="flex items-center justify-end gap-1">
                          <span>SURVEYS NEEDED FOR FCR</span>
                          <ArrowUpDown className="w-3 h-3 text-sky-200" />
                        </div>
                      </th>
                      <th
                        onClick={() => handleHeaderSort('eoc')}
                        className="py-2.5 px-3 border border-slate-300 border-l-2 border-l-blue-900 text-right w-1/5 font-bold tracking-tight cursor-pointer hover:bg-sky-800 transition-colors"
                      >
                        <div className="flex items-center justify-end gap-1">
                          <span>SURVEYS NEEDED FOR EOC</span>
                          <ArrowUpDown className="w-3 h-3 text-sky-200" />
                        </div>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white text-slate-900">
                    {sortedAgents.map((agent, idx) => {
                      const vrr = agent.surveysNeededForVRR ?? 0;
                      const fcr = agent.surveysNeededForFCR ?? 0;
                      const eoc = agent.surveysNeededForEOC ?? 0;
                      const hasDeficit = vrr > 0 || fcr > 0 || eoc > 0;

                      return (
                        <tr
                          key={agent.id}
                          onClick={() => !quickEdit && onSelectAgent && onSelectAgent(agent)}
                          className={`border-b border-slate-200 transition-colors ${
                            quickEdit
                              ? 'bg-amber-50/20'
                              : hasDeficit
                              ? 'hover:bg-amber-50/40 cursor-pointer'
                              : 'hover:bg-sky-50 cursor-pointer'
                          }`}
                        >
                          {/* Row Labels (Agent Name) */}
                          <td className="py-2 px-3 border-r border-slate-300 font-normal text-slate-900">
                            <div className="flex items-center justify-between">
                              <span className="font-medium">{agent.name}</span>
                              {hasDeficit && (
                                <span className="text-[10px] bg-rose-100 text-rose-800 px-1.5 py-0.2 rounded font-semibold">
                                  Deficit
                                </span>
                              )}
                            </div>
                          </td>

                          {/* SURVEYS NEEDED FOR VRR */}
                          <td className="py-1 px-2 text-right border-r border-slate-300 border-l-2 border-l-emerald-600 font-mono text-slate-900">
                            {quickEdit ? (
                              <input
                                type="number"
                                min={0}
                                value={vrr}
                                onChange={e => {
                                  const val = parseInt(e.target.value, 10) || 0;
                                  if (onUpdateAgentSurveyNeeded) {
                                    onUpdateAgentSurveyNeeded(agent.id, 'surveysNeededForVRR', val);
                                  }
                                }}
                                className="w-16 text-right border border-slate-400 bg-white font-mono text-xs py-0.5 px-1 rounded font-bold"
                              />
                            ) : vrr > 0 ? (
                              <span className="font-bold text-amber-700 bg-amber-100/80 px-2 py-0.5 rounded">
                                +{vrr}
                              </span>
                            ) : (
                              <span className="text-slate-500">0</span>
                            )}
                          </td>

                          {/* SURVEYS NEEDED FOR FCR */}
                          <td className="py-1 px-2 text-right border-r border-slate-300 border-l-2 border-l-black font-mono text-slate-900">
                            {quickEdit ? (
                              <input
                                type="number"
                                min={0}
                                value={fcr}
                                onChange={e => {
                                  const val = parseInt(e.target.value, 10) || 0;
                                  if (onUpdateAgentSurveyNeeded) {
                                    onUpdateAgentSurveyNeeded(agent.id, 'surveysNeededForFCR', val);
                                  }
                                }}
                                className="w-16 text-right border border-slate-400 bg-white font-mono text-xs py-0.5 px-1 rounded font-bold"
                              />
                            ) : fcr > 0 ? (
                              <span className="font-bold text-rose-700 bg-rose-100/80 px-2 py-0.5 rounded">
                                +{fcr}
                              </span>
                            ) : (
                              <span className="text-slate-500">0</span>
                            )}
                          </td>

                          {/* SURVEYS NEEDED FOR EOC */}
                          <td className="py-1 px-2 text-right border-l-2 border-l-blue-900 font-mono text-slate-900">
                            {quickEdit ? (
                              <input
                                type="number"
                                min={0}
                                value={eoc}
                                onChange={e => {
                                  const val = parseInt(e.target.value, 10) || 0;
                                  if (onUpdateAgentSurveyNeeded) {
                                    onUpdateAgentSurveyNeeded(agent.id, 'surveysNeededForEOC', val);
                                  }
                                }}
                                className="w-16 text-right border border-slate-400 bg-white font-mono text-xs py-0.5 px-1 rounded font-bold"
                              />
                            ) : eoc > 0 ? (
                              <span className="font-bold text-sky-700 bg-sky-100/80 px-2 py-0.5 rounded">
                                +{eoc}
                              </span>
                            ) : (
                              <span className="text-slate-500">0</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-white text-black font-bold text-xs select-none border-t-2 border-t-black">
                      <td className="py-2.5 px-3 border-r border-slate-300 text-black font-bold">
                        Grand Total
                      </td>
                      <td className="py-2.5 px-3 text-right border-r border-slate-300 border-l-2 border-l-emerald-600 text-black font-bold font-mono">
                        {totalVrrNeeded}
                      </td>
                      <td className="py-2.5 px-3 text-right border-r border-slate-300 border-l-2 border-l-black text-black font-bold font-mono">
                        {totalFcrNeeded}
                      </td>
                      <td className="py-2.5 px-3 text-right border-l-2 border-l-blue-900 text-black font-bold font-mono">
                        {totalEocNeeded}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Interactive Modern Table View */}
        {viewMode === 'interactive' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-900/90 text-slate-400 font-semibold uppercase tracking-wider border-b border-slate-700">
                  <th
                    onClick={() => handleHeaderSort('name')}
                    className="py-3 px-4 cursor-pointer hover:text-white transition-colors"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Representative</span>
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    </div>
                  </th>
                  <th className="py-3 px-3 text-center">Current VRR (85%)</th>
                  <th
                    onClick={() => handleHeaderSort('vrr')}
                    className="py-3 px-3 text-center cursor-pointer hover:text-white transition-colors"
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <span>Surveys for VRR</span>
                      <ArrowUpDown className="w-3.5 h-3.5 text-amber-400" />
                    </div>
                  </th>
                  <th className="py-3 px-3 text-center">Current FCR (85%)</th>
                  <th
                    onClick={() => handleHeaderSort('fcr')}
                    className="py-3 px-3 text-center cursor-pointer hover:text-white transition-colors"
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <span>Surveys for FCR</span>
                      <ArrowUpDown className="w-3.5 h-3.5 text-rose-400" />
                    </div>
                  </th>
                  <th
                    onClick={() => handleHeaderSort('eoc')}
                    className="py-3 px-3 text-center cursor-pointer hover:text-white transition-colors"
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <span>Surveys for EOC</span>
                      <ArrowUpDown className="w-3.5 h-3.5 text-sky-400" />
                    </div>
                  </th>
                  <th
                    onClick={() => handleHeaderSort('total')}
                    className="py-3 px-3 text-center cursor-pointer hover:text-white transition-colors"
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <span>Status / Deficit</span>
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    </div>
                  </th>
                  <th className="py-3 px-3 text-center">Quick Adjust</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/60 font-mono">
                {sortedAgents.map(agent => {
                  const vrr = agent.surveysNeededForVRR ?? 0;
                  const fcr = agent.surveysNeededForFCR ?? 0;
                  const eoc = agent.surveysNeededForEOC ?? 0;
                  const currentVrrRate = agent.voiceAgentResolution ?? 100;
                  const currentFcrRate = agent.voiceFcr ?? 100;
                  const status = getSurveysNeededStatus(vrr, fcr, eoc);

                  return (
                    <tr
                      key={agent.id}
                      className={`hover:bg-slate-700/30 transition-colors ${
                        status.totalDeficit > 0 ? 'bg-rose-950/10' : ''
                      }`}
                    >
                      {/* Name */}
                      <td className="py-3 px-4 font-sans font-medium text-white">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-300">
                            {getInitials(agent.name)}
                          </div>
                          <div>
                            <span className="font-bold">{agent.name}</span>
                            <div className="text-[10px] text-slate-400 font-normal">
                              {agent.pegaCasesCount || 0} Surveys &bull; {agent.callsAnswered || 0} Calls
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Current VRR */}
                      <td className="py-3 px-3 text-center font-sans">
                        <span className={`font-semibold ${currentVrrRate >= 85 ? 'text-emerald-400' : 'text-amber-400 font-bold'}`}>
                          {formatPercent(currentVrrRate)}
                        </span>
                      </td>

                      {/* Surveys for VRR */}
                      <td className="py-3 px-3 text-center">
                        {vrr > 0 ? (
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                            +{vrr} needed
                          </span>
                        ) : (
                          <span className="text-emerald-400 text-xs font-semibold">0 (On Target)</span>
                        )}
                      </td>

                      {/* Current FCR */}
                      <td className="py-3 px-3 text-center font-sans">
                        <span className={`font-semibold ${currentFcrRate >= 85 ? 'text-emerald-400' : 'text-rose-400 font-bold'}`}>
                          {formatPercent(currentFcrRate)}
                        </span>
                      </td>

                      {/* Surveys for FCR */}
                      <td className="py-3 px-3 text-center">
                        {fcr > 0 ? (
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40">
                            +{fcr} needed
                          </span>
                        ) : (
                          <span className="text-emerald-400 text-xs font-semibold">0 (On Target)</span>
                        )}
                      </td>

                      {/* Surveys for EOC */}
                      <td className="py-3 px-3 text-center">
                        {eoc > 0 ? (
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-500/20 text-sky-300 border border-sky-500/40">
                            +{eoc} needed
                          </span>
                        ) : (
                          <span className="text-slate-400 text-xs">0</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-3 text-center font-sans">
                        {status.isAllOnTarget ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 px-2 py-0.5 rounded-md">
                            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                            On Target
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-300 bg-rose-950/50 border border-rose-500/30 px-2 py-0.5 rounded-md">
                            <AlertCircle className="w-3 h-3 text-rose-400" />
                            {status.label}
                          </span>
                        )}
                      </td>

                      {/* Quick Adjust Buttons */}
                      <td className="py-3 px-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleAdjust(agent.id, 'surveysNeededForFCR', -1)}
                            className="w-6 h-6 rounded bg-slate-700 hover:bg-slate-600 text-slate-300 flex items-center justify-center font-bold text-xs"
                            title="Decrement FCR needed (-1)"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleAdjust(agent.id, 'surveysNeededForFCR', 1)}
                            className="w-6 h-6 rounded bg-rose-700/60 hover:bg-rose-600 text-white flex items-center justify-center font-bold text-xs"
                            title="Increment FCR needed (+1)"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-900 font-bold border-t-2 border-slate-600 text-white">
                  <td className="py-3 px-4 font-sans font-bold">
                    Floor Total ({sortedAgents.length} Reps)
                  </td>
                  <td className="py-3 px-3 text-center text-slate-400 font-sans">
                    {teamMetrics.avgVoiceRes ? formatPercent(teamMetrics.avgVoiceRes) : '84.20%'}
                  </td>
                  <td className="py-3 px-3 text-center text-amber-400 font-mono text-sm">
                    +{totalVrrNeeded}
                  </td>
                  <td className="py-3 px-3 text-center text-slate-400 font-sans">
                    {teamMetrics.avgFcr ? formatPercent(teamMetrics.avgFcr) : '78.90%'}
                  </td>
                  <td className="py-3 px-3 text-center text-rose-400 font-mono text-sm">
                    +{totalFcrNeeded}
                  </td>
                  <td className="py-3 px-3 text-center text-sky-400 font-mono text-sm">
                    +{totalEocNeeded}
                  </td>
                  <td className="py-3 px-3 text-center font-sans text-xs text-rose-300">
                    +{totalNetDeficit} Total Required
                  </td>
                  <td className="py-3 px-3 text-center text-[10px] text-slate-400 font-normal">
                    {repsWithDeficit} Reps in Deficit
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {/* Cards View */}
        {viewMode === 'cards' && (
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {sortedAgents.map(agent => {
              const vrr = agent.surveysNeededForVRR ?? 0;
              const fcr = agent.surveysNeededForFCR ?? 0;
              const eoc = agent.surveysNeededForEOC ?? 0;
              const status = getSurveysNeededStatus(vrr, fcr, eoc);

              return (
                <div
                  key={agent.id}
                  className={`bg-slate-850 border rounded-xl p-4 transition-all shadow-sm ${
                    status.totalDeficit > 0 ? 'border-rose-500/40' : 'border-slate-700/80'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-slate-700 text-slate-200 font-bold flex items-center justify-center text-xs">
                        {getInitials(agent.name)}
                      </div>
                      <div>
                        <h4 className="font-bold text-white text-sm">{agent.name}</h4>
                        <div className="text-[10px] text-slate-400">
                          {agent.pegaCasesCount || 0} Surveys &bull; {agent.callsAnswered || 0} Calls
                        </div>
                      </div>
                    </div>
                    {status.isAllOnTarget ? (
                      <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold">
                        On Target
                      </span>
                    ) : (
                      <span className="text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/30 px-2 py-0.5 rounded-full font-bold">
                        +{status.totalDeficit} Needed
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 mt-3 text-center font-mono text-xs">
                    <div className="bg-slate-900/60 p-2 rounded-lg border border-slate-700/50">
                      <div className="text-[10px] text-slate-400 font-sans">VRR Needed</div>
                      <div className={`font-bold mt-0.5 ${vrr > 0 ? 'text-amber-400 font-black' : 'text-slate-300'}`}>
                        {vrr > 0 ? `+${vrr}` : '0'}
                      </div>
                    </div>
                    <div className="bg-slate-900/60 p-2 rounded-lg border border-slate-700/50">
                      <div className="text-[10px] text-slate-400 font-sans">FCR Needed</div>
                      <div className={`font-bold mt-0.5 ${fcr > 0 ? 'text-rose-400 font-black' : 'text-slate-300'}`}>
                        {fcr > 0 ? `+${fcr}` : '0'}
                      </div>
                    </div>
                    <div className="bg-slate-900/60 p-2 rounded-lg border border-slate-700/50">
                      <div className="text-[10px] text-slate-400 font-sans">EOC Needed</div>
                      <div className={`font-bold mt-0.5 ${eoc > 0 ? 'text-sky-400 font-black' : 'text-slate-300'}`}>
                        {eoc > 0 ? `+${eoc}` : '0'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-700/60 text-xs">
                    <span className="text-slate-400 font-sans">
                      VRR: {formatPercent(agent.voiceAgentResolution ?? 100)} &bull; FCR: {formatPercent(agent.voiceFcr ?? 100)}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleAdjust(agent.id, 'surveysNeededForVRR', 1)}
                        className="px-2 py-0.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded text-[11px] font-bold"
                      >
                        +VRR
                      </button>
                      <button
                        onClick={() => handleAdjust(agent.id, 'surveysNeededForFCR', 1)}
                        className="px-2 py-0.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 rounded text-[11px] font-bold"
                      >
                        +FCR
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
