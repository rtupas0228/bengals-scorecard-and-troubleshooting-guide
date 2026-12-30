import React, { useState } from 'react';
import { AgentProfile } from '../types';
import {
  computeLeadsMissing,
  computeLeadsSurplus,
  getLeadsStatus,
  DEFAULT_LEAD_TARGET
} from '../utils';
import {
  Copy,
  Check,
  Target,
  Plus,
  Minus,
  ArrowUpDown,
  Sparkles,
  Award,
  AlertCircle,
  CheckCircle2,
  Filter,
  Search,
  RotateCcw
} from 'lucide-react';

interface Props {
  agents: AgentProfile[];
  teamMetrics: {
    totalLeads: number;
    totalOptys?: number;
    totalCalls: number;
  };
  onAdjustLead?: (agentId: string, delta: number) => void;
  onSetLead?: (agentId: string, count: number) => void;
  onOpenEditor?: () => void;
  onSyncOfficialExcel24Leads?: () => void;
  onSyncOfficialExcel21Leads?: () => void;
  onSyncOfficialExcel18Leads?: () => void;
  onSyncOfficial14Leads?: () => void;
  onSyncOfficial12Leads?: () => void;
  onSyncOfficial8Leads?: () => void;
  onSyncOfficial39Leads?: () => void;
  onSyncOfficial35Leads?: () => void;
  onSyncOfficial28Leads?: () => void;
  onSyncOfficial22Leads?: () => void;
  onSyncOfficial18Leads?: () => void;
  onShowToast: (msg: string) => void;
  searchQuery?: string;
}

