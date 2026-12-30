import { CaseHistoryItem } from '../types';

export const DEFAULT_CASE_HISTORY: CaseHistoryItem[] = [
  {
    id: 'case-demo-1',
    agentId: 'agent-4',
    agentName: 'Dave Puno',
    createdAt: '2026-09-09T18:40:00.000Z',
    displayDate: 'Sep 9, 2026 • 6:40 PM',
    ticketNumber: 'TK-849201',
    domainName: 'greenvalleydental.com',
    callerName: 'Dr. Mark Jenkins',
    phoneNumber: '+1 (801) 555-0142',
    authn: 'Y',
    issue: 'SSL certificate expired on primary domain; browser warning NET::ERR_CERT_COMMON_NAME_INVALID preventing patient bookings.',
    resolution: 'Regenerated Let\'s Encrypt SSL via cPanel AutoSSL. Replaced expired cert, forced HTTPS rewrite in .htaccess, and confirmed valid green padlock on live browser.',
    trustpilot: 'Y',
    upsell: 'Y',
    leads: 'N',
    surveySpiel: 'Y',
    acqAmount: 0,
    renewalAmount: 1356,
    status: 'Sale Closed',
    tags: ['SSL/Security', 'cPanel/Hosting', 'Billing/Renewal'],
    rawNote: `Ticket Number: TK-849201
Phone Number: +1 (801) 555-0142
Caller's Name: Dr. Mark Jenkins
Domain Name: greenvalleydental.com
Authn: Y
Issue: SSL certificate expired on primary domain; browser warning NET::ERR_CERT_COMMON_NAME_INVALID preventing patient bookings.
Resolution: Regenerated Let's Encrypt SSL via cPanel AutoSSL. Replaced expired cert, forced HTTPS rewrite in .htaccess, and confirmed valid green padlock on live browser. Customer was also concerned about annual lapse; successfully helped renew 3-year Premium Hosting plan ($1,356).
Trustpilot: Y - Sent review link via SMS
Upsell: Y
Leads: N
Survey Spiel: Y - Pitch delivered and accepted before transfer
ACQ: $0.00
Renewal: $1,356.00`
  },
  {
    id: 'case-demo-2',
    agentId: 'agent-6',
    agentName: 'Edden-Mae Judilla',
    createdAt: '2026-09-09T17:15:00.000Z',
    displayDate: 'Sep 9, 2026 • 5:15 PM',
    ticketNumber: 'TK-849234',
    domainName: 'thecraftbakery.store',
    callerName: 'Hannah Lee',
    phoneNumber: '+1 (415) 555-0188',
    authn: 'Y',
    issue: 'WooCommerce checkout slowdown and intermittent database timeout 504 Gateway errors during peak morning traffic.',
    resolution: 'Investigated resource throttle spikes in cPanel Metrics. Optimized wp_options autoload table and pitched Cloud VPS-4 for isolated CPU/RAM. Customer converted new hosting add-on ($784 ACQ) and scheduled TL follow-up.',
    trustpilot: 'Y',
    upsell: 'Y',
    leads: 'Y',
    surveySpiel: 'Y',
    acqAmount: 784,
    renewalAmount: 553,
    status: 'Sale Closed',
    tags: ['WordPress', 'Sales/Upgrade', 'cPanel/Hosting'],
    rawNote: `Ticket Number: TK-849234
Phone Number: +1 (415) 555-0188
Caller's Name: Hannah Lee
Domain Name: thecraftbakery.store
Authn: Y
Issue: WooCommerce checkout slowdown and intermittent database timeout 504 Gateway errors during peak morning traffic.
Resolution: Investigated resource throttle spikes in cPanel Metrics. Optimized wp_options autoload table and pitched Cloud VPS-4 for isolated CPU/RAM. Customer converted new hosting add-on ($784 ACQ) and scheduled TL follow-up. Also secured 1-year domain privacy bundle ($553 REN).
Trustpilot: Y
Upsell: Y
Leads: Y - Submitted warm referral to Senior VPS Specialist
Survey Spiel: Y
ACQ: $784.00
Renewal: $553.00`
  },
  {
    id: 'case-demo-3',
    agentId: 'agent-8',
    agentName: 'Jay Ann Sumayang',
    createdAt: '2026-09-09T15:20:00.000Z',
    displayDate: 'Sep 9, 2026 • 3:20 PM',
    ticketNumber: 'TK-849289',
    domainName: 'apexlogistics-us.com',
    callerName: 'Carlos Ortiz',
    phoneNumber: '+1 (312) 555-0199',
    authn: 'Y',
    issue: 'DNS records propagation failure after registrar pointed nameservers away from custom DNS cluster.',
    resolution: 'Audited Zone Editor records. Re-added missing MX record and corrected CNAME for mail.apexlogistics-us.com. Flushed DNS cache; verified propagation on global DNS checkers.',
    trustpilot: 'Y',
    upsell: 'Y',
    leads: 'N',
    surveySpiel: 'Y',
    acqAmount: 779,
    renewalAmount: 60,
    status: 'Sale Closed',
    tags: ['DNS/Records', 'Email', 'Billing/Renewal'],
    rawNote: `Ticket Number: TK-849289
Phone Number: +1 (312) 555-0199
Caller's Name: Carlos Ortiz
Domain Name: apexlogistics-us.com
Authn: Y
Issue: DNS records propagation failure after registrar pointed nameservers away from custom DNS cluster.
Resolution: Audited Zone Editor records. Re-added missing MX record and corrected CNAME for mail.apexlogistics-us.com. Flushed DNS cache; verified propagation on global DNS checkers. Customer purchased Dedicated IP add-on package ($779 ACQ) + DNS safeguard renewal ($60).
Trustpilot: Y
Upsell: Y
Leads: N
Survey Spiel: Y - Advised on 2-question survey
ACQ: $779.00
Renewal: $60.00`
  },
  {
    id: 'case-demo-4',
    agentId: 'agent-7',
    agentName: 'Janine Candice Limbaga',
    createdAt: '2026-09-09T14:05:00.000Z',
    displayDate: 'Sep 9, 2026 • 2:05 PM',
    ticketNumber: 'TK-849312',
    domainName: 'summitaccounting.net',
    callerName: 'David Miller',
    phoneNumber: '+1 (206) 555-0177',
    authn: 'Y',
    issue: 'Google Workspace email bounce error 550: SPF DKIM validation failed when emailing outlook.com recipients.',
    resolution: 'Verified TXT record configuration in DNS Zone Editor. Added Google SPF include:_spf.google.com and updated DKIM selector record. Successfully sent test verification email.',
    trustpilot: 'Y',
    upsell: 'Y',
    leads: 'N',
    surveySpiel: 'Y',
    acqAmount: 161,
    renewalAmount: 306,
    status: 'Sale Closed',
    tags: ['Email', 'DNS/Records', 'Billing/Renewal'],
    rawNote: `Ticket Number: TK-849312
Phone Number: +1 (206) 555-0177
Caller's Name: David Miller
Domain Name: summitaccounting.net
Authn: Y
Issue: Google Workspace email bounce error 550: SPF DKIM validation failed when emailing outlook.com recipients.
Resolution: Verified TXT record configuration in DNS Zone Editor. Added Google SPF include:_spf.google.com and updated DKIM selector record. Successfully sent test verification email. Renewed Google Workspace business seat licenses ($306 REN) + backup security license ($161 ACQ).
Trustpilot: Y
Upsell: Y
Leads: N
Survey Spiel: Y
ACQ: $161.00
Renewal: $306.00`
  },
  {
    id: 'case-demo-5',
    agentId: 'agent-2',
    agentName: 'Christopher Jake Versoza',
    createdAt: '2026-09-09T11:45:00.000Z',
    displayDate: 'Sep 9, 2026 • 11:45 AM',
    ticketNumber: 'TK-849355',
    domainName: 'pacificsurfco.com',
    callerName: 'Brenda Wright',
    phoneNumber: '+1 (619) 555-0123',
    authn: 'Y',
    issue: 'WordPress site displaying white screen of death (WSOD) following automatic plugin update of Elementor Pro.',
    resolution: 'Connected via cPanel File Manager, temporarily renamed /plugins/elementor-pro/ to disable. Logged in to wp-admin, increased memory_limit to 512M in wp-config.php, reactivated latest compatible version. Site fully operational.',
    trustpilot: 'Y',
    upsell: 'Y',
    leads: 'N',
    surveySpiel: 'Y',
    acqAmount: 224,
    renewalAmount: 652,
    status: 'Sale Closed',
    tags: ['WordPress', 'cPanel/Hosting', 'Billing/Renewal'],
    rawNote: `Ticket Number: TK-849355
Phone Number: +1 (619) 555-0123
Caller's Name: Brenda Wright
Domain Name: pacificsurfco.com
Authn: Y
Issue: WordPress site displaying white screen of death (WSOD) following automatic plugin update of Elementor Pro.
Resolution: Connected via cPanel File Manager, temporarily renamed /plugins/elementor-pro/ to disable. Logged in to wp-admin, increased memory_limit to 512M in wp-config.php, reactivated latest compatible version. Site fully operational. Customer also renewed 2-year business hosting ($652 REN) + SiteLock security scan ($224 ACQ).
Trustpilot: Y
Upsell: Y
Leads: N
Survey Spiel: Y
ACQ: $224.00
Renewal: $652.00`
  },
  {
    id: 'case-demo-6',
    agentId: 'agent-boris',
    agentName: 'Boris Dabandan',
    createdAt: '2026-09-09T09:30:00.000Z',
    displayDate: 'Sep 9, 2026 • 9:30 AM',
    ticketNumber: 'TK-849399',
    domainName: 'vanguardconsulting.io',
    callerName: 'Robert Sterling',
    phoneNumber: '+1 (212) 555-0164',
    authn: 'Y',
    issue: 'Customer requested domain transfer EPP/Auth code to move 4 business domains to an external registrar.',
    resolution: 'Verified identity via SMS 2FA. Inquired about reasons for transfer; discovered customer was unaware of multi-year loyalty discount. Applied renewal promotional rate, customer decided to retain all 4 domains with us ($1,216 REN). Removed transfer lock and updated WHOIS contact.',
    trustpilot: 'Y',
    upsell: 'Y',
    leads: 'N',
    surveySpiel: 'Y',
    acqAmount: 0,
    renewalAmount: 1216,
    status: 'Sale Closed',
    tags: ['Domain Transfer', 'Billing/Renewal'],
    rawNote: `Ticket Number: TK-849399
Phone Number: +1 (212) 555-0164
Caller's Name: Robert Sterling
Domain Name: vanguardconsulting.io
Authn: Y
Issue: Customer requested domain transfer EPP/Auth code to move 4 business domains to an external registrar.
Resolution: Verified identity via SMS 2FA. Inquired about reasons for transfer; discovered customer was unaware of multi-year loyalty discount. Applied renewal promotional rate, customer decided to retain all 4 domains with us ($1,216 REN). Removed transfer lock and updated WHOIS contact.
Trustpilot: Y
Upsell: Y
Leads: N
Survey Spiel: Y
ACQ: $0.00
Renewal: $1,216.00`
  },
  {
    id: 'case-demo-8',
    agentId: 'agent-dennis',
    agentName: 'Dennis John Caruana',
    createdAt: '2026-09-09T21:15:00.000Z',
    displayDate: 'Sep 9, 2026 • 9:15 PM',
    ticketNumber: 'TK-849412',
    domainName: 'caruana-consulting.shop',
    callerName: 'Elena Rostova',
    phoneNumber: '+1 (415) 555-0199',
    authn: 'Y',
    issue: 'E-commerce merchant inquiring about expanding their catalog and needing dedicated server resources with SEO marketing.',
    resolution: 'Assisted with PHP execution limit adjustments. Identified high traffic volumes and recommended a customized VPS upgrade and custom SEO consultation. Customer agreed to have our enterprise sales team reach out; qualified and submitted official warm lead into CRM.',
    trustpilot: 'Y',
    upsell: 'Y',
    leads: 'Y',
    surveySpiel: 'Y',
    acqAmount: 0,
    renewalAmount: 0,
    status: 'Resolved',
    tags: ['E-Commerce', 'Lead / Referral', 'SEO'],
    rawNote: `Ticket Number: TK-849412
Phone Number: +1 (415) 555-0199
Caller's Name: Elena Rostova
Domain Name: caruana-consulting.shop
Authn: Y
Issue: E-commerce merchant inquiring about expanding their catalog and needing dedicated server resources with SEO marketing.
Resolution: Assisted with PHP execution limit adjustments. Identified high traffic volumes and recommended a customized VPS upgrade and custom SEO consultation. Customer agreed to have our enterprise sales team reach out; qualified and submitted official warm lead into CRM.
Trustpilot: Y
Upsell: Y
Leads: Y
Survey Spiel: Y
ACQ: $0.00
Renewal: $0.00`
  }
];
