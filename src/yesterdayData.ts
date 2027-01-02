import { AgentProfile } from './types';

export const AGENT_CALL_NOTE_TEMPLATE = `Ticket Number: 
Phone Number: 
Caller's Name: 
Domain Name: 
Authn: Y/N
Issue: 
Resolution: 
Trustpilot: 
Upsell: Y/N
Leads: Y/N
Survey Spiel: Y/N
ACQ: $0.00
Renewal: $0.00`;

/**
 * Official DEAM Voice KPI Scorecard - MTD Score (2026-12-01 to 2026-12-31 · Jan 2 Final Export)
 * Total Calls: 2,156 | AHT: 1,225s | CSAT: 4.92 | FCR: 81.10% | Agent Res: 87.60% | P2P: 87.80% | Transfer: 16.20% | XFER2SURVEY: 50.60% | Take Rate: 30.80%
 * Post-Recoup Revenue: Bookings $36,272 ($16.82/call) | ACQ + CROSS $8,166 ($3.79/call) | REN $28,106 ($13.04/call)
 */
export interface OfficialMtdScorecardRow {
  id: string;
  displayName: string;
  canonicalName: string;
  tenureDays: number;
  tenureYears: number;
  voiceAnswered: number;
  voiceAnsweredAht: number;
  voiceCsat: number;
  voiceFcr: number;
  voiceAgentResolution: number;
  payToPerformance: number;
  transferPercent: number;
  transferToSurveyPercent: number;
  voiceAnsweredTakeRate: number;
  bookings: number;
  acqCross: number;
  acqPerCall: number;
  ren: number;
}

export const OFFICIAL_MTD_SCORECARD_ROWS: OfficialMtdScorecardRow[] = [
  {
    id: 'agent-boris',
    displayName: 'Boris Dabandan',
    canonicalName: 'Boris Dabandan',
    tenureDays: 153,
    tenureYears: 0.4,
    voiceAnswered: 254,
    voiceAnsweredAht: 1523,
    voiceCsat: 4.92,
    voiceFcr: 73.70,
    voiceAgentResolution: 84.20,
    payToPerformance: 91.00,
    transferPercent: 14.30,
    transferToSurveyPercent: 56.80,
    voiceAnsweredTakeRate: 39.80,
    bookings: 8342,
    acqCross: 1919,
    acqPerCall: 7.56,
    ren: 6423
  },
  {
    id: 'agent-brylle',
    displayName: 'Brylle Omeres',
    canonicalName: 'Brylle Justine Omeres',
    tenureDays: 118,
    tenureYears: 0.3,
    voiceAnswered: 384,
    voiceAnsweredAht: 1049,
    voiceCsat: 4.98,
    voiceFcr: 89.30,
    voiceAgentResolution: 93.90,
    payToPerformance: 90.00,
    transferPercent: 14.50,
    transferToSurveyPercent: 55.60,
    voiceAnsweredTakeRate: 34.90,
    bookings: 8408,
    acqCross: 2265,
    acqPerCall: 5.90,
    ren: 6143
  },
  {
    id: 'agent-chris',
    displayName: 'Chad Gentica',
    canonicalName: 'Chris Jibriel Gentica',
    tenureDays: 118,
    tenureYears: 0.3,
    voiceAnswered: 176,
    voiceAnsweredAht: 1050,
    voiceCsat: 4.80,
    voiceFcr: 65.50,
    voiceAgentResolution: 72.70,
    payToPerformance: 85.40,
    transferPercent: 21.10,
    transferToSurveyPercent: 58.40,
    voiceAnsweredTakeRate: 33.00,
    bookings: 6757,
    acqCross: 1259,
    acqPerCall: 7.15,
    ren: 5498
  },
  {
    id: 'agent-4',
    displayName: 'Dave Puno',
    canonicalName: 'Dave Puno',
    tenureDays: 216,
    tenureYears: 0.6,
    voiceAnswered: 242,
    voiceAnsweredAht: 1035,
    voiceCsat: 4.85,
    voiceFcr: 82.70,
    voiceAgentResolution: 90.70,
    payToPerformance: 78.60,
    transferPercent: 16.50,
    transferToSurveyPercent: 53.30,
    voiceAnsweredTakeRate: 33.10,
    bookings: 3705,
    acqCross: 795,
    acqPerCall: 3.29,
    ren: 2909
  },
  {
    id: 'agent-6',
    displayName: 'Edden-Mae Judilla',
    canonicalName: 'Edden-Mae Judilla',
    tenureDays: 237,
    tenureYears: 0.6,
    voiceAnswered: 0,
    voiceAnsweredAht: 0,
    voiceCsat: 0.00,
    voiceFcr: 0.00,
    voiceAgentResolution: 0.00,
    payToPerformance: 0.00,
    transferPercent: 0.00,
    transferToSurveyPercent: 0.00,
    voiceAnsweredTakeRate: 0.00,
    bookings: 0,
    acqCross: 0,
    acqPerCall: 0.00,
    ren: 0
  },
  {
    id: 'agent-wrhinnon',
    displayName: 'Ivan Azcuna',
    canonicalName: 'Wrhinnon Ivanhoe Azcuna',
    tenureDays: 153,
    tenureYears: 0.4,
    voiceAnswered: 280,
    voiceAnsweredAht: 1025,
    voiceCsat: 4.85,
    voiceFcr: 86.80,
    voiceAgentResolution: 92.50,
    payToPerformance: 88.30,
    transferPercent: 19.50,
    transferToSurveyPercent: 48.80,
    voiceAnsweredTakeRate: 19.30,
    bookings: 1534,
    acqCross: 45,
    acqPerCall: 0.16,
    ren: 1489
  },
  {
    id: 'agent-2',
    displayName: 'Jake Versoza',
    canonicalName: 'Christopher Jake Versoza',
    tenureDays: 216,
    tenureYears: 0.6,
    voiceAnswered: 272,
    voiceAnsweredAht: 1115,
    voiceCsat: 4.96,
    voiceFcr: 79.80,
    voiceAgentResolution: 86.20,
    payToPerformance: 88.50,
    transferPercent: 15.40,
    transferToSurveyPercent: 55.60,
    voiceAnsweredTakeRate: 37.50,
    bookings: 3455,
    acqCross: 1068,
    acqPerCall: 3.93,
    ren: 2387
  },
  {
    id: 'agent-8',
    displayName: 'Jay Sumayang',
    canonicalName: 'Jay Ann Sumayang',
    tenureDays: 321,
    tenureYears: 0.9,
    voiceAnswered: 0,
    voiceAnsweredAht: 0,
    voiceCsat: 0.00,
    voiceFcr: 0.00,
    voiceAgentResolution: 0.00,
    payToPerformance: 0.00,
    transferPercent: 0.00,
    transferToSurveyPercent: 0.00,
    voiceAnsweredTakeRate: 0.00,
    bookings: 0,
    acqCross: 0,
    acqPerCall: 0.00,
    ren: 0
  },
  {
    id: 'agent-jera',
    displayName: 'Jera Bargamento',
    canonicalName: 'Jera Bargamento',
    tenureDays: 90,
    tenureYears: 0.2,
    voiceAnswered: 313,
    voiceAnsweredAht: 1424,
    voiceCsat: 4.87,
    voiceFcr: 78.90,
    voiceAgentResolution: 86.00,
    payToPerformance: 88.10,
    transferPercent: 14.30,
    transferToSurveyPercent: 34.50,
    voiceAnsweredTakeRate: 18.80,
    bookings: 2733,
    acqCross: 408,
    acqPerCall: 1.30,
    ren: 2325
  },
  {
    id: 'agent-carlo',
    displayName: 'Carlo Baynosa',
    canonicalName: 'Carlo Baynosa',
    tenureDays: 90,
    tenureYears: 0.2,
    voiceAnswered: 235,
    voiceAnsweredAht: 1617,
    voiceCsat: 4.98,
    voiceFcr: 85.70,
    voiceAgentResolution: 88.60,
    payToPerformance: 91.00,
    transferPercent: 17.20,
    transferToSurveyPercent: 42.40,
    voiceAnsweredTakeRate: 31.90,
    bookings: 1338,
    acqCross: 407,
    acqPerCall: 1.73,
    ren: 931
  }
];

export const OFFICIAL_MTD_SCORECARD_TOTAL = {
  voiceAnswered: 2156,
  voiceAnsweredAht: 1225,
  voiceCsat: 4.92,
  voiceFcr: 81.10,
  voiceAgentResolution: 87.60,
  payToPerformance: 87.80,
  transferPercent: 16.20,
  transferToSurveyPercent: 50.60,
  voiceAnsweredTakeRate: 30.80,
  bookings: 36272,
  bookingsPerCall: 16.82,
  acqCross: 8166,
  acqPerCall: 3.79,
  ren: 28106,
  renPerCall: 13.04
};

