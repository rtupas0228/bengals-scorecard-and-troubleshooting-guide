export type AgentTenurePlan = 'tenured' | 'nh_31_90' | 'nh_0_30';
export type AgentResPhaseIn = 'dec_26' | 'jan_27' | 'feb_27' | 'mar_27';

export interface AgentTierScore {
  score: number;
  label: string;
  tierIndex: number;
}

export interface AgentMatrixBracketRow {
  range: string;
  score: string;
  isPenalty?: boolean;
}

export interface AgentPlanConfig {
  id: AgentTenurePlan;
  shortLabel: string;
  fullLabel: string;
  matrixTitle: string;
  csatHeader: string;
  weights: {
    csat: number;
    aht: number;
    resolution: number;
    p2p: number;
    transfer: number;
    absent: number;
    late: number;
  };
  qualifiers: {
    takeRateMin: number;
    acqPerCallMin: number;
    agentResMin: number;
    usesPhaseIn: boolean;
  };
  targets: {
    csatPass: number;
    ahtPass: number;
    resPass: number;
    takeRatePass: number;
  };
  brackets: {
    csat: AgentMatrixBracketRow[];
    aht: AgentMatrixBracketRow[];
    resolution: AgentMatrixBracketRow[];
    p2p: AgentMatrixBracketRow[];
    transfer: AgentMatrixBracketRow[];
    absent: AgentMatrixBracketRow[];
    late: AgentMatrixBracketRow[];
  };
}

export const AGENT_RES_PHASE_IN_OPTIONS: Array<{
  id: AgentResPhaseIn;
  label: string;
  shortLabel: string;
  threshold: number;
}> = [
  { id: 'dec_26', label: 'Dec-26 (83.0%)', shortLabel: 'Dec-26', threshold: 83.0 },
  { id: 'jan_27', label: 'Jan-27 (85.0%)', shortLabel: 'Jan-27', threshold: 85.0 },
  { id: 'feb_27', label: 'Feb-27 (87.5%)', shortLabel: 'Feb-27', threshold: 87.5 },
  { id: 'mar_27', label: 'Mar 2027 onward (90.0%)', shortLabel: 'Mar 2027+', threshold: 90.0 }
];

export function getPhaseInThreshold(phaseIn: AgentResPhaseIn): number {
  return AGENT_RES_PHASE_IN_OPTIONS.find(o => o.id === phaseIn)?.threshold ?? 83.0;
}

export function getTenurePlanFromDays(tenureDays?: number): AgentTenurePlan {
  if (tenureDays === undefined || tenureDays === null || tenureDays <= 0) return 'tenured';
  if (tenureDays <= 30) return 'nh_0_30';
  if (tenureDays <= 90) return 'nh_31_90';
  return 'tenured';
}

export function formatTenureBadge(tenureDays?: number): string {
  if (tenureDays === undefined || tenureDays === null || tenureDays <= 0) return 'Tenured (91+d)';
  const plan = getTenurePlanFromDays(tenureDays);
  if (plan === 'nh_0_30') return `${tenureDays}d · NH 0–30`;
  if (plan === 'nh_31_90') return `${tenureDays}d · NH 31–90`;
  return `${tenureDays}d · Tenured`;
}

const SHARED_P2P_BRACKETS: AgentMatrixBracketRow[] = [
  { range: '≥87%', score: '110%' },
  { range: '83% - 86%', score: '100%' },
  { range: '80% - 82%', score: '90%' },
  { range: '77% - 79%', score: '80%' },
  { range: '75% - 76%', score: '70%' },
  { range: '73% - 74%', score: '60%' },
  { range: '≤72%', score: '50%', isPenalty: true }
];

const SHARED_TRANSFER_BRACKETS: AgentMatrixBracketRow[] = [
  { range: '≤ 12%', score: '110%' },
  { range: '12.1% - 12.9%', score: '100%' },
  { range: '13.0% - 13.9%', score: '90%' },
  { range: '14.0% - 14.5%', score: '80%' },
  { range: '14.6% - 14.9%', score: '70%' },
  { range: '≥15%', score: '50%', isPenalty: true }
];

const SHARED_ATTENDANCE_BRACKETS: AgentMatrixBracketRow[] = [
  { range: '0', score: '100%' },
  { range: '1', score: '75%' },
  { range: '2', score: '50%' },
  { range: '≥ 3', score: '0%' }
];

