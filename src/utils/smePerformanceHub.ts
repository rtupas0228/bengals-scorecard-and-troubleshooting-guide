import { parseDurationSeconds, parseNumericValue, parseRawCsvText } from './leaderVaultStorage';
import { classifyFcrResponse, normalizeSurveyDateKey } from './csatDetailForecast';
import { resolveCanonicalAgentName } from './agentDirectory';

export interface SmeRosterAgent {
  id: string;
  name: string;
  rd: number[]; // 0=Sun .. 6=Sat
  rdLabel: string;
  work: string;
  leave?: AttendanceStatus;
  leaveFrom?: string;
  leaveTo?: string;
  leaveReason?: string;
}

export type AttendanceStatus =
  | 'PRESENT'
  | 'REST DAY'
  | 'ABSENT'
  | 'AWOL'
  | 'LATE / TARDY'
  | 'UNDERTIME'
  | 'SL'
  | 'VL'
  | 'ML'
  | 'UNPAID LEAVE';

export const ATTENDANCE_STATUSES: AttendanceStatus[] = [
  'PRESENT',
  'REST DAY',
  'ABSENT',
  'AWOL',
  'LATE / TARDY',
  'UNDERTIME',
  'SL',
  'VL',
  'ML',
  'UNPAID LEAVE'
];

export const SME_TEAM_ROSTER: SmeRosterAgent[] = [
  { id: 'boris', name: 'Boris Dabandan', rd: [4, 5], rdLabel: 'Thu–Fri', work: '8:00 PM–5:00 AM' },
  { id: 'brylle', name: 'Brylle Justine Omeres', rd: [0, 1], rdLabel: 'Sun–Mon', work: '9:00 PM–6:00 AM' },
  { id: 'chad', name: 'Chris Jibriel Gentica', rd: [2, 3], rdLabel: 'Tue–Wed', work: '9:30 PM–6:30 AM' },
  { id: 'dave', name: 'Dave Puno', rd: [4, 5], rdLabel: 'Thu–Fri', work: '8:00 PM–5:00 AM' },
  {
    id: 'edden',
    name: 'Edden-Mae Judilla',
    rd: [0, 1],
    rdLabel: 'Sun–Mon',
    work: '8:00 PM–5:00 AM',
    leave: 'ML',
    leaveFrom: '2026-11-20',
    leaveReason: 'Maternity leave effective November 20, 2026.'
  },
  { id: 'ivan', name: 'Wrhinnon Ivanhoe Azcuna', rd: [4, 5], rdLabel: 'Thu–Fri', work: '8:00 PM–5:00 AM' },
  { id: 'jake', name: 'Christopher Jake Versoza', rd: [1, 2], rdLabel: 'Mon–Tue', work: '8:00 PM–5:00 AM' },
  {
    id: 'jay',
    name: 'Jay Ann Sumayang',
    rd: [2, 3],
    rdLabel: 'Tue–Wed',
    work: '8:00 PM–5:00 AM',
    leave: 'ML',
    leaveFrom: '2026-11-12',
    leaveTo: '2027-02-11',
    leaveReason: 'Maternity leave period: November 12, 2026 to February 11, 2027.'
  },
  { id: 'jera', name: 'Jera Bargamento', rd: [5, 6], rdLabel: 'Fri–Sat', work: '9:00 AM–6:00 PM' },
  { id: 'carlo', name: 'Carlo Baynosa', rd: [2, 3], rdLabel: 'Tue–Wed', work: '9:00 AM–6:00 PM' }
];

export interface SmeDailyTaskDef {
  id: string;
  title: string;
  description: string;
}

export const SME_DAILY_TASKS: SmeDailyTaskDef[] = [
  {
    id: 'wfm_email',
    title: 'Send attendance email to WFM',
    description: 'Confirm attendance, record exceptions, and send the required WFM update.'
  },
  {
    id: 'review_scores',
    title: 'Review yesterday and MTD scores',
    description: 'Check team and individual results for yesterday and month-to-date.'
  },
  {
    id: 'outliers',
    title: 'Identify AHT and FCR outliers',
    description: 'List outliers, review likely call drivers, and flag required floor support.'
  },
  {
    id: 'infopops',
    title: 'Check INFO-POPs and ongoing VOCs',
    description: 'Review new updates or incidents and share relevant guidance with agents.'
  },
  {
    id: 'callouts',
    title: 'Make proactive real-time callouts',
    description: 'Use Genesys Wallboard and CS Revenue to call out sales, leads, and AHT opportunities.'
  },
  {
    id: 'breaks',
    title: 'Inform the team about breaks and lunch',
    description: 'Send advisories and confirm floor coverage before each break period.'
  },
  {
    id: 'hourly',
    title: 'Send hourly performance reports',
    description: 'Share hourly results, outliers, actions taken, and support needed.'
  }
];

