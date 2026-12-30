import React, { useState } from 'react';
import {
  MailCheck,
  ShieldCheck,
  Lock,
  Code2,
  Wrench,
  Copy,
  CheckCircle2,
  AlertTriangle,
  Server,
  ClipboardList,
  RotateCcw,
  Square,
  CheckSquare
} from 'lucide-react';

interface EmailAuthPlaybookProps {
  onShowToast?: (message: string) => void;
  searchQuery?: string;
}

type AuthSubTab = 'foundations' | 'sources' | 'syntax' | 'troubleshoot' | 'receiving_checklist';

interface ReceivingChecklistItem {
  id: string;
  group: string;
  question: string;
  detail?: string;
}

const RECEIVING_EMAIL_CHECKLIST: ReceivingChecklistItem[] = [
  {
    id: 'dns_prop',
    group: 'Domain, DNS & Mailbox Status',
    question: 'Is DNS entered properly and provisioning correctly?',
    detail: 'Verify MX / A / TXT records are present and pointing to the correct email platform.'
  },
  {
    id: 'dns_recent',
    group: 'Domain, DNS & Mailbox Status',
    question: 'Has DNS been recently changed?',
    detail: 'Allow standard DNS propagation if MX or Nameservers were modified recently.'
  },
  {
    id: 'acct_suspended',
    group: 'Domain, DNS & Mailbox Status',
    question: 'Is the account suspended or not?',
    detail: 'Check billing/account status in PEGA / CSR-Tools.'
  },
  {
    id: 'domain_active',
    group: 'Domain, DNS & Mailbox Status',
    question: 'Is the domain name active?',
    detail: 'Confirm the domain is not expired, in redemption, or on hold.'
  },
  {
    id: 'mailbox_age',
    group: 'Domain, DNS & Mailbox Status',
    question: 'Is the Email Box more than 4 hours old, and is it in an active state (not expired)?',
    detail: 'Newly created mailboxes can take up to 4 hours to provision; verify license is active.'
  },
  {
    id: 'bounceback_check',
    group: 'Bouncebacks & Webmail vs. Client Isolation',
    question: 'Are they receiving a bounceback? What does it say?',
    detail: 'Check exact SMTP error code / bounce text returned to senders.'
  },
  {
    id: 'bounceback_copy',
    group: 'Bouncebacks & Webmail vs. Client Isolation',
    question: 'Ask for a copy of the bounceback.',
    detail: 'Obtain full bounceback message/headers for troubleshooting or escalation.'
  },
  {
    id: 'test_email',
    group: 'Bouncebacks & Webmail vs. Client Isolation',
    question: 'Send a test email to see if webmail is working fine.',
    detail: 'Isolates whether the mailbox can receive mail on the server side.'
  },
  {
    id: 'webmail_vs_client',
    group: 'Bouncebacks & Webmail vs. Client Isolation',
    question: 'Are they using webmail or an email client?',
    detail: 'Identify Outlook, Apple Mail, Thunderbird, mobile app vs. browser webmail.'
  },
  {
    id: 'client_only',
    group: 'Bouncebacks & Webmail vs. Client Isolation',
    question: 'Does the email client only have the issue?',
    detail: 'If mail arrives in webmail fine, troubleshoot local client IMAP/POP/SSL settings.'
  },
  {
    id: 'platform_check',
    group: 'Platform Lookup (CMC / CSFE / PCP)',
    question: 'Check the email platform: OXCloud → CMC | Roundcube / Standard Email → CSFE | OX → PCP',
    detail: 'If OXCloud check CMC for more details; if Roundcube or Standard Email check CSFE; if OX check the PCP.'
  },
  {
    id: 'webmail_quota',
    group: 'Quota, Filters, Forwarding, POP & Latency',
    question: 'Is the Customer over their webmail quota?',
    detail: 'Full mailboxes reject incoming messages until storage is cleared or upgraded.'
  },
  {
    id: 'custom_filters',
    group: 'Quota, Filters, Forwarding, POP & Latency',
    question: 'Does the Customer have custom filters on webmail or mail client set up to delete emails?',
    detail: 'Inspect webmail sieve/filter rules and local mail client rules.'
  },
  {
    id: 'forwarding_nocopy',
    group: 'Quota, Filters, Forwarding, POP & Latency',
    question: 'Is forwarding configured in webmail that is set to NOT leave a copy?',
    detail: 'Messages forward away immediately without staying in the webmail Inbox.'
  },
  {
    id: 'pop_disappear',
    group: 'Quota, Filters, Forwarding, POP & Latency',
    question: 'Do emails come into the Inbox and then immediately disappear?',
    detail: 'This is indicative of a POP Client configured to not leave a copy on the server.'
  },
  {
    id: 'delivery_latency',
    group: 'Quota, Filters, Forwarding, POP & Latency',
    question: 'Is there delivery latency?',
    detail: 'Check queued delays or temporary graylisting/throttling.'
  },
  {
    id: 'escalation_voc',
    group: 'Escalation & VOC Rule',
    question: 'If all has been checked and webmail is still not receiving email, proceed with escalation — UNLESS there is an ongoing VOC.',
    detail: 'Always check for an ongoing VOC first and follow the active VOC advice being told.'
  }
];

