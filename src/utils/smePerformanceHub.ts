import { AgentProfile } from '../types';
import { parseDurationSeconds, parseNumericValue, parseRawCsvText } from './leaderVaultStorage';
import { classifyFcrResponse, normalizeSurveyDateKey } from './csatDetailForecast';
import { getCanonicalAgentKey, resolveCanonicalAgentName } from './agentDirectory';
import { ParsedCsatSurveyRow } from './bengalsMetricsStore';
import {
  AgentResPhaseIn,
  formatTenureBadge,
  getAgentPlanConfig,
  getTenurePlanFromDays
} from './deamScoringRules';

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

export const TL_DAILY_TASKS: SmeDailyTaskDef[] = [
  {
    id: 'tl_direction',
    title: 'Set the team direction and motivation',
    description: 'Share the shift priorities, target, and recognition or reminder.'
  },
  {
    id: 'tl_attendance',
    title: 'Validate attendance and staffing',
    description: 'Review WFM status, Workday, shrink, stations, leave credits, and coverage.'
  },
  {
    id: 'tl_scores',
    title: 'Review yesterday and MTD performance',
    description: 'Check AHT, CSAT, FCR, resolution, P2P, Take Rate, transfers, leads, and sales.'
  },
  {
    id: 'tl_outliers',
    title: 'Identify outliers and call drivers',
    description: 'Use the scorecard, Category Performance, heatmap, and live wallboard.'
  },
  {
    id: 'tl_listening',
    title: 'Complete scheduled call listening',
    description: 'Listen to the assigned calls and document behavior, impact, and evidence.'
  },
  {
    id: 'tl_coaching',
    title: 'Deliver coaching and QA feedback',
    description: 'Complete planned coaching, QA calibration, and agent commitment.'
  },
  {
    id: 'tl_escalations',
    title: 'Manage escalations and leadership emails',
    description: 'Review NTE, NOD, and required updates for Ops Leadership.'
  },
  {
    id: 'tl_readiness',
    title: 'Check training and process readiness',
    description: 'Review INFO-POPs, VOCs, Pega feedback, and required training completion.'
  },
  {
    id: 'tl_meeting',
    title: 'Run or prepare the scheduled meeting',
    description: 'Complete the agenda, role play, call listening, or information review.'
  },
  {
    id: 'tl_close',
    title: 'Close the shift with actions',
    description: 'Send required reports and record owners, due dates, and next-shift follow-ups.'
  }
];

export const TL_FOCUS_METRICS: string[] = [
  'AHT',
  'FCR',
  'CSAT',
  'Agent Resolution',
  'Take Rate',
  'Transfer to Survey',
  'Transfer Rate',
  'Sales / Leads',
  'QA Process',
  'Attendance'
];

