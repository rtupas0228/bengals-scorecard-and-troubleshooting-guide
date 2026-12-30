import { CaseHistoryItem, CaseStatus } from '../types';

/**
 * Parses freeform or templated agent call note text into structured CaseHistoryItem
 */
export function parseCaseNote(
  rawText: string,
  agentId: string,
  agentName: string,
  status: CaseStatus = 'Resolved'
): CaseHistoryItem {
  const text = rawText || '';

  const extractField = (pattern: RegExp): string => {
    const match = text.match(pattern);
    return match && match[1] ? match[1].trim() : '';
  };

  const extractNumber = (pattern: RegExp): number => {
    const match = text.match(pattern);
    if (!match || !match[1]) return 0;
    const num = parseFloat(match[1].replace(/,/g, ''));
    return isNaN(num) ? 0 : num;
  };

  // Extract primary fields
  let ticketNumber = extractField(/(?:Ticket Number|Ticket|Case #|Case Number|Case|Ticket #)\s*[:#-]?\s*([^\r\n]+)/i);
  const phoneNumber = extractField(/(?:Phone Number|Phone|Caller Phone|Contact Number|Contact)\s*[:#-]?\s*([^\r\n]+)/i);
  const callerName = extractField(/(?:Caller's Name|Caller Name|Customer Name|Client Name|Name)\s*[:#-]?\s*([^\r\n]+)/i);
  const domainName = extractField(/(?:Domain Name|Domain|URL|Website)\s*[:#-]?\s*([^\r\n]+)/i);
  const authn = extractField(/(?:Authn|Authenticated|Verified)\s*[:#-]?\s*([^\r\n]+)/i) || 'Y';
  const issue = extractField(/(?:Issue|Inquiry|Problem|Reason for Call)\s*[:#-]?\s*([^\r\n]+)/i);
  const resolution = extractField(/(?:Resolution|Action Taken|Resolution & Next Steps|Solution)\s*[:#-]?\s*([^\r\n]+)/i);
  const trustpilot = extractField(/(?:Trustpilot|TP)\s*[:#-]?\s*([^\r\n]+)/i) || 'N';
  const upsell = extractField(/(?:Upsell|Cross-sell)\s*[:#-]?\s*([^\r\n]+)/i) || 'N';
  const leads = extractField(/(?:Leads|Lead)\s*[:#-]?\s*([^\r\n]+)/i) || 'N';
  const surveySpiel = extractField(/(?:Survey Spiel|Survey|Pega Survey)\s*[:#-]?\s*([^\r\n]+)/i) || 'Y';

  const acqAmount = extractNumber(/(?:ACQ|Acquisition)\s*[:#-]?\s*\$?([0-9.,]+)/i);
  const renewalAmount = extractNumber(/(?:Renewal|REN|Ren)\s*[:#-]?\s*\$?([0-9.,]+)/i);

  // Generate fallback ticket number if not explicitly specified
  if (!ticketNumber || ticketNumber.length < 2 || ticketNumber.toLowerCase() === 'y' || ticketNumber.toLowerCase() === 'n') {
    const randomDigits = Math.floor(100000 + Math.random() * 900000);
    ticketNumber = `TK-${randomDigits}`;
  }

  // Derive automated tags from contents
  const tags: string[] = [];
  const lower = text.toLowerCase();
  if (lower.includes('ssl') || lower.includes('https') || lower.includes('certificate')) tags.push('SSL/Security');
  if (lower.includes('dns') || lower.includes('nameserver') || lower.includes('a record') || lower.includes('cname')) tags.push('DNS/Records');
  if (lower.includes('wordpress') || lower.includes('wp-admin') || lower.includes('plugin') || lower.includes('theme')) tags.push('WordPress');
  if (lower.includes('email') || lower.includes('spf') || lower.includes('dkim') || lower.includes('mx') || lower.includes('webmail')) tags.push('Email');
  if (lower.includes('cpanel') || lower.includes('file manager') || lower.includes('php') || lower.includes('500 error')) tags.push('cPanel/Hosting');
  if (lower.includes('renewal') || lower.includes('billing') || lower.includes('invoice') || lower.includes('refund')) tags.push('Billing/Renewal');
  if (lower.includes('transfer') || lower.includes('epp') || lower.includes('auth code')) tags.push('Domain Transfer');
  if (lower.includes('lead') || lower.includes('dedicated') || lower.includes('vps') || lower.includes('upgrade')) tags.push('Sales/Upgrade');

  if (tags.length === 0) {
    tags.push('General Support');
  }

  const now = new Date();
  const displayDate = now.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }) + ' • ' + now.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });

  return {
    id: `case_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
    agentId,
    agentName,
    createdAt: now.toISOString(),
    displayDate,
    ticketNumber,
    domainName: domainName || 'N/A',
    callerName: callerName || 'Customer',
    phoneNumber: phoneNumber || 'N/A',
    authn: authn || 'Y',
    issue: issue || (text.split('\n')[0]?.substring(0, 100) || 'General Support Inquiry'),
    resolution: resolution || 'Assisted customer on call and documented actions.',
    trustpilot,
    upsell,
    leads,
    surveySpiel,
    acqAmount,
    renewalAmount,
    rawNote: text,
    status,
    tags
  };
}

/**
 * Exports an array of cases into CSV format
 */
export function exportCasesToCSV(cases: CaseHistoryItem[]): string {
  const headers = [
    'Case ID',
    'Date & Time',
    'Representative',
    'Ticket #',
    'Domain',
    'Caller Name',
    'Phone',
    'Status',
    'Issue',
    'Resolution',
    'Authn',
    'Survey Spiel',
    'ACQ ($)',
    'Renewal ($)',
    'Tags'
  ];

  const rows = cases.map(c => [
    `"${c.id}"`,
    `"${c.displayDate}"`,
    `"${c.agentName}"`,
    `"${c.ticketNumber}"`,
    `"${c.domainName}"`,
    `"${c.callerName}"`,
    `"${c.phoneNumber}"`,
    `"${c.status}"`,
    `"${c.issue.replace(/"/g, '""')}"`,
    `"${c.resolution.replace(/"/g, '""')}"`,
    `"${c.authn}"`,
    `"${c.surveySpiel}"`,
    c.acqAmount || 0,
    c.renewalAmount || 0,
    `"${c.tags.join(', ')}"`
  ]);

  return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
}