export const YESTERDAY_STATS_PRESETS: AgentProfile[] = [
  {
    id: 'agent-boris',
    name: 'Boris Dabandan',
    tenureDays: 153,
    tenureYears: 0.4,
    callsAnswered: 254,
    aht: 1523,
    voiceAnsweredAht: 1523,
    voiceAnswered: 254,
    fcrResolved: 73.70,
    fcrTotal: 100,
    voiceFcr: 73.70,
    voiceAgentResolution: 84.20,
    csatPoints: 4.92,
    csatCount: 101,
    voiceCsat: 4.92,
    pegaCasesCount: 101,
    q1Knowledge: 4.864,
    q2Courtesy: 4.976,
    takeRate: 39.80,
    takeRateConverted: 39.80,
    takeRateTotal: 100,
    payToPerformance: 91.00,
    transferPercent: 14.30,
    transferToSurveyPercent: 56.80,
    salesAcq: 1919,
    salesAcqRunning: 1919,
    salesAcqNeeded: -664.00,
    acqPerCall: 7.56,
    salesRen: 6423,
    salesRenRunning: 6423,
    salesRenNeeded: 0,
    bookings: 8342,
    leads: 6,
    leadCountRunning: 6,
    leadTarget: 6,
    surveysNeededMtd: 0,
    surveysNeededForVRR: 0,
    surveysNeededForFCR: 0,
    surveysNeededForEOC: 0,
    absentCount: 0,
    lateCount: 0,
    customAchievement: 'Dec 01–31 MTD (153d Tenured): 254 calls, 1,523s AHT, 4.92 CSAT, 84.20% Agent Res, floor-tied 91.00% P2P, floor-best 39.80% Take Rate (KPI Qualified!), $7.56 ACQ/call ($8,342 Bookings).',
    notes: AGENT_CALL_NOTE_TEMPLATE
  },
  {
    id: 'agent-brylle',
    name: 'Brylle Justine Omeres',
    tenureDays: 118,
    tenureYears: 0.3,
    callsAnswered: 384,
    aht: 1049,
    voiceAnsweredAht: 1049,
    voiceAnswered: 384,
    fcrResolved: 89.30,
    fcrTotal: 100,
    voiceFcr: 89.30,
    voiceAgentResolution: 93.90,
    csatPoints: 4.98,
    csatCount: 134,
    voiceCsat: 4.98,
    pegaCasesCount: 134,
    q1Knowledge: 4.960,
    q2Courtesy: 5.000,
    takeRate: 34.90,
    takeRateConverted: 34.90,
    takeRateTotal: 100,
    payToPerformance: 90.00,
    transferPercent: 14.50,
    transferToSurveyPercent: 55.60,
    salesAcq: 2265,
    salesAcqRunning: 2265,
    salesAcqNeeded: 0,
    acqPerCall: 5.90,
    salesRen: 6143,
    salesRenRunning: 6143,
    salesRenNeeded: 0,
    bookings: 8408,
    leads: 1,
    leadCountRunning: 1,
    leadTarget: 6,
    surveysNeededMtd: 0,
    surveysNeededForVRR: 0,
    surveysNeededForFCR: 0,
    surveysNeededForEOC: 0,
    absentCount: 0,
    lateCount: 0,
    customAchievement: 'Dec 01–31 MTD (118d Tenured): Floor-leading 384 calls, 4.98 CSAT, floor-best 89.30% FCR, 93.90% Agent Res, 90.00% P2P, 34.90% Take Rate, $5.90 ACQ/call (floor-best $8,408 Bookings).',
    notes: AGENT_CALL_NOTE_TEMPLATE
  },
  {
    id: 'agent-chris',
    name: 'Chris Jibriel Gentica',
    tenureDays: 118,
    tenureYears: 0.3,
    callsAnswered: 176,
    aht: 1050,
    voiceAnsweredAht: 1050,
    voiceAnswered: 176,
    fcrResolved: 65.50,
    fcrTotal: 100,
    voiceFcr: 65.50,
    voiceAgentResolution: 72.70,
    csatPoints: 4.80,
    csatCount: 58,
    voiceCsat: 4.80,
    pegaCasesCount: 58,
    q1Knowledge: 4.730,
    q2Courtesy: 4.870,
    takeRate: 33.00,
    takeRateConverted: 33.00,
    takeRateTotal: 100,
    payToPerformance: 85.40,
    transferPercent: 21.10,
    transferToSurveyPercent: 58.40,
    salesAcq: 1259,
    salesAcqRunning: 1259,
    salesAcqNeeded: -469.00,
    acqPerCall: 7.15,
    salesRen: 5498,
    salesRenRunning: 5498,
    salesRenNeeded: 0,
    bookings: 6757,
    leads: 0,
    leadCountRunning: 0,
    leadTarget: 6,
    surveysNeededMtd: 0,
    surveysNeededForVRR: 2,
    surveysNeededForFCR: 4,
    surveysNeededForEOC: 0,
    absentCount: 0,
    lateCount: 0,
    customAchievement: 'Dec 01–31 MTD (118d Tenured): 176 calls, 1,050s AHT, 4.80 CSAT, 72.70% Agent Res, 85.40% P2P, 33.00% Take Rate, $7.15 ACQ/call ($6,757 Bookings).',
    notes: AGENT_CALL_NOTE_TEMPLATE
  },
  {
    id: 'agent-4',
    name: 'Dave Puno',
    tenureDays: 216,
    tenureYears: 0.6,
    callsAnswered: 242,
    aht: 1035,
    voiceAnsweredAht: 1035,
    voiceAnswered: 242,
    fcrResolved: 82.70,
    fcrTotal: 100,
    voiceFcr: 82.70,
    voiceAgentResolution: 90.70,
    csatPoints: 4.85,
    csatCount: 80,
    voiceCsat: 4.85,
    pegaCasesCount: 80,
    q1Knowledge: 4.788,
    q2Courtesy: 4.912,
    takeRate: 33.10,
    takeRateConverted: 33.10,
    takeRateTotal: 100,
    payToPerformance: 78.60,
    transferPercent: 16.50,
    transferToSurveyPercent: 53.30,
    salesAcq: 795,
    salesAcqRunning: 795,
    salesAcqNeeded: 540.00,
    acqPerCall: 3.29,
    salesRen: 2909,
    salesRenRunning: 2909,
    salesRenNeeded: 0,
    bookings: 3705,
    leads: 3,
    leadCountRunning: 3,
    leadTarget: 6,
    surveysNeededMtd: 0,
    surveysNeededForVRR: 0,
    surveysNeededForFCR: 0,
    surveysNeededForEOC: 0,
    absentCount: 0,
    lateCount: 0,
    customAchievement: 'Dec 01–31 MTD (216d Tenured): 242 calls, 1,035s AHT, 4.85 CSAT, 90.70% Agent Res, 78.60% P2P, 33.10% Take Rate, $3.29 ACQ/call ($3,705 Bookings).',
    notes: AGENT_CALL_NOTE_TEMPLATE
  },
  {
    id: 'agent-6',
    name: 'Edden-Mae Judilla',
    tenureDays: 237,
    tenureYears: 0.6,
    callsAnswered: 0,
    aht: 0,
    voiceAnsweredAht: 0,
    voiceAnswered: 0,
    fcrResolved: 0,
    fcrTotal: 0,
    voiceFcr: 0,
    voiceAgentResolution: 0,
    csatPoints: 0,
    csatCount: 0,
    voiceCsat: 0,
    pegaCasesCount: 0,
    q1Knowledge: 0,
    q2Courtesy: 0,
    takeRate: 0,
    takeRateConverted: 0,
    takeRateTotal: 0,
    payToPerformance: 0,
    transferPercent: 0,
    transferToSurveyPercent: 0,
    salesAcq: 0,
    salesAcqRunning: 0,
    salesAcqNeeded: 0,
    acqPerCall: 0,
    salesRen: 0,
    salesRenRunning: 0,
    salesRenNeeded: 0,
    bookings: 0,
    leads: 8,
    leadCountRunning: 8,
    leadTarget: 6,
    surveysNeededMtd: 0,
    surveysNeededForVRR: 0,
    surveysNeededForFCR: 0,
    surveysNeededForEOC: 0,
    absentCount: 0,
    lateCount: 0,
    customAchievement: 'Dec 01–31 MTD Voice offline (237d Tenured · 0 calls).',
    notes: AGENT_CALL_NOTE_TEMPLATE
  },
  {
    id: 'agent-wrhinnon',
    name: 'Wrhinnon Ivanhoe Azcuna',
    tenureDays: 153,
    tenureYears: 0.4,
    callsAnswered: 280,
    aht: 1025,
    voiceAnsweredAht: 1025,
    voiceAnswered: 280,
    fcrResolved: 86.80,
    fcrTotal: 100,
    voiceFcr: 86.80,
    voiceAgentResolution: 92.50,
    csatPoints: 4.85,
    csatCount: 54,
    voiceCsat: 4.85,
    pegaCasesCount: 54,
    q1Knowledge: 4.796,
    q2Courtesy: 4.904,
    takeRate: 19.30,
    takeRateConverted: 19.30,
    takeRateTotal: 100,
    payToPerformance: 88.30,
    transferPercent: 19.50,
    transferToSurveyPercent: 48.80,
    salesAcq: 45,
    salesAcqRunning: 45,
    salesAcqNeeded: 1593.00,
    acqPerCall: 0.16,
    salesRen: 1489,
    salesRenRunning: 1489,
    salesRenNeeded: 0,
    bookings: 1534,
    leads: 4,
    leadCountRunning: 4,
    leadTarget: 6,
    surveysNeededMtd: 0,
    surveysNeededForVRR: 0,
    surveysNeededForFCR: 0,
    surveysNeededForEOC: 0,
    absentCount: 0,
    lateCount: 0,
    customAchievement: 'Dec 01–31 MTD (153d Tenured): 280 calls, floor-best 1,025s AHT, 4.85 CSAT, 86.80% FCR, 92.50% Agent Res, 88.30% P2P, 19.30% Take Rate, $0.16 ACQ/call ($1,534 Bookings).',
    notes: AGENT_CALL_NOTE_TEMPLATE
  },
  {
    id: 'agent-2',
    name: 'Christopher Jake Versoza',
    tenureDays: 216,
    tenureYears: 0.6,
    callsAnswered: 272,
    aht: 1115,
    voiceAnsweredAht: 1115,
    voiceAnswered: 272,
    fcrResolved: 79.80,
    fcrTotal: 100,
    voiceFcr: 79.80,
    voiceAgentResolution: 86.20,
    csatPoints: 4.96,
    csatCount: 102,
    voiceCsat: 4.96,
    pegaCasesCount: 102,
    q1Knowledge: 4.931,
    q2Courtesy: 4.989,
    takeRate: 37.50,
    takeRateConverted: 37.50,
    takeRateTotal: 100,
    payToPerformance: 88.50,
    transferPercent: 15.40,
    transferToSurveyPercent: 55.60,
    salesAcq: 1068,
    salesAcqRunning: 1068,
    salesAcqNeeded: 330.00,
    acqPerCall: 3.93,
    salesRen: 2387,
    salesRenRunning: 2387,
    salesRenNeeded: 0,
    bookings: 3455,
    leads: 2,
    leadCountRunning: 2,
    leadTarget: 6,
    surveysNeededMtd: 0,
    surveysNeededForVRR: 0,
    surveysNeededForFCR: 0,
    surveysNeededForEOC: 0,
    absentCount: 0,
    lateCount: 0,
    customAchievement: 'Dec 01–31 MTD (216d Tenured): 272 calls, 1,115s AHT, 4.96 CSAT, 86.20% Agent Res, 88.50% P2P, 37.50% Take Rate (KPI Qualified!), $3.93 ACQ/call ($3,455 Bookings).',
    notes: AGENT_CALL_NOTE_TEMPLATE
  },
  {
    id: 'agent-8',
    name: 'Jay Ann Sumayang',
    tenureDays: 321,
    tenureYears: 0.9,
    callsAnswered: 0,
    aht: 0,
    voiceAnsweredAht: 0,
    voiceAnswered: 0,
    fcrResolved: 0,
    fcrTotal: 0,
    voiceFcr: 0,
    voiceAgentResolution: 0,
    csatPoints: 0,
    csatCount: 0,
    voiceCsat: 0,
    pegaCasesCount: 0,
    q1Knowledge: 0,
    q2Courtesy: 0,
    takeRate: 0,
    takeRateConverted: 0,
    takeRateTotal: 0,
    payToPerformance: 0,
    transferPercent: 0,
    transferToSurveyPercent: 0,
    salesAcq: 0,
    salesAcqRunning: 0,
    salesAcqNeeded: 0,
    acqPerCall: 0,
    salesRen: 0,
    salesRenRunning: 0,
    salesRenNeeded: 0,
    bookings: 0,
    leads: 0,
    leadCountRunning: 0,
    leadTarget: 6,
    surveysNeededMtd: 0,
    surveysNeededForVRR: 0,
    surveysNeededForFCR: 0,
    surveysNeededForEOC: 0,
    absentCount: 0,
    lateCount: 0,
    customAchievement: 'Dec 01–31 MTD Voice offline (321d Tenured · 0 calls).',
    notes: AGENT_CALL_NOTE_TEMPLATE
  },
  {
    id: 'agent-jera',
    name: 'Jera Bargamento',
    tenureDays: 90,
    tenureYears: 0.2,
    callsAnswered: 313,
    aht: 1424,
    voiceAnsweredAht: 1424,
    voiceAnswered: 313,
    fcrResolved: 78.90,
    fcrTotal: 100,
    voiceFcr: 78.90,
    voiceAgentResolution: 86.00,
    csatPoints: 4.87,
    csatCount: 59,
    voiceCsat: 4.87,
    pegaCasesCount: 59,
    q1Knowledge: 4.814,
    q2Courtesy: 4.926,
    takeRate: 18.80,
    takeRateConverted: 18.80,
    takeRateTotal: 100,
    payToPerformance: 88.10,
    transferPercent: 14.30,
    transferToSurveyPercent: 34.50,
    salesAcq: 408,
    salesAcqRunning: 408,
    salesAcqNeeded: 732.00,
    acqPerCall: 1.30,
    salesRen: 2325,
    salesRenRunning: 2325,
    salesRenNeeded: 0,
    bookings: 2733,
    leads: 0,
    leadCountRunning: 0,
    leadTarget: 6,
    surveysNeededMtd: 0,
    surveysNeededForVRR: 0,
    surveysNeededForFCR: 0,
    surveysNeededForEOC: 0,
    absentCount: 0,
    lateCount: 0,
    customAchievement: 'Dec 01–31 MTD (90d · NH 31–90 Plan): 313 calls, 1,424s AHT, 4.87 CSAT, 86.00% Agent Res, 88.10% P2P, floor-tied 14.30% Transfer, 18.80% Take Rate, $1.30 ACQ/call ($2,733 Bookings).',
    notes: AGENT_CALL_NOTE_TEMPLATE
  },
  {
    id: 'agent-carlo',
    name: 'Carlo Baynosa',
    tenureDays: 90,
    tenureYears: 0.2,
    callsAnswered: 235,
    aht: 1617,
    voiceAnsweredAht: 1617,
    voiceAnswered: 235,
    fcrResolved: 85.70,
    fcrTotal: 100,
    voiceFcr: 85.70,
    voiceAgentResolution: 88.60,
    csatPoints: 4.98,
    csatCount: 75,
    voiceCsat: 4.98,
    pegaCasesCount: 75,
    q1Knowledge: 4.960,
    q2Courtesy: 5.000,
    takeRate: 31.90,
    takeRateConverted: 31.90,
    takeRateTotal: 100,
    payToPerformance: 91.00,
    transferPercent: 17.20,
    transferToSurveyPercent: 42.40,
    salesAcq: 407,
    salesAcqRunning: 407,
    salesAcqNeeded: 533.00,
    acqPerCall: 1.73,
    salesRen: 931,
    salesRenRunning: 931,
    salesRenNeeded: 0,
    bookings: 1338,
    leads: 0,
    leadCountRunning: 0,
    leadTarget: 6,
    surveysNeededMtd: 0,
    surveysNeededForVRR: 0,
    surveysNeededForFCR: 0,
    surveysNeededForEOC: 0,
    absentCount: 0,
    lateCount: 0,
    customAchievement: 'Dec 01–31 MTD (90d · NH 31–90 Plan): 235 calls, 1,617s AHT, floor-tied 4.98 CSAT, 85.70% FCR, 88.60% Agent Res, floor-tied 91.00% P2P, 31.90% Take Rate (NH Qualified!), $1.73 ACQ/call ($1,338 Bookings).',
    notes: AGENT_CALL_NOTE_TEMPLATE
  }
];

// Official DEAM Team Target Report from Excel screenshot (image_c766263f.png)
export const OFFICIAL_DEAM_REPORT = {
  deamName: 'Rinalyn Tupas',
  acqTarget: 17333,
  renTarget: 48485,
  totalTarget: 65818 // $17,333 + $48,485
};

export const TEAM_SUMMARY_RUNNING = {
  shiftDate: 'Official MTD Scorecard (2026-12-01 to 2026-12-31 · 2,156 Calls / 1,225s AHT / 4.92 CSAT / 81.10% FCR / 87.60% Agent Res / $36,272 Post-Recoup Bookings)',
  deamName: 'Rinalyn Tupas',
  teamAcqTarget: 17333,
  teamRenTarget: 48485,
  teamTotalTarget: 65818,
  totalCalls: 2156,
  totalSurveys: 664,
  totalLeads: 24,
  totalSalesAcq: 8166,
  totalSalesRen: 28106,
  totalSalesGross: 36272,
  totalSalesNet: 36272,
  acqPerInteraction: 3.79,
  totalPerInteraction: 16.82,
  totalInteractions: 2156,
  totalOrdersCount: 162,
  acqConversionRate: 4.9,
  teamSalesAcqNeededToTarget: 9167,
  teamSalesRenNeededToTarget: 20379,
  teamTotalSalesNeededToTarget: 29546,
  teamSalesAcqNeeded: 94.06,
  teamSalesRenNeeded: 392.04,
  voiceAnsweredAht: 1225,
  voiceCsat: 4.92,
  q1Knowledge: 4.875,
  q2Courtesy: 4.965,
  voiceFcr: 81.10,
  voiceAgentResolution: 87.60,
  payToPerformance: 87.80,
  transferPercent: 16.20,
  transferToSurveyPercent: 50.60,
  voiceAnsweredTakeRate: 30.80,
  surveysNeededForVRR: 35,
  surveysNeededForFCR: 51,
  surveysNeededForEOC: 42
};

