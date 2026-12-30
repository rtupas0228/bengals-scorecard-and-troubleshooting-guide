import { CallSpiel } from './types';

export const FCR_TEAM_ROSTER = [
  'Boris Dabandan',
  'Christopher Jake Versoza',
  'Dave Puno',
  'Dennis John Caruana',
  'Edden-Mae Judilla',
  'Janine Candice Limbaga',
  'Jay Ann Sumayang',
  'Jerelyn Faith Umpad',
  'Quennie Abegail Andales',
  'Wrhinnon Ivanhoe Azcuna'
];

export const UNIVERSAL_FCR_ASSURANCE = "Based on the details provided, this should fully resolve the issue and get things sorted.";

export const OUTAGE_SPIEL = {
  downtime: "We are currently experiencing a partial outage affecting RECEIVING EMAILS. Our team of technicians is actively investigating the issue and working towards a resolution. We apologize for any inconvenience this may cause and will provide updates as they become available.",
  fcr: "I’ve gone ahead and escalated the ticket to our specialist team. They’ll take it from here. Based on the details provided, this should fully resolve the issue and get things sorted."
};

export const REFERRAL_LEAD_SPIELS = {
  noWebsite: "I wanted to let you know that you qualify for a special consultation with our sales team about optimizing your site, improve its performance, and attract more visitors by boosting traffic.They are going to offer you some products and it depends, if you agree with their terms and conditions , the goal here is you have an idea about it, they are available to talk to you by tomorrow at 9am est, is this your best callback number? ( check the callback number of your customer)",
  hasWebsite: "Mr. Customer, since you have a website, I will arrange for a callback from our expert team to discuss website optimization and marketing so that you can target more customers. You are welcome to ask questions during this free consultation about how to make your website better but if you decide to sign up for their services, fees may apply. I will schedule you for a callback tomorrow at 9am est and is this your best callback number?"
};

export const SURVEY_SPIEL = {
  script: "After this call, once you are routed to the survey, a quick survey will start right away where you can rate how I assisted you today, with 5 being the highest score."
};

