export type GuideCategory = 'Domain' | 'Account' | 'Email' | 'Call Handling' | 'Notepad';

export type ReferenceTopicId =
  | 'brand-reference'
  | 'cloud-guide'
  | 'dns-guide'
  | 'merge-guide'
  | 'script-guide'
  | 'notepad-guide'
  | 'pop-imap-guide'
  | 'domain-management-guide'
  | 'secure-forwarding-guide'
  | 'certified-offers-guide'
  | 'premium-resale-guide'
  | 'workspace-transfer-guide'
  | 'domain-transfer-guide'
  | 'expired-domain-guide'
  | 'workspace-faq-guide';

export interface GuideStep {
  title: string;
  detail: string;
}

export interface GuideDefinition {
  id: string;
  title: string;
  reference?: ReferenceTopicId;
  acf?: boolean;
  receiving?: boolean;
  authentication?: boolean;
  symptoms?: string[];
  steps?: GuideStep[];
  followUp?: string;
  escalation?: string;
}

export const GUIDE_CATEGORIES: Array<{ id: GuideCategory; label: string }> = [
  { id: 'Domain', label: 'Domain' },
  { id: 'Account', label: 'Account' },
  { id: 'Email', label: 'Email' },
  { id: 'Call Handling', label: 'Call Handling' },
  { id: 'Notepad', label: 'Agent Notepad' }
];