export const SME_FOCUS_THEMES: string[] = [
  'Attendance and readiness',
  'Call listening and feedback',
  'Process and INFO updates',
  'FCR and resolution quality',
  'AHT and call control',
  'Sales, Take Rate and offers',
  'Weekly recap and follow-up'
];

export const SHIFT_HOURS: string[] = [
  '8:00 PM',
  '9:00 PM',
  '10:00 PM',
  '11:00 PM',
  '12:00 AM',
  '1:00 AM',
  '2:00 AM',
  '3:00 AM',
  '4:00 AM'
];

export interface AttendanceEntry {
  status: AttendanceStatus;
  reason: string;
}

export interface HourlyEntry {
  aht: string;
  fcr: string;
  csat: string;
  sales: string;
  leads: string;
  callout: string;
  sent: boolean;
}

export interface AgentLeadEntry {
  calls: string;
  leads: string;
  target: string;
  acqSales: string;
  renSales: string;
  notes: string;
}

export interface SmeDayRecord {
  checks: Record<string, boolean>;
  overrideRestDay?: boolean;
  notes: string;
  agentSupportNotes: string;
  wfmRecipients: string;
  wfmAction: string;
  attendance: Record<string, AttendanceEntry>;
  hourly: Record<string, HourlyEntry>;
  leadCounts: Record<string, AgentLeadEntry>;
}

export interface SmeHubPersistedState {
  days: Record<string, SmeDayRecord>;
  updatedAt?: string;
}

const HUB_STORAGE_KEY = 'bengals-sme-performance-hub-v1';

export function loadSmeHubState(): SmeHubPersistedState {
  try {
    const raw = localStorage.getItem(HUB_STORAGE_KEY);
    if (!raw) return { days: {} };
    const parsed = JSON.parse(raw) as SmeHubPersistedState;
    if (parsed && typeof parsed === 'object' && parsed.days) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return { days: {} };
}

export function saveSmeHubState(state: SmeHubPersistedState): void {
  try {
    localStorage.setItem(
      HUB_STORAGE_KEY,
      JSON.stringify({
        ...state,
        updatedAt: new Date().toISOString()
      })
    );
  } catch {
    // ignore storage errors
  }
}

export function getAgentLeaveStatus(dateKey: string, agent: SmeRosterAgent): AttendanceStatus | null {
  if (!agent.leave) return null;
  if (agent.leaveFrom && dateKey < agent.leaveFrom) return null;
  if (agent.leaveTo && dateKey > agent.leaveTo) return null;
  return agent.leave;
}

export function isSmeScheduledRestDay(dateKey: string): boolean {
  const dt = new Date(`${dateKey}T12:00:00`);
  if (Number.isNaN(dt.getTime())) return false;
  const day = dt.getDay(); // Thu=4, Fri=5
  return day === 4 || day === 5;
}

export function formatReadableDate(dateKey: string): string {
  const dt = new Date(`${dateKey}T12:00:00`);
  if (Number.isNaN(dt.getTime())) return dateKey;
  return dt.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });
}

export function getDefaultAttendanceForAgent(
  dateKey: string,
  agent: SmeRosterAgent
): AttendanceEntry {
  const leave = getAgentLeaveStatus(dateKey, agent);
  if (leave) {
    return {
      status: leave,
      reason: agent.leaveReason || 'Scheduled leave.'
    };
  }
  const dt = new Date(`${dateKey}T12:00:00`);
  const weekday = Number.isNaN(dt.getTime()) ? -1 : dt.getDay();
  if (agent.rd.includes(weekday)) {
    return { status: 'REST DAY', reason: '' };
  }
  return { status: 'PRESENT', reason: '' };
}

export function createEmptyDayRecord(dateKey: string): SmeDayRecord {
  const attendance: Record<string, AttendanceEntry> = {};
  const leadCounts: Record<string, AgentLeadEntry> = {};
  for (const agent of SME_TEAM_ROSTER) {
    attendance[agent.id] = getDefaultAttendanceForAgent(dateKey, agent);
    leadCounts[agent.id] = {
      calls: '',
      leads: '',
      target: '3',
      acqSales: '',
      renSales: '',
      notes: ''
    };
  }
  const hourly: Record<string, HourlyEntry> = {};
  for (const hr of SHIFT_HOURS) {
    hourly[hr] = {
      aht: '',
      fcr: '',
      csat: '',
      sales: '',
      leads: '',
      callout: '',
      sent: false
    };
  }
  return {
    checks: {},
    notes: '',
    agentSupportNotes: '',
    wfmRecipients: 'WFM and Leadership',
    wfmAction: '',
    attendance,
    hourly,
    leadCounts
  };
}

