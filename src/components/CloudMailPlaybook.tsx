import React, { useState } from 'react';
import {
  Cloud,
  Wrench,
  FolderArchive,
  History,
  Copy,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert
} from 'lucide-react';

interface CloudMailPlaybookProps {
  onShowToast?: (message: string) => void;
  searchQuery?: string;
}

type CloudMailSubTab = 'common_issues' | 'clean_archive_delete' | 'lazy_expunge';

interface CommonIssueItem {
  title: string;
  tag: string;
  resolution: string;
  note?: string;
}

const COMMON_CLOUD_MAIL_ISSUES: CommonIssueItem[] = [
  {
    title: 'Cannot Access Cloud Mail Account',
    tag: 'Login & Password',
    resolution:
      'Clear browser cache and try signing in using a different browser or device. Use "Forgot Password?" on the login page to send a verification code to the recovery email.',
    note: 'If no recovery email was set, the Account Administrator can reset the password via Account Manager. Contact Cloud Mail support via chat if it persists.'
  },
  {
    title: 'Restore Messages Deleted by Customer or Missing',
    tag: 'Deleted Mail',
    resolution:
      'Business Email users can recover deleted messages from the Trash folder before permanent deletion (or via Lazy Expunge within 14 days).',
    note: 'If the customer did NOT delete the email themselves and it cannot be found in Trash or any other folder, escalate/contact support via chat.'
  },
  {
    title: 'Cannot Receive Emails Being Sent',
    tag: 'Missing Mail',
    resolution:
      'First check the Spam folder, then review all custom folders/filters matching the sender email or domain. Add the sender to the allowlist and ask them to resend.',
    note: 'Make sure the customer checks folder filters before escalating delivery failures.'
  },
  {
    title: 'Email Not Forwarding',
    tag: 'Auto-Forward',
    resolution:
      'Verify auto-forwarding rules and target address setup inside Cloud Mail settings ("How to Automatically Forward Emails in Cloud Mail").'
  },
  {
    title: 'Account Not Loading / Very Slow',
    tag: 'Performance',
    resolution:
      '1) Clear browser cache and log in again. 2) Test in a different browser or Private/Incognito browsing mode. 3) Contact customer support via chat if the issue persists.'
  },
  {
    title: 'Email Delivery Timing is Excessive',
    tag: 'Header Check',
    resolution:
      'Check Spam and filtered folders first. Inspect email headers by opening the email → clicking More actions ("...") at the top → selecting "View source" to compare sent vs. received timestamps.',
    note: 'If the header timestamp delay is excessive, contact customer support via chat with header details.'
  },
  {
    title: 'POP3 / IMAP Connection Issue',
    tag: 'Mail Client',
    resolution:
      'Refer to "How to Fix Common POP/IMAP Problems in Email Clients" and "How to Troubleshoot Email Connection Issues". Reach out via chat if authentication/ports continue failing.'
  },
  {
    title: 'Spam Filter Not Strong Enough',
    tag: 'Anti-Spam',
    resolution:
      'Manually mark unwanted emails as Spam, add custom conditions to spam filter rules, or add the sender to the Blocklist.',
    note: 'Business Email customers can also enable Anti-Phishing Protection in Cloud Mail for extra safety.'
  },
  {
    title: 'Spam Filter Too Strong / Incoming Blacklisted',
    tag: 'Allowlist',
    resolution:
      'Add the legitimate sender to the Allowlist, build a filter rule routing messages to Inbox, or mark the message as "Not Spam" to move it back to the Inbox.',
    note: 'Important: Marking an email as "Not Spam" does NOT automatically add the sender to your Allowlist.'
  }
];

const LAZY_EXPUNGE_COPY_SCRIPT = `How to Recover Deleted Emails with Lazy Expunge (Business Email Only - Within 14 Days):
1. Open a browser and go to mail.<yourdomainname>.<extension> (e.g., mail.janesbagels.com).
2. Enter your credentials and click Sign In (complete 2-Step Verification if enabled).
3. On the left side of the Email page, click the horizontal ellipsis (...) next to the Trash folder.
4. Select "Recover Deleted Items".
5. Check the boxes next to the messages to recover and click "Move Selected Items".
6. Choose or create a destination folder and click "Move".
Note: Messages can only be recovered within 14 days of deletion. Hosting-package email does not include Lazy Expunge.`;