export const BENGALS_GUIDES: Record<GuideCategory, GuideDefinition[]> = {
  Domain: [
    { id: 'domain-management', title: 'Domain name management', reference: 'domain-management-guide' },
    { id: 'domain-expiration', title: 'Domain expiration, renewal & redemption', reference: 'expired-domain-guide' },
    { id: 'domain-transfers', title: 'Domain transfers, status codes & locks', reference: 'domain-transfer-guide' },
    { id: 'secure-forwarding', title: 'Secure Domain Forwarding', reference: 'secure-forwarding-guide' },
    { id: 'certified-offers', title: 'Certified Offer Service', reference: 'certified-offers-guide' },
    { id: 'premium-resale', title: 'Premium Resale Domains', reference: 'premium-resale-guide' },
    { id: 'advanced-dns', title: 'Advanced DNS, pointing & zone files', reference: 'dns-guide' },
    {
      id: 'domain-dns-issue',
      title: 'Domain or DNS issue',
      symptoms: ['The domain is inactive, the website no longer loads, or a DNS change is pending.'],
      steps: [
        {
          title: 'Verify the domain status',
          detail: 'Authenticate the customer before account-specific troubleshooting. Confirm the exact domain, registration status, and any pending renewal.'
        },
        {
          title: 'Check authoritative DNS',
          detail: 'Confirm the nameservers and current record values. Compare them with the values provided for the affected service.'
        },
        {
          title: 'Confirm timing and scope',
          detail: 'Record when the change was made and what fails. Use the current support guidance for propagation and service-specific routing.'
        }
      ],
      escalation: 'If the issue persists after the applicable checks, document the domain, affected records, timing, and test results. Follow the current domain support workflow.'
    }
  ],
  Account: [
    {
      id: 'account-acf',
      title: 'Account access / ACF',
      acf: true,
      symptoms: [
        'Customer needs to regain account access.',
        'A previous ACF case is closed, or a primary email update has not appeared.'
      ],
      steps: [
        {
          title: 'Confirm whether the account has a domain name',
          detail: 'For an account without a domain name, use GSR → Change Forms to help the customer regain access. Skip the ACF form in this scenario.'
        },
        {
          title: 'Identify which email address needs to change',
          detail: 'Primary Email Address Change applies to the account or login email. Domain Registrant Email Change applies to the domain’s WHOIS registrant email.'
        },
        {
          title: 'Check whether the primary email update is missing despite account access',
          detail: 'If the customer can access the account but the updated primary email is not reflected, create an Escalation Ticket. Skip ACF chat for this sync issue.'
        },
        {
          title: 'Check the existing ACF case status',
          detail: 'If the previous ACF case is closed, generate and send a new ACF link to start a new case. The form above is the general ACF entry point.'
        }
      ],
      escalation: 'For a missing primary email update when the customer still has account access, create an Escalation Ticket. For an ACF review, reference the ACF ticket number (ACF-…) and quote the 24–48 business-hour review SLA.'
    },
    {
      id: 'account-login',
      title: 'Account login or access issue',
      symptoms: ['The customer cannot sign in, reset their password, or access their primary email.'],
      steps: [
        {
          title: 'Identify the access issue',
          detail: 'Confirm the login page, exact error, and whether the customer can access the primary email.'
        },
        {
          title: 'Follow authentication and recovery',
          detail: 'Use the approved verification process before troubleshooting account-specific details. Use the approved identity verification or primary email change workflow if standard recovery is unavailable.'
        },
        {
          title: 'Confirm the outcome',
          detail: 'If the customer regains access, ask them to confirm they can sign in. If recovery is pending, recap the next step.'
        }
      ],
      escalation: 'Follow the current account recovery workflow for unresolved cases. Document the verification outcome and the next step without recording passwords or one-time codes.'
    },
    { id: 'brand-migration', title: 'Supported brands & migration status', reference: 'brand-reference' },
    { id: 'account-merging', title: 'Business, personal & account merging', reference: 'merge-guide' }
  ],
  Email: [
    {
      id: 'email-receiving',
      title: 'Email receiving issues',
      receiving: true,
      symptoms: [
        'Incoming messages are missing from webmail or the mail client.',
        'Messages appear in the Inbox and then immediately disappear.',
        'Platform checks or the active VOC may be needed to determine the next step.'
      ],
      steps: [
        { title: 'Verify DNS and provisioning', detail: 'Check relevant MX, A, and TXT records against the expected email platform.' },
        { title: 'Check for recent DNS changes', detail: 'Confirm when MX or nameservers changed. Check live DNS and allow for TTL.' },
        { title: 'Verify account standing', detail: 'Authenticate before viewing account details. Check for billing or suspension flags in PEGA or CSR-Tools.' },
        { title: 'Verify domain status', detail: 'Confirm the domain is active and check for expiration, redemption, or holds.' },
        { title: 'Verify mailbox age and status', detail: 'Check that the license is active and unexpired. New mailboxes can take up to four hours to provision.' },
        { title: 'Check whether the sender received a bounceback', detail: 'Capture the exact SMTP error code and message.' },
        { title: 'Request a copy of the bounceback', detail: 'Collect the full bounceback and relevant headers for troubleshooting or escalation.' },
        { title: 'Send a fresh test message to webmail', detail: 'Check whether it arrives directly in the Inbox.' },
        { title: 'Identify how the customer reads mail', detail: 'Record whether they use webmail, Outlook, Apple Mail, Thunderbird, or a mobile app.' },
        { title: 'Determine whether the issue is client-only', detail: 'If webmail works, check client sync, authentication, IMAP/POP settings, and SSL settings against the platform guide.' },
        { title: 'Check the email platform', detail: 'OXCloud → CMC. Roundcube or Standard Email → CSFE. OX → PCP.' },
        { title: 'Check webmail quota', detail: 'Confirm whether the mailbox has available storage.' },
        { title: 'Review webmail and client filters', detail: 'Look for rules that move or delete new messages.' },
        { title: 'Check whether forwarding keeps a copy', detail: 'Confirm how the forwarding rule handles the original Inbox copy.' },
        { title: 'Check for messages that appear and disappear', detail: 'Determine whether a POP client removes its copy from the server.' },
        { title: 'Check delivery latency', detail: 'Look for queued delivery, temporary greylisting, or throttling.' },
        { title: 'Check active VOC and determine escalation', detail: 'Use the active VOC if one applies. If checks are complete and webmail still cannot receive, escalate through the current workflow.' }
      ],
      escalation: 'If all checks are complete and webmail still does not receive mail, escalate through the current support workflow. If there is an active VOC, follow its current guidance.'
    },
    {
      id: 'email-auth',
      title: 'Email authentication (SPF, DKIM & DMARC)',
      authentication: true,
      symptoms: [
        'Outbound mail lands in spam, fails authentication, or returns an SMTP rejection such as 550 5.7.26.',
        'A new sending platform or stricter DMARC policy affects delivery.'
      ],
      steps: [
        { title: 'Locate authoritative DNS', detail: 'Check the domain’s nameservers. Publish or correct records at the active DNS host.' },
        { title: 'Resolve SPF permanent errors', detail: 'Merge approved senders into one SPF policy and keep DNS-querying mechanisms and modifiers within the 10-lookup limit.' },
        { title: 'Check DKIM selectors and signing', detail: 'Use the provider-issued record values. Check for doubled domain suffixes and enable signing after the provider verifies DNS.' },
        { title: 'Check third-party alignment before enforcing DMARC', detail: 'Include approved CRM, invoice, newsletter, and website senders in the audit. Verify each has at least one aligned authentication method before tightening policy. Review Authentication-Results or Gmail Show original for SPF, DKIM, DMARC, and alignment.' },
        { title: 'Collect evidence for escalation', detail: 'Capture authoritative DNS results, provider verification status, bounce details, and relevant headers. Route according to SOS DEAM/WSH scope.' }
      ],
      escalation: 'If live DNS resolves correctly and the provider still rejects or cannot verify mail after DNS caches have refreshed, document the checks and follow the current SOS routing.'
    },
    { id: 'cloud-mail', title: 'Cloud Mail support & deleted mail recovery', reference: 'cloud-guide' },
    { id: 'pop-imap', title: 'POP3 & IMAP email setup', reference: 'pop-imap-guide' },
    { id: 'workspace-transfer', title: 'Google Workspace reseller transfer', reference: 'workspace-transfer-guide' },
    { id: 'workspace-faq', title: 'Google Workspace FAQ', reference: 'workspace-faq-guide' },
    {
      id: 'email-sending',
      title: 'Email sending issues',
      symptoms: ['Outgoing messages fail, remain in the Outbox, or return an error.'],
      steps: [
        { title: 'Capture the sending error', detail: 'Record the exact error and whether one recipient or multiple recipients are affected.' },
        { title: 'Test from webmail', detail: 'Compare the webmail test with the mail client. If only the client fails, check its outgoing mail settings against the current platform guide.' },
        { title: 'Confirm delivery or capture the bounceback', detail: 'Ask whether the test arrived. Save the relevant error and timestamp if it failed.' }
      ],
      escalation: 'Document the platform, error, and test results. Follow the current email support workflow or active VOC guidance.'
    }
  ],
  'Call Handling': [
    {
      id: 'qa-call-flow',
      title: 'QA call flow & Cebu Quality Policy',
      symptoms: [
        'Use this checklist for live calls, call reviews, and coaching.',
        'QA reference: Cebu Quality Policy, September 2026, and the team’s trained opening and closing flow.'
      ],
      steps: [
        { title: 'Open with greeting, brand, and your name', detail: 'Use the trained opening. Ask for the caller’s name, acknowledge their concern, and state how you intend to help.' },
        { title: 'Authenticate before discussing the account', detail: 'Use the trained verification process and approved tool. Before verification, avoid confirming, denying, or hinting at account details. Use the approved self-service path for account-level changes.' },
        { title: 'Investigate and take ownership', detail: 'Use the correct tools to verify facts within scope. Once authenticated, share relevant findings that policy allows you to disclose, and ask the customer to confirm what you cannot verify. Follow the trained troubleshooting process and check for applicable VOC guidance.' },
        { title: 'Manage hold and silence', detail: 'Ask permission, explain the reason, and quote one to two minutes. If you need more time, check back by the two-minute mark and repeat the check-in as needed. Thank the customer when you return. If active work will cause more than 20 seconds of silence, explain what you’re doing and remind them you’re still available.' },
        { title: 'Document accurately and on time', detail: 'Record the issue, actions taken, outcome and next steps. Use the correct category and subcategory. Document during the call and complete notes within two minutes after it ends. Request supervisor approval if complex notes require extra time.' },
        { title: 'Transfer or escalate to the correct team', detail: 'Explain the reason and destination, obtain permission, create and attach the case before transferring, and provide the case ID. Follow the trained transfer method. For offline escalation, verify the account, document the work, and give the customer the reference and expected timeframe.' },
        { title: 'Recap and confirm the outcome', detail: 'Summarize the work and ask whether the issue has been resolved. Explain any remaining steps, who owns them, and the expected timing. Ask whether the customer needs further assistance.' },
        { title: 'Give the eligible survey invitation and close', detail: 'Use the trained survey spiel and branded closing. Keep the invitation neutral and skip the end-of-call survey for private-label accounts. Follow the trained disconnect flow within 10 seconds of closing.' },
        { title: 'Recover an accidental disconnection', detail: 'Immediately attempt a callback to the incoming number. If another call arrives before you can call back, send the approved disconnection email through Pega. Follow the trained voicemail wording when appropriate.' },
        { title: 'Follow the no-response opening flow', detail: 'Give the opening three times if the caller never responds, allowing 10 seconds after each attempt. Then give the departmental closing with the callback number and disconnect through the trained process.' }
      ],
      followUp: 'When to involve leadership',
      escalation: 'Alert your supervisor promptly if you encounter suspicious verification behavior or connection issues. Use the internal supervisor request process and confirm any policy exceptions with leadership.'
    },
    { id: 'call-scripts', title: 'FCR, survey, outage & sales scripts', reference: 'script-guide' },
    {
      id: 'survey-transfer',
      title: 'Survey transfer protocol',
      symptoms: [
        'Customer disconnects before the survey introduction.',
        'The survey transfer drops or fails to start in the telephony bar.',
        'Transfer to Survey is below the 50% target.'
      ],
      steps: [
        { title: 'Introduce the survey early', detail: '“I’ll be happy to assist you today. At the end of the call, there will be a brief two-question survey about my service.”' },
        { title: 'Confirm resolution', detail: '“Have I fully resolved all your questions and concerns today?”' },
        { title: 'Use the official survey handoff script for eligible calls', detail: '“After this call, once you are routed to the survey, a quick survey will start right away where you can rate how I assisted you today, with 5 being the highest score.”' },
        { title: 'Start the survey transfer', detail: 'Skip the EOC survey for private-label accounts. For eligible calls, use the designated Survey Transfer control and follow the trained disconnect flow within 10 seconds of closing.' }
      ],
      followUp: 'When the transfer fails',
      escalation: 'Document whether the transfer failed to start or dropped, and follow the current telephony support procedure.'
    },
    {
      id: 'lead-generation',
      title: 'Lead generation & opportunity logging',
      symptoms: [
        'A customer expressed interest, but the lead did not appear in the running tally.',
        'The opportunity is Pending or unassigned in CRM.',
        'The agent needs to choose between Acquisition and Renewal.'
      ],
      steps: [
        { title: 'Listen for lead opportunities', detail: 'During troubleshooting, listen for plans to add licenses or team members, upgrade hardware, or renew an upcoming contract.' },
        { title: 'Transition naturally', detail: '“Since you mentioned needing more capacity, I can connect you with our specialist or check the acquisition rate available to you today.”' },
        { title: 'Capture verified contact details', detail: 'Confirm the primary phone number, decision-maker’s email, and best callback time.' },
        { title: 'Submit the CRM opportunity', detail: 'In CRM / PEGA, select Create Opportunity. Choose Acquisition or Renewal for Lead Type and submit before dispositioning the call.' }
      ],
      followUp: 'When a lead is missing',
      escalation: 'Check the opportunity status and assignment if the lead is Pending, unassigned, or missing from the tally.'
    },
    {
      id: 'supervisor-escalation',
      title: 'Supervisor escalation & de-escalation',
      symptoms: [
        'The customer demands a supervisor or manager.',
        'A repeat caller has three or more unresolved tickets within 48 hours.',
        'The customer threatens legal action or a regulatory complaint.'
      ],
      steps: [
        { title: 'Acknowledge and validate', detail: '“I understand how frustrating this has been, and I want to personally make sure we resolve this for you.”' },
        { title: 'Apply the two-attempt de-escalation rule', detail: 'Explain what you can do to resolve the issue and make up to two resolution attempts before initiating the transfer, where applicable.' },
        { title: 'Ask permission for a short hold', detail: 'If the customer still requests a supervisor, say: “May I place you on a brief hold for one to two minutes while I brief my supervisor on what we’ve discussed?” Keep the hold within two minutes.' },
        { title: 'Brief the floor supervisor before transferring', detail: 'Use internal chat to share the Customer Account ID, issue summary, and the solution already attempted.' }
      ],
      escalation: 'Follow the current supervisor escalation workflow. For legal or regulatory concerns, follow the applicable internal routing guidance.'
    }
  ],
  Notepad: [
    { id: 'agent-notepad', title: 'Agent Notepad & Case History', reference: 'notepad-guide' }
  ]
};