export const TL_FOCUS_ACTIONS: string[] = [
  'Listen to one recent call and document the behavior, impact and next step.',
  'Check live and MTD performance, then send a measurable KPI callout.',
  'Review the agent’s lowest category and validate two related cases.',
  'Complete a quick coaching check-in and record the agent commitment.',
  'Monitor the next two hours and recognize improvement or intervene early.'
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

export interface TlFocusAgentPlan {
  metric: string;
  action: string;
  commitment: string;
  done: boolean;
}

export interface TlCoachingQaEntry {
  coached: boolean;
  qaReviewed: boolean;
  notes: string;
}

export interface TodayPerfRow {
  agentName: string;
  calls: number;
  leads: number;
  sales: number;
  takeRatePct: number | null;
  surveys: number;
  q1Know: number | null;
  q2Court: number | null;
  csat: number | null;
  q1: number;
  q2: number;
  q3: number;
  q4: number;
  fcrPct: number | null;
  agentResPct: number | null;
  ahtSec: number | null;
}

export interface CaseDrilldownRecord {
  id: string;
  date: string;
  agent: string;
  queue: string;
  pegaCase: string;
  interactionId: string;
  category: string;
  subcategory: string;
  destination: string;
  ahtSec: number | null;
  csat: number | null;
  fcrRaw: string;
  amount: number | null;
  comment: string;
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
  // TL Daily Control state
  tlChecks: Record<string, boolean>;
  tlOverrideRestDay?: boolean;
  tlNotes: string;
  tlFocus: Record<string, TlFocusAgentPlan>;
  tlCoachingQa: Record<string, TlCoachingQaEntry>;
  // Uploaded Today's Hourly Performance & Leads records (persisted per date)
  hourlyPerfFileName?: string;
  hourlyPerfRows?: TodayPerfRow[];
  hourlyTrendPoints?: Array<{
    hourKey: string;
    label: string;
    shortLabel: string;
    csat: number;
    fcr: number;
    agentRes: number | null;
    source: 'imported' | 'captured' | 'manual';
  }>;
  todayPerfEntries?: Record<
    string,
    {
      calls: string;
      leads: string;
      sales: string;
      takeRateSurveys: string;
      knowledge: string;
      courteous: string;
      q1: string;
      q2: string;
      q3: string;
      q4: string;
    }
  >;
  leadsUploadFileName?: string;
  leadCases?: CaseDrilldownRecord[];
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

export function getTlSchedule(dateKey: string): { rest: boolean; time: string; reason: string } {
  const dt = new Date(`${dateKey}T12:00:00`);
  if (Number.isNaN(dt.getTime())) {
    return { rest: false, time: '10:00 PM', reason: 'Regular TL shift' };
  }
  const day = dt.getDay();
  if (day === 0 || day === 1) {
    return { rest: true, time: 'Rest day', reason: 'TL rest days: Sunday–Monday' };
  }
  if (day === 4 || day === 5) {
    return { rest: false, time: '8:00 PM', reason: 'SME rest-day coverage' };
  }
  return { rest: false, time: '10:00 PM', reason: 'Regular TL shift' };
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
  const tlCoachingQa: Record<string, TlCoachingQaEntry> = {};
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
    tlCoachingQa[agent.id] = { coached: false, qaReviewed: false, notes: '' };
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
    leadCounts,
    tlChecks: {},
    tlNotes: '',
    tlFocus: {},
    tlCoachingQa
  };
}

export function ensureDayRecord(state: SmeHubPersistedState, dateKey: string): SmeDayRecord {
  const base = createEmptyDayRecord(dateKey);
  const saved = state.days[dateKey];
  if (!saved) return base;

  const mergedAttendance: Record<string, AttendanceEntry> = { ...base.attendance };
  const mergedLeads: Record<string, AgentLeadEntry> = { ...base.leadCounts };
  const mergedCoaching: Record<string, TlCoachingQaEntry> = { ...base.tlCoachingQa };
  for (const agent of SME_TEAM_ROSTER) {
    if (saved.attendance?.[agent.id]) mergedAttendance[agent.id] = saved.attendance[agent.id];
    if (saved.leadCounts?.[agent.id]) {
      mergedLeads[agent.id] = { ...base.leadCounts[agent.id], ...saved.leadCounts[agent.id] };
    }
    if (saved.tlCoachingQa?.[agent.id]) {
      mergedCoaching[agent.id] = { ...base.tlCoachingQa[agent.id], ...saved.tlCoachingQa[agent.id] };
    }
  }

  const mergedHourly: Record<string, HourlyEntry> = { ...base.hourly };
  for (const hr of SHIFT_HOURS) {
    if (saved.hourly?.[hr]) {
      mergedHourly[hr] = { ...base.hourly[hr], ...saved.hourly[hr] };
    }
  }

  const mergedTodayPerf: Record<
    string,
    {
      calls: string;
      leads: string;
      sales: string;
      takeRateSurveys: string;
      knowledge: string;
      courteous: string;
      q1: string;
      q2: string;
      q3: string;
      q4: string;
    }
  > = {};
  for (const agent of SME_TEAM_ROSTER) {
    const emptyRow = {
      calls: '',
      leads: '',
      sales: '',
      takeRateSurveys: '0',
      knowledge: '0.000',
      courteous: '0.000',
      q1: '0',
      q2: '0',
      q3: '0',
      q4: '0'
    };
    mergedTodayPerf[agent.id] = saved.todayPerfEntries?.[agent.id]
      ? { ...emptyRow, ...saved.todayPerfEntries[agent.id] }
      : emptyRow;
  }

  return {
    ...base,
    ...saved,
    checks: { ...saved.checks },
    tlChecks: { ...(saved.tlChecks || {}) },
    tlFocus: { ...(saved.tlFocus || {}) },
    attendance: mergedAttendance,
    hourly: mergedHourly,
    leadCounts: mergedLeads,
    tlCoachingQa: mergedCoaching,
    hourlyTrendPoints: saved.hourlyTrendPoints ? [...saved.hourlyTrendPoints] : [],
    todayPerfEntries: mergedTodayPerf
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

export function getTlFocusPlan(dateKey: string): SmeRosterAgent[] {
  const dt = new Date(`${dateKey}T12:00:00`);
  if (Number.isNaN(dt.getTime())) return [];
  const day = dt.getDay();
  const base = new Date('2026-11-01T12:00:00').getTime();
  const serial = Math.floor((dt.getTime() - base) / 86400000);
  const available = SME_TEAM_ROSTER.filter(
    a => !getAgentLeaveStatus(dateKey, a) && !a.rd.includes(day)
  );
  if (available.length === 0) return [];
  const start = (((serial * 3) % available.length) + available.length) % available.length;
  const result: SmeRosterAgent[] = [];
  for (let step = 0; step < available.length && result.length < Math.min(3, available.length); step++) {
    const item = available[(start + step) % available.length];
    if (!result.some(r => r.id === item.id)) result.push(item);
  }
  return result;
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

export function formatTlSummaryText(dateKey: string, day: SmeDayRecord): string {
  const sched = getTlSchedule(dateKey);
  const tlFocusAgents = getTlFocusPlan(dateKey);
  const completed = TL_DAILY_TASKS.filter(t => day.tlChecks[t.id]).length;
  const coached = SME_TEAM_ROSTER.filter(a => day.tlCoachingQa[a.id]?.coached).length;
  const qa = SME_TEAM_ROSTER.filter(a => day.tlCoachingQa[a.id]?.qaReviewed).length;

  const lines: string[] = [
    `BENGALS TL DAILY CONTROL SUMMARY — ${formatReadableDate(dateKey)}`,
    '============================================================',
    `TL Shift: ${sched.time} (${sched.reason})`,
    `TL Checklist: ${completed}/${TL_DAILY_TASKS.length} completed`,
    `Coaching Coverage: ${coached}/${SME_TEAM_ROSTER.length} | QA Coverage: ${qa}/${SME_TEAM_ROSTER.length}`,
    '',
    'DAILY FOCUS AGENTS:'
  ];

  tlFocusAgents.forEach((a, idx) => {
    const f = day.tlFocus[a.id] || {
      metric: TL_FOCUS_METRICS[idx % TL_FOCUS_METRICS.length],
      action: TL_FOCUS_ACTIONS[idx % TL_FOCUS_ACTIONS.length],
      commitment: '',
      done: false
    };
    lines.push(
      `- [${f.done ? 'DONE' : 'OPEN'}] ${a.name} (${f.metric}): ${f.action}${
        f.commitment ? ` | Commitment: ${f.commitment}` : ''
      }`
    );
  });

  if (day.tlNotes.trim()) {
    lines.push('');
    lines.push('LEADERSHIP NOTES & ACTIONS:');
    lines.push(day.tlNotes.trim());
  }

  return lines.join('\n');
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

// ---------------- Shared CSV Header Helpers ----------------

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

// ---------------- Hourly Performance & Leads File Importers ----------------

export function parseHourlyPerformanceCsv(rawContent: string): TodayPerfRow[] {
  const { headers, rows } = parseRawCsvText(rawContent);
  const nh = headers.map(normHeader);

  const agentCol = findCol(nh, [
    h => (h === 'agent name' || h === 'agent' ? 100 : 0),
    h => (h === 'representative' || h === 'rep name' || h === 'user' ? 90 : 0),
    h => (h.includes('agent') && !h.includes('id') && !h.includes('resolution') ? 75 : 0)
  ]);
  const callsCol = findCol(nh, [
    h => (h === 'calls' || h === 'calls answered' || h === 'voice answered' || h === 'answered' ? 100 : 0),
    h => (h.includes('calls') && !h.includes('per') && !h.includes('$') ? 80 : 0)
  ]);
  const leadsCol = findCol(nh, [
    h => (h === 'leads' || h === 'lead count' || h === 'leads submitted' ? 100 : 0),
    h => (h.includes('lead') && !h.includes('team lead') ? 80 : 0)
  ]);
  const salesCol = findCol(nh, [
    h => (h === 'sales' || h === 'bookings' || h === 'total bookings' || h === 'revenue' ? 100 : 0),
    h => (h.includes('bookings') || h.includes('sales') ? 75 : 0)
  ]);
  const takeRateCol = findCol(nh, [
    h => (h === 'take rate' || h === 'survey take rate' || h === 'take rate %' ? 100 : 0),
    h => (h.includes('take rate') ? 85 : 0)
  ]);
  const surveyCol = findCol(nh, [
    h => (h === 'survey count' || h === 'surveys' || h === 'csat count' ? 100 : 0),
    h => (h.includes('survey') && h.includes('count') ? 85 : 0)
  ]);
  const q1KnowCol = findCol(nh, [
    h => (h === 'knowledge' || h === 'q1 knowledge' || h === 'q1 - knowledge' ? 100 : 0),
    h => (h.includes('knowledge') ? 80 : 0)
  ]);
  const q2CourtCol = findCol(nh, [
    h => (h === 'courteous' || h === 'courtesy' || h === 'q2 courtesy' || h === 'q2 - courtesy' ? 100 : 0),
    h => (h.includes('courtes') ? 80 : 0)
  ]);
  const csatCol = findCol(nh, [
    h => (h === 'csat' || h === 'voice csat' || h === 'eoc' ? 100 : 0),
    h => (h.includes('csat') && !h.includes('count') ? 80 : 0)
  ]);
  const fcrCol = findCol(nh, [
    h => (h === 'fcr' || h === 'fcr %' || h === 'voice fcr' ? 100 : 0),
    h => (h.includes('fcr') && !h.includes('q3') ? 80 : 0)
  ]);
  const resCol = findCol(nh, [
    h => (h === 'agent resolution' || h === 'agent res' || h === 'resolution' ? 100 : 0),
    h => (h.includes('resolution') ? 85 : 0)
  ]);
  const ahtCol = findCol(nh, [
    h => (h === 'aht' || h === 'voice answered aht' || h === 'avg handle time' ? 100 : 0),
    h => (h.includes('aht') || h.includes('handle time') ? 80 : 0)
  ]);
  const q1FcrCol = findCol(nh, [h => (h === 'q1' ? 100 : 0)]);
  const q2FcrCol = findCol(nh, [h => (h === 'q2' ? 100 : 0)]);
  const q3FcrCol = findCol(nh, [h => (h === 'q3' ? 100 : 0)]);
  const q4FcrCol = findCol(nh, [h => (h === 'q4' ? 100 : 0)]);

  if (agentCol === null) return [];

  const result: TodayPerfRow[] = [];
  for (const row of rows) {
    const rawAgent = (row[agentCol] || '').trim();
    if (!rawAgent || /^(total|grand total|team total|average|avg|summary)$/i.test(rawAgent)) continue;
    const agentName = resolveCanonicalAgentName(rawAgent);

    const calls = callsCol !== null ? Math.round(parseNumericValue(row[callsCol] || '') || 0) : 0;
    const leads = leadsCol !== null ? Math.round(parseNumericValue(row[leadsCol] || '') || 0) : 0;
    const sales = salesCol !== null ? parseNumericValue(row[salesCol] || '') || 0 : 0;
    const surveys = surveyCol !== null ? Math.round(parseNumericValue(row[surveyCol] || '') || 0) : 0;

    let takeRatePct: number | null = null;
    if (takeRateCol !== null) {
      const rawTr = (row[takeRateCol] || '').trim();
      const v = parseNumericValue(rawTr);
      if (v !== null) {
        takeRatePct = rawTr.includes('%') || v > 1 ? Number(v.toFixed(1)) : Number((v * 100).toFixed(1));
      }
    } else if (calls > 0 && surveys > 0) {
      takeRatePct = Number(((surveys / calls) * 100).toFixed(1));
    }

    const q1Know = q1KnowCol !== null ? parseNumericValue(row[q1KnowCol] || '') : null;
    const q2Court = q2CourtCol !== null ? parseNumericValue(row[q2CourtCol] || '') : null;
    const directCsat = csatCol !== null ? parseNumericValue(row[csatCol] || '') : null;
    const csat =
      directCsat !== null && directCsat > 0 && directCsat <= 5
        ? Number(directCsat.toFixed(2))
        : q1Know !== null && q2Court !== null
        ? Number(((q1Know + q2Court) / 2).toFixed(2))
        : null;

    const q1 = q1FcrCol !== null ? Math.round(parseNumericValue(row[q1FcrCol] || '') || 0) : 0;
    const q2 = q2FcrCol !== null ? Math.round(parseNumericValue(row[q2FcrCol] || '') || 0) : 0;
    const q3 = q3FcrCol !== null ? Math.round(parseNumericValue(row[q3FcrCol] || '') || 0) : 0;
    const q4 = q4FcrCol !== null ? Math.round(parseNumericValue(row[q4FcrCol] || '') || 0) : 0;
    const fcrDenom = q1 + q2 + q3 + q4;

    let fcrPct: number | null = null;
    if (fcrDenom > 0) {
      fcrPct = Number(((q1 / fcrDenom) * 100).toFixed(1));
    } else if (fcrCol !== null) {
      const rawFcr = (row[fcrCol] || '').trim();
      const v = parseNumericValue(rawFcr);
      if (v !== null) fcrPct = rawFcr.includes('%') || v > 1 ? Number(v.toFixed(1)) : Number((v * 100).toFixed(1));
    }

    let agentResPct: number | null = null;
    if (fcrDenom > 0) {
      agentResPct = Number((((q1 + q2) / fcrDenom) * 100).toFixed(1));
    } else if (resCol !== null) {
      const rawRes = (row[resCol] || '').trim();
      const v = parseNumericValue(rawRes);
      if (v !== null) agentResPct = rawRes.includes('%') || v > 1 ? Number(v.toFixed(1)) : Number((v * 100).toFixed(1));
    }

    const ahtSec = ahtCol !== null ? parseDurationSeconds(row[ahtCol] || '') : null;

    result.push({
      agentName,
      calls,
      leads,
      sales,
      takeRatePct,
      surveys,
      q1Know,
      q2Court,
      csat,
      q1,
      q2,
      q3,
      q4,
      fcrPct,
      agentResPct,
      ahtSec: ahtSec !== null ? Math.round(ahtSec) : null
    });
  }

  return result;
}

export function parseLeadsUploadCsv(rawContent: string): {
  cases: CaseDrilldownRecord[];
  byAgent: Map<string, { leads: number; acqSales: number; renSales: number; calls: number; cases: CaseDrilldownRecord[] }>;
} {
  const { headers, rows } = parseRawCsvText(rawContent);
  const nh = headers.map(normHeader);

  const agentCol = findCol(nh, [
    h => (h === 'agent name' || h === 'agent' || h === 'owner' || h === 'created by' ? 100 : 0),
    h => (h.includes('agent') && !h.includes('id') ? 85 : 0),
    h => (h.includes('rep') || h.includes('user') ? 70 : 0)
  ]);
  const pegaCol = findCol(nh, [
    h => (h === 'pega case' || h === 'case id' || h === 'case number' || h === 'lead id' ? 100 : 0),
    h => (h.includes('case') || h.includes('lead id') || h.includes('ticket') ? 85 : 0)
  ]);
  const interactionCol = findCol(nh, [
    h => (h === 'conversation id' || h === 'interaction id' || h === 'call id' ? 100 : 0),
    h => (h.includes('interaction') || h.includes('conversation') ? 85 : 0)
  ]);
  const dateCol = findCol(nh, [
    h => (h === 'date' || h === 'created date' || h === 'lead date' ? 100 : 0),
    h => (h.includes('date') ? 75 : 0)
  ]);
  const typeCol = findCol(nh, [
    h => (h === 'lead type' || h === 'product' || h === 'category' || h === 'offer' ? 100 : 0),
    h => (h.includes('product') || h.includes('category') || h.includes('service') ? 75 : 0)
  ]);
  const leadsCountCol = findCol(nh, [
    h => (h === 'leads' || h === 'lead count' || h === 'leads submitted' ? 100 : 0)
  ]);
  const acqCol = findCol(nh, [
    h => (h.includes('acq') || h === 'sales' || h === 'amount' || h === 'revenue' || h === 'bookings' ? 95 : 0)
  ]);
  const renCol = findCol(nh, [
    h => (h.includes('ren') || h.includes('renewal') ? 95 : 0)
  ]);
  const callsCol = findCol(nh, [
    h => (h === 'calls' || h === 'calls answered' ? 95 : 0)
  ]);
  const notesCol = findCol(nh, [
    h => (h === 'notes' || h === 'comment' || h === 'comments' || h === 'status' ? 90 : 0)
  ]);

  const cases: CaseDrilldownRecord[] = [];
  const byAgent = new Map<
    string,
    { leads: number; acqSales: number; renSales: number; calls: number; cases: CaseDrilldownRecord[] }
  >();

  rows.forEach((row, idx) => {
    if (!row || row.length === 0) return;
    const rawAgent = agentCol !== null ? (row[agentCol] || '').trim() : '';
    if (!rawAgent || /^(total|grand total|team total|summary)$/i.test(rawAgent)) return;
    const agentName = resolveCanonicalAgentName(rawAgent);
    const key = getCanonicalAgentKey(agentName);

    const leadCount = leadsCountCol !== null ? Math.round(parseNumericValue(row[leadsCountCol] || '') || 0) : 1;
    const acq = acqCol !== null ? parseNumericValue(row[acqCol] || '') || 0 : 0;
    const ren = renCol !== null ? parseNumericValue(row[renCol] || '') || 0 : 0;
    const calls = callsCol !== null ? Math.round(parseNumericValue(row[callsCol] || '') || 0) : 0;
    const pegaCase = pegaCol !== null ? (row[pegaCol] || '').trim() : '';
    const interactionId = interactionCol !== null ? (row[interactionCol] || '').trim() : '';
    const rawDate = dateCol !== null ? (row[dateCol] || '').trim() : '';
    const category = typeCol !== null ? (row[typeCol] || '').trim() : 'Lead';
    const comment = notesCol !== null ? (row[notesCol] || '').trim() : '';

    const rec: CaseDrilldownRecord = {
      id: `lead-${idx}-${pegaCase || interactionId || idx}`,
      date: rawDate ? normalizeSurveyDateKey(rawDate).key : '',
      agent: agentName,
      queue: '',
      pegaCase,
      interactionId,
      category,
      subcategory: '',
      destination: '',
      ahtSec: null,
      csat: null,
      fcrRaw: '',
      amount: acq + ren > 0 ? acq + ren : null,
      comment
    };

    cases.push(rec);

    const existing = byAgent.get(key) || { leads: 0, acqSales: 0, renSales: 0, calls: 0, cases: [] };
    existing.leads += leadCount;
    existing.acqSales += acq;
    existing.renSales += ren;
    existing.calls += calls;
    existing.cases.push(rec);
    byAgent.set(key, existing);
  });

  return { cases, byAgent };
}

// ---------------- Forecasted Score, Surveys Needed & Take Rate Outliers ----------------

export interface AgentForecastRow {
  agentName: string;
  tenureLabel: string;
  callsAnswered: number;
  currentSurveys: number;
  currentCsat: number;
  csatTarget: number;
  currentFcrPct: number;
  currentAgentResPct: number;
  resTarget: number;
  currentTakeRatePct: number;
  takeRateTarget: number;
  plannedNewSurveys: number;
  forecastCsat: number;
  forecastAgentResPct: number;
  forecastTakeRatePct: number;
  surveysNeededForCsat: number;
  surveysNeededForRes: number;
  surveysNeededForTakeRate: number;
  takeRateGapPct: number;
  isTakeRateOutlier: boolean;
}

export function buildForecastAndSurveysNeeded(params: {
  mergedAgents: AgentProfile[];
  csatRows: ParsedCsatSurveyRow[];
  todayPerfRows?: TodayPerfRow[];
  plannedSurveysByAgent: Record<string, number>;
  phaseIn?: AgentResPhaseIn;
}): {
  rows: AgentForecastRow[];
  takeRateOutliers: AgentForecastRow[];
} {
  const { mergedAgents, csatRows, todayPerfRows = [], plannedSurveysByAgent, phaseIn = 'dec_26' } = params;

  // Compute exact MTD survey sums from csatRows when available
  const csatStatsMap = new Map<
    string,
    { surveys: number; csatSum: number; csatCnt: number; resPass: number; resTotal: number }
  >();
  for (const r of csatRows) {
    if (!r.agentName || r.agentName === 'Unassigned') continue;
    const key = getCanonicalAgentKey(r.agentName);
    const acc = csatStatsMap.get(key) || {
      surveys: 0,
      csatSum: 0,
      csatCnt: 0,
      resPass: 0,
      resTotal: 0
    };
    acc.surveys++;
    if (r.q1Knowledge !== null && r.q2Courtesy !== null) {
      acc.csatSum += (r.q1Knowledge + r.q2Courtesy) / 2;
      acc.csatCnt++;
    } else if (r.q1Knowledge !== null || r.q2Courtesy !== null) {
      acc.csatSum += (r.q1Knowledge ?? r.q2Courtesy) as number;
      acc.csatCnt++;
    }
    if (r.fcrBucket) {
      acc.resTotal++;
      if (r.fcrBucket === 'Q1' || r.fcrBucket === 'Q2') acc.resPass++;
    }
    csatStatsMap.set(key, acc);
  }

  const todayMap = new Map<string, TodayPerfRow>();
  for (const t of todayPerfRows) {
    todayMap.set(getCanonicalAgentKey(t.agentName), t);
  }

  const rows: AgentForecastRow[] = mergedAgents
    .filter(a => a.callsAnswered > 0 || a.csatCount > 0)
    .map(agent => {
      const key = getCanonicalAgentKey(agent.name);
      const plan = getTenurePlanFromDays(agent.tenureDays ?? 365);
      const cfg = getAgentPlanConfig(plan, phaseIn);
      const csatTarget = plan === 'nh_0_30' ? 4.86 : plan === 'nh_31_90' ? 4.9 : 4.93;
      const resTarget = cfg.qualifiers.agentResMin;
      const takeRateTarget = cfg.qualifiers.takeRateMin;

      const csatAcc = csatStatsMap.get(key);
      const today = todayMap.get(key);

      const baseCalls = agent.callsAnswered + (today?.calls || 0);
      const baseSurveys = (csatAcc?.surveys || agent.csatCount || Math.round((agent.takeRate / 100) * agent.callsAnswered)) + (today?.surveys || 0);

      const baseCsatCnt = (csatAcc?.csatCnt || agent.csatCount || baseSurveys) + (today?.csat !== null && today?.surveys ? today.surveys : 0);
      const baseCsatSum =
        (csatAcc && csatAcc.csatCnt > 0 ? csatAcc.csatSum : agent.voiceCsat * (agent.csatCount || Math.max(1, baseSurveys))) +
        (today?.csat !== null && today?.surveys ? today.csat * today.surveys : 0);
      const currentCsat = baseCsatCnt > 0 ? Number((baseCsatSum / baseCsatCnt).toFixed(2)) : agent.voiceCsat;

      const baseResTotal = (csatAcc?.resTotal || agent.fcrTotal || baseSurveys) + (today ? today.q1 + today.q2 + today.q3 + today.q4 : 0);
      const baseResPass =
        (csatAcc && csatAcc.resTotal > 0
          ? csatAcc.resPass
          : (agent.voiceAgentResolution / 100) * (agent.fcrTotal || Math.max(1, baseSurveys))) +
        (today ? today.q1 + today.q2 : 0);
      const currentAgentResPct =
        baseResTotal > 0 ? Number(((baseResPass / baseResTotal) * 100).toFixed(1)) : agent.voiceAgentResolution;

      const currentTakeRatePct =
        today?.takeRatePct !== null && today?.takeRatePct !== undefined && today.calls > 0
          ? Number((((((agent.takeRate / 100) * agent.callsAnswered) + ((today.takeRatePct / 100) * today.calls)) / Math.max(1, baseCalls)) * 100).toFixed(1))
          : agent.takeRate;

      const planned = Math.max(0, Math.round(plannedSurveysByAgent[key] ?? 0));

      // Forecast assumes planned new surveys are 5.0 CSAT & Resolved (Q1)
      const forecastCsat =
        baseCsatCnt + planned > 0
          ? Number(((baseCsatSum + planned * 5) / (baseCsatCnt + planned)).toFixed(2))
          : currentCsat;

      const forecastAgentResPct =
        baseResTotal + planned > 0
          ? Number((((baseResPass + planned) / (baseResTotal + planned)) * 100).toFixed(1))
          : currentAgentResPct;

      const estCurrentTakeSurveys = (currentTakeRatePct / 100) * baseCalls;
      const forecastTakeRatePct =
        baseCalls > 0
          ? Number((((estCurrentTakeSurveys + planned) / (baseCalls + planned)) * 100).toFixed(1))
          : currentTakeRatePct;

      // Exact surveys needed (assuming 5.0 / Q1 perfect responses)
      let surveysNeededForCsat = 0;
      if (currentCsat < csatTarget && 5 - csatTarget > 0) {
        surveysNeededForCsat = Math.max(
          0,
          Math.ceil((csatTarget * baseCsatCnt - baseCsatSum) / (5 - csatTarget))
        );
      }

      let surveysNeededForRes = 0;
      if (currentAgentResPct < resTarget && 100 - resTarget > 0) {
        const resFrac = resTarget / 100;
        surveysNeededForRes = Math.max(
          0,
          Math.ceil((resFrac * baseResTotal - baseResPass) / (1 - resFrac))
        );
      }

      let surveysNeededForTakeRate = 0;
      if (currentTakeRatePct < takeRateTarget && 100 - takeRateTarget > 0 && baseCalls > 0) {
        const trFrac = takeRateTarget / 100;
        surveysNeededForTakeRate = Math.max(
          0,
          Math.ceil((trFrac * baseCalls - estCurrentTakeSurveys) / (1 - trFrac))
        );
      }

      const takeRateGapPct = Number((currentTakeRatePct - takeRateTarget).toFixed(1));

      return {
        agentName: agent.name,
        tenureLabel: formatTenureBadge(agent.tenureDays ?? 365),
        callsAnswered: baseCalls,
        currentSurveys: baseSurveys,
        currentCsat,
        csatTarget,
        currentFcrPct: agent.voiceFcr,
        currentAgentResPct,
        resTarget,
        currentTakeRatePct,
        takeRateTarget,
        plannedNewSurveys: planned,
        forecastCsat,
        forecastAgentResPct,
        forecastTakeRatePct,
        surveysNeededForCsat,
        surveysNeededForRes,
        surveysNeededForTakeRate,
        takeRateGapPct,
        isTakeRateOutlier: currentTakeRatePct < takeRateTarget
      };
    })
    .sort((a, b) => a.currentCsat - b.currentCsat);

  const takeRateOutliers = [...rows]
    .filter(r => r.callsAnswered > 0)
    .sort((a, b) => a.takeRateGapPct - b.takeRateGapPct || a.currentTakeRatePct - b.currentTakeRatePct)
    .slice(0, 5);

  return { rows, takeRateOutliers };
}

// ---------------- Call Categories & Transfer CSV Analyzers (with Case/Interaction Drilldown) ----------------

export interface CategorySummaryRow {
  category: string;
  subcategory: string;
  volume: number;
  avgAhtSec: number | null;
  avgCsat: number | null;
  fcrPct: number | null;
  topAgents: Array<{ name: string; count: number }>;
  cases: CaseDrilldownRecord[];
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
  const pegaCol = findCol(nh, [
    h => (h === 'pega case' || h === 'case number' || h === 'case id' ? 100 : 0),
    h => (h.includes('pega') && h.includes('case') ? 95 : 0),
    h => (h.includes('case') && h.includes('id') ? 85 : 0)
  ]);
  const interactionCol = findCol(nh, [
    h => (h === 'conversation id' || h === 'interaction id' ? 100 : 0),
    h => (h.includes('conversation id') || h.includes('interaction id') ? 95 : 0),
    h => (h.includes('interaction') && h.includes('hyperlink') ? 70 : 0)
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
  const commentCol = findCol(nh, [
    h => (h === 'q4 - comment' || h === 'q4 comment' || h === 'comment' ? 100 : 0),
    h => (h.includes('comment') || h.includes('notes') ? 80 : 0)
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
    cases: CaseDrilldownRecord[];
  };

  const groups = new Map<string, Acc>();
  let matchedRows = 0;
  const searchLower = (filters.search || '').trim().toLowerCase();

  rows.forEach((row, idx) => {
    if (!row || row.length === 0) return;
    const rawDate = dateCol !== null ? (row[dateCol] || '').trim() : '';
    const dKey = rawDate ? normalizeSurveyDateKey(rawDate).key : '';
    const rawAgent = agentCol !== null ? (row[agentCol] || '').trim() : '';
    const agentName = rawAgent ? resolveCanonicalAgentName(rawAgent) : '';
    const queue = queueCol !== null ? (row[queueCol] || '').trim() : '';
    const category = (catCol !== null ? (row[catCol] || '').trim() : '') || 'Uncategorized';
    const subcategory = subCol !== null ? (row[subCol] || '').trim() : '';
    const pegaCase = pegaCol !== null ? (row[pegaCol] || '').trim() : '';
    const interactionId = interactionCol !== null ? (row[interactionCol] || '').trim() : '';
    const comment = commentCol !== null ? (row[commentCol] || '').trim() : '';

    if (dKey && dKey !== 'unknown') dateSet.add(dKey);
    if (agentName) agentSet.add(agentName);
    if (queue) queueSet.add(queue);

    if (filters.date && filters.date !== 'ALL' && dKey !== filters.date) return;
    if (filters.agent && filters.agent !== 'ALL' && agentName !== filters.agent) return;
    if (filters.queue && filters.queue !== 'ALL' && queue !== filters.queue) return;
    if (
      searchLower &&
      !`${category} ${subcategory} ${agentName} ${queue} ${pegaCase} ${interactionId}`
        .toLowerCase()
        .includes(searchLower)
    ) {
      return;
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
        agents: new Map(),
        cases: []
      };
      groups.set(key, acc);
    }

    const vol = volCol !== null ? parseNumericValue(row[volCol] || '') || 1 : 1;
    acc.volume += vol;

    let rowAhtSec: number | null = null;
    if (ahtCol !== null) {
      const ahtSec = parseDurationSeconds(row[ahtCol] || '');
      if (ahtSec !== null && ahtSec > 0 && ahtSec < 36000) {
        acc.ahtSum += ahtSec;
        acc.ahtCnt++;
        rowAhtSec = Math.round(ahtSec);
      }
    }

    const q1 = q1Col !== null ? parseNumericValue(row[q1Col] || '') : null;
    const q2 = q2Col !== null ? parseNumericValue(row[q2Col] || '') : null;
    const directCsat = csatCol !== null ? parseNumericValue(row[csatCol] || '') : null;
    let rowCsat: number | null = null;
    if (q1 !== null && q1 >= 1 && q1 <= 5 && q2 !== null && q2 >= 1 && q2 <= 5) {
      rowCsat = Number(((q1 + q2) / 2).toFixed(2));
    } else if (directCsat !== null && directCsat >= 1 && directCsat <= 5) {
      rowCsat = Number(directCsat.toFixed(2));
    }
    if (rowCsat !== null) {
      acc.csatSum += rowCsat;
      acc.csatCnt++;
    }

    const rawFcr = fcrCol !== null ? (row[fcrCol] || '').trim() : '';
    if (rawFcr) {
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

    if (acc.cases.length < 300) {
      acc.cases.push({
        id: `cat-${idx}`,
        date: dKey || rawDate,
        agent: agentName || 'Unassigned',
        queue,
        pegaCase,
        interactionId,
        category,
        subcategory,
        destination: '',
        ahtSec: rowAhtSec,
        csat: rowCsat,
        fcrRaw: rawFcr,
        amount: null,
        comment
      });
    }
  });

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
        .map(([name, count]) => ({ name, count: Math.round(count) })),
      cases: acc.cases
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
  cases: CaseDrilldownRecord[];
}

export interface TransferAgentRow {
  agentName: string;
  totalTransfers: number;
  surveyFlowCount: number;
  queueTransferCount: number;
  blankCount: number;
  nonSurveyPct: number;
  cases: CaseDrilldownRecord[];
  queueCases: CaseDrilldownRecord[];
  blankCases: CaseDrilldownRecord[];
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
  topQueueTransferAgents: TransferAgentRow[];
  topQueueDestinations: TransferDestinationRow[];
  topBlankTransferAgents: TransferAgentRow[];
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
  const pegaCol = findCol(nh, [
    h => (h === 'pega case' || h === 'case number' || h === 'case id' ? 100 : 0),
    h => (h.includes('case') && h.includes('id') ? 85 : 0)
  ]);
  const interactionCol = findCol(nh, [
    h => (h === 'conversation id' || h === 'interaction id' ? 100 : 0),
    h => (h.includes('conversation') || h.includes('interaction') ? 85 : 0)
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
      cases: CaseDrilldownRecord[];
    }
  >();
  const agentMap = new Map<
    string,
    {
      total: number;
      survey: number;
      queue: number;
      blank: number;
      cases: CaseDrilldownRecord[];
      queueCases: CaseDrilldownRecord[];
      blankCases: CaseDrilldownRecord[];
    }
  >();

  let matchedRows = 0;
  let surveyFlowCount = 0;
  let queueTransferCount = 0;
  let blankCount = 0;
  const searchLower = (filters.search || '').trim().toLowerCase();

  rows.forEach((row, idx) => {
    if (!row || row.length === 0) return;
    const rawDate = dateCol !== null ? (row[dateCol] || '').trim() : '';
    const dKey = rawDate ? normalizeSurveyDateKey(rawDate).key : '';
    const rawAgent = agentCol !== null ? (row[agentCol] || '').trim() : '';
    const agentName = rawAgent ? resolveCanonicalAgentName(rawAgent) : 'Unassigned';
    const queue = queueCol !== null ? (row[queueCol] || '').trim() : '';
    const rawDest = destCol !== null ? (row[destCol] || '').trim() : '';
    const pegaCase = pegaCol !== null ? (row[pegaCol] || '').trim() : '';
    const interactionId = interactionCol !== null ? (row[interactionCol] || '').trim() : '';

    if (dKey && dKey !== 'unknown') dateSet.add(dKey);
    if (agentName !== 'Unassigned') agentSet.add(agentName);
    if (queue) queueSet.add(queue);

    if (filters.date && filters.date !== 'ALL' && dKey !== filters.date) return;
    if (filters.agent && filters.agent !== 'ALL' && agentName !== filters.agent) return;
    if (filters.queue && filters.queue !== 'ALL' && queue !== filters.queue) return;
    if (
      searchLower &&
      !`${rawDest} ${agentName} ${queue} ${pegaCase} ${interactionId}`
        .toLowerCase()
        .includes(searchLower)
    ) {
      return;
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

    const caseRec: CaseDrilldownRecord = {
      id: `tr-${idx}`,
      date: dKey || rawDate,
      agent: agentName,
      queue,
      pegaCase,
      interactionId,
      category: bucket,
      subcategory: '',
      destination: displayDest,
      ahtSec: null,
      csat: null,
      fcrRaw: '',
      amount: null,
      comment: ''
    };

    const dEntry = destMap.get(displayDest) || {
      destination: displayDest,
      bucket,
      count: 0,
      agents: new Map<string, number>(),
      cases: []
    };
    dEntry.count++;
    dEntry.agents.set(agentName, (dEntry.agents.get(agentName) || 0) + 1);
    if (dEntry.cases.length < 300) dEntry.cases.push(caseRec);
    destMap.set(displayDest, dEntry);

    const aEntry = agentMap.get(agentName) || {
      total: 0,
      survey: 0,
      queue: 0,
      blank: 0,
      cases: [],
      queueCases: [],
      blankCases: []
    };
    aEntry.total++;
    if (aEntry.cases.length < 300) aEntry.cases.push(caseRec);
    if (bucket === 'Survey Flow') {
      aEntry.survey++;
    } else if (bucket === 'Destination Queue') {
      aEntry.queue++;
      if (aEntry.queueCases.length < 300) aEntry.queueCases.push(caseRec);
    } else {
      aEntry.blank++;
      if (aEntry.blankCases.length < 300) aEntry.blankCases.push(caseRec);
    }
    agentMap.set(agentName, aEntry);
  });

  const destinations: TransferDestinationRow[] = Array.from(destMap.values())
    .map(d => ({
      destination: d.destination,
      bucket: d.bucket,
      count: d.count,
      pct: matchedRows > 0 ? Number(((d.count / matchedRows) * 100).toFixed(1)) : 0,
      topAgents: Array.from(d.agents.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([name, count]) => ({ name, count })),
      cases: d.cases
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
        a.total > 0 ? Number((((a.queue + a.blank) / a.total) * 100).toFixed(1)) : 0,
      cases: a.cases,
      queueCases: a.queueCases,
      blankCases: a.blankCases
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
    byAgent,
    topQueueTransferAgents: byAgent.filter(a => a.queueTransferCount > 0).slice(0, 3),
    topQueueDestinations: destinations.filter(d => d.bucket === 'Destination Queue').slice(0, 3),
    topBlankTransferAgents: [...byAgent]
      .filter(a => a.blankCount > 0)
      .sort((a, b) => b.blankCount - a.blankCount)
      .slice(0, 3)
  };
}
