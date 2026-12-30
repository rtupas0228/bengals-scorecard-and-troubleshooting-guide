export interface AgentProfile {
  id: string;
  name: string;
  avatar?: string;
  tenureDays?: number;
  tenureYears?: number;
  
  // Voice Metrics
  callsAnswered: number;
  aht: number; // in seconds
  voiceAnsweredAht: number;
  voiceAnswered: number;
  fcrResolved: number;
  fcrTotal: number;
  voiceFcr: number;
  voiceAgentResolution: number;

  // CSAT Metrics
  csatPoints: number;
  csatCount: number;
  voiceCsat: number;
  pegaCasesCount: number;
  q1Knowledge: number;
  q2Courtesy: number;

  // Conversion & Take Rate
  takeRate: number;
  takeRateConverted: number;
  takeRateTotal: number;
  payToPerformance: number;
  transferPercent: number;
  transferToSurveyPercent: number;

  // Sales ($ ACQ & $ REN)
  salesAcq: number;
  salesAcqRunning: number;
  salesAcqNeeded: number;
  acqPerCall?: number;
  salesRen: number;
  salesRenRunning: number;
  salesRenNeeded: number;
  bookings?: number;

  // Leads & Opportunities
  leads: number;
  leadCountRunning: number;
  leadTarget: number;
  optys?: number;

  // Surveys
  surveysNeededMtd: number;
  surveysNeededForVRR: number;
  surveysNeededForFCR: number;
  surveysNeededForEOC?: number;

  // Attendance & Custom
  absentCount: number;
  lateCount: number;
  customAchievement?: string;
  notes?: string;
}

export interface YesterdayStats extends AgentProfile {}

export interface TroubleshootingGuide {
  id: string;
  category: 'Brands & Migration' | 'Account Recovery & ACF' | 'Email Auth (SPF/DKIM/DMARC)' | 'Cloud Mail' | 'DNS & ADNS' | 'Accounts & Merging' | 'Telephony & Audio' | 'Tools & CRM' | 'Leads & Sales' | 'CSAT & Survey' | 'Escalation';
  title: string;
  symptoms: string[];
  steps: string[];
  escalationPath?: string;
}

export type SpielCategory = 'fcr' | 'outage' | 'lead' | 'sales_acq' | 'sales_ren' | 'survey';

export interface CallSpiel {
  id: string;
  category: SpielCategory;
  categoryLabel: string;
  title: string;
  triggerContext: string;
  objective: string;
  script: string;
  proTip: string;
  bestPracticeKey: string;
  tags: string[];
}

export type CaseStatus = 'Resolved' | 'Follow-up Needed' | 'Escalated' | 'Sale Closed' | 'Transferred';

export interface CaseHistoryItem {
  id: string;
  agentId: string;
  agentName: string;
  createdAt: string; // ISO string
  displayDate: string; // Formatted date & time
  ticketNumber: string;
  domainName: string;
  callerName: string;
  phoneNumber: string;
  authn: string;
  issue: string;
  resolution: string;
  trustpilot?: string;
  upsell?: string;
  leads?: string;
  surveySpiel?: string;
  acqAmount?: number;
  renewalAmount?: number;
  rawNote: string;
  status: CaseStatus;
  tags: string[];
}

export type LeaderCsvCategory =
  | 'yesterday'
  | 'mtd'
  | 'csat_detail'
  | 'call_categories'
  | 'transfer_raw'
  | 'wow'
  | 'dod';

export interface LeaderCsvFileRecord {
  id: string;
  fileName: string;
  category: LeaderCsvCategory;
  reportDate: string;
  notes: string;
  fileSize: number;
  uploadedAt: string;
  headers: string[];
  rowCount: number;
  delimiter: ',' | '\t' | ';';
  rawContent: string;
  storageScope?: 'cloud' | 'local';
  uploadedByUid?: string;
  uploadedByName?: string;
}

