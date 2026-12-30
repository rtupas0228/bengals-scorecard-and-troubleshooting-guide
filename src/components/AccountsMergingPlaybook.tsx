import React, { useState } from 'react';
import {
  Building2,
  User,
  GitMerge,
  AlertTriangle,
  ArrowLeftRight,
  Copy,
  CheckCircle2,
  ShieldAlert,
  Users
} from 'lucide-react';

interface AccountsMergingPlaybookProps {
  onShowToast?: (message: string) => void;
  searchQuery?: string;
}

type AccountsSubTab = 'account_types' | 'merge_steps' | 'unmerge_escalation';

const MERGE_DISCLOSURE_SCRIPT = `Before we merge your Network Solutions accounts, please note these key impacts:
1. Only 2 accounts can be merged at a time (if your accounts have different contact info and are not connected, User IDs must be merged first).
2. Merging accounts is irreversible and places your domains on a 60-day transfer lock.
3. All billing information, products, and services will move to the account you select to keep.
4. Any users associated with the account being merged will be deleted—you will need to re-add them to the kept account if they still need access.`;

const MERGE_WALKTHROUGH_STEPS = `How to Merge Your Network Solutions Accounts:
1. Log in to your Account Manager.
2. Click your user profile in the upper right corner and select "Accounts & Users".
3. Click "Merge Accounts".
4. In the pop-up (maximum 2 accounts at a time), click "Continue".
5. Select the account you want to KEEP, then click "Continue".
6. Select the account you wish to MERGE into it, then click "Continue".
7. Check the box to agree to the service agreements.
8. Click "Merge" to complete the merge.`;

