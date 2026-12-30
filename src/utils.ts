export function formatCurrency(amount: number): string {
  const isNegative = amount < 0;
  const abs = Math.abs(amount);
  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0
  }).format(abs);
  return isNegative ? `-${formatted}` : formatted;
}

export function formatCurrencyAccounting(amount: number, decimals: number = 0): string {
  if (amount === 0 && decimals > 0) {
    return '$ -';
  }
  const formatted = Math.abs(amount).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
  if (amount < 0) {
    return `($${formatted})`;
  }
  return `$${formatted}`;
}

export function formatSpreadsheetAccounting(amount: number, decimals: number = 2): string {
  if (amount === 0) {
    return '$ -';
  }
  const formatted = Math.abs(amount).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
  if (amount < 0) {
    return `$ (${formatted})`;
  }
  return `$ ${formatted}`;
}

export function formatSpreadsheetRenewal(amount: number, decimals: number = 2): string {
  if (amount === 0) {
    return '$ -';
  }
  const formatted = Math.abs(amount).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
  if (amount < 0) {
    return `-$ ${formatted}`;
  }
  return `$ ${formatted}`;
}

export function formatCurrencyWithDash(amount: number, decimals: number = 2): string {
  const formatted = Math.abs(amount).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
  if (amount < 0) {
    return `-$ ${formatted}`;
  }
  if (amount === 0) {
    return '$ -';
  }
  return `$ ${formatted}`;
}