const SYNTAX_EXAMPLES = [
  {
    protocol: 'SPF (Sender Policy Framework)',
    recordType: 'TXT',
    host: '@ (Root Domain)',
    example: 'v=spf1 include:_spf.google.com include:spf.protection.outlook.com ~all',
    notes:
      'ONLY ONE v=spf1 TXT record is allowed per domain and max 10 DNS lookups. Use ~all (soft fail) while testing or -all (hard fail) once all senders are verified. Never use +all.'
  },
  {
    protocol: 'DKIM (Google Workspace / cPanel / Standard TXT)',
    recordType: 'TXT',
    host: 'google._domainkey  (or default._domainkey)',
    example: 'v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA...',
    notes:
      'Copy the exact key string from your email provider. Never manually invent p= public keys. Avoid repeating .yourdomain.com in the Host field if the DNS editor auto-appends it.'
  },
  {
    protocol: 'DKIM (Microsoft 365 CNAME Pair)',
    recordType: 'CNAME (x2)',
    host: 'selector1._domainkey  &  selector2._domainkey',
    example: 'selector1-yourdomain-com._domainkey.yourtenant.onmicrosoft.com',
    notes:
      'Microsoft 365 requires two CNAME records (selector1 & selector2). After DNS propagates, you MUST click "Enable" DKIM signatures inside Microsoft Defender / Exchange.'
  },
  {
    protocol: 'DMARC — Monitoring Starter (Recommended First)',
    recordType: 'TXT',
    host: '_dmarc',
    example: 'v=DMARC1; p=none; rua=mailto:dmarc-reports@yourdomain.com; adkim=r; aspf=r; pct=100',
    notes:
      'p=none monitors mail authentication and sends aggregate XML reports (rua=) without blocking legitimate mail while you verify all sending sources.'
  },
  {
    protocol: 'DMARC — Quarantine / Reject Enforcement',
    recordType: 'TXT',
    host: '_dmarc',
    example: 'v=DMARC1; p=quarantine; rua=mailto:dmarc-reports@yourdomain.com; pct=100',
    notes:
      'Upgrade to p=quarantine (sends failures to Spam/Junk) or p=reject (blocks spoofed mail outright) only after SPF & DKIM pass and align for every legitimate sender.'
  }
];

const PROVIDER_SOURCES = [
  {
    provider: 'Google Workspace (Gmail)',
    spfValue: 'include:_spf.google.com',
    whereToGetDkim: 'Google Admin Console → Apps → Google Workspace → Gmail → Authenticate email → Generate new record (2048-bit RSA). Publish TXT at <selector>._domainkey, then click Start authentication.',
    dmarcTip: 'Create _dmarc TXT record in your DNS Zone Editor after SPF & DKIM pass.'
  },
  {
    provider: 'Microsoft 365 / Exchange Online',
    spfValue: 'include:spf.protection.outlook.com',
    whereToGetDkim: 'Microsoft 365 Defender (security.microsoft.com) → Policies & Rules → Threat Policies → Email Authentication Settings → DKIM. Copy selector1 & selector2 CNAME records, publish in DNS, then toggle Enable.',
    dmarcTip: 'Verify both CNAME targets resolve cleanly before setting p=quarantine or p=reject.'
  },
  {
    provider: 'Network Solutions Pro Email / Hosted cPanel',
    spfValue: 'Provided in Account Manager / cPanel → Email Deliverability (e.g. a mx include:...)',
    whereToGetDkim: 'Hosting cPanel → Email Deliverability → Manage Domain (shows Suggested SPF & default._domainkey DKIM TXT values) OR Network Solutions Account Manager DNS/Email settings.',
    dmarcTip: 'Use cPanel Zone Editor or Account Manager Advanced DNS Records to add _dmarc TXT.'
  },
  {
    provider: '3rd-Party Senders (Mailchimp, Constant Contact, CRM, Shopify)',
    spfValue: 'Merge platform include: (if required) into your ONE existing v=spf1 TXT record',
    whereToGetDkim: 'Go to the 3rd-party app’s Settings → Domains / Sender Authentication wizard to generate custom CNAME/TXT DKIM keys (prevents DMARC alignment failures).',
    dmarcTip: 'Most strict DMARC failures happen because a customer forgot to authenticate their CRM, invoice, or newsletter tool!'
  }
];