export function ensureDayRecord(state: SmeHubPersistedState, dateKey: string): SmeDayRecord {
  const base = createEmptyDayRecord(dateKey);
  const saved = state.days[dateKey];
  if (!saved) return base;

  const mergedAttendance: Record<string, AttendanceEntry> = { ...base.attendance };
  for (const agent of SME_TEAM_ROSTER) {
    if (saved.attendance?.[agent.id]) {
      mergedAttendance[agent.id] = saved.attendance[agent.id];
    }
  }

  const mergedHourly: Record<string, HourlyEntry> = { ...base.hourly };
  for (const hr of SHIFT_HOURS) {
    if (saved.hourly?.[hr]) {
      mergedHourly[hr] = { ...base.hourly[hr], ...saved.hourly[hr] };
    }
  }

  const mergedLeads: Record<string, AgentLeadEntry> = { ...base.leadCounts };
  for (const agent of SME_TEAM_ROSTER) {
    if (saved.leadCounts?.[agent.id]) {
      mergedLeads[agent.id] = { ...base.leadCounts[agent.id], ...saved.leadCounts[agent.id] };
    }
  }

  return {
    ...base,
    ...saved,
    checks: { ...saved.checks },
    attendance: mergedAttendance,
    hourly: mergedHourly,
    leadCounts: mergedLeads
  };
}

export function getDailyFocusPlan(dateKey: string): {
  weekday: number;
  selected: SmeRosterAgent[];
  theme: string;
} {
  const m = dateKey.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const yearMonth = m ? `${m[1]}-${m[2]}` : dateKey.slice(0, 7);
  const targetDay = m ? Math.max(1, Number(m[3])) : 1;

  let rotation = 0;
  let lastResult = {
    weekday: 0,
    selected: [] as SmeRosterAgent[],
    theme: SME_FOCUS_THEMES[0]
  };

  for (let day = 1; day <= targetDay; day++) {
    const current = `${yearMonth}-${String(day).padStart(2, '0')}`;
    const weekday = new Date(`${current}T12:00:00`).getDay();
    const available = SME_TEAM_ROSTER.filter(
      a => !getAgentLeaveStatus(current, a) && !a.rd.includes(weekday)
    );
    const selected: SmeRosterAgent[] = [];
    for (let step = 0; step < available.length && selected.length < 2; step++) {
      const candidate = available[(rotation + step) % available.length];
      if (!selected.some(s => s.id === candidate.id)) {
        selected.push(candidate);
      }
    }
    rotation = (rotation + 2) % Math.max(available.length, 1);
    lastResult = {
      weekday,
      selected,
      theme: SME_FOCUS_THEMES[(day - 1) % SME_FOCUS_THEMES.length]
    };
  }

  return lastResult;
}

// ---------------- Copy-Ready Formatters ----------------

export function formatShiftSummaryText(dateKey: string, day: SmeDayRecord): string {
  const focus = getDailyFocusPlan(dateKey);
  const completedTasks = SME_DAILY_TASKS.filter(t => day.checks[t.id]);
  const pendingTasks = SME_DAILY_TASKS.filter(t => !day.checks[t.id]);
  const sentHours = SHIFT_HOURS.filter(h => day.hourly[h]?.sent);

  const exceptions = SME_TEAM_ROSTER.map(a => ({
    agent: a,
    att: day.attendance[a.id] || getDefaultAttendanceForAgent(dateKey, a)
  })).filter(x => x.att.status !== 'PRESENT' && x.att.status !== 'REST DAY');

  const totalLeads = SME_TEAM_ROSTER.reduce(
    (sum, a) => sum + (parseNumericValue(day.leadCounts[a.id]?.leads || '') || 0),
    0
  );

  const lines: string[] = [
    `BENGALS SME DAILY SHIFT SUMMARY — ${formatReadableDate(dateKey)}`,
    '============================================================',
    `Checklist Progress: ${completedTasks.length}/${SME_DAILY_TASKS.length} completed`,
    `Daily Focus Agents: ${focus.selected.map(a => a.name).join(' & ') || 'None'}`,
    `Focus Priority: ${focus.theme}`,
    `Hourly Reports Sent: ${sentHours.length}/${SHIFT_HOURS.length}`,
    `Logged Leads Today: ${totalLeads}`,
    ''
  ];

  if (exceptions.length > 0) {
    lines.push('ATTENDANCE EXCEPTIONS:');
    exceptions.forEach(({ agent, att }) => {
      lines.push(`- ${agent.name}: ${att.status}${att.reason ? ` (${att.reason})` : ''}`);
    });
    lines.push('');
  } else {
    lines.push('ATTENDANCE: Full scheduled attendance (no unscheduled exceptions).');
    lines.push('');
  }

  if (pendingTasks.length > 0) {
    lines.push('REMAINING CHECKLIST ITEMS:');
    pendingTasks.forEach(t => lines.push(`- [ ] ${t.title}`));
    lines.push('');
  }

  if (day.agentSupportNotes.trim()) {
    lines.push('AGENT SUPPORT / COACHING CALLOUTS:');
    lines.push(day.agentSupportNotes.trim());
    lines.push('');
  }

  if (day.notes.trim()) {
    lines.push('SHIFT NOTES & FOLLOW-UPS:');
    lines.push(day.notes.trim());
  }

  return lines.join('\n').trim();
}

