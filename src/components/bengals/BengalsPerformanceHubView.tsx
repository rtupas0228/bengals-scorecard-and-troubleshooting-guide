import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  PhoneForwarded,
  Search,
  ShieldCheck,
  Tag,
  Target,
  TrendingUp,
  Upload,
  Users,
  X
} from 'lucide-react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { AgentProfile, LeaderCsvCategory, LeaderCsvFileRecord } from '../../types';
import { getCanonicalAgentKey } from '../../utils/agentDirectory';
import { ParsedCsatDetailDataset } from '../../utils/bengalsMetricsStore';
import { AGENT_RES_PHASE_IN_OPTIONS, AgentResPhaseIn } from '../../utils/deamScoringRules';
import { parseUploadedSpreadsheetFile } from '../../utils/excelImport';
import { parseNumericValue } from '../../utils/leaderVaultStorage';
import {
  analyzeCallCategoriesCsv,
  analyzeTransferCsv,
  ATTENDANCE_STATUSES,
  AttendanceStatus,
  buildForecastAndSurveysNeeded,
  CaseDrilldownRecord,
  ensureDayRecord,
  formatHourlyReportText,
  formatLeadCountsText,
  formatReadableDate,
  formatShiftSummaryText,
  formatTlSummaryText,
  formatWfmAttendanceEmailText,
  getAgentLeaveStatus,
  getDailyFocusPlan,
  getTlFocusPlan,
  getTlSchedule,
  isSmeScheduledRestDay,
  loadSmeHubState,
  parseHourlyPerformanceCsv,
  parseLeadsUploadCsv,
  saveSmeHubState,
  SHIFT_HOURS,
  SME_DAILY_TASKS,
  SME_TEAM_ROSTER,
  SmeDayRecord,
  SmeHubPersistedState,
  TL_DAILY_TASKS,
  TL_FOCUS_ACTIONS,
  TL_FOCUS_METRICS
} from '../../utils/smePerformanceHub';

type HubTab = 'daily' | 'tl' | 'attendance' | 'hourly' | 'leads' | 'categories' | 'transfers';

const BUILTIN_CATEGORIES_CSV_URL =
  '/assets/aistudio/_Voice__Category_Performance_Full_Data_data__75__e69fd2fd.csv';

interface BengalsPerformanceHubViewProps {
  uploadedFiles: LeaderCsvFileRecord[];
  mergedAgents: AgentProfile[];
  csatDataset: ParsedCsatDetailDataset | null;
  onUploadReportFile: (files: FileList | File[], category: LeaderCsvCategory) => Promise<void>;
  onShowStatus: (msg: string) => void;
}

interface DrilldownModalState {
  title: string;
  subtitle: string;
  cases: CaseDrilldownRecord[];
}

function getAttendanceBadgeClass(status: AttendanceStatus): string {
  switch (status) {
    case 'PRESENT':
      return 'bg-[#eefaf3] text-[#137333] border-[#b9e6cb]';
    case 'REST DAY':
      return 'bg-[#f1f5fb] text-[#495d77] border-[#d5deeb]';
    case 'ABSENT':
    case 'AWOL':
      return 'bg-[#fff5f5] text-[#b91c1c] border-[#f5c2c7]';
    case 'LATE / TARDY':
    case 'UNDERTIME':
      return 'bg-[#fffbeb] text-[#92400e] border-[#fde68a]';
    default:
      return 'bg-[#f5f3ff] text-[#6d28d9] border-[#ddd6fe]';
  }
}