export const CALL_SPIELS: CallSpiel[] = [
  // ==========================================
  // OFFICIAL POST-CALL SURVEY SPIEL (PEGA CSAT PITCH)
  // ==========================================
  {
    id: 'survey-pitch-official',
    category: 'survey',
    categoryLabel: 'SURVEY • Post-Call CSAT Pitch',
    title: 'Official Post-Call Survey Spiel (Direct Routing)',
    triggerContext: 'Deliver to the customer immediately before call completion when routing them directly to the automated post-call survey (survey kicks in automatically once routed).',
    objective: 'Lets the customer know the survey begins right after the call once routed, and anchors the 5-star rating expectation to drive CSAT and take rate.',
    script: `"After this call, once you are routed to the survey, a quick survey will start right away where you can rate how I assisted you today, with 5 being the highest score."`,
    proTip: 'Remind them to stay on the line briefly while being routed so the automated survey starts immediately, and emphasize that "5 being the highest score" evaluates how YOU personally assisted them today.',
    bestPracticeKey: 'Official CSAT & Direct Survey Routing Protocol',
    tags: ['Survey', 'Survey Spiel', 'Direct Routing', 'CSAT', '5 Stars', 'Pega Pitch', 'Closing']
  },

  // ==========================================
  // OUTAGE SPIELS (DOWNTIME & OUTAGE FCR)
  // ==========================================
  {
    id: 'outage-downtime-spiel',
    category: 'outage',
    categoryLabel: 'OUTAGE • Downtime Spiel',
    title: 'Outage Downtime Spiel (Email Outage Announcement)',
    triggerContext: 'When a customer contacts support regarding downtime or an active partial outage affecting email receipt.',
    objective: 'Transparently announces the partial email outage, confirms technician investigation, and apologizes professionally.',
    script: `"We are currently experiencing a partial outage affecting RECEIVING EMAILS. Our team of technicians is actively investigating the issue and working towards a resolution. We apologize for any inconvenience this may cause and will provide updates as they become available."`,
    proTip: 'Speak with calm reassurance and empathy. Do not guess resolution ETAs unless officially published by sysadmins.',
    bestPracticeKey: 'Incident Announcement Protocol',
    tags: ['Outage', 'Downtime', 'Email Outage', 'Incident Response', 'Receiving Emails']
  },
  {
    id: 'outage-fcr-escalation',
    category: 'outage',
    categoryLabel: 'OUTAGE • FCR Closing Spiel',
    title: 'Outage FCR Resolution Spiel (Specialist Escalation)',
    triggerContext: 'When concluding the outage interaction after logging/escalating the ticket for the customer.',
    objective: 'Reassures that the ticket is in specialist hands and provides the mandatory FCR resolution assurance.',
    script: `"I’ve gone ahead and escalated the ticket to our specialist team. They’ll take it from here. Based on the details provided, this should fully resolve the issue and get things sorted."`,
    proTip: 'Ensure the ticket ID is given to the customer before delivering the golden assurance sentence.',
    bestPracticeKey: 'Outage FCR Standard',
    tags: ['Outage', 'FCR', 'Escalation', 'Specialist Team', 'Resolution Assurance']
  },

  // ==========================================
  // OFFICIAL FCR SPIELS FOR EVERY POSSIBLE SCENARIO (1-10)
  // ==========================================
  {
    id: 'fcr-1-escalated-case',
    category: 'fcr',
    categoryLabel: 'FCR Scenario 1 • Escalated Case',
    title: '1. Escalated Case',
    triggerContext: 'When a ticket or case has to be escalated to Tier 2, SysAdmin, or specialized backend department.',
    objective: 'Reassures the customer that full troubleshooting was recorded and specialist tools are required, ending with the resolution assurance.',
    script: `"I've gone ahead and escalated your case to our specialist team, and we've already documented all the troubleshooting completed during today's call. They now have everything they need to continue investigating your concern using tools that aren't available in my department. At this point, no further action is needed from you unless they reach out for additional information, and they'll keep you updated on the progress. Based on the details provided, this should fully resolve the issue and get things sorted."`,
    proTip: 'Highlight that the specialist team has specific department tools. Deliver the closing assurance sentence with calm finality.',
    bestPracticeKey: 'FCR Protection on Escalations',
    tags: ['Escalation', 'Specialist', 'Tier 2', 'Resolution Assurance']
  },
  {
    id: 'fcr-2-propagation',
    category: 'fcr',
    categoryLabel: 'FCR Scenario 2 • DNS / Propagation',
    title: '2. DNS / Website / Email Propagation',
    triggerContext: 'After updating nameservers, A records, MX/TXT records, or transferring hosting.',
    objective: 'Normalizes the 24-48h global propagation window so customer does not panic or call back prematurely.',
    script: `"I've confirmed that the necessary changes have already been completed from our end. The remaining step is the propagation process, which allows these updates to synchronize across servers worldwide and may take up to 24 to 48 hours. During this time, it's normal for the changes to appear inconsistently, but once propagation is complete, the updates should reflect properly without requiring any further action. Based on the details provided, this should fully resolve the issue and get things sorted."`,
    proTip: 'Emphasize that global server sync is normal and no further action is needed on their part.',
    bestPracticeKey: 'Prevents 24-48hr Callbacks',
    tags: ['DNS', 'Propagation', 'Nameservers', 'MX Records', 'Resolution Assurance']
  },
  {
    id: 'fcr-3-account-recovery',
    category: 'fcr',
    categoryLabel: 'FCR Scenario 3 • Account Recovery',
    title: '3. Account Recovery Form',
    triggerContext: 'Customer lost access to primary email, 2FA device, or needs ownership identity verification.',
    objective: 'Instructs the customer on the secure recovery form submission while setting expectations for the review.',
    script: `"To continue with the account recovery process, you'll just need to complete and submit the Account Recovery Form with all the required information. Once it's received, our Account Recovery Team will carefully review your submission, and if they need anything else, they'll contact you directly using the email address you provide. As long as the information is complete and accurate, they'll continue processing your request. Based on the details provided, this should fully resolve the issue and get things sorted."`,
    proTip: 'Remind them to check their inbox/spam folder for communication from the Account Recovery Team.',
    bestPracticeKey: 'Security & Verification Standard',
    tags: ['Account Recovery', 'Verification', 'Security', 'Resolution Assurance']
  },
  {
    id: 'fcr-4-email-configuration',
    category: 'fcr',
    categoryLabel: 'FCR Scenario 4 • Email Setup',
    title: '4. Email Configuration',
    triggerContext: 'Customer needs to set up Outlook, Apple Mail, Thunderbird, or mobile device IMAP/POP settings.',
    objective: 'Empowers customer with exact server settings and the official step-by-step setup guide.',
    script: `"I've provided you with the correct mail server settings along with our official setup guide, which contains the step-by-step instructions needed to configure your email successfully. Following those instructions should allow you to complete the setup, and if you experience any issues after completing the guide, we'll be more than happy to assist you further. Based on the details provided, this should fully resolve the issue and get things sorted."`,
    proTip: 'Send the KB article link and mail server ports via email/chat before disconnecting.',
    bestPracticeKey: 'First Contact Email Resolution',
    tags: ['Email Setup', 'IMAP/POP', 'Outlook', 'Apple Mail', 'Resolution Assurance']
  },
  {
    id: 'fcr-5-mts-closed',
    category: 'fcr',
    categoryLabel: 'FCR Scenario 5 • MTS Closed',
    title: '5. MTS Closed',
    triggerContext: 'Customer requires Managed Technical Services (MTS) during non-operating hours.',
    objective: 'Explains department tool differences professionally, directs customer to operating hours, and preserves FCR assurance.',
    script: `"Your concern requires assistance from our MTS, as they have specialized tools that aren't available within my department. Unfortunately, they're currently unavailable, so I'm unable to transfer you today. Please contact us again during their operating hours, and we'll make sure you're routed directly to the appropriate team so they can continue assisting you. Based on the details provided, this should fully resolve the issue and get things sorted."`,
    proTip: 'Give the customer the exact MTS schedule/time zone so their next contact connects immediately.',
    bestPracticeKey: 'Clean Operating Hours Handoff',
    tags: ['MTS', 'Hours of Operation', 'Department Routing', 'Resolution Assurance']
  },
  {
    id: 'fcr-6-website-published',
    category: 'fcr',
    categoryLabel: 'FCR Scenario 6 • Site Published',
    title: '6. Website Already Published',
    triggerContext: 'Customer published website changes in builder or CMS, but their screen still shows the old version.',
    objective: 'Explains browser cache vs. published live status and reassures that no further coding edits are needed.',
    script: `"I've confirmed that your website has already been published successfully from our end. If you're still seeing the previous version, it's most likely due to browser cache or DNS propagation. Once the cache refreshes or the propagation period is complete, the updated website should display normally without requiring any additional changes. Based on the details provided, this should fully resolve the issue and get things sorted."`,
    proTip: 'Have the customer press Ctrl+F5 / Cmd+Shift+R or open an Incognito window right on the call if possible.',
    bestPracticeKey: 'Cache & Publication Reassurance',
    tags: ['Published', 'Cache', 'Website Builder', 'Resolution Assurance']
  },
  {
    id: 'fcr-7-domain-transfer',
    category: 'fcr',
    categoryLabel: 'FCR Scenario 7 • Domain Transfer',
    title: '7. Domain Transfer',
    triggerContext: 'Domain transfer initiated (EPP code entered, unlocked, WHOIS privacy updated, pending registry sync).',
    objective: 'Sets expectations between losing and gaining registrars and prevents unnecessary status calls.',
    script: `"I've verified that your domain transfer request has already been initiated successfully. At this point, the process is being handled between the current and receiving registrars, and no further action is required from you unless either registrar contacts you for additional verification. Once the transfer completes within the expected timeframe, your domain will be fully moved. Based on the details provided, this should fully resolve the issue and get things sorted."`,
    proTip: 'Remind them of standard 5-7 day ICANN registry transfer timeframes.',
    bestPracticeKey: 'ICANN Transfer Compliance',
    tags: ['Domain Transfer', 'Registrar', 'EPP Code', 'Resolution Assurance']
  },
  {
    id: 'fcr-8-renewal-completed',
    category: 'fcr',
    categoryLabel: 'FCR Scenario 8 • Renewal Completed',
    title: '8. Renewal Completed',
    triggerContext: 'Payment processed for hosting, domain, or add-on renewals, and customer wants verification.',
    objective: 'Confirms active renewal status immediately and addresses billing database sync delays.',
    script: `"I've confirmed that your renewal has already been processed successfully. Although it may take a little time for all of our systems to update, your renewal is already active, and no additional action is required from you unless you notice something unexpected after the update has completed. Based on the details provided, this should fully resolve the issue and get things sorted."`,
    proTip: 'Confirm new expiration date and receipt invoice number for the customer peace of mind.',
    bestPracticeKey: 'Billing & Expiration Reassurance',
    tags: ['Renewal', 'Active Status', 'Billing', 'Resolution Assurance']
  },
  {
    id: 'fcr-9-pending-escalation',
    category: 'fcr',
    categoryLabel: 'FCR Scenario 9 • Pending Escalation',
    title: '9. Pending Escalation',
    triggerContext: 'Customer calls back checking on an ongoing escalation or ticket under investigation.',
    objective: 'Reassures that all necessary information is submitted, investigation is in progress, and direct follow-up will occur.',
    script: `"Your request is currently being handled by the appropriate team, and we've already submitted all the necessary information needed for their investigation. At this point, they're reviewing your case, and if they require any additional details, they'll contact you directly. Otherwise, they'll continue working toward a resolution based on the information we've already provided. Based on the details provided, this should fully resolve the issue and get things sorted."`,
    proTip: 'Provide the exact ticket ID or case reference number for their records.',
    bestPracticeKey: 'Case Continuity & Reassurance',
    tags: ['Pending Case', 'Ticket Follow-Up', 'Investigation', 'Resolution Assurance']
  },
  {
    id: 'fcr-10-universal-assurance',
    category: 'fcr',
    categoryLabel: 'FCR Scenario 10 • Universal Assurance',
    title: '10. Universal FCR Assurance (Every Call)',
    triggerContext: 'Can be used at the conclusion of almost any support call to deliver the definitive resolution statement.',
    objective: 'Universal resolution power phrase that anchors the customer into a resolved state.',
    script: `"Based on the details provided, this should fully resolve the issue and get things sorted."`,
    proTip: 'Deliver this with warm confidence and clarity right before moving to the survey transfer.',
    bestPracticeKey: 'Mandatory Golden Closing Anchor',
    tags: ['Universal', 'Golden Statement', 'Every Call', 'FCR Standard']
  },

  // ==========================================
  // LEAD GENERATION SPIELS (LEADS & OPPORTUNITIES)
  // ==========================================
  {
    id: 'lead-referral-no-website',
    category: 'lead',
    categoryLabel: 'REFERRAL / LEAD • No Website Yet',
    title: 'Referral/Lead Spiel: IF NO WEBSITE YET',
    triggerContext: 'Customer does not have a live or completed website yet, or is inquiring about launching their domain/hosting.',
    objective: 'Qualify the customer for a special consultation callback tomorrow at 9am EST to optimize, improve performance, boost traffic, and check their best callback number.',
    script: `"I wanted to let you know that you qualify for a special consultation with our sales team about optimizing your site, improve its performance, and attract more visitors by boosting traffic.They are going to offer you some products and it depends, if you agree with their terms and conditions , the goal here is you have an idea about it, they are available to talk to you by tomorrow at 9am est, is this your best callback number? ( check the callback number of your customer)"`,
    proTip: 'Check and confirm customer callback number. Emphasize that the goal is to give them valuable ideas with no pressure.',
    bestPracticeKey: 'Official Referral Standard (No Website)',
    tags: ['Referral', 'Lead', 'No Website', '9am EST Callback', 'Consultation', 'Verify Callback Number']
  },
  {
    id: 'lead-referral-has-website',
    category: 'lead',
    categoryLabel: 'REFERRAL / LEAD • Has Website',
    title: 'Referral/Lead Spiel: IF CUSTOMER HAS A WEBSITE',
    triggerContext: 'Customer already has an active, published, or functioning website.',
    objective: 'Arrange an expert team callback tomorrow at 9am EST for website optimization and marketing; clarify that the consultation is free but fees apply if they sign up for services.',
    script: `"Mr. Customer, since you have a website, I will arrange for a callback from our expert team to discuss website optimization and marketing so that you can target more customers. You are welcome to ask questions during this free consultation about how to make your website better but if you decide to sign up for their services, fees may apply. I will schedule you for a callback tomorrow at 9am est and is this your best callback number?"`,
    proTip: 'Be transparent about fees if they choose to sign up, but highlight the free consultation perk. Confirm their best callback phone number.',
    bestPracticeKey: 'Official Referral Standard (Has Website)',
    tags: ['Referral', 'Lead', 'Has Website', '9am EST Callback', 'Optimization', 'Marketing', 'Verify Callback Number']
  },
  {
    id: 'lead-growth-trigger',
    category: 'lead',
    categoryLabel: 'LEAD • Traffic & Expansion Cue',
    title: 'Traffic Surge & Business Expansion Referral',
    triggerContext: 'When the customer mentions increased visitors, running promotions, or expanding their product catalog.',
    objective: 'Logs an Opportunity / Lead in CRM for the specialized Sales or Pro Services team.',
    script: `"It’s fantastic to hear that your traffic is picking up and your business is expanding, [Customer Name]! To make sure your website handles that volume seamlessly without slowdowns or lost sales, we have our Business Solutions Specialists who do complimentary site performance reviews. Would it be okay if I set up a quick 10-minute callback with them to share tailored recommendations for your growth?"`,
    proTip: 'Focus on business success. Framing it as a "complimentary performance review" removes sales pressure.',
    bestPracticeKey: 'Team Target: 25+ Leads / Shift',
    tags: ['Growth', 'Expansion', 'Traffic', 'Consultation']
  },
  {
    id: 'lead-redesign-cue',
    category: 'lead',
    categoryLabel: 'LEAD • Website Redesign & SEO',
    title: 'Website Redesign, Mobile Optimization & SEO',
    triggerContext: 'Customer complains about their site looking outdated, not ranking on Google, or needing a modern redesign.',
    objective: 'Captures a high-value Pro Design & SEO marketing lead.',
    script: `"I hear you completely—having a mobile-responsive site that actually converts visitors and ranks on Google is everything today. We actually have an in-house Pro Design & SEO team that builds custom WordPress stores and boosts local Google rankings. Since you’re already an active customer, I can submit an internal referral for a free blueprint session. What’s the best direct number and time for our senior designer to call you?"`,
    proTip: 'Collect the decision-maker phone number, best time to reach them, and specific design goals for high conversion.',
    bestPracticeKey: 'High Quality Pega CRM Opportunity',
    tags: ['Design', 'SEO', 'Marketing', 'Mobile']
  },
  {
    id: 'lead-ecommerce-mail',
    category: 'lead',
    categoryLabel: 'LEAD • Business Email & Collaboration',
    title: 'Expanding Team & Enterprise Workspace',
    triggerContext: 'Customer mentions hiring new employees, needing multiple inboxes, or having trouble syncing calendars.',
    objective: 'Generates a Google Workspace / Microsoft 365 migration opportunity.',
    script: `"Since you are bringing on new staff members, managing separate personal accounts can get chaotic fast. Our enterprise team can set up unified Google Workspace or Microsoft 365 under your domain with centralized admin controls, HIPAA compliance, and shared calendars. Would you like our productivity team to reach out and walk you through the options?"`,
    proTip: 'Emphasize centralized security and professional credibility.',
    bestPracticeKey: 'Enterprise Cross-Sell Lead',
    tags: ['Email', 'Workspace', 'Staff', 'Productivity']
  },
  {
    id: 'lead-objection-handling',
    category: 'lead',
    categoryLabel: 'LEAD • Objection Handling',
    title: 'Overcoming "I\'m not interested / No time right now"',
    triggerContext: 'Customer hesitates or thinks you are trying to push a high-pressure sales pitch.',
    objective: 'Reassures the customer of zero obligation to salvage the lead.',
    script: `"I completely understand, [Customer Name], and you’re busy running your business today! There is absolutely zero commitment or cost involved—this is simply an included consultation perk of your account so you have the insights whenever you are ready. I will just submit your preference for an email summary or a brief 5-minute chat whenever your schedule clears up."`,
    proTip: 'Do not argue. Use empathy and highlight that information is power.',
    bestPracticeKey: 'Protects Rapport & Keeps Door Open',
    tags: ['Objection', 'Zero Pressure', 'Value', 'Rapport']
  },

  // ==========================================
  // PITCHING A SALE SPIELS - ACQUISITION (ACQ)
  // ==========================================
  {
    id: 'sale-acq-website-hosting',
    category: 'sales_acq',
    categoryLabel: 'PITCH • ACQ • Website or Hosting Package',
    title: 'Website or Web Hosting Package Pitch',
    triggerContext: 'When a customer only has a registered domain, is launching a new business or online presence, or needs a complete Website Builder or Web Hosting package.',
    objective: 'Closes a new Website Builder or Web Hosting Package acquisition sale on the spot ($100 - $500+ ACQ).',
    script: `"I noticed your domain is registered, [Customer Name], and if you're ready to put it to work online, we can pair it with a complete Website or Web Hosting package today. Whether you prefer our easy drag-and-drop Website Builder or full WordPress hosting, you'll get reliable uptime, fast page loading, free SSL security so visitors see the trusted padlock, and room to grow your site seamlessly. I can apply our promotional package pricing right now and connect everything directly to your domain so your website can go live smoothly."`,
    proTip: 'Ask whether they want a quick drag-and-drop builder or full WordPress flexibility, then emphasize that bundling SSL and domain connection today gets their business online immediately.',
    bestPracticeKey: 'Drives Acquisition ($) Floor Tally',
    tags: ['ACQ', 'Website Package', 'Web Hosting', 'WordPress', 'SSL']
  },
  {
    id: 'sale-acq-standalone-email',
    category: 'sales_acq',
    categoryLabel: 'PITCH • ACQ • Standalone Professional Email',
    title: 'Standalone Professional Email & Plus Upgrade Pitch',
    triggerContext: 'When a customer uses free personal email (@gmail/@yahoo), has outgrown basic webmail, or wants standalone domain email without needing a full hosting plan.',
    objective: 'Upgrades customer to Standalone Professional Email ($1.67/mo, 25 GB) or Professional Email Plus ($2.50/mo, 80 GB + Guard Encryption) on a 1-year term.',
    script: `"Since you already have your domain, [Customer Name], you can upgrade right away to a Standalone Professional Email address using your own domain name—so your messages go out as you@yourdomain.com instead of a generic free address. Our Professional Email plan is just $1.67 a month on a 1-year term and includes 25 GB of email storage, cross-device mail sync, shared calendars, contacts, tasks, plus docs and spreadsheets. Or, if you want extra room and stronger protection for your business, Professional Email Plus is only $2.50 a month for a 1-year term and boosts your storage to 80 GB along with Guard Encryption to keep sensitive messages secured. Which storage tier works best for your workflow so I can activate that for you today?"`,
    proTip: 'Recommend Professional Email ($1.67/mo, 25 GB) for aspiring entrepreneurs and Professional Email Plus ($2.50/mo, 80 GB + Guard Encryption) for small businesses needing extra space and security.',
    bestPracticeKey: 'Standalone Email ($1.67 / $2.50 mo)',
    tags: ['ACQ', 'Standalone Email', 'Professional Email', 'Email Plus', '25 GB', '80 GB', 'Guard Encryption']
  },
  {
    id: 'sale-acq-sitelock-security',
    category: 'sales_acq',
    categoryLabel: 'PITCH • ACQ • Security & Malware Defense',
    title: 'SiteLock Web Security & Automated Malware Removal',
    triggerContext: 'When fixing hacked files, outdated plugins, phishing warnings, or discussing site security.',
    objective: 'Adds a SiteLock Security subscription to protect the site from blacklisting.',
    script: `"While we cleaned up the immediate file conflict, your website currently doesn't have an active automated web application firewall. In WordPress, over 4,000 bots test vulnerabilities daily. With SiteLock Security, your site is scanned daily, malware is automatically quarantined, and Google won’t blacklist your domain with that red warning screen. For less than $1.50 a week, it gives you 24/7 proactive armor so you never wake up to a suspended site."`,
    proTip: 'Focus on peace of mind and prevention. Fixing a blacklisted site costs 10x more than preventing it.',
    bestPracticeKey: 'High Take-Rate Add-On',
    tags: ['ACQ', 'Security', 'SiteLock', 'Malware', 'Protection']
  },
  {
    id: 'sale-acq-codeguard-backup',
    category: 'sales_acq',
    categoryLabel: 'PITCH • ACQ • Automated Daily Backups',
    title: 'CodeGuard Cloud Backup & 1-Click Disaster Recovery',
    triggerContext: 'Customer asks "Do you have a backup of my website from yesterday?" or before making risky site edits.',
    objective: 'Attaches CodeGuard daily automated cloud backups.',
    script: `"Right now, server-level backups only run on an emergency basis and can take days to restore. With CodeGuard Automated Cloud Backups, every single change to your files and database is saved automatically every night to an offsite cloud. If a plugin update breaks your layout or someone deletes a file, you just click 'Restore to Yesterday' and your site is restored in 60 seconds without data loss. Let’s get this activated today so your hard work is permanently insured."`,
    proTip: 'Position it as an insurance policy. "You wouldn’t drive without insurance; don\'t run a business site without instant restore."',
    bestPracticeKey: 'Easy Attachment to Technical Calls',
    tags: ['ACQ', 'Backups', 'CodeGuard', 'Disaster Recovery']
  },
  {
    id: 'sale-acq-pro-email',
    category: 'sales_acq',
    categoryLabel: 'PITCH • ACQ • Professional Business Email',
    title: 'Google Workspace / M365 Domain Email Pitch',
    triggerContext: 'Customer is using a personal @gmail.com or @yahoo.com for invoices, or basic webmail without sync.',
    objective: 'Converts domain holder to Google Workspace or Microsoft 365.',
    script: `"I noticed your invoices and correspondence are currently coming from a generic @gmail address. Studies show that 85% of customers trust a business more when emails come from name@yourdomain.com. Through our partnership with Google, I can set up official Google Workspace on your domain right now. You get the familiar Gmail interface you love, 30GB of secure Google Drive storage, and immediate professional credibility for just a few dollars a month."`,
    proTip: 'Reassure them: "You won\'t lose any existing emails—we can sync your existing contacts in minutes."',
    bestPracticeKey: 'Reliable Recurring Acquisition Revenue',
    tags: ['ACQ', 'Google Workspace', 'Email', 'Credibility']
  },
  {
    id: 'sale-acq-domain-privacy-protection',
    category: 'sales_acq',
    categoryLabel: 'PITCH • ACQ • Domain Services',
    title: 'Domain Privacy + Protection Pitch',
    triggerContext: 'Customer registered a new domain, complains about spam calls/phishing emails, or has public WHOIS contact details exposed.',
    objective: 'Attaches Domain Privacy + Protection to safeguard personal WHOIS details, block spam/scrapers, and prevent unauthorized domain transfers.',
    script: `"While reviewing your domain profile, [Customer Name], I noticed your contact information isn't shielded with Domain Privacy + Protection. Without it, spammers and data brokers can pull your phone number and email directly from public registration records—which is where most unsolicited marketing calls and phishing emails come from. With Domain Privacy + Protection, we mask your personal contact info behind our private proxy details, lock down unauthorized transfer attempts, and monitor for domain blacklisting. Let’s turn that protection on today so your personal information stays completely private."`,
    proTip: 'Best positioned right after domain registration, renewal, or when a customer asks why they are getting spam calls/emails about SEO or website redesigns.',
    bestPracticeKey: 'High-Attachment Domain Security Add-On',
    tags: ['ACQ', 'Domain Services', 'Domain Privacy + Protection', 'WHOIS Privacy', 'Anti-Spam']
  },
  {
    id: 'sale-acq-domain-expiration-protection',
    category: 'sales_acq',
    categoryLabel: 'PITCH • ACQ • Domain Services',
    title: 'Domain Expiration Protection Pitch',
    triggerContext: 'Customer had a failed auto-renewal, updates an expiring credit card, or relies heavily on their domain for live website & business email.',
    objective: 'Closes Domain Expiration Protection to prevent accidental domain loss, auction sniping, and costly redemption fees.',
    script: `"Since your website and business email depend on [domain.com], [Customer Name], the biggest hidden risk is an accidental missed renewal—for example, if a credit card expires or a renewal notice goes to spam. Once a domain lapses, recovery can trigger steep redemption fees or worse, automated bots can grab the name at auction. Domain Expiration Protection acts as a safety net that protects and holds your domain for up to an extra year even if a billing issue occurs—guaranteeing you never lose ownership or go offline. Let’s add that safeguard to your domain today."`,
    proTip: 'Connect it directly to their business continuity: losing a domain shuts off both the website and all @domain email at the exact same time.',
    bestPracticeKey: 'Domain Continuity & Ownership Safeguard',
    tags: ['ACQ', 'Domain Services', 'Domain Expiration Protection', 'Auto-Renew', 'Continuity']
  },
  {
    id: 'sale-acq-domain-management',
    category: 'sales_acq',
    categoryLabel: 'PITCH • ACQ • Domain Services',
    title: 'Domain Management Pitch',
    triggerContext: 'Customer manages multiple domains, asks about bulk DNS/forwarding changes, or struggles keeping domain settings synchronized.',
    objective: 'Upgrades multi-domain or growing business customers into centralized Domain Management tools.',
    script: `"I see you're juggling multiple domain settings across your account, [Customer Name]. Updating DNS records, forwarding rules, and security locks one domain at a time makes it way too easy for a small typo to take a site or email offline. With our Domain Management package, you get centralized bulk DNS controls, saved record templates, streamlined forwarding, and unified monitoring in one dashboard—saving you time and preventing costly configuration mistakes. I can enable Domain Management on your portfolio right now so everything is cleanly organized in one place."`,
    proTip: 'Highlight time savings and zero-downtime DNS templates for customers holding 2+ domains or launching seasonal campaign domains.',
    bestPracticeKey: 'Multi-Domain Portfolio Add-On',
    tags: ['ACQ', 'Domain Services', 'Domain Management', 'Bulk DNS', 'Portfolio']
  },
  {
    id: 'sale-acq-trademark-protection',
    category: 'sales_acq',
    categoryLabel: 'PITCH • ACQ • Domain Services',
    title: 'Trademark Protection Pitch',
    triggerContext: 'Customer is growing a brand, holds a trademark/business name, or asks about protecting brand lookalikes and copycat domains.',
    objective: 'Sells Trademark Protection to shield the customer’s brand name across extensions and prevent cybersquatting.',
    script: `"Now that you've secured your brand name on [domain.com], [Customer Name], the next risk many growing businesses run into is copycats or cybersquatters registering lookalike versions to siphon off your traffic or impersonate your brand. Trademark Protection helps proactively block and monitor unauthorized registrations of your brand name across key domain extensions, giving you early alerts and stronger control over your intellectual property online. Let’s lock in Trademark Protection today so competitors can't capitalize on the brand reputation you're building."`,
    proTip: 'Tailor this to established LLCs, e-commerce stores, and trademark holders who value brand defense over buying dozens of separate defensive domains.',
    bestPracticeKey: 'High-Value Brand Defense ACQ',
    tags: ['ACQ', 'Domain Services', 'Trademark Protection', 'Brand Protection', 'Anti-Cybersquatting']
  },
  {
    id: 'sale-acq-ai-all-access-pack',
    category: 'sales_acq',
    categoryLabel: 'PITCH • ACQ • AI Platform',
    title: 'AI All-Access Pack Pitch',
    triggerContext: 'Customer is launching a brand, building an online presence, or interested in multiple AI tools for website creation and visibility.',
    objective: 'Closes the bundled AI All-Access Pack for maximum value and higher ACQ order size over standalone tools.',
    script: `"Since you are growing your business online, [Customer Name], the smartest way to save time and money is our AI All-Access Pack. Instead of piecing together separate tools one by one, the AI All-Access Pack bundles our AI Website Builder, AI visibility registration through the ANS Directory, and our full suite of AI business creation tools into one discounted package. It handles building your site, getting your brand discoverable in AI-powered searches, and streamlining your content—all from one place for less than buying them individually. Let’s unlock the AI All-Access Pack on your account today so everything launches together."`,
    proTip: 'Position this as the all-in-one bundle whenever a customer shows interest in either AI Website Builder or ANS Directory—bundled value drives larger ACQ ticket sizes.',
    bestPracticeKey: 'All-In-One AI Bundle ACQ',
    tags: ['ACQ', 'AI Platform', 'AI All-Access Pack', 'Bundle', 'AI Tools', 'Online Presence']
  },
  {
    id: 'sale-acq-ai-website-builder',
    category: 'sales_acq',
    categoryLabel: 'PITCH • ACQ • AI Platform',
    title: 'AI Website Builder Pitch',
    triggerContext: 'Customer has a domain with no active site, struggles with complex builders, or lacks time/technical skills to design a website.',
    objective: 'Converts domain-only or overwhelmed customers into an active AI Website Builder subscription.',
    script: `"I see your domain [domain.com] is registered, [Customer Name], and you don’t have to spend weeks hiring a designer or wrestling with complicated templates to get live. With our AI Website Builder, you simply describe your business and goals in plain English, and it generates a complete, mobile-ready website tailored to your industry—with layout, copy, and imagery ready in minutes. You can easily customize anything in a few clicks and publish straight to your domain today. Let’s add the AI Website Builder right now so your site can go live today instead of sitting parked."`,
    proTip: 'Ideal for parked domains and "I\'m not tech-savvy" objections—emphasize speed from prompt to live website with zero coding required.',
    bestPracticeKey: 'Parked Domain to Live Site ACQ',
    tags: ['ACQ', 'AI Platform', 'AI Website Builder', 'Website Builder', 'No Code', 'Quick Launch']
  },

  // ==========================================
  // PITCHING A SALE SPIELS - RENEWAL (REN)
  // ==========================================
  {
    id: 'sale-ren-multiyear-lockin',
    category: 'sales_ren',
    categoryLabel: 'PITCH • REN • Multi-Year Price Lock-In',
    title: 'Multi-Year Price Freeze & Cost Savings Pitch',
    triggerContext: 'Account has upcoming renewals in the next 30-90 days, or is currently on a 1-year cycle.',
    objective: 'Locks in 2-3 year renewal revenue ($300 - $1,200+ REN) and shields against price hikes.',
    script: `"Checking your renewal schedule, [Customer Name], your hosting and domain are set to renew soon at standard yearly rates. Due to rising infrastructure and registry costs, prices are set to adjust upwards across the industry next quarter. However, because you are on the phone with me today, I have authorization to lock in our multi-year loyalty rate for the next 2 or 3 years. This freezes your price, saves you up to 35% compared to annual renewals, and guarantees you won’t have to worry about billing until [2028/2029]. Let’s go ahead and secure that savings today."`,
    proTip: 'Calculate the exact dollar difference for them: "You save $140 by extending today rather than paying standard rates."',
    bestPracticeKey: 'Top Producer REN Volume Driver (Dave Puno Strategy)',
    tags: ['REN', 'Multi-Year', 'Price Lock', 'Savings', 'Loyalty']
  },
  {
    id: 'sale-ren-business-continuity',
    category: 'sales_ren',
    categoryLabel: 'PITCH • REN • Continuity & Expiration Risk',
    title: 'Domain & Hosting Protection (Preventing Redemption Fees)',
    triggerContext: 'Expired domain, pending renewal suspension, or expired credit card on file.',
    objective: 'Avoids service suspension, email downtime, and $80+ domain redemption reclaim fees.',
    script: `"I noticed your primary domain registration and hosting are expiring shortly. If a domain lapses past the grace period, registry redemption fees can run over $80 to recover, and your email stops receiving customer orders instantly. To protect your brand name from being snatched by domain auction bots, let’s process your renewal today with your preferred card and ensure auto-renew is safely verified."`,
    proTip: 'Urgency with empathy. Explain that domains released to public auction cannot always be bought back.',
    bestPracticeKey: 'High Urgency Renewal Conversion',
    tags: ['REN', 'Domain Protection', 'Downtime Prevention', 'Urgency']
  },
  {
    id: 'sale-ren-retention-credit',
    category: 'sales_ren',
    categoryLabel: 'PITCH • REN • Budget Hesitation / Churn Recovery',
    title: 'Budget Hesitation & Loyalty Discount Authorization',
    triggerContext: 'Customer threatens to cancel, complains about renewal pricing, or considers switching hosts.',
    objective: 'Reverses cancellation, saves the account, and prevents negative sales adjustments.',
    script: `"I completely respect your budget considerations, [Customer Name], especially with today's economy. Before you undertake the headache of migrating databases, email inboxes, and risking downtime, let me see what I can do for you. Because you've been with us, my supervisor has authorized a one-time Loyalty Retention Credit of $[Amount] to bring this right into your comfort zone. That way your website stays live without disruption, and you keep all your grandfathered features. Can we proceed with that custom package?"`,
    proTip: 'Never offer the maximum discount immediately. Present value first, then present the concession as an exclusive courtesy.',
    bestPracticeKey: 'Saves Revenue & Prevents Negative Adjustments',
    tags: ['REN', 'Retention', 'Discount', 'Churn Prevention', 'Loyalty']
  }
];