export function formatWfmAttendanceEmailText(dateKey: string, day: SmeDayRecord): string {
  const entries = SME_TEAM_ROSTER.map(a => ({
    agent: a,
    att: day.attendance[a.id] || getDefaultAttendanceForAgent(dateKey, a)
  }));

  const presentCount = entries.filter(e => e.att.status === 'PRESENT').length;
  const restCount = entries.filter(e => e.att.status === 'REST DAY').length;
  const exceptionEntries = entries.filter(
    e => e.att.status !== 'PRESENT' && e.att.status !== 'REST DAY'
  );

  const lines: string[] = [
    `Subject: Bengals Team WFM Attendance Update — ${formatReadableDate(dateKey)}`,
    `To: ${day.wfmRecipients || 'WFM and Leadership'}`,
    '',
    `Hi Team,`,
    '',
    `Please see the Bengals (DEAM Voice) attendance summary for ${formatReadableDate(dateKey)}:`,
    `- Present: ${presentCount}`,
    `- Scheduled Rest Day: ${restCount}`,
    `- Exceptions / Leaves: ${exceptionEntries.length}`,
    ''
  ];

  if (exceptionEntries.length > 0) {
    lines.push('Exceptions & Leave Details:');
    exceptionEntries.forEach(({ agent, att }) => {
      lines.push(
        `• ${agent.name} (${agent.work}) — ${att.status}${att.reason ? `: ${att.reason}` : ''}`
      );
    });
    lines.push('');
  }

  lines.push('Full Roster Status:');
  entries.forEach(({ agent, att }) => {
    lines.push(`- ${agent.name} [${agent.work} | RD: ${agent.rdLabel}]: ${att.status}`);
  });

  if (day.wfmAction.trim()) {
    lines.push('');
    lines.push(`WFM Action / Follow-up: ${day.wfmAction.trim()}`);
  }

  lines.push('');
  lines.push('Thank you,');
  lines.push('Bengals SME / TL');

  return lines.join('\n');
}

export function formatHourlyReportText(dateKey: string, day: SmeDayRecord): string {
  const lines: string[] = [
    `BENGALS HOURLY PERFORMANCE REPORT — ${formatReadableDate(dateKey)}`,
    '============================================================'
  ];

  let populatedCount = 0;
  for (const hr of SHIFT_HOURS) {
    const row = day.hourly[hr];
    if (!row) continue;
    const hasData = row.aht || row.fcr || row.csat || row.sales || row.leads || row.callout;
    if (!hasData && !row.sent) continue;
    populatedCount++;
    const parts = [
      row.aht ? `AHT ${row.aht}` : '',
      row.fcr ? `FCR ${row.fcr}` : '',
      row.csat ? `CSAT ${row.csat}` : '',
      row.sales ? `Sales ${row.sales}` : '',
      row.leads ? `Leads ${row.leads}` : ''
    ].filter(Boolean);
    lines.push(
      `${hr} ${row.sent ? '[SENT]' : '[DRAFT]'} — ${parts.join(' | ') || 'No metrics logged'}${
        row.callout ? ` :: ${row.callout}` : ''
      }`
    );
  }

  if (populatedCount === 0) {
    lines.push('No hourly intervals logged yet for this date.');
  }

  return lines.join('\n');
}