export function getAgentPlanConfig(
  plan: AgentTenurePlan,
  phaseIn: AgentResPhaseIn = 'dec_26'
): AgentPlanConfig {
  if (plan === 'nh_0_30') {
    return {
      id: 'nh_0_30',
      shortLabel: 'NH 0–30 days',
      fullLabel: 'DEAM NH 0–30 days',
      matrixTitle: 'KPI Metrics - DEAM NH 0–30 days',
      csatHeader: 'EOC Score',
      weights: {
        csat: 0.2,
        aht: 0.25,
        resolution: 0.25,
        p2p: 0.15,
        transfer: 0.05,
        absent: 0.05,
        late: 0.05
      },
      qualifiers: {
        takeRateMin: 25.0,
        acqPerCallMin: 2.5,
        agentResMin: 80.0,
        usesPhaseIn: false
      },
      targets: {
        csatPass: 4.86,
        ahtPass: 1200,
        resPass: 87.0,
        takeRatePass: 25.0
      },
      brackets: {
        csat: [
          { range: '≥4.90', score: '110%' },
          { range: '4.86 - 4.89', score: '100%' },
          { range: '4.82 - 4.85', score: '90%' },
          { range: '4.80 - 4.81', score: '80%' },
          { range: '≤ 4.79', score: '50%', isPenalty: true }
        ],
        aht: [
          { range: '≤ 1200', score: '100%' },
          { range: '1201 - 1220', score: '90%' },
          { range: '1221 - 1240', score: '80%' },
          { range: '1241 - 1259', score: '70%' },
          { range: '1260 - 1280', score: '60%' },
          { range: '1281+', score: '50%', isPenalty: true }
        ],
        resolution: [
          { range: '≥91%', score: '110%' },
          { range: '87% - 90.9%', score: '100%' },
          { range: '85% - 86.9%', score: '90%' },
          { range: '82% - 84.9%', score: '80%' },
          { range: '80.1% - 81.9%', score: '70%' },
          { range: '≤80%', score: '50%', isPenalty: true }
        ],
        p2p: SHARED_P2P_BRACKETS,
        transfer: SHARED_TRANSFER_BRACKETS,
        absent: SHARED_ATTENDANCE_BRACKETS,
        late: SHARED_ATTENDANCE_BRACKETS
      }
    };
  }

  if (plan === 'nh_31_90') {
    return {
      id: 'nh_31_90',
      shortLabel: 'NH 31–90 days',
      fullLabel: 'DEAM NH 31–90 days',
      matrixTitle: 'KPI Metrics - DEAM NH 31–90',
      csatHeader: 'EOC Score',
      weights: {
        csat: 0.2,
        aht: 0.25,
        resolution: 0.25,
        p2p: 0.15,
        transfer: 0.05,
        absent: 0.05,
        late: 0.05
      },
      qualifiers: {
        takeRateMin: 29.0,
        acqPerCallMin: 4.0,
        agentResMin: 82.0,
        usesPhaseIn: false
      },
      targets: {
        csatPass: 4.90,
        ahtPass: 1050,
        resPass: 90.0,
        takeRatePass: 29.0
      },
      brackets: {
        csat: [
          { range: '≥4.93', score: '110%' },
          { range: '4.90 - 4.92', score: '100%' },
          { range: '4.86 - 4.89', score: '90%' },
          { range: '4.83 - 4.85', score: '80%' },
          { range: '≤ 4.82', score: '50%', isPenalty: true }
        ],
        aht: [
          { range: '≤ 1050', score: '100%' },
          { range: '1051 - 1070', score: '90%' },
          { range: '1071 - 1089', score: '80%' },
          { range: '1090 - 1100', score: '70%' },
          { range: '1101 - 1119', score: '60%' },
          { range: '1120+', score: '50%', isPenalty: true }
        ],
        resolution: [
          { range: '≥93%', score: '110%' },
          { range: '90% - 92.9%', score: '100%' },
          { range: '88% - 89.9%', score: '90%' },
          { range: '85% - 87.9%', score: '80%' },
          { range: '82.1% - 84.9%', score: '70%' },
          { range: '≤82%', score: '50%', isPenalty: true }
        ],
        p2p: SHARED_P2P_BRACKETS,
        transfer: SHARED_TRANSFER_BRACKETS,
        absent: SHARED_ATTENDANCE_BRACKETS,
        late: SHARED_ATTENDANCE_BRACKETS
      }
    };
  }

  // Tenured (91+ days)
  const resMin = getPhaseInThreshold(phaseIn);
  return {
    id: 'tenured',
    shortLabel: 'Tenured (91+ days)',
    fullLabel: 'DEAM Tenured (91+ days)',
    matrixTitle: 'KPI Metrics - DEAM (Tenured 91+ days)',
    csatHeader: 'CSAT Score',
    weights: {
      csat: 0.15,
      aht: 0.25,
      resolution: 0.3,
      p2p: 0.15,
      transfer: 0.05,
      absent: 0.05,
      late: 0.05
    },
    qualifiers: {
      takeRateMin: 36.0,
      acqPerCallMin: 5.85,
      agentResMin: resMin,
      usesPhaseIn: true
    },
    targets: {
      csatPass: 4.93,
      ahtPass: 960,
      resPass: 95.0,
      takeRatePass: 36.0
    },
    brackets: {
      csat: [
        { range: '≥4.96', score: '110%' },
        { range: '4.93 - 4.95', score: '100%' },
        { range: '4.89 - 4.92', score: '90%' },
        { range: '4.85 - 4.88', score: '80%' },
        { range: '≤ 4.84', score: '50%', isPenalty: true }
      ],
      aht: [
        { range: '≤960', score: '100%' },
        { range: '961 - 969', score: '90%' },
        { range: '970 - 979', score: '80%' },
        { range: '980 - 989', score: '70%' },
        { range: '990 - 999', score: '60%' },
        { range: '≥1000', score: '50%', isPenalty: true }
      ],
      resolution: [
        { range: '≥97%', score: '120%' },
        { range: '95.0 - 96.9%', score: '100%' },
        { range: '93.0 - 94.9%', score: '90%' },
        { range: '91.0 - 92.9%', score: '80%' },
        { range: '89.0 - 90.9%', score: '70%' },
        { range: '75.1 - 88.9%', score: '50%' },
        { range: '≤75.0%', score: '0%', isPenalty: true }
      ],
      p2p: SHARED_P2P_BRACKETS,
      transfer: SHARED_TRANSFER_BRACKETS,
      absent: SHARED_ATTENDANCE_BRACKETS,
      late: SHARED_ATTENDANCE_BRACKETS
    }
  };
}

