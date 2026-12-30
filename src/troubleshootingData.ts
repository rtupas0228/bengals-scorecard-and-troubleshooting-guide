import { TroubleshootingGuide } from './types';

export const TROUBLESHOOTING_GUIDES: TroubleshootingGuide[] = [
  {
    id: 'guide-brands-identify',
    category: 'Brands & Migration',
    title: 'Identifying Supported & Migrated Brands in PEGA & CSR-Tools',
    symptoms: [
      'Caller says their account was previously with Web.com, Register.com, Domain.com, MyDomain, Dotster, or BT',
      'Agent needs to verify original brand legacy settings, Platinum status, or why account shows Network Solutions branding',
      'Customer cannot find old login portal or reports duplicate User ID email notification'
    ],
    steps: [
      'In PEGA Account Summary (CRM: CSRTOOLS-JARVIS, Brand: Network Solutions), check the highlighted fields below Customer ID: "Old Customer ID" and "Migrated From" (e.g., Web.com).',
      'In CSR-Tools (CSRT) Account Details, look for the orange warning icon banner: "MIGRATED ACCOUNT: This customer has been migrated into Network Solutions from [Original Brand]" and check for a "Platinum" flag for migrated MyDomain/Dotster Platinum accounts.',
      'Confirm to the customer that all CSR-Tools branding now shows Network Solutions, but their existing products, pricing, support scope, and current billing cycle remain unchanged.',
      'Direct migrated customers to log in at networksolutions.com using their current credentials (advise checking email if a duplicate User ID required a User ID update).'
    ],
    escalationPath: 'Communication about consolidation was sent ONLY to the Primary Contact (not Tech/Admin). Help authenticate or update Primary Contact preferences if caller was unaware.'
  },
  {
    id: 'guide-brands-renewals-merge',
    category: 'Brands & Migration',
    title: 'Post-Consolidation Renewal Cycles, Account Merging & Redemption Fees',
    symptoms: [
      'Customer asks when renewal notices or pre-bill charges happen after migration',
      'Customer wants to merge two accounts or User IDs right after brand consolidation',
      'Customer domain entered Redemption and asks about recovery fees or WHOIS/DLR changes'
    ],
    steps: [
      'Verify Non-Monthly renewal timing: New accounts follow Web.com cycle (50-day Notice / 20-day Prebill). Existing accounts keep their original brand cycle — Web.com (50d/20d), Network Solutions (105d/60d), Register.com (75d/30d), Domain.com (45d/15d). Monthly plans bill on due date.',
      'Account Merging rule: Customers can merge accounts post-consolidation (cannot merge User IDs immediately — planned fast follow). Always disclose that the RECEIVING account keeps its original renewal schedule.',
      'Quote accurate Redemption Fees: $350 in CSR-Tools; $299 in Hermes ($199 if available with leadership approval).',
      'For Domain Management & WHOIS: Registrar details/WHOIS do not change. New Network Solutions accounts & legacy Web.com accounts with DLR (Domain Level Registrant) can edit domain-level registrant details; existing pre-consolidation Netsol accounts retain current behavior.'
    ],
    escalationPath: 'Hermes redemption $199 discount requires leadership approval. Repeat callers are handled by all agents—do NOT transfer to a separate repeats queue.'
  },
  {
    id: 'guide-brands-routing-bt',
    category: 'Brands & Migration',
    title: 'Team Scope Split (DEAM / WSH / RETBILL), BT Domains & Legacy Tools',
    symptoms: [
      'Caller is a British Telecom (BT) domain customer asking about migration or renewal dates',
      'Unsure which specialized CS team owns an inquiry or legacy Hermes / Siteplus / MyDomain / Dotster issue',
      'Need to check Tucows/eNom registrar details or apply Web.com vs Network Solutions coupons'
    ],
    steps: [
      'Route by CS Team Split (follow SOS tool scope): DEAM = Domains/DNS, Email, Account Management; WSH = Websites, SSLs/Security, Hosting; RETBILL = Billing, Customer Retention, Refunds.',
      'British Telecom (BT) Domains: Migrates to Network Solutions retail on January 8, 2026. Before Jan 8, direct callers back to BT support (chat/phone). Domains renewing on/after Feb 8, 2026 must be renewed via Network Solutions; website service discount runs through Jan 31, 2026.',
      'Legacy Hermes & Siteplus: Hermes accounts still display "Web" in account manager (legacy Web.com) and are supported by WSH or RETBILL by contact reason. Siteplus is updated with Web.com features (including AI) for all Website Builder customers.',
      'Use Braveheart tool links in Reseller Relationship for domains with Tucows and eNom as Registrar. All post-consolidation promo coupons are Network Solutions branded.'
    ],
    escalationPath: 'Refer to your Team Leader for updated group KPIs or SOS team boundary edge cases; do not transfer to a repeats queue.'
  },
  {
    id: 'guide-acf-triage',
    category: 'Account Recovery & ACF',
    title: 'Rapid ACF Triage: Scope, AHT Guardrails & No-Domain Rule (GSR > Change Forms)',
    symptoms: [
      'Caller needs account recovery, primary email change, or cannot log in / access 2FA',
      'Account has NO domain name registered or associated with it',
      'Customer HAS account access and updated Primary Email, but the change is not reflected',
      'Previous ACF case is already Closed and customer needs help again'
    ],
    steps: [
      '1. Check Self-Service / Lockout First (No ACF): If caller has email/Trusted Phone/Recovery Key, guide to networksolutions.com/my-account/login ("Forgot User ID?", "Forgot Password?", or "Problems with the code?" → "Log in using my Recovery Key"). Login lockouts unlock via standard support/Chat.',
      '2. Check for Domain Name: Accounts WITHOUT domain names MUST be handled through GSR > Change Forms to help customers regain account access (do NOT send the domain-based ACF link).',
      '3. Primary Email Not Reflected (Customer HAS Access): Create an ESCALATION TICKET instead of contacting the ACF team through chat—avoiding unnecessary AHT.',
      '4. Closed ACF Case Rule: If an ACF case is already Closed, do NOT try to reopen or ping ACF chat—generate and send a NEW ACF link to initiate a new case.',
      '5. Send ACF (https://www.networksolutions.com/my-account/account-recovery-new) when account has a domain AND caller lost Primary Email access, needs Primary Contact / Registrant Email replacement, Business Sale/Re-brand/Closed, Domain in Wrong Account, or Deceased Holder.'
    ],
    escalationPath: 'Create an Escalation Ticket (never ACF chat) when primary email updates fail to reflect despite customer access. Standard ACF SLA: 24–48 business hours under an ACF-prefixed ticket.'
  },
  {
    id: 'guide-acf-per-pcr-links',
    category: 'Account Recovery & ACF',
    title: 'ACF Link Options: Primary Email (PER) vs. Domain Registrant Email & PER/PCR Templates',
    symptoms: [
      'Agent unsure whether to send Primary Email Address Change vs. Domain Registrant Email Address Change link/option',
      'Customer confuses Account Manager login/Primary Contact email with WHOIS/Domain Registrant email',
      'Customer needs step-by-step instructions (PER or PCR email template) after call'
    ],
    steps: [
      'Primary Email Address Change (PER / Primary Contact): Select when caller needs to update the Account Holder / Primary Contact email used for Account Manager login, password resets, billing alerts, and ownership control.',
      'Domain Registrant Email Address Change: Select when caller specifically needs to change the Legal Domain Registrant / WHOIS contact email (e.g., for transfer authorization or registrant verification) rather than the main Account Manager login.',
      'Explain Role & Reason options clearly so caller selects the right path (Account Owner/Primary, Admin/Tech, Domain Owner, or Other; Business sale, Re-name/Re-brand, Domain in wrong account, Business closed, Gain ownership, Deceased Holder).',
      'Send the improved PER or PCR customer email template (see Account Recovery & ACF section above) detailing full-color physical Photo ID, required supporting docs (max 40 MB), and the mandatory separate ID Verification email link.'
    ],
    escalationPath: 'If caller forgot to click the separate ID Verification email link after submitting, remind them their ACF request stays paused until ID verification completes.'
  },
  {
    id: 'guide-acf-org-docs',
    category: 'Account Recovery & ACF',
    title: 'ACF Process: Organizational Changes, Primary Contact Replacement & Document Rules',
    symptoms: [
      'Business sale, business re-name/re-brand, business closed, or domain registered in wrong account',
      'Customer unable to modify account/billing/ownership directly due to Network Solutions user role restrictions',
      'Customer’s previous ACF submission was rejected for unreadable, cropped, or digital-screen ID photos'
    ],
    steps: [
      'Direct caller to https://www.networksolutions.com/my-account/account-recovery-new and enter ANY domain in the account (one submission applies to all domains in the account).',
      'Select Role → Select Change Type (Business sale, Business re-name/re-brand, Domain registered in wrong account, Business closed, or Other with description) → Confirm contact with current owner (No contact or unwilling owner requires Court Order / legal documentation).',
      'Enter valid contact info (becomes user profile email) → Check ID Verification acknowledgement (caller MUST complete the separate ID verification email link sent after submitting, or request will NOT be reviewed).',
      'Verify strict upload requirements: 1 unexpired full-color physical Gov Photo ID (Driver’s license, State ID, Military ID, Passport — NO B&W, NO screenshots/screen photos) PLUS at least 2 supporting docs matching org name & address (90-day Utility bill / Credit card / Bank statement, Lease, Vehicle reg/insurance, Visa, Voided check). Full uncropped page in .pdf/.jpg/.png/.jpeg/.doc/.docx (max 40 MB).'
    ],
    escalationPath: 'Allow 24–48 business hours for review. Specialists follow up via email under the ACF-prefixed ticket; ACF support helpline: 1-866-908-3442.'
  },
  {
    id: 'guide-acf-deceased',
    category: 'Account Recovery & ACF',
    title: 'ACF Process: Replacing a Deceased Account Holder',
    symptoms: [
      'Caller reports the Primary Contact or Account Holder on a Network Solutions account is deceased',
      'Authorized representative or beneficiary needs to take over management, renewals, or billing',
      'Caller asks which form option and legal documents are required for estate/heir access'
    ],
    steps: [
      'Go to https://www.networksolutions.com/my-account/account-recovery-new, enter the associated domain, and click Continue.',
      'Under "What is your role?", select "Other" → Continue → Under "What are you trying to do?", select "Account Holder Deceased".',
      'Provide an existing User ID the requestor controls (not the current Primary Contact) or create a new User ID.',
      'Collect & upload required files (.pdf/.jpg/.png/.jpeg/.doc/.docx, max 40 MB, full color, uncropped): Valid unexpired physical Gov Photo ID PLUS at least 1 supporting document matching the ID name (Death certificate, Letters of Testimony/Will/Gov docs, Requestor ID listed on LOT as recipient, Court order, or Other legal documentation).'
    ],
    escalationPath: 'Advise requestor to check email for the separate ID Verification link and allow 24–48 business hours under the ACF ticket for review.'
  },
  {
    id: 'guide-email-auth-syntax',
    category: 'Email Auth (SPF/DKIM/DMARC)',
    title: 'SPF, DKIM & DMARC: Where to Obtain Records & Exact DNS Formatting',
    symptoms: [
      'Customer asks where to get DKIM or DMARC values for Google Workspace, M365, cPanel, or marketing apps',
      'Outbound emails land in Spam/Junk or bounce with "550 5.7.26 Unauthenticated email / DMARC fail"',
      'Customer pasted duplicate SPF records or appended domain name twice in DNS selector host'
    ],
    steps: [
      'Obtain DKIM from the Email Provider (never guess cryptographic keys): Google Workspace → Admin Console > Apps > Google Workspace > Gmail > Authenticate email; Microsoft 365 → Defender/Exchange > Domain DKIM (selector1/selector2 CNAMEs); cPanel/Hosting → Email Deliverability; 3rd-party senders (Mailchimp/SendGrid) → Domain Authentication settings.',
      'SPF Format (TXT record at @ root): Combine ALL authorized senders into ONE v=spf1 record, max 10 DNS lookups (e.g., v=spf1 include:_spf.google.com include:spf.protection.outlook.com ~all). NEVER publish two separate v=spf1 TXT records.',
      'DKIM Format (TXT or CNAME): Host uses the selector only (e.g., google._domainkey or selector1._domainkey — do not double-type .yourdomain.com if the DNS panel auto-appends it). Wait for propagation and click Start Authentication / Enable DKIM in the mail provider.',
      'DMARC Format (TXT record at _dmarc): Publish ONE TXT record starting with p=none to monitor safely before strict enforcement (e.g., v=DMARC1; p=none; rua=mailto:dmarc@yourdomain.com; pct=100), then upgrade to p=quarantine or p=reject once all legitimate senders pass alignment.'
    ],
    escalationPath: 'If DNS is hosted externally (Cloudflare, Wix, Squarespace, Shopify), provide exact TXT/CNAME values and advise customer to add them at their active nameserver provider.'
  },
  {
    id: 'guide-email-auth-troubleshoot',
    category: 'Email Auth (SPF/DKIM/DMARC)',
    title: 'Troubleshooting SPF PermError, DKIM Fail & DMARC Bounce Issues',
    symptoms: [
      'Emails still fail SPF/DKIM/DMARC checks hours after adding DNS records',
      'Website contact form, billing software, or CRM emails bounce after setting p=reject',
      'Bounce reports "SPF PermError: Too many DNS lookups" or "Multiple SPF records found"'
    ],
    steps: [
      'Verify Authoritative Nameservers FIRST: Run WHOIS/NS check. Editing DNS inside Network Solutions has zero effect if nameservers point to Cloudflare, Wix, GoDaddy, or another host.',
      'Fix Multiple SPF / Lookup Overflow: Merge multiple TXT "v=spf1..." records into a single TXT record. Remove unused include: mechanisms so total DNS lookups stay at or below 10.',
      'Check DKIM Selector & Enable Toggle: Confirm the TXT/CNAME host resolves without double domain suffix (e.g., selector1._domainkey.domain.com) and verify DKIM signing is actually switched ON inside Google/M365/cPanel.',
      'Fix DMARC Rejecting Legitimate Mail: Temporarily change _dmarc policy from p=reject to p=none (or p=quarantine) while adding the missing sender to SPF and configuring aligned DKIM.',
      'Verify Propagation & Headers: Allow up to 1–48 hours depending on TTL, then confirm SPF: PASS, DKIM: PASS, and DMARC: PASS using Gmail "Show Original" or an authentication lookup tool.'
    ],
    escalationPath: 'Route complex server-side mail routing or third-party CRM alignment issues to WSH / DEAM email specialists per SOS scope.'
  },
  {
    id: 'guide-email-receiving-checklist',
    category: 'Email Auth (SPF/DKIM/DMARC)',
    title: 'Receiving Issues EMAIL Checklist (DNS, Platforms, POP/Forwarding & VOC)',
    symptoms: [
      'Customer is not receiving incoming emails in Webmail or their Mail Client',
      'Emails arrive in Inbox briefly and then immediately disappear (POP client behavior)',
      'Agent needs the platform check mapping (OXCloud → CMC, Roundcube/Standard → CSFE, OX → PCP) or VOC escalation rule'
    ],
    steps: [
      'Account, Domain & DNS Basics: Verify DNS is entered properly & provisioning correctly, check if DNS was recently changed, confirm account is NOT suspended, domain name is active, and Email Box is > 4 hours old and in an active state (not expired).',
      'Bouncebacks & Client Isolation: Ask if sender receives a bounceback and what it says (ask for a copy of the bounceback). Send a test email to see if webmail works fine; determine if caller uses webmail vs. email client and whether only the email client has the issue.',
      'Check the Email Platform: OXCloud → check CMC for more details; Roundcube or Standard Email → check CSFE; OX → check the PCP.',
      'Quota, Filters, Forwarding, POP & Latency: Check if customer is over webmail quota, has custom filters on webmail/client set to delete emails, has webmail forwarding set to NOT leave a copy, sees emails appear in Inbox then immediately disappear (indicative of a POP client not leaving a copy), or is experiencing delivery latency.'
    ],
    escalationPath: 'If all items are checked and webmail is STILL not receiving email, proceed with escalation — UNLESS there is an ongoing VOC, in which case check the VOC and follow the active advice being told.'
  },
  {
    id: 'guide-cloud-mail-troubleshooting',
    category: 'Cloud Mail',
    title: 'Resolving Common Cloud Mail Issues (Login, Delay Headers & Spam/Allowlist)',
    symptoms: [
      'Customer cannot sign in to Cloud Mail, webmail is slow/stuck, or delivery timing is excessive',
      'Missing expected emails in Inbox, forwarding fails, or POP3/IMAP connection errors occur',
      'Spam filter is too weak or falsely blocking legitimate senders'
    ],
    steps: [
      'Login & Performance Issues: Clear cache, try another browser or Private/Incognito browsing mode. For login issues, use "Forgot Password?" (sends code to recovery email) or have Account Administrator reset via Account Manager.',
      'Delivery Delays & Missing Mail: Check Spam & custom folders/filters. Inspect headers via More actions ("...") → View source to compare sent vs. received timestamps. Verify auto-forwarding settings if forwarding fails.',
      'Spam Filter Tuning: Weak filter → Mark as Spam, add rule conditions, add to Blocklist, or enable Anti-Phishing Protection (Business Email). Overly aggressive filter → Add sender to Allowlist or mark Not Spam (Note: Not Spam does NOT auto-add sender to Allowlist).'
    ],
    escalationPath: 'Contact Cloud Mail support via chat if login/performance persists after cache + browser switch, header delay is excessive, or non-deleted messages vanished completely.'
  },
  {
    id: 'guide-cloud-mail-manage-recover',
    category: 'Cloud Mail',
    title: 'Cloud Mail: Clean Up, Archive, Delete & Lazy Expunge (14-Day Recovery)',
    symptoms: [
      'Customer sees client-deleted emails lingering in Cloud Mail webmail or wants to archive without losing storage',
      'Customer permanently deleted emails from Trash and wants to know if recovery is possible',
      'Confusion over Business Email vs. Hosting Package eligibility for Lazy Expunge'
    ],
    steps: [
      'Clean Up Folders (at mail.<domain>.<ext>): Select folder (e.g., Drafts) → click Actions icon → select Clean Up to flush lingering client-deleted items.',
      'Archive Emails: Select email → toolbar Archive icon (auto-files under calendar-year subfolder). Note: Archived emails STILL count toward overall email storage quota.',
      'Delete & Standard Trash Recovery: Toolbar Delete moves email to Trash (move back via Move icon). Deleting inside Trash or enabling "Permanently remove deleted emails" is permanent unless eligible for Lazy Expunge.',
      'Lazy Expunge (Business Email ONLY — 14 Days): Trash horizontal ellipsis ("...") → Recover Deleted Items → check messages → Move Selected Items → choose folder → Move. Not available on hosting-package email.'
    ],
    escalationPath: 'If > 14 days have passed, email is under a hosting package, or items do not appear in Recover Deleted Items, Customer Support cannot recover them.'
  },
  {
    id: 'guide-dns-adns-records',
    category: 'DNS & ADNS',
    title: 'Comprehensive DNS & Advanced DNS (ADNS) Records Reference',
    symptoms: [
      'Customer asks how DNS connects their domain name to a website or IP address',
      'Website fails to load because Nameservers or A / AAAA / CNAME records are misconfigured',
      'Customer needs to point email (MX), verify domain (TXT), restrict SSL issuers (CAA), or locate network services (SRV)'
    ],
    steps: [
      'Explain DNS & Nameservers: DNS acts like an internet phone directory mapping domain names to IP addresses. Nameservers MUST be set up properly so DNS servers point the domain to the hosting provider and browsers can populate the website.',
      'Use Advanced DNS (ADNS) when pointing domain/email to external providers, changing IPs, modifying email routing, or increasing DNS/email security.',
      'Select exact ADNS record type: A (IPv4 numeric IP), AAAA (IPv6 address), CNAME (domain alias redirecting traffic), MX (directs email to mail server), TXT (text info for host/verification/SPF/DMARC), DKIM (digital email signature), CAA (restricts allowed SSL certificate providers), SRV (locates network services like VoIP, FTP, printer).',
      'Remind customer to edit ADNS records ONLY at their active authoritative Nameserver host and allow standard DNS propagation.'
    ],
    escalationPath: 'Verify authoritative Nameservers first before modifying ADNS records; follow DEAM SOS scope for complex zone edits.'
  },
  {
    id: 'guide-dns-pointing-reverse-zone',
    category: 'DNS & ADNS',
    title: 'Domain Pointing (301 / Pointers), Reverse DNS & Zone Files',
    symptoms: [
      'Customer only wants to forward all traffic from one domain to another without editing individual records',
      'Customer asks what Reverse DNS (rDNS) or a DNS Zone File is',
      'Confusion between simple Domain Pointing/301 Redirect vs. fine-tuned Advanced DNS edits'
    ],
    steps: [
      'Simple Forwarding (301 Redirect / Domain Pointers): Recommend 301 Redirect or Domain Pointers when forwarding all domain traffic without needing custom subdomains or split services.',
      'Fine-Tuned Routing (Direct ADNS): Manage individual A, AAAA, CNAME, MX, SRV, CAA, TXT, and DKIM records directly when website hosting, email, or verification live on separate providers.',
      'Reverse DNS (rDNS): Explain that Reverse DNS is the opposite of standard DNS—entering an IP address initiates a search for the domain name assigned to that IP address.',
      'Zone Files: Explain that a domain’s Zone File contains all configuration information about the domain’s zone and Advanced DNS records.'
    ],
    escalationPath: 'Check whether hosting/ISP manages PTR (Reverse DNS) since Reverse DNS is typically controlled by the IP block/server owner.'
  },
  {
    id: 'guide-accounts-types-overview',
    category: 'Accounts & Merging',
    title: 'Understanding Business (Organizational) vs. Personal (Individual) Accounts',
    symptoms: [
      'Customer asks the difference between Organizational (Business) and Personal (Individual) account ownership',
      'Confusion over Account Holder vs. Primary Contact roles on a Network Solutions account',
      'Caller wants to combine multiple accounts and asks what happens to billing, products, and domains'
    ],
    steps: [
      'Organizational (Business) Accounts: Set up for organizations/companies. The Account Holder is listed as the organization name, an individual from the organization is designated as the Primary Contact, and there is only ONE Primary Contact per account.',
      'Personal (Individual) Accounts: Set up for personal use. The same person serves as both the Account Holder and the Primary Contact (limit: ONE Primary Contact per account).',
      'Merging Eligibility & Selection: Both Organizational and Personal account types can be merged. Customer must decide which account to KEEP and which to merge into it.',
      'Mandatory Merge Warnings: Disclose that merging places domains on a 60-day transfer lock, the process is irreversible, and all billing information, products, and services move to the account selected to keep.'
    ],
    escalationPath: 'If caller cannot identify or access the Primary Contact email to verify ownership, evaluate ACF Primary Contact Replacement workflow.'
  },
  {
    id: 'guide-accounts-merge-process',
    category: 'Accounts & Merging',
    title: 'Assisting Customers in Merging Accounts, Unmerging & Offline Escalations',
    symptoms: [
      'Account Holder or Primary Contact wants to merge two Network Solutions accounts (or Register.com / Web.com)',
      'Customer has unconnected accounts with different contact info or needs deleted users restored',
      'Customer asks how to unmerge an account or hits an error in Accounts & Users > Merge Accounts'
    ],
    steps: [
      'Check User ID Prerequisite & Impacts: If multiple Network Solutions accounts have different contact info and are not connected, customer MUST merge User IDs first. Warn that any users associated with the merged-away account will be deleted (must be re-added to the kept account), all billing/products move to the kept account, domains receive a 60-day transfer lock, and merging is irreversible.',
      'Self-Service Steps (8 Steps): Log in to Account Manager → click User Profile (upper right) → Accounts & Users → click Merge Accounts → pop-up confirms max 2 accounts at a time, click Continue → select Account to KEEP, click Continue → select Account to MERGE, click Continue → check Service Agreements box → click Merge. (Or send the "How to Merge Accounts" article.)',
      'Register.com® or Web.com® Merge Requests: Customer must transfer their domain to Network Solutions® ("Initiating transfers into Network Solutions" in "What Is the Process to Transfer A Domain Name?").',
      'Unmerging Accounts: Since merges cannot be undone, customer must transfer the domain to their other Network Solutions® account ("Initiating Transfers into Another Network Solutions Account" in "What Is the Process to Transfer A Domain Name?").'
    ],
    escalationPath: 'If the customer encounters issues merging their accounts, escalate to Offline Escalations.'
  },
  {
    id: 'guide-1',
    category: 'CSAT & Survey',
    title: 'Survey Transfer Protocol & Best Practices',
    symptoms: [
      'Customer disconnects before survey introduction',
      'Survey transfer drops or fails to initiate in telephony bar',
      'Transfer to Survey metric below 50% target'
    ],
    steps: [
      'Plant the survey seed at the beginning/middle: "I will be happy to assist you today, and at the end of the call, there will be a brief 2-question survey about my service."',
      'Ensure FCR by confirming resolution: "Have I fully resolved all your questions and concerns today?"',
      'Deliver the warm handoff script: "Please stay on the line for a short 2-question survey regarding my assistance. Your feedback means a lot to me!"',
      'Press the designated Survey Transfer button in the softphone widget and wait for the carrier tone before disconnecting.'
    ],
    escalationPath: 'If telephony transfer button is unresponsive or produces an error tone, report to Real-Time Operations (RTO) with agent extension and call ID.'
  },
  {
    id: 'guide-2',
    category: 'Leads & Sales',
    title: 'Lead Generation & Opportunity Logging Flow',
    symptoms: [
      'Lead was not counted in running tally after customer expressed interest',
      'Opportunity status stuck in Pending or unassigned in CRM',
      'Agent unsure when to pitch sales acquisition vs renewal'
    ],
    steps: [
      'Identify trigger words during troubleshooting: customer mentions expanding licenses, adding team members, upgrading hardware, or upcoming contract renewal.',
      'Transition naturally: "Since you mentioned needing more capacity, I can connect you with our specialist or lock in an exclusive acquisition rate today."',
      'Capture verified contact details: primary phone, decision maker email, and best time to call.',
      'In CRM / Pega, navigate to "Create Opportunity", select Lead Type (Acquisition or Renewal), and submit before dispositioning the call.'
    ],
    escalationPath: 'For high-value corporate opportunities ($5,000+), flag to Team Lead immediately for warm transfer.'
  },
  {
    id: 'guide-3',
    category: 'Telephony & Audio',
    title: 'Softphone & Headset Audio Troubleshooting',
    symptoms: [
      'Customer cannot hear agent or reports severe echo',
      'One-way audio or dead air on answered calls',
      'Softphone shows "Not Ready" or "State Desync"'
    ],
    steps: [
      'Check headset USB connection and ensure default communication device is set to your headset in Sound Settings.',
      'Toggle Mute button on physical headset wire to verify hardware state.',
      'If one-way audio occurs, change your softphone status to Aux/Break, refresh the browser telephony tab, and re-login.',
      'Check browser permissions: ensure microphone access is allowed on the telephony domain.'
    ],
    escalationPath: 'If audio issues persist across 2 consecutive calls, notify IT Helpdesk & RTO to check VPN audio tunnel latency.'
  },
  {
    id: 'guide-4',
    category: 'Tools & CRM',
    title: 'Pega CRM Case Loading & Sync Delays',
    symptoms: [
      'Pega case takes longer than 15 seconds to load on incoming ANI popup',
      'Case status will not advance to Resolved or survey trigger missing',
      'Error message: "Lock held by another user"'
    ],
    steps: [
      'Do not rapidly click refresh as this spawns multiple case locks.',
      'Clear browser application cache for the Pega domain or open an incognito session if session cookies are stale.',
      'If "Lock held by another user" appears, wait 60 seconds for the automated session timeout or ask team lead to force-release.',
      'Ensure all mandatory fields (Root Cause, Resolution Code, Customer Verification) are completed before clicking Finish.'
    ],
    escalationPath: 'Persistent Pega error codes (e.g. PRPC-500) must be logged with the incident ticket channel.'
  },
  {
    id: 'guide-5',
    category: 'Escalation',
    title: 'Supervisor Escalation & De-escalation Workflow',
    symptoms: [
      'Customer aggressively demands a supervisor or manager',
      'Repeat caller with 3+ unresolved tickets in 48 hours',
      'Threats of legal action or regulatory complaints'
    ],
    steps: [
      'Acknowledge and validate: "I understand how frustrating this has been, and I want to personally ensure we resolve this for you."',
      'Apply the 2-Attempt De-escalation Rule: Attempt resolution by explaining your capability to solve the issue before initiating transfer.',
      'If customer insists on a supervisor, put customer on polite hold (max 2 minutes): "Please allow me 1-2 minutes while I brief my supervisor on everything we have discussed."',
      'Reach out to floor supervisor via internal chat with Customer Account ID, Issue Summary, and Attempted Solution before transferring.'
    ],
    escalationPath: 'Floor Supervisor queue or Escalation Desk extension 4401.'
  }
];