export const WEBMAIL_ISOLATION_RESULTS: Record<string, string> = {
  yes: 'If the message is missing only in the mail client, check client sync, settings, and rules.',
  no: 'Continue with the platform and mailbox checks. Follow the escalation path if webmail still does not receive mail.',
  vanished: 'Check whether a POP client removes the server copy. Review filters and forwarding as well.'
};

export const ACF_SCENARIO_ROUTES: Record<string, string> = {
  noDomain: 'Use GSR → Change Forms for account recovery. Skip the ACF form.',
  sync: 'Create an Escalation Ticket for the missing update. Skip ACF chat.',
  closed: 'Generate and send a new ACF link to start a new case.',
  emailType: 'For the login or account email, use Primary Email Address Change. For the WHOIS registrant email, use Domain Registrant Email Change.'
};

export const ACF_FORM_URL = 'https://networksolutions.com/my-account/account-recovery-new';

export function buildAcfCustomerNote(path: 'primary' | 'registrant'): string {
  const pathLine =
    path === 'primary'
      ? 'Choose Primary Email Address Change (PER / PCR) to update the primary email for Account Manager.'
      : 'Choose Domain Registrant Email Address Change. If you are the legal registrant, select Domain Owner / Registrant.';
  return [
    `Open the Account Recovery Form: ${ACF_FORM_URL}`,
    `Enter a domain on your account and continue. ${pathLine}`,
    'Complete the contact details and upload the requested full-page documents. If photo ID is requested, use a legible, unexpired physical ID in full color. If recent statements or bills are requested, use documents dated within 90 days. The file limit is 40 MB.',
    'After you submit, open the separate ID Verification email and complete the verification using its link. Your request will be reviewed after verification is complete. The review timeframe is 24–48 business hours.'
  ].join('\n\n');
}

