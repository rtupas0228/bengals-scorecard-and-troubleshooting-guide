import React, { useMemo, useState } from 'react';
import { LeaderCsvFileRecord } from '../types';
import {
  buildAgentPerformanceScorecard,
  renderAgentScorecardPngBlob,
  ScorecardColumnOverrides,
  ScorecardTargets
} from '../utils/agentPerformanceScorecard';
import { Camera, Check, Copy, ImageDown, Calendar, Users, SlidersHorizontal, AlertTriangle } from 'lucide-react';

interface Props {
  file: LeaderCsvFileRecord;
  headers: string[];
  scopedRows: string[][];
  vaultFiles: LeaderCsvFileRecord[];
  supervisorFilterKey: string;
  supervisorDisplayLabel: string;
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

function formatReadableDate(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return iso;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

export const LeaderAgentScorecardPanel: React.FC<Props> = ({
  file,
  headers,
  scopedRows,
  vaultFiles,
  supervisorFilterKey,
  supervisorDisplayLabel,
  onShowToast,
  onOpenShareImageModal
}) => {
  const [csatTarget, setCsatTarget] = useState<number>(4.95);
  const [fcrTargetPct, setFcrTargetPct] = useState<number>(87);
  const [agentResTargetPct, setAgentResTargetPct] = useState<number>(90);
  const [takeRateTargetPct, setTakeRateTargetPct] = useState<number>(36);
  const [selectedDateFilter, setSelectedDateFilter] = useState<string>('all');
  const [customTitle, setCustomTitle] = useState<string>('');
  const [copiedTsv, setCopiedTsv] = useState(false);
  const [copiedImg, setCopiedImg] = useState(false);
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [showColumnMapper, setShowColumnMapper] = useState(false);
  const [colOverrides, setColOverrides] = useState<ScorecardColumnOverrides>({});
  const [formatBinaryAsPct, setFormatBinaryAsPct] = useState(false);

  const targets: ScorecardTargets = useMemo(
    () => ({ csatTarget, fcrTargetPct, agentResTargetPct, takeRateTargetPct }),
    [csatTarget, fcrTargetPct, agentResTargetPct, takeRateTargetPct]
  );

  const scorecard = useMemo(
    () =>
      buildAgentPerformanceScorecard(
        file,
        headers,
        scopedRows,
        vaultFiles,
        targets,
        supervisorFilterKey,
        selectedDateFilter,
        colOverrides
      ),
    [file, headers, scopedRows, vaultFiles, targets, supervisorFilterKey, selectedDateFilter, colOverrides]
  );

  if (scorecard.rows.length === 0) {
    return null;
  }

  const formatScoreValue = (val: number | null): string => {
    if (val === null) return '—';
    if (formatBinaryAsPct && scorecard.binary01Columns.length > 0 && val <= 1.001) {
      return `${(val * 100).toFixed(1)}%`;
    }
    return val.toFixed(3);
  };

  const activeDateLabel =
    selectedDateFilter !== 'all'
      ? formatReadableDate(selectedDateFilter)
      : formatReadableDate(file.reportDate);

  const displayTitle =
    customTitle.trim() ||
    `${file.category === 'dod' ? "Day-on-Day / Today's Performance" : "Team Performance Scorecard"} — ${activeDateLabel}`;

  const displaySubtitle = `Reports To: ${supervisorDisplayLabel}  •  As of: ${new Date().toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  })}`;

  const handleCopyTsv = () => {
    const head = [
      'Agent Name',
      'Case ID',
      'Knowledge',
      'Courteous',
      'CSAT',
      'Calls',
      'Leads',
      'Sales',
      'Take Rate Surveys',
      'Take Rate',
      'FCR',
      'Agent Resolution',
      `Q1 Needed for ${fcrTargetPct}%`,
      `Surveys Needed for ${takeRateTargetPct}%`,
      'MTD Calls',
      'MTD Take Rate',
      `Needed Today for ${takeRateTargetPct}% MTD`
    ].join('\t');

    const body = scorecard.rows.map(r =>
      [
        r.agentName,
        r.caseCount,
        r.knowledgeAvg !== null ? r.knowledgeAvg.toFixed(3) : '—',
        r.courteousAvg !== null ? r.courteousAvg.toFixed(3) : '—',
        r.csatAvg !== null ? r.csatAvg.toFixed(3) : '—',
        r.calls,
        r.leads,
        Math.round(r.sales),
        r.takeRateSurveys,
        r.takeRatePct !== null ? `${r.takeRatePct.toFixed(2)}%` : '—',
        r.fcrPct !== null ? `${r.fcrPct.toFixed(2)}%` : '—',
        r.agentResolutionPct !== null ? `${r.agentResolutionPct.toFixed(2)}%` : '—',
        r.q1NeededForTarget,
        r.surveysNeededForTarget,
        r.mtdCalls > 0 ? r.mtdCalls : '—',
        r.mtdTakeRatePct !== null ? `${r.mtdTakeRatePct.toFixed(2)}%` : '—',
        r.mtdCalls > 0 ? r.neededTodayForMtdTarget : '—'
      ].join('\t')
    );

    const g = scorecard.grandTotal;
    const footer = [
      'Grand Total',
      g.caseCount,
      g.knowledgeAvg !== null ? g.knowledgeAvg.toFixed(3) : '—',
      g.courteousAvg !== null ? g.courteousAvg.toFixed(3) : '—',
      g.csatAvg !== null ? g.csatAvg.toFixed(3) : '—',
      g.calls,
      g.leads,
      g.sales,
      g.takeRateSurveys,
      g.takeRatePct !== null ? `${g.takeRatePct.toFixed(2)}%` : '—',
      g.fcrPct !== null ? `${g.fcrPct.toFixed(2)}%` : '—',
      g.agentResolutionPct !== null ? `${g.agentResolutionPct.toFixed(2)}%` : '—',
      g.q1NeededForTarget,
      g.surveysNeededForTarget,
      g.mtdCalls > 0 ? g.mtdCalls : '—',
      g.mtdTakeRatePct !== null ? `${g.mtdTakeRatePct.toFixed(2)}%` : '—',
      g.mtdCalls > 0 ? g.neededTodayForMtdTarget : '—'
    ].join('\t');

    const tsv = [head, ...body, footer].join('\n');
    if (navigator.clipboard) {
      navigator.clipboard.writeText(tsv).then(() => {
        setCopiedTsv(true);
        setTimeout(() => setCopiedTsv(false), 2000);
        onShowToast('Copied Agent Scorecard to clipboard (Excel TSV).');
      });
    }
  };

  const handleExportPng = async (downloadOnly: boolean) => {
    setIsExportingPng(true);
    try {
      const rendered = await renderAgentScorecardPngBlob({
        title: displayTitle,
        subtitle: displaySubtitle,
        scorecard,
        targets
      });
      const safeFile = `${file.fileName.replace(/\.[^.]+$/, '')}_Agent_Scorecard_${file.reportDate}.png`;

      if (downloadOnly) {
        const url = URL.createObjectURL(rendered.blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = safeFile;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        onShowToast(`Saved ${safeFile}`);
        return;
      }

      let clipboardBlocked = false;
      try {
        if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': rendered.blob })]);
          setCopiedImg(true);
          setTimeout(() => setCopiedImg(false), 2500);
          onShowToast('Scorecard PNG copied to clipboard — ready to paste!');
        } else {
          clipboardBlocked = true;
        }
      } catch {
        clipboardBlocked = true;
      }

      onOpenShareImageModal?.({
        dataUrl: rendered.dataUrl,
        fileName: safeFile,
        blob: rendered.blob,
        renderedRows: rendered.renderedRows,
        totalRows: scorecard.rows.length,
        clipboardBlocked
      });
    } catch (err) {
      onShowToast('PNG export failed: ' + String(err));
    } finally {
      setIsExportingPng(false);
    }
  };

  const g = scorecard.grandTotal;

  return (
    <div className="p-4 bg-slate-900/50 space-y-3 border-b border-slate-700/80">
      {/* Control Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <Users className="w-4 h-4 text-sky-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-white">
            Agent Performance Scorecard ({scorecard.rows.length} Agent{scorecard.rows.length === 1 ? '' : 's'})
          </span>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-500/20 text-sky-200 border border-sky-500/40">
            Scope: {supervisorDisplayLabel}
          </span>
          {scorecard.mtdSourceName && (
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              MTD Linked: {scorecard.mtdSourceName}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={handleCopyTsv}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-emerald-300 border border-emerald-500/40 font-semibold cursor-pointer"
          >
            {copiedTsv ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedTsv ? 'Copied!' : 'Copy Excel'}</span>
          </button>

          <button
            type="button"
            disabled={isExportingPng}
            onClick={() => handleExportPng(false)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 disabled:opacity-40 text-amber-200 border border-amber-500/40 font-bold cursor-pointer"
          >
            {copiedImg ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Camera className="w-3.5 h-3.5" />}
            <span>{copiedImg ? 'Copied!' : isExportingPng ? 'Rendering...' : 'Copy Scorecard Image'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowColumnMapper(prev => !prev)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
              showColumnMapper
                ? 'bg-indigo-500/20 text-indigo-200 border-indigo-400/50'
                : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{showColumnMapper ? 'Hide Columns' : 'Map Columns'}</span>
          </button>

          <button
            type="button"
            disabled={isExportingPng}
            onClick={() => handleExportPng(true)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-sky-300 border border-sky-500/30 font-semibold cursor-pointer"
          >
            <ImageDown className="w-3.5 h-3.5" />
            <span>Save PNG</span>
          </button>
        </div>
      </div>

      {/* Diagnostic Banner if Knowledge/Courteous/CSAT matched a 0/1 binary column */}
      {scorecard.binary01Columns.length > 0 && (
        <div className="bg-amber-950/40 border border-amber-500/40 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>Why it shows 1.000 / 0.989:</strong> {scorecard.binary01Columns.join(', ')} only contains{' '}
              <span className="font-mono font-bold text-white">0</span> and{' '}
              <span className="font-mono font-bold text-white">1</span> values (e.g. Top-Box pass/fail flag), not 1&ndash;5 scores.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFormatBinaryAsPct(prev => !prev)}
              className="px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-100 font-semibold cursor-pointer"
            >
              {formatBinaryAsPct ? 'Show Raw (0–1)' : 'Display as %'}
            </button>
            <button
              type="button"
              onClick={() => setShowColumnMapper(true)}
              className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-600 text-white font-semibold cursor-pointer"
            >
              Switch Column
            </button>
          </div>
        </div>
      )}

      {/* Optional Column Mapper Override */}
      {showColumnMapper && (
        <div className="bg-slate-950/90 border border-slate-700 rounded-xl p-3 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 text-[11px]">
          {(
            [
              { key: 'knowledgeCol', label: 'Knowledge Col' },
              { key: 'courteousCol', label: 'Courteous Col' },
              { key: 'csatCol', label: 'CSAT Col' },
              { key: 'fcrQCol', label: 'FCR (Q1-Q4) Col' },
              { key: 'callsCol', label: 'Calls Col' },
              { key: 'leadsCol', label: 'Leads Col' },
              { key: 'salesCol', label: 'Sales Col' }
            ] as const
          ).map(item => (
            <div key={item.key} className="space-y-1">
              <label className="text-slate-400 font-semibold block">{item.label}</label>
              <select
                value={scorecard.detectedColumns[item.key] ?? ''}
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
                  scorecard.detectedColumns.knowledgeCol !== null &&
                  scorecard.detectedColumns.courteousCol !== null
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

      {/* Inline Target & Date Controls */}
      <div className="flex flex-wrap items-center gap-3 bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-2 text-[11px]">
        <span className="flex items-center gap-1 font-bold text-slate-300">
          <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-400" />
          Targets:
        </span>

        <label className="inline-flex items-center gap-1.5 text-slate-300">
          <span>CSAT &ge;</span>
          <input
            type="number"
            step="0.01"
            min="1"
            max="5"
            value={csatTarget}
            onChange={e => setCsatTarget(Number(e.target.value) || 4.95)}
            className="w-16 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-white font-mono text-center"
          />
        </label>

        <label className="inline-flex items-center gap-1.5 text-slate-300">
          <span>FCR &ge;</span>
          <input
            type="number"
            step="1"
            min="1"
            max="99"
            value={fcrTargetPct}
            onChange={e => setFcrTargetPct(Number(e.target.value) || 87)}
            className="w-14 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-white font-mono text-center"
          />
          <span>%</span>
        </label>

        <label className="inline-flex items-center gap-1.5 text-slate-300">
          <span>Agent Res &ge;</span>
          <input
            type="number"
            step="1"
            min="1"
            max="99"
            value={agentResTargetPct}
            onChange={e => setAgentResTargetPct(Number(e.target.value) || 90)}
            className="w-14 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-white font-mono text-center"
          />
          <span>%</span>
        </label>

        <label className="inline-flex items-center gap-1.5 text-slate-300">
          <span>Take Rate &ge;</span>
          <input
            type="number"
            step="1"
            min="1"
            max="99"
            value={takeRateTargetPct}
            onChange={e => setTakeRateTargetPct(Number(e.target.value) || 36)}
            className="w-14 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-white font-mono text-center"
          />
          <span>%</span>
        </label>

        {scorecard.dateFilterValues.length > 1 && (
          <label className="inline-flex items-center gap-1.5 text-slate-300">
            <Calendar className="w-3.5 h-3.5 text-sky-400" />
            <span>Date:</span>
            <select
              value={selectedDateFilter}
              onChange={e => setSelectedDateFilter(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded px-2 py-0.5 text-white font-mono"
            >
              <option value="all">All Dates ({scorecard.dateFilterValues.length})</option>
              {scorecard.dateFilterValues.map(d => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
        )}

        <input
          type="text"
          value={customTitle}
          onChange={e => setCustomTitle(e.target.value)}
          placeholder="Custom title for PNG header (optional)..."
          className="flex-1 min-w-[180px] bg-slate-900 border border-slate-700 rounded px-2.5 py-0.5 text-white placeholder-slate-500 text-[11px]"
        />
      </div>

      {/* Crisp Executive Light Scorecard Preview (matching the screenshot layout) */}
      <div className="bg-white rounded-xl border border-slate-300 shadow-lg overflow-hidden text-slate-900">
        <div className="px-4 py-3 border-b border-slate-200 bg-white">
          <div className="text-base font-extrabold text-[#1e3a8a]">{displayTitle}</div>
          <div className="text-[11px] text-slate-600 mt-0.5">
            {displaySubtitle} &bull; <span className="font-semibold text-rose-700">Red cells are outside target.</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-[11.5px] border-collapse">
            <thead>
              <tr className="bg-[#3b6fd8] text-white">
                <th className="py-2.5 px-3 text-left font-bold border-r border-white/40 whitespace-nowrap">
                  Agent Name
                </th>
                <th className="py-2.5 px-2.5 text-center font-bold border-r border-white/40 whitespace-nowrap">
                  Case ID
                </th>
                <th className="py-2.5 px-2.5 text-center font-bold border-r border-white/40 whitespace-nowrap">
                  Knowledge
                </th>
                <th className="py-2.5 px-2.5 text-center font-bold border-r border-white/40 whitespace-nowrap">
                  Courteous
                </th>
                <th className="py-2.5 px-2.5 text-center font-bold border-r border-white/40 whitespace-nowrap">
                  CSAT
                </th>
                <th className="py-2.5 px-2.5 text-center font-bold border-r border-white/40 whitespace-nowrap">
                  Calls
                </th>
                <th className="py-2.5 px-2.5 text-center font-bold border-r border-white/40 whitespace-nowrap">
                  Leads
                </th>
                <th className="py-2.5 px-2.5 text-center font-bold border-r border-white/40 whitespace-nowrap">
                  Sales
                </th>
                <th className="py-2.5 px-2.5 text-center font-bold border-r border-white/40">
                  Take Rate Surveys
                </th>
                <th className="py-2.5 px-2.5 text-center font-bold border-r border-white/40 whitespace-nowrap">
                  Take Rate
                </th>
                <th className="py-2.5 px-2.5 text-center font-bold border-r border-white/40 whitespace-nowrap">
                  FCR
                </th>
                <th
                  className="py-2.5 px-2.5 text-center font-bold border-r border-white/40 whitespace-nowrap"
                  title="(Q1 + Q2) / Total FCR Returns"
                >
                  Agent Resolution
                </th>
                <th className="py-2.5 px-2.5 text-center font-bold border-r border-white/40">
                  Q1 Needed for {fcrTargetPct}%
                </th>
                <th className="py-2.5 px-2.5 text-center font-bold border-r border-white/40">
                  Surveys Needed for {takeRateTargetPct}%
                </th>
                <th className="py-2.5 px-2.5 text-center font-bold border-r border-white/40 whitespace-nowrap">
                  MTD Calls
                </th>
                <th className="py-2.5 px-2.5 text-center font-bold border-r border-white/40 whitespace-nowrap">
                  MTD Take Rate
                </th>
                <th className="py-2.5 px-2.5 text-center font-bold whitespace-nowrap">
                  Needed Today for {takeRateTargetPct}% MTD
                </th>
              </tr>
            </thead>
            <tbody>
              {scorecard.rows.map((r, idx) => {
                const rowBg = idx % 2 === 0 ? 'bg-white' : 'bg-slate-50';
                const csatPass = r.csatAvg !== null && r.csatAvg >= csatTarget;
                const leadsPass = r.leads > 0;
                const salesPass = r.sales > 0;
                const trPass = r.takeRatePct !== null && r.takeRatePct >= takeRateTargetPct;
                const fcrPass = r.fcrPct !== null && r.fcrPct >= fcrTargetPct;
                const agentResPass = r.agentResolutionPct !== null && r.agentResolutionPct >= agentResTargetPct;
                const q1Pass = r.q1NeededForTarget === 0;
                const survNeededPass = r.surveysNeededForTarget === 0;
                const mtdTrPass = r.mtdTakeRatePct !== null && r.mtdTakeRatePct >= takeRateTargetPct;
                const neededTodayPass = r.neededTodayForMtdTarget === 0;

                return (
                  <tr key={r.agentKey} className={`${rowBg} border-b border-slate-200`}>
                    <td className="py-2 px-3 font-semibold text-slate-900 border-r border-slate-200 whitespace-nowrap">
                      {r.agentName}
                    </td>
                    <td className="py-2 px-2.5 text-center font-mono border-r border-slate-200">
                      {r.caseCount}
                    </td>
                    <td className="py-2 px-2.5 text-center font-mono border-r border-slate-200">
                      {formatScoreValue(r.knowledgeAvg)}
                    </td>
                    <td className="py-2 px-2.5 text-center font-mono border-r border-slate-200">
                      {formatScoreValue(r.courteousAvg)}
                    </td>
                    <td
                      className={`py-2 px-2.5 text-center font-mono font-semibold border-r border-slate-200 ${
                        r.csatAvg === null
                          ? ''
                          : csatPass
                          ? 'bg-[#e6f4ea] text-[#137333]'
                          : 'bg-[#fce8e6] text-[#c5221f]'
                      }`}
                    >
                      {formatScoreValue(r.csatAvg)}
                    </td>
                    <td className="py-2 px-2.5 text-center font-mono border-r border-slate-200">
                      {r.calls}
                    </td>
                    <td
                      className={`py-2 px-2.5 text-center font-mono font-semibold border-r border-slate-200 ${
                        leadsPass ? 'bg-[#e6f4ea] text-[#137333]' : 'bg-[#fce8e6] text-[#c5221f]'
                      }`}
                    >
                      {r.leads}
                    </td>
                    <td
                      className={`py-2 px-2.5 text-center font-mono font-semibold border-r border-slate-200 ${
                        salesPass ? 'bg-[#e6f4ea] text-[#137333]' : 'bg-[#fce8e6] text-[#c5221f]'
                      }`}
                    >
                      {Math.round(r.sales)}
                    </td>
                    <td className="py-2 px-2.5 text-center font-mono border-r border-slate-200">
                      {r.takeRateSurveys}
                    </td>
                    <td
                      className={`py-2 px-2.5 text-center font-mono font-semibold border-r border-slate-200 ${
                        r.takeRatePct === null
                          ? ''
                          : trPass
                          ? 'bg-[#e6f4ea] text-[#137333]'
                          : 'bg-[#fce8e6] text-[#c5221f]'
                      }`}
                    >
                      {r.takeRatePct !== null ? `${r.takeRatePct.toFixed(2)}%` : '—'}
                    </td>
                    <td
                      className={`py-2 px-2.5 text-center font-mono font-semibold border-r border-slate-200 ${
                        r.fcrPct === null
                          ? ''
                          : fcrPass
                          ? 'bg-[#e6f4ea] text-[#137333]'
                          : 'bg-[#fce8e6] text-[#c5221f]'
                      }`}
                    >
                      {r.fcrPct !== null ? `${r.fcrPct.toFixed(2)}%` : '—'}
                    </td>
                    <td
                      className={`py-2 px-2.5 text-center font-mono font-semibold border-r border-slate-200 ${
                        r.agentResolutionPct === null
                          ? ''
                          : agentResPass
                          ? 'bg-[#e6f4ea] text-[#137333]'
                          : 'bg-[#fce8e6] text-[#c5221f]'
                      }`}
                    >
                      {r.agentResolutionPct !== null ? `${r.agentResolutionPct.toFixed(2)}%` : '—'}
                    </td>
                    <td
                      className={`py-2 px-2.5 text-center font-mono font-semibold border-r border-slate-200 ${
                        q1Pass ? 'bg-[#e6f4ea] text-[#137333]' : 'bg-[#fce8e6] text-[#c5221f]'
                      }`}
                    >
                      {r.q1NeededForTarget}
                    </td>
                    <td
                      className={`py-2 px-2.5 text-center font-mono font-semibold border-r border-slate-200 ${
                        survNeededPass ? 'bg-[#e6f4ea] text-[#137333]' : 'bg-[#fce8e6] text-[#c5221f]'
                      }`}
                    >
                      {r.surveysNeededForTarget}
                    </td>
                    <td className="py-2 px-2.5 text-center font-mono border-r border-slate-200">
                      {r.mtdCalls > 0 ? r.mtdCalls : '—'}
                    </td>
                    <td
                      className={`py-2 px-2.5 text-center font-mono font-semibold border-r border-slate-200 ${
                        r.mtdTakeRatePct === null
                          ? ''
                          : mtdTrPass
                          ? 'bg-[#e6f4ea] text-[#137333]'
                          : 'bg-[#fce8e6] text-[#c5221f]'
                      }`}
                    >
                      {r.mtdTakeRatePct !== null ? `${r.mtdTakeRatePct.toFixed(2)}%` : '—'}
                    </td>
                    <td
                      className={`py-2 px-2.5 text-center font-mono font-semibold ${
                        r.mtdCalls <= 0
                          ? ''
                          : neededTodayPass
                          ? 'bg-[#e6f4ea] text-[#137333]'
                          : 'bg-[#fce8e6] text-[#c5221f]'
                      }`}
                    >
                      {r.mtdCalls > 0 ? r.neededTodayForMtdTarget : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-[#e8f1fa] border-t-2 border-slate-300 font-bold text-slate-900">
                <td className="py-2.5 px-3 border-r border-slate-300 whitespace-nowrap">Grand Total</td>
                <td className="py-2.5 px-2.5 text-center font-mono border-r border-slate-300">{g.caseCount}</td>
                <td className="py-2.5 px-2.5 text-center font-mono border-r border-slate-300">
                  {formatScoreValue(g.knowledgeAvg)}
                </td>
                <td className="py-2.5 px-2.5 text-center font-mono border-r border-slate-300">
                  {formatScoreValue(g.courteousAvg)}
                </td>
                <td
                  className={`py-2.5 px-2.5 text-center font-mono border-r border-slate-300 ${
                    g.csatAvg === null
                      ? ''
                      : g.csatAvg >= csatTarget
                      ? 'bg-[#e6f4ea] text-[#137333]'
                      : 'bg-[#fce8e6] text-[#c5221f]'
                  }`}
                >
                  {formatScoreValue(g.csatAvg)}
                </td>
                <td className="py-2.5 px-2.5 text-center font-mono border-r border-slate-300">{g.calls}</td>
                <td
                  className={`py-2.5 px-2.5 text-center font-mono border-r border-slate-300 ${
                    g.leads > 0 ? 'bg-[#e6f4ea] text-[#137333]' : 'bg-[#fce8e6] text-[#c5221f]'
                  }`}
                >
                  {g.leads}
                </td>
                <td
                  className={`py-2.5 px-2.5 text-center font-mono border-r border-slate-300 ${
                    g.sales > 0 ? 'bg-[#e6f4ea] text-[#137333]' : 'bg-[#fce8e6] text-[#c5221f]'
                  }`}
                >
                  {g.sales}
                </td>
                <td className="py-2.5 px-2.5 text-center font-mono border-r border-slate-300">{g.takeRateSurveys}</td>
                <td
                  className={`py-2.5 px-2.5 text-center font-mono border-r border-slate-300 ${
                    g.takeRatePct === null
                      ? ''
                      : g.takeRatePct >= takeRateTargetPct
                      ? 'bg-[#e6f4ea] text-[#137333]'
                      : 'bg-[#fce8e6] text-[#c5221f]'
                  }`}
                >
                  {g.takeRatePct !== null ? `${g.takeRatePct.toFixed(2)}%` : '—'}
                </td>
                <td
                  className={`py-2.5 px-2.5 text-center font-mono border-r border-slate-300 ${
                    g.fcrPct === null
                      ? ''
                      : g.fcrPct >= fcrTargetPct
                      ? 'bg-[#e6f4ea] text-[#137333]'
                      : 'bg-[#fce8e6] text-[#c5221f]'
                  }`}
                >
                  {g.fcrPct !== null ? `${g.fcrPct.toFixed(2)}%` : '—'}
                </td>
                <td
                  className={`py-2.5 px-2.5 text-center font-mono border-r border-slate-300 ${
                    g.agentResolutionPct === null
                      ? ''
                      : g.agentResolutionPct >= agentResTargetPct
                      ? 'bg-[#e6f4ea] text-[#137333]'
                      : 'bg-[#fce8e6] text-[#c5221f]'
                  }`}
                >
                  {g.agentResolutionPct !== null ? `${g.agentResolutionPct.toFixed(2)}%` : '—'}
                </td>
                <td
                  className={`py-2.5 px-2.5 text-center font-mono border-r border-slate-300 ${
                    g.q1NeededForTarget === 0 ? 'bg-[#e6f4ea] text-[#137333]' : 'bg-[#fce8e6] text-[#c5221f]'
                  }`}
                >
                  {g.q1NeededForTarget}
                </td>
                <td
                  className={`py-2.5 px-2.5 text-center font-mono border-r border-slate-300 ${
                    g.surveysNeededForTarget === 0 ? 'bg-[#e6f4ea] text-[#137333]' : 'bg-[#fce8e6] text-[#c5221f]'
                  }`}
                >
                  {g.surveysNeededForTarget}
                </td>
                <td className="py-2.5 px-2.5 text-center font-mono border-r border-slate-300">
                  {g.mtdCalls > 0 ? g.mtdCalls : '—'}
                </td>
                <td
                  className={`py-2.5 px-2.5 text-center font-mono border-r border-slate-300 ${
                    g.mtdTakeRatePct === null
                      ? ''
                      : g.mtdTakeRatePct >= takeRateTargetPct
                      ? 'bg-[#e6f4ea] text-[#137333]'
                      : 'bg-[#fce8e6] text-[#c5221f]'
                  }`}
                >
                  {g.mtdTakeRatePct !== null ? `${g.mtdTakeRatePct.toFixed(2)}%` : '—'}
                </td>
                <td
                  className={`py-2.5 px-2.5 text-center font-mono ${
                    g.mtdCalls <= 0
                      ? ''
                      : g.neededTodayForMtdTarget === 0
                      ? 'bg-[#e6f4ea] text-[#137333]'
                      : 'bg-[#fce8e6] text-[#c5221f]'
                  }`}
                >
                  {g.mtdCalls > 0 ? g.neededTodayForMtdTarget : '—'}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};
