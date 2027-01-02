import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AgentProfile } from '../../types';
import { getCanonicalAgentKey } from '../../utils/agentDirectory';
import { ParsedCsatDetailDataset } from '../../utils/bengalsMetricsStore';
import { AGENT_RES_PHASE_IN_OPTIONS, AgentResPhaseIn } from '../../utils/deamScoringRules';
import { parseUploadedSpreadsheetFile } from '../../utils/excelImport';
import {
  AgentPerfCalcEntry,
  computeTodayPerformanceSummary,
  copyCanvasAsPng,
  createDefaultTodayPerfEntry,
  downloadAgentPerformanceTemplateCsv,
  downloadCanvasAsPng,
  entriesToTodayPerfRows,
  formatHourKeyLabels,
  HourlyTrendPoint,
  importHourlyScorecardOrSurveyFile,
  renderHourlyTrendToCanvas,
  renderScorecardTableToCanvas,
  sortHourlyTrendPoints
} from '../../utils/hourlyReportHelpers';
import {
  buildForecastAndSurveysNeeded,
  formatReadableDate,
  SME_TEAM_ROSTER,
  SmeDayRecord
} from '../../utils/smePerformanceHub';

interface HourlyReportSectionProps {
  selectedDate: string;
  currentDay: SmeDayRecord;
  mergedAgents: AgentProfile[];
  csatDataset: ParsedCsatDetailDataset | null;
  updateDay: (updater: (prev: SmeDayRecord) => SmeDayRecord) => void;
  onShowStatus: (msg: string) => void;
}

async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }
}

