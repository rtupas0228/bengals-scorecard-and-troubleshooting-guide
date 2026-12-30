import React, { useState } from 'react';
import {
  BRAND_CONSOLIDATION_FAQS,
  BRAND_MIGRATION_ROWS,
  CALL_SCRIPT_GROUPS,
  DNS_RECORD_ENTRIES,
  RENEWAL_CYCLE_ROWS,
  ReferenceTopicId
} from '../../data/bengalsGuidesData';

interface TopicReferenceViewsProps {
  topicId: Exclude<ReferenceTopicId, 'notepad-guide'>;
}

const LAZY_EXPUNGE_STEPS = [
  'Open Cloud Mail in a browser at mail.<domain>.<extension>.',
  'Sign in and complete two-step verification if prompted.',
  'Open the three-dot menu next to Trash.',
  'Select Recover Deleted Items.',
  'Select the messages and click Move Selected Items.',
  'Select an existing folder or create one, then click Move.'
];

const MERGE_DISCLOSURES = [
  'Both organizational and personal accounts can be merged. Confirm that the customer is the Account Holder or Primary Contact for the accounts.',
  'Merging is permanent and puts the domains on a 60-day transfer lock.',
  'The kept account receives all billing information, products, and services. Its renewal schedule applies.',
  'Users associated with the account being merged are deleted. Re-add them to the kept account if they still need access.'
];

const MERGE_STEPS = [
  'Sign in to Account Manager.',
  'Open the user profile in the upper-right corner and choose Accounts & Users.',
  'Select Merge Accounts.',
  'Review the notice that only two accounts can be merged at a time and click Continue.',
  'Select the account to keep and click Continue.',
  'Select the account to merge into the kept account and click Continue.',
  'Review and accept the service agreements.',
  'Click Merge. Billing information, products, and services move to the kept account.'
];

const ExternalLink: React.FC<{ href: string; children: React.ReactNode }> = ({ href, children }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className="text-[#204f9e] underline hover:text-[#173f83] font-medium"
  >
    {children}
  </a>
);

