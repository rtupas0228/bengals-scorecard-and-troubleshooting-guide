import React, { useState } from 'react';
import { AgentProfile } from '../types';
import {
  computeLeadsMissing,
  computeLeadsSurplus,
  DEFAULT_LEAD_TARGET,
  getInitials
} from '../utils';
import { X, Sparkles, Table, Save, AlertCircle, RotateCcw, Target, Award, CheckCircle2 } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  agents: AgentProfile[];
  onSave: (updatedAgents: AgentProfile[]) => void;
  onShowToast: (msg: string) => void;
}

import {
  OFFICIAL_EXCEL_24_LEADS_MAP,
  OFFICIAL_EXCEL_21_LEADS_MAP,
  OFFICIAL_EXCEL_18_LEADS_MAP,
  OFFICIAL_14_LEADS_MAP,
  OFFICIAL_12_LEADS_MAP,
  OFFICIAL_8_LEADS_MAP,
  OFFICIAL_39_LEADS_MAP,
  OFFICIAL_35_LEADS_MAP,
  OFFICIAL_28_LEADS_MAP,
  OFFICIAL_22_LEADS_MAP,
  OFFICIAL_18_LEADS_MAP
} from '../yesterdayData';

export const LeadsRunningEditorModal: React.FC<Props> = ({
  isOpen,
  onClose,
  agents,
  onSave,
  onShowToast
}) => {
  const [editedAgents, setEditedAgents] = useState<AgentProfile[]>(() => agents);
  const [targetPerRep, setTargetPerRep] = useState<number>(DEFAULT_LEAD_TARGET);
  const [pasteMode, setPasteMode] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [pasteError, setPasteError] = useState<string | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setEditedAgents(agents.map(a => ({ ...a })));
      setPasteMode(false);
      setPasteText('');
      setPasteError(null);

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          onClose();
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, agents, onClose]);

  if (!isOpen) return null;

  // Single agent change
  const handleLeadChange = (agentId: string, value: number) => {
    const safeVal = Math.max(0, Math.floor(value));
    setEditedAgents(prev =>
      prev.map(a => {
        if (a.id === agentId) {
          return {
            ...a,
            leads: safeVal,
            leadCountRunning: safeVal
          };
        }
        return a;
      })
    );
  };

  const handleAdjustLead = (agentId: string, delta: number) => {
    setEditedAgents(prev =>
      prev.map(a => {
        if (a.id === agentId) {
          const current = a.leads || 0;
          const next = Math.max(0, current + delta);
          return {
            ...a,
            leads: next,
            leadCountRunning: next
          };
        }
        return a;
      })
    );
  };

  // Apply latest official 24 leads running preset from Excel report (Sort by 2 & LEADs from image_0998c0ef.png - Total: 24)
  const handleApplyOfficialExcel24Preset = () => {
    const cleanKey = (str: string) => str.toLowerCase().replace(/[^a-z]/g, '');
    const cleanMap: Record<string, number> = {};
    Object.entries(OFFICIAL_EXCEL_24_LEADS_MAP).forEach(([k, v]) => {
      cleanMap[cleanKey(k)] = v;
    });

    setEditedAgents(prev =>
      prev.map(a => {
        const norm = cleanKey(a.name);
        const count = cleanMap[norm] ?? 0;
        return {
          ...a,
          leads: count,
          leadCountRunning: count
        };
      })
    );
    onShowToast('✓ Applied latest official 24 Leads Running from Excel PivotTable report (Total: 24: Boris 6, Brylle 1, Christopher 2, Dave 3, Edden-Mae 8, Wrhinnon 4)!');
  };

  // Apply previous official 21 leads running preset from Excel report (Sort by 2 & LEADs from image_857c79df.png - Total: 21)
  const handleApplyOfficialExcel21Preset = () => {
    const cleanKey = (str: string) => str.toLowerCase().replace(/[^a-z]/g, '');
    const cleanMap: Record<string, number> = {};
    Object.entries(OFFICIAL_EXCEL_21_LEADS_MAP).forEach(([k, v]) => {
      cleanMap[cleanKey(k)] = v;
    });

    setEditedAgents(prev =>
      prev.map(a => {
        const norm = cleanKey(a.name);
        const count = cleanMap[norm] ?? 0;
        return {
          ...a,
          leads: count,
          leadCountRunning: count
        };
      })
    );
    onShowToast('✓ Applied latest official 21 Leads Running from Excel PivotTable report (Total: 21: Boris 5, Brylle 1, Christopher 1, Dave 3, Edden-Mae 8, Wrhinnon 3)!');
  };

  // Apply previous official 18 leads running preset from Excel report (Sort by 2 & LEADs from image_46914860.png - Total: 18)
  const handleApplyOfficialExcel18Preset = () => {
    const cleanKey = (str: string) => str.toLowerCase().replace(/[^a-z]/g, '');
    const cleanMap: Record<string, number> = {};
    Object.entries(OFFICIAL_EXCEL_18_LEADS_MAP).forEach(([k, v]) => {
      cleanMap[cleanKey(k)] = v;
    });

    setEditedAgents(prev =>
      prev.map(a => {
        const norm = cleanKey(a.name);
        const count = cleanMap[norm] ?? 0;
        return {
          ...a,
          leads: count,
          leadCountRunning: count
        };
      })
    );
    onShowToast('✓ Applied latest official 18 Leads Running from Excel PivotTable report (Total: 18: Boris 5, Brylle 1, Dave 2, Edden-Mae 7, Wrhinnon 3)!');
  };

  // Apply previous official 14 leads running preset from Excel report (Sort by 2 & LEADs from image_534dad16.png - Total: 14)
  const handleApplyOfficial14Preset = () => {
    const cleanKey = (str: string) => str.toLowerCase().replace(/[^a-z]/g, '');
    const cleanMap: Record<string, number> = {};
    Object.entries(OFFICIAL_14_LEADS_MAP).forEach(([k, v]) => {
      cleanMap[cleanKey(k)] = v;
    });

    setEditedAgents(prev =>
      prev.map(a => {
        const norm = cleanKey(a.name);
        const count = cleanMap[norm] ?? 0;
        return {
          ...a,
          leads: count,
          leadCountRunning: count
        };
      })
    );
    onShowToast('✓ Applied official 14 Leads Running from Excel PivotTable report (Total: 14: Boris 5, Brylle 1, Dave 1, Edden-Mae 5, Wrhinnon 2)!');
  };

  // Apply official 12 leads running preset from Excel report (Sort by 2 & LEADs from image_c58d3739.png - Total: 12)
  const handleApplyOfficial12Preset = () => {
    const cleanKey = (str: string) => str.toLowerCase().replace(/[^a-z]/g, '');
    const cleanMap: Record<string, number> = {};
    Object.entries(OFFICIAL_12_LEADS_MAP).forEach(([k, v]) => {
      cleanMap[cleanKey(k)] = v;
    });

    setEditedAgents(prev =>
      prev.map(a => {
        const norm = cleanKey(a.name);
        const count = cleanMap[norm] ?? 0;
        return {
          ...a,
          leads: count,
          leadCountRunning: count
        };
      })
    );
    onShowToast('✓ Applied official 12 Leads Running from Excel PivotTable report (Total: 12: Boris 5, Brylle 1, Edden-Mae 5, Wrhinnon 1)!');
  };

  // Apply official 8 leads running preset from Excel report (Sort by 2 & LEADs from image_e72fac75.png - Total: 8)
  const handleApplyOfficial8Preset = () => {
    const cleanKey = (str: string) => str.toLowerCase().replace(/[^a-z]/g, '');
    const cleanMap: Record<string, number> = {};
    Object.entries(OFFICIAL_8_LEADS_MAP).forEach(([k, v]) => {
      cleanMap[cleanKey(k)] = v;
    });

    setEditedAgents(prev =>
      prev.map(a => {
        const norm = cleanKey(a.name);
        const count = cleanMap[norm] ?? 0;
        return {
          ...a,
          leads: count,
          leadCountRunning: count
        };
      })
    );
    onShowToast('✓ Applied official 8 Leads Running from Excel PivotTable report (Total: 8: Boris 5, Edden-Mae 2, Wrhinnon 1)!');
  };

  // Apply official 39 leads running preset from Excel report (Sort by 2 & LEADs from image_232a1395.png - Total: 39)
  const handleApplyOfficial39Preset = () => {
    const cleanKey = (str: string) => str.toLowerCase().replace(/[^a-z]/g, '');
    const cleanMap: Record<string, number> = {};
    Object.entries(OFFICIAL_39_LEADS_MAP).forEach(([k, v]) => {
      cleanMap[cleanKey(k)] = v;
    });

    setEditedAgents(prev =>
      prev.map(a => {
        const norm = cleanKey(a.name);
        const count = cleanMap[norm] ?? 0;
        return {
          ...a,
          leads: count,
          leadCountRunning: count
        };
      })
    );
    onShowToast('✓ Applied official 39 Leads Running from Excel PivotTable report (Total: 39)!');
  };

  // Apply official 35 leads running preset from Excel report (Sort by 2 & LEADs from image_d130da9c.png - Total: 35)
  const handleApplyOfficial35Preset = () => {
    const cleanKey = (str: string) => str.toLowerCase().replace(/[^a-z]/g, '');
    const cleanMap: Record<string, number> = {};
    Object.entries(OFFICIAL_35_LEADS_MAP).forEach(([k, v]) => {
      cleanMap[cleanKey(k)] = v;
    });

    setEditedAgents(prev =>
      prev.map(a => {
        const norm = cleanKey(a.name);
        const count = cleanMap[norm] ?? 0;
        return {
          ...a,
          leads: count,
          leadCountRunning: count
        };
      })
    );
    onShowToast('✓ Applied official 35 Leads Running from Excel PivotTable report (Total: 35)!');
  };

  // Apply official 28 leads running preset from Excel report (Total: 28)
  const handleApplyOfficial28Preset = () => {
    const cleanKey = (str: string) => str.toLowerCase().replace(/[^a-z]/g, '');
    const cleanMap: Record<string, number> = {};
    Object.entries(OFFICIAL_28_LEADS_MAP).forEach(([k, v]) => {
      cleanMap[cleanKey(k)] = v;
    });

    setEditedAgents(prev =>
      prev.map(a => {
        const norm = cleanKey(a.name);
        const count = cleanMap[norm] ?? 0;
        return {
          ...a,
          leads: count,
          leadCountRunning: count
        };
      })
    );
    onShowToast('✓ Applied official 28 Leads Running from Excel report (Total: 28)!');
  };

  // Apply official 22 leads running preset (Christopher: 4, Dave: 2, Edden-Mae: 8, Janine: 2, Jay Ann: 3, Quennie: 1, Wrhinnon: 2)
  const handleApplyOfficial22Preset = () => {
    const cleanKey = (str: string) => str.toLowerCase().replace(/[^a-z]/g, '');
    const cleanMap: Record<string, number> = {};
    Object.entries(OFFICIAL_22_LEADS_MAP).forEach(([k, v]) => {
      cleanMap[cleanKey(k)] = v;
    });

    setEditedAgents(prev =>
      prev.map(a => {
        const norm = cleanKey(a.name);
        const count = cleanMap[norm] ?? 0;
        return {
          ...a,
          leads: count,
          leadCountRunning: count
        };
      })
    );
    onShowToast('✓ Applied official 22 Leads Running preset (Floor Target: 6 / Rep)!');
  };

  // Apply baseline 18 leads snapshot
  const handleApplyOfficial18Preset = () => {
    const cleanKey = (str: string) => str.toLowerCase().replace(/[^a-z]/g, '');
    const cleanMap: Record<string, number> = {};
    Object.entries(OFFICIAL_18_LEADS_MAP).forEach(([k, v]) => {
      cleanMap[cleanKey(k)] = v;
    });

    setEditedAgents(prev =>
      prev.map(a => {
        const norm = cleanKey(a.name);
        const count = cleanMap[norm] ?? 0;
        return {
          ...a,
          leads: count,
          leadCountRunning: count
        };
      })
    );
    onShowToast('Applied baseline 18 Leads running snapshot!');
  };

  // Reset to current roster defaults
  const handleReset = () => {
    setEditedAgents(agents.map(a => ({ ...a })));
    setPasteError(null);
  };

  // Parse TSV / Spreadsheet paste
  const handleParsePaste = () => {
    setPasteError(null);
    if (!pasteText.trim()) {
      setPasteError('Please paste rows from your spreadsheet first.');
      return;
    }

    try {
      const lines = pasteText
        .split('\n')
        .map(l => l.trim())
        .filter(l => l.length > 0);

      const matched: Record<string, number> = {};
      let matchCount = 0;

      for (const line of lines) {
        // Skip header lines
        if (
          line.toLowerCase().includes('sort by') ||
          line.toLowerCase().includes('lead') ||
          line.toLowerCase().includes('agent name') ||
          line.toLowerCase().includes('row labels') ||
          line.toLowerCase().includes('grand total')
        ) {
          continue;
        }

        const parts = line.split('\t').map(p => p.trim());
        if (parts.length >= 2) {
          const rawName = parts[0];
          const rawLead = parseInt(parts[1].replace(/[^0-9]/g, ''), 10);
          if (!isNaN(rawLead)) {
            matched[rawName.toLowerCase()] = rawLead;
            matchCount++;
          }
        } else if (parts.length === 1 && line.includes(',')) {
          const csvParts = line.split(',').map(p => p.trim());
          const rawName = csvParts[0];
          const rawLead = parseInt(csvParts[1].replace(/[^0-9]/g, ''), 10);
          if (!isNaN(rawLead)) {
            matched[rawName.toLowerCase()] = rawLead;
            matchCount++;
          }
        }
      }

      if (matchCount === 0) {
        setPasteError('No valid data lines found. Ensure two columns: [Agent Name / Sort by 2] and [LEADs].');
        return;
      }

      setEditedAgents(prev =>
        prev.map(a => {
          const nameNorm = a.name.toLowerCase().trim();
          let matchedLead: number | undefined;

          // Exact or substring match
          for (const [key, val] of Object.entries(matched)) {
            if (nameNorm === key || nameNorm.includes(key) || key.includes(nameNorm)) {
              matchedLead = val;
              break;
            }
          }

          if (matchedLead !== undefined) {
            return {
              ...a,
              leads: matchedLead,
              leadCountRunning: matchedLead
            };
          }
          return a;
        })
      );

      setPasteMode(false);
      setPasteText('');
      onShowToast(`Successfully parsed and applied ${matchCount} rows from spreadsheet!`);
    } catch {
      setPasteError('Failed to parse pasted data. Please check format.');
    }
  };

  const handleSave = () => {
    onSave(editedAgents);
    onClose();
  };

  // Calculations
  const totalLeads = editedAgents.reduce((sum, a) => sum + (a.leads || 0), 0);
  const totalGoal = editedAgents.length * targetPerRep;
  const totalMissing = editedAgents.reduce((sum, a) => sum + computeLeadsMissing(a.leads || 0, targetPerRep), 0);
  const totalSurplus = editedAgents.reduce((sum, a) => sum + computeLeadsSurplus(a.leads || 0, targetPerRep), 0);
  const metCount = editedAgents.filter(a => (a.leads || 0) >= targetPerRep).length;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs overflow-y-auto"
      title="Click outside or press Esc to close and return to tracker"
    >
      <div
        onClick={e => e.stopPropagation()}
        className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Header Ribbon */}
        <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/20 text-emerald-400 rounded-xl border border-emerald-500/30">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white tracking-wide">
                  Update Leads &amp; Feedback Running
                </h2>
                <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  Target: {targetPerRep} / Rep
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Adjust running floor leads, missing targets, or paste from PivotTable (Sort by 2 &bull; LEADs)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/40 rounded-xl font-bold text-xs transition-colors cursor-pointer"
            title="Close editor and view background tracker (Esc)"
          >
            <X className="w-4 h-4" />
            <span>Close / Hide (Esc)</span>
          </button>
        </div>

        {/* Quick KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 bg-slate-950 border-b border-slate-800 text-xs">
          <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Running Total</span>
            <div className="text-xl font-bold font-mono text-emerald-400 mt-0.5">
              {totalLeads} <span className="text-xs text-slate-400 font-normal">/ {totalGoal}</span>
            </div>
          </div>
          <div className="bg-slate-900 p-2.5 rounded-xl border border-rose-900/30 bg-rose-950/10">
            <span className="text-[10px] text-rose-300 uppercase font-semibold">Missing to Hit 6</span>
            <div className="text-xl font-bold font-mono text-rose-400 mt-0.5">
              {totalMissing} <span className="text-xs text-slate-400 font-normal">Leads</span>
            </div>
          </div>
          <div className="bg-slate-900 p-2.5 rounded-xl border border-amber-900/30 bg-amber-950/10">
            <span className="text-[10px] text-amber-300 uppercase font-semibold">Target Met</span>
            <div className="text-xl font-bold font-mono text-amber-300 mt-0.5">
              {metCount} / {editedAgents.length} <span className="text-xs text-slate-400 font-normal">Reps</span>
            </div>
          </div>
          <div className="bg-slate-900 p-2.5 rounded-xl border border-indigo-900/30 bg-indigo-950/10">
            <span className="text-[10px] text-indigo-300 uppercase font-semibold">Floor Surplus</span>
            <div className="text-xl font-bold font-mono text-indigo-300 mt-0.5">
              +{totalSurplus} <span className="text-xs text-slate-400 font-normal">Over 6</span>
            </div>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPasteMode(!pasteMode)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer border ${
                pasteMode
                  ? 'bg-indigo-600 border-indigo-500 text-white'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              <Table className="w-3.5 h-3.5" />
              <span>{pasteMode ? 'Back to Table' : 'Paste from Excel / Sheets'}</span>
            </button>

            <button
              onClick={handleApplyOfficialExcel24Preset}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 border border-emerald-400 text-white hover:bg-emerald-500 transition-all cursor-pointer shadow-md ring-2 ring-emerald-400/40"
              title="Apply official 24 floor leads running from latest Excel PivotTable report (Sort by 2 & LEADs from image_0998c0ef.png: Boris 6, Brylle 1, Christopher 2, Dave 3, Edden-Mae 8, Wrhinnon 4; Total: 24)"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Official 24 Leads (Latest Excel Pivot)</span>
            </button>

            <button
              onClick={handleApplyOfficialExcel21Preset}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white transition-all cursor-pointer"
              title="Apply previous official 21 floor leads running from Excel PivotTable report (Boris 5, Brylle 1, Christopher 1, Dave 3, Edden-Mae 8, Wrhinnon 3; Total: 21)"
            >
              <span>21 Leads (Excel)</span>
            </button>

            <button
              onClick={handleApplyOfficialExcel18Preset}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white transition-all cursor-pointer"
              title="Apply previous official 18 floor leads running from Excel PivotTable report (Boris 5, Brylle 1, Dave 2, Edden-Mae 7, Wrhinnon 3; Total: 18)"
            >
              <span>18 Leads (Excel)</span>
            </button>

            <button
              onClick={handleApplyOfficial14Preset}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white transition-all cursor-pointer"
              title="Apply previous official 14 floor leads running from Excel PivotTable report (Boris 5, Brylle 1, Dave 1, Edden-Mae 5, Wrhinnon 2; Total: 14)"
            >
              <span>14 Leads</span>
            </button>

            <button
              onClick={handleApplyOfficial12Preset}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white transition-all cursor-pointer"
              title="Apply official 12 floor leads running from Excel PivotTable report (Total: 12)"
            >
              <span>12 Leads</span>
            </button>

            <button
              onClick={handleApplyOfficial8Preset}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white transition-all cursor-pointer"
              title="Apply official 8 floor leads running from Excel PivotTable report"
            >
              <span>8 Leads</span>
            </button>

            <button
              onClick={handleApplyOfficial39Preset}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white transition-all cursor-pointer"
              title="Apply official 39 floor leads running from previous Excel PivotTable report (Total: 39)"
            >
              <span>39 Leads</span>
            </button>

            <button
              onClick={handleApplyOfficial35Preset}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white transition-all cursor-pointer"
              title="Apply official 35 floor leads running from previous Excel PivotTable report"
            >
              <span>35 Leads</span>
            </button>

            <button
              onClick={handleApplyOfficial28Preset}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white transition-all cursor-pointer"
              title="Apply official 28 floor leads running from Excel PivotTable report"
            >
              <span>28 Leads Running</span>
            </button>

            <button
              onClick={handleApplyOfficial22Preset}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 border border-slate-700 text-emerald-300 hover:bg-slate-700 hover:text-white transition-all cursor-pointer"
              title="Apply 22 floor leads running preset"
            >
              <span>22 Leads Running</span>
            </button>

            <button
              onClick={handleApplyOfficial18Preset}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white transition-all cursor-pointer"
              title="Apply baseline 18 floor leads snapshot"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>18 Leads Baseline</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleReset}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white bg-slate-800/80 hover:bg-slate-800 border border-slate-700 transition-colors cursor-pointer"
              title="Reset values to current roster state"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Body Content */}
        <div className="p-4 overflow-y-auto flex-1">
          {pasteMode ? (
            <div className="space-y-3">
              <div className="bg-indigo-950/30 border border-indigo-800/50 rounded-xl p-3 text-xs text-indigo-200">
                <div className="font-bold mb-1 flex items-center gap-1.5 text-indigo-300">
                  <Table className="w-4 h-4" />
                  <span>How to Paste Leads / Feedback Running:</span>
                </div>
                <p>
                  Copy the 2 columns directly from Excel or Google Sheets (e.g. <strong>Sort by 2</strong> and <strong>LEADs</strong>) and paste below.
                  The system will automatically match each representative and update their running tally!
                </p>
                <div className="mt-2 bg-slate-950/60 p-2 rounded-lg font-mono text-[11px] text-slate-300 border border-indigo-900/40">
                  Boris Dabandan &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; 5<br />
                  Brylle Justine Omeres &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; 1<br />
                  Christopher Jake Versoza &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; 1<br />
                  Dave Puno &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; 3<br />
                  Edden-Mae Judilla &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; 8<br />
                  Wrhinnon Ivanhoe Azcuna &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; 3
                </div>
              </div>

              {pasteError && (
                <div className="p-3 bg-rose-950/40 border border-rose-800 text-rose-300 rounded-xl text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{pasteError}</span>
                </div>
              )}

              <textarea
                value={pasteText}
                onChange={e => setPasteText(e.target.value)}
                placeholder="Paste tab-delimited or comma-delimited columns here..."
                rows={10}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 font-mono text-xs text-slate-200 focus:outline-hidden focus:border-indigo-500"
              />

              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setPasteMode(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleParsePaste}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg cursor-pointer flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Parse &amp; Apply Data</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                    <th className="py-2.5 px-3">Representative (Sort by 2)</th>
                    <th className="py-2.5 px-3 text-center">Leads Running</th>
                    <th className="py-2.5 px-3 text-center">Target</th>
                    <th className="py-2.5 px-3 text-center">Missing to Hit 6</th>
                    <th className="py-2.5 px-3 text-center">Surplus</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {editedAgents.map(agent => {
                    const leads = agent.leads || 0;
                    const missing = computeLeadsMissing(leads, targetPerRep);
                    const surplus = computeLeadsSurplus(leads, targetPerRep);
                    const isMet = leads >= targetPerRep;

                    return (
                      <tr key={agent.id} className="hover:bg-slate-800/40 transition-colors">
                        {/* Name */}
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-lg bg-emerald-950/60 border border-emerald-700/50 text-emerald-300 flex items-center justify-center font-bold text-[10px]">
                              {getInitials(agent.name)}
                            </div>
                            <div>
                              <div className="font-semibold text-white">{agent.name}</div>
                              <div className="text-[10px] text-slate-400">
                                {agent.callsAnswered || 0} Calls &bull; {agent.voiceCsat?.toFixed(2) || '5.00'} CSAT
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Leads Running with +/- */}
                        <td className="py-2.5 px-3 text-center">
                          <div className="inline-flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
                            <button
                              type="button"
                              onClick={() => handleAdjustLead(agent.id, -1)}
                              disabled={leads <= 0}
                              className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              min={0}
                              value={leads}
                              onChange={e => handleLeadChange(agent.id, Number(e.target.value))}
                              className="w-12 text-center bg-transparent text-white font-mono font-bold text-sm focus:outline-hidden"
                            />
                            <button
                              type="button"
                              onClick={() => handleAdjustLead(agent.id, 1)}
                              className="w-6 h-6 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-emerald-100 flex items-center justify-center cursor-pointer transition-colors"
                            >
                              +
                            </button>
                          </div>
                        </td>

                        {/* Target */}
                        <td className="py-2.5 px-3 text-center font-mono text-slate-400 font-medium">
                          {targetPerRep}
                        </td>

                        {/* Missing */}
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={`font-mono font-bold px-2 py-0.5 rounded-full text-xs ${
                              missing === 0
                                ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                                : missing <= 2
                                ? 'bg-amber-950 text-amber-300 border border-amber-800'
                                : 'bg-rose-950 text-rose-400 border border-rose-800'
                            }`}
                          >
                            {missing === 0 ? '0' : missing}
                          </span>
                        </td>

                        {/* Surplus */}
                        <td className="py-2.5 px-3 text-center font-mono text-xs">
                          {surplus > 0 ? (
                            <span className="text-emerald-400 font-bold">+{surplus}</span>
                          ) : (
                            <span className="text-slate-600">-</span>
                          )}
                        </td>

                        {/* Status */}
                        <td className="py-2.5 px-3 text-center">
                          {isMet ? (
                            <span className="inline-flex items-center gap-1 font-bold text-[10px] text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-800">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Met {surplus > 0 ? `(+${surplus})` : '(6/6)'}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-semibold text-[10px] text-rose-300 bg-rose-950/60 px-2 py-0.5 rounded-full border border-rose-800">
                              <span>Missing {missing}</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-950 border-t-2 border-slate-700 font-bold text-xs">
                    <td className="py-3 px-3 text-white">Grand Total</td>
                    <td className="py-3 px-3 text-center text-emerald-400 font-mono text-sm font-black">
                      {totalLeads}
                    </td>
                    <td className="py-3 px-3 text-center text-slate-400 font-mono">
                      {totalGoal}
                    </td>
                    <td className="py-3 px-3 text-center text-rose-400 font-mono text-sm font-black">
                      {totalMissing}
                    </td>
                    <td className="py-3 px-3 text-center text-emerald-400 font-mono">
                      +{totalSurplus}
                    </td>
                    <td className="py-3 px-3 text-center text-slate-300 text-[11px]">
                      {metCount}/{editedAgents.length} Reps Met
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
          <div className="text-xs text-slate-400">
            Total Floor Running: <strong className="text-emerald-400 font-mono">{totalLeads}</strong> Leads &bull; Missing: <strong className="text-rose-400 font-mono">{totalMissing}</strong> to Goal
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
            >
              Close / Hide (Back to Tracker)
            </button>
            <button
              onClick={handleSave}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-950/50 transition-all cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save &amp; Update Leads Running</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
