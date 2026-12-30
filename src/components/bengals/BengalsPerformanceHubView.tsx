import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  Download,
  PhoneForwarded,
  Tag,
  Target,
  Upload,
  Users
} from 'lucide-react';
import { AgentProfile, LeaderCsvCategory, LeaderCsvFileRecord } from '../../types';
import { getCanonicalAgentKey } from '../../utils/agentDirectory';
import { parseNumericValue } from '../../utils/leaderVaultStorage';
import {
  analyzeCallCategoriesCsv,
  analyzeTransferCsv,
  ATTENDANCE_STATUSES,
  AttendanceStatus,
  ensureDayRecord,
  formatHourlyReportText,
  formatLeadCountsText,
  formatReadableDate,
  formatShiftSummaryText,
  formatWfmAttendanceEmailText,
  getAgentLeaveStatus,
  getDailyFocusPlan,
  isSmeScheduledRestDay,
  loadSmeHubState,
  saveSmeHubState,
  SHIFT_HOURS,
  SME_DAILY_TASKS,
  SME_TEAM_ROSTER,
  SmeDayRecord,
  SmeHubPersistedState
} from '../../utils/smePerformanceHub';

type HubTab = 'daily' | 'attendance' | 'hourly' | 'leads' | 'categories' | 'transfers';

const BUILTIN_CATEGORIES_CSV_URL =
  '/assets/aistudio/_Voice__Category_Performance_Full_Data_data__75__e69fd2fd.csv';