// ----------------- Official Tenure-Aware Agent Scoring Functions -----------------

export function getAgentEocScore(csat: number, plan: AgentTenurePlan = 'tenured'): AgentTierScore {
  if (csat <= 0) return { score: 0, label: '0.00 (No Surveys)', tierIndex: -1 };
  const rounded = Number(csat.toFixed(2));

  if (plan === 'nh_0_30') {
    if (rounded >= 4.90) return { score: 110, label: '≥ 4.90 (110%)', tierIndex: 0 };
    if (rounded >= 4.86) return { score: 100, label: '4.86 - 4.89 (100%)', tierIndex: 1 };
    if (rounded >= 4.82) return { score: 90, label: '4.82 - 4.85 (90%)', tierIndex: 2 };
    if (rounded >= 4.80) return { score: 80, label: '4.80 - 4.81 (80%)', tierIndex: 3 };
    return { score: 50, label: '≤ 4.79 (50%)', tierIndex: 4 };
  }

  if (plan === 'nh_31_90') {
    if (rounded >= 4.93) return { score: 110, label: '≥ 4.93 (110%)', tierIndex: 0 };
    if (rounded >= 4.90) return { score: 100, label: '4.90 - 4.92 (100%)', tierIndex: 1 };
    if (rounded >= 4.86) return { score: 90, label: '4.86 - 4.89 (90%)', tierIndex: 2 };
    if (rounded >= 4.83) return { score: 80, label: '4.83 - 4.85 (80%)', tierIndex: 3 };
    return { score: 50, label: '≤ 4.82 (50%)', tierIndex: 4 };
  }

  // Tenured (91+ days)
  if (rounded >= 4.96) return { score: 110, label: '≥ 4.96 (110%)', tierIndex: 0 };
  if (rounded >= 4.93) return { score: 100, label: '4.93 - 4.95 (100%)', tierIndex: 1 };
  if (rounded >= 4.89) return { score: 90, label: '4.89 - 4.92 (90%)', tierIndex: 2 };
  if (rounded >= 4.85) return { score: 80, label: '4.85 - 4.88 (80%)', tierIndex: 3 };
  return { score: 50, label: '≤ 4.84 (50%)', tierIndex: 4 };
}