export const AUTH_PROVIDERS = [
  {
    provider: 'Google Workspace',
    spf: 'include:_spf.google.com',
    dkim: 'In Google Admin, find Gmail → Authenticate email. Generate the provider key, publish the selector TXT, and start authentication.'
  },
  {
    provider: 'Microsoft 365',
    spf: 'include:spf.protection.outlook.com',
    dkim: 'In Microsoft Defender, find Email authentication settings → DKIM. Publish both provider-issued CNAME targets, then enable signing.'
  },
  {
    provider: 'Network Solutions Pro Email / hosted cPanel',
    spf: 'Use the values supplied in Account Manager or cPanel Email Deliverability.',
    dkim: 'Check Account Manager email or DNS settings, or cPanel Email Deliverability → Manage.'
  },
  {
    provider: 'Third-party senders',
    spf: 'Merge an authorized include into the existing SPF policy when the vendor requires it.',
    dkim: 'Use the vendor’s domain authentication wizard for the required TXT or CNAME records.'
  }
];

export const AUTH_DNS_EXAMPLES = [
  {
    title: 'SPF TXT · host @',
    code: 'v=spf1 include:_spf.google.com include:spf.protection.outlook.com ~all',
    note: 'Example only for domains using both providers. Keep one SPF record per sending domain. Add only authorized senders. Review enforcement after verifying every legitimate source.'
  },
  {
    title: 'DKIM TXT · host selector._domainkey',
    code: 'v=DKIM1; k=rsa; p=PROVIDER_PUBLIC_KEY',
    note: 'Replace the selector and value with the exact data supplied by the sending provider.'
  },
  {
    title: 'Microsoft 365 DKIM CNAME · two hosts',
    code: 'selector1._domainkey → PROVIDER_TARGET_1\nselector2._domainkey → PROVIDER_TARGET_2',
    note: 'Copy both exact CNAME targets from Microsoft Defender for this tenant. Enable DKIM after both resolve.'
  },
  {
    title: 'DMARC monitoring TXT · host _dmarc',
    code: 'v=DMARC1; p=none; rua=mailto:dmarc-reports@example.com',
    note: 'Replace the reporting address with an approved mailbox. Monitor aggregate reports to inventory legitimate senders.'
  },
  {
    title: 'DMARC enforcement TXT · host _dmarc',
    code: 'v=DMARC1; p=quarantine; rua=mailto:dmarc-reports@example.com',
    note: 'Replace the reporting address. Move to quarantine or reject only after the approved senders are verified and aligned.'
  }
];

