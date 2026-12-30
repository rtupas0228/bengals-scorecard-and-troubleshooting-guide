import React, { useState } from 'react';
import {
  ShieldAlert,
  KeyRound,
  FileCheck,
  UserCheck,
  Building2,
  UserX,
  CheckCircle2,
  XCircle,
  Copy,
  Clock,
  Lock,
  Mail,
  Smartphone,
  BookOpen,
  MessageSquareOff,
  FilePlus2,
  AtSign,
  Globe,
  ClipboardList
} from 'lucide-react';

interface AcfProcessPlaybookProps {
  onShowToast?: (message: string) => void;
  searchQuery?: string;
}

type AcfSubTab = 'triage' | 'links_options' | 'templates' | 'org_form' | 'deceased';

interface EmailTemplateCard {
  id: string;
  badge: string;
  title: string;
  whenToUse: string;
  subject: string;
  body: string;
}

const PER_PCR_EMAIL_TEMPLATES: EmailTemplateCard[] = [
  {
    id: 'per-primary-email',
    badge: 'PER • Primary Email Change',
    title: 'PER Template — Primary Email Address Change (Inaccessible Primary Email)',
    whenToUse:
      'Use when the account has a domain name and the customer lost access to the Primary Contact email on file and needs to update the Account Manager login / Primary Email address.',
    subject: 'Action Required: Instructions to Update Your Primary Email Address (Account Recovery Form)',
    body: `Hello [Customer Name],

Thank you for contacting Network Solutions Support. Since you no longer have access to the Primary Email Address currently on file for your account, please follow these step-by-step instructions to complete a Primary Email Address Change using our Account Recovery Form (ACF):

1. Open the Account Recovery Form:
   https://www.networksolutions.com/my-account/account-recovery-new
2. Enter ANY domain name registered or hosted in your account and click Continue (one submission covers all domains under the same account).
3. Select your Role (e.g., Account Owner/Primary or Domain Owner) and choose the option for a Primary Email Address Change / Account Access update.
4. Confirm whether you have contact with the listed Account Holder and enter your valid contact information—note that the NEW email address you enter here will become the updated email on your profile.
5. Check the ID Verification acknowledgement box.
6. Upload your required verification documents (accepted formats: .pdf, .jpg, .png, .jpeg, .doc, .docx; max file size 40 MB):
   • Valid, unexpired, FULL-COLOR photo or scan of a physical Government-Issued Photo ID (Driver's License, State ID, Military ID, or Passport). Black-and-white copies, digital IDs, or photos of a screen are NOT accepted.
   • Supporting documentation matching your name/organization and address on file, showing the FULL uncropped, unredacted page (e.g., utility bill, bank statement, or credit card statement dated within 90 days).
7. Check the agreement boxes and click Submit.

IMPORTANT NEXT STEP — ID VERIFICATION EMAIL:
After submitting the form, you will receive an email confirmation with your ticket number starting with "ACF-" PLUS a separate email containing an ID Verification link. Please open that link right away to complete identity verification—your request cannot be reviewed until ID verification is completed.

Processing Time: Please allow 24–48 business hours for our Account Recovery Team to review your submission and follow up via email. Need help? Call 1-866-908-3442.

Best regards,
[Agent Name]
Network Solutions Support`
  },
  {
    id: 'pcr-primary-contact',
    badge: 'PCR • Primary Contact Replacement',
    title: 'PCR Template — Primary Contact Replacement & Organizational Changes',
    whenToUse:
      'Use when replacing an unreachable/former Primary Contact, or processing organizational changes (Business Sale, Re-name/Re-brand, Domain in Wrong Account, Business Closed).',
    subject: 'Action Required: Primary Contact Replacement & Account Recovery Instructions',
    body: `Hello [Customer Name],

Thank you for reaching out to Network Solutions Support. To replace the Primary Contact or update organizational ownership on your account, please submit a Primary Contact Replacement request via our Account Recovery Form (ACF):

1. Go to the Account Recovery Form:
   https://www.networksolutions.com/my-account/account-recovery-new
2. Enter any domain associated with the account and click Continue (you only need to submit this form once for all domains in the same account).
3. Select the role that best describes your relationship to the account (Account Owner/Primary, Admin/Tech, Domain Owner, or Other) and click Continue.
4. Select the reason that matches your situation:
   • Business sale / Business re-name or re-brand / Domain registered in wrong account / Business closed / Other (describe your situation in detail).
5. Indicate whether you are in contact with the current Account Holder:
   • If Yes: Work with the current owner or check "I already have a court order or legal documentation".
   • If No: Check "I already have a court order or legal documentation" (a court order or legal proof is required when the current Primary Contact is unavailable/unresponsive).
6. Enter your valid contact information (your email entered here will be associated with the updated profile) and acknowledge the ID Verification notice.
7. Upload clear, FULL-COLOR, uncropped documents (.pdf, .jpg, .png, .jpeg, .doc, .docx; max 40 MB):
   • Physical Government-Issued Photo ID (valid, unexpired, full color—must match the name on your legal documentation; no B&W or screen photos).
   • At least TWO Organizational Supporting Documents matching the organization name & address on the account (90-day utility bill, bank/credit card statement, lease, vehicle registration/insurance, visa, or voided check), PLUS court order/legal documentation if applicable.
8. Add any helpful context in Additional Details, check "I agree to these conditions", and click Submit.

IMPORTANT:
• Watch your inbox for TWO emails: (1) your confirmation ticket starting with "ACF-" and (2) a separate ID Verification link. Your case will NOT enter review until the ID verification link is completed.
• Standard review time is 24–48 business hours.

Best regards,
[Agent Name]
Network Solutions Support`
  },
  {
    id: 'domain-registrant-email',
    badge: 'Domain Registrant Email Change',
    title: 'Domain Registrant Email Address Change Template (WHOIS / Transfer Contact)',
    whenToUse:
      'Use when the customer needs to update the Domain Registrant (legal domain owner / WHOIS / transfer authorization) email rather than the Account Manager Primary Contact email.',
    subject: 'Instructions to Update Your Domain Registrant Email Address (Account Recovery Form)',
    body: `Hello [Customer Name],

Per our conversation, updating your Domain Registrant Email Address changes the registered domain contact used for WHOIS records, domain ownership verification, and transfer authorizations (distinct from your Account Manager login email). Please follow these steps:

1. Visit the Account Recovery Form:
   https://www.networksolutions.com/my-account/account-recovery-new
2. Enter the specific domain name (or any domain in the same account) and click Continue.
3. Select "Domain Owner" (or the role that reflects your relationship) and choose the option for a Domain Registrant Email Address Change.
4. Provide your current, valid contact information and specify the NEW Domain Registrant email address you want applied.
5. Check the ID Verification acknowledgement box and upload:
   • Unexpired, full-color photo/scan of your physical Government-Issued Photo ID (Driver's License, State ID, Military ID, or Passport).
   • Supporting documentation matching the domain registrant/organization name and address (full uncropped page in .pdf, .jpg, .png, .jpeg, .doc, or .docx; max 40 MB).
6. Agree to the terms and click Submit.

Important Reminders:
• Complete the separate ID Verification email link immediately after submitting so our specialists can review your request.
• Your ticket number will begin with "ACF-" and takes 24–48 business hours to review.

Best regards,
[Agent Name]
Network Solutions Support`
  },
  {
    id: 'closed-acf-new-link',
    badge: 'Closed ACF Case • New Link',
    title: 'Closed ACF Case Follow-Up — New ACF Link Initiation Template',
    whenToUse:
      'Use whenever a previous ACF case is already Closed. Agents MUST generate and send a NEW ACF link to start a fresh case instead of contacting ACF chat.',
    subject: 'Your New Account Recovery Form (ACF) Link & Checklist to Initiate a New Case',
    body: `Hello [Customer Name],

Because your previous Account Recovery request has already been closed, we cannot reopen that closed ticket. Please initiate a new Account Recovery request using the fresh link below so our team can review your case right away:

1. Start a New Submission Here:
   https://www.networksolutions.com/my-account/account-recovery-new
2. Enter your domain name and select the exact option you need:
   • Choose Primary Email Address Change (PER) to update your Account Manager login/Primary Contact email, OR
   • Choose Domain Registrant Email Address Change to update your Domain Registrant / WHOIS email.
3. Avoid the top rejection causes before clicking Submit:
   • Government Photo ID MUST be full color, unexpired, sharp, and photographed directly from the physical card (NO black-and-white scans, NO screenshots of digital IDs or screens).
   • Upload FULL, uncropped, unredacted pages of required supporting documents (.pdf, .jpg, .png, .jpeg, .doc, or .docx; max 40 MB) dated within 90 days where required.
   • Check your email immediately after submitting for the separate ID Verification link—your new ACF ticket will not be reviewed until ID verification is completed.

Once submitted, you will receive a new ticket confirmation starting with "ACF-". Please allow 24–48 business hours for review.

Best regards,
[Agent Name]
Network Solutions Support`
  }
];