async function copyToClipboard(text: string): Promise<void> {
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

function formatAhtSec(sec: number | null): string {
  if (sec === null) return '—';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${sec}s (${m}:${String(s).padStart(2, '0')})`;
}

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function downloadCaseListCsv(title: string, cases: CaseDrilldownRecord[]): void {
  const headers = [
    'Pega Case ID',
    'Interaction / Conversation ID',
    'Date',
    'Agent',
    'Queue',
    'Category',
    'Subcategory',
    'Destination',
    'AHT (sec)',
    'CSAT',
    'FCR',
    'Amount ($)',
    'Comment / Notes'
  ];
  const lines = [
    headers.join(','),
    ...cases.map(c =>
      [
        c.pegaCase,
        c.interactionId,
        c.date,
        c.agent,
        c.queue,
        c.category,
        c.subcategory,
        c.destination,
        c.ahtSec !== null ? String(c.ahtSec) : '',
        c.csat !== null ? c.csat.toFixed(2) : '',
        c.fcrRaw,
        c.amount !== null ? String(c.amount) : '',
        c.comment
      ]
        .map(v => escapeCsvCell(v || ''))
        .join(',')
    )
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
  a.href = url;
  a.download = `bengals-cases-${safeName || 'drilldown'}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export const BengalsPerformanceHubView: React.FC<BengalsPerformanceHubViewProps> = ({
  uploadedFiles,
  mergedAgents,
  csatDataset,
  onUploadReportFile,
  onShowStatus
}) => {
  const [activeTab, setActiveTab] = useState<HubTab>('daily');
  const [selectedDate, setSelectedDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [hubState, setHubState] = useState<SmeHubPersistedState>(() => loadSmeHubState());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Forecast & Surveys Needed state
  const [forecastPhaseIn, setForecastPhaseIn] = useState<AgentResPhaseIn>('dec_26');
  const [plannedSurveysByAgent, setPlannedSurveysByAgent] = useState<Record<string, number>>({});

  // Call Categories & Transfers filter state
  const [catDate, setCatDate] = useState<string>('ALL');
  const [catAgent, setCatAgent] = useState<string>('ALL');
  const [catQueue, setCatQueue] = useState<string>('ALL');
  const [catSearch, setCatSearch] = useState<string>('');
  const [builtinCatContent, setBuiltinCatContent] = useState<string | null>(null);
  const [loadingBuiltinCat, setLoadingBuiltinCat] = useState<boolean>(false);

  const [trDate, setTrDate] = useState<string>('ALL');
  const [trAgent, setTrAgent] = useState<string>('ALL');
  const [trQueue, setTrQueue] = useState<string>('ALL');
  const [trSearch, setTrSearch] = useState<string>('');

  // Clickable Case / Interaction ID drilldown modal state
  const [drilldownModal, setDrilldownModal] = useState<DrilldownModalState | null>(null);
  const [drilldownSearch, setDrilldownSearch] = useState<string>('');

  // File input refs
  const catFileInputRef = useRef<HTMLInputElement>(null);
  const transferFileInputRef = useRef<HTMLInputElement>(null);
  const hourlyPerfFileInputRef = useRef<HTMLInputElement>(null);
  const leadsFileInputRef = useRef<HTMLInputElement>(null);
  const backupImportRef = useRef<HTMLInputElement>(null);

  // Persist hub state on every update
  useEffect(() => {
    saveSmeHubState(hubState);
  }, [hubState]);

  const currentDay: SmeDayRecord = useMemo(
    () => ensureDayRecord(hubState, selectedDate),
    [hubState, selectedDate]
  );

  const updateDay = (updater: (prev: SmeDayRecord) => SmeDayRecord) => {
    setHubState(prev => {
      const existing = ensureDayRecord(prev, selectedDate);
      const nextDay = updater(existing);
      return {
        ...prev,
        days: {
          ...prev.days,
          [selectedDate]: nextDay
        }
      };
    });
  };

  const focusPlan = useMemo(() => getDailyFocusPlan(selectedDate), [selectedDate]);
  const isScheduledRest = useMemo(() => isSmeScheduledRestDay(selectedDate), [selectedDate]);
  const isRestMode = isScheduledRest && !currentDay.overrideRestDay;

  // TL Daily Control schedule & focus rotation
  const tlSchedule = useMemo(() => getTlSchedule(selectedDate), [selectedDate]);
  const isTlRestMode = tlSchedule.rest && !currentDay.tlOverrideRestDay;
  const tlFocusAgents = useMemo(() => getTlFocusPlan(selectedDate), [selectedDate]);

  // Map mergedAgents by canonical name for live MTD reference inside Lead Counts
  const mtdAgentMap = useMemo(() => {
    const map = new Map<string, AgentProfile>();
    for (const a of mergedAgents) {
      map.set(getCanonicalAgentKey(a.name), a);
    }
    return map;
  }, [mergedAgents]);

  // Group uploaded Lead Cases by canonical agent key for clickable counts
  const leadCasesByAgent = useMemo(() => {
    const map = new Map<string, CaseDrilldownRecord[]>();
    for (const c of currentDay.leadCases || []) {
      const key = getCanonicalAgentKey(c.agent);
      const arr = map.get(key) || [];
      arr.push(c);
      map.set(key, arr);
    }
    return map;
  }, [currentDay.leadCases]);

  // Top shift KPI metrics
  const shiftMetrics = useMemo(() => {
    const completedChecks = SME_DAILY_TASKS.filter(t => currentDay.checks[t.id]).length;
    const pct = Math.round((completedChecks / SME_DAILY_TASKS.length) * 100);
    const tlCompletedChecks = TL_DAILY_TASKS.filter(t => currentDay.tlChecks[t.id]).length;
    const tlPct = Math.round((tlCompletedChecks / TL_DAILY_TASKS.length) * 100);
    const tlCoachedCount = SME_TEAM_ROSTER.filter(a => currentDay.tlCoachingQa[a.id]?.coached).length;
    const tlQaCount = SME_TEAM_ROSTER.filter(a => currentDay.tlCoachingQa[a.id]?.qaReviewed).length;

    const sentHours = SHIFT_HOURS.filter(h => currentDay.hourly[h]?.sent).length;
    const presentCount = SME_TEAM_ROSTER.filter(
      a => currentDay.attendance[a.id]?.status === 'PRESENT'
    ).length;
    const restCount = SME_TEAM_ROSTER.filter(
      a => currentDay.attendance[a.id]?.status === 'REST DAY'
    ).length;
    const exceptionCount = SME_TEAM_ROSTER.length - presentCount - restCount;
    const totalLeads = SME_TEAM_ROSTER.reduce(
      (sum, a) => sum + (parseNumericValue(currentDay.leadCounts[a.id]?.leads || '') || 0),
      0
    );
    const totalSales = SME_TEAM_ROSTER.reduce(
      (sum, a) =>
        sum +
        (parseNumericValue(currentDay.leadCounts[a.id]?.acqSales || '') || 0) +
        (parseNumericValue(currentDay.leadCounts[a.id]?.renSales || '') || 0),
      0
    );

    const status = isRestMode
      ? 'Rest Day'
      : completedChecks === 0
      ? 'Not started'
      : completedChecks === SME_DAILY_TASKS.length
      ? 'Completed'
      : 'In progress';

    return {
      completedChecks,
      pct,
      tlCompletedChecks,
      tlPct,
      tlCoachedCount,
      tlQaCount,
      sentHours,
      presentCount,
      restCount,
      exceptionCount,
      totalLeads,
      totalSales,
      status
    };
  }, [currentDay, isRestMode]);

  // Forecasted Score, Surveys Needed & Take Rate Outliers
  const forecastData = useMemo(
    () =>
      buildForecastAndSurveysNeeded({
        mergedAgents,
        csatRows: csatDataset?.rows || [],
        todayPerfRows: currentDay.hourlyPerfRows || [],
        plannedSurveysByAgent,
        phaseIn: forecastPhaseIn
      }),
    [mergedAgents, csatDataset, currentDay.hourlyPerfRows, plannedSurveysByAgent, forecastPhaseIn]
  );

  // Hourly Trend Chart series from logged SHIFT_HOURS
  const hourlyTrendChartData = useMemo(() => {
    return SHIFT_HOURS.map(hr => {
      const r = currentDay.hourly[hr];
      const aht = r ? parseNumericValue(r.aht) : null;
      const fcr = r ? parseNumericValue(r.fcr) : null;
      const csat = r ? parseNumericValue(r.csat) : null;
      const sales = r ? parseNumericValue(r.sales) : null;
      const leads = r ? parseNumericValue(r.leads) : null;
      return {
        hour: hr.replace(':00 ', ' '),
        aht: aht !== null && aht > 0 ? Math.round(aht) : null,
        fcr: fcr !== null && fcr > 0 ? Number(fcr.toFixed(1)) : null,
        csat: csat !== null && csat > 0 ? Number(csat.toFixed(2)) : null,
        sales: sales !== null && sales > 0 ? Math.round(sales) : 0,
        leads: leads !== null && leads > 0 ? Math.round(leads) : 0
      };
    });
  }, [currentDay.hourly]);

  const hasHourlyChartPoints = useMemo(
    () =>
      hourlyTrendChartData.some(
        d => d.aht !== null || d.fcr !== null || d.csat !== null || d.sales > 0 || d.leads > 0
      ),
    [hourlyTrendChartData]
  );

  // Active uploaded CSVs for Call Categories & Transfer Raw
  const activeCallCategoriesFile = useMemo(
    () => uploadedFiles.find(f => f.category === 'call_categories') || null,
    [uploadedFiles]
  );

  const activeTransferFile = useMemo(
    () => uploadedFiles.find(f => f.category === 'transfer_raw') || null,
    [uploadedFiles]
  );

  // Lazy-load built-in Call Category CSV if user clicks into Call Categories and no uploaded file exists
  useEffect(() => {
    if (activeTab !== 'categories' || activeCallCategoriesFile || builtinCatContent !== null) return;
    let cancelled = false;
    setLoadingBuiltinCat(true);
    fetch(BUILTIN_CATEGORIES_CSV_URL)
      .then(res => (res.ok ? res.text() : ''))
      .then(text => {
        if (!cancelled && text) setBuiltinCatContent(text);
      })
      .catch(() => {
        // Optional built-in fallback
      })
      .finally(() => {
        if (!cancelled) setLoadingBuiltinCat(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, activeCallCategoriesFile, builtinCatContent]);

  const effectiveCatRaw = activeCallCategoriesFile?.rawContent || builtinCatContent || '';
  const effectiveCatSourceName = activeCallCategoriesFile
    ? activeCallCategoriesFile.fileName
    : builtinCatContent
    ? '[Voice] Category Performance (Built-in)'
    : '';

  const categoryAnalysis = useMemo(() => {
    if (!effectiveCatRaw) return null;
    return analyzeCallCategoriesCsv(effectiveCatRaw, {
      date: catDate,
      agent: catAgent,
      queue: catQueue,
      search: catSearch
    });
  }, [effectiveCatRaw, catDate, catAgent, catQueue, catSearch]);

  const transferAnalysis = useMemo(() => {
    if (!activeTransferFile?.rawContent) return null;
    return analyzeTransferCsv(activeTransferFile.rawContent, {
      date: trDate,
      agent: trAgent,
      queue: trQueue,
      search: trSearch
    });
  }, [activeTransferFile, trDate, trAgent, trQueue, trSearch]);

  const openDrilldown = (title: string, subtitle: string, cases: CaseDrilldownRecord[]) => {
    setDrilldownSearch('');
    setDrilldownModal({ title, subtitle, cases });
  };

  const filteredDrilldownCases = useMemo(() => {
    if (!drilldownModal) return [];
    const q = drilldownSearch.trim().toLowerCase();
    if (!q) return drilldownModal.cases;
    return drilldownModal.cases.filter(c =>
      `${c.pegaCase} ${c.interactionId} ${c.agent} ${c.queue} ${c.category} ${c.subcategory} ${c.destination} ${c.comment} ${c.date}`
        .toLowerCase()
        .includes(q)
    );
  }, [drilldownModal, drilldownSearch]);

  const handleCopy = async (id: string, text: string, successLabel: string) => {
    await copyToClipboard(text);
    setCopiedId(id);
    onShowStatus(successLabel);
    window.setTimeout(() => setCopiedId(prev => (prev === id ? null : prev)), 2500);
  };

  // Upload Today's Hourly Performance CSV / Excel
  const handleUploadHourlyPerformance = async (file: File) => {
    try {
      const sheets = await parseUploadedSpreadsheetFile(file, 'yesterday', {
        autoDetectCategory: false,
        splitMultiSheet: false
      });
      const rawContent = sheets[0]?.rawContent || '';
      const parsedRows = parseHourlyPerformanceCsv(rawContent);
      if (parsedRows.length === 0) {
        onShowStatus(
          `No agent performance rows detected in "${file.name}". Ensure the file has an Agent Name column.`
        );
        return;
      }
      updateDay(prev => ({
        ...prev,
        hourlyPerfFileName: file.name,
        hourlyPerfRows: parsedRows
      }));
      onShowStatus(
        `Loaded ${parsedRows.length} agent rows from "${file.name}" into Hourly Report & MTD Forecast.`
      );
    } catch (err) {
      onShowStatus(
        err instanceof Error ? err.message : `Could not parse "${file.name}".`
      );
    }
  };

  // Upload Leads CSV / Excel and auto-populate per-agent lead counts + clickable lead cases
  const handleUploadLeadsFile = async (file: File) => {
    try {
      const sheets = await parseUploadedSpreadsheetFile(file, 'yesterday', {
        autoDetectCategory: false,
        splitMultiSheet: false
      });
      const rawContent = sheets[0]?.rawContent || '';
      const parsed = parseLeadsUploadCsv(rawContent);
      if (parsed.cases.length === 0) {
        onShowStatus(
          `No lead rows detected in "${file.name}". Ensure the file has an Agent / Owner column.`
        );
        return;
      }
      updateDay(prev => {
        const nextLeadCounts = { ...prev.leadCounts };
        for (const agent of SME_TEAM_ROSTER) {
          const match = parsed.byAgent.get(getCanonicalAgentKey(agent.name));
          if (match) {
            const cur = nextLeadCounts[agent.id];
            nextLeadCounts[agent.id] = {
              ...cur,
              leads: String(match.leads),
              calls: match.calls > 0 ? String(match.calls) : cur.calls,
              acqSales: match.acqSales > 0 ? String(Math.round(match.acqSales)) : cur.acqSales,
              renSales: match.renSales > 0 ? String(Math.round(match.renSales)) : cur.renSales
            };
          }
        }
        return {
          ...prev,
          leadsUploadFileName: file.name,
          leadCases: parsed.cases,
          leadCounts: nextLeadCounts
        };
      });
      onShowStatus(
        `Imported ${parsed.cases.length} lead records from "${file.name}" and updated daily Lead Counts (click Cases to view IDs).`
      );
    } catch (err) {
      onShowStatus(
        err instanceof Error ? err.message : `Could not parse leads file "${file.name}".`
      );
    }
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(hubState, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bengals-sme-tl-hub-backup-${selectedDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onShowStatus('Exported Performance Hub backup JSON.');
  };

  const handleImportBackup = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as SmeHubPersistedState;
      if (!parsed || typeof parsed !== 'object' || !parsed.days) {
        throw new Error('Invalid backup format.');
      }
      setHubState(prev => ({
        days: { ...prev.days, ...parsed.days },
        updatedAt: new Date().toISOString()
      }));
      onShowStatus('Imported Performance Hub backup.');
    } catch {
      onShowStatus('Could not import backup file — ensure it is a valid Hub JSON backup.');
    }
  };

  const hourlySummary = useMemo(() => {
    let ahtSum = 0;
    let ahtCnt = 0;
    let fcrSum = 0;
    let fcrCnt = 0;
    let csatSum = 0;
    let csatCnt = 0;
    let salesSum = 0;
    let leadsSum = 0;

    for (const hr of SHIFT_HOURS) {
      const r = currentDay.hourly[hr];
      if (!r) continue;
      const aht = parseNumericValue(r.aht);
      const fcr = parseNumericValue(r.fcr);
      const csat = parseNumericValue(r.csat);
      const sales = parseNumericValue(r.sales);
      const leads = parseNumericValue(r.leads);
      if (aht !== null && aht > 0) {
        ahtSum += aht;
        ahtCnt++;
      }
      if (fcr !== null && fcr > 0) {
        fcrSum += fcr;
        fcrCnt++;
      }
      if (csat !== null && csat > 0) {
        csatSum += csat;
        csatCnt++;
      }
      if (sales !== null) salesSum += sales;
      if (leads !== null) leadsSum += leads;
    }

    return {
      avgAht: ahtCnt > 0 ? Math.round(ahtSum / ahtCnt) : null,
      avgFcr: fcrCnt > 0 ? Number((fcrSum / fcrCnt).toFixed(1)) : null,
      avgCsat: csatCnt > 0 ? Number((csatSum / csatCnt).toFixed(2)) : null,
      totalSales: salesSum,
      totalLeads: leadsSum
    };
  }, [currentDay.hourly]);

  return (
    <div className="space-y-5">
      {/* Hub Banner & Date Selector */}
      <div className="bg-[#142541] text-white rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#a9caff]">
            Bengals Performance Hub · DEAM TL &amp; SME Operations
          </p>
          <h3 className="text-lg sm:text-xl font-extrabold mt-0.5">
            SME &amp; TL Daily Control, Attendance, Hourly Forecast &amp; Outliers
          </h3>
          <p className="text-xs text-slate-300 mt-0.5">
            {formatReadableDate(selectedDate)} · Rinalyn Tupas (TL) &amp; Princess Babe Zamboanganon (SME)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            aria-label="Select shift date"
            value={selectedDate}
            onChange={e => e.target.value && setSelectedDate(e.target.value)}
            className="rounded-lg bg-white text-[#142541] font-semibold text-xs px-3 py-2 border border-white/20"
          />
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/20 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Backup</span>
          </button>
          <input
            ref={backupImportRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={e => {
              const f = e.target.files?.[0];
              if (f) {
                void handleImportBackup(f);
                e.target.value = '';
              }
            }}
          />
          <button
            type="button"
            onClick={() => backupImportRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/20 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Restore</span>
          </button>
        </div>
      </div>

      {/* Live Shift KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="bg-white border border-[#d5deeb] rounded-xl p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.05em] text-[#495d77]">
            SME Checklist
          </p>
          <p className="text-xl font-extrabold text-[#17243a] mt-0.5 tabular-nums">
            {isRestMode ? 'Rest Day' : `${shiftMetrics.completedChecks}/${SME_DAILY_TASKS.length}`}
          </p>
          <div className="w-full h-1.5 bg-[#e5ecf5] rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-[#204f9e] rounded-full transition-all"
              style={{ width: `${isRestMode ? 0 : shiftMetrics.pct}%` }}
            />
          </div>
        </div>

        <div className="bg-white border border-[#d5deeb] rounded-xl p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.05em] text-[#495d77]">
            TL Checklist
          </p>
          <p className="text-xl font-extrabold text-[#17243a] mt-0.5 tabular-nums">
            {isTlRestMode ? 'Rest Day' : `${shiftMetrics.tlCompletedChecks}/${TL_DAILY_TASKS.length}`}
          </p>
          <div className="w-full h-1.5 bg-[#e5ecf5] rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-[#137333] rounded-full transition-all"
              style={{ width: `${isTlRestMode ? 0 : shiftMetrics.tlPct}%` }}
            />
          </div>
        </div>

        <div className="bg-white border border-[#d5deeb] rounded-xl p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.05em] text-[#495d77]">
            WFM Attendance
          </p>
          <p className="text-xl font-extrabold text-[#137333] mt-0.5 tabular-nums">
            {shiftMetrics.presentCount} Present
          </p>
          <p className="text-[11px] text-[#64748b] mt-0.5 tabular-nums">
            {shiftMetrics.restCount} RD · {shiftMetrics.exceptionCount} Leave/Exc
          </p>
        </div>

        <div className="bg-white border border-[#d5deeb] rounded-xl p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.05em] text-[#495d77]">
            Hourly Reports
          </p>
          <p className="text-xl font-extrabold text-[#17243a] mt-0.5 tabular-nums">
            {shiftMetrics.sentHours}/{SHIFT_HOURS.length} Sent
          </p>
          <p className="text-[11px] text-[#64748b] mt-0.5 tabular-nums">
            {hourlySummary.avgAht ? `Avg AHT ${hourlySummary.avgAht}s` : '8 PM – 4 AM shift'}
          </p>
        </div>

        <div className="bg-white border border-[#d5deeb] rounded-xl p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.05em] text-[#495d77]">
            Take Rate Outliers
          </p>
          <p className="text-xl font-extrabold text-[#b91c1c] mt-0.5 tabular-nums">
            {forecastData.rows.filter(r => r.isTakeRateOutlier).length} Below Target
          </p>
          <p className="text-[11px] text-[#64748b] mt-0.5 truncate">
            {forecastData.takeRateOutliers[0]
              ? `Lowest: ${forecastData.takeRateOutliers[0].agentName.split(' ')[0]} (${forecastData.takeRateOutliers[0].currentTakeRatePct}%)`
              : 'All qualifying'}
          </p>
        </div>

        <div className="bg-white border border-[#d5deeb] rounded-xl p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.05em] text-[#495d77]">
            Leads &amp; Sales Today
          </p>
          <p className="text-xl font-extrabold text-[#17243a] mt-0.5 tabular-nums">
            {shiftMetrics.totalLeads} Leads
          </p>
          <p className="text-[11px] text-[#64748b] mt-0.5 tabular-nums">
            ${shiftMetrics.totalSales.toLocaleString()} logged sales
          </p>
        </div>
      </div>

      {/* Hub Sub-Navigation */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#eef2f7] border border-[#d5deeb] rounded-xl w-full">
        {(
          [
            { id: 'daily', label: 'SME Daily Control', icon: ClipboardCheck },
            { id: 'tl', label: 'TL Daily Control', icon: ShieldCheck },
            { id: 'attendance', label: 'WFM Attendance', icon: Users },
            { id: 'hourly', label: 'Hourly Report & Forecast', icon: Clock },
            { id: 'leads', label: 'Lead Counts', icon: Target },
            { id: 'categories', label: 'Call Categories', icon: Tag },
            { id: 'transfers', label: 'Transfers', icon: PhoneForwarded }
          ] as Array<{ id: HubTab; label: string; icon: React.ComponentType<{ className?: string }> }>
        ).map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                active ? 'bg-[#142541] text-white' : 'text-[#17243a] hover:bg-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ==================== TAB 1: SME DAILY CONTROL ==================== */}
      {activeTab === 'daily' && (
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,1fr)] gap-5 items-start">
          {/* Left: Checklist & Focus Box */}
          <div className="space-y-4">
            {isScheduledRest && (
              <div className="bg-[#fffbeb] border border-[#fde68a] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-[#92400e]">
                    Scheduled SME Rest Day (Thursday / Friday)
                  </p>
                  <p className="text-xs text-[#92400e]/90 mt-0.5">
                    No daily checklist is required unless covering an overtime or swap shift.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateDay(prev => ({ ...prev, overrideRestDay: !prev.overrideRestDay }))
                  }
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-[#f59e0b] text-[#92400e] hover:bg-[#fef3c7] cursor-pointer"
                >
                  {currentDay.overrideRestDay ? 'Return to Rest Mode' : 'Open Checklist Anyway'}
                </button>
              </div>
            )}

            {/* Rotating Daily Focus Agents */}
            <div className="bg-[#f1f5fb] border border-[#d5deeb] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.06em] text-[#204f9e]">
                  SME Daily Agent Focus Rotation
                </p>
                <p className="text-base font-extrabold text-[#142541] mt-0.5">
                  {focusPlan.selected.map(a => a.name).join('  &  ') || 'No working agents scheduled'}
                </p>
                <p className="text-xs text-[#495d77] mt-0.5">
                  Priority theme: <strong className="text-[#17243a]">{focusPlan.theme}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    'shift',
                    formatShiftSummaryText(selectedDate, currentDay),
                    'Copied end-of-shift SME summary.'
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#204f9e] text-white hover:bg-[#173f83] cursor-pointer"
              >
                {copiedId === 'shift' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId === 'shift' ? 'Shift Summary Copied' : 'Copy Shift Summary'}</span>
              </button>
            </div>

            {/* 7-Item SME Checklist */}
            {!isRestMode && (
              <div className="bg-white border border-[#d5deeb] rounded-xl divide-y divide-[#e5ecf5]">
                {SME_DAILY_TASKS.map((task, idx) => {
                  const checked = Boolean(currentDay.checks[task.id]);
                  return (
                    <label
                      key={task.id}
                      className={`flex items-start gap-3 p-3.5 cursor-pointer transition-colors ${
                        checked ? 'bg-[#eefaf3]/70' : 'hover:bg-[#f8fbff]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={e =>
                          updateDay(prev => ({
                            ...prev,
                            checks: { ...prev.checks, [task.id]: e.target.checked }
                          }))
                        }
                        className="mt-0.5 w-4 h-4 accent-[#137333] cursor-pointer"
                      />
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-bold ${
                            checked ? 'text-[#137333] line-through' : 'text-[#17243a]'
                          }`}
                        >
                          {idx + 1}. {task.title}
                        </p>
                        <p className="text-xs text-[#495d77] mt-0.5">{task.description}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}

            {/* Shift Notes */}
            <div className="bg-white border border-[#d5deeb] rounded-xl p-4 space-y-2">
              <label htmlFor="sme-shift-notes" className="block text-sm font-bold text-[#17243a]">
                Shift Notes &amp; Follow-ups
              </label>
              <textarea
                id="sme-shift-notes"
                rows={4}
                value={currentDay.notes}
                onChange={e => updateDay(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="Attendance exceptions, KPI outliers, INFO-POP or VOC updates, agent concerns, sales or lead callouts, WFM actions and follow-ups…"
                className="w-full rounded-lg border border-[#d5deeb] bg-[#f9fbfe] px-3 py-2.5 text-sm text-[#17243a]"
              />
            </div>
          </div>

          {/* Right: Floor Roster Status & Agent Support Notes */}
          <div className="space-y-4">
            <div className="bg-white border border-[#d5deeb] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-[#17243a]">Today&apos;s Floor Roster</h4>
                <button
                  type="button"
                  onClick={() => setActiveTab('attendance')}
                  className="text-xs font-semibold text-[#204f9e] hover:underline cursor-pointer bg-transparent border-0 p-0"
                >
                  Edit WFM →
                </button>
              </div>
              <div className="divide-y divide-[#e5ecf5]">
                {SME_TEAM_ROSTER.map(agent => {
                  const isFocus = focusPlan.selected.some(f => f.id === agent.id);
                  const att = currentDay.attendance[agent.id];
                  const leave = getAgentLeaveStatus(selectedDate, agent);
                  return (
                    <div
                      key={agent.id}
                      className="py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#17243a] truncate">{agent.name}</p>
                        <p className="text-[11px] text-[#64748b]">
                          {isFocus ? 'Daily Focus Agent' : leave ? 'Scheduled Leave' : agent.work}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded border text-[11px] font-bold whitespace-nowrap ${
                          isFocus
                            ? 'bg-[#ebf2fd] text-[#204f9e] border-[#bfdbfe]'
                            : getAttendanceBadgeClass(att?.status || 'PRESENT')
                        }`}
                      >
                        {isFocus ? 'FOCUS' : att?.status || 'PRESENT'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white border border-[#d5deeb] rounded-xl p-4 space-y-2">
              <label
                htmlFor="sme-agent-support-notes"
                className="block text-sm font-bold text-[#17243a]"
              >
                Agent Support &amp; Side-by-Side Coaching
              </label>
              <textarea
                id="sme-agent-support-notes"
                rows={4}
                value={currentDay.agentSupportNotes}
                onChange={e =>
                  updateDay(prev => ({ ...prev, agentSupportNotes: e.target.value }))
                }
                placeholder="Call listening takeaways, live chat assists, focus agent coaching points, or escalations assisted…"
                className="w-full rounded-lg border border-[#d5deeb] bg-[#f9fbfe] px-3 py-2.5 text-xs text-[#17243a]"
              />
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: TL DAILY CONTROL ==================== */}
      {activeTab === 'tl' && (
        <div className="space-y-5">
          {/* TL Header & Shift Cards */}
          <div className="bg-[#f1f5fb] border border-[#d5deeb] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#204f9e]">
                Team Lead Daily Control · Rinalyn Tupas
              </p>
              <h4 className="text-base font-extrabold text-[#142541] mt-0.5">
                {tlSchedule.time} — {tlSchedule.reason}
              </h4>
              <p className="text-xs text-[#495d77] mt-0.5">
                Coaching Coverage: <strong>{shiftMetrics.tlCoachedCount}/{SME_TEAM_ROSTER.length}</strong> · QA Coverage:{' '}
                <strong>{shiftMetrics.tlQaCount}/{SME_TEAM_ROSTER.length}</strong> · Checklist:{' '}
                <strong>{shiftMetrics.tlCompletedChecks}/{TL_DAILY_TASKS.length}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                handleCopy(
                  'tl',
                  formatTlSummaryText(selectedDate, currentDay),
                  'Copied TL Daily Control summary.'
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#142541] text-white hover:bg-[#204f9e] cursor-pointer"
            >
              {copiedId === 'tl' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedId === 'tl' ? 'TL Summary Copied' : 'Copy TL Summary'}</span>
            </button>
          </div>

          {tlSchedule.rest && (
            <div className="bg-[#fffbeb] border border-[#fde68a] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-[#92400e]">
                  Scheduled TL Rest Day (Sunday / Monday)
                </p>
                <p className="text-xs text-[#92400e]/90 mt-0.5">
                  TL Daily Control checklist is paused unless logging leadership coverage or OT.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateDay(prev => ({ ...prev, tlOverrideRestDay: !prev.tlOverrideRestDay }))
                }
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-[#f59e0b] text-[#92400e] hover:bg-[#fef3c7] cursor-pointer"
              >
                {currentDay.tlOverrideRestDay ? 'Return to Rest Mode' : 'Open TL Checklist Anyway'}
              </button>
            </div>
          )}

          {/* 3 Rotating Daily TL Focus Agents */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h5 className="text-xs font-extrabold uppercase tracking-[0.06em] text-[#495d77]">
                Daily Focus Agents (3 Rotating Agents — Call Listening &amp; Commitment)
              </h5>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              {tlFocusAgents.map((agent, idx) => {
                const entry = currentDay.tlFocus[agent.id] || {
                  metric: TL_FOCUS_METRICS[idx % TL_FOCUS_METRICS.length],
                  action: TL_FOCUS_ACTIONS[idx % TL_FOCUS_ACTIONS.length],
                  commitment: '',
                  done: false
                };
                const mtd = mtdAgentMap.get(getCanonicalAgentKey(agent.name));
                return (
                  <div
                    key={agent.id}
                    className={`rounded-xl border p-4 space-y-2.5 transition-colors ${
                      entry.done
                        ? 'bg-[#eefaf3]/70 border-[#b9e6cb]'
                        : 'bg-white border-[#d5deeb]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold text-[#142541]">{agent.name}</p>
                        <p className="text-[11px] text-[#64748b] tabular-nums">
                          {mtd
                            ? `CSAT ${mtd.voiceCsat.toFixed(2)} · Res ${mtd.voiceAgentResolution.toFixed(1)}% · TR ${mtd.takeRate.toFixed(1)}%`
                            : agent.work}
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#137333] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={entry.done}
                          onChange={e =>
                            updateDay(prev => ({
                              ...prev,
                              tlFocus: {
                                ...prev.tlFocus,
                                [agent.id]: { ...entry, done: e.target.checked }
                              }
                            }))
                          }
                          className="w-4 h-4 accent-[#137333] cursor-pointer"
                        />
                        <span>Done</span>
                      </label>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-[0.05em] text-[#495d77] mb-1">
                        Focus KPI Metric
                      </label>
                      <select
                        value={entry.metric}
                        onChange={e =>
                          updateDay(prev => ({
                            ...prev,
                            tlFocus: {
                              ...prev.tlFocus,
                              [agent.id]: { ...entry, metric: e.target.value }
                            }
                          }))
                        }
                        className="w-full rounded-lg border border-[#d5deeb] bg-[#f9fbfe] px-2.5 py-1.5 text-xs font-semibold text-[#17243a]"
                      >
                        {TL_FOCUS_METRICS.map(m => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-[0.05em] text-[#495d77] mb-1">
                        Planned TL Action
                      </label>
                      <select
                        value={TL_FOCUS_ACTIONS.includes(entry.action) ? entry.action : 'CUSTOM'}
                        onChange={e => {
                          if (e.target.value !== 'CUSTOM') {
                            updateDay(prev => ({
                              ...prev,
                              tlFocus: {
                                ...prev.tlFocus,
                                [agent.id]: { ...entry, action: e.target.value }
                              }
                            }));
                          }
                        }}
                        className="w-full rounded-lg border border-[#d5deeb] bg-[#f9fbfe] px-2.5 py-1.5 text-xs text-[#17243a] mb-1.5"
                      >
                        {TL_FOCUS_ACTIONS.map(act => (
                          <option key={act} value={act}>
                            {act}
                          </option>
                        ))}
                        <option value="CUSTOM">Custom action below…</option>
                      </select>
                      <input
                        type="text"
                        value={entry.action}
                        onChange={e =>
                          updateDay(prev => ({
                            ...prev,
                            tlFocus: {
                              ...prev.tlFocus,
                              [agent.id]: { ...entry, action: e.target.value }
                            }
                          }))
                        }
                        className="w-full rounded-lg border border-[#d5deeb] bg-white px-2.5 py-1.5 text-xs text-[#17243a]"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-[0.05em] text-[#495d77] mb-1">
                        Agent Commitment
                      </label>
                      <input
                        type="text"
                        value={entry.commitment}
                        onChange={e =>
                          updateDay(prev => ({
                            ...prev,
                            tlFocus: {
                              ...prev.tlFocus,
                              [agent.id]: { ...entry, commitment: e.target.value }
                            }
                          }))
                        }
                        placeholder="Record specific behavioral commitment…"
                        className="w-full rounded-lg border border-[#d5deeb] bg-white px-2.5 py-1.5 text-xs text-[#17243a]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 10-Item TL Checklist + Coaching & QA Coverage */}
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.4fr)_minmax(340px,1fr)] gap-5 items-start">
            <div className="space-y-4">
              {!isTlRestMode && (
                <div className="bg-white border border-[#d5deeb] rounded-xl divide-y divide-[#e5ecf5]">
                  <div className="px-4 py-3 bg-[#f1f5fb] rounded-t-xl flex items-center justify-between">
                    <h5 className="text-xs font-extrabold uppercase tracking-[0.06em] text-[#142541]">
                      TL 10-Point Leadership Checklist
                    </h5>
                    <span className="text-xs font-bold text-[#137333] tabular-nums">
                      {shiftMetrics.tlCompletedChecks}/{TL_DAILY_TASKS.length} Completed
                    </span>
                  </div>
                  {TL_DAILY_TASKS.map((task, idx) => {
                    const checked = Boolean(currentDay.tlChecks[task.id]);
                    return (
                      <label
                        key={task.id}
                        className={`flex items-start gap-3 p-3.5 cursor-pointer transition-colors ${
                          checked ? 'bg-[#eefaf3]/70' : 'hover:bg-[#f8fbff]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={e =>
                            updateDay(prev => ({
                              ...prev,
                              tlChecks: { ...prev.tlChecks, [task.id]: e.target.checked }
                            }))
                          }
                          className="mt-0.5 w-4 h-4 accent-[#137333] cursor-pointer"
                        />
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-bold ${
                              checked ? 'text-[#137333] line-through' : 'text-[#17243a]'
                            }`}
                          >
                            {idx + 1}. {task.title}
                          </p>
                          <p className="text-xs text-[#495d77] mt-0.5">{task.description}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}

              <div className="bg-white border border-[#d5deeb] rounded-xl p-4 space-y-2">
                <label htmlFor="tl-shift-notes" className="block text-sm font-bold text-[#17243a]">
                  TL Leadership Notes, Escalations &amp; Next-Shift Follow-ups
                </label>
                <textarea
                  id="tl-shift-notes"
                  rows={4}
                  value={currentDay.tlNotes}
                  onChange={e => updateDay(prev => ({ ...prev, tlNotes: e.target.value }))}
                  placeholder="NTE/NOD updates, Ops Leadership email actions, QA calibration notes, coaching owners & due dates…"
                  className="w-full rounded-lg border border-[#d5deeb] bg-[#f9fbfe] px-3 py-2.5 text-sm text-[#17243a]"
                />
              </div>
            </div>

            {/* Right: Coaching & QA Coverage Roster */}
            <div className="bg-white border border-[#d5deeb] rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-[#f1f5fb] border-b border-[#d5deeb] flex items-center justify-between">
                <h5 className="text-xs font-extrabold uppercase tracking-[0.06em] text-[#142541]">
                  Coaching &amp; QA Coverage
                </h5>
                <span className="text-[11px] font-bold text-[#204f9e] tabular-nums">
                  {shiftMetrics.tlCoachedCount} Coached · {shiftMetrics.tlQaCount} QA
                </span>
              </div>
              <div className="divide-y divide-[#e5ecf5]">
                {SME_TEAM_ROSTER.map(agent => {
                  const rec = currentDay.tlCoachingQa[agent.id] || {
                    coached: false,
                    qaReviewed: false,
                    notes: ''
                  };
                  return (
                    <div key={agent.id} className="p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#17243a]">{agent.name}</span>
                        <div className="flex items-center gap-3 text-[11px] font-semibold text-[#495d77]">
                          <label className="inline-flex items-center gap-1 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={rec.coached}
                              onChange={e =>
                                updateDay(prev => ({
                                  ...prev,
                                  tlCoachingQa: {
                                    ...prev.tlCoachingQa,
                                    [agent.id]: { ...rec, coached: e.target.checked }
                                  }
                                }))
                              }
                              className="w-3.5 h-3.5 accent-[#204f9e] cursor-pointer"
                            />
                            <span>Coached</span>
                          </label>
                          <label className="inline-flex items-center gap-1 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={rec.qaReviewed}
                              onChange={e =>
                                updateDay(prev => ({
                                  ...prev,
                                  tlCoachingQa: {
                                    ...prev.tlCoachingQa,
                                    [agent.id]: { ...rec, qaReviewed: e.target.checked }
                                  }
                                }))
                              }
                              className="w-3.5 h-3.5 accent-[#137333] cursor-pointer"
                            />
                            <span>QA</span>
                          </label>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={rec.notes}
                        onChange={e =>
                          updateDay(prev => ({
                            ...prev,
                            tlCoachingQa: {
                              ...prev.tlCoachingQa,
                              [agent.id]: { ...rec, notes: e.target.value }
                            }
                          }))
                        }
                        placeholder="Coaching topic, QA score, or follow-up note…"
                        className="w-full rounded border border-[#d5deeb] bg-[#f9fbfe] px-2.5 py-1 text-xs text-[#17243a]"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: WFM ATTENDANCE ==================== */}
      {activeTab === 'attendance' && (
        <div className="space-y-4">
          <div className="bg-[#f1f5fb] border border-[#d5deeb] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-base font-bold text-[#17243a]">
                WFM Attendance Tracker — {formatReadableDate(selectedDate)}
              </h4>
              <p className="text-xs text-[#495d77] mt-0.5">
                Rest days and active leaves auto-populate by schedule. Update exceptions and copy
                the ready-to-send WFM email.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                handleCopy(
                  'wfm',
                  formatWfmAttendanceEmailText(selectedDate, currentDay),
                  'Copied formatted WFM attendance email.'
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#204f9e] text-white hover:bg-[#173f83] cursor-pointer"
            >
              {copiedId === 'wfm' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedId === 'wfm' ? 'WFM Email Copied' : 'Copy WFM Attendance Email'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="bg-white border border-[#d5deeb] rounded-xl p-3.5">
              <label
                htmlFor="wfm-recipients"
                className="block text-xs font-bold uppercase tracking-[0.05em] text-[#495d77] mb-1"
              >
                Email Recipients
              </label>
              <input
                id="wfm-recipients"
                type="text"
                value={currentDay.wfmRecipients}
                onChange={e => updateDay(prev => ({ ...prev, wfmRecipients: e.target.value }))}
                className="w-full rounded-lg border border-[#d5deeb] px-3 py-2 text-sm text-[#17243a]"
              />
            </div>
            <div className="bg-white border border-[#d5deeb] rounded-xl p-3.5">
              <label
                htmlFor="wfm-action"
                className="block text-xs font-bold uppercase tracking-[0.05em] text-[#495d77] mb-1"
              >
                WFM Action / Ticket Note
              </label>
              <input
                id="wfm-action"
                type="text"
                value={currentDay.wfmAction}
                onChange={e => updateDay(prev => ({ ...prev, wfmAction: e.target.value }))}
                placeholder="e.g., Filed schedule exception in WFM, pending med cert…"
                className="w-full rounded-lg border border-[#d5deeb] px-3 py-2 text-sm text-[#17243a]"
              />
            </div>
          </div>

          <div className="overflow-x-auto border border-[#d5deeb] rounded-xl bg-white">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-[#f1f5fb] border-b border-[#d5deeb] text-[11px] font-bold uppercase tracking-[0.04em] text-[#495d77]">
                  <th className="py-2.5 px-3">Agent</th>
                  <th className="py-2.5 px-3">Rest Days</th>
                  <th className="py-2.5 px-3">Shift</th>
                  <th className="py-2.5 px-3 w-44">Status</th>
                  <th className="py-2.5 px-3">Reason / Documentation / Follow-up</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5ecf5]">
                {SME_TEAM_ROSTER.map(agent => {
                  const rec = currentDay.attendance[agent.id];
                  return (
                    <tr key={agent.id} className="hover:bg-[#f8fbff]">
                      <td className="py-2.5 px-3 font-semibold text-[#17243a] whitespace-nowrap">
                        {agent.name}
                      </td>
                      <td className="py-2.5 px-3 text-[#495d77] whitespace-nowrap">
                        {agent.rdLabel}
                      </td>
                      <td className="py-2.5 px-3 text-[#495d77] whitespace-nowrap tabular-nums">
                        {agent.work}
                      </td>
                      <td className="py-2 px-3">
                        <select
                          aria-label={`Attendance status for ${agent.name}`}
                          value={rec.status}
                          onChange={e =>
                            updateDay(prev => ({
                              ...prev,
                              attendance: {
                                ...prev.attendance,
                                [agent.id]: {
                                  ...prev.attendance[agent.id],
                                  status: e.target.value as AttendanceStatus
                                }
                              }
                            }))
                          }
                          className={`w-full rounded-lg border px-2.5 py-1.5 text-xs font-bold ${getAttendanceBadgeClass(
                            rec.status
                          )}`}
                        >
                          {ATTENDANCE_STATUSES.map(st => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          value={rec.reason}
                          onChange={e =>
                            updateDay(prev => ({
                              ...prev,
                              attendance: {
                                ...prev.attendance,
                                [agent.id]: {
                                  ...prev.attendance[agent.id],
                                  reason: e.target.value
                                }
                              }
                            }))
                          }
                          placeholder="Add reason, med cert status, or follow-up…"
                          className="w-full rounded-lg border border-[#d5deeb] bg-white px-2.5 py-1.5 text-xs text-[#17243a]"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== TAB 4: HOURLY REPORT, TREND, FORECAST & TAKE RATE OUTLIERS ==================== */}
      {activeTab === 'hourly' && (
        <div className="space-y-5">
          {/* Header with Upload Hourly Performance CSV/Excel + Copy */}
          <div className="bg-[#f1f5fb] border border-[#d5deeb] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-base font-bold text-[#17243a]">
                Hourly Performance Report, Trend &amp; MTD Forecast — {formatReadableDate(selectedDate)}
              </h4>
              <p className="text-xs text-[#495d77] mt-0.5">
                Upload Today&apos;s Hourly Performance CSV/Excel to blend with MTD scores, track the
                8 PM–4 AM trend, check Take Rate outliers, and calculate exact Surveys Needed.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={hourlyPerfFileInputRef}
                type="file"
                accept=".csv,.tsv,.txt,.xlsx,.xls"
                className="hidden"
                onChange={e => {
                  const file = e.target.files?.[0];
                  if (file) {
                    void handleUploadHourlyPerformance(file);
                    e.target.value = '';
                  }
                }}
              />
              <button
                type="button"
                onClick={() => hourlyPerfFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#142541] text-white hover:bg-[#204f9e] cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Upload Hourly Performance CSV / Excel</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    'hourly',
                    formatHourlyReportText(selectedDate, currentDay),
                    'Copied hourly performance report.'
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#204f9e] text-white hover:bg-[#173f83] cursor-pointer"
              >
                {copiedId === 'hourly' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedId === 'hourly' ? 'Hourly Report Copied' : 'Copy Hourly Report'}</span>
              </button>
            </div>
          </div>

          {/* 1. Visual Hourly Trend Chart */}
          <div className="bg-white border border-[#d5deeb] rounded-xl p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#204f9e]" />
                <h5 className="text-sm font-bold text-[#17243a]">
                  Hourly Shift Trend (8:00 PM – 4:00 AM)
                </h5>
              </div>
              <span className="text-[11px] text-[#64748b]">
                Updates automatically as you log hourly AHT, FCR %, Leads &amp; Sales below
              </span>
            </div>
            {hasHourlyChartPoints ? (
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={hourlyTrendChartData}
                    margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5ecf5" />
                    <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#495d77' }} />
                    <YAxis
                      yAxisId="left"
                      tick={{ fontSize: 11, fill: '#495d77' }}
                      label={{ value: 'AHT (s)', angle: -90, position: 'insideLeft', style: { fontSize: 10, fill: '#495d77' } }}
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      domain={[0, 100]}
                      tick={{ fontSize: 11, fill: '#137333' }}
                      label={{ value: 'FCR % / Leads', angle: 90, position: 'insideRight', style: { fontSize: 10, fill: '#137333' } }}
                    />
                    <Tooltip
                      formatter={(value, name) => {
                        const label = String(name ?? '');
                        if (label === 'AHT (s)') return [`${value}s`, label];
                        if (label === 'FCR %') return [`${value}%`, label];
                        return [String(value ?? ''), label];
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar
                      yAxisId="right"
                      dataKey="leads"
                      name="Leads"
                      fill="#93c5fd"
                      radius={[4, 4, 0, 0]}
                      barSize={22}
                    />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="aht"
                      name="AHT (s)"
                      stroke="#b91c1c"
                      strokeWidth={2.5}
                      dot={{ r: 3.5 }}
                      connectNulls
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="fcr"
                      name="FCR %"
                      stroke="#137333"
                      strokeWidth={2.5}
                      dot={{ r: 3.5 }}
                      connectNulls
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="bg-[#f8fbff] border border-dashed border-[#c6d4e7] rounded-lg py-6 px-4 text-center text-xs text-[#495d77]">
                Enter at least one hourly interval below (AHT, FCR %, or Leads) to plot the live
                8:00 PM – 4:00 AM Hourly Trend chart.
              </div>
            )}
          </div>

          {/* 2. Hourly Interval Entry Table */}
          <div className="overflow-x-auto border border-[#d5deeb] rounded-xl bg-white">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-[#f1f5fb] border-b border-[#d5deeb] text-[11px] font-bold uppercase tracking-[0.04em] text-[#495d77]">
                  <th className="py-2.5 px-3 whitespace-nowrap">Hour</th>
                  <th className="py-2.5 px-2 w-24">AHT (s)</th>
                  <th className="py-2.5 px-2 w-24">FCR %</th>
                  <th className="py-2.5 px-2 w-24">CSAT</th>
                  <th className="py-2.5 px-2 w-28">Sales ($)</th>
                  <th className="py-2.5 px-2 w-20">Leads</th>
                  <th className="py-2.5 px-2">Callout / Action Taken</th>
                  <th className="py-2.5 px-3 text-center w-16">Sent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5ecf5]">
                {SHIFT_HOURS.map(hr => {
                  const row = currentDay.hourly[hr];
                  return (
                    <tr
                      key={hr}
                      className={row.sent ? 'bg-[#eefaf3]/50' : 'hover:bg-[#f8fbff]'}
                    >
                      <td className="py-2 px-3 font-bold text-[#142541] whitespace-nowrap tabular-nums">
                        {hr}
                      </td>
                      <td className="py-1.5 px-2">
                        <input
                          type="text"
                          value={row.aht}
                          onChange={e =>
                            updateDay(prev => ({
                              ...prev,
                              hourly: {
                                ...prev.hourly,
                                [hr]: { ...prev.hourly[hr], aht: e.target.value }
                              }
                            }))
                          }
                          placeholder="940"
                          className="w-full rounded border border-[#d5deeb] px-2 py-1.5 text-xs tabular-nums"
                        />
                      </td>
                      <td className="py-1.5 px-2">
                        <input
                          type="text"
                          value={row.fcr}
                          onChange={e =>
                            updateDay(prev => ({
                              ...prev,
                              hourly: {
                                ...prev.hourly,
                                [hr]: { ...prev.hourly[hr], fcr: e.target.value }
                              }
                            }))
                          }
                          placeholder="85%"
                          className="w-full rounded border border-[#d5deeb] px-2 py-1.5 text-xs tabular-nums"
                        />
                      </td>
                      <td className="py-1.5 px-2">
                        <input
                          type="text"
                          value={row.csat}
                          onChange={e =>
                            updateDay(prev => ({
                              ...prev,
                              hourly: {
                                ...prev.hourly,
                                [hr]: { ...prev.hourly[hr], csat: e.target.value }
                              }
                            }))
                          }
                          placeholder="4.95"
                          className="w-full rounded border border-[#d5deeb] px-2 py-1.5 text-xs tabular-nums"
                        />
                      </td>
                      <td className="py-1.5 px-2">
                        <input
                          type="text"
                          value={row.sales}
                          onChange={e =>
                            updateDay(prev => ({
                              ...prev,
                              hourly: {
                                ...prev.hourly,
                                [hr]: { ...prev.hourly[hr], sales: e.target.value }
                              }
                            }))
                          }
                          placeholder="$450"
                          className="w-full rounded border border-[#d5deeb] px-2 py-1.5 text-xs tabular-nums"
                        />
                      </td>
                      <td className="py-1.5 px-2">
                        <input
                          type="text"
                          value={row.leads}
                          onChange={e =>
                            updateDay(prev => ({
                              ...prev,
                              hourly: {
                                ...prev.hourly,
                                [hr]: { ...prev.hourly[hr], leads: e.target.value }
                              }
                            }))
                          }
                          placeholder="4"
                          className="w-full rounded border border-[#d5deeb] px-2 py-1.5 text-xs tabular-nums"
                        />
                      </td>
                      <td className="py-1.5 px-2">
                        <input
                          type="text"
                          value={row.callout}
                          onChange={e =>
                            updateDay(prev => ({
                              ...prev,
                              hourly: {
                                ...prev.hourly,
                                [hr]: { ...prev.hourly[hr], callout: e.target.value }
                              }
                            }))
                          }
                          placeholder="Outlier coaching, long-call assist, sales push…"
                          className="w-full rounded border border-[#d5deeb] px-2 py-1.5 text-xs"
                        />
                      </td>
                      <td className="py-1.5 px-3 text-center">
                        <input
                          type="checkbox"
                          aria-label={`Mark ${hr} report sent`}
                          checked={row.sent}
                          onChange={e =>
                            updateDay(prev => ({
                              ...prev,
                              hourly: {
                                ...prev.hourly,
                                [hr]: { ...prev.hourly[hr], sent: e.target.checked }
                              }
                            }))
                          }
                          className="w-4 h-4 accent-[#137333] cursor-pointer"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-[#f1f5fb] border-t-2 border-[#d5deeb] font-bold text-[#142541] tabular-nums">
                  <td className="py-2.5 px-3">Shift Summary</td>
                  <td className="py-2.5 px-2">
                    {hourlySummary.avgAht !== null ? `${hourlySummary.avgAht}s` : '—'}
                  </td>
                  <td className="py-2.5 px-2">
                    {hourlySummary.avgFcr !== null ? `${hourlySummary.avgFcr}%` : '—'}
                  </td>
                  <td className="py-2.5 px-2">
                    {hourlySummary.avgCsat !== null ? hourlySummary.avgCsat.toFixed(2) : '—'}
                  </td>
                  <td className="py-2.5 px-2">${hourlySummary.totalSales.toLocaleString()}</td>
                  <td className="py-2.5 px-2">{hourlySummary.totalLeads}</td>
                  <td className="py-2.5 px-2 text-[#495d77] font-normal">
                    Average / Total across logged shift hours
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    {shiftMetrics.sentHours}/{SHIFT_HOURS.length}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* 3. Uploaded Today's Live Performance Table */}
          {currentDay.hourlyPerfRows && currentDay.hourlyPerfRows.length > 0 && (
            <div className="bg-white border border-[#d5deeb] rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-[#eefaf3] border-b border-[#b9e6cb] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h5 className="text-xs font-extrabold uppercase tracking-[0.06em] text-[#137333]">
                    Uploaded Today&apos;s Live Performance — {currentDay.hourlyPerfFileName}
                  </h5>
                  <p className="text-[11px] text-[#137333]/85">
                    {currentDay.hourlyPerfRows.length} agent rows blended directly into the MTD
                    Forecast &amp; Surveys Needed table below.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateDay(prev => ({
                      ...prev,
                      hourlyPerfFileName: undefined,
                      hourlyPerfRows: undefined
                    }))
                  }
                  className="text-xs font-semibold text-[#9b2c2c] hover:underline cursor-pointer bg-transparent border-0"
                >
                  Clear Uploaded File
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-[#f1f5fb] border-b border-[#d5deeb] text-[11px] font-bold uppercase tracking-[0.04em] text-[#495d77]">
                      <th className="py-2 px-3">Agent</th>
                      <th className="py-2 px-2 text-right">Calls</th>
                      <th className="py-2 px-2 text-right">Leads</th>
                      <th className="py-2 px-2 text-right">Sales</th>
                      <th className="py-2 px-2 text-right">Take Rate</th>
                      <th className="py-2 px-2 text-right">Surveys</th>
                      <th className="py-2 px-2 text-right">CSAT</th>
                      <th className="py-2 px-2 text-right">FCR %</th>
                      <th className="py-2 px-2 text-right">Agent Res %</th>
                      <th className="py-2 px-2.5 text-right">AHT</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e5ecf5] tabular-nums">
                    {currentDay.hourlyPerfRows.map(r => (
                      <tr key={r.agentName} className="hover:bg-[#f8fbff]">
                        <td className="py-2 px-3 font-semibold text-[#17243a]">{r.agentName}</td>
                        <td className="py-2 px-2 text-right">{r.calls}</td>
                        <td className="py-2 px-2 text-right font-bold text-[#204f9e]">{r.leads}</td>
                        <td className="py-2 px-2 text-right">${Math.round(r.sales).toLocaleString()}</td>
                        <td className="py-2 px-2 text-right">
                          {r.takeRatePct !== null ? `${r.takeRatePct.toFixed(1)}%` : '—'}
                        </td>
                        <td className="py-2 px-2 text-right">{r.surveys}</td>
                        <td className="py-2 px-2 text-right font-bold">
                          {r.csat !== null ? r.csat.toFixed(2) : '—'}
                        </td>
                        <td className="py-2 px-2 text-right">
                          {r.fcrPct !== null ? `${r.fcrPct.toFixed(1)}%` : '—'}
                        </td>
                        <td className="py-2 px-2 text-right">
                          {r.agentResPct !== null ? `${r.agentResPct.toFixed(1)}%` : '—'}
                        </td>
                        <td className="py-2 px-2.5 text-right">{formatAhtSec(r.ahtSec)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 4. Take Rate Outliers Strip */}
          <div className="bg-[#fff5f5] border border-[#f5c2c7] rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#b91c1c]" />
                <h5 className="text-xs font-extrabold uppercase tracking-[0.06em] text-[#9b2c2c]">
                  Take Rate Outliers (Lowest Take Rate % vs Tenure Qualifier)
                </h5>
              </div>
              <span className="text-[11px] font-semibold text-[#9b2c2c]">
                Qualifiers: Tenured ≥ 36% · NH 31–90 ≥ 29% · NH 0–30 ≥ 25%
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {forecastData.takeRateOutliers.map(r => (
                <div
                  key={`tr-${r.agentName}`}
                  className={`rounded-lg border p-3 bg-white ${
                    r.isTakeRateOutlier ? 'border-[#f5c2c7]' : 'border-[#b9e6cb]'
                  }`}
                >
                  <p className="text-xs font-extrabold text-[#142541] truncate">{r.agentName}</p>
                  <p className="text-[10px] text-[#64748b]">{r.tenureLabel}</p>
                  <div className="mt-2 flex items-baseline justify-between">
                    <span
                      className={`text-lg font-extrabold tabular-nums ${
                        r.isTakeRateOutlier ? 'text-[#b91c1c]' : 'text-[#137333]'
                      }`}
                    >
                      {r.currentTakeRatePct.toFixed(1)}%
                    </span>
                    <span className="text-[11px] font-semibold text-[#495d77] tabular-nums">
                      Target {r.takeRateTarget}%
                    </span>
                  </div>
                  <p className="text-[11px] mt-1 font-semibold tabular-nums text-[#9b2c2c]">
                    {r.isTakeRateOutlier
                      ? `Gap ${r.takeRateGapPct.toFixed(1)}% · Needs +${r.surveysNeededForTakeRate} surveys`
                      : `Qualifying (+${r.takeRateGapPct.toFixed(1)}%)`}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* 5. MTD Forecasted Score & Surveys Needed Simulator Table */}
          <div className="bg-white border border-[#d5deeb] rounded-xl overflow-hidden">
            <div className="px-4 py-3 bg-[#f1f5fb] border-b border-[#d5deeb] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h5 className="text-sm font-extrabold text-[#142541]">
                  Forecasted Score &amp; Exact Surveys Needed (CSAT, Agent Res &amp; Take Rate)
                </h5>
                <p className="text-xs text-[#495d77]">
                  Enter planned new 5★ / Q1 Resolved surveys per agent to simulate their updated
                  MTD score and see exact surveys needed to hit each qualifier.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label
                  htmlFor="forecast-phase-in"
                  className="text-[11px] font-bold uppercase tracking-[0.05em] text-[#495d77]"
                >
                  Agent Res Target:
                </label>
                <select
                  id="forecast-phase-in"
                  value={forecastPhaseIn}
                  onChange={e => setForecastPhaseIn(e.target.value as AgentResPhaseIn)}
                  className="rounded-lg border border-[#d5deeb] bg-white px-2.5 py-1.5 text-xs font-bold text-[#142541]"
                >
                  {AGENT_RES_PHASE_IN_OPTIONS.map(opt => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-[#f8fbff] border-b border-[#d5deeb] text-[10px] font-bold uppercase tracking-[0.04em] text-[#495d77]">
                    <th className="py-2.5 px-3">Agent</th>
                    <th className="py-2.5 px-2 text-right">Calls / Surv</th>
                    <th className="py-2.5 px-2 text-right">Cur CSAT</th>
                    <th className="py-2.5 px-2 text-right">Surv Needed (CSAT)</th>
                    <th className="py-2.5 px-2 text-right">Cur Res %</th>
                    <th className="py-2.5 px-2 text-right">Surv Needed (Res)</th>
                    <th className="py-2.5 px-2 text-right">Cur Take Rate</th>
                    <th className="py-2.5 px-2 text-right">Surv Needed (TR)</th>
                    <th className="py-2.5 px-2 text-center w-24">+Planned 5★/Q1</th>
                    <th className="py-2.5 px-2 text-right">Forecast CSAT</th>
                    <th className="py-2.5 px-2.5 text-right">Forecast Res %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e5ecf5] tabular-nums">
                  {forecastData.rows.map(r => {
                    const key = getCanonicalAgentKey(r.agentName);
                    const csatPass = r.currentCsat >= r.csatTarget;
                    const resPass = r.currentAgentResPct >= r.resTarget;
                    const forecastCsatPass = r.forecastCsat >= r.csatTarget;
                    const forecastResPass = r.forecastAgentResPct >= r.resTarget;

                    return (
                      <tr key={r.agentName} className="hover:bg-[#f8fbff]">
                        <td className="py-2 px-3 whitespace-nowrap">
                          <p className="font-bold text-[#142541]">{r.agentName}</p>
                          <p className="text-[10px] text-[#64748b]">{r.tenureLabel}</p>
                        </td>
                        <td className="py-2 px-2 text-right text-[#495d77] whitespace-nowrap">
                          {r.callsAnswered} / {r.currentSurveys}
                        </td>
                        <td
                          className={`py-2 px-2 text-right font-bold ${
                            csatPass ? 'text-[#137333]' : 'text-[#b91c1c]'
                          }`}
                        >
                          {r.currentCsat.toFixed(2)}
                          <span className="block text-[10px] font-normal text-[#64748b]">
                            ≥{r.csatTarget.toFixed(2)}
                          </span>
                        </td>
                        <td className="py-2 px-2 text-right font-extrabold">
                          {r.surveysNeededForCsat > 0 ? (
                            <span className="px-2 py-0.5 rounded bg-[#fff5f5] border border-[#f5c2c7] text-[#b91c1c]">
                              +{r.surveysNeededForCsat}
                            </span>
                          ) : (
                            <span className="text-[#137333]">On Track</span>
                          )}
                        </td>
                        <td
                          className={`py-2 px-2 text-right font-bold ${
                            resPass ? 'text-[#137333]' : 'text-[#b91c1c]'
                          }`}
                        >
                          {r.currentAgentResPct.toFixed(1)}%
                          <span className="block text-[10px] font-normal text-[#64748b]">
                            ≥{r.resTarget}%
                          </span>
                        </td>
                        <td className="py-2 px-2 text-right font-extrabold">
                          {r.surveysNeededForRes > 0 ? (
                            <span className="px-2 py-0.5 rounded bg-[#fff5f5] border border-[#f5c2c7] text-[#b91c1c]">
                              +{r.surveysNeededForRes}
                            </span>
                          ) : (
                            <span className="text-[#137333]">On Track</span>
                          )}
                        </td>
                        <td
                          className={`py-2 px-2 text-right font-bold ${
                            r.isTakeRateOutlier ? 'text-[#b91c1c]' : 'text-[#137333]'
                          }`}
                        >
                          {r.currentTakeRatePct.toFixed(1)}%
                          <span className="block text-[10px] font-normal text-[#64748b]">
                            ≥{r.takeRateTarget}%
                          </span>
                        </td>
                        <td className="py-2 px-2 text-right font-extrabold">
                          {r.surveysNeededForTakeRate > 0 ? (
                            <span className="px-2 py-0.5 rounded bg-[#fffbeb] border border-[#fde68a] text-[#92400e]">
                              +{r.surveysNeededForTakeRate}
                            </span>
                          ) : (
                            <span className="text-[#137333]">Pass</span>
                          )}
                        </td>
                        <td className="py-1.5 px-2 text-center">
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
                            className="w-16 text-center rounded border border-[#204f9e]/40 bg-[#f8fbff] px-1.5 py-1 text-xs font-bold text-[#142541]"
                          />
                        </td>
                        <td
                          className={`py-2 px-2 text-right font-extrabold ${
                            forecastCsatPass ? 'text-[#137333]' : 'text-[#204f9e]'
                          }`}
                        >
                          {r.forecastCsat.toFixed(2)}
                        </td>
                        <td
                          className={`py-2 px-2.5 text-right font-extrabold ${
                            forecastResPass ? 'text-[#137333]' : 'text-[#204f9e]'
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
          </div>
        </div>
      )}

      {/* ==================== TAB 5: LEAD COUNTS ==================== */}
      {activeTab === 'leads' && (
        <div className="space-y-4">
          <div className="bg-[#f1f5fb] border border-[#d5deeb] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-base font-bold text-[#17243a]">
                Daily Lead Counts &amp; Sales Pacing — {formatReadableDate(selectedDate)}
              </h4>
              <p className="text-xs text-[#495d77] mt-0.5">
                {currentDay.leadsUploadFileName
                  ? `Active Leads File: ${currentDay.leadsUploadFileName} (${currentDay.leadCases?.length || 0} clickable records). Click any Case badge to inspect Pega Case / Interaction IDs.`
                  : 'Upload a Leads CSV/Excel file to auto-fill daily lead counts & inspect Case/Interaction IDs, or log manually.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={leadsFileInputRef}
                type="file"
                accept=".csv,.tsv,.txt,.xlsx,.xls"
                className="hidden"
                onChange={e => {
                  const file = e.target.files?.[0];
                  if (file) {
                    void handleUploadLeadsFile(file);
                    e.target.value = '';
                  }
                }}
              />
              <button
                type="button"
                onClick={() => leadsFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#142541] text-white hover:bg-[#204f9e] cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Upload Leads CSV / Excel</span>
              </button>
              {currentDay.leadCases && currentDay.leadCases.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    openDrilldown(
                      'All Uploaded Lead Cases',
                      `${currentDay.leadsUploadFileName || 'Leads Upload'} · ${currentDay.leadCases?.length || 0} records`,
                      currentDay.leadCases || []
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-white border border-[#204f9e] text-[#204f9e] hover:bg-[#ebf2fd] cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>View All {currentDay.leadCases.length} Lead IDs</span>
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    'leads',
                    formatLeadCountsText(selectedDate, currentDay),
                    'Copied daily lead counts & sales callout.'
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#204f9e] text-white hover:bg-[#173f83] cursor-pointer"
              >
                {copiedId === 'leads' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>
                  {copiedId === 'leads' ? 'Lead Callout Copied' : 'Copy Lead Count Callout'}
                </span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-[#d5deeb] rounded-xl bg-white">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-[#f1f5fb] border-b border-[#d5deeb] text-[11px] font-bold uppercase tracking-[0.04em] text-[#495d77]">
                  <th className="py-2.5 px-3">Agent</th>
                  <th className="py-2.5 px-2">Status</th>
                  <th className="py-2.5 px-2 w-20">Calls</th>
                  <th className="py-2.5 px-2 w-24">Leads Today</th>
                  <th className="py-2.5 px-2 w-20">Target</th>
                  <th className="py-2.5 px-2 w-24">ACQ ($)</th>
                  <th className="py-2.5 px-2 w-24">REN ($)</th>
                  <th className="py-2.5 px-2 text-center">Lead Cases</th>
                  <th className="py-2.5 px-2 text-right whitespace-nowrap">MTD Ref</th>
                  <th className="py-2.5 px-2">Offer / Pitch Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5ecf5]">
                {SME_TEAM_ROSTER.map(agent => {
                  const row = currentDay.leadCounts[agent.id];
                  const att = currentDay.attendance[agent.id];
                  const mtd = mtdAgentMap.get(getCanonicalAgentKey(agent.name));
                  const agentLeadCases = leadCasesByAgent.get(getCanonicalAgentKey(agent.name)) || [];
                  const leadsNum = parseNumericValue(row.leads) || 0;
                  const targetNum = parseNumericValue(row.target) || 0;
                  const hitTarget = targetNum > 0 && leadsNum >= targetNum;

                  return (
                    <tr
                      key={agent.id}
                      className={hitTarget ? 'bg-[#eefaf3]/60' : 'hover:bg-[#f8fbff]'}
                    >
                      <td className="py-2 px-3 font-semibold text-[#17243a] whitespace-nowrap">
                        {agent.name}
                        {hitTarget && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#137333] inline ml-1.5" />
                        )}
                      </td>
                      <td className="py-2 px-2 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded border text-[10px] font-bold ${getAttendanceBadgeClass(
                            att.status
                          )}`}
                        >
                          {att.status}
                        </span>
                      </td>
                      <td className="py-1.5 px-2">
                        <input
                          type="text"
                          value={row.calls}
                          onChange={e =>
                            updateDay(prev => ({
                              ...prev,
                              leadCounts: {
                                ...prev.leadCounts,
                                [agent.id]: { ...prev.leadCounts[agent.id], calls: e.target.value }
                              }
                            }))
                          }
                          placeholder="0"
                          className="w-full rounded border border-[#d5deeb] px-2 py-1.5 text-xs tabular-nums"
                        />
                      </td>
                      <td className="py-1.5 px-2">
                        <input
                          type="text"
                          value={row.leads}
                          onChange={e =>
                            updateDay(prev => ({
                              ...prev,
                              leadCounts: {
                                ...prev.leadCounts,
                                [agent.id]: { ...prev.leadCounts[agent.id], leads: e.target.value }
                              }
                            }))
                          }
                          placeholder="0"
                          className="w-full rounded border border-[#d5deeb] px-2 py-1.5 text-xs font-bold tabular-nums"
                        />
                      </td>
                      <td className="py-1.5 px-2">
                        <input
                          type="text"
                          value={row.target}
                          onChange={e =>
                            updateDay(prev => ({
                              ...prev,
                              leadCounts: {
                                ...prev.leadCounts,
                                [agent.id]: { ...prev.leadCounts[agent.id], target: e.target.value }
                              }
                            }))
                          }
                          placeholder="3"
                          className="w-full rounded border border-[#d5deeb] px-2 py-1.5 text-xs tabular-nums text-[#495d77]"
                        />
                      </td>
                      <td className="py-1.5 px-2">
                        <input
                          type="text"
                          value={row.acqSales}
                          onChange={e =>
                            updateDay(prev => ({
                              ...prev,
                              leadCounts: {
                                ...prev.leadCounts,
                                [agent.id]: {
                                  ...prev.leadCounts[agent.id],
                                  acqSales: e.target.value
                                }
                              }
                            }))
                          }
                          placeholder="0"
                          className="w-full rounded border border-[#d5deeb] px-2 py-1.5 text-xs tabular-nums"
                        />
                      </td>
                      <td className="py-1.5 px-2">
                        <input
                          type="text"
                          value={row.renSales}
                          onChange={e =>
                            updateDay(prev => ({
                              ...prev,
                              leadCounts: {
                                ...prev.leadCounts,
                                [agent.id]: {
                                  ...prev.leadCounts[agent.id],
                                  renSales: e.target.value
                                }
                              }
                            }))
                          }
                          placeholder="0"
                          className="w-full rounded border border-[#d5deeb] px-2 py-1.5 text-xs tabular-nums"
                        />
                      </td>
                      <td className="py-1.5 px-2 text-center whitespace-nowrap">
                        {agentLeadCases.length > 0 ? (
                          <button
                            type="button"
                            onClick={() =>
                              openDrilldown(
                                `${agent.name} — Lead Cases`,
                                `${agentLeadCases.length} uploaded lead records`,
                                agentLeadCases
                              )
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#ebf2fd] border border-[#bfdbfe] text-[#204f9e] font-bold text-[11px] hover:bg-[#dbeafe] cursor-pointer"
                          >
                            <span>{agentLeadCases.length} IDs</span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        ) : (
                          <span className="text-[#94a3b8]">—</span>
                        )}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-[#495d77] whitespace-nowrap">
                        {mtd ? (
                          <span>
                            {mtd.leads}L · ${Math.round(mtd.salesAcq + mtd.salesRen).toLocaleString()}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-1.5 px-2">
                        <input
                          type="text"
                          value={row.notes}
                          onChange={e =>
                            updateDay(prev => ({
                              ...prev,
                              leadCounts: {
                                ...prev.leadCounts,
                                [agent.id]: { ...prev.leadCounts[agent.id], notes: e.target.value }
                              }
                            }))
                          }
                          placeholder="Pro Services lead, Web Design pitch…"
                          className="w-full rounded border border-[#d5deeb] px-2 py-1.5 text-xs"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== TAB 6: CALL CATEGORIES (CLICKABLE CASE/INTERACTION IDS) ==================== */}
      {activeTab === 'categories' && (
        <div className="space-y-4">
          <div className="bg-[#f1f5fb] border border-[#d5deeb] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-base font-bold text-[#17243a]">
                Call Categories &amp; Top 3 Outliers (Click Any Item for Case / Interaction IDs)
              </h4>
              <p className="text-xs text-[#495d77] mt-0.5">
                {effectiveCatSourceName
                  ? `Active source: ${effectiveCatSourceName} (${categoryAnalysis?.matchedRows.toLocaleString() || 0} matching rows)`
                  : 'Upload a Call Category Performance CSV/Excel file to identify top AHT, CSAT, and FCR outliers.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={catFileInputRef}
                type="file"
                accept=".csv,.tsv,.txt,.xlsx,.xls"
                className="hidden"
                onChange={e => {
                  if (e.target.files) {
                    void onUploadReportFile(e.target.files, 'call_categories');
                    e.target.value = '';
                  }
                }}
              />
              <button
                type="button"
                onClick={() => catFileInputRef.current?.click()}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#204f9e] text-white hover:bg-[#173f83] cursor-pointer"
              >
                Upload Call Categories CSV
              </button>
              {categoryAnalysis && (
                <button
                  type="button"
                  onClick={() => {
                    const text = [
                      `BENGALS CALL CATEGORY OUTLIERS (${effectiveCatSourceName})`,
                      'TOP 3 HIGHEST AHT:',
                      ...categoryAnalysis.topAhtOutliers.map(
                        (r, i) =>
                          `${i + 1}. ${r.category}${r.subcategory ? ` / ${r.subcategory}` : ''} — ${formatAhtSec(
                            r.avgAhtSec
                          )} (${r.volume} calls)`
                      ),
                      '',
                      'TOP 3 LOWEST CSAT:',
                      ...categoryAnalysis.topCsatOutliers.map(
                        (r, i) =>
                          `${i + 1}. ${r.category}${r.subcategory ? ` / ${r.subcategory}` : ''} — CSAT ${
                            r.avgCsat?.toFixed(2) ?? '—'
                          } (${r.volume} calls)`
                      ),
                      '',
                      'TOP 3 LOWEST FCR:',
                      ...categoryAnalysis.topFcrOutliers.map(
                        (r, i) =>
                          `${i + 1}. ${r.category}${r.subcategory ? ` / ${r.subcategory}` : ''} — FCR ${
                            r.fcrPct?.toFixed(1) ?? '—'
                          }% (${r.volume} calls)`
                      )
                    ].join('\n');
                    void handleCopy('cat', text, 'Copied Call Category outlier summary.');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-white border border-[#d5deeb] text-[#17243a] hover:bg-[#eef2f7] cursor-pointer"
                >
                  {copiedId === 'cat' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>Copy Outliers</span>
                </button>
              )}
            </div>
          </div>

          {loadingBuiltinCat ? (
            <div className="bg-white border border-[#d5deeb] rounded-xl p-8 text-center text-sm text-[#495d77]">
              Loading Call Category Performance data…
            </div>
          ) : !categoryAnalysis ? (
            <div className="bg-white border border-dashed border-[#c6d4e7] rounded-xl p-8 text-center text-sm text-[#495d77]">
              Upload a Call Categories CSV/Excel file above to inspect category drivers and top 3
              AHT, CSAT, and FCR outliers.
            </div>
          ) : (
            <>
              {/* Filters */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <select
                  value={catDate}
                  onChange={e => setCatDate(e.target.value)}
                  className="rounded-lg border border-[#d5deeb] bg-white px-3 py-2 text-xs font-semibold text-[#17243a]"
                >
                  <option value="ALL">All Dates ({categoryAnalysis.availableDates.length})</option>
                  {categoryAnalysis.availableDates.map(d => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <select
                  value={catAgent}
                  onChange={e => setCatAgent(e.target.value)}
                  className="rounded-lg border border-[#d5deeb] bg-white px-3 py-2 text-xs font-semibold text-[#17243a]"
                >
                  <option value="ALL">All Agents ({categoryAnalysis.availableAgents.length})</option>
                  {categoryAnalysis.availableAgents.map(a => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
                <select
                  value={catQueue}
                  onChange={e => setCatQueue(e.target.value)}
                  className="rounded-lg border border-[#d5deeb] bg-white px-3 py-2 text-xs font-semibold text-[#17243a]"
                >
                  <option value="ALL">All Queues ({categoryAnalysis.availableQueues.length})</option>
                  {categoryAnalysis.availableQueues.map(q => (
                    <option key={q} value={q}>
                      {q}
                    </option>
                  ))}
                </select>
                <input
                  type="search"
                  value={catSearch}
                  onChange={e => setCatSearch(e.target.value)}
                  placeholder="Search category / driver / Case ID…"
                  className="rounded-lg border border-[#d5deeb] bg-white px-3 py-2 text-xs text-[#17243a]"
                />
              </div>

              {/* Top 3 Clickable Outlier Cards */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                <div className="bg-[#fff5f5] border border-[#f5c2c7] rounded-xl p-4 space-y-2">
                  <h5 className="text-xs font-extrabold uppercase tracking-[0.06em] text-[#9b2c2c]">
                    Top 3 AHT Outliers (Click for Case IDs)
                  </h5>
                  {categoryAnalysis.topAhtOutliers.length === 0 ? (
                    <p className="text-xs text-[#495d77]">No AHT column detected in file.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {categoryAnalysis.topAhtOutliers.map((r, i) => (
                        <button
                          key={`aht-${r.category}-${r.subcategory}`}
                          type="button"
                          onClick={() =>
                            openDrilldown(
                              `AHT Outlier #${i + 1}: ${r.category}${r.subcategory ? ` · ${r.subcategory}` : ''}`,
                              `Avg AHT ${formatAhtSec(r.avgAhtSec)} · ${r.cases.length} cases`,
                              r.cases
                            )
                          }
                          className="w-full text-left bg-white hover:bg-[#fef2f2] border border-[#f5c2c7]/80 rounded-lg px-2.5 py-2 text-xs text-[#17243a] flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <span className="truncate">
                            <strong>{i + 1}. {r.category}</strong>
                            {r.subcategory ? ` · ${r.subcategory}` : ''}
                          </span>
                          <span className="font-extrabold text-[#b91c1c] tabular-nums whitespace-nowrap inline-flex items-center gap-1">
                            {formatAhtSec(r.avgAhtSec)}
                            <ExternalLink className="w-3 h-3" />
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-[#fff5f5] border border-[#f5c2c7] rounded-xl p-4 space-y-2">
                  <h5 className="text-xs font-extrabold uppercase tracking-[0.06em] text-[#9b2c2c]">
                    Top 3 CSAT Outliers (Click for Case IDs)
                  </h5>
                  {categoryAnalysis.topCsatOutliers.length === 0 ? (
                    <p className="text-xs text-[#495d77]">No CSAT column detected in file.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {categoryAnalysis.topCsatOutliers.map((r, i) => (
                        <button
                          key={`csat-${r.category}-${r.subcategory}`}
                          type="button"
                          onClick={() =>
                            openDrilldown(
                              `CSAT Outlier #${i + 1}: ${r.category}${r.subcategory ? ` · ${r.subcategory}` : ''}`,
                              `Avg CSAT ${r.avgCsat?.toFixed(2) ?? '—'} · ${r.cases.length} cases`,
                              r.cases
                            )
                          }
                          className="w-full text-left bg-white hover:bg-[#fef2f2] border border-[#f5c2c7]/80 rounded-lg px-2.5 py-2 text-xs text-[#17243a] flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <span className="truncate">
                            <strong>{i + 1}. {r.category}</strong>
                            {r.subcategory ? ` · ${r.subcategory}` : ''}
                          </span>
                          <span className="font-extrabold text-[#b91c1c] tabular-nums whitespace-nowrap inline-flex items-center gap-1">
                            {r.avgCsat?.toFixed(2)} ({r.volume})
                            <ExternalLink className="w-3 h-3" />
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-[#fff5f5] border border-[#f5c2c7] rounded-xl p-4 space-y-2">
                  <h5 className="text-xs font-extrabold uppercase tracking-[0.06em] text-[#9b2c2c]">
                    Top 3 FCR Outliers (Click for Case IDs)
                  </h5>
                  {categoryAnalysis.topFcrOutliers.length === 0 ? (
                    <p className="text-xs text-[#495d77]">No FCR column detected in file.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {categoryAnalysis.topFcrOutliers.map((r, i) => (
                        <button
                          key={`fcr-${r.category}-${r.subcategory}`}
                          type="button"
                          onClick={() =>
                            openDrilldown(
                              `FCR Outlier #${i + 1}: ${r.category}${r.subcategory ? ` · ${r.subcategory}` : ''}`,
                              `FCR ${r.fcrPct?.toFixed(1) ?? '—'}% · ${r.cases.length} cases`,
                              r.cases
                            )
                          }
                          className="w-full text-left bg-white hover:bg-[#fef2f2] border border-[#f5c2c7]/80 rounded-lg px-2.5 py-2 text-xs text-[#17243a] flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <span className="truncate">
                            <strong>{i + 1}. {r.category}</strong>
                            {r.subcategory ? ` · ${r.subcategory}` : ''}
                          </span>
                          <span className="font-extrabold text-[#b91c1c] tabular-nums whitespace-nowrap inline-flex items-center gap-1">
                            {r.fcrPct?.toFixed(1)}% ({r.volume})
                            <ExternalLink className="w-3 h-3" />
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Clickable Category Table */}
              <div className="overflow-x-auto max-h-[420px] border border-[#d5deeb] rounded-xl bg-white">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="sticky top-0 bg-[#f1f5fb] border-b border-[#d5deeb]">
                    <tr className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#495d77]">
                      <th className="py-2.5 px-3">Category</th>
                      <th className="py-2.5 px-3">Subcategory</th>
                      <th className="py-2.5 px-2.5 text-right">Volume</th>
                      <th className="py-2.5 px-2.5 text-right">Avg AHT</th>
                      <th className="py-2.5 px-2.5 text-right">CSAT</th>
                      <th className="py-2.5 px-2.5 text-right">FCR %</th>
                      <th className="py-2.5 px-3">Top Affected Agents</th>
                      <th className="py-2.5 px-3 text-center">Cases</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e5ecf5]">
                    {categoryAnalysis.rows.slice(0, 80).map(r => (
                      <tr
                        key={`${r.category}-${r.subcategory}`}
                        onClick={() =>
                          openDrilldown(
                            `${r.category}${r.subcategory ? ` · ${r.subcategory}` : ''}`,
                            `${r.cases.length} cases · Avg AHT ${formatAhtSec(r.avgAhtSec)} · CSAT ${
                              r.avgCsat !== null ? r.avgCsat.toFixed(2) : '—'
                            }`,
                            r.cases
                          )
                        }
                        className="hover:bg-[#ebf2fd]/60 cursor-pointer transition-colors"
                      >
                        <td className="py-2 px-3 font-semibold text-[#17243a]">{r.category}</td>
                        <td className="py-2 px-3 text-[#495d77]">{r.subcategory || '—'}</td>
                        <td className="py-2 px-2.5 text-right tabular-nums font-bold text-[#17243a]">
                          {r.volume.toLocaleString()}
                        </td>
                        <td className="py-2 px-2.5 text-right tabular-nums text-[#17243a]">
                          {formatAhtSec(r.avgAhtSec)}
                        </td>
                        <td className="py-2 px-2.5 text-right tabular-nums font-semibold text-[#17243a]">
                          {r.avgCsat !== null ? r.avgCsat.toFixed(2) : '—'}
                        </td>
                        <td className="py-2 px-2.5 text-right tabular-nums font-semibold text-[#204f9e]">
                          {r.fcrPct !== null ? `${r.fcrPct.toFixed(1)}%` : '—'}
                        </td>
                        <td className="py-2 px-3 text-[#495d77]">
                          {r.topAgents.map(a => `${a.name} (${a.count})`).join(', ') || '—'}
                        </td>
                        <td className="py-2 px-3 text-center whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#ebf2fd] border border-[#bfdbfe] text-[#204f9e] font-bold text-[11px]">
                            <span>{r.cases.length} IDs</span>
                            <ExternalLink className="w-3 h-3" />
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* ==================== TAB 7: TRANSFERS & TRANSFER OUTLIERS (CLICKABLE CASE/INTERACTION IDS) ==================== */}
      {activeTab === 'transfers' && (
        <div className="space-y-4">
          <div className="bg-[#f1f5fb] border border-[#d5deeb] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-base font-bold text-[#17243a]">
                Transfer Performance &amp; Top 3 Transfer Outliers (Click Any Row for Case / Interaction IDs)
              </h4>
              <p className="text-xs text-[#495d77] mt-0.5">
                {activeTransferFile
                  ? `Active source: ${activeTransferFile.fileName} (${transferAnalysis?.matchedRows.toLocaleString() || 0} matching rows)`
                  : 'Upload a Transfer Raw CSV/Excel file to identify Transfer Outliers and separate Survey Flow, Destination Queues, and Blank destinations.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={transferFileInputRef}
                type="file"
                accept=".csv,.tsv,.txt,.xlsx,.xls"
                className="hidden"
                onChange={e => {
                  if (e.target.files) {
                    void onUploadReportFile(e.target.files, 'transfer_raw');
                    e.target.value = '';
                  }
                }}
              />
              <button
                type="button"
                onClick={() => transferFileInputRef.current?.click()}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#204f9e] text-white hover:bg-[#173f83] cursor-pointer"
              >
                Upload Transfer Raw CSV
              </button>
              {transferAnalysis && (
                <button
                  type="button"
                  onClick={() => {
                    const text = [
                      `BENGALS TRANSFER OUTLIERS SUMMARY (${activeTransferFile?.fileName})`,
                      `Total Matching Transfers: ${transferAnalysis.matchedRows}`,
                      `- Survey Flow: ${transferAnalysis.surveyFlowCount}`,
                      `- Destination Queues: ${transferAnalysis.queueTransferCount}`,
                      `- Blank / Unmapped: ${transferAnalysis.blankCount}`,
                      '',
                      'TOP 3 QUEUE-TRANSFER AGENTS:',
                      ...transferAnalysis.topQueueTransferAgents.map(
                        (a, i) =>
                          `${i + 1}. ${a.agentName}: ${a.queueTransferCount} queue transfers (${a.nonSurveyPct}% non-survey)`
                      ),
                      '',
                      'TOP 3 DESTINATION QUEUES:',
                      ...transferAnalysis.topQueueDestinations.map(
                        (d, i) => `${i + 1}. ${d.destination}: ${d.count} (${d.pct}%)`
                      )
                    ].join('\n');
                    void handleCopy('transfer', text, 'Copied transfer outlier summary.');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-white border border-[#d5deeb] text-[#17243a] hover:bg-[#eef2f7] cursor-pointer"
                >
                  {copiedId === 'transfer' ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>Copy Summary</span>
                </button>
              )}
            </div>
          </div>

          {!transferAnalysis ? (
            <div className="bg-white border border-dashed border-[#c6d4e7] rounded-xl p-8 text-center text-sm text-[#495d77]">
              No Transfer Raw CSV uploaded yet. Click <strong>Upload Transfer Raw CSV</strong> above
              (or upload in Upload Metrics CSVs) to analyze Transfer Outliers and inspect exact
              Case / Interaction IDs.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <select
                  value={trDate}
                  onChange={e => setTrDate(e.target.value)}
                  className="rounded-lg border border-[#d5deeb] bg-white px-3 py-2 text-xs font-semibold text-[#17243a]"
                >
                  <option value="ALL">All Dates ({transferAnalysis.availableDates.length})</option>
                  {transferAnalysis.availableDates.map(d => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <select
                  value={trAgent}
                  onChange={e => setTrAgent(e.target.value)}
                  className="rounded-lg border border-[#d5deeb] bg-white px-3 py-2 text-xs font-semibold text-[#17243a]"
                >
                  <option value="ALL">All Agents ({transferAnalysis.availableAgents.length})</option>
                  {transferAnalysis.availableAgents.map(a => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
                <select
                  value={trQueue}
                  onChange={e => setTrQueue(e.target.value)}
                  className="rounded-lg border border-[#d5deeb] bg-white px-3 py-2 text-xs font-semibold text-[#17243a]"
                >
                  <option value="ALL">All Queues ({transferAnalysis.availableQueues.length})</option>
                  {transferAnalysis.availableQueues.map(q => (
                    <option key={q} value={q}>
                      {q}
                    </option>
                  ))}
                </select>
                <input
                  type="search"
                  value={trSearch}
                  onChange={e => setTrSearch(e.target.value)}
                  placeholder="Search destination / agent / Case ID…"
                  className="rounded-lg border border-[#d5deeb] bg-white px-3 py-2 text-xs text-[#17243a]"
                />
              </div>

              {/* Top 3 Transfer Outliers Cards (Clickable for Case / Interaction IDs) */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                <div className="bg-[#fff5f5] border border-[#f5c2c7] rounded-xl p-4 space-y-2">
                  <h5 className="text-xs font-extrabold uppercase tracking-[0.06em] text-[#9b2c2c]">
                    Top 3 Queue-Transfer Agent Outliers
                  </h5>
                  {transferAnalysis.topQueueTransferAgents.length === 0 ? (
                    <p className="text-xs text-[#495d77]">No destination-queue transfers found.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {transferAnalysis.topQueueTransferAgents.map((a, i) => (
                        <button
                          key={`ta-${a.agentName}`}
                          type="button"
                          onClick={() =>
                            openDrilldown(
                              `Transfer Outlier #${i + 1}: ${a.agentName}`,
                              `${a.queueTransferCount} Destination-Queue transfers (${a.nonSurveyPct}% non-survey)`,
                              a.queueCases
                            )
                          }
                          className="w-full text-left bg-white hover:bg-[#fef2f2] border border-[#f5c2c7]/80 rounded-lg px-2.5 py-2 text-xs text-[#17243a] flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <span className="font-bold truncate">
                            {i + 1}. {a.agentName}
                          </span>
                          <span className="font-extrabold text-[#b91c1c] tabular-nums whitespace-nowrap inline-flex items-center gap-1">
                            {a.queueTransferCount} ({a.nonSurveyPct}%)
                            <ExternalLink className="w-3 h-3" />
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-[#fff5f5] border border-[#f5c2c7] rounded-xl p-4 space-y-2">
                  <h5 className="text-xs font-extrabold uppercase tracking-[0.06em] text-[#9b2c2c]">
                    Top 3 Destination Queue Outliers
                  </h5>
                  {transferAnalysis.topQueueDestinations.length === 0 ? (
                    <p className="text-xs text-[#495d77]">No non-survey destination queues found.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {transferAnalysis.topQueueDestinations.map((d, i) => (
                        <button
                          key={`td-${d.destination}`}
                          type="button"
                          onClick={() =>
                            openDrilldown(
                              `Destination Outlier #${i + 1}: ${d.destination}`,
                              `${d.count} transfers (${d.pct.toFixed(1)}% share)`,
                              d.cases
                            )
                          }
                          className="w-full text-left bg-white hover:bg-[#fef2f2] border border-[#f5c2c7]/80 rounded-lg px-2.5 py-2 text-xs text-[#17243a] flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <span className="font-bold truncate">
                            {i + 1}. {d.destination}
                          </span>
                          <span className="font-extrabold text-[#b91c1c] tabular-nums whitespace-nowrap inline-flex items-center gap-1">
                            {d.count} ({d.pct.toFixed(1)}%)
                            <ExternalLink className="w-3 h-3" />
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-[#fffbeb] border border-[#fde68a] rounded-xl p-4 space-y-2">
                  <h5 className="text-xs font-extrabold uppercase tracking-[0.06em] text-[#92400e]">
                    Top 3 Blank-Destination Agent Outliers
                  </h5>
                  {transferAnalysis.topBlankTransferAgents.length === 0 ? (
                    <p className="text-xs text-[#495d77]">No blank/unmapped transfer destinations.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {transferAnalysis.topBlankTransferAgents.map((a, i) => (
                        <button
                          key={`tb-${a.agentName}`}
                          type="button"
                          onClick={() =>
                            openDrilldown(
                              `Blank Transfer Outlier #${i + 1}: ${a.agentName}`,
                              `${a.blankCount} transfers with blank destination`,
                              a.blankCases
                            )
                          }
                          className="w-full text-left bg-white hover:bg-[#fef3c7]/60 border border-[#fde68a] rounded-lg px-2.5 py-2 text-xs text-[#17243a] flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <span className="font-bold truncate">
                            {i + 1}. {a.agentName}
                          </span>
                          <span className="font-extrabold text-[#92400e] tabular-nums whitespace-nowrap inline-flex items-center gap-1">
                            {a.blankCount} blank
                            <ExternalLink className="w-3 h-3" />
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* 3 Transfer Bucket Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="bg-[#eefaf3] border border-[#b9e6cb] rounded-xl p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.05em] text-[#137333]">
                    Survey Flow Transfers
                  </p>
                  <p className="text-2xl font-extrabold text-[#137333] mt-1 tabular-nums">
                    {transferAnalysis.surveyFlowCount.toLocaleString()}
                  </p>
                  <p className="text-xs text-[#137333]/80 mt-0.5">
                    Expected post-call survey routing
                  </p>
                </div>
                <div className="bg-[#fff5f5] border border-[#f5c2c7] rounded-xl p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.05em] text-[#9b2c2c]">
                    Destination Queue Transfers
                  </p>
                  <p className="text-2xl font-extrabold text-[#b91c1c] mt-1 tabular-nums">
                    {transferAnalysis.queueTransferCount.toLocaleString()}
                  </p>
                  <p className="text-xs text-[#9b2c2c]/80 mt-0.5">
                    Agent-to-queue escalations &amp; transfers
                  </p>
                </div>
                <div className="bg-[#f1f5fb] border border-[#d5deeb] rounded-xl p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.05em] text-[#495d77]">
                    Blank / Unmapped Destinations
                  </p>
                  <p className="text-2xl font-extrabold text-[#17243a] mt-1 tabular-nums">
                    {transferAnalysis.blankCount.toLocaleString()}
                  </p>
                  <p className="text-xs text-[#495d77] mt-0.5">
                    Missing transfer destination in raw export
                  </p>
                </div>
              </div>

              {/* Clickable Destinations & By-Agent Tables */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                <div className="overflow-x-auto max-h-[380px] border border-[#d5deeb] rounded-xl bg-white">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="sticky top-0 bg-[#f1f5fb] border-b border-[#d5deeb]">
                      <tr className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#495d77]">
                        <th className="py-2.5 px-3">Destination (Click for IDs)</th>
                        <th className="py-2.5 px-2.5">Type</th>
                        <th className="py-2.5 px-2.5 text-right">Count</th>
                        <th className="py-2.5 px-2.5 text-right">Share</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e5ecf5]">
                      {transferAnalysis.destinations.slice(0, 50).map(d => (
                        <tr
                          key={d.destination}
                          onClick={() =>
                            openDrilldown(
                              `Transfers → ${d.destination}`,
                              `${d.bucket} · ${d.count} transfers (${d.pct.toFixed(1)}%)`,
                              d.cases
                            )
                          }
                          className="hover:bg-[#ebf2fd]/60 cursor-pointer transition-colors"
                        >
                          <td className="py-2 px-3 font-semibold text-[#204f9e] hover:underline">
                            {d.destination}
                          </td>
                          <td className="py-2 px-2.5 text-[#495d77] whitespace-nowrap">
                            {d.bucket}
                          </td>
                          <td className="py-2 px-2.5 text-right tabular-nums font-bold text-[#17243a]">
                            {d.count}
                          </td>
                          <td className="py-2 px-2.5 text-right tabular-nums text-[#495d77]">
                            {d.pct.toFixed(1)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="overflow-x-auto max-h-[380px] border border-[#d5deeb] rounded-xl bg-white">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="sticky top-0 bg-[#f1f5fb] border-b border-[#d5deeb]">
                      <tr className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#495d77]">
                        <th className="py-2.5 px-3">Agent (Click for IDs)</th>
                        <th className="py-2.5 px-2 text-right">Total</th>
                        <th className="py-2.5 px-2 text-right">Survey</th>
                        <th className="py-2.5 px-2 text-right">Queue</th>
                        <th className="py-2.5 px-2.5 text-right">Non-Survey %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e5ecf5]">
                      {transferAnalysis.byAgent.map(a => (
                        <tr
                          key={a.agentName}
                          onClick={() =>
                            openDrilldown(
                              `${a.agentName} — Transfer Cases`,
                              `${a.totalTransfers} total · ${a.queueTransferCount} queue · ${a.blankCount} blank`,
                              a.cases
                            )
                          }
                          className="hover:bg-[#ebf2fd]/60 cursor-pointer transition-colors"
                        >
                          <td className="py-2 px-3 font-semibold text-[#204f9e] hover:underline">
                            {a.agentName}
                          </td>
                          <td className="py-2 px-2 text-right tabular-nums">{a.totalTransfers}</td>
                          <td className="py-2 px-2 text-right tabular-nums text-[#137333]">
                            {a.surveyFlowCount}
                          </td>
                          <td className="py-2 px-2 text-right tabular-nums font-bold text-[#b91c1c]">
                            {a.queueTransferCount}
                          </td>
                          <td className="py-2 px-2.5 text-right tabular-nums font-semibold text-[#17243a]">
                            {a.nonSurveyPct.toFixed(1)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ==================== CASE & INTERACTION ID DRILLDOWN MODAL ==================== */}
      {drilldownModal && (
        <div
          className="fixed inset-0 z-50 bg-[#0f172a]/60 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={drilldownModal.title}
          onClick={() => setDrilldownModal(null)}
        >
          <div
            className="bg-white border border-[#d5deeb] rounded-2xl shadow-2xl w-full max-w-6xl max-h-[88vh] flex flex-col overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-[#142541] text-white px-5 py-4 flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#a9caff]">
                  Case &amp; Interaction ID Drilldown
                </p>
                <h4 className="text-base sm:text-lg font-extrabold mt-0.5">
                  {drilldownModal.title}
                </h4>
                <p className="text-xs text-slate-300 mt-0.5">{drilldownModal.subtitle}</p>
              </div>
              <button
                type="button"
                aria-label="Close drilldown modal"
                onClick={() => setDrilldownModal(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search & Action Bar */}
            <div className="px-5 py-3 bg-[#f1f5fb] border-b border-[#d5deeb] flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-3.5 h-3.5 text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={drilldownSearch}
                  onChange={e => setDrilldownSearch(e.target.value)}
                  placeholder="Filter by Pega Case ID, Interaction ID, agent, queue, or comment…"
                  className="w-full rounded-lg border border-[#d5deeb] bg-white pl-8 pr-3 py-1.5 text-xs text-[#17243a]"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const idList = filteredDrilldownCases
                      .map(c => {
                        const parts = [
                          c.pegaCase ? `Case: ${c.pegaCase}` : '',
                          c.interactionId ? `Interaction: ${c.interactionId}` : '',
                          c.agent ? `(${c.agent})` : ''
                        ].filter(Boolean);
                        return parts.join(' | ');
                      })
                      .filter(Boolean)
                      .join('\n');
                    void handleCopy(
                      'drilldown',
                      idList || 'No Case or Interaction IDs found in these rows.',
                      `Copied ${filteredDrilldownCases.length} Case / Interaction IDs.`
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#204f9e] text-white hover:bg-[#173f83] cursor-pointer"
                >
                  {copiedId === 'drilldown' ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>Copy Case / Interaction IDs</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadCaseListCsv(drilldownModal.title, filteredDrilldownCases)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-white border border-[#d5deeb] text-[#142541] hover:bg-[#e5ecf5] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download CSV ({filteredDrilldownCases.length})</span>
                </button>
              </div>
            </div>

            {/* Modal Table */}
            <div className="overflow-auto flex-1">
              {filteredDrilldownCases.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#495d77]">
                  No matching cases found.
                </div>
              ) : (
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="sticky top-0 bg-[#f8fbff] border-b border-[#d5deeb]">
                    <tr className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#495d77]">
                      <th className="py-2.5 px-3 whitespace-nowrap">Pega Case ID</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Interaction / Conv ID</th>
                      <th className="py-2.5 px-2.5 whitespace-nowrap">Date</th>
                      <th className="py-2.5 px-2.5 whitespace-nowrap">Agent</th>
                      <th className="py-2.5 px-2.5">Queue / Dest</th>
                      <th className="py-2.5 px-2.5 text-right whitespace-nowrap">AHT</th>
                      <th className="py-2.5 px-2.5 text-right whitespace-nowrap">CSAT</th>
                      <th className="py-2.5 px-2.5 whitespace-nowrap">FCR</th>
                      <th className="py-2.5 px-3">Comment / Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e5ecf5]">
                    {filteredDrilldownCases.map(c => (
                      <tr key={c.id} className="hover:bg-[#f8fbff]">
                        <td className="py-2 px-3 font-mono font-bold text-[#142541] whitespace-nowrap">
                          {c.pegaCase || '—'}
                        </td>
                        <td className="py-2 px-3 font-mono text-[11px] text-[#204f9e] whitespace-nowrap">
                          {c.interactionId || '—'}
                        </td>
                        <td className="py-2 px-2.5 text-[#495d77] whitespace-nowrap tabular-nums">
                          {c.date || '—'}
                        </td>
                        <td className="py-2 px-2.5 font-semibold text-[#17243a] whitespace-nowrap">
                          {c.agent || '—'}
                        </td>
                        <td className="py-2 px-2.5 text-[#495d77] max-w-[200px] truncate" title={c.destination || c.queue}>
                          {c.destination || c.queue || c.category || '—'}
                        </td>
                        <td className="py-2 px-2.5 text-right tabular-nums whitespace-nowrap">
                          {formatAhtSec(c.ahtSec)}
                        </td>
                        <td className="py-2 px-2.5 text-right tabular-nums font-bold">
                          {c.csat !== null ? c.csat.toFixed(2) : '—'}
                        </td>
                        <td className="py-2 px-2.5 text-[#495d77] max-w-[140px] truncate" title={c.fcrRaw}>
                          {c.fcrRaw || '—'}
                        </td>
                        <td className="py-2 px-3 text-[#495d77] max-w-[240px] truncate" title={c.comment}>
                          {c.amount !== null ? `$${c.amount.toLocaleString()} ` : ''}
                          {c.comment || (c.amount === null ? '—' : '')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