export const DNS_RECORD_ENTRIES = [
  { entry: 'A', fullName: 'IPv4 address', purpose: 'Maps a domain or hostname to an IPv4 address.', host: 'Host: @ or www', value: '192.0.2.10' },
  { entry: 'AAAA', fullName: 'IPv6 address', purpose: 'Maps a domain or hostname to an IPv6 address.', host: 'Host: @ or host', value: '2001:db8::10' },
  { entry: 'CAA', fullName: 'Certification Authority Authorization', purpose: 'Specifies which certificate authorities may issue certificates for a domain.', host: 'Host: @', value: '0 issue "letsencrypt.org"' },
  { entry: 'CNAME', fullName: 'Canonical name', purpose: 'Makes a hostname an alias of another hostname.', host: 'Host: www', value: 'example.com' },
  { entry: 'DKIM', fullName: 'DomainKeys Identified Mail', purpose: 'Publishes verification data for outgoing signatures using TXT or CNAME, as required by the provider.', host: 'Host: selector._domainkey', value: 'v=DKIM1; k=rsa; p=PROVIDER_PUBLIC_KEY' },
  { entry: 'MX', fullName: 'Mail exchanger', purpose: 'Routes incoming mail to the mail server. Lower preference numbers have higher priority.', host: 'Host: @ (priority 10)', value: 'mail.example.com' },
  { entry: 'SRV', fullName: 'Service', purpose: 'Identifies a service endpoint and specifies priority, weight, port, and target.', host: 'Host: _sip._tls', value: '100 1 443 sipdir.online.lync.com' },
  { entry: 'TXT', fullName: 'Text', purpose: 'Stores text for ownership verification and policies such as SPF or DMARC.', host: 'Host: @ or _dmarc', value: 'v=spf1 include:_spf.google.com ~all' }
];

export const BRAND_MIGRATION_ROWS = [
  {
    brand: 'Network Solutions',
    status: 'Primary umbrella brand',
    details: 'Target platform and brand in CSR-Tools. Customers sign in at networksolutions.com.',
    routing: 'Brand: Network Solutions (Netsol tenant in CSR-Tools).'
  },
  {
    brand: 'Web.com',
    status: 'Transition began in 2025',
    details: 'Transition to Network Solutions with existing products, pricing, and billing cycles retained.',
    routing: 'PEGA: Migrated From Web.com and Old Customer ID. CSR-Tools: MIGRATED ACCOUNT banner.'
  },
  {
    brand: 'Register.com',
    status: 'Consolidating under Network Solutions',
    details: 'Existing non-monthly renewal timing stays at 75 and 30 days.',
    routing: 'Migrated From: Register.com flag in PEGA and CSR-Tools.'
  },
  {
    brand: 'Domain.com',
    status: 'Consolidating under Network Solutions',
    details: 'Existing renewal timing stays at 45 and 15 days.',
    routing: 'Migrated From: Domain.com flag in PEGA and CSR-Tools.'
  },
  {
    brand: 'MyDomain',
    status: 'Partnered and migrated',
    details: 'Legacy product support is retained.',
    routing: 'Migrated From flag. Eligible accounts show a Platinum flag in CSR-Tools.'
  },
  {
    brand: 'Dotster',
    status: 'Partnered and migrated',
    details: 'Legacy product support is retained.',
    routing: 'Migrated From flag. Eligible accounts show a Platinum flag in CSR-Tools.'
  },
  {
    brand: 'British Telecom (BT) Domains',
    status: 'Migration scheduled for Jan 8, 2026',
    details: 'Migration to Network Solutions retail accounts. Renewals on or after Feb 8, 2026 go through Network Solutions.',
    routing: 'Before Jan 8, 2026, callers were directed to BT support by chat or phone.'
  }
];

export const RENEWAL_CYCLE_ROWS = [
  { type: 'New accounts after consolidation', scope: 'All brands (Web.com cycle)', firstNotice: '50 days', prebill: '20 days', monthly: 'First attempt on due date' },
  { type: 'Existing customers', scope: 'Web.com', firstNotice: '50 days', prebill: '20 days', monthly: 'First attempt on due date' },
  { type: 'Existing customers', scope: 'Network Solutions', firstNotice: '105 days', prebill: '60 days', monthly: 'First attempt on due date' },
  { type: 'Existing customers', scope: 'Register.com', firstNotice: '75 days', prebill: '30 days', monthly: 'First attempt on due date' },
  { type: 'Existing customers', scope: 'Domain.com', firstNotice: '45 days', prebill: '15 days', monthly: 'First attempt on due date' }
];

export const BRAND_CONSOLIDATION_FAQS = [
  {
    q: 'How do customers log in after migration?',
    a: 'Sign in at networksolutions.com with current credentials. Customers whose User ID changed because of a duplicate across brands were notified by email.'
  },
  {
    q: 'Who received migration notices?',
    a: 'Consolidation communications went only to the Primary Contact on the account.'
  },
  {
    q: 'Can customers merge accounts or User IDs?',
    a: 'Customers can merge accounts. User ID merging was unavailable immediately after consolidation and listed as a follow-up. The receiving account keeps its renewal schedule.'
  },
  {
    q: 'What happens to products, pricing, coupons, and billing cycles?',
    a: 'Existing products, pricing, and billing cycles continue without service interruption. New accounts follow the Web.com cycle. Existing accounts keep their original renewal timing, including for new purchases under those accounts. Post-consolidation coupons carry Network Solutions branding.'
  },
  {
    q: 'Do registrar details, WHOIS, or DLR change?',
    a: 'Existing registrar details and WHOIS contacts remain. Registrant details may differ from the account holder. Legacy Web customers with Domain Level Registrant (DLR) editing retain it. Existing Netsol customers did not gain DLR editing at consolidation. New Netsol accounts can edit domain-level registrant details.'
  },
  {
    q: 'What are the domain redemption fees?',
    a: 'CSR-Tools: $350. Hermes: $299. The $199 Hermes rate is subject to availability and leadership approval.'
  },
  {
    q: 'How are support teams and repeat callers handled?',
    a: 'DEAM handles domains, DNS, email, and account management. WSH handles websites, SSL/security, and hosting. RETBILL handles billing, retention, and refunds. Follow the SOS scope for your team. All agents handle repeat callers without a repeats queue transfer.'
  },
  {
    q: 'How do Hermes, Siteplus, Platinum, and Braveheart work?',
    a: 'Migrated Hermes customers may still see Web in Account Manager. Route to WSH or RETBILL based on the contact reason. Siteplus reflects Web.com features, including AI, for Website Builder customers. Eligible MyDomain and Dotster accounts show a Platinum flag in CSR-Tools. Braveheart remains available through Reseller Relationship links for Tucows and eNom.'
  }
];