const ACF_OPTIONS_TRAINING = [
  {
    group: 'Link Path Selection (CRITICAL)',
    option: 'Primary Email Address Change (PER / PCR)',
    purpose: 'Updates the Account Holder / Primary Contact email on the Network Solutions account.',
    whenToSelect:
      'Customer lost access to Primary Email on file, cannot receive password resets/2FA alerts, or needs Primary Contact replaced for Account Manager control.'
  },
  {
    group: 'Link Path Selection (CRITICAL)',
    option: 'Domain Registrant Email Address Change',
    purpose: 'Updates the Domain Registrant (WHOIS / transfer / legal registrant) email on a domain.',
    whenToSelect:
      'Customer already manages or knows their account needs WHOIS / Domain Registrant contact updated specifically for domain ownership or transfer authorization.'
  },
  {
    group: 'No-Domain Exception (Non-ACF)',
    option: 'GSR > Change Forms (NO Domain Name)',
    purpose: 'Recovers account access for accounts with hosting/email/other products that do NOT have any domain name.',
    whenToSelect:
      'ALWAYS select GSR > Change Forms when the customer’s account has NO domain name—the ACF form requires a domain name and will block them.'
  },
  {
    group: 'Escalation Exception (No ACF Chat)',
    option: 'Create Escalation Ticket',
    purpose: 'Resolves sync/display failure when Primary Email was updated with valid customer access.',
    whenToSelect:
      'Customer HAS account access and updated Primary Email, but the new email is not reflected. Create an escalation ticket—do NOT ping ACF team in chat.'
  },
  {
    group: 'ACF Role Options',
    option: 'Account Owner / Primary',
    purpose: 'Identifies requester as full account owner managing billing, domains, and users.',
    whenToSelect: 'Requester is the rightful owner of the organization or personal account.'
  },
  {
    group: 'ACF Role Options',
    option: 'Admin / Tech or Domain Owner',
    purpose: 'Reflects delegated technical/admin manager or listed domain registrant role.',
    whenToSelect: 'Requester handles technical admin duties or is listed specifically as the domain registrant rather than full account primary.'
  },
  {
    group: 'ACF Role & Reason',
    option: 'Other → Account Holder Deceased',
    purpose: 'Transfers ownership/management from a deceased Primary Contact to an authorized representative/heir.',
    whenToSelect: 'Select Role = "Other", then Reason = "Account Holder Deceased". Requires Gov Photo ID + Death Certificate / LOT / Will / Court Order.'
  },
  {
    group: 'ACF Org Change Reasons',
    option: 'Business Sale / Re-name / Re-brand / Closed / Wrong Account',
    purpose: 'Updates account ownership or legal entity records when user roles block direct edits in Account Manager.',
    whenToSelect:
      'Choose matching organizational transition reason; requires Color Physical Photo ID + at least 2 Org Supporting Docs (and Court Order if prior owner is unreachable/unwilling).'
  }
];