export const HourlyReportSection: React.FC<HourlyReportSectionProps> = ({
  selectedDate,
  currentDay,
  mergedAgents,
  csatDataset,
  updateDay,
  onShowStatus
}) => {
  const [reportingHour, setReportingHour] = useState<string>('22:00');
  const [manualCsat, setManualCsat] = useState<string>('');
  const [manualFcr, setManualFcr] = useState<string>('');
  const [trendNotice, setTrendNotice] = useState<string>('');

  const [calcMode, setCalcMode] = useState<'today' | 'mtd'>('today');
  const [showKnowledgeCourt, setShowKnowledgeCourt] = useState<boolean>(true);
  const [showQ1ToQ4, setShowQ1ToQ4] = useState<boolean>(true);
  const [tableNotice, setTableNotice] = useState<string>('');
  const [forecastPhaseIn, setForecastPhaseIn] = useState<AgentResPhaseIn>('dec_26');
  const [plannedSurveysByAgent, setPlannedSurveysByAgent] = useState<Record<string, number>>({});

  const trendCanvasRef = useRef<HTMLCanvasElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const trendPoints = useMemo<HourlyTrendPoint[]>(
    () => sortHourlyTrendPoints(currentDay.hourlyTrendPoints || []),
    [currentDay.hourlyTrendPoints]
  );

  const todaySummary = useMemo(
    () => computeTodayPerformanceSummary(currentDay, mergedAgents),
    [currentDay, mergedAgents]
  );

  const mtdForecast = useMemo(
    () =>
      buildForecastAndSurveysNeeded({
        mergedAgents,
        csatRows: csatDataset?.rows || [],
        todayPerfRows: entriesToTodayPerfRows(currentDay.todayPerfEntries || {}),
        plannedSurveysByAgent,
        phaseIn: forecastPhaseIn
      }),
    [mergedAgents, csatDataset, currentDay.todayPerfEntries, plannedSurveysByAgent, forecastPhaseIn]
  );

  // Re-render dark Hourly Trend canvas whenever points or date change
  useEffect(() => {
    if (!trendCanvasRef.current) return;
    renderHourlyTrendToCanvas(trendCanvasRef.current, selectedDate, trendPoints);
  }, [selectedDate, trendPoints]);

  const setField = (agentId: string, field: keyof AgentPerfCalcEntry, value: string) => {
    updateDay(prev => {
      const existingEntries = prev.todayPerfEntries || {};
      const currentEntry = existingEntries[agentId] || createDefaultTodayPerfEntry();
      const nextEntries: Record<string, AgentPerfCalcEntry> = {
        ...existingEntries,
        [agentId]: {
          ...currentEntry,
          [field]: value
        }
      };
      return {
        ...prev,
        todayPerfEntries: nextEntries,
        hourlyPerfRows: entriesToTodayPerfRows(nextEntries)
      };
    });
  };

  // Capture current Today's Performance Grand Total into the selected Reporting hour
  const handleCaptureCurrentScorecard = () => {
    const gt = todaySummary.grandTotal;
    if (gt.csat <= 0 && gt.fcrPct === null) {
      setTrendNotice('Enter or import Today’s Performance surveys first before capturing a scorecard point.');
      return;
    }
    const { label, shortLabel } = formatHourKeyLabels(reportingHour);
    const point: HourlyTrendPoint = {
      hourKey: reportingHour,
      label,
      shortLabel,
      csat: gt.csat,
      fcr: gt.fcrPct ?? 0,
      agentRes: gt.agentResPct,
      source: 'captured'
    };
    updateDay(prev => {
      const filtered = (prev.hourlyTrendPoints || []).filter(p => p.hourKey !== reportingHour);
      return {
        ...prev,
        hourlyTrendPoints: sortHourlyTrendPoints([...filtered, point])
      };
    });
    const msg = `Captured ${label} scorecard point (CSAT ${gt.csat.toFixed(3)}, FCR ${(gt.fcrPct ?? 0).toFixed(2)}%).`;
    setTrendNotice(msg);
    onShowStatus(msg);
  };

  // Manual Add / update hour
  const handleAddOrUpdateHour = () => {
    const csatVal = parseFloat(manualCsat);
    const fcrVal = parseFloat(manualFcr);
    if (Number.isNaN(csatVal) || Number.isNaN(fcrVal)) {
      setTrendNotice('Enter both Team CSAT (e.g. 4.950) and Team FCR % (e.g. 87.00).');
      return;
    }
    const { label, shortLabel } = formatHourKeyLabels(reportingHour);
    const existing = trendPoints.find(p => p.hourKey === reportingHour);
    const point: HourlyTrendPoint = {
      hourKey: reportingHour,
      label,
      shortLabel,
      csat: Number(Math.max(0, Math.min(5, csatVal)).toFixed(3)),
      fcr: Number(Math.max(0, Math.min(100, fcrVal)).toFixed(2)),
      agentRes: existing?.agentRes ?? todaySummary.grandTotal.agentResPct ?? Number(Math.max(0, Math.min(100, fcrVal)).toFixed(2)),
      source: 'manual'
    };
    updateDay(prev => {
      const filtered = (prev.hourlyTrendPoints || []).filter(p => p.hourKey !== reportingHour);
      return {
        ...prev,
        hourlyTrendPoints: sortHourlyTrendPoints([...filtered, point])
      };
    });
    setTrendNotice(`Saved ${label} point.`);
  };

  const handleRemoveHour = (hourKey: string) => {
    updateDay(prev => ({
      ...prev,
      hourlyTrendPoints: (prev.hourlyTrendPoints || []).filter(p => p.hourKey !== hourKey)
    }));
    setTrendNotice('Removed hourly trend point.');
  };

  const handleCopyTrendImage = async () => {
    if (!trendCanvasRef.current) return;
    const ok = await copyCanvasAsPng(trendCanvasRef.current);
    const msg = ok
      ? 'Hourly CSAT and FCR trend image copied.'
      : 'Clipboard image copy blocked by browser — downloading PNG instead.';
    setTrendNotice(msg);
    onShowStatus(msg);
    if (!ok) {
      downloadCanvasAsPng(trendCanvasRef.current, `bengals-hourly-trend-${selectedDate}.png`);
    }
  };

  const handleDownloadTrendImage = () => {
    if (!trendCanvasRef.current) return;
    downloadCanvasAsPng(trendCanvasRef.current, `bengals-hourly-trend-${selectedDate}.png`);
    setTrendNotice('Hourly CSAT and FCR trend image downloaded.');
  };

  const handleImportExcelOrCsv = async (file: File) => {
    try {
      const sheets = await parseUploadedSpreadsheetFile(file, 'yesterday', {
        autoDetectCategory: false,
        splitMultiSheet: false
      });
      const rawContent = sheets[0]?.rawContent || '';
      const result = importHourlyScorecardOrSurveyFile(
        rawContent,
        selectedDate,
        currentDay.todayPerfEntries || {}
      );
      if (result.importedRowCount === 0) {
        const msg = `No matching agent or survey rows found in "${file.name}".`;
        setTableNotice(msg);
        onShowStatus(msg);
        return;
      }

      updateDay(prev => ({
        ...prev,
        hourlyPerfFileName: file.name,
        todayPerfEntries: result.updatedEntries,
        hourlyPerfRows: result.todayPerfRows,
        // Timestamped survey-detail imports replace older captured points for that date
        hourlyTrendPoints:
          result.mode === 'survey_detail' && result.trendPoints
            ? result.trendPoints
            : prev.hourlyTrendPoints
      }));

      const msg =
        result.mode === 'survey_detail'
          ? `Imported ${result.importedRowCount} timestamped surveys (${result.usedDateLabel || selectedDate}) from "${file.name}" and updated Hourly Trend & Today's Performance.`
          : `Imported ${result.matchedAgentsCount} agent rows from "${file.name}" into Today's Performance.`;
      setTableNotice(msg);
      if (result.trendPoints) {
        setTrendNotice(`Built ${result.trendPoints.length} hourly points from "${file.name}".`);
      }
      onShowStatus(msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : `Could not import "${file.name}".`;
      setTableNotice(msg);
      onShowStatus(msg);
    }
  };

  // Build table export data (for both Copy Table TSV and Copy/Download PNG image)
  const buildCurrentTableExport = () => {
    if (calcMode === 'today') {
      const headers: string[] = [
        'Agent Name',
        'Calls',
        'Leads',
        'Sales',
        'Take Rate Surveys',
        'Take Rate',
        'Survey Count',
        ...(showKnowledgeCourt ? ['Knowledge', 'Courteous'] : []),
        'CSAT',
        ...(showQ1ToQ4 ? ['Q1', 'Q2', 'Q3', 'Q4'] : []),
        'FCR %',
        'Voice Agent Res'
      ];

      const rows: Array<{
        cells: string[];
        cellBg?: Array<string | undefined>;
        cellColor?: Array<string | undefined>;
        bold?: boolean;
      }> = todaySummary.rows.map(r => {
        const cells: string[] = [];
        const cellBg: Array<string | undefined> = [];
        const cellColor: Array<string | undefined> = [];

        const push = (val: string, bg?: string, col?: string) => {
          cells.push(val);
          cellBg.push(bg);
          cellColor.push(col);
        };

        push(r.agentName, undefined, '#143668');
        push(String(r.calls));
        push(String(r.leads), r.isWorking && r.leads === 0 ? '#fde8ea' : undefined);
        push(r.sales > 0 ? `$${Math.round(r.sales)}` : '0', r.isWorking && r.sales === 0 ? '#fde8ea' : undefined);
        push(String(r.takeRateSurveys));
        push(
          `${r.takeRatePct.toFixed(2)}%`,
          r.calls > 0 ? (r.takeRatePct >= 36 ? '#e6f6ec' : '#fde8ea') : undefined,
          r.calls > 0 ? (r.takeRatePct >= 36 ? '#137333' : '#b91c1c') : '#17243a'
        );
        push(String(r.surveyCount));
        if (showKnowledgeCourt) {
          push(r.knowledge.toFixed(3));
          push(r.courteous.toFixed(3));
        }
        push(
          r.csat.toFixed(3),
          r.csat > 0 ? (r.csat >= 4.95 ? '#e6f6ec' : '#fde8ea') : undefined,
          r.csat > 0 ? (r.csat >= 4.95 ? '#137333' : '#b91c1c') : '#17243a'
        );
        if (showQ1ToQ4) {
          push(String(r.q1));
          push(String(r.q2));
          push(String(r.q3));
          push(String(r.q4));
        }
        push(
          r.fcrPct !== null ? `${r.fcrPct.toFixed(2)}%` : '—',
          r.fcrPct !== null ? (r.fcrPct >= 87 ? '#e6f6ec' : '#fde8ea') : undefined,
          r.fcrPct !== null ? (r.fcrPct >= 87 ? '#137333' : '#b91c1c') : '#64748b'
        );
        push(
          r.agentResPct !== null ? `${r.agentResPct.toFixed(2)}%` : '—',
          r.agentResPct !== null ? (r.agentResPct >= 95 ? '#e6f6ec' : '#fde8ea') : undefined,
          r.agentResPct !== null ? (r.agentResPct >= 95 ? '#137333' : '#b91c1c') : '#64748b'
        );

        return { cells, cellBg, cellColor };
      });

      const gt = todaySummary.grandTotal;
      const gtCells: string[] = [
        'Grand Total',
        String(gt.calls),
        String(gt.leads),
        gt.sales > 0 ? `$${Math.round(gt.sales)}` : '0',
        String(gt.takeRateSurveys),
        `${gt.takeRatePct.toFixed(2)}%`,
        String(gt.surveyCount),
        ...(showKnowledgeCourt ? [gt.knowledge.toFixed(3), gt.courteous.toFixed(3)] : []),
        gt.csat.toFixed(3),
        ...(showQ1ToQ4 ? [String(gt.q1), String(gt.q2), String(gt.q3), String(gt.q4)] : []),
        gt.fcrPct !== null ? `${gt.fcrPct.toFixed(2)}%` : '—',
        gt.agentResPct !== null ? `${gt.agentResPct.toFixed(2)}%` : '—'
      ];
      rows.push({ cells: gtCells, bold: true });

      return {
        title: "Bengals — Today's Performance",
        subtitle: `For ${formatReadableDate(selectedDate)}`,
        headers,
        rows
      };
    }

    // MTD Mode Export
    const headers = [
      'Agent Name',
      'Calls',
      'Surveys',
      'CSAT',
      'Surv (CSAT)',
      'Agent Res %',
      'Surv (Res)',
      'Take Rate',
      'Surv (TR)',
      'Forecast CSAT',
      'Forecast Res'
    ];
    const rows = mtdForecast.rows.map(r => ({
      cells: [
        r.agentName,
        String(r.callsAnswered),
        String(r.currentSurveys),
        r.currentCsat.toFixed(2),
        r.surveysNeededForCsat > 0 ? `+${r.surveysNeededForCsat}` : 'Pass',
        `${r.currentAgentResPct.toFixed(1)}%`,
        r.surveysNeededForRes > 0 ? `+${r.surveysNeededForRes}` : 'Pass',
        `${r.currentTakeRatePct.toFixed(1)}%`,
        r.surveysNeededForTakeRate > 0 ? `+${r.surveysNeededForTakeRate}` : 'Pass',
        r.forecastCsat.toFixed(2),
        `${r.forecastAgentResPct.toFixed(1)}%`
      ],
      cellBg: [
        undefined,
        undefined,
        undefined,
        r.currentCsat >= r.csatTarget ? '#e6f6ec' : '#fde8ea',
        undefined,
        r.currentAgentResPct >= r.resTarget ? '#e6f6ec' : '#fde8ea',
        undefined,
        !r.isTakeRateOutlier ? '#e6f6ec' : '#fde8ea',
        undefined,
        undefined,
        undefined
      ],
      cellColor: [
        '#143668',
        undefined,
        undefined,
        r.currentCsat >= r.csatTarget ? '#137333' : '#b91c1c',
        r.surveysNeededForCsat > 0 ? '#b91c1c' : '#137333',
        r.currentAgentResPct >= r.resTarget ? '#137333' : '#b91c1c',
        r.surveysNeededForRes > 0 ? '#b91c1c' : '#137333',
        !r.isTakeRateOutlier ? '#137333' : '#b91c1c',
        r.surveysNeededForTakeRate > 0 ? '#92400e' : '#137333',
        '#143668',
        '#143668'
      ]
    }));

    return {
      title: 'Bengals — Month-to-Date Performance & Forecast',
      subtitle: `For ${formatReadableDate(selectedDate)}`,
      headers,
      rows
    };
  };

  const handleCopyTable = async () => {
    const exp = buildCurrentTableExport();
    const tsv = [exp.headers.join('\t'), ...exp.rows.map(r => r.cells.join('\t'))].join('\n');
    await copyText(tsv);
    const msg = `${calcMode === 'today' ? "Today's Performance" : 'MTD Performance'} table copied.`;
    setTableNotice(msg);
    onShowStatus(msg);
  };

  const handleCopyTableImage = async () => {
    const exp = buildCurrentTableExport();
    const canvas = renderScorecardTableToCanvas(exp);
    const ok = await copyCanvasAsPng(canvas);
    const msg = ok
      ? `${calcMode === 'today' ? "Today's Performance" : 'MTD Performance'} image copied.`
      : 'Clipboard image copy blocked by browser — downloading PNG instead.';
    setTableNotice(msg);
    onShowStatus(msg);
    if (!ok) {
      downloadCanvasAsPng(canvas, `bengals-${calcMode}-performance-${selectedDate}.png`);
    }
  };

  const handleDownloadTableImage = () => {
    const exp = buildCurrentTableExport();
    const canvas = renderScorecardTableToCanvas(exp);
    downloadCanvasAsPng(canvas, `bengals-${calcMode}-performance-${selectedDate}.png`);
    setTableNotice(
      `${calcMode === 'today' ? "Today's Performance" : 'MTD Performance'} image downloaded.`
    );
  };

  return (
    <div className="space-y-6">
      {/* ==================== CARD 1: HOURLY CSAT, FCR & VOICE AGENT RESOLUTION TREND ==================== */}
      <div className="bg-white border border-[#d5deeb] rounded-2xl p-5 space-y-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h4 className="text-xl font-extrabold text-[#111827]">
              Hourly CSAT, FCR &amp; Voice Agent Resolution Trend
            </h4>
            <p className="text-xs text-[#495d77] mt-1 leading-relaxed">
              Upload the survey-detail Excel/CSV in Today&apos;s Performance to build CSAT and FCR
              from each survey&apos;s actual Date and hour. Timestamped imports replace older
              captured scorecard points for that date. Voice Agent Resolution is the running share
              of Q1 + Q2 surveys, with a 95% target.
            </p>
          </div>
          <div className="flex flex-wrap sm:flex-col items-stretch sm:items-end gap-2">
            <button
              type="button"
              onClick={handleCaptureCurrentScorecard}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#143668] text-white hover:bg-[#0f2950] cursor-pointer shadow-xs"
            >
              Capture current scorecard
            </button>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyTrendImage}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#eef4fc] text-[#143668] hover:bg-[#dce8f8] cursor-pointer"
              >
                Copy trend image
              </button>
              <button
                type="button"
                onClick={handleDownloadTrendImage}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#eef4fc] text-[#143668] hover:bg-[#dce8f8] cursor-pointer"
              >
                Download trend image
              </button>
            </div>
          </div>
        </div>

        {/* Manual Hour Entry Row */}
        <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr_1fr_auto] gap-3 items-end">
          <div>
            <label
              htmlFor="hourly-reporting-hour"
              className="block text-xs font-semibold text-[#17243a] mb-1"
            >
              Reporting hour
            </label>
            <input
              id="hourly-reporting-hour"
              type="time"
              value={reportingHour}
              onChange={e => e.target.value && setReportingHour(e.target.value)}
              className="w-full rounded-xl border border-[#d5deeb] bg-white px-3 py-2 text-sm text-[#17243a] tabular-nums"
            />
          </div>
          <div>
            <label
              htmlFor="hourly-team-csat"
              className="block text-xs font-semibold text-[#17243a] mb-1"
            >
              Team CSAT
            </label>
            <input
              id="hourly-team-csat"
              type="text"
              value={manualCsat}
              onChange={e => setManualCsat(e.target.value)}
              placeholder="4.950"
              className="w-full rounded-xl border border-[#d5deeb] bg-white px-3 py-2 text-sm text-[#17243a] tabular-nums"
            />
          </div>
          <div>
            <label
              htmlFor="hourly-team-fcr"
              className="block text-xs font-semibold text-[#17243a] mb-1"
            >
              Team FCR %
            </label>
            <input
              id="hourly-team-fcr"
              type="text"
              value={manualFcr}
              onChange={e => setManualFcr(e.target.value)}
              placeholder="87.00"
              className="w-full rounded-xl border border-[#d5deeb] bg-white px-3 py-2 text-sm text-[#17243a] tabular-nums"
            />
          </div>
          <button
            type="button"
            onClick={handleAddOrUpdateHour}
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#eef4fc] text-[#143668] hover:bg-[#dce8f8] cursor-pointer whitespace-nowrap"
          >
            Add / update hour
          </button>
        </div>

        {trendNotice && (
          <p className="text-xs font-medium text-[#495d77]">{trendNotice}</p>
        )}

        {/* Dark Exportable Trend Graphic Canvas */}
        <div className="rounded-2xl overflow-hidden bg-[#05070c]">
          <canvas ref={trendCanvasRef} className="block w-full h-auto" />
        </div>

        {/* Captured Hourly Points Table */}
        <div className="overflow-x-auto border border-[#d5deeb] rounded-xl">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-[#143668] text-white text-[11px] font-bold uppercase tracking-[0.05em]">
                <th className="py-3 px-4">Hour</th>
                <th className="py-3 px-4">CSAT</th>
                <th className="py-3 px-4">FCR</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Voice Agent Resolution</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5ecf5]">
              {trendPoints.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 px-4 text-center text-xs text-[#64748b]">
                    No hourly points logged yet. Import a Survey Detail Excel/CSV below or click{' '}
                    <strong>Capture current scorecard</strong>.
                  </td>
                </tr>
              ) : (
                trendPoints.map(pt => {
                  const csatPass = pt.csat >= 4.95;
                  const fcrPass = pt.fcr >= 87;
                  const resPass = pt.agentRes !== null && pt.agentRes >= 95;
                  const statusLabel =
                    csatPass && fcrPass
                      ? 'Both passing'
                      : csatPass || fcrPass
                      ? 'One metric needs attention'
                      : 'Both need attention';
                  const statusClass =
                    csatPass && fcrPass
                      ? 'bg-[#e8f0fe] text-[#143668]'
                      : 'bg-[#fde8ea] text-[#b91c1c]';

                  return (
                    <tr key={pt.hourKey} className="bg-white">
                      <td className="py-3 px-4 font-extrabold text-[#111827] whitespace-nowrap tabular-nums">
                        {pt.label}
                      </td>
                      <td
                        className={`py-3 px-4 font-extrabold tabular-nums ${
                          csatPass
                            ? 'bg-[#e6f6ec] text-[#137333]'
                            : 'bg-[#fde8ea] text-[#b91c1c]'
                        }`}
                      >
                        {pt.csat.toFixed(3)}
                      </td>
                      <td
                        className={`py-3 px-4 font-extrabold tabular-nums ${
                          fcrPass
                            ? 'bg-[#e6f6ec] text-[#137333]'
                            : 'bg-[#fde8ea] text-[#b91c1c]'
                        }`}
                      >
                        {pt.fcr.toFixed(2)}%
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-[11px] font-bold ${statusClass}`}
                        >
                          {statusLabel}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleRemoveHour(pt.hourKey)}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#fde8ea] text-[#b91c1c] hover:bg-[#fbd5d8] cursor-pointer"
                        >
                          Remove
                        </button>
                      </td>
                      <td
                        className={`py-3 px-4 font-bold tabular-nums ${
                          pt.agentRes === null
                            ? 'text-[#64748b]'
                            : resPass
                            ? 'bg-[#e6f6ec] text-[#137333]'
                            : 'bg-[#fde8ea] text-[#b91c1c]'
                        }`}
                      >
                        {pt.agentRes !== null ? `${pt.agentRes.toFixed(2)}%` : '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ==================== CARD 2: AGENT PERFORMANCE CALCULATOR ==================== */}
      <div className="bg-white border border-[#d5deeb] rounded-2xl p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h4 className="text-xl font-extrabold text-[#111827]">Agent performance calculator</h4>
            <p className="text-xs text-[#495d77] mt-1">
              Use Today for live shift results and MTD for the monthly scorecard. Import Excel or
              CSV, then copy the table or generate an image.
            </p>
          </div>
          <div className="flex flex-col items-start sm:items-end gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={importInputRef}
                type="file"
                accept=".csv,.tsv,.txt,.xlsx,.xls"
                className="hidden"
                onChange={e => {
                  const file = e.target.files?.[0];
                  if (file) {
                    void handleImportExcelOrCsv(file);
                    e.target.value = '';
                  }
                }}
              />
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#eef4fc] text-[#143668] hover:bg-[#dce8f8] cursor-pointer"
              >
                Import Excel / CSV
              </button>
              <button
                type="button"
                onClick={downloadAgentPerformanceTemplateCsv}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#eef4fc] text-[#143668] hover:bg-[#dce8f8] cursor-pointer"
              >
                Download template
              </button>
              <button
                type="button"
                onClick={handleCopyTable}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#143668] text-white hover:bg-[#0f2950] cursor-pointer"
              >
                Copy table
              </button>
              <button
                type="button"
                onClick={handleCopyTableImage}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#eef4fc] text-[#143668] hover:bg-[#dce8f8] cursor-pointer"
              >
                Copy as image
              </button>
              <button
                type="button"
                onClick={handleDownloadTableImage}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#eef4fc] text-[#143668] hover:bg-[#dce8f8] cursor-pointer"
              >
                Download image
              </button>
            </div>
            {tableNotice && <p className="text-xs text-[#495d77]">{tableNotice}</p>}
          </div>
        </div>

        {/* Today's Performance vs Month-to-Date Performance Toggle Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center gap-2 p-1.5 bg-[#f4f7fb] border border-[#d5deeb] rounded-xl">
            <button
              type="button"
              onClick={() => setCalcMode('today')}
              className={`px-4 py-2 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                calcMode === 'today'
                  ? 'bg-[#143668] text-white'
                  : 'text-[#143668] hover:bg-white'
              }`}
            >
              Today&apos;s Performance
            </button>
            <button
              type="button"
              onClick={() => setCalcMode('mtd')}
              className={`px-4 py-2 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                calcMode === 'mtd'
                  ? 'bg-[#143668] text-white'
                  : 'text-[#143668] hover:bg-white'
              }`}
            >
              Month-to-Date Performance
            </button>
            <span className="px-2.5 text-xs font-semibold text-[#495d77]">
              For {formatReadableDate(selectedDate)}
            </span>
          </div>

          {calcMode === 'mtd' && (
            <div className="flex items-center gap-2">
              <label
                htmlFor="mtd-calc-phasein"
                className="text-[11px] font-bold uppercase tracking-[0.05em] text-[#495d77]"
              >
                Agent Res Target:
              </label>
              <select
                id="mtd-calc-phasein"
                value={forecastPhaseIn}
                onChange={e => setForecastPhaseIn(e.target.value as AgentResPhaseIn)}
                className="rounded-lg border border-[#d5deeb] bg-white px-2.5 py-1.5 text-xs font-bold text-[#143668]"
              >
                {AGENT_RES_PHASE_IN_OPTIONS.map(opt => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Column Toggles (Today mode) */}
        {calcMode === 'today' && (
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#f1f5fb] border border-[#d5deeb] text-xs font-bold text-[#143668] cursor-pointer">
              <input
                type="checkbox"
                checked={showKnowledgeCourt}
                onChange={e => setShowKnowledgeCourt(e.target.checked)}
                className="w-3.5 h-3.5 accent-[#204f9e] cursor-pointer"
              />
              <span>Show Knowledge &amp; Courteous</span>
            </label>
            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#f1f5fb] border border-[#d5deeb] text-xs font-bold text-[#143668] cursor-pointer">
              <input
                type="checkbox"
                checked={showQ1ToQ4}
                onChange={e => setShowQ1ToQ4(e.target.checked)}
                className="w-3.5 h-3.5 accent-[#204f9e] cursor-pointer"
              />
              <span>Show Q1–Q4</span>
            </label>
            {currentDay.hourlyPerfFileName && (
              <span className="text-xs text-[#495d77]">
                Imported: <strong>{currentDay.hourlyPerfFileName}</strong>
              </span>
            )}
          </div>
        )}

        {/* Automatic Stacked Red & Amber Alert / Recovery Banners */}
        <div className="space-y-2.5">
          {todaySummary.noSalesAgents.length > 0 && (
            <div className="bg-[#fdf2f4] border border-[#f5c2c7] rounded-xl px-4 py-3">
              <p className="text-xs font-extrabold text-[#9b2c2c]">No sales recorded</p>
              <p className="text-xs text-[#9b2c2c]/90 mt-0.5">
                {todaySummary.noSalesAgents.join(', ')}
              </p>
            </div>
          )}

          {todaySummary.noLeadsAgents.length > 0 && (
            <div className="bg-[#fdf2f4] border border-[#f5c2c7] rounded-xl px-4 py-3">
              <p className="text-xs font-extrabold text-[#9b2c2c]">No leads recorded</p>
              <p className="text-xs text-[#9b2c2c]/90 mt-0.5">
                {todaySummary.noLeadsAgents.join(', ')}
              </p>
            </div>
          )}

          {todaySummary.noCallsAgents.length > 0 && (
            <div className="bg-[#fdf2f4] border border-[#f5c2c7] rounded-xl px-4 py-3">
              <p className="text-xs font-extrabold text-[#9b2c2c]">No calls entered</p>
              <p className="text-xs text-[#9b2c2c]/90 mt-0.5">
                {todaySummary.noCallsAgents.join(', ')}
              </p>
            </div>
          )}

          <div className="bg-[#fefce8] border border-[#ebd796] rounded-xl px-4 py-3">
            <p className="text-xs font-extrabold text-[#78530b]">AHT reminder</p>
            <p className="text-xs text-[#78530b]/90 mt-0.5">
              Always check the live AHT in Genesys Wallboard and proactively call out agents
              trending above target.
            </p>
          </div>

          {todaySummary.fcrRecovery.length > 0 && (
            <div className="bg-[#fefce8] border border-[#ebd796] rounded-xl px-4 py-3">
              <p className="text-xs font-extrabold text-[#78530b]">FCR recovery to 87%</p>
              <p className="text-xs text-[#78530b] mt-0.5">
                {todaySummary.fcrRecovery
                  .map(item => `${item.name}: ${item.neededQ1} additional Q1`)
                  .join(' • ')}
              </p>
              <p className="text-[11px] text-[#78530b]/80 mt-0.5">
                Guide: each Q2, Q3 or Q4 requires about seven Q1 responses when beginning recovery.
              </p>
            </div>
          )}

          {todaySummary.takeRateRecovery.length > 0 && (
            <div className="bg-[#fefce8] border border-[#ebd796] rounded-xl px-4 py-3">
              <p className="text-xs font-extrabold text-[#78530b]">
                Take Rate recovery to 36% (Outliers)
              </p>
              <p className="text-xs text-[#78530b] mt-0.5">
                {todaySummary.takeRateRecovery
                  .map(
                    item =>
                      `${item.name}: ${item.neededSurveys} additional survey return${
                        item.neededSurveys === 1 ? '' : 's'
                      }`
                  )
                  .join(' • ')}
              </p>
            </div>
          )}

          {todaySummary.mtdTakeRateRecoveryNeeded > 0 && (
            <div className="bg-[#fefce8] border border-[#ebd796] rounded-xl px-4 py-3">
              <p className="text-xs font-extrabold text-[#78530b]">MTD Take Rate recovery</p>
              <p className="text-xs text-[#78530b] mt-0.5">
                {todaySummary.mtdTakeRateRecoveryNeeded} additional survey returns needed today to
                reach 36% MTD based on imported MTD calls and Take Rate plus today&apos;s calls and
                survey returns.
              </p>
              <p className="text-[11px] text-[#78530b]/80 mt-0.5">
                The estimate assumes the imported MTD file ends before today&apos;s shift. MTD
                survey returns are estimated from Voice Answered × displayed Take Rate.
              </p>
            </div>
          )}
        </div>

        <p className="text-[11px] text-[#495d77]">
          Voice Agent Resolution counts Q1 + Q2 as resolved. Survey needs use the live MTD baseline
          (through the prior day) plus today.
        </p>

        {/* ==================== TODAY'S PERFORMANCE EDITABLE TABLE ==================== */}
        {calcMode === 'today' ? (
          <div className="overflow-x-auto border border-[#d5deeb] rounded-xl">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-[#143668] text-white text-[10px] font-bold uppercase tracking-[0.05em]">
                  <th className="py-3.5 px-3.5 whitespace-nowrap">Agent Name</th>
                  <th className="py-3.5 px-2.5 w-20">Calls</th>
                  <th className="py-3.5 px-2.5 w-20">Leads</th>
                  <th className="py-3.5 px-2.5 w-24">Sales</th>
                  <th className="py-3.5 px-2.5 w-24">Take Rate Surveys</th>
                  <th className="py-3.5 px-2.5 whitespace-nowrap">Take Rate</th>
                  <th className="py-3.5 px-2.5 whitespace-nowrap">Survey Count</th>
                  {showKnowledgeCourt && (
                    <>
                      <th className="py-3.5 px-2.5 w-24">Knowledge</th>
                      <th className="py-3.5 px-2.5 w-24">Courteous</th>
                    </>
                  )}
                  <th className="py-3.5 px-2.5">CSAT</th>
                  {showQ1ToQ4 && (
                    <>
                      <th className="py-3.5 px-2 w-16">Q1</th>
                      <th className="py-3.5 px-2 w-16">Q2</th>
                      <th className="py-3.5 px-2 w-16">Q3</th>
                      <th className="py-3.5 px-2 w-16">Q4</th>
                    </>
                  )}
                  <th className="py-3.5 px-2.5 whitespace-nowrap">FCR %</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Voice Agent Res</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5ecf5] tabular-nums">
                {todaySummary.rows.map(r => {
                  const raw =
                    currentDay.todayPerfEntries?.[r.agentId] || createDefaultTodayPerfEntry();
                  const zeroLeadsPink = r.isWorking && r.leads === 0;
                  const zeroSalesPink = r.isWorking && r.sales === 0;

                  return (
                    <tr key={r.agentId} className="bg-white hover:bg-[#f8fbff]">
                      <td className="py-2.5 px-3.5 font-extrabold text-[#143668] whitespace-nowrap">
                        {r.agentName}
                      </td>
                      <td className="py-1.5 px-2">
                        <input
                          type="text"
                          aria-label={`Calls for ${r.agentName}`}
                          value={raw.calls}
                          onChange={e => setField(r.agentId, 'calls', e.target.value)}
                          className="w-16 rounded-lg border border-[#d5deeb] bg-white px-2 py-1.5 text-xs text-[#17243a]"
                        />
                      </td>
                      <td
                        className={`py-1.5 px-2 ${zeroLeadsPink ? 'bg-[#fdf2f4]' : ''}`}
                      >
                        <input
                          type="text"
                          aria-label={`Leads for ${r.agentName}`}
                          value={raw.leads}
                          onChange={e => setField(r.agentId, 'leads', e.target.value)}
                          placeholder=""
                          className="w-16 rounded-lg border border-[#d5deeb]/70 bg-transparent focus:bg-white px-2 py-1.5 text-xs text-[#17243a]"
                        />
                      </td>
                      <td
                        className={`py-1.5 px-2 ${zeroSalesPink ? 'bg-[#fdf2f4]' : ''}`}
                      >
                        <input
                          type="text"
                          aria-label={`Sales for ${r.agentName}`}
                          value={raw.sales}
                          onChange={e => setField(r.agentId, 'sales', e.target.value)}
                          placeholder=""
                          className="w-20 rounded-lg border border-[#d5deeb]/70 bg-transparent focus:bg-white px-2 py-1.5 text-xs text-[#17243a]"
                        />
                      </td>
                      <td className="py-1.5 px-2">
                        <input
                          type="text"
                          aria-label={`Take Rate Surveys for ${r.agentName}`}
                          value={raw.takeRateSurveys}
                          onChange={e => setField(r.agentId, 'takeRateSurveys', e.target.value)}
                          className="w-16 rounded-lg border border-[#d5deeb] bg-white px-2 py-1.5 text-xs text-[#17243a]"
                        />
                      </td>
                      <td
                        className={`py-2.5 px-2.5 font-extrabold whitespace-nowrap ${
                          r.calls > 0
                            ? r.takeRatePct >= 36
                              ? 'bg-[#e6f6ec] text-[#137333]'
                              : 'bg-[#fde8ea] text-[#b91c1c]'
                            : 'text-[#17243a]'
                        }`}
                      >
                        {r.takeRatePct.toFixed(2)}%
                      </td>
                      <td className="py-2.5 px-2.5 font-semibold text-[#17243a]">
                        {r.surveyCount}
                      </td>
                      {showKnowledgeCourt && (
                        <>
                          <td className="py-1.5 px-2">
                            <input
                              type="text"
                              aria-label={`Knowledge for ${r.agentName}`}
                              value={raw.knowledge}
                              onChange={e => setField(r.agentId, 'knowledge', e.target.value)}
                              className="w-18 rounded-lg border border-transparent hover:border-[#d5deeb] focus:border-[#204f9e] bg-transparent focus:bg-white px-2 py-1.5 text-xs text-[#17243a]"
                            />
                          </td>
                          <td className="py-1.5 px-2">
                            <input
                              type="text"
                              aria-label={`Courteous for ${r.agentName}`}
                              value={raw.courteous}
                              onChange={e => setField(r.agentId, 'courteous', e.target.value)}
                              className="w-18 rounded-lg border border-transparent hover:border-[#d5deeb] focus:border-[#204f9e] bg-transparent focus:bg-white px-2 py-1.5 text-xs text-[#17243a]"
                            />
                          </td>
                        </>
                      )}
                      <td
                        className={`py-2.5 px-2.5 font-extrabold whitespace-nowrap ${
                          r.csat > 0
                            ? r.csat >= 4.95
                              ? 'bg-[#e6f6ec] text-[#137333]'
                              : 'bg-[#fde8ea] text-[#b91c1c]'
                            : 'text-[#17243a]'
                        }`}
                      >
                        {r.csat.toFixed(3)}
                      </td>
                      {showQ1ToQ4 && (
                        <>
                          <td className="py-1.5 px-1.5">
                            <input
                              type="text"
                              aria-label={`Q1 for ${r.agentName}`}
                              value={raw.q1}
                              onChange={e => setField(r.agentId, 'q1', e.target.value)}
                              className="w-13 rounded-lg border border-[#d5deeb] bg-white px-2 py-1.5 text-xs text-[#17243a]"
                            />
                          </td>
                          <td className="py-1.5 px-1.5">
                            <input
                              type="text"
                              aria-label={`Q2 for ${r.agentName}`}
                              value={raw.q2}
                              onChange={e => setField(r.agentId, 'q2', e.target.value)}
                              className="w-13 rounded-lg border border-[#d5deeb] bg-white px-2 py-1.5 text-xs text-[#17243a]"
                            />
                          </td>
                          <td className="py-1.5 px-1.5">
                            <input
                              type="text"
                              aria-label={`Q3 for ${r.agentName}`}
                              value={raw.q3}
                              onChange={e => setField(r.agentId, 'q3', e.target.value)}
                              className="w-13 rounded-lg border border-[#d5deeb] bg-white px-2 py-1.5 text-xs text-[#17243a]"
                            />
                          </td>
                          <td className="py-1.5 px-1.5">
                            <input
                              type="text"
                              aria-label={`Q4 for ${r.agentName}`}
                              value={raw.q4}
                              onChange={e => setField(r.agentId, 'q4', e.target.value)}
                              className="w-13 rounded-lg border border-[#d5deeb] bg-white px-2 py-1.5 text-xs text-[#17243a]"
                            />
                          </td>
                        </>
                      )}
                      <td
                        className={`py-2.5 px-2.5 font-extrabold whitespace-nowrap ${
                          r.fcrPct === null
                            ? 'text-[#64748b]'
                            : r.fcrPct >= 87
                            ? 'bg-[#e6f6ec] text-[#137333]'
                            : 'bg-[#fde8ea] text-[#b91c1c]'
                        }`}
                      >
                        {r.fcrPct !== null ? `${r.fcrPct.toFixed(2)}%` : '—'}
                      </td>
                      <td
                        className={`py-2.5 px-3 font-extrabold whitespace-nowrap ${
                          r.agentResPct === null
                            ? 'text-[#64748b]'
                            : r.agentResPct >= 95
                            ? 'bg-[#e6f6ec] text-[#137333]'
                            : 'bg-[#fde8ea] text-[#b91c1c]'
                        }`}
                      >
                        {r.agentResPct !== null ? `${r.agentResPct.toFixed(2)}%` : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-[#f1f5fb] border-t-2 border-[#cbd5e1] font-extrabold text-[#111827] tabular-nums">
                  <td className="py-3 px-3.5">Grand Total</td>
                  <td className="py-3 px-2.5">{todaySummary.grandTotal.calls}</td>
                  <td
                    className={`py-3 px-2.5 ${
                      todaySummary.grandTotal.leads === 0 ? 'bg-[#fdf2f4] text-[#b91c1c]' : ''
                    }`}
                  >
                    {todaySummary.grandTotal.leads}
                  </td>
                  <td
                    className={`py-3 px-2.5 ${
                      todaySummary.grandTotal.sales === 0 ? 'bg-[#fdf2f4] text-[#b91c1c]' : ''
                    }`}
                  >
                    {todaySummary.grandTotal.sales > 0
                      ? `$${Math.round(todaySummary.grandTotal.sales).toLocaleString()}`
                      : '0'}
                  </td>
                  <td className="py-3 px-2.5">{todaySummary.grandTotal.takeRateSurveys}</td>
                  <td
                    className={`py-3 px-2.5 ${
                      todaySummary.grandTotal.calls > 0
                        ? todaySummary.grandTotal.takeRatePct >= 36
                          ? 'bg-[#e6f6ec] text-[#137333]'
                          : 'bg-[#fde8ea] text-[#b91c1c]'
                        : ''
                    }`}
                  >
                    {todaySummary.grandTotal.takeRatePct.toFixed(2)}%
                  </td>
                  <td className="py-3 px-2.5">{todaySummary.grandTotal.surveyCount}</td>
                  {showKnowledgeCourt && (
                    <>
                      <td className="py-3 px-2.5">
                        {todaySummary.grandTotal.knowledge.toFixed(3)}
                      </td>
                      <td className="py-3 px-2.5">
                        {todaySummary.grandTotal.courteous.toFixed(3)}
                      </td>
                    </>
                  )}
                  <td
                    className={`py-3 px-2.5 ${
                      todaySummary.grandTotal.csat > 0
                        ? todaySummary.grandTotal.csat >= 4.95
                          ? 'bg-[#e6f6ec] text-[#137333]'
                          : 'bg-[#fde8ea] text-[#b91c1c]'
                        : ''
                    }`}
                  >
                    {todaySummary.grandTotal.csat.toFixed(3)}
                  </td>
                  {showQ1ToQ4 && (
                    <>
                      <td className="py-3 px-2">{todaySummary.grandTotal.q1}</td>
                      <td className="py-3 px-2">{todaySummary.grandTotal.q2}</td>
                      <td className="py-3 px-2">{todaySummary.grandTotal.q3}</td>
                      <td className="py-3 px-2">{todaySummary.grandTotal.q4}</td>
                    </>
                  )}
                  <td
                    className={`py-3 px-2.5 ${
                      todaySummary.grandTotal.fcrPct === null
                        ? ''
                        : todaySummary.grandTotal.fcrPct >= 87
                        ? 'bg-[#e6f6ec] text-[#137333]'
                        : 'bg-[#fde8ea] text-[#b91c1c]'
                    }`}
                  >
                    {todaySummary.grandTotal.fcrPct !== null
                      ? `${todaySummary.grandTotal.fcrPct.toFixed(2)}%`
                      : '—'}
                  </td>
                  <td
                    className={`py-3 px-3 ${
                      todaySummary.grandTotal.agentResPct === null
                        ? ''
                        : todaySummary.grandTotal.agentResPct >= 95
                        ? 'bg-[#e6f6ec] text-[#137333]'
                        : 'bg-[#fde8ea] text-[#b91c1c]'
                    }`}
                  >
                    {todaySummary.grandTotal.agentResPct !== null
                      ? `${todaySummary.grandTotal.agentResPct.toFixed(2)}%`
                      : '—'}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          /* ==================== MONTH-TO-DATE PERFORMANCE & FORECAST TABLE ==================== */
          <div className="overflow-x-auto border border-[#d5deeb] rounded-xl">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-[#143668] text-white text-[10px] font-bold uppercase tracking-[0.05em]">
                  <th className="py-3.5 px-3.5">Agent Name</th>
                  <th className="py-3.5 px-2.5 text-right">Calls / Surv</th>
                  <th className="py-3.5 px-2.5 text-right">MTD CSAT</th>
                  <th className="py-3.5 px-2.5 text-right">Surv Needed (CSAT)</th>
                  <th className="py-3.5 px-2.5 text-right">Agent Res %</th>
                  <th className="py-3.5 px-2.5 text-right">Surv Needed (Res)</th>
                  <th className="py-3.5 px-2.5 text-right">Take Rate</th>
                  <th className="py-3.5 px-2.5 text-right">Surv Needed (TR)</th>
                  <th className="py-3.5 px-2.5 text-center">+Planned 5★/Q1</th>
                  <th className="py-3.5 px-2.5 text-right">Forecast CSAT</th>
                  <th className="py-3.5 px-3 text-right">Forecast Res %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5ecf5] tabular-nums">
                {mtdForecast.rows.map(r => {
                  const key = getCanonicalAgentKey(r.agentName);
                  const csatPass = r.currentCsat >= r.csatTarget;
                  const resPass = r.currentAgentResPct >= r.resTarget;
                  return (
                    <tr key={r.agentName} className="bg-white hover:bg-[#f8fbff]">
                      <td className="py-2.5 px-3.5 whitespace-nowrap">
                        <p className="font-extrabold text-[#143668]">{r.agentName}</p>
                        <p className="text-[10px] text-[#64748b]">{r.tenureLabel}</p>
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-[#495d77] whitespace-nowrap">
                        {r.callsAnswered} / {r.currentSurveys}
                      </td>
                      <td
                        className={`py-2.5 px-2.5 text-right font-extrabold ${
                          csatPass
                            ? 'bg-[#e6f6ec] text-[#137333]'
                            : 'bg-[#fde8ea] text-[#b91c1c]'
                        }`}
                      >
                        {r.currentCsat.toFixed(2)}
                        <span className="block text-[10px] font-normal text-[#495d77]">
                          ≥{r.csatTarget.toFixed(2)}
                        </span>
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-extrabold">
                        {r.surveysNeededForCsat > 0 ? (
                          <span className="px-2 py-0.5 rounded bg-[#fde8ea] text-[#b91c1c]">
                            +{r.surveysNeededForCsat}
                          </span>
                        ) : (
                          <span className="text-[#137333]">Pass</span>
                        )}
                      </td>
                      <td
                        className={`py-2.5 px-2.5 text-right font-extrabold ${
                          resPass
                            ? 'bg-[#e6f6ec] text-[#137333]'
                            : 'bg-[#fde8ea] text-[#b91c1c]'
                        }`}
                      >
                        {r.currentAgentResPct.toFixed(1)}%
                        <span className="block text-[10px] font-normal text-[#495d77]">
                          ≥{r.resTarget}%
                        </span>
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-extrabold">
                        {r.surveysNeededForRes > 0 ? (
                          <span className="px-2 py-0.5 rounded bg-[#fde8ea] text-[#b91c1c]">
                            +{r.surveysNeededForRes}
                          </span>
                        ) : (
                          <span className="text-[#137333]">Pass</span>
                        )}
                      </td>
                      <td
                        className={`py-2.5 px-2.5 text-right font-extrabold ${
                          !r.isTakeRateOutlier
                            ? 'bg-[#e6f6ec] text-[#137333]'
                            : 'bg-[#fde8ea] text-[#b91c1c]'
                        }`}
                      >
                        {r.currentTakeRatePct.toFixed(1)}%
                        <span className="block text-[10px] font-normal text-[#495d77]">
                          ≥{r.takeRateTarget}%
                        </span>
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-extrabold">
                        {r.surveysNeededForTakeRate > 0 ? (
                          <span className="px-2 py-0.5 rounded bg-[#fefce8] border border-[#ebd796] text-[#78530b]">
                            +{r.surveysNeededForTakeRate}
                          </span>
                        ) : (
                          <span className="text-[#137333]">Pass</span>
                        )}
                      </td>
                      <td className="py-1.5 px-2.5 text-center">
                        <input
                          type="number"
                          min={0}
                          max={200}
                          aria-label={`Planned surveys for ${r.agentName}`}
                          value={plannedSurveysByAgent[key] ?? 0}
                          onChange={e =>
                            setPlannedSurveysByAgent(prev => ({
                              ...prev,
                              [key]: Math.max(0, Number(e.target.value) || 0)
                            }))
                          }
                          className="w-16 text-center rounded-lg border border-[#d5deeb] bg-[#f8fbff] px-1.5 py-1 text-xs font-bold text-[#143668]"
                        />
                      </td>
                      <td
                        className={`py-2.5 px-2.5 text-right font-extrabold ${
                          r.forecastCsat >= r.csatTarget ? 'text-[#137333]' : 'text-[#143668]'
                        }`}
                      >
                        {r.forecastCsat.toFixed(2)}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-extrabold ${
                          r.forecastAgentResPct >= r.resTarget ? 'text-[#137333]' : 'text-[#143668]'
                        }`}
                      >
                        {r.forecastAgentResPct.toFixed(1)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
