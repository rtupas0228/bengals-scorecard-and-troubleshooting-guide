import React, { useState } from 'react';
import {
  Network,
  Globe,
  Server,
  Copy,
  ArrowRightLeft,
  FileCode2,
  Shield,
  SlidersHorizontal
} from 'lucide-react';

interface DnsGuidePlaybookProps {
  onShowToast?: (message: string) => void;
  searchQuery?: string;
}

type DnsSubTab = 'how_it_works' | 'adns_types' | 'pointing_reverse_zone';

interface AdnsRecordDef {
  type: string;
  fullName: string;
  purpose: string;
  exampleHost: string;
  exampleValue: string;
}

const ADNS_RECORD_TYPES: AdnsRecordDef[] = [
  {
    type: 'A Record',
    fullName: 'IPv4 Address Record',
    purpose: 'Maps the domain or subdomain to its numeric IPv4 IP address.',
    exampleHost: '@ or www',
    exampleValue: '192.0.2.10'
  },
  {
    type: 'AAAA Record',
    fullName: 'IPv6 Address Record',
    purpose: 'Maps the domain or hostname to its numeric IPv6 IP address and can redirect your host from one IP address to another.',
    exampleHost: '@ or host',
    exampleValue: '2001:0db8:85a3::8a2e:0370:7334'
  },
  {
    type: 'CAA Record',
    fullName: 'Certificate Authority Authorization',
    purpose: 'Restricts which SSL/TLS certificate providers can issue certificates for your domain, giving you control over certificate security.',
    exampleHost: '@',
    exampleValue: '0 issue "letsencrypt.org"'
  },
  {
    type: 'CNAME Record',
    fullName: 'Canonical Name (Alias)',
    purpose: 'Creates an alias for the domain/subdomain allowing traffic to be redirected elsewhere (another hostname).',
    exampleHost: 'www',
    exampleValue: 'example.com'
  },
  {
    type: 'DKIM',
    fullName: 'DomainKeys Identified Mail',
    purpose: 'Adds a digital signature to outgoing messages to verify your email address and prove authenticity.',
    exampleHost: 'selector._domainkey',
    exampleValue: 'v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG...'
  },
  {
    type: 'MX Records',
    fullName: 'Mail Exchanger Records',
    purpose: 'Directs email to the appropriate incoming mail server for your domain.',
    exampleHost: '@ (Priority: 10)',
    exampleValue: 'mail.yourdomain.com'
  },
  {
    type: 'SRV Record',
    fullName: 'Service Record',
    purpose: 'Locates a specific service (such as a printer, VoIP, or FTP) on a network using service, protocol, priority, weight, port, and target.',
    exampleHost: '_sip._tls',
    exampleValue: '100 1 443 sipdir.online.lync.com'
  },
  {
    type: 'TXT Record',
    fullName: 'Text Record',
    purpose: 'Stores text information for your host or external sources (domain ownership verification, SPF, DMARC, site verification).',
    exampleHost: '@ or _dmarc',
    exampleValue: 'v=spf1 include:_spf.google.com ~all'
  }
];