export function formatAHT(seconds: number): string {
  if (isNaN(seconds) || seconds <= 0) return '0s';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

export function formatPercent(val: number): string {
  if (isNaN(val)) return '0.0%';
  return `${val.toFixed(1)}%`;
}

export function formatScore(val: number, decimals: number = 2): string {
  if (isNaN(val)) return '0.00';
  return val.toFixed(decimals);
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map(p => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

/**
 * Official KPI METRICS-DEAM Calculation Helper
 * Aligned with 2026 DEAM Voice Matrix:
 * EOC Score: 15% | AHT: 25% | Voice Resolution: 30% | P2P: 15% | Transfer: 5% | Absent: 5% | Late: 5%
 */
export function calculateAgentCompositeKpi(agent: {
  voiceCsat?: number;
  aht?: number;
  voiceAgentResolution?: number;
  payToPerformance?: number;
  transferPercent?: number;
  absentCount?: number;
  lateCount?: number;
  takeRate?: number;
  salesAcq?: number;
  acqPerCall?: number;
  callsAnswered?: number;
  transferToSurveyPercent?: number;
}) {
  const csat = agent.voiceCsat ?? 0;
  const aht = agent.aht ?? 0;
  const res = agent.voiceAgentResolution ?? 0;
  const p2p = agent.payToPerformance ?? 0;
  const transfer = agent.transferPercent ?? 0;
  const absences = agent.absentCount ?? 0;
  const lates = agent.lateCount ?? 0;

  // EOC Score (15%)
  let eocScore = 0;
  if (csat > 0) {
    const rCsat = Number(csat.toFixed(2));
    if (rCsat >= 4.96) eocScore = 110;
    else if (rCsat >= 4.93) eocScore = 100;
    else if (rCsat >= 4.89) eocScore = 90;
    else if (rCsat >= 4.85) eocScore = 80;
    else eocScore = 50;
  }

  // AHT Score (25%)
  let ahtScore = 0;
  if (aht > 0) {
    const rAht = Math.round(aht);
    if (rAht <= 1000) ahtScore = 100;
    else if (rAht <= 1010) ahtScore = 90;
    else if (rAht <= 1019) ahtScore = 80;
    else if (rAht <= 1029) ahtScore = 70;
    else if (rAht <= 1039) ahtScore = 60;
    else ahtScore = 50;
  }

  // Voice Resolution Score (30%)
  let resScore = 0;
  if (res > 0) {
    const rRes = Number(res.toFixed(1));
    if (rRes >= 97.0) resScore = 110;
    else if (rRes >= 94.0) resScore = 100;
    else if (rRes >= 92.0) resScore = 90;
    else if (rRes >= 90.0) resScore = 80;
    else if (rRes >= 87.1) resScore = 70;
    else resScore = 50;
  }

  // P2P Score (15%)
  let p2pScore = 0;
  if (p2p > 0) {
    const rP2p = Math.round(p2p);
    if (rP2p >= 87) p2pScore = 110;
    else if (rP2p >= 83) p2pScore = 100;
    else if (rP2p >= 80) p2pScore = 90;
    else if (rP2p >= 77) p2pScore = 80;
    else if (rP2p >= 75) p2pScore = 70;
    else if (rP2p >= 73) p2pScore = 60;
    else p2pScore = 50;
  }

  // Transfer Score (5%)
  let trScore = 0;
  const calls = agent.callsAnswered ?? 0;
  if (calls > 0 || transfer > 0) {
    const rTr = Number(transfer.toFixed(1));
    if (rTr <= 12.0) trScore = 110;
    else if (rTr <= 12.9) trScore = 100;
    else if (rTr <= 13.9) trScore = 90;
    else if (rTr <= 14.5) trScore = 80;
    else if (rTr <= 14.9) trScore = 70;
    else trScore = 50;
  }

  // Absent Score (5%)
  let absScore = 0;
  if (absences === 0) absScore = 100;
  else if (absences === 1) absScore = 75;
  else if (absences === 2) absScore = 50;
  else absScore = 0;

  // Late Score (5%)
  let lateScore = 0;
  if (lates === 0) lateScore = 100;
  else if (lates === 1) lateScore = 75;
  else if (lates === 2) lateScore = 50;
  else lateScore = 0;

  // Composite Weighted KPI Score
  const compositeScore = Number((
    0.15 * eocScore +
    0.25 * ahtScore +
    0.30 * resScore +
    0.15 * p2pScore +
    0.05 * trScore +
    0.05 * absScore +
    0.05 * lateScore
  ).toFixed(2));

  // KPI Bonus Scale
  let bonusPhp = 0;
  let bonusTier = '≤ 79%';
  const rComposite = Number(compositeScore.toFixed(1));
  if (rComposite >= 95.0) {
    bonusPhp = 5250;
    bonusTier = '≥ 95%+';
  } else if (rComposite >= 90.0) {
    bonusPhp = 5000;
    bonusTier = '90 - 94%';
  } else if (rComposite >= 87.0) {
    bonusPhp = 4500;
    bonusTier = '87 - 89%';
  } else if (rComposite >= 85.0) {
    bonusPhp = 2500;
    bonusTier = '85 - 86%';
  } else if (rComposite >= 80.0) {
    bonusPhp = 1975;
    bonusTier = '80 - 84%';
  } else {
    bonusPhp = 0;
    bonusTier = '≤ 79%';
  }

  // Mandatory Qualifiers
  const takeRate = agent.takeRate ?? 0;
  const acqPerCall = agent.acqPerCall !== undefined ? agent.acqPerCall : (calls > 0 ? (agent.salesAcq ?? 0) / calls : 0);
  const xfer2Survey = agent.transferToSurveyPercent ?? 0;

  const kpiBonusQualified = takeRate >= 25.0;
  const salesCommissionQualified = takeRate >= 25.0 && acqPerCall >= 5.85 && csat >= 4.90;
  const csatDisputeQualified = takeRate >= 25.0 && xfer2Survey >= 50.0;

  return {
    compositeScore,
    bonusPhp,
    bonusTier,
    kpiBonusQualified,
    salesCommissionQualified,
    csatDisputeQualified,
    qualifiedBonusPhp: kpiBonusQualified ? bonusPhp : 0,
    acqPerCall
  };
}

/**
 * Calculates ACQ Needed to Hit $5.00 per Call Answered
 * Negative result means surplus (exceeded the $5.00 qualifier)
 */
export function computeSalesAcqNeeded(callsAnswered: number, salesAcq: number): number {
  if (callsAnswered <= 0) return 0;
  return Number(((callsAnswered * 5) - salesAcq).toFixed(2));
}

/**
 * Calculates Renewal Needed to Hit $16.00 per Call Answered
 * Negative result means surplus (exceeded the $16.00 qualifier)
 */
export function computeSalesRenNeeded(callsAnswered: number, salesRen: number): number {
  if (callsAnswered <= 0) return 0;
  return Number(((callsAnswered * 16) - salesRen).toFixed(2));
}

/**
 * Calculates number of consecutive 100% positive surveys needed to achieve target resolution rate (e.g. 85%)
 * Formula: (currentPositive + x) / (totalSurveys + x) >= targetRate / 100
 */
export function computeSurveysNeededForRate(currentRate: number, totalSurveys: number, targetRate: number = 85): number {
  if (totalSurveys <= 0) return 0;
  if (currentRate >= targetRate) return 0;
  const T = targetRate / 100;
  const currentPositive = (currentRate / 100) * totalSurveys;
  const needed = Math.ceil((T * totalSurveys - currentPositive) / (1 - T));
  return Math.max(0, needed);
}

/**
 * Calculates number of 5.0 CSAT surveys needed to achieve target CSAT score (e.g. 4.900)
 */
export function computeSurveysNeededForCsat(currentCsat: number, totalSurveys: number, targetCsat: number = 4.900): number {
  if (totalSurveys <= 0) return 0;
  if (currentCsat >= targetCsat) return 0;
  const diff = 5.0 - targetCsat;
  if (diff <= 0) return 0;
  const needed = Math.ceil((totalSurveys * (targetCsat - currentCsat)) / diff);
  return Math.max(0, needed);
}

/**
 * Standard benchmarks for surveys needed calculations
 */
export const DEFAULT_SURVEY_RATE_BENCHMARK = 85.0;
export const DEFAULT_SURVEY_CSAT_BENCHMARK = 4.900;

/**
 * Helper to get status descriptor for surveys needed
 */
export function getSurveysNeededStatus(vrrNeeded: number = 0, fcrNeeded: number = 0, eocNeeded: number = 0) {
  const total = (vrrNeeded > 0 ? vrrNeeded : 0) + (fcrNeeded > 0 ? fcrNeeded : 0) + (eocNeeded > 0 ? eocNeeded : 0);
  const isAllOnTarget = total === 0;
  
  let label = '';
  if (isAllOnTarget) {
    label = 'On Target (0 Needed)';
  } else {
    const parts: string[] = [];
    if (vrrNeeded > 0) parts.push(`+${vrrNeeded} VRR`);
    if (fcrNeeded > 0) parts.push(`+${fcrNeeded} FCR`);
    if (eocNeeded > 0) parts.push(`+${eocNeeded} EOC`);
    label = parts.join(' • ');
  }

  return {
    totalDeficit: total,
    isAllOnTarget,
    label
  };
}

/**
 * Standard team target for Leads Running
 */
export const DEFAULT_LEAD_TARGET = 6;

/**
 * Calculates missing leads needed to achieve the target (target is 6)
 */
export function computeLeadsMissing(leads: number, target: number = DEFAULT_LEAD_TARGET): number {
  const current = Number(leads) || 0;
  return Math.max(0, target - current);
}

/**
 * Calculates surplus leads generated beyond target
 */
export function computeLeadsSurplus(leads: number, target: number = DEFAULT_LEAD_TARGET): number {
  const current = Number(leads) || 0;
  return Math.max(0, current - target);
}

/**
 * Helper to get status descriptor for Leads Running
 */
export function getLeadsStatus(leads: number, target: number = DEFAULT_LEAD_TARGET) {
  const current = Number(leads) || 0;
  const missing = Math.max(0, target - current);
  const surplus = Math.max(0, current - target);
  const isMet = current >= target;
  const pct = target > 0 ? (current / target) * 100 : 0;
  
  let label = '';
  if (current >= target) {
    label = surplus > 0 ? `Target Met (+${surplus} Surplus)` : 'Target Met (6/6)';
  } else if (current > 0) {
    label = `Missing ${missing} (${current}/${target})`;
  } else {
    label = `Missing ${missing} (0/${target})`;
  }

  return { current, target, missing, surplus, isMet, pct, label };
}
