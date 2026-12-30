import React, { useState } from 'react';
import { AgentProfile } from '../types';
import { computeSurveysNeededForRate, computeSurveysNeededForCsat, getInitials } from '../utils';
import { X, Sparkles, Check, Table, Save, AlertCircle, RotateCcw, FileText } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  agents: AgentProfile[];
  onSave: (updatedAgents: AgentProfile[]) => void;
  onShowToast: (msg: string) => void;
}

// Official 1:1 Excel Pivot Table Surveys Needed map (56 VRR / 60 FCR / 36 EOC)
export const OFFICIAL_SURVEYS_NEEDED_MAP: Record<string, { vrr: number; fcr: number; eoc: number }> = {
  'boris dabandan': { vrr: 0, fcr: 0, eoc: 0 },
  'christopher jake versoza': { vrr: 0, fcr: 0, eoc: 0 },
  'dave puno': { vrr: 0, fcr: 0, eoc: 0 },
  'dennis john caruana': { vrr: 7, fcr: 8, eoc: 0 },
  'edden-mae judilla': { vrr: 10, fcr: 35, eoc: 0 },
  'janine candice limbaga': { vrr: 0, fcr: 0, eoc: 0 },
  'jay ann sumayang': { vrr: 14, fcr: 4, eoc: 0 },
  'jerelyn faith umpad': { vrr: 25, fcr: 13, eoc: 29 },
  'quennie abegail andales': { vrr: 0, fcr: 0, eoc: 7 },
  'wrhinnon ivanhoe azcuna': { vrr: 0, fcr: 0, eoc: 0 }
};