const HEADER_SOURCE_COPY_SCRIPT = `How to Check Email Delivery Headers in Cloud Mail:
1. Open the delayed email message.
2. Click More actions (the horizontal ellipsis "..." at the top of the email).
3. Select "View source" in the menu.
4. Compare the sent timestamp vs. received timestamp in the pop-up header.`;

export const CloudMailPlaybook: React.FC<CloudMailPlaybookProps> = ({
  onShowToast,
  searchQuery = ''
}) => {
  const [subTab, setSubTab] = useState<CloudMailSubTab>('common_issues');

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    onShowToast?.(`${label} copied to clipboard`);
  };

  const q = searchQuery.trim().toLowerCase();
  const isSearching = q.length > 0;
  const tokens = q.split(/\s+/).filter(Boolean);
  const matchesTokens = (text: string) => tokens.every(t => text.toLowerCase().includes(t));

  const matchingIssues = COMMON_CLOUD_MAIL_ISSUES.filter(
    item => !isSearching || matchesTokens(`cloud mail ${item.title} ${item.tag} ${item.resolution} ${item.note || ''}`)
  );
  const matchesCommonIssues =
    !isSearching ||
    matchingIssues.length > 0 ||
    matchesTokens('cloud mail troubleshooting login forgot password account manager view source ellipsis pop3 imap spam filter anti-phishing allowlist blocklist not spam');
  const matchesCleanArchiveDelete =
    !isSearching ||
    matchesTokens(
      'cloud mail clean up archive delete folder drafts actions icon calendar year subfolder storage quota trash permanently remove move icon'
    );
  const matchesLazyExpunge =
    !isSearching ||
    matchesTokens(
      'cloud mail lazy expunge recover deleted emails 14 days business email hosting package mail. horizontal ellipsis trash recover deleted items move selected items 2-step verification'
    );

  if (
    isSearching &&
    !matchesCommonIssues &&
    !matchesCleanArchiveDelete &&
    !matchesLazyExpunge
  ) {
    return null;
  }

  return (
    <div className="space-y-4">
      {/* Header Banner (hidden during active global search) */}
      {!isSearching && (
        <div className="bg-slate-800/90 border border-sky-500/30 rounded-xl p-5 shadow-lg space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs text-sky-300 font-semibold mb-1">
                <Cloud className="w-4 h-4 text-sky-400" />
                <span>Cloud Mail Support Playbook</span>
                <span aria-hidden="true" className="text-slate-500">&middot;</span>
                <span className="text-slate-400 font-normal">Webmail URL: mail.&lt;domain&gt;.&lt;ext&gt;</span>
              </div>
              <h3 className="font-bold text-white text-base">
                Cloud Mail: Common Issues, Folder Cleanup / Archive / Delete &amp; Lazy Expunge Recovery
              </h3>
              <p className="text-xs text-slate-300 mt-1 max-w-3xl leading-relaxed">
                Applies to customers on <strong className="text-white">Cloud Mail</strong> (verify platform via <em>How Do I Determine My Email Platform?</em>). Covers login/cache resets, <strong className="text-sky-300">View source</strong> header checks, spam allowlists, <strong className="text-white">Clean Up / Archive</strong> storage rules, and <strong className="text-amber-300">14-day Lazy Expunge</strong> recovery.
              </p>
            </div>
          </div>

          {/* Sub-Navigation Controls */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-700/70">
            <button
              type="button"
              onClick={() => setSubTab('common_issues')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border whitespace-nowrap shrink-0 ${
                subTab === 'common_issues'
                  ? 'bg-sky-500/20 text-sky-200 border-sky-500/40'
                  : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border-slate-700'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>1. Common Cloud Mail Issues (9)</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('clean_archive_delete')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border whitespace-nowrap shrink-0 ${
                subTab === 'clean_archive_delete'
                  ? 'bg-sky-500/20 text-sky-200 border-sky-500/40'
                  : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border-slate-700'
              }`}
            >
              <FolderArchive className="w-3.5 h-3.5" />
              <span>2. Clean Up, Archive &amp; Delete</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('lazy_expunge')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border whitespace-nowrap shrink-0 ${
                subTab === 'lazy_expunge'
                  ? 'bg-sky-500/20 text-sky-200 border-sky-500/40'
                  : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border-slate-700'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>3. Lazy Expunge Recovery (14 Days)</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 1: 9 COMMON CLOUD MAIL ISSUES */}
      {(isSearching ? matchesCommonIssues : subTab === 'common_issues') && (
        <div className="space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs text-slate-400">
              Showing <strong className="font-mono tabular-nums text-white">{matchingIssues.length}</strong> of{' '}
              <strong className="font-mono tabular-nums text-white">{COMMON_CLOUD_MAIL_ISSUES.length}</strong> Cloud Mail troubleshooting scenarios
            </span>
            <button
              type="button"
              onClick={() => handleCopy(HEADER_SOURCE_COPY_SCRIPT, 'Email Header View Source Steps')}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 border border-sky-500/35 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Copy className="w-3 h-3" />
              <span>Copy View Source Steps</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {matchingIssues.map(issue => (
              <div
                key={issue.title}
                className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4 space-y-2"
              >
                <div className="text-[11px] text-sky-300 font-semibold">{issue.tag}</div>
                <h4 className="font-bold text-white text-sm leading-snug">{issue.title}</h4>
                <p className="text-xs text-slate-200 leading-relaxed">{issue.resolution}</p>
                {issue.note && (
                  <p className="text-[11px] text-amber-200 bg-amber-950/30 border border-amber-500/25 rounded-lg p-2.5 leading-relaxed">
                    {issue.note}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: HOW TO CLEAN, ARCHIVE & DELETE EMAIL IN CLOUD MAIL */}
      {(isSearching ? matchesCleanArchiveDelete : subTab === 'clean_archive_delete') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-slate-800/80 border border-sky-500/30 rounded-xl p-5 space-y-3">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-sky-400" />
              <span>How to Clean Up Email Folders</span>
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              Messages deleted in Thunderbird, Outlook, or Apple Mail may still show in webmail until logout or folder clean-up:
            </p>
            <ol className="list-decimal list-inside text-xs text-slate-200 space-y-1.5 bg-slate-900/60 p-3.5 rounded-lg border border-slate-700/70 leading-relaxed">
              <li>Go to <code className="text-sky-300">mail.&lt;yourdomainname&gt;.&lt;extension&gt;</code> (e.g., <code className="text-sky-300">mail.janesbagels.com</code>) and Sign In.</li>
              <li>Choose the folder to clean up (e.g., <strong>Drafts</strong>).</li>
              <li>Click the <strong>Actions</strong> icon next to the folder name and select <strong>Clean Up</strong>.</li>
              <li>Confirm via the <em>&ldquo;Folder has been cleaned up&rdquo;</em> prompt.</li>
            </ol>
          </div>

          <div className="bg-slate-800/80 border border-indigo-500/30 rounded-xl p-5 space-y-3">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <FolderArchive className="w-4 h-4 text-indigo-400" />
              <span>How to Archive Email Messages</span>
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              Select the email and click the <strong>Archive</strong> icon on the toolbar. Cloud Mail auto-creates a <strong>calendar-year subfolder</strong> beneath Archive matching when the message was received.
            </p>
            <div className="bg-amber-950/30 border border-amber-500/30 rounded-lg p-3 text-xs text-amber-200 leading-relaxed">
              <strong>Storage Note:</strong> Archived emails <strong>still count toward overall email storage quota</strong> because they remain stored in the account.
            </div>
          </div>

          <div className="bg-slate-800/80 border border-rose-500/30 rounded-xl p-5 space-y-3">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              <span>Deleting &amp; Permanently Deleting Messages</span>
            </h4>
            <ul className="space-y-2 text-xs text-slate-200 bg-slate-900/60 p-3.5 rounded-lg border border-slate-700/70 leading-relaxed">
              <li>
                <strong>Standard Delete:</strong> Select email &rarr; toolbar <strong>Delete</strong> icon &rarr; moves message into <strong>Trash</strong>.
              </li>
              <li>
                <strong>Permanent Delete:</strong> Open <strong>Trash</strong> &rarr; select messages &rarr; click <strong>Delete</strong> (Trash icon with arrow).
              </li>
              <li className="text-rose-200">
                <strong>Warning:</strong> Permanently deleting (or enabling <em>Permanently remove deleted emails</em>) cannot be undone unless eligible for 14-day Business Email Lazy Expunge.
              </li>
            </ul>
          </div>

          <div className="bg-slate-800/80 border border-emerald-500/30 rounded-xl p-5 space-y-3">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <History className="w-4 h-4 text-emerald-400" />
              <span>Recovering Deleted Messages from Trash</span>
            </h4>
            <ol className="list-decimal list-inside text-xs text-slate-200 space-y-1.5 bg-slate-900/60 p-3.5 rounded-lg border border-slate-700/70 leading-relaxed">
              <li>Open the <strong>Trash</strong> folder (before permanent deletion) and select the email.</li>
              <li>Click the <strong>Move</strong> icon on the toolbar and pick the destination folder.</li>
              <li>If already removed from Trash, use <strong>Lazy Expunge</strong> (Business Email only, within <strong>14 days</strong>).</li>
            </ol>
          </div>
        </div>
      )}

      {/* TAB 3: LAZY EXPUNGE RECOVERY (14 DAYS) */}
      {(isSearching ? matchesLazyExpunge : subTab === 'lazy_expunge') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 space-y-3">
            <div className="bg-amber-950/30 border border-amber-500/35 rounded-xl p-5 space-y-3">
              <h4 className="font-bold text-amber-200 text-sm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span>Lazy Expunge Eligibility &amp; Limits</span>
              </h4>
              <ul className="space-y-2 text-xs text-slate-200 leading-relaxed">
                <li className="bg-slate-900/60 p-3 rounded-lg border border-slate-700/70">
                  <strong className="text-white">14-Day Recovery Window:</strong> Retrieves deleted messages (or deleted spam messages) within <strong className="font-mono tabular-nums text-amber-300">14 days</strong> of deletion. After 14 days, messages are permanently deleted and unrecoverable.
                </li>
                <li className="bg-slate-900/60 p-3 rounded-lg border border-rose-500/30">
                  <strong className="text-rose-300">Business Email Only:</strong> Lazy Expunge is ONLY available to customers who purchase <strong>Business Email</strong>. If email is under a <strong>hosting package</strong>, this feature is unavailable and Trash-removed items cannot be recovered.
                </li>
                <li className="bg-slate-900/60 p-3 rounded-lg border border-slate-700/70">
                  <strong className="text-white">Missing From List?</strong> If a deleted email does not appear in Recover Deleted Items, <strong>Customer Support cannot recover it</strong>.
                </li>
              </ul>
            </div>
          </div>

          <div className="lg:col-span-7 bg-slate-800/80 border border-sky-500/30 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h4 className="font-bold text-white text-sm flex items-center gap-2">
                <History className="w-4 h-4 text-sky-400" />
                <span>How to Recover Messages with Lazy Expunge</span>
              </h4>
              <button
                type="button"
                onClick={() => handleCopy(LAZY_EXPUNGE_COPY_SCRIPT, 'Lazy Expunge Recovery Steps')}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 border border-sky-500/35 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Copy className="w-3 h-3" />
                <span>Copy Customer Steps</span>
              </button>
            </div>
            <ol className="space-y-2 text-xs text-slate-200">
              {[
                'Open a browser window and enter mail.<yourdomainname>.<extension> (e.g., mail.janesbagels.com).',
                'Enter login credentials and click Sign In (complete 2-Step Verification if enabled).',
                'On the left side of the Email page, click the horizontal ellipsis ("...") on the Trash folder.',
                'Select "Recover Deleted Items".',
                'In the pop-up, check the boxes next to the messages to recover and click "Move Selected Items".',
                'Create a new folder or select an existing folder, then click "Move" to restore the emails.'
              ].map((stepText, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 bg-slate-900/60 p-2.5 rounded-lg border border-slate-700/70 leading-relaxed"
                >
                  <span className="font-mono tabular-nums font-bold text-sky-300 shrink-0 w-5 text-right">
                    {idx + 1}.
                  </span>
                  <span>{stepText}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
};
