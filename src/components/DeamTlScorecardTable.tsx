import React from 'react';
import { Copy, Check, Calculator, Award, TrendingUp, AlertCircle, ArrowUpRight } from 'lucide-react';

export interface TierInfo {
  score: number;
  label: string;
  tierIndex: number;
}

interface Props {
  csat: number;
  aht: number;
  fcr: number;
  takeRate: number;
  coachingPerAgent: number;
  absences: number;
  lates: number;
  csatInfo: TierInfo;
  ahtInfo: TierInfo;
  fcrInfo: TierInfo;
  trInfo: TierInfo;
  coachingInfo: TierInfo;
  absenceInfo: TierInfo;
  lateInfo: TierInfo;
  compositeKpiScore: number;
  kpiBonus: { bonus: number; tier: string };
  onShowToast: (msg: string) => void;
}

export const DeamTlScorecardTable: React.FC<Props> = ({
  csat,
  aht,
  fcr,
  takeRate,
  coachingPerAgent,
  absences,
  lates,
  csatInfo,
  ahtInfo,
  fcrInfo,
  trInfo,
  coachingInfo,
  absenceInfo,
  lateInfo,
  compositeKpiScore,
  kpiBonus,
  onShowToast
}) => {
  const [copied, setCopied] = React.useState(false);

  // Copy matrix TSV formatted for Excel / Sheets
  const handleCopyTsv = () => {
    const tsv = [
      'DEAM TL\t\t\t\t\t\t\t\t\t\t\t\t\t',
      'Team CSAT\t\tTeam AHT\t\tTeam FCR %\t\tTeam Take Rate\t\tCoaching/Perf Review\t\tNo Absent\t\tNo Late\t',
      '20%\t\t20%\t\t20%\t\t20%\t\t10%\t\t5%\t\t5%\t',
      '≥4.96\t110%\t≤1000\t100%\t≥90%\t110%\t25%+\t110%\t2\t100%\t0\t100%\t0\t100%',
      '4.93- 4.95\t100%\t1001 - 1010\t90%\t87 -89%\t100%\t23%-24%\t100%\t0 or 1\t50%\t1\t75%\t1\t75%',
      '4.89 - 4.92\t90%\t1011 - 1019\t80%\t85 - 86%\t90%\t21%-22%\t80%\t\t\t2\t50%\t2\t50%',
      '4.85 - 4.88\t80%\t1020 - 1029\t70%\t82- 84%\t80%\t19%-20%\t70%\t\t\t≥ 3\t0%\t≥ 3\t0%',
      '≤ 4.84\t50%\t1030 - 1039\t60%\t80 - 81%\t70%\t≤18%\t50%\t\t\t\t\t\t',
      '\t\t≥1040\t50%\t≤ 79%\t50%\t\t\t\t\t\t\t\t'
    ].join('\n');

    navigator.clipboard.writeText(tsv);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    onShowToast('Official DEAM TL Scorecard Matrix copied to clipboard!');
  };

  // Copy Calculation Summary
  const handleCopyCalculation = () => {
    const summary = [
      '=== DEAM TEAM LEADER (TL) SCORECARD CALCULATION ===',
      `Composite KPI Score: ${compositeKpiScore}% (${kpiBonus.tier})`,
      `Qualified KPI Bonus: ₱${kpiBonus.bonus.toLocaleString()} PHP`,
      '',
      'DETAILED BREAKDOWN:',
      `• Team CSAT (20%): ${csat.toFixed(3)} → ${csatInfo.label} = ${(0.2 * csatInfo.score).toFixed(2)}%`,
      `• Team AHT (20%): ${Math.round(aht)}s → ${ahtInfo.label} = ${(0.2 * ahtInfo.score).toFixed(2)}%`,
      `• Team FCR % (20%): ${fcr.toFixed(1)}% → ${fcrInfo.label} = ${(0.2 * fcrInfo.score).toFixed(2)}%`,
      `• Team Take Rate (20%): ${takeRate.toFixed(1)}% → ${trInfo.label} = ${(0.2 * trInfo.score).toFixed(2)}%`,
      `• Coaching/Review (10%): ${coachingPerAgent} per agent → ${coachingInfo.label} = ${(0.1 * coachingInfo.score).toFixed(2)}%`,
      `• No Absent (5%): ${absences} absences → ${absenceInfo.label} = ${(0.05 * absenceInfo.score).toFixed(2)}%`,
      `• No Late (5%): ${lates} lates → ${lateInfo.label} = ${(0.05 * lateInfo.score).toFixed(2)}%`,
      '--------------------------------------------------',
      `TOTAL WEIGHTED SCORE = ${compositeKpiScore}%`,
      `KPI INCENTIVE PAYOUT = ₱${kpiBonus.bonus.toLocaleString()} PHP`
    ].join('\n');

    navigator.clipboard.writeText(summary);
    onShowToast('Leader Scorecard Calculation breakdown copied!');
  };

  // Table Structure exact matching the image
  // 7 columns:
  // CSAT (5 rows), AHT (6 rows), FCR (6 rows), Take Rate (5 rows), Coaching (2 rows), Absent (4 rows), Late (4 rows)
  const rows = [
    // Row 0
    {
      csat: { crit: '≥4.96', pct: '110%', isRed: false, rowIdx: 0 },
      aht: { crit: '≤1000', pct: '100%', isRed: false, rowIdx: 0 },
      fcr: { crit: '≥90%', pct: '110%', isRed: false, rowIdx: 0 },
      tr: { crit: '25%+', pct: '110%', isRed: false, rowIdx: 0 },
      coaching: { crit: '2', pct: '100%', isRed: false, rowIdx: 0 },
      absent: { crit: '0', pct: '100%', isRed: false, rowIdx: 0 },
      late: { crit: '0', pct: '100%', isRed: false, rowIdx: 0 }
    },
    // Row 1
    {
      csat: { crit: '4.93- 4.95', pct: '100%', isRed: false, rowIdx: 1 },
      aht: { crit: '1001 - 1010', pct: '90%', isRed: false, rowIdx: 1 },
      fcr: { crit: '87 -89%', pct: '100%', isRed: false, rowIdx: 1 },
      tr: { crit: '23%-24%', pct: '100%', isRed: false, rowIdx: 1 },
      coaching: { crit: '0 or 1', pct: '50%', isRed: true, rowIdx: 1 },
      absent: { crit: '1', pct: '75%', isRed: false, rowIdx: 1 },
      late: { crit: '1', pct: '75%', isRed: false, rowIdx: 1 }
    },
    // Row 2
    {
      csat: { crit: '4.89 - 4.92', pct: '90%', isRed: false, rowIdx: 2 },
      aht: { crit: '1011 - 1019', pct: '80%', isRed: false, rowIdx: 2 },
      fcr: { crit: '85 - 86%', pct: '90%', isRed: false, rowIdx: 2 },
      tr: { crit: '21%-22%', pct: '80%', isRed: false, rowIdx: 2 },
      coaching: null,
      absent: { crit: '2', pct: '50%', isRed: false, rowIdx: 2 },
      late: { crit: '2', pct: '50%', isRed: false, rowIdx: 2 }
    },
    // Row 3
    {
      csat: { crit: '4.85 - 4.88', pct: '80%', isRed: false, rowIdx: 3 },
      aht: { crit: '1020 - 1029', pct: '70%', isRed: false, rowIdx: 3 },
      fcr: { crit: '82- 84%', pct: '80%', isRed: false, rowIdx: 3 },
      tr: { crit: '19%-20%', pct: '70%', isRed: false, rowIdx: 3 },
      coaching: null,
      absent: { crit: '≥ 3', pct: '0%', isRed: true, rowIdx: 3 },
      late: { crit: '≥ 3', pct: '0%', isRed: true, rowIdx: 3 }
    },
    // Row 4
    {
      csat: { crit: '≤ 4.84', pct: '50%', isRed: true, rowIdx: 4 },
      aht: { crit: '1030 - 1039', pct: '60%', isRed: false, rowIdx: 4 },
      fcr: { crit: '80 - 81%', pct: '70%', isRed: false, rowIdx: 4 },
      tr: { crit: '≤18%', pct: '50%', isRed: true, rowIdx: 4 },
      coaching: null,
      absent: null,
      late: null
    },
    // Row 5
    {
      csat: null,
      aht: { crit: '≥1040', pct: '50%', isRed: true, rowIdx: 5 },
      fcr: { crit: '≤ 79%', pct: '50%', isRed: true, rowIdx: 5 },
      tr: null,
      coaching: null,
      absent: null,
      late: null
    }
  ];

  return (
    <div className="space-y-4">
      {/* Official DEAM TL Spreadsheet Table Card */}
      <div className="bg-slate-900 border-2 border-indigo-500/40 rounded-2xl overflow-hidden shadow-2xl">
        {/* Header Bar */}
        <div className="bg-[#243577] px-4 py-2.5 flex items-center justify-between border-b border-indigo-400/30">
          <div className="flex items-center gap-2">
            <h3 className="text-yellow-400 font-black tracking-wider text-base sm:text-lg uppercase drop-shadow-sm font-sans">
              DEAM TL
            </h3>
            <span className="text-[11px] text-indigo-200 font-medium px-2 py-0.5 rounded bg-black/25">
              Official Leader Scorecard Matrix
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyTsv}
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-lg bg-indigo-900/60 hover:bg-indigo-800 text-white border border-indigo-400/40 transition-all shadow-xs"
              title="Copy matrix table formatted for Google Sheets or Excel"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy Matrix'}</span>
            </button>
            <button
              onClick={handleCopyCalculation}
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-lg bg-emerald-700/80 hover:bg-emerald-600 text-white transition-all shadow-xs"
              title="Copy detailed calculation breakdown"
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>Copy Math</span>
            </button>
          </div>
        </div>

        {/* The Matrix Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse font-sans">
            {/* Primary Columns Header */}
            <thead>
              <tr className="bg-[#006096] text-white font-bold text-center border-b border-slate-700">
                <th colSpan={2} className="py-2 px-2 border-r border-slate-600 text-xs">
                  Team CSAT
                </th>
                <th colSpan={2} className="py-2 px-2 border-r border-slate-600 text-xs">
                  <span className="inline-flex items-center gap-1">
                    Team <span className="bg-yellow-400 text-slate-950 px-1 py-0.2 rounded font-black text-[11px]">AHT</span>
                  </span>
                </th>
                <th colSpan={2} className="py-2 px-2 border-r border-slate-600 text-xs">
                  Team FCR %
                </th>
                <th colSpan={2} className="py-2 px-2 border-r border-slate-600 text-xs">
                  Team Take Rate
                </th>
                <th colSpan={2} className="py-2 px-2 border-r border-slate-600 text-xs">
                  Coaching/Perf Review
                </th>
                <th colSpan={2} className="py-2 px-2 border-r border-slate-600 text-xs">
                  No Absent
                </th>
                <th colSpan={2} className="py-2 px-2 text-xs">
                  No Late
                </th>
              </tr>

              {/* Weights Sub-header */}
              <tr className="bg-[#1a445d] text-white font-bold text-center border-b border-slate-600">
                <th colSpan={2} className="py-1.5 px-2 border-r border-slate-600 text-xs">
                  20%
                </th>
                <th colSpan={2} className="py-1.5 px-2 border-r border-slate-600 text-xs">
                  20%
                </th>
                <th colSpan={2} className="py-1.5 px-2 border-r border-slate-600 text-xs">
                  20%
                </th>
                <th colSpan={2} className="py-1.5 px-2 border-r border-slate-600 text-xs">
                  20%
                </th>
                <th colSpan={2} className="py-1.5 px-2 border-r border-slate-600 text-xs">
                  10%
                </th>
                <th colSpan={2} className="py-1.5 px-2 border-r border-slate-600 text-xs">
                  5%
                </th>
                <th colSpan={2} className="py-1.5 px-2 text-xs">
                  5%
                </th>
              </tr>
            </thead>

            {/* Matrix Body */}
            <tbody className="bg-[#0b1320] text-slate-100 font-mono text-[11px]">
              {rows.map((row, idx) => {
                const isCsatActive = row.csat?.rowIdx === csatInfo.tierIndex;
                const isAhtActive = row.aht?.rowIdx === ahtInfo.tierIndex;
                const isFcrActive = row.fcr?.rowIdx === fcrInfo.tierIndex;
                const isTrActive = row.tr?.rowIdx === trInfo.tierIndex;
                const isCoachingActive = row.coaching?.rowIdx === coachingInfo.tierIndex;
                const isAbsentActive = row.absent?.rowIdx === absenceInfo.tierIndex;
                const isLateActive = row.late?.rowIdx === lateInfo.tierIndex;

                return (
                  <tr key={idx} className="border-b border-slate-800">
                    {/* CSAT Column */}
                    {row.csat ? (
                      <>
                        <td
                          className={`py-2 px-2.5 text-center border-r border-slate-700/60 transition-all ${
                            row.csat.isRed ? 'bg-[#b71c1c] text-white font-bold' : ''
                          } ${isCsatActive ? 'ring-2 ring-amber-400 bg-amber-500/20 font-black' : ''}`}
                        >
                          <div className="flex items-center justify-center gap-1">
                            {row.csat.crit}
                            {isCsatActive && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />}
                          </div>
                        </td>
                        <td
                          className={`py-2 px-2.5 text-center border-r-2 border-slate-600 transition-all font-bold ${
                            row.csat.isRed ? 'bg-[#b71c1c] text-white' : 'text-slate-200'
                          } ${isCsatActive ? 'ring-2 ring-amber-400 bg-amber-500/20 text-amber-300' : ''}`}
                        >
                          {row.csat.pct}
                        </td>
                      </>
                    ) : (
                      <td colSpan={2} className="border-r-2 border-slate-600 bg-slate-950/40" />
                    )}

                    {/* AHT Column */}
                    {row.aht ? (
                      <>
                        <td
                          className={`py-2 px-2.5 text-center border-r border-slate-700/60 transition-all ${
                            row.aht.isRed ? 'bg-[#b71c1c] text-white font-bold' : ''
                          } ${isAhtActive ? 'ring-2 ring-amber-400 bg-amber-500/20 font-black' : ''}`}
                        >
                          <div className="flex items-center justify-center gap-1">
                            {row.aht.crit}
                            {isAhtActive && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />}
                          </div>
                        </td>
                        <td
                          className={`py-2 px-2.5 text-center border-r-2 border-slate-600 transition-all font-bold ${
                            row.aht.isRed ? 'bg-[#b71c1c] text-white' : 'text-slate-200'
                          } ${isAhtActive ? 'ring-2 ring-amber-400 bg-amber-500/20 text-amber-300' : ''}`}
                        >
                          {row.aht.pct}
                        </td>
                      </>
                    ) : (
                      <td colSpan={2} className="border-r-2 border-slate-600 bg-slate-950/40" />
                    )}

                    {/* FCR Column */}
                    {row.fcr ? (
                      <>
                        <td
                          className={`py-2 px-2.5 text-center border-r border-slate-700/60 transition-all ${
                            row.fcr.isRed ? 'bg-[#b71c1c] text-white font-bold' : ''
                          } ${isFcrActive ? 'ring-2 ring-amber-400 bg-amber-500/20 font-black' : ''}`}
                        >
                          <div className="flex items-center justify-center gap-1">
                            {row.fcr.crit}
                            {isFcrActive && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />}
                          </div>
                        </td>
                        <td
                          className={`py-2 px-2.5 text-center border-r-2 border-slate-600 transition-all font-bold ${
                            row.fcr.isRed ? 'bg-[#b71c1c] text-white' : 'text-slate-200'
                          } ${isFcrActive ? 'ring-2 ring-amber-400 bg-amber-500/20 text-amber-300' : ''}`}
                        >
                          {row.fcr.pct}
                        </td>
                      </>
                    ) : (
                      <td colSpan={2} className="border-r-2 border-slate-600 bg-slate-950/40" />
                    )}

                    {/* Take Rate Column */}
                    {row.tr ? (
                      <>
                        <td
                          className={`py-2 px-2.5 text-center border-r border-slate-700/60 transition-all ${
                            row.tr.isRed ? 'bg-[#b71c1c] text-white font-bold' : ''
                          } ${isTrActive ? 'ring-2 ring-amber-400 bg-amber-500/20 font-black' : ''}`}
                        >
                          <div className="flex items-center justify-center gap-1">
                            {row.tr.crit}
                            {isTrActive && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />}
                          </div>
                        </td>
                        <td
                          className={`py-2 px-2.5 text-center border-r-2 border-slate-600 transition-all font-bold ${
                            row.tr.isRed ? 'bg-[#b71c1c] text-white' : 'text-slate-200'
                          } ${isTrActive ? 'ring-2 ring-amber-400 bg-amber-500/20 text-amber-300' : ''}`}
                        >
                          {row.tr.pct}
                        </td>
                      </>
                    ) : (
                      <td colSpan={2} className="border-r-2 border-slate-600 bg-slate-950/40" />
                    )}

                    {/* Coaching Column */}
                    {row.coaching ? (
                      <>
                        <td
                          className={`py-2 px-2.5 text-center border-r border-slate-700/60 transition-all ${
                            row.coaching.isRed ? 'bg-[#b71c1c] text-white font-bold' : ''
                          } ${isCoachingActive ? 'ring-2 ring-amber-400 bg-amber-500/20 font-black' : ''}`}
                        >
                          <div className="flex items-center justify-center gap-1">
                            {row.coaching.crit}
                            {isCoachingActive && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />}
                          </div>
                        </td>
                        <td
                          className={`py-2 px-2.5 text-center border-r-2 border-slate-600 transition-all font-bold ${
                            row.coaching.isRed ? 'bg-[#b71c1c] text-white' : 'text-slate-200'
                          } ${isCoachingActive ? 'ring-2 ring-amber-400 bg-amber-500/20 text-amber-300' : ''}`}
                        >
                          {row.coaching.pct}
                        </td>
                      </>
                    ) : (
                      <td colSpan={2} className="border-r-2 border-slate-600 bg-slate-950/40" />
                    )}

                    {/* Absent Column */}
                    {row.absent ? (
                      <>
                        <td
                          className={`py-2 px-2.5 text-center border-r border-slate-700/60 transition-all ${
                            row.absent.isRed ? 'bg-[#b71c1c] text-white font-bold' : ''
                          } ${isAbsentActive ? 'ring-2 ring-amber-400 bg-amber-500/20 font-black' : ''}`}
                        >
                          <div className="flex items-center justify-center gap-1">
                            {row.absent.crit}
                            {isAbsentActive && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />}
                          </div>
                        </td>
                        <td
                          className={`py-2 px-2.5 text-center border-r-2 border-slate-600 transition-all font-bold ${
                            row.absent.isRed ? 'bg-[#b71c1c] text-white' : 'text-slate-200'
                          } ${isAbsentActive ? 'ring-2 ring-amber-400 bg-amber-500/20 text-amber-300' : ''}`}
                        >
                          {row.absent.pct}
                        </td>
                      </>
                    ) : (
                      <td colSpan={2} className="border-r-2 border-slate-600 bg-slate-950/40" />
                    )}

                    {/* Late Column */}
                    {row.late ? (
                      <>
                        <td
                          className={`py-2 px-2.5 text-center border-r border-slate-700/60 transition-all ${
                            row.late.isRed ? 'bg-[#b71c1c] text-white font-bold' : ''
                          } ${isLateActive ? 'ring-2 ring-amber-400 bg-amber-500/20 font-black' : ''}`}
                        >
                          <div className="flex items-center justify-center gap-1">
                            {row.late.crit}
                            {isLateActive && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />}
                          </div>
                        </td>
                        <td
                          className={`py-2 px-2.5 text-center transition-all font-bold ${
                            row.late.isRed ? 'bg-[#b71c1c] text-white' : 'text-slate-200'
                          } ${isLateActive ? 'ring-2 ring-amber-400 bg-amber-500/20 text-amber-300' : ''}`}
                        >
                          {row.late.pct}
                        </td>
                      </>
                    ) : (
                      <td colSpan={2} className="bg-slate-950/40" />
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Legend & Active Status Footer */}
        <div className="bg-slate-950 px-4 py-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-400">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#b71c1c]" />
              <span>Red: Below Target / Minimum Standard</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs border-2 border-amber-400 bg-amber-500/30" />
              <span className="text-amber-300 font-medium">Gold Outline: Current Live Team Metric Tier</span>
            </span>
          </div>

          <div className="text-slate-300">
            Current Floor Composite: <strong className="text-emerald-400">{compositeKpiScore}%</strong>
          </div>
        </div>
      </div>

      {/* Step-by-Step Mathematical Calculation Ledger */}
      <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-4 shadow-xl space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-700">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-indigo-600/30 text-indigo-400 rounded-lg">
              <Calculator className="w-4 h-4" />
            </div>
            <h4 className="font-bold text-white text-sm">
              Team Leader Scorecard Calculation Ledger
            </h4>
          </div>
          <span className="text-xs bg-indigo-500/20 text-indigo-300 px-2.5 py-0.5 rounded-full font-bold border border-indigo-500/30 font-mono">
            {compositeKpiScore}% Total Score
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-900/90 text-slate-400 font-semibold border-b border-slate-700">
                <th className="py-2 px-3">Metric</th>
                <th className="py-2 px-3">Live Team Value</th>
                <th className="py-2 px-3 text-center">Scorecard Tier</th>
                <th className="py-2 px-3 text-center">Tier %</th>
                <th className="py-2 px-3 text-center">Weight</th>
                <th className="py-2 px-3 text-right">Weighted Contribution</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 font-mono">
              <tr className="hover:bg-slate-750/50">
                <td className="py-2 px-3 font-sans font-medium text-white flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-yellow-400" />
                  Team CSAT
                </td>
                <td className="py-2 px-3 text-slate-200 font-bold">{csat.toFixed(3)}</td>
                <td className="py-2 px-3 text-center text-slate-300">{csatInfo.label}</td>
                <td className="py-2 px-3 text-center font-bold text-indigo-300">{csatInfo.score}%</td>
                <td className="py-2 px-3 text-center text-slate-400">20%</td>
                <td className="py-2 px-3 text-right font-bold text-emerald-400">
                  +{(0.2 * csatInfo.score).toFixed(2)}%
                </td>
              </tr>

              <tr className="hover:bg-slate-750/50">
                <td className="py-2 px-3 font-sans font-medium text-white flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-sky-400" />
                  Team AHT
                </td>
                <td className="py-2 px-3 text-slate-200 font-bold">{Math.round(aht)}s</td>
                <td className="py-2 px-3 text-center text-slate-300">{ahtInfo.label}</td>
                <td className="py-2 px-3 text-center font-bold text-indigo-300">{ahtInfo.score}%</td>
                <td className="py-2 px-3 text-center text-slate-400">20%</td>
                <td className="py-2 px-3 text-right font-bold text-emerald-400">
                  +{(0.2 * ahtInfo.score).toFixed(2)}%
                </td>
              </tr>

              <tr className="hover:bg-slate-750/50">
                <td className="py-2 px-3 font-sans font-medium text-white flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-indigo-400" />
                  Team FCR %
                </td>
                <td className="py-2 px-3 text-slate-200 font-bold">{fcr.toFixed(1)}%</td>
                <td className="py-2 px-3 text-center text-slate-300">{fcrInfo.label}</td>
                <td className="py-2 px-3 text-center font-bold text-indigo-300">{fcrInfo.score}%</td>
                <td className="py-2 px-3 text-center text-slate-400">20%</td>
                <td className="py-2 px-3 text-right font-bold text-emerald-400">
                  +{(0.2 * fcrInfo.score).toFixed(2)}%
                </td>
              </tr>

              <tr className="hover:bg-slate-750/50">
                <td className="py-2 px-3 font-sans font-medium text-white flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  Team Take Rate
                </td>
                <td className="py-2 px-3 text-slate-200 font-bold">{takeRate.toFixed(1)}%</td>
                <td className="py-2 px-3 text-center text-slate-300">{trInfo.label}</td>
                <td className="py-2 px-3 text-center font-bold text-indigo-300">{trInfo.score}%</td>
                <td className="py-2 px-3 text-center text-slate-400">20%</td>
                <td className="py-2 px-3 text-right font-bold text-emerald-400">
                  +{(0.2 * trInfo.score).toFixed(2)}%
                </td>
              </tr>

              <tr className="hover:bg-slate-750/50">
                <td className="py-2 px-3 font-sans font-medium text-white flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-purple-400" />
                  Coaching/Perf Review
                </td>
                <td className="py-2 px-3 text-slate-200 font-bold">{coachingPerAgent}/agent</td>
                <td className="py-2 px-3 text-center text-slate-300">{coachingInfo.label}</td>
                <td className="py-2 px-3 text-center font-bold text-indigo-300">{coachingInfo.score}%</td>
                <td className="py-2 px-3 text-center text-slate-400">10%</td>
                <td className="py-2 px-3 text-right font-bold text-emerald-400">
                  +{(0.1 * coachingInfo.score).toFixed(2)}%
                </td>
              </tr>

              <tr className="hover:bg-slate-750/50">
                <td className="py-2 px-3 font-sans font-medium text-white flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  No Absent
                </td>
                <td className="py-2 px-3 text-slate-200 font-bold">{absences}</td>
                <td className="py-2 px-3 text-center text-slate-300">{absenceInfo.label}</td>
                <td className="py-2 px-3 text-center font-bold text-indigo-300">{absenceInfo.score}%</td>
                <td className="py-2 px-3 text-center text-slate-400">5%</td>
                <td className="py-2 px-3 text-right font-bold text-emerald-400">
                  +{(0.05 * absenceInfo.score).toFixed(2)}%
                </td>
              </tr>

              <tr className="hover:bg-slate-750/50">
                <td className="py-2 px-3 font-sans font-medium text-white flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-rose-400" />
                  No Late
                </td>
                <td className="py-2 px-3 text-slate-200 font-bold">{lates}</td>
                <td className="py-2 px-3 text-center text-slate-300">{lateInfo.label}</td>
                <td className="py-2 px-3 text-center font-bold text-indigo-300">{lateInfo.score}%</td>
                <td className="py-2 px-3 text-center text-slate-400">5%</td>
                <td className="py-2 px-3 text-right font-bold text-emerald-400">
                  +{(0.05 * lateInfo.score).toFixed(2)}%
                </td>
              </tr>
            </tbody>

            <tfoot>
              <tr className="bg-slate-900 border-t-2 border-indigo-500 font-bold">
                <td colSpan={5} className="py-3 px-3 font-sans text-slate-200 text-sm">
                  Composite KPI Score (Sum of All Weighted Contributions)
                </td>
                <td className="py-3 px-3 text-right font-mono text-lg text-emerald-400">
                  {compositeKpiScore}%
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Incentive Tier Card */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950/60 to-slate-900 p-4 rounded-xl border border-indigo-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-400" />
              <span className="text-xs uppercase tracking-wider text-slate-300 font-semibold">
                TL Monthly KPI Incentive Qualified
              </span>
            </div>
            <div className="text-2xl font-black text-amber-300 mt-0.5">
              ₱{kpiBonus.bonus.toLocaleString()} PHP{' '}
              <span className="text-xs font-normal text-slate-400">
                ({kpiBonus.tier} Tier)
              </span>
            </div>
          </div>

          <div className="text-xs text-slate-300 bg-slate-900/80 p-2.5 rounded-lg border border-slate-750">
            <div className="font-semibold text-indigo-300 flex items-center gap-1 mb-1">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Next Bonus Tier Target:</span>
            </div>
            {compositeKpiScore < 85 ? (
              <p>Reach <strong>85%</strong> (needs +{(85 - compositeKpiScore).toFixed(2)}%) to unlock <strong>₱3,050 PHP</strong>!</p>
            ) : compositeKpiScore < 87 ? (
              <p>Reach <strong>87%</strong> (needs +{(87 - compositeKpiScore).toFixed(2)}%) to unlock <strong>₱4,850 PHP</strong>!</p>
            ) : compositeKpiScore < 90 ? (
              <p>Reach <strong>90%</strong> (needs +{(90 - compositeKpiScore).toFixed(2)}%) to unlock <strong>₱5,550 PHP</strong>!</p>
            ) : compositeKpiScore < 95 ? (
              <p>Reach <strong>95%</strong> (needs +{(95 - compositeKpiScore).toFixed(2)}%) to unlock top <strong>₱7,725 PHP</strong>!</p>
            ) : (
              <p className="text-emerald-400 font-bold">Top Tier Achieved! Max ₱7,725 PHP KPI Bonus unlocked.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
