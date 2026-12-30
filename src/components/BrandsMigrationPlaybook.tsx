import React, { useState } from 'react';
import {
  Globe,
  AlertTriangle,
  ShieldCheck,
  CalendarClock,
  GitMerge,
  Layers,
  Search,
  CheckCircle2,
  Building2,
  KeyRound,
  DollarSign,
  Users
} from 'lucide-react';

interface BrandsMigrationPlaybookProps {
  searchQuery?: string;
}

interface BrandEntry {
  brand: string;
  status: string;
  statusTone: 'umbrella' | 'migrating' | 'partnered' | 'scheduled';
  summary: string;
  systemCue: string;
}

const CONSOLIDATED_BRANDS: BrandEntry[] = [
  {
    brand: 'Network Solutions',
    status: 'Primary Umbrella Brand',
    statusTone: 'umbrella',
    summary: 'Target consolidated platform & branding in CSR-Tools; login portal at networksolutions.com.',
    systemCue: 'Brand: Network Solutions (Netsol tenant in CSR-Tools)'
  },
  {
    brand: 'Web.com',
    status: 'Transitioning (2025)',
    statusTone: 'migrating',
    summary: 'Officially transitioning to Network Solutions starting in 2025 with no changes to existing products, pricing, or billing cycles.',
    systemCue: 'PEGA: Migrated From Web.com + Old Customer ID | CSRT: MIGRATED ACCOUNT banner'
  },
  {
    brand: 'Register.com',
    status: 'Becoming Network Solutions',
    statusTone: 'migrating',
    summary: 'Consolidating under Network Solutions to broaden offerings while keeping existing non-monthly 75d/30d renewal timing.',
    systemCue: 'Migrated From: Register.com flag in PEGA & CSR-Tools'
  },
  {
    brand: 'Domain.com',
    status: 'Becoming Network Solutions',
    statusTone: 'migrating',
    summary: 'Consolidating under Network Solutions to broaden products & services while keeping existing 45d/15d renewal timing.',
    systemCue: 'Migrated From: Domain.com flag in PEGA & CSR-Tools'
  },
  {
    brand: 'MyDomain',
    status: 'Partnered & Migrated',
    statusTone: 'partnered',
    summary: 'Now partnered with Network Solutions; migrated while maintaining legacy product support with zero changes.',
    systemCue: 'Migrated From flag; eligible accounts show Platinum flag in CSR-Tools'
  },
  {
    brand: 'Dotster',
    status: 'Partnered & Migrated',
    statusTone: 'partnered',
    summary: 'Now partnered with Network Solutions; migrated while maintaining legacy product support with zero changes.',
    systemCue: 'Migrated From flag; eligible accounts show Platinum flag in CSR-Tools'
  },
  {
    brand: 'British Telecom (BT) Domains',
    status: 'Scheduled Jan 8, 2026',
    statusTone: 'scheduled',
    summary: 'Migrating to Network Solutions retail accounts on Jan 8, 2026. Renewals on/after Feb 8, 2026 must be done via Network Solutions.',
    systemCue: 'Before Jan 8, 2026: direct caller back to BT support (chat or phone)'
  }
];

const RENEWAL_CYCLES = [
  {
    segment: 'New Customers (Post-Consolidation)',
    brandScope: 'All New Accounts (follows Web.com cycle)',
    firstNotice: '50 Days',
    prebill: '20 Days',
    monthly: 'First attempt on due date'
  },
  {
    segment: 'Existing Customers',
    brandScope: 'Web.com',
    firstNotice: '50 Days',
    prebill: '20 Days',
    monthly: 'First attempt on due date'
  },
  {
    segment: 'Existing Customers',
    brandScope: 'Network Solutions',
    firstNotice: '105 Days',
    prebill: '60 Days',
    monthly: 'First attempt on due date'
  },
  {
    segment: 'Existing Customers',
    brandScope: 'Register.com',
    firstNotice: '75 Days',
    prebill: '30 Days',
    monthly: 'First attempt on due date'
  },
  {
    segment: 'Existing Customers',
    brandScope: 'Domain.com',
    firstNotice: '45 Days',
    prebill: '15 Days',
    monthly: 'First attempt on due date'
  }
];