export function formatLeadCountsText(dateKey: string, day: SmeDayRecord): string {
  const lines: string[] = [
    `BENGALS DAILY LEAD & SALES CALLOUT — ${formatReadableDate(dateKey)}`,
    '============================================================'
  ];

  let totalCalls = 0;
  let totalLeads = 0;
  let totalAcq = 0;
  let totalRen = 0;

  for (const agent of SME_TEAM_ROSTER) {
    const row = day.leadCounts[agent.id];
    const att = day.attendance[agent.id];
    if (!row) continue;
    const calls = parseNumericValue(row.calls) || 0;
    const leads = parseNumericValue(row.leads) || 0;
    const target = parseNumericValue(row.target) || 0;
    const acq = parseNumericValue(row.acqSales) || 0;
    const ren = parseNumericValue(row.renSales) || 0;

    if (calls === 0 && leads === 0 && acq === 0 && ren === 0 && !row.notes.trim()) {
      if (att && att.status !== 'PRESENT') continue;
    }

    totalCalls += calls;
    totalLeads += leads;
    totalAcq += acq;
    totalRen += ren;

    lines.push(
      `- ${agent.name}: ${leads}${target > 0 ? `/${target}` : ''} leads | ${calls} calls | ACQ $${acq.toLocaleString()} | REN $${ren.toLocaleString()}${
        row.notes.trim() ? ` (${row.notes.trim()})` : ''
      }`
    );
  }

  lines.push('');
  lines.push(
    `TEAM TOTAL: ${totalLeads} leads | ${totalCalls} calls | ACQ $${totalAcq.toLocaleString()} | REN $${totalRen.toLocaleString()} | Combined $${(
      totalAcq + totalRen
    ).toLocaleString()}`
  );

  return lines.join('\n');
}

// ---------------- Call Categories & Transfer CSV Analyzers ----------------