interface BengalsPerformanceHubViewProps {
  uploadedFiles: LeaderCsvFileRecord[];
  mergedAgents: AgentProfile[];
  onUploadReportFile: (files: FileList | File[], category: LeaderCsvCategory) => Promise<void>;
  onShowStatus: (msg: string) => void;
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

export const BengalsPerformanceHubView: React.FC<BengalsPerformanceHubViewProps> = ({
  uploadedFiles,
  mergedAgents,
  onUploadReportFile,
  onShowStatus
}) => {
  const [activeTab, setActiveTab] = useState<HubTab>('daily');
  const [selectedDate, setSelectedDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [hubState, setHubState] = useState<SmeHubPersistedState>(() => loadSmeHubState());
  const [copiedId, setCopiedId] = useState<string | null>(null);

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

  const catFileInputRef = useRef<HTMLInputElement>(null);
  const transferFileInputRef = useRef<HTMLInputElement>(null);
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

  // Map mergedAgents by canonical name for live MTD reference inside Lead Counts
  const mtdAgentMap = useMemo(() => {
    const map = new Map<string, AgentProfile>();
    for (const a of mergedAgents) {
      map.set(getCanonicalAgentKey(a.name), a);
    }
    return map;
  }, [mergedAgents]);

  // Top shift KPI metrics
  const shiftMetrics = useMemo(() => {
    const completedChecks = SME_DAILY_TASKS.filter(t => currentDay.checks[t.id]).length;
    const pct = Math.round((completedChecks / SME_DAILY_TASKS.length) * 100);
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
      sentHours,
      presentCount,
      restCount,
      exceptionCount,
      totalLeads,
      totalSales,
      status
    };
  }, [currentDay, isRestMode]);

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

  const handleCopy = async (id: string, text: string, successLabel: string) => {
    await copyToClipboard(text);
    setCopiedId(id);
    onShowStatus(successLabel);
    window.setTimeout(() => setCopiedId(prev => (prev === id ? null : prev)), 2500);
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(hubState, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bengals-sme-hub-backup-${selectedDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onShowStatus('Exported SME Daily Control backup JSON.');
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
      onShowStatus('Imported SME Daily Control backup.');
    } catch {
      onShowStatus('Could not import backup file — ensure it is a valid SME Hub JSON backup.');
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
            Bengals Performance Hub · DEAM SME Operations
          </p>
          <h3 className="text-lg sm:text-xl font-extrabold mt-0.5">
            SME Daily Control, WFM Attendance, Hourly &amp; Outliers
          </h3>
          <p className="text-xs text-slate-300 mt-0.5">
            {formatReadableDate(selectedDate)} · Rinalyn Tupas &amp; Princess Babe Zamboanganon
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
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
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
            Shift Status
          </p>
          <p className="text-xl font-extrabold text-[#204f9e] mt-0.5">{shiftMetrics.status}</p>
          <p className="text-[11px] text-[#64748b] mt-0.5 truncate">
            Focus: {focusPlan.selected.map(a => a.name.split(' ')[0]).join(' & ') || '—'}
          </p>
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

        <div className="bg-white border border-[#d5deeb] rounded-xl p-3.5 col-span-2 lg:col-span-1">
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
            { id: 'attendance', label: 'WFM Attendance', icon: Users },
            { id: 'hourly', label: 'Hourly Report', icon: Clock },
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
                  Daily Agent Focus Rotation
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
              <label
                htmlFor="sme-shift-notes"
                className="block text-sm font-bold text-[#17243a]"
              >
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
                          {isFocus
                            ? 'Daily Focus Agent'
                            : leave
                            ? 'Scheduled Leave'
                            : agent.work}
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

      {/* ==================== TAB 2: WFM ATTENDANCE ==================== */}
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

      {/* ==================== TAB 3: HOURLY REPORT ==================== */}
      {activeTab === 'hourly' && (
        <div className="space-y-4">
          <div className="bg-[#f1f5fb] border border-[#d5deeb] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-base font-bold text-[#17243a]">
                Hourly Performance Report — {formatReadableDate(selectedDate)}
              </h4>
              <p className="text-xs text-[#495d77] mt-0.5">
                Log Genesys Wallboard &amp; CS Revenue metrics per hour (8:00 PM – 4:00 AM), mark
                Sent, and copy cleanly for Ops chat.
              </p>
            </div>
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
        </div>
      )}

      {/* ==================== TAB 4: LEAD COUNTS ==================== */}
      {activeTab === 'leads' && (
        <div className="space-y-4">
          <div className="bg-[#f1f5fb] border border-[#d5deeb] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-base font-bold text-[#17243a]">
                Daily Lead Counts &amp; Sales Pacing — {formatReadableDate(selectedDate)}
              </h4>
              <p className="text-xs text-[#495d77] mt-0.5">
                Track per-agent daily leads, ACQ, and Renewal sales alongside their live MTD
                totals for real-time floor callouts.
              </p>
            </div>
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
                  <th className="py-2.5 px-2 text-right whitespace-nowrap">MTD Ref</th>
                  <th className="py-2.5 px-2">Offer / Pitch Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5ecf5]">
                {SME_TEAM_ROSTER.map(agent => {
                  const row = currentDay.leadCounts[agent.id];
                  const att = currentDay.attendance[agent.id];
                  const mtd = mtdAgentMap.get(getCanonicalAgentKey(agent.name));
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

      {/* ==================== TAB 5: CALL CATEGORIES ==================== */}
      {activeTab === 'categories' && (
        <div className="space-y-4">
          <div className="bg-[#f1f5fb] border border-[#d5deeb] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-base font-bold text-[#17243a]">
                Call Categories &amp; Top 3 Outliers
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
                  placeholder="Search category / driver…"
                  className="rounded-lg border border-[#d5deeb] bg-white px-3 py-2 text-xs text-[#17243a]"
                />
              </div>

              {/* Top 3 Outlier Cards */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                <div className="bg-[#fff5f5] border border-[#f5c2c7] rounded-xl p-4 space-y-2">
                  <h5 className="text-xs font-extrabold uppercase tracking-[0.06em] text-[#9b2c2c]">
                    Top 3 AHT Outliers
                  </h5>
                  {categoryAnalysis.topAhtOutliers.length === 0 ? (
                    <p className="text-xs text-[#495d77]">No AHT column detected in file.</p>
                  ) : (
                    <ol className="space-y-1.5 text-xs text-[#17243a] list-decimal pl-4">
                      {categoryAnalysis.topAhtOutliers.map(r => (
                        <li key={`aht-${r.category}-${r.subcategory}`}>
                          <strong>{r.category}</strong>
                          {r.subcategory ? ` · ${r.subcategory}` : ''} —{' '}
                          <span className="font-extrabold text-[#b91c1c] tabular-nums">
                            {formatAhtSec(r.avgAhtSec)}
                          </span>{' '}
                          ({r.volume} calls)
                        </li>
                      ))}
                    </ol>
                  )}
                </div>

                <div className="bg-[#fff5f5] border border-[#f5c2c7] rounded-xl p-4 space-y-2">
                  <h5 className="text-xs font-extrabold uppercase tracking-[0.06em] text-[#9b2c2c]">
                    Top 3 CSAT Outliers
                  </h5>
                  {categoryAnalysis.topCsatOutliers.length === 0 ? (
                    <p className="text-xs text-[#495d77]">No CSAT column detected in file.</p>
                  ) : (
                    <ol className="space-y-1.5 text-xs text-[#17243a] list-decimal pl-4">
                      {categoryAnalysis.topCsatOutliers.map(r => (
                        <li key={`csat-${r.category}-${r.subcategory}`}>
                          <strong>{r.category}</strong>
                          {r.subcategory ? ` · ${r.subcategory}` : ''} —{' '}
                          <span className="font-extrabold text-[#b91c1c] tabular-nums">
                            {r.avgCsat?.toFixed(2)}
                          </span>{' '}
                          ({r.volume})
                        </li>
                      ))}
                    </ol>
                  )}
                </div>

                <div className="bg-[#fff5f5] border border-[#f5c2c7] rounded-xl p-4 space-y-2">
                  <h5 className="text-xs font-extrabold uppercase tracking-[0.06em] text-[#9b2c2c]">
                    Top 3 FCR Outliers
                  </h5>
                  {categoryAnalysis.topFcrOutliers.length === 0 ? (
                    <p className="text-xs text-[#495d77]">No FCR column detected in file.</p>
                  ) : (
                    <ol className="space-y-1.5 text-xs text-[#17243a] list-decimal pl-4">
                      {categoryAnalysis.topFcrOutliers.map(r => (
                        <li key={`fcr-${r.category}-${r.subcategory}`}>
                          <strong>{r.category}</strong>
                          {r.subcategory ? ` · ${r.subcategory}` : ''} —{' '}
                          <span className="font-extrabold text-[#b91c1c] tabular-nums">
                            {r.fcrPct?.toFixed(1)}%
                          </span>{' '}
                          ({r.volume})
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              </div>

              {/* Category Table */}
              <div className="overflow-x-auto max-h-[400px] border border-[#d5deeb] rounded-xl bg-white">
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
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e5ecf5]">
                    {categoryAnalysis.rows.slice(0, 80).map(r => (
                      <tr key={`${r.category}-${r.subcategory}`} className="hover:bg-[#f8fbff]">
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
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* ==================== TAB 6: TRANSFERS ==================== */}
      {activeTab === 'transfers' && (
        <div className="space-y-4">
          <div className="bg-[#f1f5fb] border border-[#d5deeb] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-base font-bold text-[#17243a]">
                Transfer Performance &amp; Destination Breakdown
              </h4>
              <p className="text-xs text-[#495d77] mt-0.5">
                {activeTransferFile
                  ? `Active source: ${activeTransferFile.fileName} (${transferAnalysis?.matchedRows.toLocaleString() || 0} matching rows)`
                  : 'Upload a Transfer Raw CSV/Excel file to separate Survey Flow, Destination Queues, and Blank destinations.'}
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
                      `BENGALS TRANSFER SUMMARY (${activeTransferFile?.fileName})`,
                      `Total Matching Transfers: ${transferAnalysis.matchedRows}`,
                      `- Survey Flow: ${transferAnalysis.surveyFlowCount}`,
                      `- Destination Queues: ${transferAnalysis.queueTransferCount}`,
                      `- Blank / Unmapped: ${transferAnalysis.blankCount}`,
                      '',
                      'TOP DESTINATION QUEUES:',
                      ...transferAnalysis.destinations
                        .filter(d => d.bucket === 'Destination Queue')
                        .slice(0, 5)
                        .map((d, i) => `${i + 1}. ${d.destination}: ${d.count} (${d.pct}%)`)
                    ].join('\n');
                    void handleCopy('transfer', text, 'Copied transfer summary.');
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
              (or upload in Upload Metrics CSVs) to analyze Survey Flow vs Destination Queue
              transfers by agent.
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
                  placeholder="Search destination / agent…"
                  className="rounded-lg border border-[#d5deeb] bg-white px-3 py-2 text-xs text-[#17243a]"
                />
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

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                <div className="overflow-x-auto max-h-[380px] border border-[#d5deeb] rounded-xl bg-white">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="sticky top-0 bg-[#f1f5fb] border-b border-[#d5deeb]">
                      <tr className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#495d77]">
                        <th className="py-2.5 px-3">Destination</th>
                        <th className="py-2.5 px-2.5">Type</th>
                        <th className="py-2.5 px-2.5 text-right">Count</th>
                        <th className="py-2.5 px-2.5 text-right">Share</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e5ecf5]">
                      {transferAnalysis.destinations.slice(0, 50).map(d => (
                        <tr key={d.destination} className="hover:bg-[#f8fbff]">
                          <td className="py-2 px-3 font-semibold text-[#17243a]">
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
                        <th className="py-2.5 px-3">Agent</th>
                        <th className="py-2.5 px-2 text-right">Total</th>
                        <th className="py-2.5 px-2 text-right">Survey</th>
                        <th className="py-2.5 px-2 text-right">Queue</th>
                        <th className="py-2.5 px-2.5 text-right">Non-Survey %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e5ecf5]">
                      {transferAnalysis.byAgent.map(a => (
                        <tr key={a.agentName} className="hover:bg-[#f8fbff]">
                          <td className="py-2 px-3 font-semibold text-[#17243a]">{a.agentName}</td>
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
    </div>
  );
};