const CONSOLIDATION_FAQS = [
  {
    q: 'How do customers log in after migration?',
    a: 'Customers log in at networksolutions.com using their current login credentials. If a User ID changed due to duplicate IDs across brands, they are notified via email.'
  },
  {
    q: 'Were all account contacts (Primary, Tech, Admin) notified?',
    a: 'No. Consolidation communication was sent ONLY to the Primary Contact on the account.'
  },
  {
    q: 'Can customers merge accounts or User IDs immediately?',
    a: 'Customers can merge accounts post-consolidation, but cannot merge User IDs directly following consolidation (fast follow). When merging accounts, the RECEIVING account maintains its renewal schedule (e.g., new Account B merged into pre-consolidation Account A follows Account A’s existing renewal cycle).'
  },
  {
    q: 'Do products, pricing, coupons, or billing cycles change?',
    a: 'No products are discontinued and pricing/billing cycles for existing products stay unchanged (no service interruption). New purchases/new customers follow Web.com billing cycles. Coupons post-consolidation are Network Solutions branded.'
  },
  {
    q: 'Do domain registrar details, WHOIS, or DLR change?',
    a: 'No changes are made to existing registrar details or WHOIS contacts. Network Solutions customers can set registrant details different from the account holder. Legacy Web customers with DLR (Domain Level Registrant) retain individual contact editing; existing Netsol customers do not gain DLR editing post-consolidation; new Netsol accounts post-consolidation can edit domain-level registrant details.'
  },
  {
    q: 'What are the Domain Redemption fees?',
    a: 'CSR-Tools redemption fee is $350. Hermes redemption fee is $299 ($199 if available—requires leadership approval).'
  },
  {
    q: 'How are CS support teams & repeat callers handled?',
    a: 'CS teams split into DEAM (Domains/DNS, Email, Account Management), WSH (Websites, SSLs/Security, Hosting), and RETBILL (Billing, Customer Retention, Refunds). Follow SOS tool scope for your team. All agents handle repeat callers—no transfers to a repeats queue.'
  },
  {
    q: 'How do Hermes, Siteplus, MyDomain/Dotster Platinum & Braveheart work?',
    a: 'Hermes customers migrated out of Hermes still see "Web" in account manager (supported by WSH or RETBILL by contact reason). Siteplus now reflects Web.com features (including AI) for all Website Builder customers. Platinum MyDomain/Dotster customers show a "Platinum" flag in CSR-Tools. Braveheart tool remains active via Reseller Relationship links for Tucows and eNom registrars.'
  }
];