export const TopicReferenceViews: React.FC<TopicReferenceViewsProps> = ({ topicId }) => {
  const [copyStatus, setCopyStatus] = useState('');
  const [copyFallbackText, setCopyFallbackText] = useState('');
  const [faqQuery, setFaqQuery] = useState('');
  const [scriptCategory, setScriptCategory] = useState('');

  const handleCopy = async (value: string, label = 'Copied.') => {
    setCopyFallbackText('');
    try {
      await navigator.clipboard.writeText(value);
      setCopyStatus(label);
    } catch {
      setCopyFallbackText(value);
      setCopyStatus('Text ready below — copy it using your keyboard.');
    }
  };

  const renderCopyFeedback = () => (
    <>
      {copyStatus && (
        <p className="text-sm font-medium text-[#204f9e] mt-3" role="status">
          {copyStatus}
        </p>
      )}
      {copyFallbackText && (
        <textarea
          rows={5}
          readOnly
          value={copyFallbackText}
          aria-label="Copied text fallback"
          className="w-full mt-2 rounded-lg border border-[#d5deeb] bg-[#f8fafd] px-3 py-2.5 text-sm text-[#17243a]"
        />
      )}
    </>
  );

  if (topicId === 'brand-reference') {
    const words = faqQuery.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const filteredFaqs = BRAND_CONSOLIDATION_FAQS.filter(item => {
      if (words.length === 0) return true;
      const combined = `${item.q} ${item.a}`.toLowerCase();
      return words.every(w => combined.includes(w));
    });

    return (
      <div className="space-y-5 text-[15px] text-[#17243a]">
        <div className="bg-[#eef5ff] border border-[#c6dbf7] rounded-[10px] px-4 py-4">
          <h3 className="text-[15px] font-bold mb-1">Builder brands → Chat Support</h3>
          <p className="text-sm">
            If the customer uses <strong>CTCT Builder, SiteBuilder, Sitelio, Sitey, or WebsiteBuilder</strong>, refer them to <strong>Chat Support</strong> for assistance.
          </p>
        </div>

        <p className="text-sm text-[#495d77]">
          Use the brand and migration flags to identify the account in PEGA or CSR-Tools. The statuses and dates below come from the supplied migration reference.
        </p>

        <div className="overflow-x-auto border border-[#d5deeb] rounded-[10px]">
          <table className="w-full min-w-[660px] border-collapse text-sm text-left">
            <thead className="bg-[#edf3fb]">
              <tr>
                <th scope="col" className="py-2.5 px-3 font-bold border-b border-[#d5deeb]">Brand</th>
                <th scope="col" className="py-2.5 px-3 font-bold border-b border-[#d5deeb]">Migration status</th>
                <th scope="col" className="py-2.5 px-3 font-bold border-b border-[#d5deeb]">Consolidation details</th>
                <th scope="col" className="py-2.5 px-3 font-bold border-b border-[#d5deeb]">Tool identifiers or routing</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#d5deeb]">
              {BRAND_MIGRATION_ROWS.map(row => (
                <tr key={row.brand}>
                  <th scope="row" className="py-2.5 px-3 font-bold align-top w-[17%]">{row.brand}</th>
                  <td className="py-2.5 px-3 text-[#204f9e] font-semibold align-top w-[22%]">{row.status}</td>
                  <td className="py-2.5 px-3 align-top">{row.details}</td>
                  <td className="py-2.5 px-3 align-top">{row.routing}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] px-4 py-4">
          <h3 className="text-[15px] font-bold mb-1.5">How to identify migrated accounts in PEGA</h3>
          <p className="text-sm">
            In <strong>Account Summary</strong>, Brand may show <strong>Network Solutions</strong> and CRM may show <strong>CSRTOOLS-JARVIS</strong>. Look immediately below Customer ID for <strong>Old Customer ID</strong> and <strong>Migrated From</strong>. The source brand can be Web.com, Register.com, or Domain.com.
          </p>
        </div>

        <div className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] px-4 py-4">
          <h3 className="text-[15px] font-bold mb-1.5">How to identify migrated accounts in CSR-Tools (CSRT)</h3>
          <ul className="list-disc pl-5 space-y-1 text-sm">
            <li><strong>Netsol tenant:</strong> Look for Network Solutions header branding and the red <strong>MIGRATED ACCOUNT</strong> alert in Account Information. The Web.com alert identifies Web.com as the source brand.</li>
            <li><strong>Platinum flag:</strong> Look for this flag on eligible MyDomain and Dotster accounts.</li>
            <li><strong>Hermes legacy:</strong> Customers migrated out of Hermes may still see “Web” in Account Manager.</li>
          </ul>
        </div>

        <div className="space-y-2">
          <h3 className="text-base font-bold">Renewal cycle for new and existing customers</h3>
          <p className="text-sm text-[#495d77]">Existing customers keep their original timing, including for new purchases under an existing account.</p>
          <div className="overflow-x-auto border border-[#d5deeb] rounded-[10px]">
            <table className="w-full min-w-[640px] border-collapse text-sm text-left tabular-nums">
              <thead className="bg-[#edf3fb]">
                <tr>
                  <th scope="col" className="py-2.5 px-3 font-bold border-b border-[#d5deeb]">Customer type</th>
                  <th scope="col" className="py-2.5 px-3 font-bold border-b border-[#d5deeb]">Brand scope</th>
                  <th scope="col" className="py-2.5 px-3 font-bold border-b border-[#d5deeb]">Non-monthly first notice</th>
                  <th scope="col" className="py-2.5 px-3 font-bold border-b border-[#d5deeb]">Non-monthly prebill</th>
                  <th scope="col" className="py-2.5 px-3 font-bold border-b border-[#d5deeb]">Monthly plan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d5deeb]">
                {RENEWAL_CYCLE_ROWS.map((row, idx) => (
                  <tr key={idx}>
                    <th scope="row" className="py-2.5 px-3 font-bold align-top">{row.type}</th>
                    <td className="py-2.5 px-3 text-[#204f9e] font-semibold align-top">{row.scope}</td>
                    <td className="py-2.5 px-3 align-top">{row.firstNotice}</td>
                    <td className="py-2.5 px-3 align-top">{row.prebill}</td>
                    <td className="py-2.5 px-3 align-top">{row.monthly}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-[#fff5da] border border-[#e6c87a] rounded-[10px] px-4 py-4">
          <h3 className="text-[15px] font-bold mb-1">Merging accounts after consolidation</h3>
          <p className="text-sm">
            Customers can merge accounts. User ID merging was listed as a planned follow-up and was unavailable immediately after consolidation. If the accounts have different renewal schedules, tell the customer that the <strong>receiving account’s schedule applies</strong> to the merged products.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] px-4 py-4">
            <h3 className="text-[15px] font-bold mb-1.5">British Telecom (BT) Domains</h3>
            <ul className="list-disc pl-5 space-y-1 text-sm">
              <li>Migration to Network Solutions retail accounts was scheduled for <strong>January 8, 2026</strong>. Before that date, callers were routed to BT chat or phone support.</li>
              <li>Domains renewing on or after <strong>February 8, 2026</strong> must be renewed through Network Solutions to avoid losing the domain.</li>
              <li>The limited-time website services promotion ran through <strong>January 31, 2026</strong>.</li>
            </ul>
          </div>

          <div className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] px-4 py-4">
            <h3 className="text-[15px] font-bold mb-1.5">Team routing and domain redemption</h3>
            <ul className="list-disc pl-5 space-y-1 text-sm">
              <li><strong>DEAM</strong> handles domains, DNS, email, and Account Manager or account management.</li>
              <li><strong>WSH</strong> handles websites, SSL or security, and hosting.</li>
              <li><strong>RETBILL</strong> handles billing, customer retention, and refunds.</li>
              <li><strong>Domain redemption:</strong> CSRT $350. Hermes $299, or $199 with TL.</li>
              <li>All agents handle repeat callers. Skip the repeats queue transfer.</li>
            </ul>
          </div>
        </div>

        <section aria-labelledby="faq-title" className="pt-2 space-y-3">
          <h3 id="faq-title" className="text-base font-bold">Web.com to Network Solutions consolidation FAQ</h3>
          <div>
            <label htmlFor="faq-search" className="block text-sm font-semibold mb-1">Search FAQ</label>
            <input
              id="faq-search"
              type="search"
              value={faqQuery}
              onChange={e => setFaqQuery(e.target.value)}
              placeholder="DLR, Hermes, WHOIS…"
              className="w-full rounded-lg border border-[#d5deeb] bg-white px-3 py-2.5 text-sm text-[#17243a]"
            />
          </div>
          {filteredFaqs.length === 0 ? (
            <p className="text-sm text-[#495d77]" role="status">No matching questions.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredFaqs.map(item => (
                <div key={item.q} className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
                  <h4 className="text-sm font-bold text-[#17243a] mb-1.5">{item.q}</h4>
                  <p className="text-sm text-[#495d77]">{item.a}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  if (topicId === 'cloud-guide') {
    const commonIssues = [
      {
        title: 'Cannot access Cloud Mail',
        body: 'Clear the browser cache or try another browser or device. Use Forgot Password to send a verification code to the recovery email. If no recovery email is set, the Account Administrator can reset the password in Account Manager. Contact Cloud Mail support via chat if the issue persists.'
      },
      {
        title: 'Messages deleted or missing',
        body: 'Check Trash and all other folders. Business Email users may be eligible for Lazy Expunge up to 14 days after deletion. If the customer did not delete the message and it cannot be found, contact support via chat.'
      },
      {
        title: 'Incoming messages are missing',
        body: 'Check Spam and custom folders or filters for the sender or domain. Add the legitimate sender to the Allowlist and ask them to resend. Check folder filters before escalation.'
      },
      {
        title: 'Email does not forward',
        body: 'Verify the auto-forwarding rule and destination address in Cloud Mail settings.'
      },
      {
        title: 'Webmail is slow or does not load',
        body: 'Clear the browser cache, sign in again, and test in another browser or a private window. Contact support via chat if it persists.'
      },
      {
        title: 'Delivery delay',
        body: 'Check Spam and filtered folders. Open the message, choose More actions → View source, and compare sent and received timestamps. If the delay is excessive, send the header details to support via chat.'
      },
      {
        title: 'POP3 or IMAP connection issue',
        body: 'Use the current Cloud Mail POP/IMAP and email connection troubleshooting articles. Contact chat support if authentication or port issues persist.'
      },
      {
        title: 'Spam filtering is too weak',
        body: 'Mark unwanted messages as Spam, add filter conditions, or block the sender. Eligible Business Email customers can also enable Anti-Phishing Protection.'
      },
      {
        title: 'Legitimate sender is filtered or blocked',
        body: 'Add the sender to the Allowlist, create an Inbox filter, or mark the message as Not Spam. Marking a message Not Spam moves it back to the Inbox and does not add the sender to the Allowlist.'
      }
    ];

    const folderActions = [
      {
        title: 'Clean Up a folder',
        body: 'Messages deleted in a desktop client may remain visible in webmail until logout or cleanup. Sign in to Cloud Mail, select the folder, open Actions next to its name, and choose Clean Up. Confirm the folder has been cleaned up.'
      },
      {
        title: 'Archive a message',
        body: 'Select the message and click Archive on the toolbar. Cloud Mail creates a calendar-year subfolder based on the message’s received date. Archived mail still counts toward the storage quota.'
      },
      {
        title: 'Delete or permanently delete',
        body: 'The toolbar Delete button moves a message to Trash. To remove it from Trash, select it there and use Delete. Permanently deleted messages can only be recovered if eligible for Business Email Lazy Expunge within 14 days.'
      },
      {
        title: 'Restore from Trash',
        body: 'Open Trash, select the message, use Move on the toolbar, and choose a destination folder.'
      }
    ];

    return (
      <div className="space-y-5 text-[15px] text-[#17243a]">
        <p>
          Confirm the customer is on Cloud Mail before using this guide. The webmail address uses the format{' '}
          <code className="bg-[#f1f5fb] px-1.5 py-0.5 rounded text-sm">mail.&lt;domain&gt;.&lt;extension&gt;</code>.
        </p>

        <div className="space-y-2.5">
          <h3 className="text-base font-bold">Common Cloud Mail issues</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {commonIssues.map(item => (
              <details key={item.title} className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
                <summary className="cursor-pointer font-bold text-sm text-[#17243a]">{item.title}</summary>
                <p className="mt-2.5 text-sm text-[#495d77]">{item.body}</p>
              </details>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-base font-bold">Folder actions and deleted mail</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {folderActions.map(item => (
              <details key={item.title} className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
                <summary className="cursor-pointer font-bold text-sm text-[#17243a]">{item.title}</summary>
                <p className="mt-2.5 text-sm text-[#495d77]">{item.body}</p>
              </details>
            ))}
          </div>
        </div>

        <div className="bg-[#fff5da] border border-[#e6c87a] rounded-[10px] px-4 py-4">
          <h3 className="text-[15px] font-bold mb-1">Lazy Expunge eligibility</h3>
          <p className="text-sm">
            Business Email only. Deleted messages and deleted spam can be recovered within 14 days. Email included with a hosting package is ineligible. If a message is absent from Recover Deleted Items, support cannot recover it.
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-base font-bold">Recover with Lazy Expunge</h3>
          <ol className="list-decimal pl-5 space-y-1.5 text-sm">
            {LAZY_EXPUNGE_STEPS.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ol>
          <button
            type="button"
            onClick={() => handleCopy(LAZY_EXPUNGE_STEPS.map((s, i) => `${i + 1}. ${s}`).join('\n'), 'Customer steps copied.')}
            className="px-4 py-2 text-sm font-semibold bg-white border border-[#d5deeb] rounded-lg text-[#17243a] hover:bg-[#ebf2fd] transition-colors cursor-pointer"
          >
            Copy customer steps
          </button>
          {renderCopyFeedback()}
        </div>
      </div>
    );
  }

  if (topicId === 'dns-guide') {
    return (
      <div className="space-y-5 text-[15px] text-[#17243a]">
        <div className="space-y-2">
          <h3 className="text-base font-bold">How DNS and authoritative nameservers work</h3>
          <p className="text-sm text-[#495d77]">
            When a visitor enters a domain, a DNS resolver looks up the records served by the domain’s authoritative nameservers. The browser then connects to the address returned for the site. Advanced DNS records let agents point services separately, change hosting IPs, route mail, and manage certificate and email authentication policies.
          </p>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-base font-bold">Eight Advanced DNS entries</h3>
          <p className="text-sm text-[#495d77]">These values illustrate record format. Use the actual values provided for the customer’s service.</p>
          <div className="overflow-x-auto border border-[#d5deeb] rounded-[10px]">
            <table className="w-full min-w-[660px] border-collapse text-sm text-left">
              <thead className="bg-[#edf3fb]">
                <tr>
                  <th scope="col" className="py-2.5 px-3 font-bold border-b border-[#d5deeb]">Entry</th>
                  <th scope="col" className="py-2.5 px-3 font-bold border-b border-[#d5deeb]">Full name</th>
                  <th scope="col" className="py-2.5 px-3 font-bold border-b border-[#d5deeb]">Purpose</th>
                  <th scope="col" className="py-2.5 px-3 font-bold border-b border-[#d5deeb]">Example host and value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d5deeb]">
                {DNS_RECORD_ENTRIES.map(row => (
                  <tr key={row.entry}>
                    <th scope="row" className="py-3 px-3 font-bold align-top w-[10%]">{row.entry}</th>
                    <td className="py-3 px-3 text-[#204f9e] font-semibold align-top w-[22%]">{row.fullName}</td>
                    <td className="py-3 px-3 align-top">{row.purpose}</td>
                    <td className="py-3 px-3 align-top space-y-1.5">
                      <div className="text-xs text-[#495d77]">{row.host}</div>
                      <code className="block text-xs bg-[#f1f5fb] px-2 py-1 rounded break-all">{row.value}</code>
                      <button
                        type="button"
                        onClick={() => handleCopy(row.value, `${row.entry} value copied.`)}
                        className="px-2.5 py-1.5 text-xs font-semibold bg-white border border-[#d5deeb] rounded-lg text-[#17243a] hover:bg-[#ebf2fd] transition-colors cursor-pointer"
                      >
                        Copy value
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {renderCopyFeedback()}
        </div>

        <div className="space-y-2.5">
          <h3 className="text-base font-bold">Pointing, reverse DNS, and zone files</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <details className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
              <summary className="cursor-pointer font-bold text-sm">Domain pointing and redirects</summary>
              <p className="mt-2.5 text-sm text-[#495d77]">
                Use a 301 redirect or domain pointer when visitors should be forwarded to another website. Manage DNS records directly when website hosting, email, subdomains, or verification records need separate destinations.
              </p>
            </details>
            <details className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
              <summary className="cursor-pointer font-bold text-sm">Reverse DNS (rDNS / PTR)</summary>
              <p className="mt-2.5 text-sm text-[#495d77]">
                Looks up the hostname associated with an IP address. Receiving mail systems may use this record to check sending-server identity. The IP address operator usually manages the PTR record.
              </p>
            </details>
            <details className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
              <summary className="cursor-pointer font-bold text-sm">DNS zone files</summary>
              <p className="mt-2.5 text-sm text-[#495d77]">
                A zone file describes records for a DNS zone, including address, alias, MX, TXT, CAA, and SRV records. DKIM data is represented with the provider’s TXT or CNAME record.
              </p>
            </details>
          </div>
        </div>
      </div>
    );
  }

  if (topicId === 'merge-guide') {
    return (
      <div className="space-y-5 text-[15px] text-[#17243a]">
        <div className="space-y-2.5">
          <h3 className="text-base font-bold">Business and personal accounts</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <details className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4" open>
              <summary className="cursor-pointer font-bold text-sm">Organizational / business</summary>
              <p className="mt-2.5 text-sm text-[#495d77]">
                The organization is the Account Holder. A person from the organization is designated as the Primary Contact. Each account can have one Primary Contact.
              </p>
            </details>
            <details className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4" open>
              <summary className="cursor-pointer font-bold text-sm">Personal / individual</summary>
              <p className="mt-2.5 text-sm text-[#495d77]">
                The same person is both Account Holder and Primary Contact. Each account can have one Primary Contact.
              </p>
            </details>
          </div>
        </div>

        <div className="bg-[#fff5da] border border-[#e6c87a] rounded-[10px] px-4 py-4 space-y-3">
          <h3 className="text-[15px] font-bold">Eligibility and disclosures before merging</h3>
          <ul className="list-disc pl-5 space-y-1.5 text-sm">
            {MERGE_DISCLOSURES.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => handleCopy(MERGE_DISCLOSURES.map(d => `- ${d}`).join('\n'), 'Disclosures copied.')}
            className="px-3.5 py-2 text-sm font-semibold bg-white border border-[#d5deeb] rounded-lg text-[#17243a] hover:bg-[#ebf2fd] transition-colors cursor-pointer"
          >
            Copy disclosures
          </button>
        </div>

        <p className="text-sm">
          If unconnected Network Solutions accounts have different contact information, follow the current User ID merge process first. If that option is unavailable, confirm the current workflow before proceeding. Agents can send the <strong>How to Merge Accounts</strong> help article for self-service.
        </p>

        <div className="space-y-3">
          <h3 className="text-base font-bold">Merge two accounts in Account Manager</h3>
          <ol className="list-decimal pl-5 space-y-1.5 text-sm">
            {MERGE_STEPS.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ol>
          <button
            type="button"
            onClick={() => handleCopy(MERGE_STEPS.map((s, i) => `${i + 1}. ${s}`).join('\n'), 'Merge steps copied.')}
            className="px-3.5 py-2 text-sm font-semibold bg-white border border-[#d5deeb] rounded-lg text-[#17243a] hover:bg-[#ebf2fd] transition-colors cursor-pointer"
          >
            Copy merge steps
          </button>
          {renderCopyFeedback()}
        </div>

        <div className="space-y-2.5">
          <h3 className="text-base font-bold">Cross-brand requests, separation, and escalation</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <details className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
              <summary className="cursor-pointer font-bold text-sm">Register.com or Web.com accounts</summary>
              <p className="mt-2.5 text-sm text-[#495d77]">
                The internal merge button cannot merge accounts across separate legacy brand portals. Refer the customer to Initiating transfers into Network Solutions in What Is the Process to Transfer a Domain Name?
              </p>
            </details>
            <details className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
              <summary className="cursor-pointer font-bold text-sm">Separating domains after a merge</summary>
              <p className="mt-2.5 text-sm text-[#495d77]">
                There is no unmerge action. Once an applicable 60-day lock clears, the customer can transfer a domain to another Network Solutions account. Refer to Initiating Transfers into Another Network Solutions Account in the domain transfer article.
              </p>
            </details>
            <details className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
              <summary className="cursor-pointer font-bold text-sm">Errors or technical blockers</summary>
              <p className="mt-2.5 text-sm text-[#495d77]">
                Verify User IDs were merged if required and confirm the customer is the Account Holder or Primary Contact. If the merge still fails, route to Offline Escalations.
              </p>
            </details>
          </div>
        </div>
      </div>
    );
  }

  if (topicId === 'script-guide') {
    const visibleGroups = CALL_SCRIPT_GROUPS.filter(g => !scriptCategory || g.name === scriptCategory);

    return (
      <div className="space-y-5 text-[15px] text-[#17243a]">
        <div>
          <label htmlFor="script-filter" className="block text-sm font-semibold text-[#17243a] mb-1.5">
            Script category
          </label>
          <select
            id="script-filter"
            value={scriptCategory}
            onChange={e => setScriptCategory(e.target.value)}
            className="w-full max-w-md rounded-lg border border-[#d5deeb] bg-white px-3 py-2.5 text-sm text-[#17243a]"
          >
            <option value="">All scripts</option>
            {CALL_SCRIPT_GROUPS.map(group => (
              <option key={group.name} value={group.name}>
                {group.name}
              </option>
            ))}
          </select>
        </div>

        {renderCopyFeedback()}

        <div className="space-y-6">
          {visibleGroups.map(group => (
            <section key={group.name} className="space-y-3">
              <h3 className="text-base font-bold text-[#17243a]">{group.name}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {group.scripts.map(entry => (
                  <details key={entry.id} className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
                    <summary className="cursor-pointer font-bold text-sm text-[#17243a]">
                      {entry.title}
                    </summary>
                    <div className="mt-3 space-y-2.5 text-sm">
                      <p>
                        <strong className="text-[#17243a]">When to use:</strong>{' '}
                        <span className="text-[#495d77]">{entry.whenToUse}</span>
                      </p>
                      <blockquote className="bg-white border border-[#d5deeb] rounded-lg px-3.5 py-3 text-[#17243a] leading-relaxed">
                        {entry.script}
                      </blockquote>
                      <p>
                        <strong className="text-[#17243a]">Delivery tip:</strong>{' '}
                        <span className="text-[#495d77]">{entry.deliveryTip}</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => handleCopy(entry.script, `Copied "${entry.title}" script.`)}
                        className="px-3.5 py-2 text-xs font-semibold bg-white border border-[#d5deeb] rounded-lg text-[#17243a] hover:bg-[#ebf2fd] transition-colors cursor-pointer"
                      >
                        Copy script
                      </button>
                    </div>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    );
  }

  if (topicId === 'pop-imap-guide') {
    return (
      <div className="space-y-5 text-[15px] text-[#17243a]">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
            <h3 className="text-[15px] font-bold mb-1">IMAP</h3>
            <p className="text-sm text-[#495d77]">
              Use when the customer reads mail on several devices. Folders, read status, and deletions sync with the server.
            </p>
          </div>
          <div className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
            <h3 className="text-[15px] font-bold mb-1">POP3</h3>
            <p className="text-sm text-[#495d77]">
              Use for local downloads, usually on one device. Mail may disappear from webmail if the client removes server copies. Check the keep-copy setting and back up local mail before changing the setup.
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-base font-bold">Look up the customer’s server settings</h3>
          <p className="text-sm">
            Enter the domain portion of the mailbox address in the{' '}
            <ExternalLink href="https://webmail5b.networksolutionsemail.com/settings/">
              Network Solutions Email Settings Portal
            </ExternalLink>
            . Use the incoming and outgoing hostnames it returns for that domain.
          </p>
          <div className="overflow-x-auto border border-[#d5deeb] rounded-[10px]">
            <table className="w-full min-w-[540px] border-collapse text-sm text-left tabular-nums">
              <thead className="bg-[#edf3fb]">
                <tr>
                  <th scope="col" className="py-2.5 px-3 font-bold border-b border-[#d5deeb]">Field</th>
                  <th scope="col" className="py-2.5 px-3 font-bold border-b border-[#d5deeb]">POP3</th>
                  <th scope="col" className="py-2.5 px-3 font-bold border-b border-[#d5deeb]">IMAP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d5deeb]">
                <tr>
                  <th scope="row" className="py-2.5 px-3 font-bold">Incoming host</th>
                  <td className="py-2.5 px-3 text-[#204f9e] font-semibold">POP hostname from lookup</td>
                  <td className="py-2.5 px-3">IMAP hostname from lookup</td>
                </tr>
                <tr>
                  <th scope="row" className="py-2.5 px-3 font-bold">Incoming port</th>
                  <td className="py-2.5 px-3 font-mono font-semibold text-[#204f9e]">995</td>
                  <td className="py-2.5 px-3 font-mono">993</td>
                </tr>
                <tr>
                  <th scope="row" className="py-2.5 px-3 font-bold">Outgoing SMTP</th>
                  <td colSpan={2} className="py-2.5 px-3">SMTP hostname from lookup, port 587</td>
                </tr>
                <tr>
                  <th scope="row" className="py-2.5 px-3 font-bold">Sign-in</th>
                  <td colSpan={2} className="py-2.5 px-3">Full mailbox address and mailbox password. Enable SMTP authentication.</td>
                </tr>
                <tr>
                  <th scope="row" className="py-2.5 px-3 font-bold">Connection security</th>
                  <td colSpan={2} className="py-2.5 px-3">Enable encryption and use a client that supports TLS 1.2.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <details className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
          <summary className="cursor-pointer font-bold text-sm">Legacy brand settings</summary>
          <div className="mt-3 space-y-3 text-sm">
            <p className="text-[#495d77]">
              Confirm the mailbox’s brand and platform before using these hostnames. For eligible legacy accounts, the secure incoming ports are POP3 995 and IMAP 993. The article lists authenticated SMTP on 587 or 465 with SSL.
            </p>
            <div className="overflow-x-auto border border-[#d5deeb] rounded-lg bg-white">
              <table className="w-full min-w-[520px] border-collapse text-sm text-left">
                <thead className="bg-[#edf3fb]">
                  <tr>
                    <th scope="col" className="py-2 px-3 font-bold border-b border-[#d5deeb]">Brand</th>
                    <th scope="col" className="py-2 px-3 font-bold border-b border-[#d5deeb]">POP3</th>
                    <th scope="col" className="py-2 px-3 font-bold border-b border-[#d5deeb]">IMAP</th>
                    <th scope="col" className="py-2 px-3 font-bold border-b border-[#d5deeb]">SMTP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d5deeb]">
                  <tr>
                    <th scope="row" className="py-2 px-3 font-bold">Domain.com</th>
                    <td className="py-2 px-3"><code>pop.domain.com</code></td>
                    <td className="py-2 px-3"><code>imap.domain.com</code></td>
                    <td className="py-2 px-3"><code>smtp.domain.com</code></td>
                  </tr>
                  <tr>
                    <th scope="row" className="py-2 px-3 font-bold">Dotster</th>
                    <td className="py-2 px-3"><code>pop.dotster.com</code></td>
                    <td className="py-2 px-3"><code>imap.dotster.com</code></td>
                    <td className="py-2 px-3"><code>smtp.dotster.com</code></td>
                  </tr>
                  <tr>
                    <th scope="row" className="py-2 px-3 font-bold">MyDomain</th>
                    <td className="py-2 px-3"><code>pop.mydomain.com</code></td>
                    <td className="py-2 px-3"><code>imap.mydomain.com</code></td>
                    <td className="py-2 px-3"><code>smtp.mydomain.com</code></td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-[#495d77]">For iPage sub-brands, VPSLink, or Spry, use the applicable section of the official guide to confirm the hostname pattern.</p>
            <p><strong>Builder brand routing:</strong> Refer CTCT Builder, SiteBuilder, Sitelio, Sitey, and WebsiteBuilder customers to Chat Support.</p>
          </div>
        </details>

        <div className="space-y-2">
          <h3 className="text-base font-bold">Before closing the call</h3>
          <ol className="list-decimal pl-5 space-y-1.5 text-sm">
            <li>Test the credentials in webmail. If webmail works, focus on the app’s hostname, port, encryption, and authentication settings.</li>
            <li>Send a test message and confirm a reply arrives in both the client and webmail if using IMAP.</li>
            <li>Restart Apple Mail if it shows a setup error. If the settings lookup fails, retry in another browser.</li>
          </ol>
        </div>

        <p className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] px-4 py-3.5 text-sm">
          Allow up to 48 hours for a newly registered domain’s settings to activate and up to 4 hours for a new mailbox to become operational. One public IP can use up to 25 simultaneous IMAP connections. Some clients open several connections per mailbox.
        </p>

        <p className="text-sm">
          <ExternalLink href="https://www.networksolutions.com/help/article/how-do-i-get-started-with-pop3-and-imap">
            Official setup guide and device-specific instructions
          </ExternalLink>
        </p>
      </div>
    );
  }

  if (topicId === 'domain-management-guide') {
    return (
      <div className="space-y-5 text-[15px] text-[#17243a]">
        <p className="text-sm text-[#495d77]">
          Confirm the exact domain and the change the customer wants. Choose the topic below for the first checks and the official Network Solutions instructions.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <details className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
            <summary className="cursor-pointer font-bold text-sm">DNS and Advanced DNS</summary>
            <div className="mt-2.5 space-y-2 text-sm text-[#495d77]">
              <p>Confirm where authoritative DNS is hosted and what the customer wants to change. Identify the affected hostname, record type, and expected value before editing. For mail authentication, use the separate Email authentication guide in this hub.</p>
              <p>
                <ExternalLink href="https://www.networksolutions.com/help/article/manage-dns-adns-records">DNS and Advanced DNS</ExternalLink>
                {' · '}
                <ExternalLink href="https://www.networksolutions.com/help/article/spf-records">SPF records</ExternalLink>
              </p>
            </div>
          </details>

          <details className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
            <summary className="cursor-pointer font-bold text-sm">Web forwarding</summary>
            <div className="mt-2.5 space-y-2 text-sm text-[#495d77]">
              <p>Use forwarding when visitors should land at another URL. Confirm the source domain and exact destination before configuring or testing the redirect.</p>
              <p><ExternalLink href="https://www.networksolutions.com/help/article/what-is-web-forwarding">Domain Forwarding</ExternalLink></p>
            </div>
          </details>

          <details className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
            <summary className="cursor-pointer font-bold text-sm">Domain lifecycle and expiration</summary>
            <div className="mt-2.5 space-y-2 text-sm text-[#495d77]">
              <p>Check the expiration date and current domain status. Use the expiration guide to determine the available renewal or recovery path before quoting timing or fees.</p>
              <p>
                <ExternalLink href="https://www.networksolutions.com/help/article/what-happens-if-i-dont-renew-my-domain">Expired domains and renewal</ExternalLink>
                {' · '}
                <ExternalLink href="https://www.networksolutions.com/domain-name-registration/domain-protect">Domain Expiration Protection</ExternalLink>
              </p>
            </div>
          </details>

          <details className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
            <summary className="cursor-pointer font-bold text-sm">Domain verification</summary>
            <div className="mt-2.5 space-y-2 text-sm text-[#495d77]">
              <p>For a verification notice or hold, confirm the domain and review the applicable registrant verification instructions. Direct the customer to the official verification guidance.</p>
              <p><ExternalLink href="https://www.networksolutions.com/help/article/icann-frequently-asked-questions">ICANN verification FAQ</ExternalLink></p>
            </div>
          </details>

          <details className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
            <summary className="cursor-pointer font-bold text-sm">Protection and privacy</summary>
            <div className="mt-2.5 space-y-2 text-sm text-[#495d77]">
              <p>Check whether Domain Privacy + Protection is active or available for the domain. Explain the coverage for that account and domain extension.</p>
              <p><ExternalLink href="https://www.networksolutions.com/help/article/ns-domain-privacy-protection">Domain Privacy + Protection</ExternalLink></p>
            </div>
          </details>

          <details className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
            <summary className="cursor-pointer font-bold text-sm">Purchases and renewals</summary>
            <div className="mt-2.5 space-y-2 text-sm text-[#495d77]">
              <p>Review the expiration date, auto-renew setting, and payment method on file. Confirm the current renewal terms with the customer before processing a change.</p>
              <p><ExternalLink href="https://www.networksolutions.com/help/article/managing-auto-renew">Manage auto-renew</ExternalLink></p>
            </div>
          </details>

          <details className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4 md:col-span-2">
            <summary className="cursor-pointer font-bold text-sm">Transfers</summary>
            <div className="mt-2.5 space-y-2 text-sm text-[#495d77]">
              <p>Confirm whether the customer is starting an inbound transfer or following up on one. Check the transfer status before troubleshooting a delay, and use the applicable transfer instructions for the next step.</p>
              <p>
                <ExternalLink href="https://www.networksolutions.com/help/article/domain-transfer-faqs">Transfer problems FAQ</ExternalLink>
                {' · '}
                <ExternalLink href="https://www.networksolutions.com/help/article/domain-transfer-status">Check transfer status</ExternalLink>
                {' · '}
                <ExternalLink href="https://www.networksolutions.com/help/article/domain-transfer-process">Transfer to Network Solutions</ExternalLink>
              </p>
            </div>
          </details>
        </div>

        <p className="text-sm">
          <ExternalLink href="https://www.networksolutions.com/help/article/domain-name-management">
            Official domain name management overview
          </ExternalLink>
        </p>
      </div>
    );
  }

  if (topicId === 'secure-forwarding-guide') {
    return (
      <div className="space-y-5 text-[15px] text-[#17243a]">
        <p className="text-sm">
          Use Secure Domain Forwarding when customers need the source domain to redirect over HTTPS, such as for a login, checkout, or form destination. Check that the destination also uses HTTPS if the customer needs a secure connection after the redirect.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
            <h3 className="text-[15px] font-bold mb-1">Standard Domain Forwarding</h3>
            <p className="text-sm text-[#495d77]">
              Basic URL redirection for uses such as a landing page. The product does not include HTTPS forwarding or a certificate for the forwarding domain.
            </p>
          </div>
          <div className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
            <h3 className="text-[15px] font-bold mb-1">Secure Domain Forwarding</h3>
            <p className="text-sm text-[#495d77]">
              A separate service with HTTPS forwarding, an included Let’s Encrypt certificate for the source domain, and 307/308 redirects. A web hosting plan is optional.
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-base font-bold">Purchase or upgrade</h3>
          <p className="text-sm">
            Verify that the domain is active. Customers can purchase through <strong>Domains</strong> or <strong>Special Offers</strong> in Account Manager. For an existing standard forwarding setup, look for the separate Secure Domain Forwarding purchase in Marketplace, the domain list, or domain details.
          </p>
        </div>

        <details className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
          <summary className="cursor-pointer font-bold text-sm">Pricing shown in the help article</summary>
          <div className="mt-2.5 space-y-2 text-sm">
            <ul className="list-disc pl-5 space-y-1 tabular-nums">
              <li>Monthly: $2.99 to add and $2.99 to renew.</li>
              <li>Yearly: $19.49 to add and $29.99 to renew.</li>
            </ul>
            <p className="text-[#495d77]">Confirm the current purchase total at checkout and renewal pricing in Billing Center before quoting either amount.</p>
          </div>
        </details>

        <div className="space-y-2">
          <h3 className="text-base font-bold">Configure in Account Manager</h3>
          <ol className="list-decimal pl-5 space-y-1.5 text-sm">
            <li>Open <strong>Domains</strong>, select the source domain, and choose <strong>Manage</strong>. A single-domain account may open its domain details automatically.</li>
            <li>Find <strong>Domain connections</strong> and choose <strong>Manage</strong>. Use <strong>Activate</strong> if the service still needs to be purchased.</li>
            <li>Choose <strong>Add Web Forwarding</strong> and select <strong>Standard URL</strong> as the source type.</li>
            <li>Enter the full destination URL and choose the secure 307/308 forwarding option.</li>
            <li>Select <strong>Apply</strong>, then <strong>Save</strong> to commit the configuration.</li>
          </ol>
        </div>

        <div className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
          <h3 className="text-[15px] font-bold mb-1">If the redirect does not work</h3>
          <p className="text-sm text-[#495d77]">
            Confirm the secure service is active on the exact source domain, the destination opens on its own, and the setup was saved after applying it. Allow 24–48 hours after changes. Verify by opening the source with <code>https://</code> in a private browser window and checking where it lands.
          </p>
        </div>

        <p className="text-sm">
          <ExternalLink href="https://www.networksolutions.com/help/article/secure-domain-forwarding">
            Official Secure Domain Forwarding guide
          </ExternalLink>
        </p>
      </div>
    );
  }

  if (topicId === 'certified-offers-guide') {
    return (
      <div className="space-y-5 text-[15px] text-[#17243a]">
        <p className="text-sm">
          Certified Offer Service lets a buyer make an anonymous offer for a domain that is already registered. The offer must be <strong>over US$100 and no more than US$25,000</strong>. Supported extensions are{' '}
          <code>.com</code>, <code>.net</code>, <code>.org</code>, <code>.biz</code>, <code>.info</code>, <code>.us</code>, and <code>.us.com</code>.
        </p>

        <div className="space-y-2">
          <h3 className="text-base font-bold">Help a buyer submit an offer</h3>
          <ol className="list-decimal pl-5 space-y-1.5 text-sm">
            <li>Open the <ExternalLink href="https://www.certifiedofferservice.com/">Certified Offer Service</ExternalLink>, choose the extension, and search for the domain.</li>
            <li>If it shows as taken, select the Certified Offer option and enter the proposed amount.</li>
            <li>Answer the product or service name question accurately. The free Value Assessment is unavailable when the answer is Yes.</li>
            <li>Review the current fees and terms, then finish the order and submit the offer.</li>
          </ol>
        </div>

        <div className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
          <h3 className="text-[15px] font-bold mb-1">When the owner has opted out</h3>
          <p className="text-sm text-[#495d77]">
            The service cancels the order, refunds the service charge, and sends the buyer an automated cancellation email. Use the contact listed in the official article for follow-up.
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-base font-bold">After the seller accepts</h3>
          <p className="text-sm">
            The buyer is charged or receives wire instructions. Once funds are confirmed in a holding account, Network Solutions verifies the seller’s payout details and coordinates the transfer.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
              <h4 className="text-sm font-bold mb-1">Domain at Network Solutions</h4>
              <p className="text-sm text-[#495d77]">
                Network Solutions moves the domain to the buyer and processes seller payment after confirming payee details. The article lists a $25 fee when the seller requests wire payment.
              </p>
            </div>
            <div className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
              <h4 className="text-sm font-bold mb-1">Domain at another registrar</h4>
              <p className="text-sm text-[#495d77]">
                Network Solutions obtains the unlock and authorization code as needed, transfers the domain into its holding account, then moves it to the buyer and processes the seller’s payment.
              </p>
            </div>
          </div>
        </div>

        <p className="text-sm">
          <ExternalLink href="https://www.networksolutions.com/help/article/get-started-with-certified-offers">
            Official Certified Offer Service guide
          </ExternalLink>
        </p>
      </div>
    );
  }

  if (topicId === 'premium-resale-guide') {
    return (
      <div className="space-y-5 text-[15px] text-[#17243a]">
        <p className="text-sm">
          A Premium Resale Domain is a previously registered domain listed for purchase at a fixed price by its current holder. Network Solutions lists eligible{' '}
          <code>.com</code>, <code>.net</code>, <code>.org</code>, <code>.info</code>, and <code>.biz</code> domains. Buyers can purchase a listing without bidding or negotiating.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
            <h3 className="text-[15px] font-bold mb-1">Seller pre-approved the sale</h3>
            <p className="text-sm text-[#495d77]">
              The domain typically appears in the buyer’s Network Solutions account within minutes of purchase.
            </p>
          </div>
          <div className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
            <h3 className="text-[15px] font-bold mb-1">Seller has not pre-approved the sale</h3>
            <p className="text-sm text-[#495d77]">
              The seller has <strong>21 days</strong> to provide the transfer authorization code. If the code is not provided or the transfer cannot complete for another reason, Network Solutions cancels the order and refunds the full purchase amount.
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-base font-bold">Explain the purchase price</h3>
          <p className="text-sm text-[#495d77]">
            The premium price is a one-time charge at initial purchase and adds one year to the registration term. Buyers can add more years during the initial purchase. Factors such as domain length, registration age, keyword popularity, and traffic can affect the listing price.
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="text-base font-bold">When the customer follows up</h3>
          <p className="text-sm text-[#495d77]">
            Confirm the domain and the order status before quoting delivery timing. If the purchase is pending seller action, explain the 21-day window for the seller to provide the code. For a registered domain without a fixed-price resale listing, check the separate <strong>Certified Offer Service</strong> guide if the customer wants to make an offer.
          </p>
        </div>

        <p className="text-sm">
          <ExternalLink href="https://www.networksolutions.com/domains">Search for a domain</ExternalLink>
          {' · '}
          <ExternalLink href="https://www.networksolutions.com/help/article/premium-resale-domains">Official Premium Resale Domains guide</ExternalLink>
        </p>
      </div>
    );
  }

  if (topicId === 'workspace-transfer-guide') {
    return (
      <div className="space-y-5 text-[15px] text-[#17243a]">
        <p className="text-sm">
          Use this workflow to move an existing Google Workspace subscription to Network Solutions as the billing reseller. Confirm the current subscription, product groups, and seat counts before placing the order. The Network Solutions article lists legacy G Suite reseller transfers as unsupported.
        </p>

        <div className="space-y-2">
          <h3 className="text-base font-bold">Generate transfer authorization in Google Admin</h3>
          <ol className="list-decimal pl-5 space-y-1.5 text-sm">
            <li>
              Sign in as an authorized administrator and open{' '}
              <ExternalLink href="https://admin.google.com/ac/resellermanagement">Reseller management</ExternalLink>.
            </li>
            <li>Find the subscription under subscriptions from Google or from a reseller and select <strong>Transfer</strong>.</li>
            <li>
              Enter the Network Solutions public reseller ID{' '}
              <code className="bg-[#f1f5fb] px-1.5 py-0.5 rounded font-semibold">C00yw0fgf</code>. Select which product groups move and which stay with the current provider.
            </li>
            <li>Review the terms, generate the transfer authorization, and finish the order with Network Solutions. After completion, billing for the transferred subscription appears in Account Manager.</li>
          </ol>
          <button
            type="button"
            onClick={() => handleCopy('C00yw0fgf', 'Reseller ID C00yw0fgf copied.')}
            className="px-3.5 py-2 text-sm font-semibold bg-white border border-[#d5deeb] rounded-lg text-[#17243a] hover:bg-[#ebf2fd] transition-colors cursor-pointer"
          >
            Copy reseller ID (C00yw0fgf)
          </button>
          {renderCopyFeedback()}
        </div>

        <div className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
          <h3 className="text-[15px] font-bold mb-1">If the transfer is unavailable</h3>
          <p className="text-sm text-[#495d77]">
            For restrictions on the existing subscription, contact the current reseller. Starting over is a separate path. Review what needs to be exported, which subscriptions and users would be affected, and how the customer would restore the data they need before taking any account-deletion steps.
          </p>
        </div>

        <p className="text-sm">
          <ExternalLink href="https://www.networksolutions.com/help/article/google-workspace-reseller-transfer-process">
            Official Google Workspace reseller transfer and start-over instructions
          </ExternalLink>
        </p>
      </div>
    );
  }

  if (topicId === 'domain-transfer-guide') {
    const statusCodes = [
      { code: 'clientTransferProhibited', check: 'Check the registrar-level restriction and whether it is an eligible self-service lock.' },
      { code: 'serverHold or registry restriction', check: 'Check all published codes. The current registrar coordinates registry-level issues.' },
      { code: 'pendingTransfer', check: 'A transfer is already in progress. Verify the request and its status before taking action.' },
      { code: 'pendingCreate', check: 'Registration is processing. Verify its completion and transfer eligibility before retrying.' },
      { code: 'redemptionPeriod', check: 'Check restoration options with the current registrar before transferring.' },
      { code: 'pendingDelete', check: 'Transfer is unavailable. Check the registrar’s published options for the domain.' }
    ];

    return (
      <div className="space-y-4 text-[15px] text-[#17243a]">
        <p className="text-sm text-[#495d77]">
          Confirm the domain, current registrar, gaining registrar, and whether the customer is starting a transfer, checking progress, or canceling one.
        </p>

        <details className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4" open>
          <summary className="cursor-pointer font-bold text-sm">Plan for website, DNS, and email continuity</summary>
          <div className="mt-2.5 space-y-2 text-sm text-[#495d77]">
            <p>
              A registrar transfer moves the registration. Hosting, mailboxes, and ecommerce services stay with their existing providers unless moved separately. Check who will host DNS after the transfer, preserve the required records, and confirm whether any proprietary site builder depends on keeping the registration with the original provider. If the customer only needs a new hosting destination, a DNS change may meet the request.
            </p>
            <p>
              <ExternalLink href="https://www.networksolutions.com/help/article/what-happen-when-domain-is-transferred">
                Impact on website, email, and related services
              </ExternalLink>
            </p>
          </div>
        </details>

        <details className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
          <summary className="cursor-pointer font-bold text-sm">Transfer out and request the authorization code</summary>
          <div className="mt-2.5 space-y-2.5 text-sm">
            <ol className="list-decimal pl-5 space-y-1.5">
              <li>Confirm that the requester is the Primary Contact and can manage the lock. Confirm the Registrant email can receive the authorization message.</li>
              <li>In Network Solutions Account Manager, open <strong>Domains → domain details → Security</strong>, turn off the eligible <strong>Domain Lock</strong>, and select <strong>Request Auth Code</strong>. Follow the prompts for the selected transfer reason.</li>
              <li>Network Solutions says the code is sent to the domain’s Registrant email within 24 hours of the request. The customer provides the case-sensitive code directly to the gaining registrar.</li>
              <li>Follow the authorization email and check the applicable TLD requirements. Some extensions have no EPP code, require the Primary Contact to call, or have a special transfer process. Confirm DNS changes before the transfer enters processing.</li>
            </ol>
            <p className="text-[#495d77]">
              For customers who still sign in through <strong>support.web.com</strong>, use their Domains Overview and select <strong>Get Authorization Code</strong>. For Network Solutions logins, use the Network Solutions Security tab workflow.
            </p>
            <p>
              <ExternalLink href="https://www.networksolutions.com/help/article/transfer-out-of-network-solutions">Network Solutions transfer-out and TLD exceptions</ExternalLink>
              {' · '}
              <ExternalLink href="https://www.networksolutions.com/help/article/find-domain-transfer-auth-code">Legacy Web.com code lookup</ExternalLink>
              {' · '}
              <ExternalLink href="https://www.networksolutions.com/help/article/domain-transfer-auth-code-faq">Authorization code FAQ</ExternalLink>
            </p>
          </div>
        </details>

        <details className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
          <summary className="cursor-pointer font-bold text-sm">Check status, correct errors, or cancel</summary>
          <div className="mt-2.5 space-y-2.5 text-sm">
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Transfer in:</strong> Open <strong>Transfer Status</strong> in Account Manager. For an invalid code, obtain a fresh code from the losing registrar, preserve the case, remove extra spaces, and resubmit it on the Transfer In page.</li>
              <li><strong>Transfer out:</strong> Open the domain’s <strong>Domain Overview</strong> and check Status. A pending transfer can disable the code request button. Most transfers described in the auth-code guide take 5–7 days after authorization, with extensions and conditions that can change the timing.</li>
              <li><strong>Authorization missing or transfer rejected:</strong> Check the approval email and ask the current registrar for the reason and next action.</li>
              <li><strong>Cancel or report an unauthorized request:</strong> If the transfer is leaving Network Solutions, contact the gaining registrar to cancel. Follow the decline option in the authorization email where available, and contact support promptly if the transfer was unauthorized.</li>
            </ul>
            <p>
              <ExternalLink href="https://www.networksolutions.com/help/article/domain-transfer-status">Transfer status and messages</ExternalLink>
              {' · '}
              <ExternalLink href="https://www.networksolutions.com/help/article/domain-transfer-faqs">Transfer troubleshooting and cancellation</ExternalLink>
            </p>
          </div>
        </details>

        <details className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
          <summary className="cursor-pointer font-bold text-sm">Interpret status codes and transfer locks</summary>
          <div className="mt-3 space-y-3 text-sm">
            <div className="overflow-x-auto border border-[#d5deeb] rounded-lg bg-white">
              <table className="w-full min-w-[520px] border-collapse text-sm text-left">
                <thead className="bg-[#edf3fb]">
                  <tr>
                    <th scope="col" className="py-2 px-3 font-bold border-b border-[#d5deeb]">Code or condition</th>
                    <th scope="col" className="py-2 px-3 font-bold border-b border-[#d5deeb]">Agent check</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d5deeb]">
                  {statusCodes.map(row => (
                    <tr key={row.code}>
                      <th scope="row" className="py-2 px-3 font-bold align-top"><code>{row.code}</code></th>
                      <td className="py-2 px-3 align-top">{row.check}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Standard transfer lock:</strong> Check Domains → Security for the account-managed toggle.</li>
              <li><strong>New registration or recent transfer:</strong> Check whether a 60-day restriction applies and verify the eligible date.</li>
              <li><strong>OCRA:</strong> A 30-day security lock can follow qualifying account changes paired with a password reset. The Primary Contact can request review under the transfer-out workflow.</li>
              <li><strong>COR:</strong> A material change to registrant information can trigger a 60-day outbound restriction. Confirm the current registrar’s policy and the unlock date. The Network Solutions lock guide says it cannot remove this lock for its customers.</li>
              <li><strong>Legal or registry lock:</strong> Route through the current registrar. Review or registry coordination may be needed.</li>
            </ul>
            <p>
              <ExternalLink href="https://www.networksolutions.com/help/article/domain-name-status-codes">Domain status codes</ExternalLink>
              {' · '}
              <ExternalLink href="https://www.networksolutions.com/help/article/different-types-of-domain-locks">Domain lock types</ExternalLink>
            </p>
          </div>
        </details>

        <details className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
          <summary className="cursor-pointer font-bold text-sm">UK domains and IPS tags</summary>
          <div className="mt-2.5 space-y-2 text-sm text-[#495d77]">
            <p>
              For supported UK domains such as <code>.uk</code> and <code>.co.uk</code>, confirm the exact IPS tag with the gaining registrar. In the applicable domain controls, check eligibility, unlock the domain, choose <strong>Change IPS Tag</strong>, and verify the tag before submitting. If the option is unavailable, check the platform and any applicable restrictions with support.
            </p>
            <p>
              <ExternalLink href="https://www.networksolutions.com/help/article/how-to-change-ips-tag-and-transfer-uk-domains">
                Official UK transfer walkthrough
              </ExternalLink>
            </p>
          </div>
        </details>
      </div>
    );
  }

  if (topicId === 'expired-domain-guide') {
    return (
      <div className="space-y-5 text-[15px] text-[#17243a]">
        <p className="text-sm">
          Check the domain’s current status, expiration date, and extension before quoting a renewal or recovery option. Expiration can interrupt website and email service.
        </p>

        <div className="overflow-x-auto border border-[#d5deeb] rounded-[10px]">
          <table className="w-full min-w-[600px] border-collapse text-sm text-left">
            <thead className="bg-[#edf3fb]">
              <tr>
                <th scope="col" className="py-2.5 px-3 font-bold border-b border-[#d5deeb]">Stage</th>
                <th scope="col" className="py-2.5 px-3 font-bold border-b border-[#d5deeb]">What to check</th>
                <th scope="col" className="py-2.5 px-3 font-bold border-b border-[#d5deeb]">Next action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#d5deeb]">
              <tr>
                <th scope="row" className="py-2.5 px-3 font-bold align-top">Expired / grace</th>
                <td className="py-2.5 px-3 text-[#204f9e] font-semibold align-top">The article gives a typical grace period of 1–45 days and lists 30 days for UK extensions.</td>
                <td className="py-2.5 px-3 align-top">If renewal is available, use Renewal Center. Update the payment method first if auto-renew failed.</td>
              </tr>
              <tr>
                <th scope="row" className="py-2.5 px-3 font-bold align-top">Redemption</th>
                <td className="py-2.5 px-3 text-[#204f9e] font-semibold align-top">Check restore eligibility. The article lists 60 days for UK extensions.</td>
                <td className="py-2.5 px-3 align-top">Contact Customer Support for recovery and confirm the renewal and recovery charges for this domain.</td>
              </tr>
              <tr>
                <th scope="row" className="py-2.5 px-3 font-bold align-top">Auction, sale, or release</th>
                <td className="py-2.5 px-3 text-[#204f9e] font-semibold align-top">A third-party purchase can occur as early as 30 days after expiration. The article also lists a five-day Pending Delete stage for UK extensions.</td>
                <td className="py-2.5 px-3 align-top">Verify availability before offering recovery. A third-party sale removes the former registrant’s renewal or redemption option.</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="bg-[#fff5da] border border-[#e6c87a] rounded-[10px] px-4 py-4">
          <h3 className="text-[15px] font-bold mb-1">Confirm charges before quoting</h3>
          <p className="text-sm">
            The public help article lists different charges for reinstatement and redemption. Confirm the current status, applicable price, and any registry fee in the approved workflow for the customer’s account.
          </p>
        </div>

        <details className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
          <summary className="cursor-pointer font-bold text-sm">Renewal reminders and prevention</summary>
          <p className="mt-2.5 text-sm text-[#495d77]">
            The article describes email reminders around 30 and 7 days before expiration and within 5 days afterward. Eligible, opted-in accounts in the US, Canada, and Mexico can receive a consolidated SMS reminder. Check the account email and billing details, and review auto-renew with the customer.
          </p>
        </details>

        <p className="text-sm">
          <ExternalLink href="https://www.networksolutions.com/help/article/what-happens-if-i-dont-renew-my-domain">Official expiration and renewal guide</ExternalLink>
          {' · '}
          <ExternalLink href="https://www.networksolutions.com/help/article/managing-auto-renew">Manage auto-renew</ExternalLink>
        </p>
      </div>
    );
  }

  // workspace-faq-guide
  return (
    <div className="space-y-4 text-[15px] text-[#17243a]">
      <details className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4" open>
        <summary className="cursor-pointer font-bold text-sm">Admin Console access</summary>
        <p className="mt-2.5 text-sm text-[#495d77]">
          An authorized administrator can manage users, domains, and organization-wide settings from{' '}
          <ExternalLink href="https://admin.google.com/">Google Admin Console</ExternalLink>. Confirm the customer is signing in with an administrator account when an admin-only setting is missing.
        </p>
      </details>

      <details className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
        <summary className="cursor-pointer font-bold text-sm">Temporary Google Workspace domain appears</summary>
        <div className="mt-2.5 space-y-2.5 text-sm text-[#495d77]">
          <p>
            If an <code>appstempdomain.goog</code> address is shown, check primary-domain verification. Common explanations include a DNS provider change that removed the verification record, a domain previously verified in another Workspace account, or domain expiration.
          </p>
          <ol className="list-decimal pl-5 space-y-1 text-[#17243a]">
            <li>Open Google Admin → Account → Domains → Manage domains.</li>
            <li>Follow Google’s prompts to obtain the verification TXT record and add it at the authoritative DNS host.</li>
            <li>After DNS updates, retry verification. If another Workspace tenant already claims the domain, follow Google’s ownership guidance.</li>
          </ol>
          <p>
            <ExternalLink href="https://knowledge.workspace.google.com/admin/domains/verify-your-domain-for-google-workspace">
              Google domain verification instructions
            </ExternalLink>
          </p>
        </div>
      </details>

      <details className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
        <summary className="cursor-pointer font-bold text-sm">Gmail sending limits</summary>
        <div className="mt-2.5 space-y-2.5 text-sm">
          <p className="text-[#495d77]">
            Use Google’s current limits for the account type and sending method. Trials, mail merge, and API sending have separate limits.
          </p>
          <div className="overflow-x-auto border border-[#d5deeb] rounded-lg bg-white">
            <table className="w-full min-w-[480px] border-collapse text-sm text-left tabular-nums">
              <thead className="bg-[#edf3fb]">
                <tr>
                  <th scope="col" className="py-2 px-3 font-bold border-b border-[#d5deeb]">Limit</th>
                  <th scope="col" className="py-2 px-3 font-bold border-b border-[#d5deeb]">Google’s published figure</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d5deeb]">
                <tr>
                  <th scope="row" className="py-2 px-3 font-bold">Messages per day</th>
                  <td className="py-2 px-3">2,000 standard, 1,500 mail merge, 500 trial</td>
                </tr>
                <tr>
                  <th scope="row" className="py-2 px-3 font-bold">Recipients per Gmail message</th>
                  <td className="py-2 px-3">2,000 total, up to 500 external</td>
                </tr>
                <tr>
                  <th scope="row" className="py-2 px-3 font-bold">Recipients per message via POP/IMAP client SMTP</th>
                  <td className="py-2 px-3">100</td>
                </tr>
                <tr>
                  <th scope="row" className="py-2 px-3 font-bold">Daily recipients</th>
                  <td className="py-2 px-3">10,000 total, up to 3,000 external</td>
                </tr>
                <tr>
                  <th scope="row" className="py-2 px-3 font-bold">Daily unique recipients</th>
                  <td className="py-2 px-3">3,000 total, up to 2,000 external for paid accounts</td>
                </tr>
                <tr>
                  <th scope="row" className="py-2 px-3 font-bold">Auto-forwarding</th>
                  <td className="py-2 px-3">10,000 forwarded messages and 40 auto-forward filters</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            <ExternalLink href="https://knowledge.workspace.google.com/admin/gmail/gmail-sending-limits-in-google-workspace">
              Current Gmail limits and exceptions
            </ExternalLink>
          </p>
        </div>
      </details>

      <details className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
        <summary className="cursor-pointer font-bold text-sm">Supported browsers</summary>
        <div className="mt-2.5 space-y-2 text-sm text-[#495d77]">
          <p>Use the latest Chrome or the current or previous Firefox, Safari, or Microsoft Edge release. Enable cookies and JavaScript.</p>
          <p>
            <ExternalLink href="https://knowledge.workspace.google.com/admin/support/troubleshooting/supported-browsers-for-google-workspace">
              Google’s browser support guide
            </ExternalLink>
          </p>
        </div>
      </details>

      <p className="text-sm pt-1">
        <ExternalLink href="https://www.networksolutions.com/help/article/google-workspace-frequently-asked-questions">
          Network Solutions Google Workspace FAQ
        </ExternalLink>
      </p>
    </div>
  );
};