export const DnsGuidePlaybook: React.FC<DnsGuidePlaybookProps> = ({
  onShowToast,
  searchQuery = ''
}) => {
  const [subTab, setSubTab] = useState<DnsSubTab>('how_it_works');

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    onShowToast?.(`${label} copied to clipboard`);
  };

  const q = searchQuery.trim().toLowerCase();
  const isSearching = q.length > 0;
  const tokens = q.split(/\s+/).filter(Boolean);
  const matchesTokens = (text: string) => tokens.every(t => text.toLowerCase().includes(t));

  const howItWorksKeywords =
    'dns domain name system phone directory internet ip address browser search website hosting provider nameservers advanced dns adns point email change ip security';
  const adnsKeywords =
    'advanced dns adns a record ipv4 aaaa ipv6 caa certificate authority authorization cname canonical name alias dkim mx mail exchanger srv service printer voip ftp txt text';
  const pointingReverseZoneKeywords =
    'domain pointing redirecting 301 redirect domain pointers forwarding fine-tuned reverse dns rdns ptr opposite ip search domain name zone files';

  const matchesHowItWorks = !isSearching || matchesTokens(howItWorksKeywords);
  const matchingAdnsRecords = ADNS_RECORD_TYPES.filter(
    r =>
      !isSearching ||
      matchesTokens(`${r.type} ${r.fullName} ${r.purpose} ${r.exampleHost} ${r.exampleValue}`)
  );
  const matchesAdns = !isSearching || matchingAdnsRecords.length > 0 || matchesTokens(adnsKeywords);
  const matchesPointingReverseZone = !isSearching || matchesTokens(pointingReverseZoneKeywords);

  if (
    isSearching &&
    !matchesHowItWorks &&
    !matchesAdns &&
    !matchesPointingReverseZone
  ) {
    return null;
  }

  return (
    <div className="space-y-4">
      {/* Header Banner (hidden while searching so matched results appear immediately) */}
      {!isSearching && (
        <div className="bg-gradient-to-r from-cyan-950/60 via-slate-800/90 to-slate-800/90 border border-cyan-500/30 rounded-xl p-5 shadow-lg space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div>
              <div className="flex items-center gap-2.5 mb-1.5">
                <Network className="w-5 h-5 text-cyan-400" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-300 bg-cyan-500/15 px-2.5 py-0.5 rounded border border-cyan-500/30">
                  Comprehensive Guide to DNS &amp; ADNS
                </span>
              </div>
              <h3 className="font-bold text-white text-base">
                DNS (Domain Name System), Advanced DNS Records, Pointing, Reverse DNS &amp; Zone Files
              </h3>
              <p className="text-xs text-slate-300 mt-1 max-w-3xl leading-relaxed">
                Foundational guide explaining how <strong className="text-white">DNS</strong> translates domain names into IP addresses, why <strong className="text-white">Nameservers</strong> must be configured, all <strong className="text-cyan-300">8 Advanced DNS (ADNS) record types</strong>, <strong className="text-white">301 Redirect / Domain Pointers</strong> vs. manual records, <strong className="text-white">Reverse DNS</strong>, and <strong className="text-white">Zone Files</strong>.
              </p>
            </div>
          </div>

          {/* Sub-Navigation Pills */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-700/70">
            <button
              type="button"
              onClick={() => setSubTab('how_it_works')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border ${
                subTab === 'how_it_works'
                  ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/40'
                  : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border-slate-700'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>1. How DNS Works &amp; ADNS Overview</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('adns_types')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border ${
                subTab === 'adns_types'
                  ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/40'
                  : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border-slate-700'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>2. Types of Advanced DNS (ADNS) Records (8)</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('pointing_reverse_zone')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border ${
                subTab === 'pointing_reverse_zone'
                  ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/40'
                  : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border-slate-700'
              }`}
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              <span>3. Domain Pointing, Reverse DNS &amp; Zone Files</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 1: HOW DNS WORKS & ADNS PURPOSE */}
      {(isSearching ? matchesHowItWorks : subTab === 'how_it_works') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-slate-800/80 border border-cyan-500/30 rounded-xl p-5 space-y-3">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <Globe className="w-4 h-4 text-cyan-400" />
              <span>How DNS (Domain Name System) Works</span>
            </h4>
            <p className="text-xs text-slate-200 leading-relaxed">
              DNS associates your <strong className="text-white">domain name</strong> with an assigned <strong className="text-cyan-300">IP address</strong>—functioning like a <strong>phone directory for the internet</strong> that matches human-readable domain names to server IP addresses.
            </p>
            <ol className="list-decimal list-inside text-xs text-slate-200 space-y-1.5 bg-slate-900/60 p-3.5 rounded-lg border border-slate-700/70 leading-relaxed">
              <li>User types a domain name into their web browser.</li>
              <li>The browser searches DNS for the IP address assigned to that domain.</li>
              <li>Once the IP address is located, the browser populates and loads the website.</li>
              <li>DNS servers point the domain name to the hosting provider—<strong>Nameservers must be set up</strong> for visitors to view the website.</li>
            </ol>
          </div>

          <div className="bg-slate-800/80 border border-indigo-500/30 rounded-xl p-5 space-y-3">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <Server className="w-4 h-4 text-indigo-400" />
              <span>What Advanced DNS (ADNS) Records Do</span>
            </h4>
            <p className="text-xs text-slate-200 leading-relaxed">
              Advanced DNS (ADNS) records are individual configuration records inside the Domain Name System stored on DNS servers. Managing these records allows you to:
            </p>
            <ul className="space-y-2 text-xs text-slate-200 bg-slate-900/60 p-3.5 rounded-lg border border-slate-700/70">
              <li className="flex items-start gap-2">
                <span className="text-cyan-400 font-bold">&bull;</span>
                <span><strong>Point your domain or email</strong> to another service or provider.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-cyan-400 font-bold">&bull;</span>
                <span><strong>Change your IP address</strong> (web host or server migration).</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-cyan-400 font-bold">&bull;</span>
                <span><strong>Modify where your emails are sent</strong> via MX and routing records.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-cyan-400 font-bold">&bull;</span>
                <span><strong>Increase email and DNS security</strong> (DKIM, CAA, SPF, DMARC).</span>
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* TAB 2: 8 TYPES OF ADVANCED DNS (ADNS) RECORDS */}
      {(isSearching ? matchesAdns : subTab === 'adns_types') && (
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-cyan-400" />
              <span>Types of Advanced DNS (ADNS) Records</span>
            </h4>
            <span className="text-[11px] text-slate-400">
              Showing {matchingAdnsRecords.length} of {ADNS_RECORD_TYPES.length} ADNS record types
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-700 text-slate-400 uppercase text-[10px] tracking-wider">
                  <th className="py-2 pr-3 font-semibold">Record Type</th>
                  <th className="py-2 px-3 font-semibold">Full Name</th>
                  <th className="py-2 px-3 font-semibold">Definition &amp; Purpose</th>
                  <th className="py-2 px-3 font-semibold">Example Host &amp; Value</th>
                  <th className="py-2 pl-2 font-semibold text-right">Copy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/60">
                {matchingAdnsRecords.map(rec => (
                  <tr key={rec.type} className="hover:bg-slate-750/40">
                    <td className="py-2.5 pr-3 font-bold text-cyan-300 whitespace-nowrap">{rec.type}</td>
                    <td className="py-2.5 px-3 font-semibold text-white whitespace-nowrap">{rec.fullName}</td>
                    <td className="py-2.5 px-3 text-slate-300 leading-relaxed">{rec.purpose}</td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-sky-300">
                      <div className="text-slate-400">Host: {rec.exampleHost}</div>
                      <div className="break-all">{rec.exampleValue}</div>
                    </td>
                    <td className="py-2.5 pl-2 text-right">
                      <button
                        type="button"
                        onClick={() => handleCopy(`${rec.type} (${rec.exampleHost}): ${rec.exampleValue}`, rec.type)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-900 hover:bg-slate-700 text-cyan-300 border border-slate-600 text-[10px] font-semibold transition-colors"
                      >
                        <Copy className="w-3 h-3" /> Copy
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: DOMAIN POINTING & REDIRECTING, REVERSE DNS & ZONE FILES */}
      {(isSearching ? matchesPointingReverseZone : subTab === 'pointing_reverse_zone') && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-800/80 border border-sky-500/30 rounded-xl p-5 space-y-2.5">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <ArrowRightLeft className="w-4 h-4 text-sky-400" />
              <span>Domain Pointing &amp; Redirecting</span>
            </h4>
            <p className="text-xs text-slate-200 leading-relaxed">
              You don&apos;t always need to edit individual Advanced DNS records:
            </p>
            <ul className="list-disc list-inside text-xs text-slate-300 space-y-1.5 leading-relaxed">
              <li>
                <strong className="text-white">301 Redirect / Domain Pointers:</strong> Ideal for simpler tasks—forwarding all traffic cleanly from one domain to another without editing individual records.
              </li>
              <li>
                <strong className="text-sky-300">Direct ADNS Management:</strong> Required when customers need fine-tuned control (splitting website IP, email MX, subdomains, TXT/CAA/SRV).
              </li>
            </ul>
          </div>

          <div className="bg-slate-800/80 border border-amber-500/30 rounded-xl p-5 space-y-2.5">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <Shield className="w-4 h-4 text-amber-400" />
              <span>Reverse DNS (rDNS / PTR)</span>
            </h4>
            <p className="text-xs text-slate-200 leading-relaxed">
              <strong>Reverse DNS</strong> works in the exact opposite direction of standard DNS:
            </p>
            <div className="bg-slate-900/60 border border-slate-700/70 rounded-lg p-3 text-xs text-slate-300 leading-relaxed space-y-1.5">
              <div>&bull; Instead of domain &rarr; IP address, an <strong>IP address is entered</strong> and a search is initiated to find the <strong>domain name assigned to that IP address</strong>.</div>
              <div>&bull; Commonly checked by receiving mail servers to verify server identity and reduce spam blocking.</div>
            </div>
          </div>

          <div className="bg-slate-800/80 border border-emerald-500/30 rounded-xl p-5 space-y-2.5">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <FileCode2 className="w-4 h-4 text-emerald-400" />
              <span>Zone Files</span>
            </h4>
            <p className="text-xs text-slate-200 leading-relaxed">
              What is a DNS <strong>Zone File</strong>?
            </p>
            <div className="bg-slate-900/60 border border-slate-700/70 rounded-lg p-3 text-xs text-slate-300 leading-relaxed space-y-1.5">
              <div>&bull; Zone files contain <strong>all configuration information</strong> about your domain&apos;s DNS zone and every Advanced DNS (ADNS) record.</div>
              <div>&bull; Think of it as the master text ledger defining A, AAAA, CNAME, MX, TXT, CAA, SRV, and DKIM mappings for the domain.</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
