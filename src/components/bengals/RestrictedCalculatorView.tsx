import React, { useState } from 'react';
import { verifyLeaderCode } from '../../utils/leaderVaultStorage';
import { ScorecardCalculatorView } from '../ScorecardCalculatorView';
import { LeaderVaultView } from '../LeaderVaultView';
import { YESTERDAY_STATS_PRESETS } from '../../yesterdayData';

interface RestrictedCalculatorViewProps {
  onBack: () => void;
}

export const RestrictedCalculatorView: React.FC<RestrictedCalculatorViewProps> = ({ onBack }) => {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [activeTool, setActiveTool] = useState<'calculator' | 'vault'>('calculator');
  const [toastMsg, setToastMsg] = useState('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg(prev => (prev === msg ? '' : prev));
    }, 3500);
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codeInput.trim()) {
      setErrorMsg('Enter the access code to continue.');
      return;
    }
    setIsChecking(true);
    setErrorMsg('');
    try {
      const ok = await verifyLeaderCode(codeInput);
      if (ok) {
        setIsUnlocked(true);
        setCodeInput('');
      } else {
        setErrorMsg('Incorrect access code.');
      }
    } catch {
      setErrorMsg('Could not verify access code.');
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#d5deeb]">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.09em] text-[#204f9e]">Restricted Access</p>
          <h2 className="text-2xl font-extrabold text-[#17243a] mt-1">Agent Calculator &amp; Leader Tools</h2>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 text-sm font-semibold rounded-lg bg-white border border-[#d5deeb] text-[#17243a] hover:bg-[#ebf2fd] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          Back to Troubleshooting Guide
        </button>
      </div>

      {!isUnlocked ? (
        <form
          onSubmit={handleUnlock}
          className="max-w-md bg-[#f1f5fb] border border-[#d5deeb] rounded-[12px] p-5 space-y-4"
        >
          <div>
            <h3 className="text-base font-bold text-[#17243a]">Enter Access Code</h3>
            <p className="text-sm text-[#495d77] mt-1">
              This section is restricted to authorized team leads and agents with the Bengals access code.
            </p>
          </div>

          <div>
            <label htmlFor="restricted-access-code" className="block text-sm font-semibold text-[#17243a] mb-1.5">
              Access code
            </label>
            <input
              id="restricted-access-code"
              type="password"
              value={codeInput}
              onChange={e => setCodeInput(e.target.value)}
              placeholder="Enter access code"
              autoFocus
              className="block w-full rounded-lg border border-[#d5deeb] bg-white px-3 py-2.5 text-sm text-[#17243a]"
            />
          </div>

          {errorMsg && (
            <p className="text-sm font-semibold text-[#9b2c2c]" role="alert">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={isChecking}
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#204f9e] text-white hover:bg-[#173f83] transition-colors cursor-pointer disabled:opacity-60"
          >
            {isChecking ? 'Verifying…' : 'Unlock Agent Calculator'}
          </button>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-[#eef2f7] border border-[#d5deeb] rounded-lg">
              <button
                type="button"
                onClick={() => setActiveTool('calculator')}
                className={`px-3.5 py-1.5 text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  activeTool === 'calculator'
                    ? 'bg-[#204f9e] text-white'
                    : 'text-[#17243a] hover:bg-white'
                }`}
              >
                Scorecard Calculator
              </button>
              <button
                type="button"
                onClick={() => setActiveTool('vault')}
                className={`px-3.5 py-1.5 text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  activeTool === 'vault'
                    ? 'bg-[#204f9e] text-white'
                    : 'text-[#17243a] hover:bg-white'
                }`}
              >
                Leader Vault (CSV &amp; Reports)
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsUnlocked(false)}
              className="px-3.5 py-1.5 text-sm font-semibold rounded-lg bg-white border border-[#d5deeb] text-[#17243a] hover:bg-[#ebf2fd] transition-colors cursor-pointer whitespace-nowrap"
            >
              Lock Access
            </button>
          </div>

          {toastMsg && (
            <p className="text-sm font-medium text-[#204f9e] bg-[#eef5ff] border border-[#c6dbf7] rounded-lg px-3.5 py-2" role="status">
              {toastMsg}
            </p>
          )}

          <div className="rounded-xl bg-slate-950 p-4 border border-[#d5deeb]">
            {activeTool === 'calculator' ? (
              <ScorecardCalculatorView agents={YESTERDAY_STATS_PRESETS} onShowToast={showToast} />
            ) : (
              <LeaderVaultView onShowToast={showToast} />
            )}
          </div>
        </div>
      )}
    </div>
  );
};
