import React, { useState } from 'react';
import { AgentProfile } from '../types';
import { AgentCalculator } from './AgentCalculator';
import { TlSmeCalculator } from './TlSmeCalculator';
import { User, Users, Award, Calculator, Sparkles } from 'lucide-react';

interface Props {
  agents: AgentProfile[];
  onShowToast: (msg: string) => void;
  initialAgentId?: string;
}

export type CalculatorRoleView = 'agent' | 'tl_sme';

export const ScorecardCalculatorView: React.FC<Props> = ({ agents, onShowToast, initialAgentId }) => {
  const [activeRole, setActiveRole] = useState<'agent' | 'tl' | 'sme'>('agent');

  return (
    <div className="space-y-5">
      {/* Role Selection Switcher */}
      <div className="bg-slate-800/90 p-2 rounded-2xl border border-slate-700/80 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-indigo-600/30 text-indigo-400 rounded-xl border border-indigo-500/30">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <span>DEAM Voice Scorecard & Incentive Calculator</span>
              <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-extrabold border border-emerald-500/30">
                Official 2026 Matrix
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Select calculation archetype to evaluate live metrics, qualifiers, and bonus tiers.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-900/90 p-1 rounded-xl border border-slate-750 self-stretch sm:self-auto justify-center">
          <button
            type="button"
            id="role-btn-agent"
            onClick={() => setActiveRole('agent')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
              activeRole === 'agent'
                ? 'bg-gradient-to-r from-sky-600 to-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Agent Voice</span>
          </button>

          <button
            type="button"
            id="role-btn-tl"
            onClick={() => setActiveRole('tl')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
              activeRole === 'tl'
                ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Team Leader (TL)</span>
          </button>

          <button
            type="button"
            id="role-btn-sme"
            onClick={() => setActiveRole('sme')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
              activeRole === 'sme'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>SME (NS/Rcom)</span>
          </button>
        </div>
      </div>

      {/* Calculator Body */}
      {activeRole === 'agent' && (
        <AgentCalculator agents={agents} onShowToast={onShowToast} initialAgentId={initialAgentId} />
      )}

      {(activeRole === 'tl' || activeRole === 'sme') && (
        <TlSmeCalculator
          agents={agents}
          onShowToast={onShowToast}
          initialRole={activeRole === 'tl' ? 'TL' : 'SME'}
        />
      )}
    </div>
  );
};