export const SurveysNeededEditorModal: React.FC<Props> = ({
  isOpen,
  onClose,
  agents,
  onSave,
  onShowToast
}) => {
  const [editedAgents, setEditedAgents] = useState<AgentProfile[]>(() => agents);
  const [pasteMode, setPasteMode] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [pasteError, setPasteError] = useState<string | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setEditedAgents(agents.map(a => ({ ...a })));
      setPasteMode(false);
      setPasteText('');
      setPasteError(null);
    }
  }, [isOpen, agents]);

  // Close on Escape key press
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Apply verified official Excel Pivot Table benchmark (56 VRR / 60 FCR / 36 EOC)
  const handleApplyOfficialPreset = () => {
    const cleanName = (str: string) => str.toLowerCase().replace(/[^a-z]/g, '');
    setEditedAgents(prev =>
      prev.map(a => {
        const cleanA = cleanName(a.name);
        const matchKey = Object.keys(OFFICIAL_SURVEYS_NEEDED_MAP).find(k => {
          const cleanK = cleanName(k);
          return cleanK === cleanA || cleanA.includes(cleanK) || cleanK.includes(cleanA);
        });
        const preset = matchKey ? OFFICIAL_SURVEYS_NEEDED_MAP[matchKey] : undefined;
        if (preset) {
          return {
            ...a,
            surveysNeededForVRR: preset.vrr,
            surveysNeededForFCR: preset.fcr,
            surveysNeededForEOC: preset.eoc
          };
        }
        return a;
      })
    );
    onShowToast('✓ Applied official Excel Pivot Table: 56 VRR / 60 FCR / 36 EOC Surveys Needed!');
  };

  const handleChange = (agentId: string, field: 'surveysNeededForVRR' | 'surveysNeededForFCR' | 'surveysNeededForEOC' | 'surveysNeededMtd', value: number) => {
    setEditedAgents(prev =>
      prev.map(a => {
        if (a.id === agentId) {
          return { ...a, [field]: value };
        }
        return a;
      })
    );
  };

  // Auto-Calculate Deficit for a single agent from 85% target
  const handleAutoRowDeficit = (agentId: string) => {
    setEditedAgents(prev =>
      prev.map(a => {
        if (a.id === agentId) {
          const sample = (a.pegaCasesCount || 0) > 0 ? a.pegaCasesCount : (a.callsAnswered > 0 ? 1 : 0);
          const vrrNeeded = computeSurveysNeededForRate(a.voiceAgentResolution ?? 100, sample, 85);
          const fcrNeeded = computeSurveysNeededForRate(a.voiceFcr ?? 100, sample, 85);
          const eocNeeded = computeSurveysNeededForCsat(a.voiceCsat ?? 5.0, sample, 4.90);
          return {
            ...a,
            surveysNeededForVRR: vrrNeeded,
            surveysNeededForFCR: fcrNeeded,
            surveysNeededForEOC: eocNeeded
          };
        }
        return a;
      })
    );
    onShowToast('Computed surveys needed from 85% benchmark.');
  };

  // Batch Auto-Calculate All Deficits
  const handleAutoAllDeficits = () => {
    setEditedAgents(prev =>
      prev.map(a => {
        const sample = (a.pegaCasesCount || 0) > 0 ? a.pegaCasesCount : (a.callsAnswered > 0 ? 1 : 0);
        if (sample <= 0) {
          return {
            ...a,
            surveysNeededForVRR: 0,
            surveysNeededForFCR: 0,
            surveysNeededForEOC: 0
          };
        }
        const vrrNeeded = computeSurveysNeededForRate(a.voiceAgentResolution ?? 100, sample, 85);
        const fcrNeeded = computeSurveysNeededForRate(a.voiceFcr ?? 100, sample, 85);
        const eocNeeded = computeSurveysNeededForCsat(a.voiceCsat ?? 5.0, sample, 4.90);
        return {
          ...a,
          surveysNeededForVRR: vrrNeeded,
          surveysNeededForFCR: fcrNeeded,
          surveysNeededForEOC: eocNeeded
        };
      })
    );
    onShowToast('Auto-calculated surveys needed across all reps based on 85% VRR & FCR benchmarks!');
  };

  // Reset to 0 (All on target)
  const handleClearDeficits = () => {
    setEditedAgents(prev =>
      prev.map(a => ({
        ...a,
        surveysNeededForVRR: 0,
        surveysNeededForFCR: 0,
        surveysNeededForEOC: 0
      }))
    );
    onShowToast('Cleared all survey deficits (0 needed).');
  };

  // Paste handler
  const handleApplyPaste = () => {
    setPasteError(null);
    if (!pasteText.trim()) {
      setPasteError('Please paste tab-separated or comma-separated rows.');
      return;
    }

    const lines = pasteText.trim().split(/\r?\n/);
    let matchedCount = 0;
    const updated = [...editedAgents];

    for (const line of lines) {
      const parts = line.includes('\t') ? line.split('\t') : line.split(',');
      if (parts.length < 2) continue;

      const rawName = parts[0].trim();
      if (!rawName || rawName.toLowerCase().includes('row labels') || rawName.toLowerCase().includes('grand total')) {
        continue;
      }

      const cleanTarget = rawName.toLowerCase().replace(/[^a-z]/g, '');
      const matchIndex = updated.findIndex(a => {
        const cleanA = a.name.toLowerCase().replace(/[^a-z]/g, '');
        return cleanA === cleanTarget || cleanA.includes(cleanTarget) || cleanTarget.includes(cleanA);
      });

      if (matchIndex >= 0) {
        matchedCount++;
        const target = { ...updated[matchIndex] };

        // Expecting: Name, VRR Needed, FCR Needed, EOC Needed
        if (parts.length >= 2) {
          const vrr = parseInt(parts[1].trim(), 10);
          if (!isNaN(vrr)) target.surveysNeededForVRR = vrr;
        }
        if (parts.length >= 3) {
          const fcr = parseInt(parts[2].trim(), 10);
          if (!isNaN(fcr)) target.surveysNeededForFCR = fcr;
        }
        if (parts.length >= 4) {
          const eoc = parseInt(parts[3].trim(), 10);
          if (!isNaN(eoc)) target.surveysNeededForEOC = eoc;
        }

        updated[matchIndex] = target;
      }
    }

    if (matchedCount === 0) {
      setPasteError('Could not match representative names in the pasted data. Check column format: Name, VRR Needed, FCR Needed, EOC Needed');
      return;
    }

    setEditedAgents(updated);
    setPasteMode(false);
    setPasteText('');
    onShowToast(`Successfully updated surveys needed for ${matchedCount} representatives!`);
  };

  // Grand totals
  const totalVrr = editedAgents.reduce((sum, a) => sum + (a.surveysNeededForVRR || 0), 0);
  const totalFcr = editedAgents.reduce((sum, a) => sum + (a.surveysNeededForFCR || 0), 0);
  const totalEoc = editedAgents.reduce((sum, a) => sum + (a.surveysNeededForEOC || 0), 0);

  const handleSaveAll = () => {
    onSave(editedAgents);
    onClose();
    onShowToast('Surveys Needed matrix updated and saved successfully.');
  };

  return (
    <div 
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/50 backdrop-blur-xs animate-fade-in select-none cursor-pointer"
      title="Click outside on background to close / return to tracker"
    >
      <div 
        onClick={e => e.stopPropagation()}
        className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden text-slate-100 cursor-default"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[#1F4E79] text-white flex items-center justify-between border-b border-sky-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center border border-white/20">
              <Table className="w-5 h-5 text-sky-200" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <span>Update Surveys Needed</span>
                <span className="text-[11px] bg-white/20 text-sky-100 font-mono px-2 py-0.5 rounded">
                  VRR &bull; FCR &bull; EOC Matrix
                </span>
              </h3>
              <p className="text-xs text-sky-200">
                Directly configure net positive surveys required to hit 85% VRR, 85% FCR, and EOC benchmarks
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600/30 hover:bg-rose-600 text-white rounded-lg text-xs font-bold transition-all border border-rose-400/50 cursor-pointer shadow-xs"
            title="Close / Hide modal (Esc)"
          >
            <X className="w-4 h-4" />
            <span>Close / Hide</span>
          </button>
        </div>

        {/* Action Toolbar */}
        <div className="px-5 py-2.5 bg-slate-850 border-b border-slate-700/80 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleApplyOfficialPreset}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1.5 font-bold shadow-sm transition-all"
              title="Apply official Excel Pivot Table benchmark (56 VRR / 60 FCR / 36 EOC)"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Apply Official Pivot Table (56 VRR / 60 FCR / 36 EOC)</span>
            </button>

            <button
              onClick={handleAutoAllDeficits}
              className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 flex items-center gap-1.5 font-medium transition-colors"
              title="Automatically calculate surveys needed based on current VRR/FCR resolution relative to 85% target"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>⚡ Auto-Compute Deficits from 85% Target</span>
            </button>

            <button
              onClick={handleClearDeficits}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 border border-slate-700 flex items-center gap-1.5 font-medium transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear All to 0</span>
            </button>

            <button
              onClick={() => setPasteMode(!pasteMode)}
              className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 font-medium transition-colors ${
                pasteMode
                  ? 'bg-sky-500/25 border-sky-500/50 text-sky-200'
                  : 'bg-slate-800 hover:bg-slate-750 border-slate-700 text-slate-300'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{pasteMode ? 'Back to Table' : 'Paste from Excel / PivotTable'}</span>
            </button>
          </div>

          <div className="text-[11px] text-slate-400 font-mono">
            {editedAgents.filter(a => (a.surveysNeededForVRR || 0) > 0 || (a.surveysNeededForFCR || 0) > 0).length} Reps Need Surveys
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {pasteMode ? (
            <div className="space-y-3">
              <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4">
                <h4 className="text-sm font-bold text-white mb-1">Paste Surveys Needed PivotTable Data</h4>
                <p className="text-xs text-slate-400 mb-3">
                  Copy and paste columns directly from PivotTable1 or Sheets:
                  <br />
                  <code className="bg-slate-900 px-2 py-0.5 rounded text-sky-300 font-mono text-[11px] mt-1 inline-block">
                    Row Labels &bull; SURVEYS NEEDED FOR VRR &bull; SURVEYS NEEDED FOR FCR &bull; SURVEYS NEEDED FOR EOC
                  </code>
                </p>

                <textarea
                  value={pasteText}
                  onChange={e => setPasteText(e.target.value)}
                  rows={8}
                  placeholder={`Dennis John Caruana\t2\t2\t0\nEdden-Mae Judilla\t1\t3\t0\nJay Ann Sumayang\t2\t2\t0\nJerelyn Faith Umpad\t2\t2\t0`}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 leading-relaxed"
                />

                {pasteError && (
                  <div className="mt-2.5 p-2.5 bg-rose-500/15 border border-rose-500/30 rounded-lg text-rose-300 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{pasteError}</span>
                  </div>
                )}

                <div className="mt-3 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPasteMode(false);
                      setPasteText('');
                      setPasteError(null);
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs bg-slate-700 hover:bg-slate-650 text-slate-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyPaste}
                    className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm"
                  >
                    Apply Pasted Data
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="border border-slate-700 rounded-xl overflow-hidden bg-slate-950/60 shadow-inner">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-[#1F4E79] text-white font-semibold text-xs border-b border-sky-800 select-none">
                    <th className="py-2.5 px-3 border-r border-sky-700/80 w-2/5">Row Labels (Representative)</th>
                    <th className="py-2.5 px-3 border-r border-sky-700/80 text-center w-1/5 font-bold">
                      SURVEYS NEEDED FOR VRR
                    </th>
                    <th className="py-2.5 px-3 border-r border-sky-700/80 text-center w-1/5 font-bold">
                      SURVEYS NEEDED FOR FCR
                    </th>
                    <th className="py-2.5 px-3 text-center w-1/5 font-bold">
                      SURVEYS NEEDED FOR EOC
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 bg-slate-900/60 font-mono">
                  {editedAgents.map(agent => {
                    const needsVrr = (agent.surveysNeededForVRR || 0) > 0;
                    const needsFcr = (agent.surveysNeededForFCR || 0) > 0;
                    const needsEoc = (agent.surveysNeededForEOC || 0) > 0;

                    return (
                      <tr key={agent.id} className="hover:bg-slate-800/40 transition-colors">
                        {/* Name */}
                        <td className="py-2 px-3 border-r border-slate-800 text-slate-200 font-sans flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-slate-800 text-slate-300 text-[10px] font-bold flex items-center justify-center border border-slate-700">
                              {getInitials(agent.name)}
                            </div>
                            <div>
                              <span className="font-medium text-white">{agent.name}</span>
                              <div className="text-[10px] text-slate-400 font-sans">
                                VRR: {agent.voiceAgentResolution ?? 0}% &bull; FCR: {agent.voiceFcr ?? 0}%
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleAutoRowDeficit(agent.id)}
                            className="text-[10px] text-amber-400 hover:text-amber-300 font-sans underline"
                            title="Auto-calculate this row from 85% target"
                          >
                            calc
                          </button>
                        </td>

                        {/* VRR */}
                        <td className="py-1.5 px-2 border-r border-slate-800 text-center">
                          <input
                            type="number"
                            value={agent.surveysNeededForVRR ?? 0}
                            onChange={e => handleChange(agent.id, 'surveysNeededForVRR', parseInt(e.target.value, 10) || 0)}
                            className={`w-20 mx-auto text-center border focus:border-sky-500 rounded py-1 px-1.5 font-mono text-xs font-bold ${
                              needsVrr
                                ? 'bg-rose-950/60 border-rose-500/50 text-rose-300'
                                : 'bg-slate-950 border-slate-700 text-slate-300'
                            }`}
                          />
                        </td>

                        {/* FCR */}
                        <td className="py-1.5 px-2 border-r border-slate-800 text-center">
                          <input
                            type="number"
                            value={agent.surveysNeededForFCR ?? 0}
                            onChange={e => handleChange(agent.id, 'surveysNeededForFCR', parseInt(e.target.value, 10) || 0)}
                            className={`w-20 mx-auto text-center border focus:border-sky-500 rounded py-1 px-1.5 font-mono text-xs font-bold ${
                              needsFcr
                                ? 'bg-rose-950/60 border-rose-500/50 text-rose-300'
                                : 'bg-slate-950 border-slate-700 text-slate-300'
                            }`}
                          />
                        </td>

                        {/* EOC */}
                        <td className="py-1.5 px-2 text-center">
                          <input
                            type="number"
                            value={agent.surveysNeededForEOC ?? 0}
                            onChange={e => handleChange(agent.id, 'surveysNeededForEOC', parseInt(e.target.value, 10) || 0)}
                            className={`w-20 mx-auto text-center border focus:border-sky-500 rounded py-1 px-1.5 font-mono text-xs font-bold ${
                              needsEoc
                                ? 'bg-sky-950/60 border-sky-500/50 text-sky-300'
                                : 'bg-slate-950 border-slate-700 text-slate-300'
                            }`}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-[#1F4E79] text-white font-bold text-xs border-t-2 border-sky-400 select-none">
                    <td className="py-2.5 px-3 border-r border-sky-700 text-white font-sans uppercase tracking-wider font-bold">
                      Grand Total
                    </td>
                    <td className="py-2.5 px-3 text-center border-r border-sky-700 text-amber-300 font-mono font-black text-sm">
                      {totalVrr}
                    </td>
                    <td className="py-2.5 px-3 text-center border-r border-sky-700 text-rose-300 font-mono font-black text-sm">
                      {totalFcr}
                    </td>
                    <td className="py-2.5 px-3 text-center text-sky-200 font-mono font-black text-sm">
                      {totalEoc}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
          <div className="text-xs text-slate-400">
            Total Floor Required: <strong className="text-amber-300 font-mono">{totalVrr} VRR</strong> &bull;{' '}
            <strong className="text-rose-300 font-mono">{totalFcr} FCR</strong> &bull;{' '}
            <strong className="text-sky-300 font-mono">{totalEoc} EOC</strong>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-xl font-medium text-xs transition-colors"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleSaveAll}
              className="flex items-center gap-1.5 px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg transition-all"
            >
              <Save className="w-3.5 h-3.5 text-slate-950" />
              <span>Save Surveys Needed</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