export const OfficialLeadsRunningTable: React.FC<Props> = ({
  agents,
  teamMetrics,
  onAdjustLead,
  onSetLead,
  onOpenEditor,
  onSyncOfficialExcel24Leads,
  onSyncOfficialExcel21Leads,
  onSyncOfficialExcel18Leads,
  onSyncOfficial14Leads,
  onSyncOfficial12Leads,
  onSyncOfficial8Leads,
  onSyncOfficial39Leads,
  onSyncOfficial35Leads,
  onSyncOfficial28Leads,
  onSyncOfficial22Leads,
  onSyncOfficial18Leads,
  onShowToast,
  searchQuery = ''
}) => {
  const [copied, setCopied] = useState(false);
  const [copiedPivot, setCopiedPivot] = useState(false);
  const [viewMode, setViewMode] = useState<'pivot' | 'excel' | 'interactive'>('pivot');
  const [showZeroRepsInPivot, setShowZeroRepsInPivot] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'missing' | 'achieved'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'leads' | 'missing'>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [localSearch, setLocalSearch] = useState('');

  const targetPerRep = DEFAULT_LEAD_TARGET; // 6

  // Search filtering
  const activeQuery = (searchQuery || localSearch).toLowerCase().trim();
  const searchFiltered = agents.filter(a =>
    !activeQuery || a.name.toLowerCase().includes(activeQuery)
  );

  // Status filtering
  const filteredAgents = searchFiltered.filter(a => {
    const leads = a.leads || 0;
    const missing = computeLeadsMissing(leads, targetPerRep);
    if (filterMode === 'missing') return missing > 0;
    if (filterMode === 'achieved') return leads >= targetPerRep;
    return true;
  });

  // Sorting
  const sortedAgents = [...filteredAgents].sort((a, b) => {
    if (sortBy === 'name') {
      return sortAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name);
    }
    const aLeads = a.leads || 0;
    const bLeads = b.leads || 0;
    if (sortBy === 'leads') {
      return sortAsc ? aLeads - bLeads : bLeads - aLeads;
    }
    const aMissing = computeLeadsMissing(aLeads, targetPerRep);
    const bMissing = computeLeadsMissing(bLeads, targetPerRep);
    return sortAsc ? aMissing - bMissing : bMissing - aMissing;
  });

  // Floor summary calculations
  const totalAgents = agents.length;
  const totalLeadsRunning = agents.reduce((sum, a) => sum + (a.leads || 0), 0);
  const totalTarget = totalAgents * targetPerRep;
  const totalMissing = agents.reduce((sum, a) => sum + computeLeadsMissing(a.leads || 0, targetPerRep), 0);
  const totalSurplus = agents.reduce((sum, a) => sum + computeLeadsSurplus(a.leads || 0, targetPerRep), 0);
  const achievedRepsCount = agents.filter(a => (a.leads || 0) >= targetPerRep).length;
  const pendingRepsCount = totalAgents - achievedRepsCount;
  const teamCompletionPct = totalTarget > 0 ? ((totalLeadsRunning / totalTarget) * 100).toFixed(1) : '0';

  // Copy TSV format for Excel / Google Sheets
  const handleCopyTable = () => {
    const headers = ['Sort by 2', 'LEADs Running', 'Target', 'Missing to Hit 6', 'Surplus', 'Status'].join('\t');
    const rows = sortedAgents.map(a => {
      const leads = a.leads || 0;
      const missing = computeLeadsMissing(leads, targetPerRep);
      const surplus = computeLeadsSurplus(leads, targetPerRep);
      const status = leads >= targetPerRep
        ? (surplus > 0 ? `Target Met (+${surplus} Surplus)` : 'Target Met (6/6)')
        : `Missing ${missing}`;
      return `${a.name}\t${leads}\t${targetPerRep}\t${missing}\t${surplus > 0 ? `+${surplus}` : '-'}\t${status}`;
    });
    const totalRow = `Total Floor Leads\t${totalLeadsRunning}\t${totalTarget}\t${totalMissing}\t+${totalSurplus}\t${achievedRepsCount}/${totalAgents} Reps Met (${teamCompletionPct}%)`;
    const tsv = [headers, ...rows, totalRow].join('\n');

    if (navigator.clipboard) {
      navigator.clipboard.writeText(tsv).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        onShowToast(`Official Leads Running table (Target 6 • ${totalMissing} Missing) copied to clipboard!`);
      });
    }
  };

  // Copy exact 2-column PivotTable format (Sort by 2 & LEADs) matching floor screenshot
  const handleCopyPivotTable = () => {
    const activePivotReps = showZeroRepsInPivot
      ? sortedAgents
      : sortedAgents.filter(a => (a.leads || 0) > 0);
    const headers = ['Sort by 2', 'LEADs'].join('\t');
    const rows = activePivotReps.map(a => `${a.name}\t${a.leads || 0}`);
    const totalRow = `\t${totalLeadsRunning}`;
    const tsv = [headers, ...rows, totalRow].join('\n');

    if (navigator.clipboard) {
      navigator.clipboard.writeText(tsv).then(() => {
        setCopiedPivot(true);
        setTimeout(() => setCopiedPivot(false), 2000);
        onShowToast(`Copied exact 2-column PivotTable (${totalLeadsRunning} Floor LEADs) to clipboard!`);
      });
    }
  };

  const handleHeaderSort = (field: 'name' | 'leads' | 'missing') => {
    if (sortBy === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortBy(field);
      setSortAsc(field === 'name');
    }
  };

  return (
    <div className="space-y-4">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {/* Total Running */}
        <div className="bg-slate-850 border border-slate-700/80 rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Leads Running</div>
            <div className="text-2xl font-black text-emerald-400 font-mono tracking-tight mt-0.5">
              {totalLeadsRunning}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Goal: {totalTarget} ({teamCompletionPct}%)
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Target className="w-5 h-5" />
          </div>
        </div>

        {/* Missing to Target */}
        <div className="bg-slate-850 border border-rose-500/30 bg-rose-950/10 rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] text-rose-300 font-medium uppercase tracking-wider">Missing to Hit 6</div>
            <div className="text-2xl font-black text-rose-400 font-mono tracking-tight mt-0.5">
              {totalMissing}
            </div>
            <div className="text-[11px] text-rose-300/80 mt-1">
              {pendingRepsCount} reps still pending
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>

        {/* Target Achieved Reps */}
        <div className="bg-slate-850 border border-amber-500/30 bg-amber-950/10 rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] text-amber-300 font-medium uppercase tracking-wider">Target Achieved</div>
            <div className="text-2xl font-black text-amber-300 font-mono tracking-tight mt-0.5">
              {achievedRepsCount} <span className="text-xs text-slate-400 font-normal">/ {totalAgents} Reps</span>
            </div>
            <div className="text-[11px] text-amber-200/80 mt-1">
              {totalSurplus > 0 ? `+${totalSurplus} surplus generated` : 'At or above goal'}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-300">
            <Award className="w-5 h-5" />
          </div>
        </div>

        {/* Standard Benchmark */}
        <div className="bg-slate-850 border border-indigo-500/30 bg-indigo-950/10 rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] text-indigo-300 font-medium uppercase tracking-wider">Target Benchmark</div>
            <div className="text-2xl font-black text-indigo-300 font-mono tracking-tight mt-0.5">
              6.0 <span className="text-xs text-slate-400 font-normal">Leads / Rep</span>
            </div>
            <div className="text-[11px] text-indigo-200/80 mt-1">
              Standard official quota
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-300">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="bg-slate-850 border border-slate-700/80 rounded-2xl overflow-hidden shadow-2xl">
        {/* Header Ribbon */}
        <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 px-4 py-3.5 border-b border-slate-700 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl border border-emerald-500/30 shadow-xs">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white tracking-wide">
                  Leads Running & Missing Tracker
                </h3>
                <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  Target = 6 Leads
                </span>
                <span className="bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {totalMissing} Missing to Hit Goal
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Official floor running leaderboard with active leads, target benchmarks, and missing counts
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* View Mode Toggle */}
            <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/10">
              <button
                onClick={() => setViewMode('pivot')}
                className={`text-xs px-2.5 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                  viewMode === 'pivot'
                    ? 'bg-[#1F4E79] text-white font-bold shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Sort by 2 (Pivot Replica)
              </button>
              <button
                onClick={() => setViewMode('excel')}
                className={`text-xs px-2.5 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                  viewMode === 'excel'
                    ? 'bg-[#107C41] text-white font-bold shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                1:1 Spreadsheet
              </button>
              <button
                onClick={() => setViewMode('interactive')}
                className={`text-xs px-2.5 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                  viewMode === 'interactive'
                    ? 'bg-indigo-600 text-white font-bold shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Interactive Table (+ / -)
              </button>
            </div>

            {/* Filter Toggle */}
            <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-xs">
              <button
                onClick={() => setFilterMode('all')}
                className={`px-2 py-1 rounded-md transition-colors ${
                  filterMode === 'all' ? 'bg-slate-700 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                All ({totalAgents})
              </button>
              <button
                onClick={() => setFilterMode('missing')}
                className={`px-2 py-1 rounded-md transition-colors ${
                  filterMode === 'missing' ? 'bg-rose-600 text-white font-bold' : 'text-rose-300 hover:text-white'
                }`}
              >
                Missing ({pendingRepsCount})
              </button>
              <button
                onClick={() => setFilterMode('achieved')}
                className={`px-2 py-1 rounded-md transition-colors ${
                  filterMode === 'achieved' ? 'bg-emerald-600 text-white font-bold' : 'text-emerald-300 hover:text-white'
                }`}
              >
                Achieved ({achievedRepsCount})
              </button>
            </div>

            {/* Copy Button */}
            {viewMode === 'pivot' ? (
              <button
                onClick={handleCopyPivotTable}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#1F4E79] hover:bg-[#163a5c] text-white shadow-sm transition-all border border-sky-400/40 cursor-pointer"
                title="Copy exact 2-column Pivot table (Sort by 2 & LEADs)"
              >
                {copiedPivot ? <Check className="w-3.5 h-3.5 text-white" /> : <Copy className="w-3.5 h-3.5 text-white" />}
                <span>{copiedPivot ? 'Copied Pivot!' : 'Copy Pivot (2 Cols)'}</span>
              </button>
            ) : (
              <button
                onClick={handleCopyTable}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition-all border border-emerald-400/40 cursor-pointer"
                title="Copy table formatted for Excel or Google Sheets"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-white" /> : <Copy className="w-3.5 h-3.5 text-white" />}
                <span>{copied ? 'Copied Table!' : 'Copy Spreadsheet Table'}</span>
              </button>
            )}

            {/* Sync Official 24 Leads Button (Latest Excel PivotTable Report from image_0998c0ef.png) */}
            {onSyncOfficialExcel24Leads && (
              <button
                onClick={onSyncOfficialExcel24Leads}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-400 shadow-sm ring-2 ring-emerald-400/40 transition-all cursor-pointer"
                title="Synchronize all representatives with latest official 24 Leads Excel PivotTable report (Sort by 2 & LEADs from image_0998c0ef.png: Boris 6, Brylle 1, Christopher 2, Dave 3, Edden-Mae 8, Wrhinnon 4; Total 24)"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Sync Official 24 Leads (Excel Pivot)</span>
              </button>
            )}

            {/* Sync Previous Official 21 Leads Button (Excel PivotTable Report from image_857c79df.png) */}
            {onSyncOfficialExcel21Leads && (
              <button
                onClick={onSyncOfficialExcel21Leads}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 shadow-xs transition-all cursor-pointer"
                title="Synchronize all representatives with previous official 21 Leads Excel PivotTable report (Sort by 2 & LEADs from image_857c79df.png: Boris 5, Brylle 1, Christopher 1, Dave 3, Edden-Mae 8, Wrhinnon 3; Total 21)"
              >
                <span>Sync 21 Leads (Excel)</span>
              </button>
            )}

            {/* Sync Previous Official 18 Leads Button (Excel PivotTable Report from image_46914860.png) */}
            {onSyncOfficialExcel18Leads && (
              <button
                onClick={onSyncOfficialExcel18Leads}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 shadow-xs transition-all cursor-pointer"
                title="Synchronize all representatives with previous 18 Leads Excel PivotTable report (Sort by 2 & LEADs from image_46914860.png: Boris 5, Brylle 1, Dave 2, Edden-Mae 7, Wrhinnon 3; Total 18)"
              >
                <span>Sync 18 Leads (Excel)</span>
              </button>
            )}

            {/* Sync Official 14 Leads Button (Previous Excel PivotTable Report from image_534dad16.png) */}
            {onSyncOfficial14Leads && (
              <button
                onClick={onSyncOfficial14Leads}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 shadow-xs transition-all cursor-pointer"
                title="Synchronize all representatives with previous 14 Leads Excel PivotTable report (Sort by 2 & LEADs from image_534dad16.png: Boris 5, Brylle 1, Dave 1, Edden-Mae 5, Wrhinnon 2; Total 14)"
              >
                <span>Sync 14 Leads</span>
              </button>
            )}

            {/* Sync Official 12 Leads Button (Excel PivotTable Report from image_c58d3739.png) */}
            {onSyncOfficial12Leads && (
              <button
                onClick={onSyncOfficial12Leads}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 shadow-xs transition-all cursor-pointer"
                title="Synchronize all representatives with 12 Leads Excel PivotTable report"
              >
                <span>Sync 12 Leads</span>
              </button>
            )}

            {/* Sync Official 8 Leads Button */}
            {onSyncOfficial8Leads && (
              <button
                onClick={onSyncOfficial8Leads}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 shadow-xs transition-all cursor-pointer"
                title="Synchronize all representatives with 8 Leads Excel PivotTable report"
              >
                <span>Sync 8 Leads</span>
              </button>
            )}

            {/* Sync Official 39 Leads Button (Excel PivotTable Report from image_232a1395.png) */}
            {onSyncOfficial39Leads && (
              <button
                onClick={onSyncOfficial39Leads}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 shadow-xs transition-all cursor-pointer"
                title="Synchronize all representatives with official 39 Leads Excel PivotTable report (Sort by 2 & LEADs)"
              >
                <span>Sync 39 Leads</span>
              </button>
            )}

            {/* Sync Official 35 Leads Button */}
            {onSyncOfficial35Leads && (
              <button
                onClick={onSyncOfficial35Leads}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 shadow-xs transition-all cursor-pointer"
                title="Synchronize all representatives with official 35 Leads Excel PivotTable report"
              >
                <span>Sync 35 Leads</span>
              </button>
            )}

            {/* Sync Official 28 Leads Button (Excel PivotTable Report) */}
            {onSyncOfficial28Leads && (
              <button
                onClick={onSyncOfficial28Leads}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 shadow-xs transition-all cursor-pointer"
                title="Synchronize all representatives with 28 Leads Excel PivotTable report"
              >
                <span>Sync 28 Leads</span>
              </button>
            )}

            {/* Sync Official 22 Leads Button */}
            {onSyncOfficial22Leads && (
              <button
                onClick={onSyncOfficial22Leads}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-950/70 hover:bg-emerald-900 text-emerald-300 border border-emerald-500/40 shadow-xs transition-all cursor-pointer"
                title="Synchronize all representatives with 22 Leads floor report"
              >
                <span>Sync 22 Leads</span>
              </button>
            )}

            {/* Sync Baseline 18 Leads Button */}
            {onSyncOfficial18Leads && (
              <button
                onClick={onSyncOfficial18Leads}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 shadow-xs transition-all cursor-pointer"
                title="Synchronize all representatives with baseline 18 Leads Excel report"
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
                <span>Sync 18 Leads</span>
              </button>
            )}

            {/* Update Leads Modal Button */}
            {onOpenEditor && (
              <button
                onClick={onOpenEditor}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition-all border border-indigo-400/40 cursor-pointer"
                title="Open editor to adjust leads or paste raw pivot table"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Update Leads Running</span>
              </button>
            )}
          </div>
        </div>

        {/* Pivot Replica Mode (Matches uploaded floor report image exactly) */}
        {viewMode === 'pivot' && (
          <div className="p-4 sm:p-6 bg-slate-950/70 flex flex-col items-center">
            <div className="w-full max-w-lg bg-white text-slate-900 rounded-lg shadow-2xl border border-slate-300 overflow-hidden font-sans">
              {/* Pivot Header Bar */}
              <div className="bg-[#1F4E79] text-white px-4 py-2.5 flex items-center justify-between text-xs font-semibold select-none">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 bg-white text-[#1F4E79] font-black rounded flex items-center justify-center text-xs shadow-xs">
                    P
                  </div>
                  <span className="font-bold tracking-wide">
                    Floor Pivot Table • Sort by 2 &bull; LEADs
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowZeroRepsInPivot(!showZeroRepsInPivot)}
                    className="bg-white/20 hover:bg-white/30 px-2 py-0.5 rounded text-[10px] font-mono transition-colors cursor-pointer"
                    title="Toggle display of reps with 0 leads"
                  >
                    {showZeroRepsInPivot ? 'Hide 0-Lead Reps' : 'Show All 10 Reps'}
                  </button>
                  <span className="bg-white/20 px-2 py-0.5 rounded text-[11px] font-mono">
                    Total: {totalLeadsRunning}
                  </span>
                </div>
              </div>

              {/* Exact 2-Column Table Replica */}
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm text-left border-collapse font-sans">
                  <thead>
                    <tr className="bg-white text-slate-800 border-b border-slate-300">
                      <th
                        onClick={() => handleHeaderSort('name')}
                        className="py-3 px-6 border-r border-slate-300 font-normal text-slate-800 text-sm cursor-pointer hover:bg-slate-50 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <span>Sort by 2</span>
                          <ArrowUpDown className="w-3 h-3 text-slate-400" />
                        </div>
                      </th>
                      <th
                        onClick={() => handleHeaderSort('leads')}
                        className="py-3 px-6 text-right font-normal text-slate-800 text-sm cursor-pointer hover:bg-slate-50 transition-colors w-36"
                      >
                        <div className="flex items-center justify-end gap-1">
                          <span>LEADs</span>
                          <ArrowUpDown className="w-3 h-3 text-slate-400" />
                        </div>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedAgents
                      .filter(a => showZeroRepsInPivot || (a.leads || 0) > 0)
                      .map((agent, index) => {
                        const leads = agent.leads || 0;
                        const isEven = index % 2 === 1;

                        return (
                          <tr
                            key={`pivot-${agent.id}`}
                            className={`border-b border-slate-200 transition-colors ${
                              isEven ? 'bg-[#F2F2F2]' : 'bg-white'
                            } hover:bg-amber-50/60`}
                          >
                            {/* Sort by 2 (Representative Name) */}
                            <td className="py-2 px-6 border-r border-slate-300 text-slate-800 font-normal">
                              {agent.name}
                            </td>

                            {/* LEADs Count */}
                            <td className="py-2 px-6 text-right font-normal text-slate-900 font-sans">
                              {leads}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                  <tfoot>
                    {/* Exact Screenshot Total Row (Blank Left, Total Number Right) */}
                    <tr className="border-t border-slate-300 bg-white">
                      <td className="py-2.5 px-6 border-r border-slate-300 text-slate-800 font-normal">
                        {/* Empty cell as in original pivot table */}
                      </td>
                      <td className="py-2.5 px-6 text-right font-normal text-slate-950 text-sm font-sans">
                        {totalLeadsRunning}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 1:1 Spreadsheet Mode (Excel Theme) */}
        {viewMode === 'excel' && (
          <div className="p-4 sm:p-6 bg-slate-950/70 flex flex-col items-center">
            <div className="w-full max-w-4xl bg-white text-slate-900 rounded-lg shadow-2xl border border-slate-300 overflow-hidden font-sans">
              {/* Excel Green Banner */}
              <div className="bg-[#107C41] text-white px-4 py-2.5 flex items-center justify-between text-xs font-semibold select-none">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 bg-white text-[#107C41] font-black rounded flex items-center justify-center text-xs shadow-xs">
                    X
                  </div>
                  <span className="font-bold tracking-wide">
                    Leads Running Matrix • Sort by 2 & Target 6 (1:1 Spreadsheet Format)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="bg-white/20 px-2 py-0.5 rounded text-[11px] font-mono">
                    {sortedAgents.length} Reps Listed
                  </span>
                  <span className="bg-white/20 px-2 py-0.5 rounded text-[11px] font-mono">
                    Target: 6 / Rep
                  </span>
                </div>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm text-left border-collapse font-sans">
                  <thead>
                    <tr className="bg-white text-slate-800 border-b border-slate-300">
                      <th
                        onClick={() => handleHeaderSort('name')}
                        className="py-3 px-4 border-r border-slate-200 font-semibold text-slate-800 cursor-pointer hover:bg-slate-100 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <span>Sort by 2 (Agent Name)</span>
                          <ArrowUpDown className="w-3 h-3 text-slate-400" />
                        </div>
                      </th>
                      <th
                        onClick={() => handleHeaderSort('leads')}
                        className="py-3 px-4 border-r border-slate-200 text-center font-semibold text-slate-800 cursor-pointer hover:bg-slate-100 transition-colors w-28"
                      >
                        <div className="flex items-center justify-center gap-1">
                          <span>LEADs</span>
                          <ArrowUpDown className="w-3 h-3 text-slate-400" />
                        </div>
                      </th>
                      <th className="py-3 px-4 border-r border-slate-200 text-center font-semibold text-slate-800 w-24">
                        Target
                      </th>
                      <th
                        onClick={() => handleHeaderSort('missing')}
                        className="py-3 px-4 border-r border-slate-200 text-center font-semibold text-slate-800 cursor-pointer hover:bg-slate-100 transition-colors w-32"
                      >
                        <div className="flex items-center justify-center gap-1">
                          <span>Missing</span>
                          <ArrowUpDown className="w-3 h-3 text-slate-400" />
                        </div>
                      </th>
                      <th className="py-3 px-4 text-center font-semibold text-slate-800 w-44">
                        Status / Achievement
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedAgents.map((agent, index) => {
                      const leads = agent.leads || 0;
                      const missing = computeLeadsMissing(leads, targetPerRep);
                      const surplus = computeLeadsSurplus(leads, targetPerRep);
                      const isMet = leads >= targetPerRep;

                      return (
                        <tr
                          key={`excel-leads-${agent.id}`}
                          className={`transition-colors border-b border-slate-200/80 hover:bg-amber-50/50 ${
                            index % 2 === 1 ? 'bg-[#F9F9F9]' : 'bg-white'
                          }`}
                        >
                          {/* Agent Name */}
                          <td className="py-2.5 px-4 border-r border-slate-200 text-slate-800 font-medium">
                            {agent.name}
                          </td>

                          {/* Leads Running */}
                          <td
                            className={`py-2.5 px-4 border-r border-slate-200 text-center font-mono font-bold text-sm ${
                              isMet ? 'bg-[#E2EFDA] text-emerald-900' : leads > 0 ? 'text-slate-900' : 'text-slate-400'
                            }`}
                          >
                            {leads}
                          </td>

                          {/* Target */}
                          <td className="py-2.5 px-4 border-r border-slate-200 text-center font-mono text-slate-600">
                            {targetPerRep}
                          </td>

                          {/* Missing */}
                          <td
                            className={`py-2.5 px-4 border-r border-slate-200 text-center font-mono font-bold text-sm ${
                              missing === 0
                                ? 'bg-[#E2EFDA] text-emerald-800'
                                : missing <= 2
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {missing === 0 ? '0' : missing}
                          </td>

                          {/* Status */}
                          <td className="py-2.5 px-4 text-center text-xs">
                            {isMet ? (
                              <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-[#E2EFDA] px-2.5 py-0.5 rounded-full border border-emerald-300">
                                <CheckCircle2 className="w-3 h-3" />
                                {surplus > 0 ? `Met (+${surplus} Surplus)` : 'Target Met (6/6)'}
                              </span>
                            ) : leads > 0 ? (
                              <span className="inline-flex items-center gap-1 font-medium text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-300">
                                <span>Missing {missing}</span>
                                <span className="text-[10px] text-amber-700">({leads}/6)</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-medium text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full border border-rose-300">
                                <span>Missing 6</span>
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    {/* Excel Total Row */}
                    <tr className="border-t-2 border-slate-400 font-bold bg-[#EBEBEB]">
                      <td className="py-3 px-4 border-r border-slate-300 text-slate-900 font-bold text-sm">
                        Total Floor Leads
                      </td>
                      <td className="py-3 px-4 border-r border-slate-300 text-center font-mono text-slate-950 text-base font-black bg-[#E2EFDA]">
                        {totalLeadsRunning}
                      </td>
                      <td className="py-3 px-4 border-r border-slate-300 text-center font-mono text-slate-900 text-sm">
                        {totalTarget}
                      </td>
                      <td className="py-3 px-4 border-r border-slate-300 text-center font-mono text-rose-700 text-sm font-black bg-rose-50">
                        {totalMissing}
                      </td>
                      <td className="py-3 px-4 text-center text-xs font-bold text-slate-800">
                        {achievedRepsCount}/{totalAgents} Reps Met ({teamCompletionPct}%)
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Interactive Mode (Dark UI with Quick Adjust) */}
        {viewMode === 'interactive' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-900 text-slate-300 font-bold border-b border-slate-700 uppercase tracking-wider text-[11px]">
                  <th
                    onClick={() => handleHeaderSort('name')}
                    className="py-3 px-4 border-r border-slate-700/60 cursor-pointer hover:bg-slate-800/80 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span>Representative</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th
                    onClick={() => handleHeaderSort('leads')}
                    className="py-3 px-4 border-r border-slate-700/60 text-center cursor-pointer hover:bg-slate-800/80 transition-colors w-32"
                  >
                    <div className="flex items-center justify-center gap-1">
                      <span>Running Leads</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="py-3 px-3 border-r border-slate-700/60 text-center w-24">
                    Target
                  </th>
                  <th
                    onClick={() => handleHeaderSort('missing')}
                    className="py-3 px-4 border-r border-slate-700/60 text-center cursor-pointer hover:bg-slate-800/80 transition-colors w-28"
                  >
                    <div className="flex items-center justify-center gap-1">
                      <span>Missing</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="py-3 px-4 border-r border-slate-700/60 w-44">
                    Progress to 6
                  </th>
                  <th className="py-3 px-4 text-center w-36">
                    Quick Adjust
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {sortedAgents.map((agent, index) => {
                  const leads = agent.leads || 0;
                  const missing = computeLeadsMissing(leads, targetPerRep);
                  const surplus = computeLeadsSurplus(leads, targetPerRep);
                  const isMet = leads >= targetPerRep;
                  const pct = Math.min(100, (leads / targetPerRep) * 100);

                  return (
                    <tr
                      key={agent.id}
                      className={`hover:bg-slate-800/50 transition-colors ${
                        index % 2 === 1 ? 'bg-slate-900/30' : 'bg-transparent'
                      }`}
                    >
                      {/* Name */}
                      <td className="py-3 px-4 border-r border-slate-800 font-medium text-slate-100">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-sm">{agent.name}</span>
                          {isMet && (
                            <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-500/40 px-2 py-0.5 rounded-full">
                              Goal Met
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Leads Count */}
                      <td className="py-3 px-4 border-r border-slate-800 text-center">
                        <span
                          className={`inline-block font-mono font-bold text-base px-2.5 py-0.5 rounded-lg ${
                            isMet
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : leads > 0
                              ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                              : 'text-slate-500'
                          }`}
                        >
                          {leads}
                        </span>
                      </td>

                      {/* Target */}
                      <td className="py-3 px-3 border-r border-slate-800 text-center font-mono text-slate-400">
                        {targetPerRep}
                      </td>

                      {/* Missing */}
                      <td className="py-3 px-4 border-r border-slate-800 text-center font-mono font-bold">
                        {missing === 0 ? (
                          <span className="text-emerald-400 bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-500/30">
                            0 (Met)
                          </span>
                        ) : (
                          <span
                            className={`px-2 py-0.5 rounded ${
                              missing <= 2
                                ? 'text-amber-400 bg-amber-950/40 border border-amber-500/30'
                                : 'text-rose-400 bg-rose-950/40 border border-rose-500/30'
                            }`}
                          >
                            {missing}
                          </span>
                        )}
                      </td>

                      {/* Progress Bar */}
                      <td className="py-3 px-4 border-r border-slate-800">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[10px]">
                            <span className={isMet ? 'text-emerald-300 font-bold' : 'text-slate-400'}>
                              {pct.toFixed(0)}%
                            </span>
                            <span className="text-slate-500">
                              {leads}/{targetPerRep}
                            </span>
                          </div>
                          <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                isMet ? 'bg-emerald-400' : leads > 0 ? 'bg-amber-400' : 'bg-slate-700'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Quick Adjust Buttons */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => onAdjustLead && onAdjustLead(agent.id, -1)}
                            disabled={leads <= 0}
                            className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:hover:bg-slate-800 text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
                            title="Decrease (-1)"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => onAdjustLead && onAdjustLead(agent.id, 1)}
                            className="w-6 h-6 rounded bg-slate-800 hover:bg-emerald-600 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                            title="Increase (+1)"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          {leads < targetPerRep && onSetLead && (
                            <button
                              onClick={() => onSetLead(agent.id, targetPerRep)}
                              className="text-[10px] font-bold bg-indigo-600/30 hover:bg-indigo-600 text-indigo-300 hover:text-white px-2 py-1 rounded transition-colors cursor-pointer"
                              title="Set immediately to target (6)"
                            >
                              Hit 6
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-900 border-t-2 border-slate-700 text-xs font-bold">
                  <td className="py-3 px-4 border-r border-slate-800 text-slate-200">
                    Floor Total ({totalAgents} Reps)
                  </td>
                  <td className="py-3 px-4 border-r border-slate-800 text-center font-mono text-emerald-400 text-base font-black">
                    {totalLeadsRunning}
                  </td>
                  <td className="py-3 px-3 border-r border-slate-800 text-center font-mono text-slate-300">
                    {totalTarget}
                  </td>
                  <td className="py-3 px-4 border-r border-slate-800 text-center font-mono text-rose-400 text-sm font-black">
                    {totalMissing}
                  </td>
                  <td colSpan={2} className="py-3 px-4 text-slate-400 text-xs">
                    {achievedRepsCount}/{totalAgents} Reps Met ({teamCompletionPct}%) • {totalSurplus > 0 && `+${totalSurplus} Surplus`}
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