export interface ScriptEntry {
  id: string;
  title: string;
  whenToUse: string;
  script: string;
  deliveryTip: string;
}

export interface ScriptGroup {
  name: string;
  scripts: ScriptEntry[];
}

export const CALL_SCRIPT_GROUPS: ScriptGroup[] = [
  {
    name: 'First Call Resolution (FCR)',
    scripts: [
      {
        id: 'call-script-1',
        title: 'Escalated case',
        whenToUse: 'After sending a documented case to a specialist team.',
        script: 'I’ve escalated your case to our specialist team and documented what we tried today. They have the information they need to investigate. If they need anything else, they’ll contact you using the details on your case.',
        deliveryTip: 'Give the case number and confirmed follow-up expectations.'
      },
      {
        id: 'call-script-2',
        title: 'DNS, website, or email propagation',
        whenToUse: 'After verifying the requested DNS changes were published.',
        script: 'I’ve confirmed that the requested changes have been made. DNS caches can refresh at different times, so you may see inconsistent results while the changes propagate. The expected window can be up to 24 to 48 hours, depending on the change.',
        deliveryTip: 'Confirm the current guidance for the record and explain whether any action is still needed.'
      },
      {
        id: 'call-script-3',
        title: 'Account Recovery Form',
        whenToUse: 'When the approved recovery path requires an ACF.',
        script: 'Please complete the Account Recovery Form with the required information. After submitting it, complete identity verification using the separate email link. The Account Recovery Team will review the request and contact you at the email address you provide if more information is needed.',
        deliveryTip: 'Remind the customer to check Inbox and Spam.'
      },
      {
        id: 'call-script-4',
        title: 'Email configuration',
        whenToUse: 'After providing the platform-specific settings and setup guide.',
        script: 'I’ve provided the correct mail server settings and the step-by-step setup guide for your email app. If you see an error after following the guide, please share the message so we can help you with the next step.',
        deliveryTip: 'Send the official article and verified server settings before closing.'
      },
      {
        id: 'call-script-5',
        title: 'Managed Technical Services is closed',
        whenToUse: 'When the issue is in MTS scope and the team is unavailable.',
        script: 'Your request needs Managed Technical Services because they have the tools for this issue. They’re currently closed. Their next available hours are [hours and time zone]. Please contact us during those hours so we can route you to the right team.',
        deliveryTip: 'Confirm MTS scope and read back the hours and time zone.'
      },
      {
        id: 'call-script-6',
        title: 'Website already published',
        whenToUse: 'When publication is confirmed but the customer sees an older version.',
        script: 'I’ve confirmed that the updated site was published. Let’s check it in a private browser window. If the new version appears there, the previous version was likely cached. If it still doesn’t appear, we’ll check the next likely cause.',
        deliveryTip: 'Offer a hard refresh or private-window test while still on the call.'
      },
      {
        id: 'call-script-7',
        title: 'Domain transfer initiated',
        whenToUse: 'After checking that the transfer request is in progress.',
        script: 'I’ve confirmed that the transfer request is in progress. The current and receiving registrars are handling the transfer. Please watch for any verification requests from either registrar. The expected timeframe for this transfer is [verified timeframe].',
        deliveryTip: 'Confirm status and applicable timing before quoting a window.'
      },
      {
        id: 'call-script-8',
        title: 'Renewal completed',
        whenToUse: 'After verifying payment, active status, and the new expiration date.',
        script: 'I’ve confirmed that your renewal was processed and the service is active. Your new expiration date is [date] and your receipt reference is [reference]. It may take a little time for the updated details to appear everywhere in the account.',
        deliveryTip: 'Read back the expiration date and receipt reference.'
      },
      {
        id: 'call-script-9',
        title: 'Pending escalation',
        whenToUse: 'When a customer follows up on an open case.',
        script: 'Your case is with the team handling the investigation. We’ve already shared the information they need. If they need more details, they’ll contact you directly. Your case reference is [case ID].',
        deliveryTip: 'Confirm the case status before speaking and share the reference.'
      },
      {
        id: 'call-script-10',
        title: 'Universal FCR assurance',
        whenToUse: 'When the completed action is expected to resolve the issue.',
        script: 'Based on the details provided, this should fully resolve the issue and get things sorted.',
        deliveryTip: 'Use the closer when supported by the confirmed outcome. For pending work, recap ownership and next steps.'
      }
    ]
  },
  {
    name: 'Official post-call survey',
    scripts: [
      {
        id: 'call-script-11',
        title: 'Direct survey routing',
        whenToUse: 'Immediately before routing the customer to the automated survey.',
        script: 'After this call, once you are routed to the survey, a quick survey will start right away where you can rate how I assisted you today, with 5 being the highest score.',
        deliveryTip: 'Deliver the spiel, then use the Survey Transfer button and wait for the carrier tone.'
      }
    ]
  },
  {
    name: 'Outage and downtime',
    scripts: [
      {
        id: 'call-script-12',
        title: 'Receiving-email outage announcement',
        whenToUse: 'Use only when the active VOC confirms this outage.',
        script: 'We are currently experiencing a partial outage affecting receiving emails. Our team of technicians is actively investigating the issue and working toward a resolution. We apologize for any inconvenience and will provide updates as they become available.',
        deliveryTip: 'Check active VOC wording before speaking. Share an ETA only when it is officially published.'
      },
      {
        id: 'call-script-13',
        title: 'Outage escalation closing',
        whenToUse: 'After the incident ticket has been logged and escalated.',
        script: 'I’ve escalated the ticket to our specialist team. They’ll take it from here. Your ticket reference is [case ID]. We’ll share updates as they become available.',
        deliveryTip: 'Read back the ticket ID and follow the active VOC for update instructions.'
      }
    ]
  },
  {
    name: 'Referrals and lead consultations',
    scripts: [
      {
        id: 'call-script-14',
        title: 'Customer has no website yet',
        whenToUse: 'Customer asks about launching a website or buying a domain or hosting.',
        script: 'You qualify for a consultation with our sales team about planning your site, improving its performance, and attracting visitors. They can walk you through options and any applicable costs. Would you like a callback tomorrow at 9 a.m. Eastern, if available? What’s your best callback number?',
        deliveryTip: 'Confirm interest, the callback slot, and the number before logging.'
      },
      {
        id: 'call-script-15',
        title: 'Customer has a website',
        whenToUse: 'Customer has an active, published website.',
        script: 'Our specialist team can discuss how to optimize and market your website to reach more customers. You can ask questions during the call. Fees may apply if you choose to sign up for services. Would tomorrow at 9 a.m. Eastern work for a callback, if available? What’s your best callback number?',
        deliveryTip: 'Confirm the appointment and disclose that paid services are optional.'
      },
      {
        id: 'call-script-16',
        title: 'Traffic surge or business expansion',
        whenToUse: 'Customer mentions increased traffic, a promotion, or an expanding catalog.',
        script: 'It’s great to hear your business is growing. Our Business Solutions Specialists can review your site’s performance and share ways to prepare for higher traffic. Would you like me to arrange a complimentary 10-minute callback?',
        deliveryTip: 'Record the growth cue and log the referral if the customer agrees.'
      },
      {
        id: 'call-script-17',
        title: 'Website redesign, mobile optimization, or SEO',
        whenToUse: 'Customer wants a refreshed design, better mobile usability, or improved visibility.',
        script: 'Our Pro Design and SEO team can discuss ways to update your website, improve the mobile experience, and help customers find it. If you’d like a free planning session, what’s the best direct number and time for a callback?',
        deliveryTip: 'Record the decision-maker’s contact information and specific design or search goals.'
      },
      {
        id: 'call-script-18',
        title: 'Expanding team or enterprise workspace',
        whenToUse: 'Customer mentions hiring, multiple inboxes, or calendar sharing.',
        script: 'Our productivity team can walk you through Google Workspace or Microsoft 365 options for your domain, including shared calendars and centralized administration. Would you like someone to contact you about the options?',
        deliveryTip: 'Capture the team size, collaboration needs, and interest before logging.'
      },
      {
        id: 'call-script-19',
        title: 'Customer is not interested or has no time',
        whenToUse: 'Customer declines or hesitates about a callback.',
        script: 'I understand. The consultation is optional and there’s no obligation to sign up. If you’d like, I can note a preference for an email summary or a brief call at a better time.',
        deliveryTip: 'Respect the customer’s answer and record only the follow-up they agree to.'
      }
    ]
  },
  {
    name: 'Sales pitches – Acquisition (ACQ)',
    scripts: [
      {
        id: 'call-script-acq-1',
        title: 'Website or Web Hosting Package',
        whenToUse: 'Customer has a registered domain and is ready to launch a site.',
        script: 'You already have your domain. If you’re ready to put it to work, we can look at a drag-and-drop Website Builder or WordPress hosting. Which would fit you better? I can confirm what’s included, how we’d connect the domain, and the total for the term before you decide.',
        deliveryTip: 'Check whether SSL is included and confirm the introductory and renewal prices.'
      },
      {
        id: 'call-script-acq-2',
        title: 'Standalone Professional Email and Plus',
        whenToUse: 'Customer uses a personal address or wants domain email without a hosting plan.',
        script: 'We can set up an address like you@yourdomain.com without adding a hosting plan. Professional Email offers [verified storage and features]. Professional Email Plus offers [verified storage and features]. For a [term], the totals are [amounts]. Which option fits how you use email?',
        deliveryTip: 'The reference lists 25 GB for Professional Email and 80 GB plus Guard Encryption for Plus. Confirm current inclusions, pricing, and renewal terms before quoting.'
      },
      {
        id: 'call-script-acq-3',
        title: 'SiteLock Web Security and Malware Removal',
        whenToUse: 'Customer asks about website security, scanning, or protection after a malware incident.',
        script: 'Now that we’ve discussed the immediate issue, would you like to review SiteLock? Depending on the plan, it can help scan for malware and provide additional protection. I can show you what detection, cleanup, or firewall features are included and what the plan costs.',
        deliveryTip: 'Confirm feature availability and distinguish ongoing protection from any cleanup the customer still needs.'
      },
      {
        id: 'call-script-acq-4',
        title: 'CodeGuard Backup and Disaster Recovery',
        whenToUse: 'Customer asks about restoring yesterday’s site or is preparing to make significant edits.',
        script: 'If you want a way to roll back future site changes, CodeGuard offers backup and restore options. Let’s check which plan covers your site files and database, how often it backs up, and which restore options you’d have before you decide.',
        deliveryTip: 'Verify retention, exclusions, restore options, and timing. Explain that a new subscription cannot create backups retroactively.'
      },
      {
        id: 'call-script-acq-5',
        title: 'Google Workspace or Microsoft 365 Domain Email',
        whenToUse: 'Customer sends business mail from a personal address or needs syncing and collaboration.',
        script: 'If you’d like business email on your own domain, we can compare Google Workspace and Microsoft 365. I can check which plan fits the number of inboxes, storage, and collaboration tools you need, and explain the migration options and total cost.',
        deliveryTip: 'Confirm mailbox migration scope, plan-specific storage, and any applicable downtime.'
      },
      {
        id: 'call-script-acq-6',
        title: 'Domain Privacy + Protection',
        whenToUse: 'Customer asks about public registration details or unwanted contact.',
        script: 'We can check whether Domain Privacy + Protection is available for your domain. If it is, I can explain which contact details it can mask, what protections the selected plan includes, and what it costs.',
        deliveryTip: 'Confirm eligibility and scope for the extension. Avoid promising complete anonymity or protection against every threat.'
      },
      {
        id: 'call-script-acq-7',
        title: 'Domain Expiration Protection',
        whenToUse: 'Customer had a failed renewal or depends on the domain for their website or email.',
        script: 'Because your site and email depend on this domain, it’s worth reviewing what happens if a renewal payment fails. I can check whether Domain Expiration Protection is available and explain exactly what it covers, for how long, and at what cost.',
        deliveryTip: 'Confirm coverage and exclusions. Verify the domain’s status and explain renewal options separately.'
      },
      {
        id: 'call-script-acq-8',
        title: 'Domain Management',
        whenToUse: 'Customer manages several domains or frequently repeats settings changes.',
        script: 'If you’re updating several domains individually, I can show you the Domain Management options for bulk DNS changes, templates, and forwarding where supported. We can compare what’s included with the way you manage your domains today.',
        deliveryTip: 'Confirm which domains and features are eligible and review bulk changes before applying them.'
      },
      {
        id: 'call-script-acq-9',
        title: 'Trademark Protection',
        whenToUse: 'Customer is looking to monitor or protect an established brand from lookalike domains.',
        script: 'If lookalike domains are a concern, we can review Trademark Protection. I can explain which extensions or registrations it covers, how its alerts or blocking features work under the plan, and the price.',
        deliveryTip: 'Confirm eligibility and coverage. Describe the service’s specific capabilities without promising that it stops all registrations or impersonation.'
      },
      {
        id: 'call-script-acq-10',
        title: 'AI All-Access Pack',
        whenToUse: 'Customer wants several tools for launching a brand, building a site, or improving visibility.',
        script: 'If you’re interested in several AI tools, we can compare the All-Access Pack with individual products. I’ll confirm which site-building and visibility tools are included, including ANS Directory registration where eligible, and show you the total for each option.',
        deliveryTip: 'Verify bundle contents, eligibility, and actual price difference before quoting savings.'
      },
      {
        id: 'call-script-acq-11',
        title: 'AI Website Builder',
        whenToUse: 'Customer has no live site or wants a guided way to create one.',
        script: 'With AI Website Builder, you can describe your business and what you want the site to do, then review and customize the draft before publishing. Would you like me to explain the plan, the steps to connect your domain, and what it costs?',
        deliveryTip: 'Confirm what’s included and set expectations for editing, domain connection, and publishing.'
      }
    ]
  },
  {
    name: 'Sales pitches – Renewal (REN)',
    scripts: [
      {
        id: 'call-script-ren-1',
        title: 'Multi-year renewal and cost comparison',
        whenToUse: 'Renewal is approaching or the customer is considering a longer term.',
        script: 'Your [service] is due for renewal on [date]. I can compare a one-year renewal with the available multi-year terms. The totals are [amounts], the coverage dates are [dates], and the difference over the same period is [verified amount]. Which option works for you?',
        deliveryTip: 'Show a like-for-like comparison. Mention a price lock only if the offer explicitly includes it.'
      },
      {
        id: 'call-script-ren-2',
        title: 'Domain and hosting continuity',
        whenToUse: 'Domain or hosting is near expiration, payment failed, or the account is in a recovery stage.',
        script: 'Your [domain and/or hosting] is currently [verified status]. The next deadline is [date]. If the service lapses, your website or email may be affected. The available renewal or recovery option is [option] for [verified total]. Would you like to review it together?',
        deliveryTip: 'Check grace period, redemption status, fees, and auto-renew settings in the account before discussing them.'
      },
      {
        id: 'call-script-ren-3',
        title: 'Budget hesitation and loyalty discount',
        whenToUse: 'Customer is concerned about renewal price or considering cancellation.',
        script: 'I understand that the renewal cost matters. Let’s look at the services you need and the options that fit your budget. If an approved loyalty credit is available, I’ll explain the amount, how it changes your total, and what the next renewal will cost before you decide.',
        deliveryTip: 'Confirm approval before offering a credit. State any one-time terms and get consent before processing.'
      }
    ]
  }
];
