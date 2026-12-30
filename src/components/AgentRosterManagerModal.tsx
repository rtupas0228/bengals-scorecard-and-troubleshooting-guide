import React, { useState } from 'react';
import { AgentProfile } from '../types';
import { getInitials } from '../utils';
import { YESTERDAY_STATS_PRESETS, AGENT_CALL_NOTE_TEMPLATE } from '../yesterdayData';
import {
  X,
  Users,
  Plus,
  Trash2,
  RefreshCw,
  ClipboardPaste,
  Check,
  AlertCircle,
  UserCheck
} from 'lucide-react';

interface AgentRosterManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  agents: AgentProfile[];
  onSave: (agents: AgentProfile[]) => void;
  onResetToDefault: () => void;
}

export const AgentRosterManagerModal: React.FC<AgentRosterManagerModalProps> = ({
  isOpen,
  onClose,
  agents,
  onSave,
  onResetToDefault
}) => {
  const [activeTab, setActiveTab] = useState<'list' | 'bulk'>('list');
  const [localAgents, setLocalAgents] = useState<AgentProfile[]>(agents);
  const [newAgentName, setNewAgentName] = useState('');
  const [bulkText, setBulkText] = useState(
    agents.map(a => a.name).join('\n')
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Sync with prop when modal opens and register Escape key listener
  React.useEffect(() => {
    if (isOpen) {
      setLocalAgents(agents);
      setBulkText(agents.map(a => a.name).join('\n'));
      setStatusMessage(null);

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

  const handleUpdateName = (id: string, newName: string) => {
    setLocalAgents(prev =>
      prev.map(a => (a.id === id ? { ...a, name: newName } : a))
    );
  };

  const handleRemoveAgent = (id: string, name: string) => {
    if (localAgents.length <= 1) {
      setStatusMessage('You must have at least one agent in the roster.');
      return;
    }
    setLocalAgents(prev => prev.filter(a => a.id !== id));
    setStatusMessage(`Removed "${name}" from roster.`);
  };

  const handleAddAgent = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newAgentName.trim();
    if (!trimmed) return;

    if (localAgents.some(a => a.name.toLowerCase() === trimmed.toLowerCase())) {
      setStatusMessage(`Agent "${trimmed}" is already on the roster.`);
      return;
    }

    // Check if preset exists for this name
    const preset = YESTERDAY_STATS_PRESETS.find(
      p => p.name.toLowerCase() === trimmed.toLowerCase()
    );

    const newAgent: AgentProfile = preset
      ? { ...preset }
      : {
          id: `agent-${Date.now()}`,
          name: trimmed,
          callsAnswered: 0,
          aht: 1100,
          voiceAnsweredAht: 1100,
          voiceAnswered: 0,
          fcrResolved: 100,
          fcrTotal: 100,
          voiceFcr: 100,
          voiceAgentResolution: 100,
          csatPoints: 5.0,
          csatCount: 0,
          voiceCsat: 5.0,
          pegaCasesCount: 0,
          q1Knowledge: 5.0,
          q2Courtesy: 5.0,
          takeRate: 20,
          takeRateConverted: 20,
          takeRateTotal: 100,
          payToPerformance: 90.0,
          transferPercent: 10.0,
          transferToSurveyPercent: 50.0,
          salesAcq: 0,
          salesAcqRunning: 0,
          salesAcqNeeded: 0,
          salesRen: 0,
          salesRenRunning: 0,
          salesRenNeeded: 0,
          leads: 0,
          leadCountRunning: 0,
          leadTarget: 6,
          surveysNeededMtd: 0,
          surveysNeededForVRR: 0,
          surveysNeededForFCR: 0,
          surveysNeededForEOC: 0,
          absentCount: 0,
          lateCount: 0,
          customAchievement: 'Customer Support Representative',
          notes: AGENT_CALL_NOTE_TEMPLATE
        };

    setLocalAgents(prev => [...prev, newAgent]);
    setNewAgentName('');
    setStatusMessage(`Added "${trimmed}" to roster.`);
  };

  const handleApplyBulkRoster = () => {
    const lines = bulkText
      .split('\n')
      .map(l => l.trim())
      .filter(l => l.length > 0 && !l.toLowerCase().startsWith('agent name'));

    if (lines.length === 0) {
      setStatusMessage('Please enter at least one agent name.');
      return;
    }

    // Deduplicate names while maintaining order
    const uniqueNames: string[] = [];
    for (const name of lines) {
      if (!uniqueNames.some(u => u.toLowerCase() === name.toLowerCase())) {
        uniqueNames.push(name);
      }
    }

    const updated: AgentProfile[] = uniqueNames.map(name => {
      // Look for existing in current list first
      const existing = localAgents.find(
        a => a.name.toLowerCase() === name.toLowerCase()
      );
      if (existing) {
        return { ...existing, name };
      }
      // Look in presets
      const preset = YESTERDAY_STATS_PRESETS.find(
        p => p.name.toLowerCase() === name.toLowerCase()
      );
      if (preset) {
        return { ...preset, name };
      }
      // Generate fresh
      return {
        id: `agent-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        name,
        callsAnswered: 0,
        aht: 1100,
        voiceAnsweredAht: 1100,
        voiceAnswered: 0,
        fcrResolved: 100,
        fcrTotal: 100,
        voiceFcr: 100,
        voiceAgentResolution: 100,
        csatPoints: 5.0,
        csatCount: 0,
        voiceCsat: 5.0,
        pegaCasesCount: 0,
        q1Knowledge: 5.0,
        q2Courtesy: 5.0,
        takeRate: 20,
        takeRateConverted: 20,
        takeRateTotal: 100,
        payToPerformance: 90.0,
        transferPercent: 10.0,
        transferToSurveyPercent: 50.0,
        salesAcq: 0,
        salesAcqRunning: 0,
        salesAcqNeeded: 0,
        salesRen: 0,
        salesRenRunning: 0,
        salesRenNeeded: 0,
        leads: 0,
        leadCountRunning: 0,
        leadTarget: 6,
        surveysNeededMtd: 0,
        surveysNeededForVRR: 0,
        surveysNeededForFCR: 0,
        surveysNeededForEOC: 0,
        absentCount: 0,
        lateCount: 0,
        customAchievement: 'Customer Support Representative',
        notes: AGENT_CALL_NOTE_TEMPLATE
      };
    });

    setLocalAgents(updated);
    setActiveTab('list');
    setStatusMessage(`Applied roster of ${updated.length} agents.`);
  };

  const handleSaveAndClose = () => {
    onSave(localAgents);
    onClose();
  };

  const handleReset = () => {
    onResetToDefault();
    setLocalAgents(YESTERDAY_STATS_PRESETS);
    setBulkText(YESTERDAY_STATS_PRESETS.map(a => a.name).join('\n'));
    setStatusMessage('Restored roster to official 10 team representatives.');
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fade-in"
      title="Click outside or press Esc to close and return to tracker"
    >
      <div
        onClick={e => e.stopPropagation()}
        className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-indigo-950 px-6 py-4 border-b border-indigo-500/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/30 border border-indigo-500/50 flex items-center justify-center text-indigo-300">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                Manage Team Roster &amp; Agents
                <span className="bg-indigo-500/20 text-indigo-300 text-xs px-2.5 py-0.5 rounded-full border border-indigo-500/30 font-mono">
                  {localAgents.length} Reps
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Update representative names, add/remove agents, or bulk paste team rosters
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/40 rounded-xl font-bold text-xs transition-colors cursor-pointer"
            title="Close modal and view background tracker (Esc)"
          >
            <X className="w-4 h-4" />
            <span>Close / Hide (Esc)</span>
          </button>
        </div>

        {/* Tabs & Top Controls */}
        <div className="bg-slate-850 px-6 py-2.5 border-b border-slate-700/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('list')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                activeTab === 'list'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Agent List ({localAgents.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('bulk')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                activeTab === 'bulk'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
              <span>Bulk Paste / Edit Names</span>
            </button>
          </div>

          <button
            onClick={handleReset}
            className="text-xs text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 px-2.5 py-1.5 rounded-lg border border-amber-500/30 flex items-center gap-1.5 transition-colors"
            title="Reset to 10 Official Team Agents"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset to Official 10</span>
          </button>
        </div>

        {/* Status notification */}
        {statusMessage && (
          <div className="bg-indigo-950/60 border-b border-indigo-500/30 px-6 py-2 text-xs text-indigo-300 flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {activeTab === 'list' ? (
            <>
              {/* Add New Agent Bar */}
              <form onSubmit={handleAddAgent} className="flex gap-2 bg-slate-800/80 p-2.5 rounded-xl border border-slate-700/70">
                <input
                  type="text"
                  placeholder="Add new representative name (e.g. John Doe)..."
                  value={newAgentName}
                  onChange={e => setNewAgentName(e.target.value)}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  disabled={!newAgentName.trim()}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Rep</span>
                </button>
              </form>

              {/* Agents Table */}
              <div className="bg-slate-800/70 rounded-xl border border-slate-700/70 overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-900/60 border-b border-slate-700 text-slate-400 text-xs font-semibold flex items-center justify-between">
                  <span>Representative Name</span>
                  <span className="text-right">Actions</span>
                </div>
                <div className="divide-y divide-slate-700/60 max-h-[380px] overflow-y-auto">
                  {localAgents.map((agent, index) => (
                    <div
                      key={agent.id}
                      className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-750 transition-colors"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <span className="text-xs font-mono text-slate-500 w-5">
                          {index + 1}.
                        </span>
                        <div className="w-7 h-7 rounded-full bg-slate-700 flex items-center justify-center font-bold text-[11px] text-indigo-300 border border-indigo-500/30 shrink-0">
                          {getInitials(agent.name)}
                        </div>
                        <input
                          type="text"
                          value={agent.name}
                          onChange={e => handleUpdateName(agent.id, e.target.value)}
                          className="flex-1 bg-slate-900/60 hover:bg-slate-900 focus:bg-slate-900 border border-slate-700/60 focus:border-indigo-500 rounded px-2.5 py-1 text-xs text-white font-medium"
                        />
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-400 font-mono hidden sm:inline">
                          {agent.callsAnswered} calls
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveAgent(agent.id, agent.name)}
                          className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded transition-colors"
                          title="Remove representative"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            /* Bulk Paste Tab */
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-2">
                  <span>Paste Agent Names (one per line):</span>
                </label>
                <span className="text-[11px] text-slate-400">
                  {bulkText.split('\n').filter(l => l.trim().length > 0).length} lines detected
                </span>
              </div>
              <textarea
                rows={12}
                value={bulkText}
                onChange={e => setBulkText(e.target.value)}
                placeholder={`Boris Dabandan\nChristopher Jake Versoza\nDave Puno\nDennis John Caruana\nEdden-Mae Judilla\nJanine Candice Limbaga\nJay Ann Sumayang\nJerelyn Faith Umpad\nQuennie Abegail Andales\nWrhinnon Ivanhoe Azcuna`}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-white font-mono leading-relaxed focus:outline-none focus:border-indigo-500"
              />
              <div className="p-3 bg-indigo-950/40 border border-indigo-500/30 rounded-xl text-xs text-indigo-300 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  Existing agent stats and notes are preserved when names match. Any unrecognized agents will be populated with default floor baseline metrics.
                </div>
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={handleApplyBulkRoster}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow"
                >
                  <Check className="w-4 h-4" />
                  <span>Update Roster from List</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="bg-slate-950 px-6 py-4 border-t border-slate-800 flex items-center justify-between">
          <div className="text-xs text-slate-400 font-mono">
            {localAgents.length} Representatives in Active Roster
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Close / Hide (Back to Tracker)
            </button>
            <button
              type="button"
              onClick={handleSaveAndClose}
              className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-600/30 flex items-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Save &amp; Apply Roster</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