// Latest Official 24 Leads Running preset from Excel PivotTable report (Sort by 2 & LEADs from image_0998c0ef.png)
export const OFFICIAL_EXCEL_24_LEADS_MAP: Record<string, number> = {
  'boris dabandan': 6,
  'brylle justine omeres': 1,
  'christopher jake versoza': 2,
  'dave puno': 3,
  'edden-mae judilla': 8,
  'wrhinnon ivanhoe azcuna': 4,
  'janine candice limbaga': 0,
  'jay ann sumayang': 0,
  'jerelyn faith umpad': 0,
  'quennie abegail andales': 0,
  'dennis john caruana': 0,
  'chris jibriel gentica': 0
};

// Previous Official 21 Leads Running preset from Excel PivotTable report (Sort by 2 & LEADs from image_857c79df.png)
export const OFFICIAL_EXCEL_21_LEADS_MAP: Record<string, number> = {
  'boris dabandan': 5,
  'brylle justine omeres': 1,
  'christopher jake versoza': 1,
  'dave puno': 3,
  'edden-mae judilla': 8,
  'wrhinnon ivanhoe azcuna': 3,
  'janine candice limbaga': 0,
  'jay ann sumayang': 0,
  'jerelyn faith umpad': 0,
  'quennie abegail andales': 0,
  'dennis john caruana': 0,
  'chris jibriel gentica': 0
};

// Previous Official 18 Leads Running preset from Excel PivotTable report (Sort by 2 & LEADs from image_46914860.png)
export const OFFICIAL_EXCEL_18_LEADS_MAP: Record<string, number> = {
  'boris dabandan': 5,
  'brylle justine omeres': 1,
  'dave puno': 2,
  'edden-mae judilla': 7,
  'wrhinnon ivanhoe azcuna': 3,
  'christopher jake versoza': 0,
  'janine candice limbaga': 0,
  'jay ann sumayang': 0,
  'jerelyn faith umpad': 0,
  'quennie abegail andales': 0,
  'dennis john caruana': 0,
  'chris jibriel gentica': 0
};

// Previous Official 14 Leads Running preset from Excel PivotTable report (Sort by 2 & LEADs from image_534dad16.png)
export const OFFICIAL_14_LEADS_MAP: Record<string, number> = {
  'boris dabandan': 5,
  'brylle justine omeres': 1,
  'dave puno': 1,
  'edden-mae judilla': 5,
  'wrhinnon ivanhoe azcuna': 2,
  'christopher jake versoza': 0,
  'janine candice limbaga': 0,
  'jay ann sumayang': 0,
  'jerelyn faith umpad': 0,
  'quennie abegail andales': 0,
  'dennis john caruana': 0,
  'chris jibriel gentica': 0
};

// Official 12 Leads Running preset from Excel PivotTable report (Sort by 2 & LEADs from image_c58d3739.png)
export const OFFICIAL_12_LEADS_MAP: Record<string, number> = {
  'boris dabandan': 5,
  'brylle justine omeres': 1,
  'edden-mae judilla': 5,
  'wrhinnon ivanhoe azcuna': 1,
  'christopher jake versoza': 0,
  'dave puno': 0,
  'janine candice limbaga': 0,
  'jay ann sumayang': 0,
  'jerelyn faith umpad': 0,
  'quennie abegail andales': 0,
  'dennis john caruana': 0,
  'chris jibriel gentica': 0
};

// Official 8 Leads Running preset from Excel PivotTable report (Sort by 2 & LEADs from image_e72fac75.png)
export const OFFICIAL_8_LEADS_MAP: Record<string, number> = {
  'boris dabandan': 5,
  'edden-mae judilla': 2,
  'wrhinnon ivanhoe azcuna': 1,
  'christopher jake versoza': 0,
  'dave puno': 0,
  'janine candice limbaga': 0,
  'jay ann sumayang': 0,
  'jerelyn faith umpad': 0,
  'quennie abegail andales': 0,
  'dennis john caruana': 0,
  'brylle justine omeres': 0,
  'chris jibriel gentica': 0
};

// Official 39 Leads Running preset from Excel PivotTable report (Sort by 2 & LEADs from image_232a1395.png)
export const OFFICIAL_39_LEADS_MAP: Record<string, number> = {
  'boris dabandan': 4,
  'christopher jake versoza': 5,
  'dave puno': 5,
  'edden-mae judilla': 12,
  'janine candice limbaga': 1,
  'jay ann sumayang': 4,
  'jerelyn faith umpad': 1,
  'quennie abegail andales': 1,
  'wrhinnon ivanhoe azcuna': 6,
  'dennis john caruana': 0,
  'brylle justine omeres': 0,
  'chris jibriel gentica': 0
};

// Official 35 Leads Running preset from Excel PivotTable report (Sort by 2 & LEADs from image_d130da9c.png)
export const OFFICIAL_35_LEADS_MAP: Record<string, number> = {
  'boris dabandan': 3,
  'christopher jake versoza': 5,
  'dave puno': 5,
  'edden-mae judilla': 12,
  'janine candice limbaga': 1,
  'jay ann sumayang': 3,
  'jerelyn faith umpad': 1,
  'quennie abegail andales': 1,
  'wrhinnon ivanhoe azcuna': 4,
  'dennis john caruana': 0,
  'brylle justine omeres': 0,
  'chris jibriel gentica': 0
};

export const OFFICIAL_LEADS_MAP = OFFICIAL_EXCEL_24_LEADS_MAP;

// Official 28 Leads Running preset from Excel PivotTable report (Sort by 2 & LEADs)
export const OFFICIAL_28_LEADS_MAP: Record<string, number> = {
  'boris dabandan': 2,
  'christopher jake versoza': 3,
  'dave puno': 4,
  'edden-mae judilla': 9,
  'janine candice limbaga': 1,
  'jay ann sumayang': 3,
  'jerelyn faith umpad': 1,
  'quennie abegail andales': 1,
  'wrhinnon ivanhoe azcuna': 4,
  'dennis john caruana': 0
};

// Official 22 Leads Running preset from floor report
export const OFFICIAL_22_LEADS_MAP: Record<string, number> = {
  'christopher jake versoza': 4,
  'dave puno': 2,
  'edden-mae judilla': 8,
  'janine candice limbaga': 2,
  'jay ann sumayang': 3,
  'quennie abegail andales': 1,
  'wrhinnon ivanhoe azcuna': 2,
  'boris dabandan': 0,
  'dennis john caruana': 0,
  'jerelyn faith umpad': 0
};

// Baseline 18 Leads snapshot
export const OFFICIAL_18_LEADS_MAP: Record<string, number> = {
  'christopher jake versoza': 3,
  'dave puno': 1,
  'edden-mae judilla': 8,
  'janine candice limbaga': 1,
  'jay ann sumayang': 3,
  'quennie abegail andales': 1,
  'wrhinnon ivanhoe azcuna': 1,
  'boris dabandan': 0,
  'dennis john caruana': 0,
  'jerelyn faith umpad': 0
};