export const EmailAuthPlaybook: React.FC<EmailAuthPlaybookProps> = ({
  onShowToast,
  searchQuery = ''
}) => {
  const [subTab, setSubTab] = useState<AuthSubTab>('foundations');
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  const toggleChecklistItem = (id: string) => {
    setCheckedItems(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const resetChecklist = () => {
    setCheckedItems({});
    onShowToast?.('Receiving Issues Email Checklist reset');
  };

  const copyChecklistSummary = () => {
    const lines = RECEIVING_EMAIL_CHECKLIST.map(
      item => `[${checkedItems[item.id] ? 'x' : ' '}] ${item.question}`
    );
    navigator.clipboard.writeText(
      `Receiving Issues EMAIL Checklist (${Object.values(checkedItems).filter(Boolean).length}/${RECEIVING_EMAIL_CHECKLIST.length} checked):\n${lines.join('\n')}`
    );
    onShowToast?.('Receiving Issues Email Checklist copied to clipboard');
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    onShowToast?.(`${label} copied to clipboard`);
  };

  const q = searchQuery.trim().toLowerCase();
  const isSearching = q.length > 0;
  const tokens = q.split(/\s+/).filter(Boolean);
  const matchesTokens = (text: string) => tokens.every(t => text.toLowerCase().includes(t));

  const foundationsKeywords =
    'spf sender policy framework dkim domainkeys identified mail dmarc domain-based message authentication reporting conformance email deliverability spam spoofing phishing security alignment from return-path inbox placement';
  const sourcesKeywords =
    'where to generate obtain dmarc dkim spf google workspace admin console authenticate email microsoft 365 defender selector1 selector2 cpanel email deliverability network solutions mailchimp constant contact shopify sendgrid crm zone editor';
  const syntaxKeywords =
    'record formatting syntax txt cname v=spf1 ~all -all +all 10 dns lookups _domainkey v=dkim1 v=dmarc1 p=none p=quarantine p=reject rua= adkim aspf pct=100';
  const troubleshootKeywords =
    'troubleshooting email authentication permerror too many dns lookups multiple spf records authoritative nameservers whois cloudflare wix double domain suffix propagation ttl gmail show original softfail bounce 550';
  const receivingKeywords =
    'receiving issues email checklist dns entered provisioning recently changed suspended domain active email box 4 hours expired bounceback copy test email webmail email client platform oxcloud cmc roundcube standard email csfe ox pcp quota custom filters delete forwarding leave a copy disappear pop client delivery latency escalation ongoing voc advise';

  const matchesFoundations = !isSearching || matchesTokens(foundationsKeywords);
  const matchesSources =
    !isSearching ||
    matchesTokens(sourcesKeywords) ||
    PROVIDER_SOURCES.some(p =>
      matchesTokens(`${p.provider} ${p.spfValue} ${p.whereToGetDkim} ${p.dmarcTip}`)
    );
  const matchingSyntax = SYNTAX_EXAMPLES.filter(
    ex =>
      !isSearching ||
      matchesTokens(`${ex.protocol} ${ex.recordType} ${ex.host} ${ex.example} ${ex.notes}`)
  );
  const matchesSyntax = !isSearching || matchingSyntax.length > 0 || matchesTokens(syntaxKeywords);
  const matchesTroubleshoot = !isSearching || matchesTokens(troubleshootKeywords);
  const matchingChecklistItems = RECEIVING_EMAIL_CHECKLIST.filter(
    item =>
      !isSearching || matchesTokens(`${item.group} ${item.question} ${item.detail || ''}`)
  );
  const matchesReceiving =
    !isSearching || matchingChecklistItems.length > 0 || matchesTokens(receivingKeywords);

  if (
    isSearching &&
    !matchesFoundations &&
    !matchesSources &&
    !matchesSyntax &&
    !matchesTroubleshoot &&
    !matchesReceiving
  ) {
    return null;
  }

  return (
    <div className="space-y-4">
      {/* Header Banner (hidden while global search is active) */}
      {!isSearching && (
        <div className="bg-gradient-to-r from-emerald-950/60 via-slate-800/90 to-slate-800/90 border border-emerald-500/30 rounded-xl p-5 shadow-lg space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div>
              <div className="flex items-center gap-2.5 mb-1.5">
                <MailCheck className="w-5 h-5 text-emerald-400" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 bg-emerald-500/15 px-2.5 py-0.5 rounded border border-emerald-500/30">
                  Email Authentication &amp; Deliverability Playbook
                </span>
              </div>
              <h3 className="font-bold text-white text-base">
                SPF, DKIM &amp; DMARC: Definitions, Sources, DNS Syntax &amp; Troubleshooting
              </h3>
              <p className="text-xs text-slate-300 mt-1 max-w-3xl leading-relaxed">
                Foundational guide covering what <strong className="text-white">SPF</strong>, <strong className="text-white">DKIM</strong>, and <strong className="text-white">DMARC</strong> mean, how they boost inbox placement and block spoofing, where customers obtain valid records, exact DNS formatting rules, and how to fix authentication bounces.
              </p>
            </div>
          </div>

          {/* Sub-Navigation Pills */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-700/70">
            <button
              type="button"
              onClick={() => setSubTab('foundations')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border ${
                subTab === 'foundations'
                  ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40'
                  : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border-slate-700'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>1. Definitions &amp; Impact</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('sources')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border ${
                subTab === 'sources'
                  ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40'
                  : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border-slate-700'
              }`}
            >
              <Server className="w-3.5 h-3.5" />
              <span>2. Where to Generate / Obtain Records</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('syntax')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border ${
                subTab === 'syntax'
                  ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40'
                  : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border-slate-700'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>3. Proper Formatting &amp; Syntax</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('troubleshoot')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border whitespace-nowrap shrink-0 ${
                subTab === 'troubleshoot'
                  ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40'
                  : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border-slate-700'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>4. Troubleshooting Auth Issues</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('receiving_checklist')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border whitespace-nowrap shrink-0 ${
                subTab === 'receiving_checklist'
                  ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40'
                  : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border-slate-700'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>5. Receiving Issues EMAIL Checklist</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 1: FOUNDATIONAL DEFINITIONS & DELIVERABILITY/SECURITY IMPACT */}
      {(isSearching ? matchesFoundations : subTab === 'foundations') && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* SPF */}
            <div className="bg-slate-800/80 border border-sky-500/30 rounded-xl p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">
                  SPF • TXT Record
                </span>
                <span className="text-[11px] font-mono text-slate-400">Host: @</span>
              </div>
              <h4 className="font-bold text-white text-sm">SPF (Sender Policy Framework)</h4>
              <p className="text-xs text-slate-200 leading-relaxed">
                <strong>Meaning:</strong> A public DNS <code className="text-sky-300">TXT</code> record that acts as an authorized guest list—specifying exactly which mail servers and IP addresses are permitted to send emails on behalf of your domain.
              </p>
              <p className="text-xs text-slate-400 leading-relaxed">
                <strong>Role:</strong> Receiving mail servers check the connecting server&apos;s IP against your SPF list to verify the Return-Path sender isn&apos;t forged.
              </p>
            </div>

            {/* DKIM */}
            <div className="bg-slate-800/80 border border-indigo-500/30 rounded-xl p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                  DKIM • TXT / CNAME
                </span>
                <span className="text-[11px] font-mono text-slate-400">selector._domainkey</span>
              </div>
              <h4 className="font-bold text-white text-sm">DKIM (DomainKeys Identified Mail)</h4>
              <p className="text-xs text-slate-200 leading-relaxed">
                <strong>Meaning:</strong> A cryptographic tamper-evident wax seal. Outgoing emails are digitally signed with a private key on your mail server; receiving servers verify that signature using your public key published in DNS.
              </p>
              <p className="text-xs text-slate-400 leading-relaxed">
                <strong>Role:</strong> Proves the email genuinely came from your domain and its headers/body were not altered in transit—even across mail forwarding.
              </p>
            </div>

            {/* DMARC */}
            <div className="bg-slate-800/80 border border-emerald-500/30 rounded-xl p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  DMARC • TXT Policy
                </span>
                <span className="text-[11px] font-mono text-slate-400">Host: _dmarc</span>
              </div>
              <h4 className="font-bold text-white text-sm">
                DMARC (Domain-based Message Authentication, Reporting &amp; Conformance)
              </h4>
              <p className="text-xs text-slate-200 leading-relaxed">
                <strong>Meaning:</strong> The security rulebook sitting on top of SPF &amp; DKIM. It requires <strong>identifier alignment</strong> (the visible <code className="text-emerald-300">From:</code> domain must match SPF or DKIM) and tells receivers what to do on failure (<code className="text-white">none</code>, <code className="text-amber-300">quarantine</code>, <code className="text-rose-300">reject</code>).
              </p>
              <p className="text-xs text-slate-400 leading-relaxed">
                <strong>Role:</strong> Sends diagnostic visibility reports (<code className="text-emerald-300">rua=</code>) back to the domain owner so unauthorized senders are caught.
              </p>
            </div>
          </div>

          {/* Impact on Email Deliverability & Security */}
          <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="font-bold text-white text-sm flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>How Authentication Impacts Email Deliverability</span>
              </h4>
              <ul className="list-disc list-inside text-xs text-slate-200 space-y-1.5 leading-relaxed">
                <li>
                  <strong>Inbox Placement vs. Spam Folder:</strong> Gmail, Yahoo, and Microsoft 365 actively downgrade or reject unauthenticated mail—passing SPF + DKIM + DMARC signals domain legitimacy and keeps messages out of Junk/Spam.
                </li>
                <li>
                  <strong>Bulk &amp; Transactional Sender Compliance:</strong> Major mailbox providers mandate SPF + DKIM (and DMARC for higher-volume senders) to prevent <code className="text-rose-300">550 5.7.26</code> bounces.
                </li>
                <li>
                  <strong>Consistent Domain Reputation:</strong> Protects sender score across invoices, password resets, and customer replies even when using multiple approved platforms.
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-white text-sm flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-400" />
                <span>How Authentication Impacts Brand Security</span>
              </h4>
              <ul className="list-disc list-inside text-xs text-slate-200 space-y-1.5 leading-relaxed">
                <li>
                  <strong>Blocks Domain Spoofing &amp; Phishing:</strong> Prevents attackers from forging <code className="text-amber-300">@yourdomain.com</code> to trick customers or employees (e.g., fake invoice or CEO wire-fraud scams).
                </li>
                <li>
                  <strong>Prevents Blacklisting Collateral Damage:</strong> Without DMARC enforcement, spammers abusing your domain name can tank your domain&apos;s reputation and cause your real emails to fail.
                </li>
                <li>
                  <strong>Audit Visibility (<code className="text-sky-300">rua=</code> Reports):</strong> Shows every server IP attempting to send as your domain before moving from <code className="text-white">p=none</code> to <code className="text-rose-300">p=reject</code>.
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: WHERE TO GENERATE AND OBTAIN SPF / DKIM / DMARC */}
      {(isSearching ? matchesSources : subTab === 'sources') && (
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <Server className="w-4 h-4 text-sky-400" />
              <span>Where to Generate &amp; Obtain SPF, DKIM, and DMARC Records</span>
            </h4>
            <span className="text-[11px] text-amber-300 font-semibold">
              Rule: DKIM keys MUST come from the sending email provider—never invent them manually.
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-700 text-slate-400 uppercase text-[10px] tracking-wider">
                  <th className="py-2 pr-3 font-semibold">Email Provider / Platform</th>
                  <th className="py-2 px-3 font-semibold">SPF Mechanism</th>
                  <th className="py-2 px-3 font-semibold">Where to Generate / Obtain DKIM</th>
                  <th className="py-2 pl-3 font-semibold">DMARC Setup Location</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/60">
                {PROVIDER_SOURCES.filter(
                  row =>
                    !isSearching ||
                    matchesTokens(`${row.provider} ${row.spfValue} ${row.whereToGetDkim} ${row.dmarcTip}`)
                ).map(row => (
                  <tr key={row.provider} className="hover:bg-slate-750/40">
                    <td className="py-2.5 pr-3 font-bold text-white whitespace-nowrap">{row.provider}</td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-sky-300">{row.spfValue}</td>
                    <td className="py-2.5 px-3 text-slate-200 leading-relaxed">{row.whereToGetDkim}</td>
                    <td className="py-2.5 pl-3 text-slate-300 leading-relaxed">{row.dmarcTip}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: PROPER RECORD FORMATTING & SYNTAX */}
      {(isSearching ? matchesSyntax : subTab === 'syntax') && (
        <div className="space-y-4">
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 text-xs text-amber-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <span>
              <strong>Critical DNS Syntax Rules:</strong> Publish <strong>ONE</strong> <code className="text-white">v=spf1</code> record and <strong>ONE</strong> <code className="text-white">_dmarc</code> record per domain. Never double-type <code className="text-white">.yourdomain.com</code> into Host fields if your DNS zone editor automatically appends the root domain.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {matchingSyntax.map((item, idx) => (
              <div key={idx} className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      Type: {item.recordType} &bull; Host: {item.host}
                    </div>
                    <h4 className="font-bold text-white text-sm mt-0.5">{item.protocol}</h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(item.example, item.protocol)}
                    className="shrink-0 flex items-center gap-1 bg-slate-900 hover:bg-slate-700 text-sky-300 border border-slate-600 px-2.5 py-1 rounded text-[11px] font-semibold transition-colors"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy Syntax</span>
                  </button>
                </div>

                <div className="bg-slate-950/90 border border-slate-700 rounded-lg p-2.5 font-mono text-[11px] text-sky-300 break-all">
                  {item.example}
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">{item.notes}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: BASIC TROUBLESHOOTING PROCEDURES */}
      {(isSearching ? matchesTroubleshoot : subTab === 'troubleshoot') && (
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Wrench className="w-4 h-4 text-amber-400" />
            <h4 className="font-bold text-white text-sm">
              Step-by-Step Troubleshooting Procedures for Email Authentication Issues
            </h4>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            <div className="bg-slate-900/70 border border-slate-700 rounded-lg p-3.5 space-y-1.5">
              <div className="font-bold text-sky-300">1. Verify Authoritative Nameservers First</div>
              <p className="text-slate-300 leading-relaxed">
                Check WHOIS / NS records. If nameservers point externally (e.g., Cloudflare, Wix, Shopify, GoDaddy), DNS edits inside Network Solutions will NOT take effect—customer must add SPF/DKIM/DMARC at their active DNS host.
              </p>
            </div>

            <div className="bg-slate-900/70 border border-rose-500/30 rounded-lg p-3.5 space-y-1.5">
              <div className="font-bold text-rose-300">2. Fix Multiple SPF / 10-Lookup PermError</div>
              <p className="text-slate-300 leading-relaxed">
                Two separate <code className="text-white">v=spf1</code> TXT records invalidate SPF completely. Merge all <code className="text-white">include:</code> and <code className="text-white">ip4:</code> senders into <strong>one single TXT record</strong> and trim unused includes so total DNS lookups stay &le; 10.
              </p>
            </div>

            <div className="bg-slate-900/70 border border-indigo-500/30 rounded-lg p-3.5 space-y-1.5">
              <div className="font-bold text-indigo-300">3. Fix DKIM Double-Domain &amp; Enable Toggle</div>
              <p className="text-slate-300 leading-relaxed">
                Confirm Host is <code className="text-white">selector._domainkey</code> (not <code className="text-white">selector._domainkey.domain.com.domain.com</code>). Once published, ensure DKIM signing is actually turned <strong>ON</strong> in Google/M365/cPanel.
              </p>
            </div>

            <div className="bg-slate-900/70 border border-amber-500/30 rounded-lg p-3.5 space-y-1.5">
              <div className="font-bold text-amber-300">4. Resolve Strict DMARC Blocking Apps</div>
              <p className="text-slate-300 leading-relaxed">
                If CRM/invoice/website form emails bounce after setting <code className="text-white">p=reject</code>, either add that sender&apos;s SPF + aligned DKIM, or temporarily step <code className="text-white">_dmarc</code> back to <code className="text-white">p=none</code> while authenticating.
              </p>
            </div>

            <div className="bg-slate-900/70 border border-emerald-500/30 rounded-lg p-3.5 space-y-1.5">
              <div className="font-bold text-emerald-300">5. Check TTL Propagation &amp; Mail Headers</div>
              <p className="text-slate-300 leading-relaxed">
                Allow standard DNS propagation (15–60 min up to 24–48 hrs depending on TTL). Verify live DNS lookup &amp; send a test email to Gmail (&ldquo;Show Original&rdquo;) confirming <strong>SPF: PASS</strong>, <strong>DKIM: PASS</strong>, and <strong>DMARC: PASS</strong>.
              </p>
            </div>

            <div className="bg-slate-900/70 border border-slate-700 rounded-lg p-3.5 space-y-1.5">
              <div className="font-bold text-amber-200 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                <span>6. When to Escalate</span>
              </div>
              <p className="text-slate-300 leading-relaxed">
                If all DNS records resolve correctly, propagation has completed, and the provider console still fails verification or rejects mail, document DNS screenshots + bounce headers and escalate per SOS DEAM/WSH scope.
              </p>
            </div>
          </div>
        </div>
      )}
      {/* TAB 5: RECEIVING ISSUES EMAIL CHECKLIST */}
      {(isSearching ? matchesReceiving : subTab === 'receiving_checklist') && (
        <div className="bg-slate-800/80 border border-emerald-500/30 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-700/70">
            <div>
              <h4 className="font-bold text-white text-sm flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-emerald-400" />
                <span>Receiving Issues EMAIL Checklist</span>
              </h4>
              <p className="text-xs text-slate-400 mt-0.5">
                Interactive live-call verification checklist &middot;{' '}
                <span className="font-mono tabular-nums text-emerald-300 font-semibold">
                  {Object.values(checkedItems).filter(Boolean).length} / {RECEIVING_EMAIL_CHECKLIST.length}
                </span>{' '}
                verified
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={copyChecklistSummary}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 border border-emerald-500/35 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Call Notes</span>
              </button>
              <button
                type="button"
                onClick={resetChecklist}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-700 text-slate-300 border border-slate-600 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Platform Lookup Quick Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="bg-slate-900/70 border border-sky-500/30 rounded-lg p-3">
              <div className="font-bold text-sky-300">If OXCloud</div>
              <div className="text-slate-200 mt-0.5">Check <strong>CMC</strong> for more details</div>
            </div>
            <div className="bg-slate-900/70 border border-emerald-500/30 rounded-lg p-3">
              <div className="font-bold text-emerald-300">If Roundcube or Standard Email</div>
              <div className="text-slate-200 mt-0.5">Check <strong>CSFE</strong></div>
            </div>
            <div className="bg-slate-900/70 border border-violet-500/30 rounded-lg p-3">
              <div className="font-bold text-violet-300">If OX</div>
              <div className="text-slate-200 mt-0.5">Check the <strong>PCP</strong></div>
            </div>
          </div>

          {/* Interactive Checklist Items */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {matchingChecklistItems.map((item, idx) => {
              const isChecked = !!checkedItems[item.id];
              const isVocRule = item.id === 'escalation_voc';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleChecklistItem(item.id)}
                  className={`text-left p-3 rounded-lg border transition-colors flex items-start gap-2.5 ${
                    isVocRule
                      ? isChecked
                        ? 'md:col-span-2 bg-emerald-950/35 border-emerald-500/50'
                        : 'md:col-span-2 bg-amber-950/30 border-amber-500/35 hover:border-amber-400/60'
                      : isChecked
                      ? 'bg-emerald-950/30 border-emerald-500/40'
                      : 'bg-slate-900/60 border-slate-700/80 hover:border-slate-500'
                  }`}
                >
                  {isChecked ? (
                    <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-0.5">
                    <div className="text-[11px] text-slate-400">
                      <span className="font-mono tabular-nums text-slate-500 mr-1.5">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      {item.group}
                    </div>
                    <div
                      className={`text-xs font-semibold leading-snug ${
                        isChecked ? 'text-emerald-200 line-through' : 'text-white'
                      }`}
                    >
                      {item.question}
                    </div>
                    {item.detail && (
                      <div className="text-[11px] text-slate-300 leading-relaxed">{item.detail}</div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