export const AcfProcessPlaybook: React.FC<AcfProcessPlaybookProps> = ({
  onShowToast,
  searchQuery = ''
}) => {
  const [subTab, setSubTab] = useState<AcfSubTab>('triage');
  const [selectedLinkType, setSelectedLinkType] = useState<'primary_email' | 'registrant_email'>('primary_email');

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    onShowToast?.(`${label} copied to clipboard`);
  };

  const q = searchQuery.trim().toLowerCase();
  const isSearching = q.length > 0;

  const tokens = q.split(/\s+/).filter(Boolean);
  const matchesTokens = (text: string) => tokens.every(t => text.toLowerCase().includes(t));

  // Match helpers when global search is active
  const triageKeywords =
    'acf triage scope aht gsr change forms no domain primary email not reflected escalation ticket chat closed acf new link forgot user id password 2fa recovery key trusted phone 10 minutes locked account recovery form';
  const linksOptionsKeywords =
    'acf link primary email address change domain registrant email address change per pcr role owner admin tech other business sale rebrand closed wrong account deceased options training';
  const templatesKeywords =
    'per pcr email template customer instructions primary email address change primary contact replacement domain registrant email closed acf case new link action required 40 mb id verification';
  const orgFormKeywords =
    'organizational changes 9-step government photo id driver license state id military passport supporting documents utility bill lease credit card bank statement vehicle registration visa voided check 90 days 40 mb color physical';
  const deceasedKeywords =
    'deceased account holder death certificate letters of testimony lot will court order estate heir requestor id';

  const matchesTriage = !isSearching || matchesTokens(triageKeywords);
  const matchesLinksOptions =
    !isSearching ||
    matchesTokens(linksOptionsKeywords) ||
    ACF_OPTIONS_TRAINING.some(row =>
      matchesTokens(`${row.group} ${row.option} ${row.purpose} ${row.whenToSelect}`)
    );
  const matchingTemplates = PER_PCR_EMAIL_TEMPLATES.filter(
    tpl =>
      !isSearching ||
      matchesTokens(`${tpl.badge} ${tpl.title} ${tpl.whenToUse} ${tpl.subject} ${tpl.body}`)
  );
  const matchesTemplates = !isSearching || matchingTemplates.length > 0 || matchesTokens(templatesKeywords);
  const matchesOrgForm = !isSearching || matchesTokens(orgFormKeywords);
  const matchesDeceased = !isSearching || matchesTokens(deceasedKeywords);

  if (
    isSearching &&
    !matchesTriage &&
    !matchesLinksOptions &&
    !matchesTemplates &&
    !matchesOrgForm &&
    !matchesDeceased
  ) {
    return null;
  }

  return (
    <div className="space-y-4">
      {/* Header Banner + AHT Guardrails (collapsed during active search for instant results) */}
      {!isSearching && (
        <div className="bg-gradient-to-r from-amber-950/60 via-slate-800/90 to-slate-800/90 border border-amber-500/30 rounded-xl p-5 shadow-lg space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5">
              <ShieldAlert className="w-5 h-5 text-amber-400" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 bg-amber-500/15 px-2.5 py-0.5 rounded border border-amber-500/30">
                ACF Scope, AHT Procedures &amp; PER / PCR Playbook
              </span>
            </div>
            <h3 className="font-bold text-white text-base">
              Account Recovery Form (ACF) Triage, Options Training &amp; Customer Email Templates
            </h3>
            <p className="text-xs text-slate-300 mt-1 max-w-3xl leading-relaxed">
              Standardize ACF scoping to minimize AHT: quickly verify domain presence (<strong className="text-sky-300">GSR &gt; Change Forms</strong> if no domain), avoid unnecessary ACF chats (<strong className="text-rose-300">Escalation Ticket</strong> if primary email change isn&apos;t reflected despite access), resend a <strong className="text-emerald-300">new ACF link</strong> on closed cases, and distinguish <strong className="text-white">Primary Email</strong> vs. <strong className="text-white">Domain Registrant Email</strong>.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                handleCopy('https://www.networksolutions.com/my-account/account-recovery-new', 'ACF Form URL')
              }
              className="flex items-center justify-between gap-2 bg-slate-900/80 hover:bg-slate-900 border border-amber-500/40 rounded-lg px-3 py-2 text-xs text-left transition-colors"
            >
              <div>
                <div className="text-[10px] uppercase tracking-wider text-amber-300 font-bold">Copy ACF Form Link</div>
                <div className="font-mono text-[11px] text-slate-200">networksolutions.com/my-account/account-recovery-new</div>
              </div>
              <Copy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            </button>
            <div className="flex items-center justify-between gap-3 bg-slate-900/70 border border-slate-700 rounded-lg px-3 py-1.5 text-[11px]">
              <span className="text-slate-400 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-sky-400" />
                Review SLA: <strong className="text-white">24–48 business hours</strong>
              </span>
              <span className="text-emerald-300 font-mono font-bold">Ticket: ACF-...</span>
            </div>
          </div>
        </div>

        {/* Critical AHT & Scope Guardrails Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
          <div className="bg-sky-500/10 border border-sky-500/30 rounded-lg p-3 text-xs space-y-1">
            <div className="font-bold text-sky-300 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span>No Domain Name? Use GSR</span>
            </div>
            <p className="text-[11px] text-slate-200 leading-snug">
              Accounts <strong>without domain names</strong> must be handled through <strong className="text-white">GSR &gt; Change Forms</strong> to regain access (do not send ACF).
            </p>
          </div>

          <div className="bg-rose-500/10 border border-rose-500/30 rounded-lg p-3 text-xs space-y-1">
            <div className="font-bold text-rose-300 flex items-center gap-1.5">
              <MessageSquareOff className="w-3.5 h-3.5 shrink-0" />
              <span>No ACF Chat on Sync Bugs</span>
            </div>
            <p className="text-[11px] text-slate-200 leading-snug">
              Primary email updated with customer access but <strong>not reflected</strong>? <strong className="text-white">Create an Escalation Ticket</strong>—do NOT contact ACF via chat.
            </p>
          </div>

          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-3 text-xs space-y-1">
            <div className="font-bold text-emerald-300 flex items-center gap-1.5">
              <FilePlus2 className="w-3.5 h-3.5 shrink-0" />
              <span>Closed ACF Case? New Link</span>
            </div>
            <p className="text-[11px] text-slate-200 leading-snug">
              If an ACF case is already <strong>Closed</strong>, immediately <strong className="text-white">generate and send a NEW ACF link</strong> to initiate a new case.
            </p>
          </div>

          <div className="bg-indigo-500/10 border border-indigo-500/30 rounded-lg p-3 text-xs space-y-1">
            <div className="font-bold text-indigo-300 flex items-center gap-1.5">
              <AtSign className="w-3.5 h-3.5 shrink-0" />
              <span>Distinguish Email Change Type</span>
            </div>
            <p className="text-[11px] text-slate-200 leading-snug">
              Specify <strong className="text-white">Primary Email Address Change</strong> (login/account) vs. <strong className="text-white">Domain Registrant Email Change</strong> (WHOIS).
            </p>
          </div>
        </div>

        {/* Sub-Navigation Pills (hidden when searching so all matching panels display cleanly) */}
        {!isSearching && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-700/70">
            <button
              type="button"
              onClick={() => setSubTab('triage')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border ${
                subTab === 'triage'
                  ? 'bg-amber-500/20 text-amber-200 border-amber-500/40'
                  : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border-slate-700'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>1. Rapid Triage &amp; Scope (AHT Guide)</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('links_options')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border ${
                subTab === 'links_options'
                  ? 'bg-amber-500/20 text-amber-200 border-amber-500/40'
                  : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border-slate-700'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>2. ACF Links &amp; Options Training</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('templates')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border ${
                subTab === 'templates'
                  ? 'bg-amber-500/20 text-amber-200 border-amber-500/40'
                  : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border-slate-700'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>3. Improved PER / PCR Email Templates</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('org_form')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border ${
                subTab === 'org_form'
                  ? 'bg-amber-500/20 text-amber-200 border-amber-500/40'
                  : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border-slate-700'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>4. Org Changes &amp; 9-Step Form</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('deceased')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border ${
                subTab === 'deceased'
                  ? 'bg-amber-500/20 text-amber-200 border-amber-500/40'
                  : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border-slate-700'
              }`}
            >
              <UserX className="w-3.5 h-3.5" />
              <span>5. Deceased Account Holder</span>
            </button>
          </div>
        )}
        </div>
      )}

      {/* PANEL 1: RAPID TRIAGE, SCOPE & SELF-SERVICE VS ACF */}
      {(isSearching ? matchesTriage : subTab === 'triage') && (
        <div className="space-y-4">
          {/* 5-Step Quick Determination Flow (Minimize AHT) */}
          <div className="bg-slate-800/80 border border-indigo-500/30 rounded-xl p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <h4 className="font-bold text-white text-sm flex items-center gap-2">
                <Clock className="w-4 h-4 text-indigo-400" />
                <span>5-Step Rapid Decision Guide: Does This Case Require ACF?</span>
              </h4>
              <span className="text-[11px] font-semibold text-indigo-300 bg-indigo-500/10 border border-indigo-500/30 px-2.5 py-0.5 rounded">
                AHT Optimization SOP
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5 text-xs">
              <div className="bg-slate-900/70 border border-slate-700 rounded-lg p-3 space-y-1">
                <div className="font-bold text-emerald-300">Step 1: Self-Service?</div>
                <p className="text-slate-300 leading-relaxed">
                  Has access to email, Trusted Phone, or 2FA Recovery Key? Guide via login reset/Recovery Key. Attempt lockout? Unlock via Support/Chat. <strong>No ACF.</strong>
                </p>
              </div>
              <div className="bg-slate-900/70 border border-sky-500/40 rounded-lg p-3 space-y-1">
                <div className="font-bold text-sky-300">Step 2: Has Domain?</div>
                <p className="text-slate-200 leading-relaxed">
                  <strong>NO domain name on account?</strong> Handle via <strong className="text-white">GSR &gt; Change Forms</strong> to restore access. <strong>Do not send ACF.</strong>
                </p>
              </div>
              <div className="bg-slate-900/70 border border-rose-500/40 rounded-lg p-3 space-y-1">
                <div className="font-bold text-rose-300">Step 3: Email Not Reflected?</div>
                <p className="text-slate-200 leading-relaxed">
                  Customer <strong>has access</strong> &amp; updated primary email, but change isn&apos;t showing? <strong className="text-white">Create an Escalation Ticket</strong>. <strong>Do NOT chat ACF team.</strong>
                </p>
              </div>
              <div className="bg-slate-900/70 border border-emerald-500/40 rounded-lg p-3 space-y-1">
                <div className="font-bold text-emerald-300">Step 4: Closed ACF?</div>
                <p className="text-slate-200 leading-relaxed">
                  Previous ACF ticket is already <strong>Closed</strong>? <strong className="text-white">Generate &amp; send a NEW ACF link</strong> to initiate a fresh case immediately.
                </p>
              </div>
              <div className="bg-slate-900/70 border border-amber-500/40 rounded-lg p-3 space-y-1">
                <div className="font-bold text-amber-300">Step 5: Send Exact ACF</div>
                <p className="text-slate-200 leading-relaxed">
                  Eligible domain account: specify <strong>Primary Email Change (PER)</strong> vs. <strong>Domain Registrant Email Change</strong>, or <strong>PCR / Org / Deceased</strong> + send detailed template.
                </p>
              </div>
            </div>
          </div>

          {/* Decision Matrix: Does This Require ACF? */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-slate-800/80 border border-rose-500/30 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-white text-sm flex items-center gap-2">
                  <FileCheck className="w-4 h-4 text-rose-400" />
                  <span>Cases That REQUIRE the ACF Process (Domain Accounts)</span>
                </h4>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30">
                  Submit ACF
                </span>
              </div>
              <ul className="space-y-2 text-xs text-slate-200">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Primary Email Address Change (No Email Access):</strong> Customer cannot reset password or receive verification codes because the Primary Email is inaccessible.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Domain Registrant Email Change:</strong> Updating the Domain Registrant / WHOIS / transfer email when direct Account Manager edits are blocked or unauthorized.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Primary Contact Replacement (PCR):</strong> Former employee, web developer, or unreachable contact is listed as Primary Contact and must be replaced.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Organizational Role Restrictions / Court Order:</strong> Business sale, re-name/re-brand, domain in wrong account, business closed, or unresponsive owner dispute.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Deceased Account Holder &amp; Closed ACF Retries:</strong> Estate replacement OR starting a fresh submission via a <strong>new ACF link</strong> when an older ACF case is Closed.
                  </span>
                </li>
              </ul>
            </div>

            <div className="bg-slate-800/80 border border-emerald-500/30 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-white text-sm flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-emerald-400" />
                  <span>Non-ACF Handling Paths (NO ACF Form / NO ACF Chat)</span>
                </h4>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  Skip ACF
                </span>
              </div>
              <ul className="space-y-2 text-xs text-slate-200">
                <li className="flex items-start gap-2">
                  <XCircle className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-sky-300">Account WITHOUT a Domain Name:</strong> Do NOT use ACF—route through <strong className="text-white">GSR &gt; Change Forms</strong> to help customer regain account access.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-rose-300">Primary Email Change Not Reflected Despite Access:</strong> Customer has access and updated Primary Email, but update didn&apos;t stick &rarr; <strong className="text-white">Create Escalation Ticket</strong> (NO ACF team chat).
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <XCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Forgot User ID / Password (Email or Trusted Phone Active):</strong> Self-serve at <span className="font-mono text-sky-300">networksolutions.com/my-account/login</span> (<em>Forgot User ID?</em> / <em>Forgot Email? Search by domain</em> / <em>Forgot Password?</em>).
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <XCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Lost 2FA Trusted Phone (Has Recovery Key):</strong> Login page &rarr; <strong>Problems with the code?</strong> &rarr; <strong>Log in using my Recovery Key</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <XCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Account Locked / Legacy support.web.com:</strong> Excess login attempts unlock via Support/Chat; legacy Web.com users reset on <span className="font-mono text-sky-300">support.web.com</span>.
                  </span>
                </li>
              </ul>
            </div>
          </div>

          {/* The 4 Official Account Recovery Overview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-white text-sm flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-sky-400" />
                  <span>1. Recovering User ID &amp; Password</span>
                </h4>
                <button
                  type="button"
                  onClick={() => handleCopy('https://www.networksolutions.com/my-account/login', 'Login Page URL')}
                  className="text-[11px] text-sky-300 hover:text-sky-200 flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" /> Login URL
                </button>
              </div>
              <ol className="list-decimal list-inside text-xs text-slate-200 space-y-1.5 bg-slate-900/60 p-3 rounded-lg border border-slate-700/70">
                <li>Go to <span className="font-mono text-sky-300">https://www.networksolutions.com/my-account/login</span>.</li>
                <li>
                  <strong>Forgot User ID:</strong> Click <strong>Forgot User ID?</strong> &rarr; enter email + complete <strong>reCAPTCHA</strong> &rarr; Next (or click <strong>Forgot Email? Search by domain</strong> and enter domain name). Check inbox &amp; spam/junk.
                </li>
                <li>
                  <strong>Forgot Password:</strong> Enter User ID &rarr; Next &rarr; click <strong>Forgot Password?</strong> &rarr; re-enter User ID, check <em>I&apos;m not a robot</em> &rarr; Next.
                </li>
                <li>Verify using <strong>Trusted Phone Number</strong> or <strong>Primary Email</strong> reset link (check spam/junk or resend).</li>
              </ol>
            </div>

            <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-5 space-y-2.5">
              <h4 className="font-bold text-white text-sm flex items-center gap-2">
                <Mail className="w-4 h-4 text-indigo-400" />
                <span>2. Recovery Email Setup (Proactive Security)</span>
              </h4>
              <ol className="list-decimal list-inside text-xs text-slate-200 space-y-1.5 bg-slate-900/60 p-3 rounded-lg border border-slate-700/70">
                <li>Log in to the <strong>Account Manager</strong>.</li>
                <li>Click the drop-down arrow beside your user profile in the upper-right corner and select <strong>My Profile</strong>.</li>
                <li>In the <strong>Security</strong> section, click <strong>CHANGE</strong> next to <strong>Recovery Email</strong>.</li>
                <li>Input the new recovery email address and click <strong>NEXT</strong>.</li>
                <li>Enter the verification code sent to the new recovery email and click <strong>SAVE</strong>.</li>
              </ol>
              <div className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-1.5">
                <strong>Important:</strong> The verification code for recovery options expires in <strong>10 minutes</strong>.
              </div>
            </div>

            <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-5 space-y-2.5">
              <h4 className="font-bold text-white text-sm flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-emerald-400" />
                <span>3. Two-Factor Authentication (2FA) Recovery</span>
              </h4>
              <ol className="list-decimal list-inside text-xs text-slate-200 space-y-1.5 bg-slate-900/60 p-3 rounded-lg border border-slate-700/70">
                <li>Visit the login page and enter credentials up to the 2FA prompt.</li>
                <li>Select <strong>Problems with the code?</strong></li>
                <li>From the two recovery options shown, select <strong>Log in using my Recovery Key</strong>.</li>
                <li>Enter the <strong>Recovery Key</strong> from the email previously received to regain account access.</li>
              </ol>
            </div>

            <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-5 space-y-2.5">
              <h4 className="font-bold text-white text-sm flex items-center gap-2">
                <Lock className="w-4 h-4 text-rose-400" />
                <span>4. Primary Contact Replacement &amp; Locked Accounts</span>
              </h4>
              <ol className="list-decimal list-inside text-xs text-slate-200 space-y-1.5 bg-slate-900/60 p-3 rounded-lg border border-slate-700/70">
                <li>If updating Primary Contact / inaccessible email on a domain account: send the <strong>ACF link</strong> (or <strong>GSR &gt; Change Forms</strong> if no domain exists).</li>
                <li>If a prior ACF ticket is already <strong>Closed</strong>, generate and send a <strong>NEW ACF link</strong> to initiate a new case.</li>
                <li>Customer uploads complete, uncropped, full-color ID + supporting docs, checks agreement boxes &rarr; <strong>SUBMIT</strong>, then completes the separate ID Verification email link.</li>
                <li><strong>Account Locked (Exceeded Attempts):</strong> Unlock via support / Chat icon on Network Solutions site.</li>
              </ol>
              <div className="text-[11px] text-sky-300 bg-sky-500/10 border border-sky-500/30 rounded-lg px-3 py-1.5">
                <strong>Processing Time:</strong> ACF requests are reviewed within <strong>24–48 business hours</strong>; confirmation ticket starts with <strong>ACF</strong>.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PANEL 2: ENHANCED ACF LINK PROCESS & OPTIONS TRAINING */}
      {(isSearching ? matchesLinksOptions : subTab === 'links_options') && (
        <div className="space-y-4">
          {/* Interactive Link Option Selector: Primary Email vs Domain Registrant Email */}
          <div className="bg-slate-800/80 border border-indigo-500/30 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h4 className="font-bold text-white text-sm flex items-center gap-2">
                  <AtSign className="w-4 h-4 text-indigo-400" />
                  <span>Enhanced ACF Link Process: Primary Email vs. Domain Registrant Email Changes</span>
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Always distinguish which email address the customer needs updated before generating and sending the ACF instructions.
                </p>
              </div>
              <div className="flex gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedLinkType('primary_email')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    selectedLinkType === 'primary_email'
                      ? 'bg-indigo-600/30 text-indigo-200 border-indigo-500/50'
                      : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border-slate-700'
                  }`}
                >
                  Primary Email Address Change
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedLinkType('registrant_email')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    selectedLinkType === 'registrant_email'
                      ? 'bg-sky-600/30 text-sky-200 border-sky-500/50'
                      : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border-slate-700'
                  }`}
                >
                  Domain Registrant Email Change
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div
                className={`rounded-xl p-4 border space-y-2.5 transition-colors ${
                  selectedLinkType === 'primary_email'
                    ? 'bg-indigo-950/35 border-indigo-500/50'
                    : 'bg-slate-900/60 border-slate-700/70'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-300 uppercase tracking-wider">
                    Option A: Primary Email Address Changes (PER / PCR)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        'https://www.networksolutions.com/my-account/account-recovery-new (Select: Primary Email Address Change / Account Access)',
                        'Primary Email Change ACF Link'
                      )
                    }
                    className="text-[11px] bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-200 border border-indigo-500/40 px-2.5 py-1 rounded flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" /> Copy Link + Note
                  </button>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  <strong>Purpose:</strong> Updates the <strong>Primary Contact / Account Holder</strong> email used to log into Account Manager, receive password reset links, 2FA/security alerts, and billing notices.
                </p>
                <ul className="list-disc list-inside text-xs text-slate-300 space-y-1">
                  <li>Select when caller cannot access the Primary Email on file or needs Primary Contact replaced.</li>
                  <li>Applies across all domains inside the same Network Solutions account.</li>
                  <li>
                    <strong>Reminder:</strong> If customer <em>has</em> access &amp; updated email but it didn&apos;t reflect, <strong>create an Escalation Ticket</strong> (do NOT chat ACF). If no domain exists, use <strong>GSR &gt; Change Forms</strong>.
                  </li>
                </ul>
              </div>

              <div
                className={`rounded-xl p-4 border space-y-2.5 transition-colors ${
                  selectedLinkType === 'registrant_email'
                    ? 'bg-sky-950/35 border-sky-500/50'
                    : 'bg-slate-900/60 border-slate-700/70'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-sky-300 uppercase tracking-wider">
                    Option B: Domain Registrant Email Address Changes
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        'https://www.networksolutions.com/my-account/account-recovery-new (Select: Domain Registrant Email Address Change)',
                        'Domain Registrant Email ACF Link'
                      )
                    }
                    className="text-[11px] bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-500/40 px-2.5 py-1 rounded flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" /> Copy Link + Note
                  </button>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  <strong>Purpose:</strong> Updates the <strong>Legal Domain Registrant / WHOIS contact email</strong> on a domain (used for ICANN registrant verification &amp; EPP transfer authorizations).
                </p>
                <ul className="list-disc list-inside text-xs text-slate-300 space-y-1">
                  <li>Select when customer wants to change who is listed as the Domain Registrant contact—separate from Account Manager Primary login.</li>
                  <li>Ensure customer selects <strong>Domain Owner</strong> / Registrant role if they are the legal domain registrant.</li>
                  <li><strong>Important:</strong> Does not automatically replace an Account Owner login unless requested.</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Complete ACF Options & Purpose Training Table */}
          <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-amber-400" />
              <h4 className="font-bold text-white text-sm">
                ACF Options Training: Purposes &amp; When Each Option Should Be Selected
              </h4>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-700 text-slate-400 uppercase text-[10px] tracking-wider">
                    <th className="py-2 pr-3 font-semibold">Category</th>
                    <th className="py-2 px-3 font-semibold">Option / Path</th>
                    <th className="py-2 px-3 font-semibold">Purpose</th>
                    <th className="py-2 pl-3 font-semibold">When to Select</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/60">
                  {ACF_OPTIONS_TRAINING.filter(
                    row =>
                      !isSearching ||
                      row.group.toLowerCase().includes(q) ||
                      row.option.toLowerCase().includes(q) ||
                      row.purpose.toLowerCase().includes(q) ||
                      row.whenToSelect.toLowerCase().includes(q)
                  ).map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-750/40">
                      <td className="py-2.5 pr-3 whitespace-nowrap text-slate-400 font-semibold">{row.group}</td>
                      <td className="py-2.5 px-3 font-bold text-amber-200 whitespace-nowrap">{row.option}</td>
                      <td className="py-2.5 px-3 text-slate-300 leading-relaxed">{row.purpose}</td>
                      <td className="py-2.5 pl-3 text-slate-200 leading-relaxed">{row.whenToSelect}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* PANEL 3: IMPROVED PER / PCR EMAIL TEMPLATES */}
      {(isSearching ? matchesTemplates : subTab === 'templates') && (
        <div className="space-y-4">
          <div className="bg-slate-800/80 border border-emerald-500/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
            <div className="text-slate-200">
              <strong className="text-emerald-300">Improved PER &amp; PCR Email Templates:</strong> Every template includes complete step-by-step customer instructions, strict document rules (full-color physical ID, uncropped 90-day supporting docs, 40 MB limit), and the mandatory post-submission <strong>ID Verification email link</strong> reminder to reduce rejections &amp; repeat contacts.
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {matchingTemplates.map(tpl => (
              <div
                key={tpl.id}
                className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-5 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                      {tpl.badge}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(`Subject: ${tpl.subject}\n\n${tpl.body}`, tpl.badge)}
                      className="flex items-center gap-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-200 border border-emerald-500/40 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Full Email</span>
                    </button>
                  </div>

                  <h4 className="font-bold text-white text-sm">{tpl.title}</h4>
                  <p className="text-[11px] text-amber-200 bg-amber-500/10 border border-amber-500/20 rounded-lg px-2.5 py-1.5">
                    <strong>When to Use:</strong> {tpl.whenToUse}
                  </p>
                  <div className="text-xs text-slate-300 bg-slate-900/80 border border-slate-700 rounded-lg px-3 py-1.5">
                    <strong className="text-slate-400">Subject:</strong> <span className="text-white">{tpl.subject}</span>
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-[11px] text-slate-200 bg-slate-900/70 border border-slate-700/80 rounded-lg p-3 max-h-72 overflow-y-auto leading-relaxed">
                    {tpl.body}
                  </pre>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PANEL 4: ORGANIZATIONAL ACCOUNT CHANGES & 9-STEP ACF FORM */}
      {(isSearching ? matchesOrgForm : subTab === 'org_form') && (
        <div className="space-y-4">
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-3 text-xs text-amber-200 flex items-center justify-between flex-wrap gap-2">
            <span>
              <strong>Scope Note:</strong> Organizational Account Changes via ACF apply to <strong>Organizational accounts</strong> when designated user roles restrict ownership transfers, billing updates, or account management in Account Manager.
            </span>
            <span className="font-mono text-amber-300 font-semibold">Support Helpline: 1-866-908-3442</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-5 space-y-3">
              <h4 className="font-bold text-white text-sm">Required Doc 1: Government-Issued Photo ID</h4>
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                {["Driver's license", 'State-issued photo ID card', 'Military ID', 'Passport'].map(doc => (
                  <span key={doc} className="bg-indigo-500/15 text-indigo-200 border border-indigo-500/30 px-2.5 py-0.5 rounded">
                    {doc}
                  </span>
                ))}
              </div>
              <ul className="list-disc list-inside text-xs text-slate-200 space-y-1.5 bg-slate-900/60 p-3 rounded-lg border border-slate-700/70">
                <li><strong>Must match</strong> the name on any supported legal documentation requested.</li>
                <li><strong>Full color required</strong> — Black &amp; white scans/photos are rejected.</li>
                <li><strong>Valid &amp; Unexpired</strong> and fully legible (name, address, expiration date sharp—not blurry/low-res).</li>
                <li><strong>Physical ID only:</strong> Screenshots of digital IDs or photos of screens displaying ID are NOT accepted.</li>
                <li>Formats: <span className="font-mono text-sky-300">.pdf, .jpg, .png, .jpeg, .doc, .docx</span> (Max <strong>40 MB</strong>).</li>
              </ul>
            </div>

            <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-5 space-y-3">
              <h4 className="font-bold text-white text-sm">Required Doc 2: At Least TWO Supporting Documents</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-slate-200">
                <div>&bull; Utility bill (within 90 days)</div>
                <div>&bull; Leases</div>
                <div>&bull; Credit card statements (within 90 days)</div>
                <div>&bull; Bank statements (within 90 days)</div>
                <div>&bull; Vehicle registration card</div>
                <div>&bull; Student/worker visas</div>
                <div>&bull; Voided check</div>
                <div>&bull; Vehicle insurance (name + address shown)</div>
              </div>
              <ul className="list-disc list-inside text-xs text-amber-200 space-y-1.5 bg-amber-500/10 p-3 rounded-lg border border-amber-500/25">
                <li>Document <strong>must match the organization&apos;s name and address</strong> on the account.</li>
                <li>Must show the <strong>full page</strong> — do not crop or redact names, addresses, or dates.</li>
                <li>In color, unexpired, max <strong>40 MB</strong> (<span className="font-mono">.pdf, .jpg, .png, .jpeg, .doc, .docx</span>). Additional state/local law docs may be requested.</li>
              </ul>
            </div>
          </div>

          <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-5 space-y-3">
            <h4 className="font-bold text-white text-sm">
              9-Step Organizational Account Recovery Form Walkthrough
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="bg-slate-900/60 border border-slate-700/70 rounded-lg p-3 space-y-1">
                <div className="font-bold text-sky-300">Steps 1–3: Domain &amp; Role</div>
                <p className="text-slate-300 leading-relaxed">
                  Visit <span className="font-mono text-white">networksolutions.com/my-account/account-recovery-new</span> &rarr; enter any domain on account (1 request covers all domains in same account) &rarr; Continue &rarr; select <strong>Account Role</strong>.
                </p>
              </div>
              <div className="bg-slate-900/60 border border-slate-700/70 rounded-lg p-3 space-y-1">
                <div className="font-bold text-sky-300">Step 4: Change Type</div>
                <p className="text-slate-300 leading-relaxed">
                  Choose: <strong>Business sale</strong>, <strong>Business re-name/re-brand</strong>, <strong>Domain registered in wrong account</strong>, <strong>Business closed</strong>, or <strong>Other</strong> (must fill problem description box).
                </p>
              </div>
              <div className="bg-slate-900/60 border border-slate-700/70 rounded-lg p-3 space-y-1">
                <div className="font-bold text-sky-300">Step 5: Current Owner Contact</div>
                <p className="text-slate-300 leading-relaxed">
                  Confirm if in contact with listed Account Owner (Yes/No). If No or owner is unwilling/unable, check <em>&ldquo;I already have a court order or legal documentation&rdquo;</em> to proceed.
                </p>
              </div>
              <div className="bg-slate-900/60 border border-slate-700/70 rounded-lg p-3 space-y-1">
                <div className="font-bold text-sky-300">Step 6: Contact Information</div>
                <p className="text-slate-300 leading-relaxed">
                  Enter valid First/Last Name, Address, Phone, and Email. Note: the email entered becomes associated with the user profile.
                </p>
              </div>
              <div className="bg-slate-900/60 border border-rose-500/40 rounded-lg p-3 space-y-1">
                <div className="font-bold text-rose-300">Step 7: Separate ID Verification Email</div>
                <p className="text-slate-200 leading-relaxed">
                  Check acknowledgement box. After submitting, caller receives a <strong>separate email verification link</strong> for photo ID—request <strong>will NOT be reviewed</strong> until completed!
                </p>
              </div>
              <div className="bg-slate-900/60 border border-slate-700/70 rounded-lg p-3 space-y-1">
                <div className="font-bold text-sky-300">Steps 8–9: Upload &amp; Submit</div>
                <p className="text-slate-300 leading-relaxed">
                  Upload full-page color docs via <strong>BROWSE FILES</strong> &rarr; check color/unexpired &rarr; add optional details, complete reCAPTCHA, agree to terms &rarr; Submit. Ticket starts with <strong>ACF</strong> (<strong>24–48 business hours</strong>).
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PANEL 5: DECEASED ACCOUNT HOLDER */}
      {(isSearching ? matchesDeceased : subTab === 'deceased') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-5 space-y-3">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <UserX className="w-4 h-4 text-rose-400" />
              <span>Replacing a Deceased Account Holder: Step-by-Step</span>
            </h4>
            <ol className="list-decimal list-inside text-xs text-slate-200 space-y-2 bg-slate-900/60 p-3.5 rounded-lg border border-slate-700/70 leading-relaxed">
              <li>
                Visit <span className="font-mono text-sky-300">https://www.networksolutions.com/my-account/account-recovery-new</span> and enter any domain associated with the deceased holder&apos;s account &rarr; <strong>Continue</strong>.
              </li>
              <li>
                Under <strong>What is your role?</strong>, select <strong>Other</strong> &rarr; <strong>Continue</strong>.
              </li>
              <li>
                Under <strong>What are you trying to do?</strong>, select <strong>Account Holder Deceased</strong> &rarr; <strong>Continue</strong> (options only display choices matching your selected role).
              </li>
              <li>
                Select <strong>Use an existing USER ID (Not the current Primary Contact)</strong> and enter a User ID you control (email, account number, or domain name), or create a new User ID &rarr; <strong>Continue</strong>.
              </li>
              <li>
                Complete contact info, acknowledge the <strong>separate ID Verification email link</strong>, upload Photo ID + Supporting Legal Document, agree to conditions &rarr; <strong>Submit</strong> (<strong>24–48 business hours</strong> SLA, ticket begins with <strong>ACF</strong>).
              </li>
            </ol>
          </div>

          <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-5 space-y-3">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <FileCheck className="w-4 h-4 text-emerald-400" />
              <span>Required Documents for Deceased Account Holder</span>
            </h4>
            <div className="space-y-3 text-xs">
              <div className="bg-slate-900/60 border border-slate-700/70 rounded-lg p-3 space-y-1.5">
                <div className="font-bold text-indigo-300">1. Requestor Government-Issued Photo ID (Color &amp; Unexpired)</div>
                <p className="text-slate-300">
                  Driver&apos;s license, State photo ID, Military ID, or Passport. Must be physical card photo/scan (no digital screen photos), color, legible, <span className="font-mono">.pdf/.jpg/.png/.jpeg/.doc/.docx</span> (max 40 MB).
                </p>
              </div>
              <div className="bg-slate-900/60 border border-slate-700/70 rounded-lg p-3 space-y-1.5">
                <div className="font-bold text-emerald-300">2. At Least ONE Supporting Legal Document</div>
                <ul className="list-disc list-inside text-slate-200 space-y-1">
                  <li>Death certificate</li>
                  <li>Letters of Testimony / Will / Government-issued documents</li>
                  <li>Requestor&apos;s ID (must be listed on Letters of Testimony as recipient of deceased assets)</li>
                  <li>Court order</li>
                  <li>Other legal documentation</li>
                </ul>
              </div>
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 text-amber-200">
                <strong>Mandatory Checks:</strong> Supporting document must match the name on the submitted Photo ID, display the <strong>full uncropped/unredacted page</strong>, and be uploaded via email ID-verification link + form within 40 MB.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