export function getAgentAhtScore(aht: number, plan: AgentTenurePlan = 'tenured'): AgentTierScore {
  if (aht <= 0) return { score: 0, label: '0s (No Calls)', tierIndex: -1 };
  const rounded = Math.round(aht);

  if (plan === 'nh_0_30') {
    if (rounded <= 1200) return { score: 100, label: '≤ 1200s (100%)', tierIndex: 0 };
    if (rounded <= 1220) return { score: 90, label: '1201 - 1220s (90%)', tierIndex: 1 };
    if (rounded <= 1240) return { score: 80, label: '1221 - 1240s (80%)', tierIndex: 2 };
    if (rounded <= 1259) return { score: 70, label: '1241 - 1259s (70%)', tierIndex: 3 };
    if (rounded <= 1280) return { score: 60, label: '1260 - 1280s (60%)', tierIndex: 4 };
    return { score: 50, label: '1281+ s (50%)', tierIndex: 5 };
  }

  if (plan === 'nh_31_90') {
    if (rounded <= 1050) return { score: 100, label: '≤ 1050s (100%)', tierIndex: 0 };
    if (rounded <= 1070) return { score: 90, label: '1051 - 1070s (90%)', tierIndex: 1 };
    if (rounded <= 1089) return { score: 80, label: '1071 - 1089s (80%)', tierIndex: 2 };
    if (rounded <= 1100) return { score: 70, label: '1090 - 1100s (70%)', tierIndex: 3 };
    if (rounded <= 1119) return { score: 60, label: '1101 - 1119s (60%)', tierIndex: 4 };
    return { score: 50, label: '1120+ s (50%)', tierIndex: 5 };
  }

  // Tenured (91+ days)
  if (rounded <= 960) return { score: 100, label: '≤ 960s (100%)', tierIndex: 0 };
  if (rounded <= 969) return { score: 90, label: '961 - 969s (90%)', tierIndex: 1 };
  if (rounded <= 979) return { score: 80, label: '970 - 979s (80%)', tierIndex: 2 };
  if (rounded <= 989) return { score: 70, label: '980 - 989s (70%)', tierIndex: 3 };
  if (rounded <= 999) return { score: 60, label: '990 - 999s (60%)', tierIndex: 4 };
  return { score: 50, label: '≥ 1000s (50%)', tierIndex: 5 };
}

export function getAgentVoiceResScore(res: number, plan: AgentTenurePlan = 'tenured'): AgentTierScore {
  if (res <= 0) return { score: 0, label: '0% (No Surveys)', tierIndex: -1 };
  const rounded = Number(res.toFixed(1));

  if (plan === 'nh_0_30') {
    if (rounded >= 91.0) return { score: 110, label: '≥ 91% (110%)', tierIndex: 0 };
    if (rounded >= 87.0) return { score: 100, label: '87.0 - 90.9% (100%)', tierIndex: 1 };
    if (rounded >= 85.0) return { score: 90, label: '85.0 - 86.9% (90%)', tierIndex: 2 };
    if (rounded >= 82.0) return { score: 80, label: '82.0 - 84.9% (80%)', tierIndex: 3 };
    if (rounded >= 80.1) return { score: 70, label: '80.1 - 81.9% (70%)', tierIndex: 4 };
    return { score: 50, label: '≤ 80.0% (50%)', tierIndex: 5 };
  }

  if (plan === 'nh_31_90') {
    if (rounded >= 93.0) return { score: 110, label: '≥ 93% (110%)', tierIndex: 0 };
    if (rounded >= 90.0) return { score: 100, label: '90.0 - 92.9% (100%)', tierIndex: 1 };
    if (rounded >= 88.0) return { score: 90, label: '88.0 - 89.9% (90%)', tierIndex: 2 };
    if (rounded >= 85.0) return { score: 80, label: '85.0 - 87.9% (80%)', tierIndex: 3 };
    if (rounded >= 82.1) return { score: 70, label: '82.1 - 84.9% (70%)', tierIndex: 4 };
    return { score: 50, label: '≤ 82.0% (50%)', tierIndex: 5 };
  }

  // Tenured (91+ days) — Official DEAM Voice matrix (120% top, 0% floor ≤75.0%)
  if (rounded >= 97.0) return { score: 120, label: '≥ 97.0% (120%)', tierIndex: 0 };
  if (rounded >= 95.0) return { score: 100, label: '95.0 - 96.9% (100%)', tierIndex: 1 };
  if (rounded >= 93.0) return { score: 90, label: '93.0 - 94.9% (90%)', tierIndex: 2 };
  if (rounded >= 91.0) return { score: 80, label: '91.0 - 92.9% (80%)', tierIndex: 3 };
  if (rounded >= 89.0) return { score: 70, label: '89.0 - 90.9% (70%)', tierIndex: 4 };
  if (rounded >= 75.1) return { score: 50, label: '75.1 - 88.9% (50%)', tierIndex: 5 };
  return { score: 0, label: '≤ 75.0% (0%)', tierIndex: 6 };
}