function normHeader(h: string): string {
  return (h || '').toLowerCase().replace(/[_/]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function findCol(headers: string[], matchers: Array<(h: string) => number>): number | null {
  let bestIdx: number | null = null;
  let bestScore = 0;
  for (let i = 0; i < headers.length; i++) {
    const h = headers[i];
    for (const m of matchers) {
      const score = m(h);
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
  }
  return bestIdx;
}

export interface CategorySummaryRow {
  category: string;
  subcategory: string;
  volume: number;
  avgAhtSec: number | null;
  avgCsat: number | null;
  fcrPct: number | null;
  topAgents: Array<{ name: string; count: number }>;
}

export interface CallCategoriesAnalysis {
  totalRows: number;
  matchedRows: number;
  availableDates: string[];
  availableAgents: string[];
  availableQueues: string[];
  rows: CategorySummaryRow[];
  topAhtOutliers: CategorySummaryRow[];
  topCsatOutliers: CategorySummaryRow[];
  topFcrOutliers: CategorySummaryRow[];
}

export function analyzeCallCategoriesCsv(
  rawContent: string,
  filters: { date?: string; agent?: string; queue?: string; search?: string } = {}
): CallCategoriesAnalysis {
  const { headers, rows } = parseRawCsvText(rawContent);
  const nh = headers.map(normHeader);

  const catCol = findCol(nh, [
    h => (h === 'pega category' || h === 'category' || h === 'call category' ? 100 : 0),
    h => (h.includes('category') && !h.includes('sub') ? 85 : 0),
    h => (h.includes('reason') || h.includes('topic') || h.includes('driver') ? 65 : 0)
  ]);
  const subCol = findCol(nh, [
    h => (h === 'pega subcategory' || h === 'subcategory' || h === 'sub category' ? 100 : 0),
    h => (h.includes('subcategor') || h.includes('sub category') ? 85 : 0)
  ]);
  const agentCol = findCol(nh, [
    h => (h === 'agent name' ? 100 : 0),
    h => (h === 'agent' || h === 'representative' || h === 'rep name' ? 90 : 0),
    h => (h.includes('agent') && !h.includes('id') && !h.includes('resolution') ? 75 : 0)
  ]);
  const queueCol = findCol(nh, [
    h => (h === 'queue name' || h === 'queue' ? 100 : 0),
    h => (h.includes('queue') ? 80 : 0)
  ]);
  const dateCol = findCol(nh, [
    h => (h === 'date' || h === 'created date' ? 100 : 0),
    h => (h.includes('date') && !h.includes('refresh') ? 75 : 0)
  ]);
  const ahtCol = findCol(nh, [
    h => (h === 'aht' || h === 'handle time' || h === 'avg handle time' || h === 'voice answered aht' ? 100 : 0),
    h => (h.includes('aht') || h.includes('handle time') || h.includes('duration') ? 80 : 0)
  ]);
  const q1Col = findCol(nh, [
    h => (h === 'q1 - knowledge' || h === 'q1 knowledge' ? 100 : 0),
    h => (h.includes('knowledge') ? 80 : 0)
  ]);
  const q2Col = findCol(nh, [
    h => (h === 'q2 - courtesy' || h === 'q2 courtesy' ? 100 : 0),
    h => (h.includes('courtesy') ? 80 : 0)
  ]);
  const csatCol = findCol(nh, [
    h => (h === 'csat' || h === 'voice csat' || h === 'eoc' ? 100 : 0),
    h => (h.includes('csat') && !h.includes('count') ? 80 : 0)
  ]);
  const fcrCol = findCol(nh, [
    h => (h === 'q3 - fcr' || h === 'q3 fcr' || h === 'fcr' || h === 'voice fcr' ? 100 : 0),
    h => (h.includes('fcr') ? 80 : 0)
  ]);
  const volCol = findCol(nh, [
    h => (h === 'calls' || h === 'volume' || h === 'count' || h === 'cases' ? 100 : 0),
    h => (h.includes('calls answered') || h.includes('total calls') ? 90 : 0)
  ]);

  const dateSet = new Set<string>();
  const agentSet = new Set<string>();
  const queueSet = new Set<string>();

  type Acc = {
    category: string;
    subcategory: string;
    volume: number;
    ahtSum: number;
    ahtCnt: number;
    csatSum: number;
    csatCnt: number;
    fcrPass: number;
    fcrTotal: number;
    fcrPctSum: number;
    fcrPctCnt: number;
    agents: Map<string, number>;
  };

  const groups = new Map<string, Acc>();
  let matchedRows = 0;
  const searchLower = (filters.search || '').trim().toLowerCase();

  for (const row of rows) {
    if (!row || row.length === 0) continue;
    const rawDate = dateCol !== null ? (row[dateCol] || '').trim() : '';
    const dKey = rawDate ? normalizeSurveyDateKey(rawDate).key : '';
    const rawAgent = agentCol !== null ? (row[agentCol] || '').trim() : '';
    const agentName = rawAgent ? resolveCanonicalAgentName(rawAgent) : '';
    const queue = queueCol !== null ? (row[queueCol] || '').trim() : '';
    const category = (catCol !== null ? (row[catCol] || '').trim() : '') || 'Uncategorized';
    const subcategory = subCol !== null ? (row[subCol] || '').trim() : '';

    if (dKey && dKey !== 'unknown') dateSet.add(dKey);
    if (agentName) agentSet.add(agentName);
    if (queue) queueSet.add(queue);

    if (filters.date && filters.date !== 'ALL' && dKey !== filters.date) continue;
    if (filters.agent && filters.agent !== 'ALL' && agentName !== filters.agent) continue;
    if (filters.queue && filters.queue !== 'ALL' && queue !== filters.queue) continue;
    if (
      searchLower &&
      !`${category} ${subcategory} ${agentName} ${queue}`.toLowerCase().includes(searchLower)
    ) {
      continue;
    }

    matchedRows++;
    const key = `${category}|||${subcategory}`;
    let acc = groups.get(key);
    if (!acc) {
      acc = {
        category,
        subcategory,
        volume: 0,
        ahtSum: 0,
        ahtCnt: 0,
        csatSum: 0,
        csatCnt: 0,
        fcrPass: 0,
        fcrTotal: 0,
        fcrPctSum: 0,
        fcrPctCnt: 0,
        agents: new Map()
      };
      groups.set(key, acc);
    }

    const vol = volCol !== null ? parseNumericValue(row[volCol] || '') || 1 : 1;
    acc.volume += vol;

    if (ahtCol !== null) {
      const ahtSec = parseDurationSeconds(row[ahtCol] || '');
      if (ahtSec !== null && ahtSec > 0 && ahtSec < 36000) {
        acc.ahtSum += ahtSec;
        acc.ahtCnt++;
      }
    }

    const q1 = q1Col !== null ? parseNumericValue(row[q1Col] || '') : null;
    const q2 = q2Col !== null ? parseNumericValue(row[q2Col] || '') : null;
    const directCsat = csatCol !== null ? parseNumericValue(row[csatCol] || '') : null;
    let rowCsat: number | null = null;
    if (q1 !== null && q1 >= 1 && q1 <= 5 && q2 !== null && q2 >= 1 && q2 <= 5) {
      rowCsat = (q1 + q2) / 2;
    } else if (directCsat !== null && directCsat >= 1 && directCsat <= 5) {
      rowCsat = directCsat;
    }
    if (rowCsat !== null) {
      acc.csatSum += rowCsat;
      acc.csatCnt++;
    }

    if (fcrCol !== null) {
      const rawFcr = (row[fcrCol] || '').trim();
      const bucket = classifyFcrResponse(rawFcr);
      if (bucket) {
        acc.fcrTotal++;
        if (bucket === 'Q1') acc.fcrPass++;
      } else {
        const num = parseNumericValue(rawFcr);
        if (num !== null && num >= 0 && num <= 100) {
          acc.fcrPctSum += rawFcr.includes('%') || num > 1 ? num : num * 100;
          acc.fcrPctCnt++;
        }
      }
    }

    if (agentName) {
      acc.agents.set(agentName, (acc.agents.get(agentName) || 0) + vol);
    }
  }

  const summaryRows: CategorySummaryRow[] = Array.from(groups.values())
    .map(acc => ({
      category: acc.category,
      subcategory: acc.subcategory,
      volume: Math.round(acc.volume),
      avgAhtSec: acc.ahtCnt > 0 ? Math.round(acc.ahtSum / acc.ahtCnt) : null,
      avgCsat: acc.csatCnt > 0 ? Number((acc.csatSum / acc.csatCnt).toFixed(2)) : null,
      fcrPct:
        acc.fcrTotal > 0
          ? Number(((acc.fcrPass / acc.fcrTotal) * 100).toFixed(1))
          : acc.fcrPctCnt > 0
          ? Number((acc.fcrPctSum / acc.fcrPctCnt).toFixed(1))
          : null,
      topAgents: Array.from(acc.agents.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([name, count]) => ({ name, count: Math.round(count) }))
    }))
    .sort((a, b) => b.volume - a.volume);

  const topAhtOutliers = [...summaryRows]
    .filter(r => r.avgAhtSec !== null)
    .sort((a, b) => (b.avgAhtSec ?? 0) - (a.avgAhtSec ?? 0))
    .slice(0, 3);

  const topCsatOutliers = [...summaryRows]
    .filter(r => r.avgCsat !== null)
    .sort((a, b) => (a.avgCsat ?? 5) - (b.avgCsat ?? 5) || b.volume - a.volume)
    .slice(0, 3);

  const topFcrOutliers = [...summaryRows]
    .filter(r => r.fcrPct !== null)
    .sort((a, b) => (a.fcrPct ?? 100) - (b.fcrPct ?? 100) || b.volume - a.volume)
    .slice(0, 3);

  return {
    totalRows: rows.length,
    matchedRows,
    availableDates: Array.from(dateSet).sort().reverse(),
    availableAgents: Array.from(agentSet).sort(),
    availableQueues: Array.from(queueSet).sort(),
    rows: summaryRows,
    topAhtOutliers,
    topCsatOutliers,
    topFcrOutliers
  };
}

export interface TransferDestinationRow {
  destination: string;
  bucket: 'Survey Flow' | 'Destination Queue' | 'Blank / Unmapped';
  count: number;
  pct: number;
  topAgents: Array<{ name: string; count: number }>;
}

export interface TransferAgentRow {
  agentName: string;
  totalTransfers: number;
  surveyFlowCount: number;
  queueTransferCount: number;
  blankCount: number;
  nonSurveyPct: number;
}

export interface TransferAnalysis {
  totalRows: number;
  matchedRows: number;
  surveyFlowCount: number;
  queueTransferCount: number;
  blankCount: number;
  availableDates: string[];
  availableAgents: string[];
  availableQueues: string[];
  destinations: TransferDestinationRow[];
  byAgent: TransferAgentRow[];
}

export function analyzeTransferCsv(
  rawContent: string,
  filters: { date?: string; agent?: string; queue?: string; search?: string } = {}
): TransferAnalysis {
  const { headers, rows } = parseRawCsvText(rawContent);
  const nh = headers.map(normHeader);

  const agentCol = findCol(nh, [
    h => (h === 'agent name' || h === 'transferring agent' ? 100 : 0),
    h => (h === 'agent' || h === 'user' || h === 'representative' ? 90 : 0),
    h => (h.includes('agent') && !h.includes('id') ? 75 : 0)
  ]);
  const queueCol = findCol(nh, [
    h => (h === 'queue name' || h === 'source queue' || h === 'queue' ? 100 : 0),
    h => (h.includes('queue') && !h.includes('dest') && !h.includes('target') && !h.includes('to') ? 85 : 0)
  ]);
  const destCol = findCol(nh, [
    h =>
      h.includes('transfer to') ||
      h.includes('destination') ||
      h.includes('target queue') ||
      h.includes('transferred to') ||
      h.includes('transfer queue')
        ? 100
        : 0,
    h => (h.includes('transfer') && !h.includes('%') && !h.includes('rate') && !h.includes('count') ? 75 : 0)
  ]);
  const dateCol = findCol(nh, [
    h => (h === 'date' || h === 'created date' || h === 'interaction date' ? 100 : 0),
    h => (h.includes('date') && !h.includes('refresh') ? 75 : 0)
  ]);

  const dateSet = new Set<string>();
  const agentSet = new Set<string>();
  const queueSet = new Set<string>();

  const destMap = new Map<
    string,
    {
      destination: string;
      bucket: 'Survey Flow' | 'Destination Queue' | 'Blank / Unmapped';
      count: number;
      agents: Map<string, number>;
    }
  >();
  const agentMap = new Map<
    string,
    { total: number; survey: number; queue: number; blank: number }
  >();

  let matchedRows = 0;
  let surveyFlowCount = 0;
  let queueTransferCount = 0;
  let blankCount = 0;
  const searchLower = (filters.search || '').trim().toLowerCase();

  for (const row of rows) {
    if (!row || row.length === 0) continue;
    const rawDate = dateCol !== null ? (row[dateCol] || '').trim() : '';
    const dKey = rawDate ? normalizeSurveyDateKey(rawDate).key : '';
    const rawAgent = agentCol !== null ? (row[agentCol] || '').trim() : '';
    const agentName = rawAgent ? resolveCanonicalAgentName(rawAgent) : 'Unassigned';
    const queue = queueCol !== null ? (row[queueCol] || '').trim() : '';
    const rawDest = destCol !== null ? (row[destCol] || '').trim() : '';

    if (dKey && dKey !== 'unknown') dateSet.add(dKey);
    if (agentName !== 'Unassigned') agentSet.add(agentName);
    if (queue) queueSet.add(queue);

    if (filters.date && filters.date !== 'ALL' && dKey !== filters.date) continue;
    if (filters.agent && filters.agent !== 'ALL' && agentName !== filters.agent) continue;
    if (filters.queue && filters.queue !== 'ALL' && queue !== filters.queue) continue;
    if (
      searchLower &&
      !`${rawDest} ${agentName} ${queue}`.toLowerCase().includes(searchLower)
    ) {
      continue;
    }

    matchedRows++;
    const lowerDest = rawDest.toLowerCase();
    let bucket: 'Survey Flow' | 'Destination Queue' | 'Blank / Unmapped';
    let displayDest = rawDest;

    if (!rawDest || lowerDest === 'null' || lowerDest === 'n/a' || lowerDest === '-') {
      bucket = 'Blank / Unmapped';
      displayDest = '(Blank / No Destination)';
      blankCount++;
    } else if (lowerDest.includes('survey') || lowerDest.includes('ivr') || lowerDest.includes('post call')) {
      bucket = 'Survey Flow';
      surveyFlowCount++;
    } else {
      bucket = 'Destination Queue';
      queueTransferCount++;
    }

    const dEntry = destMap.get(displayDest) || {
      destination: displayDest,
      bucket,
      count: 0,
      agents: new Map<string, number>()
    };
    dEntry.count++;
    dEntry.agents.set(agentName, (dEntry.agents.get(agentName) || 0) + 1);
    destMap.set(displayDest, dEntry);

    const aEntry = agentMap.get(agentName) || { total: 0, survey: 0, queue: 0, blank: 0 };
    aEntry.total++;
    if (bucket === 'Survey Flow') aEntry.survey++;
    else if (bucket === 'Destination Queue') aEntry.queue++;
    else aEntry.blank++;
    agentMap.set(agentName, aEntry);
  }

  const destinations: TransferDestinationRow[] = Array.from(destMap.values())
    .map(d => ({
      destination: d.destination,
      bucket: d.bucket,
      count: d.count,
      pct: matchedRows > 0 ? Number(((d.count / matchedRows) * 100).toFixed(1)) : 0,
      topAgents: Array.from(d.agents.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([name, count]) => ({ name, count }))
    }))
    .sort((a, b) => b.count - a.count);

  const byAgent: TransferAgentRow[] = Array.from(agentMap.entries())
    .map(([agentName, a]) => ({
      agentName,
      totalTransfers: a.total,
      surveyFlowCount: a.survey,
      queueTransferCount: a.queue,
      blankCount: a.blank,
      nonSurveyPct:
        a.total > 0 ? Number((((a.queue + a.blank) / a.total) * 100).toFixed(1)) : 0
    }))
    .sort((a, b) => b.queueTransferCount - a.queueTransferCount || b.totalTransfers - a.totalTransfers);

  return {
    totalRows: rows.length,
    matchedRows,
    surveyFlowCount,
    queueTransferCount,
    blankCount,
    availableDates: Array.from(dateSet).sort().reverse(),
    availableAgents: Array.from(agentSet).sort(),
    availableQueues: Array.from(queueSet).sort(),
    destinations,
    byAgent
  };
}