export const BrandsMigrationPlaybook: React.FC<BrandsMigrationPlaybookProps> = ({ searchQuery = '' }) => {
  const [faqQuery, setFaqQuery] = useState('');

  const globalQ = searchQuery.trim().toLowerCase();
  const effectiveFaqQ = (faqQuery.trim() || globalQ).toLowerCase();

  const globalTokens = globalQ.split(/\s+/).filter(Boolean);
  const matchesGlobal = (text: string) =>
    globalTokens.length === 0 || globalTokens.every(t => text.toLowerCase().includes(t));

  const faqTokens = effectiveFaqQ.split(/\s+/).filter(Boolean);
  const matchesFaqTokens = (text: string) =>
    faqTokens.length === 0 || faqTokens.every(t => text.toLowerCase().includes(t));

  const matchingBrands = CONSOLIDATED_BRANDS.filter(item =>
    matchesGlobal(`${item.brand} ${item.status} ${item.summary} ${item.systemCue} supported migrated brands consolidation`)
  );

  const showSystemCues =
    !globalQ ||
    matchesGlobal('pega csrtools-jarvis old customer id migrated from csr-tools csrt migrated account platinum flag hermes web') ||
    matchingBrands.length > 0;

  const matchingRenewals = RENEWAL_CYCLES.filter(row =>
    matchesGlobal(`${row.segment} ${row.brandScope} ${row.firstNotice} ${row.prebill} renewal cycle billing notice prebill merge merging account`)
  );

  const showBtAndTeamCard =
    !globalQ ||
    matchesGlobal(
      'british telecom bt domains january 8 february 8 january 31 deam wsh retbill redemption $350 $299 $199 repeat caller'
    );

  const filteredFaqs = CONSOLIDATION_FAQS.filter(item =>
    matchesFaqTokens(`${item.q} ${item.a}`)
  );

  const anySectionMatches =
    matchingBrands.length > 0 ||
    showSystemCues ||
    matchingRenewals.length > 0 ||
    showBtAndTeamCard ||
    filteredFaqs.length > 0;

  if (globalQ && !anySectionMatches) {
    return null;
  }

  const statusBadgeClass = (tone: BrandEntry['statusTone']) => {
    switch (tone) {
      case 'umbrella':
        return 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30';
      case 'migrating':
        return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
      case 'partnered':
        return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
      case 'scheduled':
        return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Banner (hidden during active search for instant answers) */}
      {!globalQ && (
        <div className="bg-gradient-to-r from-indigo-950/70 via-slate-800/90 to-slate-800/90 border border-indigo-500/30 rounded-xl p-5 shadow-lg">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <div className="flex items-center gap-2.5 mb-1.5">
                <Building2 className="w-5 h-5 text-indigo-400" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-300 bg-indigo-500/15 px-2.5 py-0.5 rounded border border-indigo-500/30">
                  Supported &amp; Migrated Brands Reference
                </span>
              </div>
              <h3 className="font-bold text-white text-base">
                Network Solutions Brand Consolidation &amp; Migration Identifier
              </h3>
              <p className="text-xs text-slate-300 mt-1 max-w-3xl leading-relaxed">
                Network Solutions is consolidating <strong className="text-white">Web.com</strong>, <strong className="text-white">Register.com</strong>, <strong className="text-white">Domain.com</strong>, <strong className="text-white">MyDomain</strong>, <strong className="text-white">Dotster</strong>, and <strong className="text-white">British Telecom (BT) Domains</strong> under the Network Solutions umbrella while keeping existing products, billing cycles, and legacy support intact.
              </p>
            </div>
            <div className="shrink-0 bg-slate-900/70 border border-slate-700 rounded-lg p-3 text-xs space-y-1">
              <div className="flex items-center gap-1.5 text-emerald-300 font-semibold">
                <KeyRound className="w-3.5 h-3.5" />
                <span>Post-Migration Customer Login</span>
              </div>
              <p className="text-slate-200 font-mono text-[11px]">networksolutions.com</p>
              <p className="text-[11px] text-slate-400">Use existing credentials (email alert if User ID deduplicated)</p>
            </div>
          </div>
        </div>
      )}

      {/* Supported & Migrated Brands Directory Table */}
      {matchingBrands.length > 0 && (
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-5 shadow-lg">
          <div className="flex items-center gap-2 mb-3">
            <Globe className="w-4 h-4 text-sky-400" />
            <h4 className="font-bold text-white text-sm">Supported Brands &amp; Migration Status</h4>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-700 text-slate-400 uppercase text-[10px] tracking-wider">
                  <th className="py-2 pr-3 font-semibold">Brand</th>
                  <th className="py-2 px-3 font-semibold">Migration Status</th>
                  <th className="py-2 px-3 font-semibold">Consolidation Details</th>
                  <th className="py-2 pl-3 font-semibold">How to Identify in Tools</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/60">
                {matchingBrands.map(item => (
                  <tr key={item.brand} className="hover:bg-slate-750/40">
                    <td className="py-2.5 pr-3 font-bold text-white whitespace-nowrap">{item.brand}</td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded border ${statusBadgeClass(item.statusTone)}`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-300 leading-relaxed">{item.summary}</td>
                    <td className="py-2.5 pl-3 text-slate-200 font-medium">{item.systemCue}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Identifying Migrated Customers in PEGA & CSR-Tools */}
      {showSystemCues && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-white text-sm flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-400" />
                <span>How to Identify in PEGA</span>
              </h4>
              <span className="text-[10px] font-semibold uppercase tracking-wider bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded">
                Account Summary
              </span>
            </div>
            <p className="text-xs text-slate-300">
              Even though <strong className="text-white">Brand</strong> shows <span className="text-sky-300">Network Solutions</span> and CRM shows <span className="text-sky-300">CSRTOOLS-JARVIS</span>, look immediately below <strong className="text-white">Customer ID</strong> for these two migrated fields:
            </p>
            <div className="bg-slate-900/90 border border-slate-700 rounded-lg p-3.5 text-xs space-y-1.5 font-sans">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 pb-1 border-b border-slate-800">
                ACCOUNT SUMMARY
              </div>
              <div className="grid grid-cols-2 gap-y-1 text-slate-300">
                <span className="text-slate-400">CRM</span>
                <span className="text-teal-300 font-medium">CSRTOOLS-JARVIS</span>
                <span className="text-slate-400">Brand</span>
                <span className="text-white font-semibold">Network Solutions</span>
                <span className="text-slate-400">Customer ID</span>
                <span className="text-sky-300 font-mono">e.g. 582151908</span>
              </div>
              <div className="border-2 border-rose-500/80 bg-rose-500/10 rounded p-2 grid grid-cols-2 gap-y-1 mt-1">
                <span className="text-rose-200 font-semibold">Old Customer ID</span>
                <span className="text-white font-bold font-mono">e.g. 6335854</span>
                <span className="text-rose-200 font-semibold">Migrated From</span>
                <span className="text-amber-300 font-bold">Web.com / Register.com / Domain.com</span>
              </div>
            </div>
          </div>

          <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-white text-sm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span>How to Identify in CSR-Tools (CSRT)</span>
              </h4>
              <span className="text-[10px] font-semibold uppercase tracking-wider bg-amber-500/10 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded">
                Account Details
              </span>
            </div>
            <p className="text-xs text-slate-300">
              Accounts moved to the Netsol tenant display <strong className="text-white">Network Solutions</strong> header branding, paired with a bold red migration alert inside <strong className="text-white">Account Information</strong>:
            </p>
            <div className="bg-slate-900/90 border border-slate-700 rounded-lg p-3.5 space-y-2.5">
              <div className="border-2 border-rose-500/80 bg-rose-500/10 rounded-lg p-3 flex items-start gap-3">
                <AlertTriangle className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
                <div className="text-xs text-rose-300 font-bold leading-snug">
                  MIGRATED ACCOUNT: This customer has been migrated into Network Solutions from Web.com
                </div>
              </div>
              <div className="flex flex-wrap gap-2 text-[11px]">
                <span className="bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 px-2.5 py-1 rounded">
                  <strong>Platinum Flag:</strong> Shown in CSR-Tools for identified Platinum MyDomain &amp; Dotster customers
                </span>
                <span className="bg-slate-800 text-slate-300 border border-slate-700 px-2.5 py-1 rounded">
                  <strong>Hermes Legacy:</strong> Customers migrated out of Hermes still see &ldquo;Web&rdquo; in Account Manager
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Renewal Cycle & Account Merging + BT Domains */}
      {(matchingRenewals.length > 0 || showBtAndTeamCard) && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {matchingRenewals.length > 0 && (
            <div className="lg:col-span-2 bg-slate-800/80 border border-slate-700/80 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h4 className="font-bold text-white text-sm flex items-center gap-2">
                  <CalendarClock className="w-4 h-4 text-sky-400" />
                  <span>Renewal Cycle: Existing vs. New Customers</span>
                </h4>
                <span className="text-[11px] text-slate-400">
                  Existing customers keep original timing even on new purchases under existing accounts
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-700 text-slate-400 uppercase text-[10px] tracking-wider">
                      <th className="py-2 pr-3 font-semibold">Customer Type</th>
                      <th className="py-2 px-3 font-semibold">Brand Scope</th>
                      <th className="py-2 px-3 font-semibold">Non-Monthly First Notice</th>
                      <th className="py-2 px-3 font-semibold">Non-Monthly Prebill</th>
                      <th className="py-2 pl-3 font-semibold">Monthly Plan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700/60">
                    {matchingRenewals.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-750/40">
                        <td className="py-2 pr-3 text-slate-300 font-medium">{row.segment}</td>
                        <td className="py-2 px-3 font-bold text-white">{row.brandScope}</td>
                        <td className="py-2 px-3 text-sky-300 font-semibold">{row.firstNotice}</td>
                        <td className="py-2 px-3 text-emerald-300 font-semibold">{row.prebill}</td>
                        <td className="py-2 pl-3 text-slate-300">{row.monthly}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 text-xs text-amber-200 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-amber-300">
                  <GitMerge className="w-4 h-4" />
                  <span>Merging Accounts Post-Consolidation Rule</span>
                </div>
                <p className="leading-relaxed">
                  Customers can merge accounts post-consolidation, but <strong>cannot merge User IDs immediately</strong> (planned fast follow). When merging accounts with different renewal schedules, disclose clearly: <strong className="text-white">the receiving account maintains its renewal schedule</strong> (e.g., new Account B merges into pre-consolidation Account A &rarr; Account B products follow existing Account A’s cycle).
                </p>
              </div>
            </div>
          )}

          {showBtAndTeamCard && (
            <div className="space-y-4">
              <div className="bg-slate-800/80 border border-amber-500/30 rounded-xl p-5 space-y-2.5">
                <h4 className="font-bold text-white text-sm flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-400" />
                  <span>British Telecom (BT) Domains</span>
                </h4>
                <ul className="text-xs text-slate-200 space-y-2 list-disc list-inside leading-relaxed">
                  <li>
                    <strong>Migration Date:</strong> <span className="text-amber-300 font-semibold">January 8, 2026</span> to Network Solutions retail accounts.
                  </li>
                  <li>
                    <strong>Self-Renewal Cutoff:</strong> Domains renewing on/after <span className="text-rose-300 font-semibold">February 8, 2026</span> must be renewed via Network Solutions or the domain will be lost.
                  </li>
                  <li>
                    <strong>Pre-Migration Support:</strong> Before Jan 8, direct contacting BT customers back to <strong>BT support</strong> (chat or phone).
                  </li>
                  <li>
                    <strong>Promo Offer:</strong> Exclusive limited-time discount on website services available through <strong>January 31, 2026</strong>.
                  </li>
                </ul>
              </div>

              <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-5 space-y-2.5">
                <h4 className="font-bold text-white text-sm flex items-center gap-2">
                  <Users className="w-4 h-4 text-indigo-400" />
                  <span>Team Split &amp; Redemption Fees</span>
                </h4>
                <div className="text-xs space-y-1.5 text-slate-300">
                  <div><strong className="text-sky-300">DEAM:</strong> Domains/DNS, Email, Account Manager/Management</div>
                  <div><strong className="text-emerald-300">WSH:</strong> Websites, SSLs/Security, Hosting</div>
                  <div><strong className="text-amber-300">RETBILL:</strong> Billing, Customer Retention, Refunds</div>
                </div>
                <div className="pt-2 border-t border-slate-700/70 flex items-center justify-between text-xs">
                  <span className="text-slate-400 flex items-center gap-1">
                    <DollarSign className="w-3.5 h-3.5 text-rose-400" /> Domain Redemption:
                  </span>
                  <span className="text-white font-semibold">CSRT $350 &bull; Hermes $299 ($199 w/ TL)</span>
                </div>
                <div className="text-[11px] text-emerald-300 flex items-center gap-1.5 pt-1">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Repeat callers handled by ALL agents (no repeats queue transfer).</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Searchable Consolidation FAQ Quick Reference */}
      {(filteredFaqs.length > 0 || !globalQ) && (
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <h4 className="font-bold text-white text-sm">
              Web.com &rarr; Network Solutions Consolidation FAQ Quick Reference
            </h4>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={faqQuery}
                onChange={e => setFaqQuery(e.target.value)}
                placeholder="Search FAQ (DLR, Hermes, WHOIS...)"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredFaqs.map((faq, idx) => (
              <div key={idx} className="bg-slate-900/60 border border-slate-700/70 rounded-lg p-3 space-y-1">
                <div className="text-xs font-bold text-indigo-300">{faq.q}</div>
                <p className="text-xs text-slate-300 leading-relaxed">{faq.a}</p>
              </div>
            ))}
            {filteredFaqs.length === 0 && (
              <p className="text-xs text-slate-400 col-span-2 py-2">No FAQ entries match &ldquo;{faqQuery || searchQuery}&rdquo;.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