export function getAgentP2PScore(p2p: number): AgentTierScore {
  if (p2p <= 0) return { score: 0, label: '0% (No Calls)', tierIndex: -1 };
  const rounded = Math.round(p2p);
  if (rounded >= 87) return { score: 110, label: '≥ 87% (110%)', tierIndex: 0 };
  if (rounded >= 83) return { score: 100, label: '83% - 86% (100%)', tierIndex: 1 };
  if (rounded >= 80) return { score: 90, label: '80% - 82% (90%)', tierIndex: 2 };
  if (rounded >= 77) return { score: 80, label: '77% - 79% (80%)', tierIndex: 3 };
  if (rounded >= 75) return { score: 70, label: '75% - 76% (70%)', tierIndex: 4 };
  if (rounded >= 73) return { score: 60, label: '73% - 74% (60%)', tierIndex: 5 };
  return { score: 50, label: '≤ 72% (50%)', tierIndex: 6 };
}

export function getAgentTransferScore(trPercent: number, callsAnswered = 1): AgentTierScore {
  if (callsAnswered <= 0 && trPercent <= 0) return { score: 0, label: '0% (No Calls)', tierIndex: -1 };
  const rounded = Number(trPercent.toFixed(1));
  if (rounded <= 12.0) return { score: 110, label: '≤ 12% (110%)', tierIndex: 0 };
  if (rounded <= 12.9) return { score: 100, label: '12.1% - 12.9% (100%)', tierIndex: 1 };
  if (rounded <= 13.9) return { score: 90, label: '13.0% - 13.9% (90%)', tierIndex: 2 };
  if (rounded <= 14.5) return { score: 80, label: '14.0% - 14.5% (80%)', tierIndex: 3 };
  if (rounded <= 14.9) return { score: 70, label: '14.6% - 14.9% (70%)', tierIndex: 4 };
  return { score: 50, label: '≥ 15% (50%)', tierIndex: 5 };
}

export function getAgentAbsenceScore(absences: number): AgentTierScore {
  if (absences === 0) return { score: 100, label: '0 (100%)', tierIndex: 0 };
  if (absences === 1) return { score: 75, label: '1 (75%)', tierIndex: 1 };
  if (absences === 2) return { score: 50, label: '2 (50%)', tierIndex: 2 };
  return { score: 0, label: '≥ 3 (0%)', tierIndex: 3 };
}

export function getAgentLateScore(lates: number): AgentTierScore {
  if (lates === 0) return { score: 100, label: '0 (100%)', tierIndex: 0 };
  if (lates === 1) return { score: 75, label: '1 (75%)', tierIndex: 1 };
  if (lates === 2) return { score: 50, label: '2 (50%)', tierIndex: 2 };
  return { score: 0, label: '≥ 3 (0%)', tierIndex: 3 };
}

export function getAgentKpiBonus(kpiScore: number): { bonus: number; tier: string; tierIndex: number } {
  const rounded = Number(kpiScore.toFixed(1));
  if (rounded >= 95.0) return { bonus: 5250, tier: '≥ 95%+', tierIndex: 0 };
  if (rounded >= 90.0) return { bonus: 5000, tier: '90 - 94%', tierIndex: 1 };
  if (rounded >= 87.0) return { bonus: 4500, tier: '87 - 89%', tierIndex: 2 };
  if (rounded >= 85.0) return { bonus: 2500, tier: '85 - 86%', tierIndex: 3 };
  if (rounded >= 80.0) return { bonus: 1975, tier: '80 - 84%', tierIndex: 4 };
  return { bonus: 0, tier: '≤ 79%', tierIndex: 5 };
}