// Latest Official Verified ACQ Sales & $/Call Report ($6,912 BI header / $6,910.94 exact row sum ACQ + XS, $4.93 $/interaction across 9 active sellers, 75 orders, 1,556 interactions · 4.8% conversion from image_032c0f0b.png)
export const OFFICIAL_EXCEL_6912_ACQ_MAP: Record<string, {
  acq: number;
  orders: number;
  avgOrder: number;
  perInteraction: number;
  tenure: string;
  badge?: string;
}> = {
  'christopher jake versoza': { acq: 1855.00, orders: 16, avgOrder: 116.00, perInteraction: 12.07, tenure: '5 months', badge: '+28%' },
  'boris dabandan': { acq: 1499.00, orders: 13, avgOrder: 115.00, perInteraction: 9.25, tenure: '3 months', badge: '+300%' },
  'brylle justine omeres': { acq: 1380.00, orders: 8, avgOrder: 173.00, perInteraction: 6.40, tenure: '77 days', badge: 'new' },
  'chris jibriel gentica': { acq: 1164.00, orders: 11, avgOrder: 106.00, perInteraction: 7.71, tenure: '77 days', badge: 'new' },
  'dave puno': { acq: 377.00, orders: 8, avgOrder: 47.12, perInteraction: 1.90, tenure: '5 months' },
  'edden-mae judilla': { acq: 279.00, orders: 8, avgOrder: 34.85, perInteraction: 2.99, tenure: '6 months' },
  'wrhinnon ivanhoe azcuna': { acq: 191.00, orders: 6, avgOrder: 31.85, perInteraction: 0.97, tenure: '3 months' },
  'jay ann sumayang': { acq: 85.96, orders: 2, avgOrder: 42.98, perInteraction: 1.12, tenure: '9 months' },
  'janine candice limbaga': { acq: 79.98, orders: 3, avgOrder: 26.66, perInteraction: 0.96, tenure: '5 months' },
  'dennis john caruana': { acq: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' },
  'jerelyn faith umpad': { acq: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' },
  'quennie abegail andales': { acq: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' }
};

// Previous Official Verified ACQ Sales & $/Call Report ($5,646.94 / $5,647 Total ACQ + XS, $4.69 $/interaction across 9 active sellers, 70 orders, 1,367 interactions from image_11974921.png)
export const OFFICIAL_EXCEL_5647_ACQ_MAP: Record<string, {
  acq: number;
  orders: number;
  avgOrder: number;
  perInteraction: number;
  tenure: string;
  badge?: string;
}> = {
  'christopher jake versoza': { acq: 1835.00, orders: 15, avgOrder: 122.00, perInteraction: 14.74, tenure: '5 months', badge: '+19%' },
  'boris dabandan': { acq: 1469.00, orders: 12, avgOrder: 122.00, perInteraction: 9.79, tenure: '3 months', badge: '+893%' },
  'brylle justine omeres': { acq: 892.00, orders: 8, avgOrder: 111.00, perInteraction: 5.10, tenure: '75 days', badge: 'new' },
  'dave puno': { acq: 413.00, orders: 9, avgOrder: 45.89, perInteraction: 2.29, tenure: '5 months' },
  'chris jibriel gentica': { acq: 402.00, orders: 8, avgOrder: 50.26, perInteraction: 2.98, tenure: '75 days' },
  'edden-mae judilla': { acq: 279.00, orders: 8, avgOrder: 34.85, perInteraction: 3.64, tenure: '6 months' },
  'wrhinnon ivanhoe azcuna': { acq: 191.00, orders: 5, avgOrder: 38.22, perInteraction: 1.04, tenure: '3 months' },
  'jay ann sumayang': { acq: 85.96, orders: 2, avgOrder: 42.98, perInteraction: 1.12, tenure: '9 months' },
  'janine candice limbaga': { acq: 79.98, orders: 3, avgOrder: 26.66, perInteraction: 1.11, tenure: '5 months' },
  'dennis john caruana': { acq: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' },
  'jerelyn faith umpad': { acq: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' },
  'quennie abegail andales': { acq: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' }
};

// Latest Official Verified Total Sales Report ($28.9k / $28,934.90 Total across 9 active sellers, 154 orders, 1,556 interactions · 9.9% conversion, $19.21 $/interaction from image_694f838a.png & image_032c0f0b.png)
export const OFFICIAL_EXCEL_28935_TOTAL_MAP: Record<string, {
  total: number;
  acq: number;
  ren: number;
  orders: number;
  avgOrder: number;
  perInteraction: number;
  tenure: string;
  badge?: string;
}> = {
  'chris jibriel gentica': { total: 6140.00, acq: 1164.00, ren: 4976.00, orders: 21, avgOrder: 292.00, perInteraction: 41.11, tenure: '77 days', badge: 'new' },
  'brylle justine omeres': { total: 5688.00, acq: 1380.00, ren: 4308.00, orders: 19, avgOrder: 299.00, perInteraction: 25.37, tenure: '77 days', badge: 'new' },
  'dave puno': { total: 4628.00, acq: 377.00, ren: 4251.00, orders: 29, avgOrder: 160.00, perInteraction: 21.58, tenure: '5 months', badge: '-17%' },
  'boris dabandan': { total: 3964.00, acq: 1499.00, ren: 2465.00, orders: 21, avgOrder: 189.00, perInteraction: 23.62, tenure: '3 months', badge: '+22%' },
  'christopher jake versoza': { total: 3570.00, acq: 1855.00, ren: 1715.00, orders: 26, avgOrder: 137.00, perInteraction: 22.53, tenure: '5 months', badge: '-37%' },
  'edden-mae judilla': { total: 2814.00, acq: 279.00, ren: 2535.00, orders: 15, avgOrder: 188.00, perInteraction: 15.86, tenure: '6 months', badge: '-14%' },
  'wrhinnon ivanhoe azcuna': { total: 1316.00, acq: 191.00, ren: 1125.00, orders: 12, avgOrder: 110.00, perInteraction: 6.65, tenure: '3 months', badge: '-21%' },
  'jay ann sumayang': { total: 649.96, acq: 85.96, ren: 564.00, orders: 7, avgOrder: 92.82, perInteraction: 8.44, tenure: '9 months', badge: '-38%' },
  'janine candice limbaga': { total: 164.94, acq: 79.98, ren: 84.96, orders: 4, avgOrder: 41.24, perInteraction: 1.54, tenure: '5 months' },
  'dennis john caruana': { total: 0.00, acq: 0.00, ren: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' },
  'jerelyn faith umpad': { total: 0.00, acq: 0.00, ren: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' },
  'quennie abegail andales': { total: 0.00, acq: 0.00, ren: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' }
};

// Latest Official Combined Sales Report ($28,934.90 Total: $6,910.94 ACQ [$6,912 BI] + $22,023.96 Renewal from image_694f838a.png & image_032c0f0b.png)
export const OFFICIAL_EXCEL_28935_SALES_MAP: Record<string, { acq: number; ren: number }> = {
  'chris jibriel gentica': { acq: 1164.00, ren: 4976.00 },
  'brylle justine omeres': { acq: 1380.00, ren: 4308.00 },
  'dave puno': { acq: 377.00, ren: 4251.00 },
  'boris dabandan': { acq: 1499.00, ren: 2465.00 },
  'christopher jake versoza': { acq: 1855.00, ren: 1715.00 },
  'edden-mae judilla': { acq: 279.00, ren: 2535.00 },
  'wrhinnon ivanhoe azcuna': { acq: 191.00, ren: 1125.00 },
  'jay ann sumayang': { acq: 85.96, ren: 564.00 },
  'janine candice limbaga': { acq: 79.98, ren: 84.96 },
  'dennis john caruana': { acq: 0.00, ren: 0.00 },
  'jerelyn faith umpad': { acq: 0.00, ren: 0.00 },
  'quennie abegail andales': { acq: 0.00, ren: 0.00 }
};

// Previous Official Verified Total Sales Report ($22.9k / $22,943.90 Total across 9 active sellers, 138 orders, 1,367 interactions · 10% conversion, $17.43 $/interaction from image_3b4946b2.png)
export const OFFICIAL_EXCEL_22944_TOTAL_MAP: Record<string, {
  total: number;
  acq: number;
  ren: number;
  orders: number;
  avgOrder: number;
  perInteraction: number;
  tenure: string;
  badge?: string;
}> = {
  'dave puno': { total: 4499.00, acq: 413.00, ren: 4086.00, orders: 27, avgOrder: 167.00, perInteraction: 23.24, tenure: '5 months', badge: '+31%' },
  'brylle justine omeres': { total: 4409.00, acq: 892.00, ren: 3517.00, orders: 16, avgOrder: 276.00, perInteraction: 23.71, tenure: '75 days', badge: 'new' },
  'chris jibriel gentica': { total: 3097.00, acq: 402.00, ren: 2695.00, orders: 16, avgOrder: 194.00, perInteraction: 22.94, tenure: '75 days', badge: 'new' },
  'christopher jake versoza': { total: 3075.00, acq: 1835.00, ren: 1240.00, orders: 23, avgOrder: 134.00, perInteraction: 24.06, tenure: '5 months', badge: '-47%' },
  'boris dabandan': { total: 2919.00, acq: 1469.00, ren: 1450.00, orders: 19, avgOrder: 154.00, perInteraction: 19.20, tenure: '3 months', badge: '-3.8%' },
  'edden-mae judilla': { total: 2814.00, acq: 279.00, ren: 2535.00, orders: 15, avgOrder: 188.00, perInteraction: 19.29, tenure: '6 months', badge: '+33%' },
  'wrhinnon ivanhoe azcuna': { total: 1316.00, acq: 191.00, ren: 1125.00, orders: 11, avgOrder: 120.00, perInteraction: 7.19, tenure: '3 months', badge: '-12%' },
  'jay ann sumayang': { total: 649.96, acq: 85.96, ren: 564.00, orders: 7, avgOrder: 92.82, perInteraction: 8.44, tenure: '9 months', badge: '-38%' },
  'janine candice limbaga': { total: 164.94, acq: 79.98, ren: 84.96, orders: 4, avgOrder: 41.24, perInteraction: 1.79, tenure: '5 months' },
  'dennis john caruana': { total: 0.00, acq: 0.00, ren: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' },
  'jerelyn faith umpad': { total: 0.00, acq: 0.00, ren: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' },
  'quennie abegail andales': { total: 0.00, acq: 0.00, ren: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' }
};

// Latest Official Combined Sales Report ($22,943.90 Total: $5,646.94 ACQ from image_11974921.png + $17,296.96 Renewal from image_3b4946b2.png)
export const OFFICIAL_EXCEL_22944_SALES_MAP: Record<string, { acq: number; ren: number }> = {
  'dave puno': { acq: 413.00, ren: 4086.00 },
  'brylle justine omeres': { acq: 892.00, ren: 3517.00 },
  'chris jibriel gentica': { acq: 402.00, ren: 2695.00 },
  'christopher jake versoza': { acq: 1835.00, ren: 1240.00 },
  'boris dabandan': { acq: 1469.00, ren: 1450.00 },
  'edden-mae judilla': { acq: 279.00, ren: 2535.00 },
  'wrhinnon ivanhoe azcuna': { acq: 191.00, ren: 1125.00 },
  'jay ann sumayang': { acq: 85.96, ren: 564.00 },
  'janine candice limbaga': { acq: 79.98, ren: 84.96 },
  'dennis john caruana': { acq: 0.00, ren: 0.00 },
  'jerelyn faith umpad': { acq: 0.00, ren: 0.00 },
  'quennie abegail andales': { acq: 0.00, ren: 0.00 }
};

// Previous Combined Sales Report ($17,624.90 Total: $5,646.94 ACQ from image_11974921.png + $11,977.96 Renewal)
export const OFFICIAL_EXCEL_17625_SALES_MAP: Record<string, { acq: number; ren: number }> = {
  'brylle justine omeres': { acq: 892.00, ren: 2432.00 },
  'dave puno': { acq: 413.00, ren: 2479.00 },
  'christopher jake versoza': { acq: 1835.00, ren: 928.00 },
  'edden-mae judilla': { acq: 279.00, ren: 2416.00 },
  'chris jibriel gentica': { acq: 402.00, ren: 1984.00 },
  'boris dabandan': { acq: 1469.00, ren: 609.00 },
  'wrhinnon ivanhoe azcuna': { acq: 191.00, ren: 481.00 },
  'jay ann sumayang': { acq: 85.96, ren: 564.00 },
  'janine candice limbaga': { acq: 79.98, ren: 84.96 },
  'dennis john caruana': { acq: 0.00, ren: 0.00 },
  'jerelyn faith umpad': { acq: 0.00, ren: 0.00 },
  'quennie abegail andales': { acq: 0.00, ren: 0.00 }
};

// Previous Verified ACQ Sales & $/Call Report ($4,633.94 Total ACQ + XS, $5.49 $/interaction across 9 active sellers, 56 orders, 984 interactions from image_671d8062.png)
export const OFFICIAL_EXCEL_4633_ACQ_MAP: Record<string, {
  acq: number;
  orders: number;
  avgOrder: number;
  perInteraction: number;
  tenure: string;
  badge?: string;
}> = {
  'christopher jake versoza': { acq: 1663.00, orders: 13, avgOrder: 128.00, perInteraction: 18.43, tenure: '5 months' },
  'boris dabandan': { acq: 1260.00, orders: 11, avgOrder: 115.00, perInteraction: 13.07, tenure: '3 months', badge: '+1471%' },
  'brylle justine omeres': { acq: 600.00, orders: 5, avgOrder: 120.00, perInteraction: 4.90, tenure: '70 days' },
  'chris jibriel gentica': { acq: 355.00, orders: 7, avgOrder: 50.78, perInteraction: 3.26, tenure: '70 days' },
  'edden-mae judilla': { acq: 279.00, orders: 8, avgOrder: 34.85, perInteraction: 5.13, tenure: '6 months' },
  'wrhinnon ivanhoe azcuna': { acq: 176.00, orders: 3, avgOrder: 58.64, perInteraction: 1.35, tenure: '3 months' },
  'dave puno': { acq: 135.00, orders: 4, avgOrder: 33.63, perInteraction: 1.35, tenure: '5 months' },
  'jay ann sumayang': { acq: 85.96, orders: 2, avgOrder: 42.98, perInteraction: 1.12, tenure: '8 months' },
  'janine candice limbaga': { acq: 79.98, orders: 3, avgOrder: 26.66, perInteraction: 1.63, tenure: '5 months' },
  'dennis john caruana': { acq: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' },
  'jerelyn faith umpad': { acq: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' },
  'quennie abegail andales': { acq: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' }
};

// Previous Verified ACQ Sales Report ($4,630.94 Total ACQ + XS across 9 active sellers from image_1992a02f.png)
export const OFFICIAL_EXCEL_4630_ACQ_MAP: Record<string, {
  acq: number;
  orders: number;
  avgOrder: number;
  perInteraction: number;
  tenure: string;
  badge?: string;
}> = {
  'christopher jake versoza': { acq: 1663.00, orders: 13, avgOrder: 128.00, perInteraction: 24.16, tenure: '5 months' },
  'boris dabandan': { acq: 1260.00, orders: 11, avgOrder: 115.00, perInteraction: 14.84, tenure: '3 months', badge: '+1471%' },
  'brylle justine omeres': { acq: 600.00, orders: 5, avgOrder: 120.00, perInteraction: 6.85, tenure: '69 days' },
  'chris jibriel gentica': { acq: 352.00, orders: 6, avgOrder: 58.75, perInteraction: 3.79, tenure: '69 days' },
  'edden-mae judilla': { acq: 279.00, orders: 8, avgOrder: 34.85, perInteraction: 7.02, tenure: '6 months' },
  'wrhinnon ivanhoe azcuna': { acq: 176.00, orders: 3, avgOrder: 58.64, perInteraction: 1.54, tenure: '3 months' },
  'dave puno': { acq: 135.00, orders: 4, avgOrder: 33.63, perInteraction: 1.57, tenure: '5 months' },
  'jay ann sumayang': { acq: 85.96, orders: 2, avgOrder: 42.98, perInteraction: 1.12, tenure: '8 months' },
  'janine candice limbaga': { acq: 79.98, orders: 3, avgOrder: 26.66, perInteraction: 2.74, tenure: '5 months' },
  'dennis john caruana': { acq: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' },
  'jerelyn faith umpad': { acq: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' },
  'quennie abegail andales': { acq: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' }
};

export const OFFICIAL_EXCEL_ACQ_MAP = OFFICIAL_EXCEL_6912_ACQ_MAP;

// Official Verified Total Sales Report ($16.6k / $16,611.90 Total across 9 active sellers, 99 orders, 984 interactions from image_a1c4ee94.png & image_671d8062.png)
export const OFFICIAL_EXCEL_16612_TOTAL_MAP: Record<string, {
  total: number;
  acq: number;
  ren: number;
  orders: number;
  avgOrder: number;
  perInteraction: number;
  tenure: string;
  badge?: string;
}> = {
  'brylle justine omeres': { total: 3032.00, acq: 600.00, ren: 2432.00, orders: 10, avgOrder: 303.00, perInteraction: 22.66, tenure: '70 days', badge: 'new' },
  'edden-mae judilla': { total: 2695.00, acq: 279.00, ren: 2416.00, orders: 13, avgOrder: 207.00, perInteraction: 26.14, tenure: '6 months', badge: '+50%' },
  'dave puno': { total: 2614.00, acq: 135.00, ren: 2479.00, orders: 15, avgOrder: 174.00, perInteraction: 21.35, tenure: '5 months', badge: '-9.5%' },
  'christopher jake versoza': { total: 2591.00, acq: 1663.00, ren: 928.00, orders: 18, avgOrder: 144.00, perInteraction: 28.00, tenure: '5 months', badge: '-39%' },
  'chris jibriel gentica': { total: 2339.00, acq: 355.00, ren: 1984.00, orders: 13, avgOrder: 180.00, perInteraction: 21.46, tenure: '70 days', badge: 'new' },
  'boris dabandan': { total: 1869.00, acq: 1260.00, ren: 609.00, orders: 14, avgOrder: 133.00, perInteraction: 19.79, tenure: '3 months', badge: '-22%' },
  'wrhinnon ivanhoe azcuna': { total: 657.00, acq: 176.00, ren: 481.00, orders: 5, avgOrder: 131.00, perInteraction: 5.05, tenure: '3 months' },
  'jay ann sumayang': { total: 649.96, acq: 85.96, ren: 564.00, orders: 7, avgOrder: 92.82, perInteraction: 8.44, tenure: '8 months', badge: '-49%' },
  'janine candice limbaga': { total: 164.94, acq: 79.98, ren: 84.96, orders: 4, avgOrder: 41.24, perInteraction: 2.62, tenure: '5 months' },
  'dennis john caruana': { total: 0.00, acq: 0.00, ren: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' },
  'jerelyn faith umpad': { total: 0.00, acq: 0.00, ren: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' },
  'quennie abegail andales': { total: 0.00, acq: 0.00, ren: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' }
};

// Official Combined Sales Report ($16,611.90 Total: $4,633.94 ACQ + $11,977.96 Renewal from image_a1c4ee94.png & image_671d8062.png)
export const OFFICIAL_EXCEL_16612_SALES_MAP: Record<string, { acq: number; ren: number }> = {
  'brylle justine omeres': { acq: 600.00, ren: 2432.00 },
  'edden-mae judilla': { acq: 279.00, ren: 2416.00 },
  'dave puno': { acq: 135.00, ren: 2479.00 },
  'christopher jake versoza': { acq: 1663.00, ren: 928.00 },
  'chris jibriel gentica': { acq: 355.00, ren: 1984.00 },
  'boris dabandan': { acq: 1260.00, ren: 609.00 },
  'wrhinnon ivanhoe azcuna': { acq: 176.00, ren: 481.00 },
  'jay ann sumayang': { acq: 85.96, ren: 564.00 },
  'janine candice limbaga': { acq: 79.98, ren: 84.96 },
  'dennis john caruana': { acq: 0.00, ren: 0.00 },
  'jerelyn faith umpad': { acq: 0.00, ren: 0.00 },
  'quennie abegail andales': { acq: 0.00, ren: 0.00 }
};

// Previous Combined Sales Report ($13,400.90 Total: $4,630.94 ACQ from image_1992a02f.png + $8,769.96 Renewal from image_4306074a.png)
export const OFFICIAL_EXCEL_13401_SALES_MAP: Record<string, { acq: number; ren: number }> = {
  'christopher jake versoza': { acq: 1663.00, ren: 500.00 },
  'boris dabandan': { acq: 1260.00, ren: 391.00 },
  'dave puno': { acq: 135.00, ren: 2141.00 },
  'chris jibriel gentica': { acq: 352.00, ren: 1827.00 },
  'edden-mae judilla': { acq: 279.00, ren: 1601.00 },
  'brylle justine omeres': { acq: 600.00, ren: 1181.00 },
  'jay ann sumayang': { acq: 85.96, ren: 564.00 },
  'wrhinnon ivanhoe azcuna': { acq: 176.00, ren: 481.00 },
  'janine candice limbaga': { acq: 79.98, ren: 84.96 },
  'dennis john caruana': { acq: 0.00, ren: 0.00 },
  'jerelyn faith umpad': { acq: 0.00, ren: 0.00 },
  'quennie abegail andales': { acq: 0.00, ren: 0.00 }
};

// Official Verified ACQ Sales Report ($4,065 Total ACQ + XS across 9 active sellers from image_dc4a01dc.png)
export const OFFICIAL_EXCEL_4065_ACQ_MAP: Record<string, {
  acq: number;
  orders: number;
  avgOrder: number;
  perInteraction: number;
  tenure: string;
}> = {
  'christopher jake versoza': { acq: 1534.00, orders: 12, avgOrder: 128.00, perInteraction: 22.73, tenure: '5 months' },
  'boris dabandan': { acq: 1020.00, orders: 8, avgOrder: 127.00, perInteraction: 14.10, tenure: '3 months' },
  'brylle justine omeres': { acq: 540.00, orders: 3, avgOrder: 180.00, perInteraction: 6.43, tenure: '67 days' },
  'chris jibriel gentica': { acq: 352.00, orders: 6, avgOrder: 58.75, perInteraction: 3.79, tenure: '67 days' },
  'edden-mae judilla': { acq: 237.00, orders: 6, avgOrder: 39.48, perInteraction: 7.50, tenure: '6 months' },
  'wrhinnon ivanhoe azcuna': { acq: 151.00, orders: 2, avgOrder: 75.47, perInteraction: 1.47, tenure: '3 months' },
  'jay ann sumayang': { acq: 85.96, orders: 2, avgOrder: 42.98, perInteraction: 1.12, tenure: '8 months' },
  'janine candice limbaga': { acq: 79.98, orders: 2, avgOrder: 39.99, perInteraction: 2.05, tenure: '5 months' },
  'dave puno': { acq: 64.95, orders: 3, avgOrder: 21.65, perInteraction: 0.88, tenure: '5 months' },
  'dennis john caruana': { acq: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' },
  'jerelyn faith umpad': { acq: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' },
  'quennie abegail andales': { acq: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' }
};

// Official Verified Renewal Sales Report ($8,770.00 Total Renewal across 9 active sellers from image_4306074a.png)
export const OFFICIAL_EXCEL_8770_REN_MAP: Record<string, {
  ren: number;
  orders: number;
  avgOrder: number;
  perInteraction: number;
  tenure: string;
  badge?: string;
}> = {
  'dave puno': { ren: 2141.00, orders: 7, avgOrder: 306.00, perInteraction: 22.08, tenure: '5 months' },
  'chris jibriel gentica': { ren: 1827.00, orders: 5, avgOrder: 365.00, perInteraction: 19.64, tenure: '67 days', badge: 'new' },
  'edden-mae judilla': { ren: 1601.00, orders: 4, avgOrder: 400.00, perInteraction: 21.93, tenure: '6 months' },
  'brylle justine omeres': { ren: 1181.00, orders: 3, avgOrder: 394.00, perInteraction: 14.05, tenure: '67 days' },
  'jay ann sumayang': { ren: 564.00, orders: 6, avgOrder: 93.96, perInteraction: 7.32, tenure: '8 months', badge: '-52%' },
  'christopher jake versoza': { ren: 500.00, orders: 3, avgOrder: 167.00, perInteraction: 6.85, tenure: '5 months' },
  'wrhinnon ivanhoe azcuna': { ren: 481.00, orders: 2, avgOrder: 240.00, perInteraction: 4.67, tenure: '3 months' },
  'boris dabandan': { ren: 391.00, orders: 3, avgOrder: 130.00, perInteraction: 4.66, tenure: '3 months' },
  'janine candice limbaga': { ren: 84.96, orders: 1, avgOrder: 84.96, perInteraction: 2.18, tenure: '5 months' },
  'dennis john caruana': { ren: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' },
  'jerelyn faith umpad': { ren: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' },
  'quennie abegail andales': { ren: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' }
};

// Official Combined Sales Report ($12,834.85 Total: $4,064.89 ACQ from image_dc4a01dc.png + $8,769.96 Renewal from image_4306074a.png)
export const OFFICIAL_EXCEL_12835_SALES_MAP: Record<string, { acq: number; ren: number }> = {
  'dave puno': { acq: 64.95, ren: 2141.00 },
  'chris jibriel gentica': { acq: 352.00, ren: 1827.00 },
  'christopher jake versoza': { acq: 1534.00, ren: 500.00 },
  'edden-mae judilla': { acq: 237.00, ren: 1601.00 },
  'brylle justine omeres': { acq: 540.00, ren: 1181.00 },
  'boris dabandan': { acq: 1020.00, ren: 391.00 },
  'jay ann sumayang': { acq: 85.96, ren: 564.00 },
  'wrhinnon ivanhoe azcuna': { acq: 151.00, ren: 481.00 },
  'janine candice limbaga': { acq: 79.98, ren: 84.96 },
  'dennis john caruana': { acq: 0.00, ren: 0.00 },
  'jerelyn faith umpad': { acq: 0.00, ren: 0.00 },
  'quennie abegail andales': { acq: 0.00, ren: 0.00 }
};

// Official Combined Sales Report ($9,520.89 Total: $4,064.89 ACQ from image_dc4a01dc.png + $5,456.00 Renewal from image_9879d789.png)
export const OFFICIAL_EXCEL_9521_SALES_MAP: Record<string, { acq: number; ren: number }> = {
  'dave puno': { acq: 64.95, ren: 1816.00 },
  'christopher jake versoza': { acq: 1534.00, ren: 307.00 },
  'brylle justine omeres': { acq: 540.00, ren: 1045.00 },
  'edden-mae judilla': { acq: 237.00, ren: 1168.00 },
  'boris dabandan': { acq: 1020.00, ren: 208.00 },
  'chris jibriel gentica': { acq: 352.00, ren: 646.00 },
  'jay ann sumayang': { acq: 85.96, ren: 266.00 },
  'wrhinnon ivanhoe azcuna': { acq: 151.00, ren: 0.00 },
  'janine candice limbaga': { acq: 79.98, ren: 0.00 },
  'dennis john caruana': { acq: 0.00, ren: 0.00 },
  'jerelyn faith umpad': { acq: 0.00, ren: 0.00 },
  'quennie abegail andales': { acq: 0.00, ren: 0.00 }
};

// Official Verified ACQ Sales Report ($3,204.90 Total ACQ + XS across 9 active sellers from image_2308f122.png)
export const OFFICIAL_EXCEL_3204_ACQ_MAP: Record<string, {
  acq: number;
  orders: number;
  avgOrder: number;
  perInteraction: number;
  tenure: string;
}> = {
  'christopher jake versoza': { acq: 1072.00, orders: 8, avgOrder: 134.00, perInteraction: 26.02, tenure: '5 months' },
  'boris dabandan': { acq: 774.00, orders: 5, avgOrder: 155.00, perInteraction: 20.40, tenure: '3 months' },
  'brylle justine omeres': { acq: 540.00, orders: 3, avgOrder: 180.00, perInteraction: 9.31, tenure: '64 days' },
  'chris jibriel gentica': { acq: 260.00, orders: 3, avgOrder: 86.63, perInteraction: 5.20, tenure: '64 days' },
  'edden-mae judilla': { acq: 197.00, orders: 5, avgOrder: 39.38, perInteraction: 9.76, tenure: '6 months' },
  'wrhinnon ivanhoe azcuna': { acq: 151.00, orders: 2, avgOrder: 75.47, perInteraction: 2.43, tenure: '3 months' },
  'jay ann sumayang': { acq: 85.96, orders: 2, avgOrder: 42.98, perInteraction: 1.69, tenure: '8 months' },
  'dave puno': { acq: 64.95, orders: 3, avgOrder: 21.65, perInteraction: 1.63, tenure: '5 months' },
  'janine candice limbaga': { acq: 59.99, orders: 1, avgOrder: 59.99, perInteraction: 3.33, tenure: '5 months' },
  'dennis john caruana': { acq: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' },
  'jerelyn faith umpad': { acq: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' },
  'quennie abegail andales': { acq: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' }
};

// Official Verified Renewal Sales Report ($5,456.00 Total Renewal across 7 active sellers from image_9879d789.png)
export const OFFICIAL_EXCEL_5456_REN_MAP: Record<string, {
  ren: number;
  orders: number;
  avgOrder: number;
  perInteraction: number;
  tenure: string;
}> = {
  'dave puno': { ren: 1816.00, orders: 5, avgOrder: 363.00, perInteraction: 34.92, tenure: '5 months' },
  'edden-mae judilla': { ren: 1168.00, orders: 3, avgOrder: 389.00, perInteraction: 22.45, tenure: '6 months' },
  'brylle justine omeres': { ren: 1045.00, orders: 2, avgOrder: 523.00, perInteraction: 18.02, tenure: '64 days' },
  'chris jibriel gentica': { ren: 646.00, orders: 3, avgOrder: 215.00, perInteraction: 12.93, tenure: '64 days' },
  'christopher jake versoza': { ren: 307.00, orders: 2, avgOrder: 154.00, perInteraction: 6.68, tenure: '5 months' },
  'jay ann sumayang': { ren: 266.00, orders: 3, avgOrder: 88.51, perInteraction: 5.21, tenure: '8 months' },
  'boris dabandan': { ren: 208.00, orders: 2, avgOrder: 104.00, perInteraction: 4.52, tenure: '3 months' },
  'janine candice limbaga': { ren: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: '5 months' },
  'wrhinnon ivanhoe azcuna': { ren: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: '3 months' },
  'dennis john caruana': { ren: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' },
  'jerelyn faith umpad': { ren: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' },
  'quennie abegail andales': { ren: 0.00, orders: 0, avgOrder: 0.00, perInteraction: 0.00, tenure: 'Offline' }
};

// Official Combined Sales Report ($8,660.90 Total: $3,204.90 ACQ from image_2308f122.png + $5,456.00 Renewal from image_9879d789.png)
export const OFFICIAL_EXCEL_8661_SALES_MAP: Record<string, { acq: number; ren: number }> = {
  'dave puno': { acq: 64.95, ren: 1816.00 },
  'edden-mae judilla': { acq: 197.00, ren: 1168.00 },
  'brylle justine omeres': { acq: 540.00, ren: 1045.00 },
  'christopher jake versoza': { acq: 1072.00, ren: 307.00 },
  'boris dabandan': { acq: 774.00, ren: 208.00 },
  'chris jibriel gentica': { acq: 260.00, ren: 646.00 },
  'jay ann sumayang': { acq: 85.96, ren: 266.00 },
  'wrhinnon ivanhoe azcuna': { acq: 151.00, ren: 0.00 },
  'janine candice limbaga': { acq: 59.99, ren: 0.00 },
  'dennis john caruana': { acq: 0.00, ren: 0.00 },
  'jerelyn faith umpad': { acq: 0.00, ren: 0.00 },
  'quennie abegail andales': { acq: 0.00, ren: 0.00 }
};

// Official Combined Sales Report ($8,496.90 Total: $3,204.90 ACQ from image_2308f122.png + $5,292 Renewal from image_886ce107.png)
export const OFFICIAL_EXCEL_8497_SALES_MAP: Record<string, { acq: number; ren: number }> = {
  'christopher jake versoza': { acq: 1072.00, ren: 307.00 },
  'boris dabandan': { acq: 774.00, ren: 340.00 },
  'brylle justine omeres': { acq: 540.00, ren: 1045.00 },
  'chris jibriel gentica': { acq: 260.00, ren: 516.00 },
  'edden-mae judilla': { acq: 197.00, ren: 1168.00 },
  'wrhinnon ivanhoe azcuna': { acq: 151.00, ren: 0.00 },
  'jay ann sumayang': { acq: 85.96, ren: 100.00 },
  'dave puno': { acq: 64.95, ren: 1816.00 },
  'janine candice limbaga': { acq: 59.99, ren: 0.00 },
  'dennis john caruana': { acq: 0.00, ren: 0.00 },
  'jerelyn faith umpad': { acq: 0.00, ren: 0.00 },
  'quennie abegail andales': { acq: 0.00, ren: 0.00 }
};

// Official Verified Excel Sales Report ($8,341.00 Total: $3,049 ACQ / $5,292 Renewal from image_886ce107.png)
export const OFFICIAL_EXCEL_8341_SALES_MAP: Record<string, { acq: number; ren: number }> = {
  'boris dabandan': { acq: 642, ren: 340 },
  'brylle justine omeres': { acq: 480, ren: 1045 },
  'chris jibriel gentica': { acq: 80, ren: 516 },
  'christopher jake versoza': { acq: 1094, ren: 307 },
  'dave puno': { acq: 65, ren: 1816 },
  'dennis john caruana': { acq: 0, ren: 0 },
  'edden-mae judilla': { acq: 391, ren: 1168 },
  'janine candice limbaga': { acq: 60, ren: 0 },
  'jay ann sumayang': { acq: 86, ren: 100 },
  'jerelyn faith umpad': { acq: 0, ren: 0 },
  'quennie abegail andales': { acq: 0, ren: 0 },
  'wrhinnon ivanhoe azcuna': { acq: 151, ren: 0 }
};

// Official Verified Excel Sales Report ($35,787.00 Total: $6,658 ACQ / $29,129 Renewal from image_41fd2fae.png)
export const OFFICIAL_EXCEL_35787_SALES_MAP: Record<string, { acq: number; ren: number }> = {
  'boris dabandan': { acq: 1109, ren: 4182 },
  'brylle justine omeres': { acq: 0, ren: 208 },
  'chris jibriel gentica': { acq: 250, ren: 991 },
  'christopher jake versoza': { acq: 1814, ren: 4922 },
  'dave puno': { acq: 1573, ren: 6631 },
  'dennis john caruana': { acq: 264, ren: 0 },
  'edden-mae judilla': { acq: 1105, ren: 4062 },
  'janine candice limbaga': { acq: 926, ren: 948 },
  'jay ann sumayang': { acq: 183, ren: 1132 },
  'jerelyn faith umpad': { acq: 100, ren: 5149 },
  'quennie abegail andales': { acq: -1939, ren: 183 },
  'wrhinnon ivanhoe azcuna': { acq: 1273, ren: 721 }
};

// Official Verified Excel Sales Report ($34,815.00 Total: $6,204 ACQ / $28,611 Renewal from image_04a70857.png)
export const OFFICIAL_EXCEL_34815_SALES_MAP: Record<string, { acq: number; ren: number }> = {
  'boris dabandan': { acq: 1109, ren: 4115 },
  'brylle justine omeres': { acq: 0, ren: 208 },
  'chris jibriel gentica': { acq: 50, ren: 540 },
  'christopher jake versoza': { acq: 1570, ren: 4922 },
  'dave puno': { acq: 1573, ren: 6631 },
  'dennis john caruana': { acq: 264, ren: 0 },
  'edden-mae judilla': { acq: 1095, ren: 4062 },
  'janine candice limbaga': { acq: 926, ren: 948 },
  'jay ann sumayang': { acq: 183, ren: 1132 },
  'jerelyn faith umpad': { acq: 100, ren: 5149 },
  'quennie abegail andales': { acq: -1939, ren: 183 },
  'wrhinnon ivanhoe azcuna': { acq: 1273, ren: 721 }
};

// Official Verified Excel Sales Report ($27,983.00 Total: $4,738 ACQ / $23,245 Renewal)
export const OFFICIAL_EXCEL_27983_SALES_MAP: Record<string, { acq: number; ren: number }> = {
  'boris dabandan': { acq: 685, ren: 3412 },
  'christopher jake versoza': { acq: 1448, ren: 4215 },
  'dave puno': { acq: 1391, ren: 4746 },
  'dennis john caruana': { acq: 264, ren: 0 },
  'edden-mae judilla': { acq: 627, ren: 2950 },
  'janine candice limbaga': { acq: 879, ren: 948 },
  'jay ann sumayang': { acq: 10, ren: 1045 },
  'jerelyn faith umpad': { acq: 100, ren: 5149 },
  'quennie abegail andales': { acq: -1939, ren: 183 },
  'wrhinnon ivanhoe azcuna': { acq: 1273, ren: 597 }
};

// Official Verified Excel Sales Report ($23,262.00 Total: $3,925 ACQ / $19,337 Renewal)
export const OFFICIAL_EXCEL_23262_SALES_MAP: Record<string, { acq: number; ren: number }> = {
  'boris dabandan': { acq: 424, ren: 3114 },
  'christopher jake versoza': { acq: 1538, ren: 4215 },
  'dave puno': { acq: 1175, ren: 2267 },
  'dennis john caruana': { acq: 264, ren: 0 },
  'edden-mae judilla': { acq: 297, ren: 2127 },
  'janine candice limbaga': { acq: 859, ren: 867 },
  'jay ann sumayang': { acq: 10, ren: 1020 },
  'jerelyn faith umpad': { acq: 100, ren: 5149 },
  'quennie abegail andales': { acq: -1939, ren: 183 },
  'wrhinnon ivanhoe azcuna': { acq: 1197, ren: 395 }
};

// Official Verified Excel Gross Sales Report (~$18.7k / $18,663 Total: $6,165 ACQ / $12,498 Renewal)
export const OFFICIAL_EXCEL_GROSS_SALES_MAP: Record<string, { acq: number; ren: number }> = {
  'boris dabandan': { acq: -92, ren: 570 },
  'christopher jake versoza': { acq: 989, ren: 3190 },
  'dave puno': { acq: 1114, ren: 1142 },
  'dennis john caruana': { acq: 264, ren: 0 },
  'edden-mae judilla': { acq: 219, ren: 1380 },
  'janine candice limbaga': { acq: 545, ren: 223 },
  'jay ann sumayang': { acq: 0, ren: 988 },
  'jerelyn faith umpad': { acq: 90, ren: 4719 },
  'quennie abegail andales': { acq: 1939, ren: 183 },
  'wrhinnon ivanhoe azcuna': { acq: 1097, ren: 103 }
};

// Official Verified Excel Net Sales Report ($14,785 Total: $2,287 ACQ / $12,498 Renewal with -$1,939 clawback)
export const OFFICIAL_EXCEL_NET_SALES_MAP: Record<string, { acq: number; ren: number }> = {
  'boris dabandan': { acq: -92, ren: 570 },
  'christopher jake versoza': { acq: 989, ren: 3190 },
  'dave puno': { acq: 1114, ren: 1142 },
  'dennis john caruana': { acq: 264, ren: 0 },
  'edden-mae judilla': { acq: 219, ren: 1380 },
  'janine candice limbaga': { acq: 545, ren: 223 },
  'jay ann sumayang': { acq: 0, ren: 988 },
  'jerelyn faith umpad': { acq: 90, ren: 4719 },
  'quennie abegail andales': { acq: -1939, ren: 183 },
  'wrhinnon ivanhoe azcuna': { acq: 1097, ren: 103 }
};

// Default official Excel sales report map (pointing to latest verified $28.9k / $28,934.90 Total Sales report from image_694f838a.png)
export const OFFICIAL_EXCEL_SALES_REPORT_MAP = OFFICIAL_EXCEL_28935_SALES_MAP;
export const OFFICIAL_EXCEL_SALES_MAP = OFFICIAL_EXCEL_28935_SALES_MAP;

// Official Verified Excel Scorecard Report (1,575 Calls / 1171 AHT / 4.930 CSAT / 78.90% FCR / 84.80% VRR)
export const OFFICIAL_SCORECARD_1575_MAP: Record<string, {
  calls: number;
  aht: number;
  csat: number;
  fcr: number;
  vrr: number;
  p2p: number;
  xfer: number;
  xferSurv: number;
  takeRate: number;
}> = {
  'boris dabandan': { calls: 156, aht: 1585, csat: 4.960, fcr: 80.50, vrr: 90.20, p2p: 91.10, xfer: 15.10, xferSurv: 50.80, takeRate: 28.80 },
  'christopher jake versoza': { calls: 189, aht: 1105, csat: 4.970, fcr: 90.00, vrr: 92.50, p2p: 87.60, xfer: 19.40, xferSurv: 50.70, takeRate: 22.80 },
  'dave puno': { calls: 223, aht: 975, csat: 4.960, fcr: 85.20, vrr: 88.90, p2p: 88.80, xfer: 21.70, xferSurv: 52.50, takeRate: 25.60 },
  'dennis john caruana': { calls: 48, aht: 1241, csat: 4.930, fcr: 57.10, vrr: 71.40, p2p: 85.90, xfer: 27.10, xferSurv: 56.30, takeRate: 14.60 },
  'edden-mae judilla': { calls: 231, aht: 1086, csat: 4.910, fcr: 68.40, vrr: 84.20, p2p: 88.20, xfer: 20.40, xferSurv: 49.20, takeRate: 24.70 },
  'janine candice limbaga': { calls: 166, aht: 1238, csat: 4.900, fcr: 75.00, vrr: 78.60, p2p: 86.30, xfer: 19.90, xferSurv: 59.70, takeRate: 18.10 },
  'jay ann sumayang': { calls: 133, aht: 1056, csat: 5.000, fcr: 77.80, vrr: 77.80, p2p: 85.30, xfer: 17.00, xferSurv: 55.30, takeRate: 21.80 },
  'jerelyn faith umpad': { calls: 184, aht: 1262, csat: 4.790, fcr: 72.40, vrr: 72.40, p2p: 87.30, xfer: 24.40, xferSurv: 52.30, takeRate: 15.80 },
  'quennie abegail andales': { calls: 44, aht: 823, csat: 4.830, fcr: 88.90, vrr: 88.90, p2p: 89.90, xfer: 15.90, xferSurv: 59.10, takeRate: 20.50 },
  'wrhinnon ivanhoe azcuna': { calls: 201, aht: 1227, csat: 4.970, fcr: 81.80, vrr: 86.40, p2p: 86.70, xfer: 22.70, xferSurv: 49.30, takeRate: 21.90 }
};
// Official Verified Excel Scorecard Report (1,674 Calls / 1156 AHT / 4.91 CSAT / 76.60% FCR / 83.00% VRR)
export const OFFICIAL_SCORECARD_1674_MAP: Record<string, {
  calls: number;
  aht: number;
  csat: number;
  fcr: number;
  vrr: number;
  p2p: number;
  xfer: number;
  xferSurv: number;
  takeRate: number;
}> = {
  'boris dabandan': { calls: 156, aht: 1585, csat: 4.96, fcr: 79.10, vrr: 88.40, p2p: 91.30, xfer: 15.10, xferSurv: 50.80, takeRate: 30.10 },
  'christopher jake versoza': { calls: 223, aht: 1080, csat: 4.96, fcr: 78.30, vrr: 85.00, p2p: 88.40, xfer: 19.10, xferSurv: 51.60, takeRate: 28.30 },
  'dave puno': { calls: 239, aht: 976, csat: 4.97, fcr: 80.90, vrr: 86.80, p2p: 89.00, xfer: 21.20, xferSurv: 53.50, takeRate: 29.70 },
  'dennis john caruana': { calls: 48, aht: 1241, csat: 4.93, fcr: 57.10, vrr: 71.40, p2p: 85.90, xfer: 27.10, xferSurv: 56.30, takeRate: 14.60 },
  'edden-mae judilla': { calls: 244, aht: 1103, csat: 4.92, fcr: 69.00, vrr: 84.50, p2p: 88.40, xfer: 19.90, xferSurv: 49.30, takeRate: 24.20 },
  'janine candice limbaga': { calls: 166, aht: 1238, csat: 4.90, fcr: 73.30, vrr: 76.70, p2p: 86.50, xfer: 19.90, xferSurv: 59.70, takeRate: 19.30 },
  'jay ann sumayang': { calls: 169, aht: 976, csat: 4.72, fcr: 73.20, vrr: 73.20, p2p: 84.30, xfer: 14.50, xferSurv: 55.40, takeRate: 26.60 },
  'jerelyn faith umpad': { calls: 184, aht: 1262, csat: 4.79, fcr: 72.40, vrr: 72.40, p2p: 87.30, xfer: 24.40, xferSurv: 52.30, takeRate: 15.80 },
  'quennie abegail andales': { calls: 44, aht: 823, csat: 4.83, fcr: 88.90, vrr: 88.90, p2p: 89.90, xfer: 15.90, xferSurv: 59.10, takeRate: 20.50 },
  'wrhinnon ivanhoe azcuna': { calls: 201, aht: 1227, csat: 4.97, fcr: 83.30, vrr: 87.50, p2p: 87.00, xfer: 22.70, xferSurv: 49.30, takeRate: 23.90 }
};

// Official Verified Excel Scorecard Report (1,797 Calls / 1167 AHT / 4.91 CSAT / 77.30% FCR / 83.50% VRR)
export const OFFICIAL_SCORECARD_1797_MAP: Record<string, {
  calls: number;
  aht: number;
  csat: number;
  fcr: number;
  vrr: number;
  p2p: number;
  xfer: number;
  xferSurv: number;
  takeRate: number;
}> = {
  'boris dabandan': { calls: 171, aht: 1632, csat: 4.96, fcr: 79.50, vrr: 88.60, p2p: 91.40, xfer: 14.60, xferSurv: 48.20, takeRate: 28.10 },
  'christopher jake versoza': { calls: 253, aht: 1062, csat: 4.96, fcr: 78.70, vrr: 85.20, p2p: 88.80, xfer: 19.10, xferSurv: 50.90, takeRate: 25.30 },
  'dave puno': { calls: 262, aht: 1008, csat: 4.97, fcr: 82.20, vrr: 87.70, p2p: 89.20, xfer: 20.50, xferSurv: 53.00, takeRate: 29.00 },
  'dennis john caruana': { calls: 48, aht: 1241, csat: 4.93, fcr: 57.10, vrr: 71.40, p2p: 85.90, xfer: 27.10, xferSurv: 56.30, takeRate: 14.60 },
  'edden-mae judilla': { calls: 255, aht: 1095, csat: 4.91, fcr: 70.00, vrr: 85.00, p2p: 88.60, xfer: 19.00, xferSurv: 50.20, takeRate: 23.90 },
  'janine candice limbaga': { calls: 185, aht: 1282, csat: 4.91, fcr: 75.00, vrr: 78.10, p2p: 86.80, xfer: 20.70, xferSurv: 57.60, takeRate: 18.40 },
  'jay ann sumayang': { calls: 169, aht: 976, csat: 4.72, fcr: 73.20, vrr: 73.20, p2p: 84.30, xfer: 14.50, xferSurv: 55.40, takeRate: 26.60 },
  'jerelyn faith umpad': { calls: 184, aht: 1262, csat: 4.79, fcr: 72.40, vrr: 72.40, p2p: 87.30, xfer: 24.40, xferSurv: 52.30, takeRate: 15.80 },
  'quennie abegail andales': { calls: 44, aht: 823, csat: 4.83, fcr: 88.90, vrr: 88.90, p2p: 89.90, xfer: 15.90, xferSurv: 59.10, takeRate: 20.50 },
  'wrhinnon ivanhoe azcuna': { calls: 226, aht: 1221, csat: 4.97, fcr: 84.00, vrr: 88.00, p2p: 87.40, xfer: 23.60, xferSurv: 48.50, takeRate: 22.10 }
};

// Official Verified Excel Scorecard Report (1,888 Calls / 1169 AHT / 4.91 CSAT / 77.70% FCR / 83.60% VRR from image_adfb7876.png)
export const OFFICIAL_SCORECARD_1888_MAP: Record<string, {
  calls: number;
  aht: number;
  csat: number;
  fcr: number;
  vrr: number;
  p2p: number;
  xfer: number;
  xferSurv: number;
  takeRate: number;
}> = {
  'boris dabandan': { calls: 184, aht: 1627, csat: 4.96, fcr: 81.30, vrr: 89.60, p2p: 91.50, xfer: 14.60, xferSurv: 47.90, takeRate: 28.30 },
  'christopher jake versoza': { calls: 253, aht: 1062, csat: 4.96, fcr: 78.70, vrr: 85.20, p2p: 88.80, xfer: 19.10, xferSurv: 50.90, takeRate: 25.30 },
  'dave puno': { calls: 280, aht: 1008, csat: 4.96, fcr: 80.20, vrr: 85.20, p2p: 89.20, xfer: 20.20, xferSurv: 53.60, takeRate: 30.70 },
  'dennis john caruana': { calls: 48, aht: 1241, csat: 4.93, fcr: 57.10, vrr: 71.40, p2p: 85.90, xfer: 27.10, xferSurv: 56.30, takeRate: 14.60 },
  'edden-mae judilla': { calls: 271, aht: 1102, csat: 4.92, fcr: 70.10, vrr: 83.60, p2p: 88.70, xfer: 19.50, xferSurv: 50.80, takeRate: 25.10 },
  'janine candice limbaga': { calls: 201, aht: 1281, csat: 4.90, fcr: 74.30, vrr: 80.00, p2p: 87.00, xfer: 21.00, xferSurv: 57.50, takeRate: 18.40 },
  'jay ann sumayang': { calls: 182, aht: 975, csat: 4.73, fcr: 75.00, vrr: 75.00, p2p: 84.50, xfer: 15.00, xferSurv: 55.00, takeRate: 26.40 },
  'jerelyn faith umpad': { calls: 184, aht: 1262, csat: 4.79, fcr: 72.40, vrr: 72.40, p2p: 87.30, xfer: 24.40, xferSurv: 52.30, takeRate: 15.80 },
  'quennie abegail andales': { calls: 44, aht: 823, csat: 4.83, fcr: 88.90, vrr: 88.90, p2p: 89.90, xfer: 15.90, xferSurv: 59.10, takeRate: 20.50 },
  'wrhinnon ivanhoe azcuna': { calls: 241, aht: 1222, csat: 4.97, fcr: 86.20, vrr: 89.70, p2p: 87.40, xfer: 23.00, xferSurv: 49.60, takeRate: 24.10 }
};

// Official Verified Excel Scorecard Report (411 Calls / 1220 AHT / 4.90 CSAT / 77.30% FCR / 83.00% VRR / 88.80% P2P / 15.10% Xfer / 54.30% Xfer2Surv / 23.40% Take Rate from image_61087caf.png)
export const OFFICIAL_SCORECARD_411_MAP: Record<string, {
  calls: number;
  aht: number;
  csat: number;
  fcr: number;
  vrr: number;
  p2p: number;
  xfer: number;
  xferSurv: number;
  takeRate: number;
}> = {
  'boris dabandan': { calls: 47, aht: 1783, csat: 4.71, fcr: 83.30, vrr: 91.70, p2p: 92.80, xfer: 10.40, xferSurv: 43.80, takeRate: 25.50 },
  'brylle justine omeres': { calls: 55, aht: 1130, csat: 4.88, fcr: 75.00, vrr: 75.00, p2p: 91.20, xfer: 8.90, xferSurv: 82.10, takeRate: 30.90 },
  'chris jibriel gentica': { calls: 42, aht: 1374, csat: 5.00, fcr: 85.70, vrr: 85.70, p2p: 82.00, xfer: 13.30, xferSurv: 64.40, takeRate: 19.00 },
  'christopher jake versoza': { calls: 40, aht: 1063, csat: 5.00, fcr: 66.70, vrr: 66.70, p2p: 89.80, xfer: 28.00, xferSurv: 36.00, takeRate: 15.00 },
  'dave puno': { calls: 53, aht: 969, csat: 4.82, fcr: 83.30, vrr: 88.90, p2p: 88.20, xfer: 12.90, xferSurv: 61.30, takeRate: 35.80 },
  'dennis john caruana': { calls: 0, aht: 0, csat: 0, fcr: 0, vrr: 0, p2p: 0, xfer: 0, xferSurv: 0, takeRate: 0 },
  'edden-mae judilla': { calls: 47, aht: 1227, csat: 5.00, fcr: 60.00, vrr: 60.00, p2p: 86.20, xfer: 19.60, xferSurv: 47.10, takeRate: 12.80 },
  'janine candice limbaga': { calls: 18, aht: 1253, csat: 5.00, fcr: 50.00, vrr: 50.00, p2p: 90.10, xfer: 5.60, xferSurv: 77.80, takeRate: 11.10 },
  'jay ann sumayang': { calls: 45, aht: 1094, csat: 4.90, fcr: 60.00, vrr: 80.00, p2p: 89.00, xfer: 16.70, xferSurv: 54.20, takeRate: 22.20 },
  'jerelyn faith umpad': { calls: 0, aht: 0, csat: 0, fcr: 0, vrr: 0, p2p: 0, xfer: 0, xferSurv: 0, takeRate: 0 },
  'quennie abegail andales': { calls: 0, aht: 0, csat: 0, fcr: 0, vrr: 0, p2p: 0, xfer: 0, xferSurv: 0, takeRate: 0 },
  'wrhinnon ivanhoe azcuna': { calls: 64, aht: 1165, csat: 5.00, fcr: 91.70, vrr: 100.00, p2p: 89.40, xfer: 15.20, xferSurv: 37.90, takeRate: 25.00 }
};

// Official Verified Excel Scorecard Report (2,120 Calls / 1166 AHT / 4.91 CSAT / 77.30% FCR / 83.60% VRR / 88.40% P2P / 19.50% Xfer / 52.90% Xfer2Surv / 25.20% Take Rate from image_2d369dba.png)
export const OFFICIAL_SCORECARD_2120_MAP: Record<string, {
  calls: number;
  aht: number;
  csat: number;
  fcr: number;
  vrr: number;
  p2p: number;
  xfer: number;
  xferSurv: number;
  takeRate: number;
}> = {
  'boris dabandan': { calls: 207, aht: 1617, csat: 4.97, fcr: 81.50, vrr: 90.70, p2p: 91.40, xfer: 13.30, xferSurv: 48.80, takeRate: 28.50 },
  'brylle justine omeres': { calls: 47, aht: 1311, csat: 4.69, fcr: 58.30, vrr: 75.00, p2p: 92.40, xfer: 18.80, xferSurv: 52.10, takeRate: 27.70 },
  'chris jibriel gentica': { calls: 28, aht: 1336, csat: 4.68, fcr: 81.80, vrr: 81.80, p2p: 83.30, xfer: 11.80, xferSurv: 67.60, takeRate: 39.30 },
  'christopher jake versoza': { calls: 270, aht: 1066, csat: 4.96, fcr: 79.10, vrr: 85.10, p2p: 89.00, xfer: 18.70, xferSurv: 51.00, takeRate: 26.30 },
  'dave puno': { calls: 293, aht: 1008, csat: 4.97, fcr: 79.50, vrr: 85.50, p2p: 89.30, xfer: 20.40, xferSurv: 53.30, takeRate: 30.40 },
  'dennis john caruana': { calls: 48, aht: 1241, csat: 4.93, fcr: 57.10, vrr: 71.40, p2p: 85.90, xfer: 27.10, xferSurv: 56.30, takeRate: 14.60 },
  'edden-mae judilla': { calls: 298, aht: 1107, csat: 4.93, fcr: 71.10, vrr: 84.20, p2p: 88.60, xfer: 19.50, xferSurv: 51.80, takeRate: 26.20 },
  'janine candice limbaga': { calls: 214, aht: 1264, csat: 4.91, fcr: 75.70, vrr: 81.10, p2p: 87.10, xfer: 21.10, xferSurv: 57.80, takeRate: 18.20 },
  'jay ann sumayang': { calls: 213, aht: 941, csat: 4.75, fcr: 75.90, vrr: 75.90, p2p: 85.20, xfer: 15.10, xferSurv: 55.60, takeRate: 27.70 },
  'jerelyn faith umpad': { calls: 184, aht: 1262, csat: 4.79, fcr: 72.40, vrr: 72.40, p2p: 87.30, xfer: 23.30, xferSurv: 52.30, takeRate: 15.80 },
  'quennie abegail andales': { calls: 44, aht: 823, csat: 4.83, fcr: 88.90, vrr: 88.90, p2p: 89.90, xfer: 15.90, xferSurv: 59.10, takeRate: 20.50 },
  'wrhinnon ivanhoe azcuna': { calls: 274, aht: 1194, csat: 4.95, fcr: 83.80, vrr: 88.20, p2p: 87.70, xfer: 24.90, xferSurv: 50.20, takeRate: 25.50 }
};

// Official Verified Excel Scorecard Report (2,009 Calls / 1165 AHT / 4.910 CSAT / 77.40% FCR / 83.80% VRR / 88.30% P2P / 19.60% Xfer / 52.60% Xfer2Surv / 24.50% Take Rate from image_2f39e2ed.png)
export const OFFICIAL_SCORECARD_2009_MAP: Record<string, {
  calls: number;
  aht: number;
  csat: number;
  fcr: number;
  vrr: number;
  p2p: number;
  xfer: number;
  xferSurv: number;
  takeRate: number;
}> = {
  'boris dabandan': { calls: 196, aht: 1603, csat: 4.960, fcr: 80.40, vrr: 90.20, p2p: 91.40, xfer: 13.20, xferSurv: 49.10, takeRate: 28.60 },
  'brylle justine omeres': { calls: 36, aht: 1138, csat: 4.640, fcr: 50.00, vrr: 70.00, p2p: 92.40, xfer: 24.30, xferSurv: 51.40, takeRate: 30.60 },
  'chris jibriel gentica': { calls: 11, aht: 1563, csat: 5.000, fcr: 100.00, vrr: 100.00, p2p: 80.60, xfer: 6.70, xferSurv: 60.00, takeRate: 18.20 },
  'christopher jake versoza': { calls: 253, aht: 1062, csat: 4.960, fcr: 78.70, vrr: 85.20, p2p: 88.80, xfer: 18.70, xferSurv: 50.90, takeRate: 25.30 },
  'dave puno': { calls: 293, aht: 1008, csat: 4.970, fcr: 79.50, vrr: 85.50, p2p: 89.30, xfer: 20.40, xferSurv: 53.30, takeRate: 30.40 },
  'dennis john caruana': { calls: 48, aht: 1241, csat: 4.930, fcr: 57.10, vrr: 71.40, p2p: 85.90, xfer: 27.10, xferSurv: 56.30, takeRate: 14.60 },
  'edden-mae judilla': { calls: 284, aht: 1106, csat: 4.920, fcr: 72.20, vrr: 84.70, p2p: 88.80, xfer: 19.70, xferSurv: 51.30, takeRate: 25.70 },
  'janine candice limbaga': { calls: 214, aht: 1264, csat: 4.910, fcr: 75.70, vrr: 81.10, p2p: 87.10, xfer: 21.10, xferSurv: 57.80, takeRate: 18.20 },
  'jay ann sumayang': { calls: 190, aht: 965, csat: 4.730, fcr: 75.60, vrr: 75.60, p2p: 84.80, xfer: 15.40, xferSurv: 54.30, takeRate: 25.80 },
  'jerelyn faith umpad': { calls: 184, aht: 1262, csat: 4.790, fcr: 72.40, vrr: 72.40, p2p: 87.30, xfer: 23.30, xferSurv: 52.30, takeRate: 15.80 },
  'quennie abegail andales': { calls: 44, aht: 823, csat: 4.830, fcr: 88.90, vrr: 88.90, p2p: 89.90, xfer: 15.90, xferSurv: 59.10, takeRate: 20.50 },
  'wrhinnon ivanhoe azcuna': { calls: 256, aht: 1205, csat: 4.980, fcr: 85.90, vrr: 89.10, p2p: 87.60, xfer: 24.00, xferSurv: 50.20, takeRate: 25.00 }
};

// Official Verified Excel Scorecard Report (729 Calls / 1370 AHT / 4.880 CSAT / 75.50% FCR / 82.80% VRR / 89.60% P2P / 15.50% Xfer / 54.30% Xfer2Surv / 30.20% Take Rate from image_49d2bcb1.png)
export const OFFICIAL_SCORECARD_729_MAP: Record<string, {
  calls: number;
  aht: number;
  csat: number;
  fcr: number;
  vrr: number;
  p2p: number;
  xfer: number;
  xferSurv: number;
  takeRate: number;
}> = {
  'boris dabandan': { calls: 82, aht: 1533, csat: 4.840, fcr: 90.50, vrr: 95.20, p2p: 91.20, xfer: 12.00, xferSurv: 45.80, takeRate: 26.80 },
  'brylle justine omeres': { calls: 86, aht: 1470, csat: 4.940, fcr: 73.30, vrr: 73.30, p2p: 91.90, xfer: 11.40, xferSurv: 79.50, takeRate: 38.40 },
  'chris jibriel gentica': { calls: 96, aht: 1550, csat: 4.780, fcr: 68.40, vrr: 76.30, p2p: 86.60, xfer: 9.90, xferSurv: 67.30, takeRate: 40.60 },
  'christopher jake versoza': { calls: 75, aht: 1402, csat: 4.950, fcr: 68.40, vrr: 78.90, p2p: 90.60, xfer: 23.50, xferSurv: 43.50, takeRate: 26.70 },
  'dave puno': { calls: 96, aht: 918, csat: 4.790, fcr: 71.90, vrr: 81.30, p2p: 89.00, xfer: 13.80, xferSurv: 54.10, takeRate: 36.50 },
  'dennis john caruana': { calls: 0, aht: 0, csat: 0, fcr: 0, vrr: 0, p2p: 0, xfer: 0, xferSurv: 0, takeRate: 0 },
  'edden-mae judilla': { calls: 74, aht: 1617, csat: 5.000, fcr: 80.00, vrr: 80.00, p2p: 88.50, xfer: 20.30, xferSurv: 50.60, takeRate: 24.30 },
  'janine candice limbaga': { calls: 36, aht: 1178, csat: 5.000, fcr: 66.70, vrr: 66.70, p2p: 89.60, xfer: 18.90, xferSurv: 59.50, takeRate: 8.30 },
  'jay ann sumayang': { calls: 80, aht: 1537, csat: 4.830, fcr: 73.10, vrr: 88.50, p2p: 89.60, xfer: 11.80, xferSurv: 54.10, takeRate: 32.50 },
  'jerelyn faith umpad': { calls: 0, aht: 0, csat: 0, fcr: 0, vrr: 0, p2p: 0, xfer: 0, xferSurv: 0, takeRate: 0 },
  'quennie abegail andales': { calls: 0, aht: 0, csat: 0, fcr: 0, vrr: 0, p2p: 0, xfer: 0, xferSurv: 0, takeRate: 0 },
  'wrhinnon ivanhoe azcuna': { calls: 104, aht: 1149, csat: 5.000, fcr: 90.00, vrr: 100.00, p2p: 89.60, xfer: 20.80, xferSurv: 37.70, takeRate: 23.10 }
};

// Official Verified Excel Scorecard Report (819 Calls / 1345 AHT / 4.89 CSAT / 75.90% FCR / 83.80% VRR / 88.90% P2P / 16.40% Xfer / 54.20% Xfer2Surv / 30.00% Take Rate from image_fb9ea780.png)
export const OFFICIAL_SCORECARD_819_MAP: Record<string, {
  calls: number;
  aht: number;
  csat: number;
  fcr: number;
  vrr: number;
  p2p: number;
  xfer: number;
  xferSurv: number;
  takeRate: number;
}> = {
  'boris dabandan': { calls: 97, aht: 1473, csat: 4.87, fcr: 87.50, vrr: 95.80, p2p: 90.50, xfer: 15.30, xferSurv: 44.90, takeRate: 27.80 },
  'brylle justine omeres': { calls: 103, aht: 1416, csat: 4.95, fcr: 74.30, vrr: 74.30, p2p: 90.80, xfer: 14.30, xferSurv: 75.20, takeRate: 36.90 },
  'chris jibriel gentica': { calls: 96, aht: 1550, csat: 4.78, fcr: 68.40, vrr: 76.30, p2p: 86.60, xfer: 10.90, xferSurv: 67.30, takeRate: 40.60 },
  'christopher jake versoza': { calls: 75, aht: 1402, csat: 4.95, fcr: 68.40, vrr: 78.90, p2p: 90.60, xfer: 23.50, xferSurv: 43.50, takeRate: 26.70 },
  'dave puno': { calls: 111, aht: 931, csat: 4.8, fcr: 71.40, vrr: 80.00, p2p: 88.20, xfer: 15.70, xferSurv: 53.50, takeRate: 34.20 },
  'dennis john caruana': { calls: 0, aht: 0, csat: 0, fcr: 0, vrr: 0, p2p: 0, xfer: 0, xferSurv: 0, takeRate: 0 },
  'edden-mae judilla': { calls: 87, aht: 1598, csat: 4.98, fcr: 85.00, vrr: 85.00, p2p: 87.40, xfer: 18.10, xferSurv: 52.10, takeRate: 26.40 },
  'janine candice limbaga': { calls: 53, aht: 1104, csat: 5, fcr: 66.70, vrr: 83.30, p2p: 87.20, xfer: 18.20, xferSurv: 60.00, takeRate: 11.30 },
  'jay ann sumayang': { calls: 80, aht: 1537, csat: 4.83, fcr: 73.10, vrr: 88.50, p2p: 89.60, xfer: 14.10, xferSurv: 54.10, takeRate: 32.50 },
  'jerelyn faith umpad': { calls: 0, aht: 0, csat: 0, fcr: 0, vrr: 0, p2p: 0, xfer: 0, xferSurv: 0, takeRate: 0 },
  'quennie abegail andales': { calls: 0, aht: 0, csat: 0, fcr: 0, vrr: 0, p2p: 0, xfer: 0, xferSurv: 0, takeRate: 0 },
  'wrhinnon ivanhoe azcuna': { calls: 117, aht: 1155, csat: 5, fcr: 88.00, vrr: 100.00, p2p: 88.80, xfer: 19.00, xferSurv: 39.70, takeRate: 24.80 }
};

// Latest Official Verified Excel Scorecard Report (1,013 Calls / 1288 AHT / 4.890 CSAT / 76.50% FCR / 83.00% VRR / 88.60% P2P / 15.50% Xfer / 56.20% Xfer2Surv / 30.90% Take Rate from image_0b793cc3.png)
export const OFFICIAL_SCORECARD_1013_MAP: Record<string, {
  calls: number;
  aht: number;
  csat: number;
  fcr: number;
  vrr: number;
  p2p: number;
  xfer: number;
  xferSurv: number;
  takeRate: number;
}> = {
  'boris dabandan': { calls: 111, aht: 1444, csat: 4.890, fcr: 86.20, vrr: 93.10, p2p: 90.90, xfer: 15.00, xferSurv: 45.10, takeRate: 28.80 },
  'brylle justine omeres': { calls: 142, aht: 1302, csat: 4.960, fcr: 76.60, vrr: 76.60, p2p: 89.90, xfer: 12.50, xferSurv: 71.50, takeRate: 35.90 },
  'chris jibriel gentica': { calls: 111, aht: 1543, csat: 4.790, fcr: 70.70, vrr: 78.00, p2p: 86.80, xfer: 10.20, xferSurv: 64.40, takeRate: 37.80 },
  'christopher jake versoza': { calls: 101, aht: 1353, csat: 4.830, fcr: 70.40, vrr: 77.80, p2p: 89.50, xfer: 21.60, xferSurv: 50.00, takeRate: 28.70 },
  'dave puno': { calls: 128, aht: 933, csat: 4.800, fcr: 73.30, vrr: 82.20, p2p: 88.10, xfer: 15.00, xferSurv: 57.80, takeRate: 37.50 },
  'dennis john caruana': { calls: 0, aht: 0, csat: 0, fcr: 0, vrr: 0, p2p: 0, xfer: 0, xferSurv: 0, takeRate: 0 },
  'edden-mae judilla': { calls: 119, aht: 1439, csat: 4.940, fcr: 79.30, vrr: 79.30, p2p: 88.10, xfer: 17.80, xferSurv: 52.70, takeRate: 26.90 },
  'janine candice limbaga': { calls: 88, aht: 991, csat: 5.000, fcr: 68.80, vrr: 75.00, p2p: 85.40, xfer: 13.30, xferSurv: 66.70, takeRate: 22.70 },
  'jay ann sumayang': { calls: 80, aht: 1537, csat: 4.830, fcr: 73.10, vrr: 88.50, p2p: 89.60, xfer: 14.10, xferSurv: 54.10, takeRate: 32.50 },
  'jerelyn faith umpad': { calls: 0, aht: 0, csat: 0, fcr: 0, vrr: 0, p2p: 0, xfer: 0, xferSurv: 0, takeRate: 0 },
  'quennie abegail andales': { calls: 0, aht: 0, csat: 0, fcr: 0, vrr: 0, p2p: 0, xfer: 0, xferSurv: 0, takeRate: 0 },
  'wrhinnon ivanhoe azcuna': { calls: 133, aht: 1135, csat: 5.000, fcr: 89.70, vrr: 100.00, p2p: 87.90, xfer: 19.00, xferSurv: 43.10, takeRate: 24.80 }
};

// Latest Official Verified Excel Scorecard Report (1,401 Calls / 1201 AHT / 4.89 CSAT / 76.20% FCR / 83.50% VRR / 87.40% P2P / 14.90% Xfer / 56.50% Xfer2Surv / 30.50% Take Rate from image_863b1b2c.png)
export const OFFICIAL_SCORECARD_1401_MAP: Record<string, {
  calls: number;
  aht: number;
  csat: number;
  fcr: number;
  vrr: number;
  p2p: number;
  xfer: number;
  xferSurv: number;
  takeRate: number;
}> = {
  'boris dabandan': { calls: 167, aht: 1331, csat: 4.92, fcr: 84.40, vrr: 93.30, p2p: 90.20, xfer: 12.20, xferSurv: 50.50, takeRate: 29.30 },
  'brylle justine omeres': { calls: 196, aht: 1151, csat: 4.97, fcr: 77.60, vrr: 79.30, p2p: 88.40, xfer: 12.60, xferSurv: 70.70, takeRate: 33.70 },
  'chris jibriel gentica': { calls: 139, aht: 1458, csat: 4.67, fcr: 68.60, vrr: 78.40, p2p: 86.10, xfer: 11.30, xferSurv: 63.30, takeRate: 37.40 },
  'christopher jake versoza': { calls: 139, aht: 1237, csat: 4.88, fcr: 74.40, vrr: 79.50, p2p: 88.50, xfer: 20.60, xferSurv: 52.50, takeRate: 29.50 },
  'dave puno': { calls: 196, aht: 904, csat: 4.86, fcr: 74.60, vrr: 84.10, p2p: 87.30, xfer: 16.20, xferSurv: 55.10, takeRate: 34.70 },
  'dennis john caruana': { calls: 0, aht: 0, csat: 0, fcr: 0, vrr: 0, p2p: 0, xfer: 0, xferSurv: 0, takeRate: 0 },
  'edden-mae judilla': { calls: 165, aht: 1325, csat: 4.94, fcr: 77.50, vrr: 80.00, p2p: 86.60, xfer: 15.80, xferSurv: 53.70, takeRate: 26.70 },
  'janine candice limbaga': { calls: 134, aht: 999, csat: 4.97, fcr: 60.70, vrr: 67.90, p2p: 82.10, xfer: 13.70, xferSurv: 61.20, takeRate: 23.90 },
  'jay ann sumayang': { calls: 80, aht: 1537, csat: 4.83, fcr: 73.10, vrr: 88.50, p2p: 89.60, xfer: 14.10, xferSurv: 54.10, takeRate: 32.50 },
  'jerelyn faith umpad': { calls: 0, aht: 0, csat: 0, fcr: 0, vrr: 0, p2p: 0, xfer: 0, xferSurv: 0, takeRate: 0 },
  'quennie abegail andales': { calls: 0, aht: 0, csat: 0, fcr: 0, vrr: 0, p2p: 0, xfer: 0, xferSurv: 0, takeRate: 0 },
  'wrhinnon ivanhoe azcuna': { calls: 185, aht: 1122, csat: 4.99, fcr: 88.90, vrr: 97.80, p2p: 87.00, xfer: 17.10, xferSurv: 47.70, takeRate: 26.50 }
};

export const OFFICIAL_SCORECARD_MAP = OFFICIAL_SCORECARD_1401_MAP;