export const AccountsMergingPlaybook: React.FC<AccountsMergingPlaybookProps> = ({
  onShowToast,
  searchQuery = ''
}) => {
  const [subTab, setSubTab] = useState<AccountsSubTab>('account_types');

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    onShowToast?.(`${label} copied to clipboard`);
  };

  const q = searchQuery.trim().toLowerCase();
  const isSearching = q.length > 0;
  const tokens = q.split(/\s+/).filter(Boolean);
  const matchesTokens = (text: string) => tokens.every(t => text.toLowerCase().includes(t));

  const accountTypesKeywords =
    'understanding business individual accounts organizational account holder company organization name primary contact personal same person one primary contact key considerations 60-day transfer lock irreversible billing products services keep merge';
  const mergeStepsKeywords =
    'assisting customers merging accounts account manager user profile accounts users merge accounts 2 accounts continue select keep agree service agreements merge user ids first different contact info deleted users re-add how to merge accounts article 60-day lock';
  const unmergeEscalationKeywords =
    'unmerging unmerge accounts register.com web.com network solutions transfer domain initiating transfers into another network solutions account issues merging escalate offline escalations';

  const matchesAccountTypes = !isSearching || matchesTokens(accountTypesKeywords);
  const matchesMergeSteps = !isSearching || matchesTokens(mergeStepsKeywords);
  const matchesUnmergeEscalation = !isSearching || matchesTokens(unmergeEscalationKeywords);

  if (
    isSearching &&
    !matchesAccountTypes &&
    !matchesMergeSteps &&
    !matchesUnmergeEscalation
  ) {
    return null;
  }

  return (
    <div className="space-y-4">
      {/* Header Banner (hidden while searching so matched sections surface immediately) */}
      {!isSearching && (
        <div className="bg-slate-800/90 border border-violet-500/30 rounded-xl p-5 shadow-lg space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs text-violet-300 font-semibold mb-1">
                <Users className="w-4 h-4 text-violet-400" />
                <span>Account Management Playbook</span>
                <span aria-hidden="true" className="text-slate-500">&middot;</span>
                <span className="text-slate-400 font-normal">Organizational &amp; Personal Accounts</span>
              </div>
              <h3 className="font-bold text-white text-base">
                Understanding Business &amp; Individual Accounts + Assisting Customers with Merging Accounts
              </h3>
              <p className="text-xs text-slate-300 mt-1 max-w-3xl leading-relaxed">
                Quick reference covering <strong className="text-white">Organizational (Business)</strong> vs. <strong className="text-white">Personal (Individual)</strong> account structures, mandatory <strong className="text-amber-300">60-day transfer lock / irreversible / user deletion</strong> disclosures, the 8-step <strong className="text-violet-300">Account Manager Merge</strong> walkthrough, cross-brand transfers, unmerging, and <strong className="text-rose-300">Offline Escalations</strong>.
              </p>
            </div>
          </div>

          {/* Sub-Navigation Controls */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-700/70">
            <button
              type="button"
              onClick={() => setSubTab('account_types')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border whitespace-nowrap shrink-0 ${
                subTab === 'account_types'
                  ? 'bg-violet-500/20 text-violet-200 border-violet-500/40'
                  : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border-slate-700'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>1. Business vs. Personal Accounts</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('merge_steps')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border whitespace-nowrap shrink-0 ${
                subTab === 'merge_steps'
                  ? 'bg-violet-500/20 text-violet-200 border-violet-500/40'
                  : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border-slate-700'
              }`}
            >
              <GitMerge className="w-3.5 h-3.5" />
              <span>2. Merge Accounts Process (8 Steps)</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('unmerge_escalation')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border whitespace-nowrap shrink-0 ${
                subTab === 'unmerge_escalation'
                  ? 'bg-violet-500/20 text-violet-200 border-violet-500/40'
                  : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border-slate-700'
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>3. Web.com/Register.com, Unmerging &amp; Escalation</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 1: BUSINESS VS PERSONAL ACCOUNT TYPES */}
      {(isSearching ? matchesAccountTypes : subTab === 'account_types') && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-slate-800/80 border border-violet-500/30 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-bold text-white text-sm flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-violet-400" />
                  <span>1. Organizational (Business) Accounts</span>
                </h4>
                <span className="text-xs text-slate-400">Organizations &amp; Companies</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Business accounts are structured specifically for organizations and companies:
              </p>
              <ul className="space-y-2 text-xs text-slate-200 bg-slate-900/60 p-3.5 rounded-lg border border-slate-700/70">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-violet-400 shrink-0 mt-0.5" />
                  <span><strong>Account Holder:</strong> Listed as the <strong>organization name</strong>.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-violet-400 shrink-0 mt-0.5" />
                  <span><strong>Primary Contact:</strong> An individual from that organization is designated as the Primary Contact.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-violet-400 shrink-0 mt-0.5" />
                  <span><strong>Contact Limit:</strong> Only <strong>one Primary Contact</strong> is allowed per account.</span>
                </li>
              </ul>
            </div>

            <div className="bg-slate-800/80 border border-sky-500/30 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-bold text-white text-sm flex items-center gap-2">
                  <User className="w-4 h-4 text-sky-400" />
                  <span>2. Personal (Individual) Accounts</span>
                </h4>
                <span className="text-xs text-slate-400">Individual Use</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Individual accounts are set up for personal use with unified ownership:
              </p>
              <ul className="space-y-2 text-xs text-slate-200 bg-slate-900/60 p-3.5 rounded-lg border border-slate-700/70">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
                  <span><strong>Account Holder &amp; Primary Contact:</strong> The <strong>same person</strong> serves as both the Account Holder and the Primary Contact.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
                  <span><strong>Contact Limit:</strong> Only <strong>one Primary Contact</strong> is allowed per account.</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="bg-amber-950/30 border border-amber-500/30 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h4 className="font-bold text-amber-200 text-xs uppercase tracking-wider flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span>Key Considerations for Both Account Types</span>
              </h4>
              <button
                type="button"
                onClick={() => handleCopy(MERGE_DISCLOSURE_SCRIPT, 'Mandatory Merge Disclosures')}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-500/35 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Copy className="w-3 h-3" />
                <span>Copy Disclosures</span>
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-200 pt-1">
              <div className="bg-slate-900/60 border border-slate-700/70 rounded-lg p-3">
                <strong className="text-white block mb-1">Applies to Both Types</strong>
                Merging accounts is applicable to both <strong>Organizational (Business)</strong> and <strong>Personal (Individual)</strong> accounts.
              </div>
              <div className="bg-slate-900/60 border border-slate-700/70 rounded-lg p-3">
                <strong className="text-amber-300 block mb-1">60-Day Lock &amp; Irreversible</strong>
                Merging puts domains on a <strong>60-day transfer lock</strong> and the merge is <strong>permanent / irreversible</strong>.
              </div>
              <div className="bg-slate-900/60 border border-slate-700/70 rounded-lg p-3">
                <strong className="text-white block mb-1">Kept Account Receives All</strong>
                Customer chooses which account to <strong>keep</strong> and which to merge into it—all billing info, products, and services move to the kept account.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: INTERNAL GUIDE - ASSISTING CUSTOMERS IN MERGING ACCOUNTS */}
      {(isSearching ? matchesMergeSteps : subTab === 'merge_steps') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Eligibility, Prerequisites & Mandatory Disclosures */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-slate-800/80 border border-rose-500/30 rounded-xl p-5 space-y-3">
              <h4 className="font-bold text-white text-sm flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-400" />
                <span>Prerequisites &amp; Mandatory Agent Disclosures</span>
              </h4>
              <ul className="space-y-2 text-xs text-slate-200 leading-relaxed">
                <li className="bg-slate-900/60 p-3 rounded-lg border border-slate-700/70">
                  <strong className="text-white">Eligibility:</strong> Customer must be the <strong>Account Holder</strong> or <strong>Primary Contact</strong> on the multiple accounts (shared Account Holder &amp; billing info after merge).
                </li>
                <li className="bg-slate-900/60 p-3 rounded-lg border border-amber-500/30">
                  <strong className="text-amber-300">Merge User IDs First:</strong> If the customer has multiple Network Solutions&reg; accounts with <strong>different contact information</strong> that are not connected with each other, they <strong>must merge their User IDs first</strong> before merging accounts.
                </li>
                <li className="bg-slate-900/60 p-3 rounded-lg border border-rose-500/30">
                  <strong className="text-rose-300">Deleted Users Warning:</strong> Any users associated with the account(s) being merged <strong>will be deleted</strong>. Advise customer to re-add those users to the <strong>kept account</strong> if they still need access.
                </li>
                <li className="bg-slate-900/60 p-3 rounded-lg border border-slate-700/70">
                  <strong className="text-white">Self-Service Article:</strong> Merging accounts can be completed directly by the customer—agents can send the <em>How to Merge Accounts</em> article.
                </li>
              </ul>
            </div>
          </div>

          {/* Right: 8-Step Walkthrough */}
          <div className="lg:col-span-7 bg-slate-800/80 border border-violet-500/30 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h4 className="font-bold text-white text-sm flex items-center gap-2">
                <GitMerge className="w-4 h-4 text-violet-400" />
                <span>Step-by-Step: Merging Accounts in Account Manager (8 Steps)</span>
              </h4>
              <button
                type="button"
                onClick={() => handleCopy(MERGE_WALKTHROUGH_STEPS, 'Merge Walkthrough Steps')}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-violet-500/15 hover:bg-violet-500/25 text-violet-200 border border-violet-500/35 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Copy className="w-3 h-3" />
                <span>Copy Steps</span>
              </button>
            </div>
            <ol className="space-y-2 text-xs text-slate-200">
              {[
                'Instruct the customer to log in to their Account Manager.',
                'Click their user profile in the upper right corner of Account Manager, then select Accounts & Users.',
                'In the Accounts & Users section, click on Merge Accounts.',
                'A pop-up will inform them they can only merge 2 accounts at a time — click Continue to proceed.',
                'On the next screen, select which account they want to KEEP, then click Continue.',
                'Select the account they wish to MERGE into it, then click Continue.',
                'Agree to the service agreements by checking the confirmation box.',
                'Click Merge to complete the merge (all billing info, products, and services move to the kept account).'
              ].map((stepText, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 bg-slate-900/60 p-2.5 rounded-lg border border-slate-700/70 leading-relaxed"
                >
                  <span className="font-mono tabular-nums font-bold text-violet-300 shrink-0 w-5 text-right">
                    {idx + 1}.
                  </span>
                  <span>{stepText}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {/* TAB 3: REGISTER.COM / WEB.COM, UNMERGING & OFFLINE ESCALATIONS */}
      {(isSearching ? matchesUnmergeEscalation : subTab === 'unmerge_escalation') && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-800/80 border border-sky-500/30 rounded-xl p-5 space-y-2.5">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <ArrowLeftRight className="w-4 h-4 text-sky-400" />
              <span>Register.com&reg; or Web.com&reg; Merge Requests</span>
            </h4>
            <p className="text-xs text-slate-200 leading-relaxed">
              If a customer wants to merge their <strong>Register.com&reg;</strong> or <strong>Web.com&reg;</strong> account into their <strong>Network Solutions&reg;</strong> account:
            </p>
            <div className="bg-slate-900/60 border border-slate-700/70 rounded-lg p-3 text-xs text-slate-300 leading-relaxed space-y-1.5">
              <div>&bull; They cannot use the internal 2-account merge button across separate legacy brand portals—they must <strong>transfer their domain to Network Solutions&reg;</strong>.</div>
              <div>&bull; Refer customer to the <em>Initiating transfers into Network Solutions</em> section of the <strong>What Is the Process to Transfer A Domain Name?</strong> article.</div>
            </div>
          </div>

          <div className="bg-slate-800/80 border border-amber-500/30 rounded-xl p-5 space-y-2.5">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>Unmerging Accounts</span>
            </h4>
            <p className="text-xs text-slate-200 leading-relaxed">
              Because merging accounts is <strong>irreversible</strong>, there is no undo/unmerge button:
            </p>
            <div className="bg-slate-900/60 border border-slate-700/70 rounded-lg p-3 text-xs text-slate-300 leading-relaxed space-y-1.5">
              <div>&bull; To separate assets after a merge (once any 60-day lock clears if applicable), the customer must <strong>transfer their domain to their other Network Solutions&reg; account</strong>.</div>
              <div>&bull; Refer customer to the <em>Initiating Transfers into Another Network Solutions Account</em> section of the <strong>What Is the Process to Transfer A Domain Name?</strong> article.</div>
            </div>
          </div>

          <div className="bg-slate-800/80 border border-rose-500/30 rounded-xl p-5 space-y-2.5">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              <span>Issues with Merging Accounts</span>
            </h4>
            <p className="text-xs text-slate-200 leading-relaxed">
              When errors or technical blockers prevent completion in Account Manager:
            </p>
            <div className="bg-rose-950/30 border border-rose-500/30 rounded-lg p-3 text-xs text-rose-200 leading-relaxed space-y-1.5">
              <div>&bull; First verify User IDs are merged if accounts had different contact information, and confirm Account Holder / Primary Contact status.</div>
              <div>&bull; <strong>Escalation Path:</strong> If the customer still has issues merging their accounts, <strong>escalate to Offline Escalations</strong>.</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