export function getAgentSalesCommission(salesAmount: number): {
  bonus: number;
  tier: string;
  tierIndex: number;
} {
  if (salesAmount >= 7000) return { bonus: 8000, tier: '$7,000+', tierIndex: 0 };
  if (salesAmount >= 6500) return { bonus: 7000, tier: '$6,500 - $6,999', tierIndex: 1 };
  if (salesAmount >= 6000) return { bonus: 6500, tier: '$6,000 - $6,499', tierIndex: 2 };
  if (salesAmount >= 5500) return { bonus: 6000, tier: '$5,500 - $5,999', tierIndex: 3 };
  if (salesAmount >= 5000) return { bonus: 5500, tier: '$5,000 - $5,499', tierIndex: 4 };
  if (salesAmount >= 4500) return { bonus: 5250, tier: '$4,500 - $4,999', tierIndex: 5 };
  if (salesAmount >= 4000) return { bonus: 4500, tier: '$4,000 - $4,499', tierIndex: 6 };
  if (salesAmount >= 3500) return { bonus: 4000, tier: '$3,500 - $3,999', tierIndex: 7 };
  if (salesAmount >= 2000) return { bonus: 3750, tier: '$2,000 - $3,499', tierIndex: 8 };
  if (salesAmount >= 1000) return { bonus: 2250, tier: '$1,000 - $1,999', tierIndex: 9 };
  if (salesAmount >= 500) return { bonus: 750, tier: '$500 - $999', tierIndex: 10 };
  return { bonus: 0, tier: '< $500', tierIndex: 11 };
}

export function getNetsolAcqBonus(attainmentPct: number): { pctMultiplier: number; tier: string } {
  if (attainmentPct >= 200) return { pctMultiplier: 0.4, tier: '≥ 200% (+40% Bonus)' };
  if (attainmentPct >= 161) return { pctMultiplier: 0.3, tier: '161% - 200% (+30% Bonus)' };
  if (attainmentPct >= 131) return { pctMultiplier: 0.2, tier: '131% - 160% (+20% Bonus)' };
  if (attainmentPct >= 100) return { pctMultiplier: 0.1, tier: '100% - 130% (+10% Bonus)' };
  return { pctMultiplier: 0.0, tier: '< 100% (No extra bonus)' };
}

export function evaluateAgentQualifiers(params: {
  plan: AgentTenurePlan;
  phaseIn?: AgentResPhaseIn;
  surveyTakeRate: number;
  acqPerCall: number;
  agentResolution: number;
  xfer2Survey?: number;
}) {
  const cfg = getAgentPlanConfig(params.plan, params.phaseIn ?? 'dec_26');
  const takeRateMet = params.surveyTakeRate >= cfg.qualifiers.takeRateMin;
  const agentResMet = params.agentResolution >= cfg.qualifiers.agentResMin;
  const acqMet = params.acqPerCall >= cfg.qualifiers.acqPerCallMin;

  const kpiBonusQualified = takeRateMet && agentResMet;
  const salesCommissionQualified = takeRateMet && acqMet && agentResMet;
  const csatDisputeQualified = takeRateMet && (params.xfer2Survey ?? 0) >= 50.0;

  return {
    config: cfg,
    takeRateMet,
    agentResMet,
    acqMet,
    kpiBonusQualified,
    salesCommissionQualified,
    csatDisputeQualified
  };
}

// ----------------- Official DEAM SME NS/Rcom Team Agent Resolution % (30%) -----------------

export function getSmeAgentResScore(agentRes: number): AgentTierScore {
  const rounded = Number(agentRes.toFixed(1));
  if (rounded >= 93.0) return { score: 110, label: '≥ 93.0% (110%)', tierIndex: 0 };
  if (rounded >= 91.0) return { score: 100, label: '91.0 - 92.9% (100%)', tierIndex: 1 };
  if (rounded >= 89.5) return { score: 90, label: '89.5 - 90.9% (90%)', tierIndex: 2 };
  if (rounded >= 88.0) return { score: 80, label: '88.0 - 89.4% (80%)', tierIndex: 3 };
  if (rounded >= 86.5) return { score: 70, label: '86.5 - 87.9% (70%)', tierIndex: 4 };
  return { score: 50, label: '< 86.5% (50%)', tierIndex: 5 };
}
