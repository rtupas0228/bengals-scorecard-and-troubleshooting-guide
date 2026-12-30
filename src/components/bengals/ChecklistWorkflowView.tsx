import React, { useState } from 'react';
import {
  ACF_FORM_URL,
  ACF_SCENARIO_ROUTES,
  AUTH_DNS_EXAMPLES,
  AUTH_PROVIDERS,
  GuideDefinition,
  WEBMAIL_ISOLATION_RESULTS,
  buildAcfCustomerNote
} from '../../data/bengalsGuidesData';

export interface GuideChecklistState {
  checked: boolean[];
  test: string;
  scenario: string;
}

interface ChecklistWorkflowViewProps {
  guide: GuideDefinition;
  state: GuideChecklistState;
  onToggleStep: (index: number) => void;
  onChangeTest: (value: string) => void;
  onChangeScenario: (value: string) => void;
  onReset: () => void;
}

async function copyTextWithFallback(
  text: string,
  onSuccess: () => void,
  onFallback: (val: string) => void
) {
  try {
    await navigator.clipboard.writeText(text);
    onSuccess();
  } catch {
    onFallback(text);
  }
}

export const ChecklistWorkflowView: React.FC<ChecklistWorkflowViewProps> = ({
  guide,
  state,
  onToggleStep,
  onChangeTest,
  onChangeScenario,
  onReset
}) => {
  const [acfCopyStatus, setAcfCopyStatus] = useState('');
  const [acfNoteOutput, setAcfNoteOutput] = useState('');
  const [acfNoteStatus, setAcfNoteStatus] = useState('');
  const [dnsCopyStatus, setDnsCopyStatus] = useState('');
  const [receivingNoteOutput, setReceivingNoteOutput] = useState('');
  const [showReceivingFallback, setShowReceivingFallback] = useState(false);
  const [receivingCopyStatus, setReceivingCopyStatus] = useState('');

  const steps = guide.steps || [];
  const totalSteps = steps.length;
  const completedCount = state.checked.filter(Boolean).length;
  const progressPct = totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;

  const handleCopyAcfLink = () => {
    copyTextWithFallback(
      ACF_FORM_URL,
      () => setAcfCopyStatus('Link copied.'),
      () => setAcfCopyStatus(ACF_FORM_URL)
    );
  };

  const handleCopyAcfNote = (path: 'primary' | 'registrant') => {
    const note = buildAcfCustomerNote(path);
    setAcfNoteOutput(note);
    copyTextWithFallback(
      note,
      () => setAcfNoteStatus('Link and customer note copied.'),
      () => setAcfNoteStatus('Customer note ready below — copy it using your keyboard.')
    );
  };

  const handleCopyDnsExample = (code: string) => {
    copyTextWithFallback(
      code,
      () => setDnsCopyStatus('DNS example copied.'),
      () => setDnsCopyStatus('Clipboard blocked — highlight and copy the DNS example above.')
    );
  };

  const handleCopyReceivingNotes = () => {
    const verified = steps.filter((_, idx) => state.checked[idx]);
    const testLabels: Record<string, string> = {
      yes: 'Yes, and it stays in the Inbox',
      no: 'No, it never appears',
      vanished: 'It appears, then disappears'
    };
    const testText = state.test ? testLabels[state.test] || state.test : 'No result recorded';
    const note = [
      'Email receiving troubleshooting',
      `Webmail test: ${testText}`,
      `Checks completed: ${verified.length} of ${steps.length}`,
      ...verified.map(step => `- ${step.title}`)
    ].join('\n');

    setReceivingNoteOutput(note);
    copyTextWithFallback(
      note,
      () => {
        setShowReceivingFallback(false);
        setReceivingCopyStatus('Call notes copied.');
      },
      () => {
        setShowReceivingFallback(true);
        setReceivingCopyStatus('Call notes ready below — copy them using your keyboard.');
      }
    );
  };

  return (
    <div className="space-y-5">
      {/* Symptoms Panel */}
      {guide.symptoms && guide.symptoms.length > 0 && (
        <section className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] px-4 py-4">
          <h3 className="text-[15px] font-bold text-[#17243a] mb-2">When to use this guide</h3>
          <ul className="list-disc pl-5 space-y-1 text-[15px] text-[#17243a]">
            {guide.symptoms.map((symptom, idx) => (
              <li key={idx}>{symptom}</li>
            ))}
          </ul>
        </section>
      )}

      {/* Email Receiving Isolation Panel */}
      {guide.receiving && (
        <section className="bg-[#eef5ff] border border-[#c6dbf7] rounded-[10px] px-4 py-4 space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="bg-white border border-[#d5deeb] rounded-lg px-3 py-2.5 text-sm">
              <strong className="block text-[#17243a] font-bold">OXCloud</strong>
              <span className="text-[#495d77]">Check CMC</span>
            </div>
            <div className="bg-white border border-[#d5deeb] rounded-lg px-3 py-2.5 text-sm">
              <strong className="block text-[#17243a] font-bold">Roundcube / Standard</strong>
              <span className="text-[#495d77]">Check CSFE</span>
            </div>
            <div className="bg-white border border-[#d5deeb] rounded-lg px-3 py-2.5 text-sm">
              <strong className="block text-[#17243a] font-bold">OX</strong>
              <span className="text-[#495d77]">Check PCP</span>
            </div>
          </div>

          <div>
            <label htmlFor="webmail-isolation" className="block text-sm font-semibold text-[#17243a] mb-1.5">
              Did a fresh test email arrive in webmail?
            </label>
            <select
              id="webmail-isolation"
              value={state.test}
              onChange={e => onChangeTest(e.target.value)}
              className="w-full rounded-lg border border-[#d5deeb] bg-white px-3 py-2.5 text-sm text-[#17243a]"
            >
              <option value="">Select a result</option>
              <option value="yes">Yes, and it stays in the Inbox</option>
              <option value="no">No, it never appears</option>
              <option value="vanished">It appears, then disappears</option>
            </select>
            {state.test && WEBMAIL_ISOLATION_RESULTS[state.test] && (
              <p className="mt-2.5 text-sm font-semibold text-[#17243a]" role="status">
                {WEBMAIL_ISOLATION_RESULTS[state.test]}
              </p>
            )}
          </div>
        </section>
      )}

      {/* Account Recovery Form (ACF) Interactive Panel */}
      {guide.acf && (
        <section className="bg-[#eef5ff] border border-[#c6dbf7] rounded-[10px] px-4 py-4 space-y-4">
          <div>
            <h3 className="text-[15px] font-bold text-[#17243a] mb-1">Account Recovery Form</h3>
            <p className="text-sm text-[#17243a]">
              <a
                href={ACF_FORM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#204f9e] underline hover:text-[#173f83] font-semibold"
              >
                Open ACF form
              </a>
              <span className="mx-2 text-[#495d77]" aria-hidden="true">·</span>
              <span>Review SLA: 24–48 business hours</span>
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleCopyAcfLink}
                className="px-3.5 py-2 text-sm font-semibold bg-white border border-[#d5deeb] rounded-lg text-[#17243a] hover:bg-[#ebf2fd] transition-colors cursor-pointer"
              >
                Copy ACF form link
              </button>
              {acfCopyStatus && (
                <span className="text-sm text-[#204f9e] font-medium" role="status">
                  {acfCopyStatus}
                </span>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="acf-scenario" className="block text-sm font-semibold text-[#17243a] mb-1.5">
              Which situation applies?
            </label>
            <select
              id="acf-scenario"
              value={state.scenario}
              onChange={e => onChangeScenario(e.target.value)}
              className="w-full rounded-lg border border-[#d5deeb] bg-white px-3 py-2.5 text-sm text-[#17243a]"
            >
              <option value="">Select a situation</option>
              <option value="noDomain">Account has no domain name</option>
              <option value="sync">Customer has access but primary email update is missing</option>
              <option value="closed">Previous ACF case is closed</option>
              <option value="emailType">Customer requests an email address change</option>
            </select>
            {state.scenario && ACF_SCENARIO_ROUTES[state.scenario] && (
              <p className="mt-2.5 text-sm font-semibold text-[#17243a]" role="status">
                {ACF_SCENARIO_ROUTES[state.scenario]}
              </p>
            )}
          </div>

          <details className="bg-white border border-[#d5deeb] rounded-[10px] p-4">
            <summary className="cursor-pointer font-bold text-sm text-[#17243a]">
              Choose the ACF email-change path
            </summary>
            <div className="mt-3 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h4 className="font-bold text-sm text-[#17243a]">Primary Email Address Change (PER / PCR)</h4>
                  <p className="text-sm text-[#495d77]">
                    Use when the customer cannot access the primary email, cannot receive password resets or security alerts, or needs the Primary Contact replaced. This updates the Account Manager login and contact email across the account, including billing notices.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleCopyAcfNote('primary')}
                    className="px-3.5 py-2 text-sm font-semibold bg-white border border-[#d5deeb] rounded-lg text-[#17243a] hover:bg-[#ebf2fd] transition-colors cursor-pointer"
                  >
                    Copy link + customer note
                  </button>
                </div>
                <div className="space-y-2">
                  <h4 className="font-bold text-sm text-[#17243a]">Domain Registrant Email Address Change</h4>
                  <p className="text-sm text-[#495d77]">
                    Use to update the legal registrant’s WHOIS email for a domain, including registrant verification and EPP transfer authorization. The legal registrant selects Domain Owner / Registrant. Account Manager login stays separate.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleCopyAcfNote('registrant')}
                    className="px-3.5 py-2 text-sm font-semibold bg-white border border-[#d5deeb] rounded-lg text-[#17243a] hover:bg-[#ebf2fd] transition-colors cursor-pointer"
                  >
                    Copy link + customer note
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="acf-note-output" className="block text-sm font-semibold text-[#17243a] mb-1.5">
                  Customer note
                </label>
                <textarea
                  id="acf-note-output"
                  rows={5}
                  readOnly
                  value={acfNoteOutput}
                  placeholder="Choose a path above to generate a customer note."
                  className="w-full rounded-lg border border-[#d5deeb] bg-[#f8fafd] px-3 py-2.5 text-sm text-[#17243a] resize-y"
                />
                {acfNoteStatus && (
                  <p className="mt-1.5 text-sm font-medium text-[#204f9e]" role="status">
                    {acfNoteStatus}
                  </p>
                )}
              </div>

              <p className="text-sm text-[#17243a]">
                If the account has no domain, use <strong>GSR → Change Forms</strong>. If the customer has access and the primary email update is missing, create an <strong>Escalation Ticket</strong> and skip ACF chat.
              </p>
            </div>
          </details>

          <details className="bg-white border border-[#d5deeb] rounded-[10px] p-4">
            <summary className="cursor-pointer font-bold text-sm text-[#17243a]">
              ACF roles and reasons
            </summary>
            <ul className="mt-3 list-disc pl-5 space-y-1.5 text-sm text-[#17243a]">
              <li><strong>Account Owner / Primary:</strong> The rightful owner of the organization or personal account who manages billing, domains, and users.</li>
              <li><strong>Admin / Tech or Domain Owner:</strong> A delegated technical administrator or the listed legal domain registrant, as applicable.</li>
              <li><strong>Other → Account Holder Deceased:</strong> An authorized representative or heir needs to take over ownership or management.</li>
              <li><strong>Organizational changes:</strong> Select Business Sale, Re-name/Re-brand, Business Closed, or Wrong Account as applicable. Select Other and describe the issue when appropriate.</li>
            </ul>
          </details>

          <details className="bg-white border border-[#d5deeb] rounded-[10px] p-4">
            <summary className="cursor-pointer font-bold text-sm text-[#17243a]">
              Organizational recovery and required documents
            </summary>
            <div className="mt-3 space-y-3 text-sm text-[#17243a]">
              <p>
                Use this path when designated roles restrict ownership transfers, billing updates, or account management for an organizational account. Support helpline from the reference:{' '}
                <a href="tel:+18669083442" className="text-[#204f9e] underline font-semibold">1-866-908-3442</a>.
              </p>
              <h4 className="font-bold">Documents</h4>
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong>Government-issued photo ID:</strong> Driver’s license, state photo ID, military ID, or passport. Use a full-color, legible copy of valid, unexpired physical ID. The name must match the supporting legal documents. Screenshots or photos of a screen displaying digital ID are rejected.</li>
                <li><strong>At least two organizational supporting documents:</strong> Utility bill, credit card statement, or bank statement within 90 days, or a vehicle registration, voided check, lease, student or worker visa, or vehicle insurance showing name and address. Use full-page color copies with the organization’s name and address matching the account. Keep names, addresses, and dates visible. Additional state or local documentation may be requested. A court order may be required if the prior owner is unreachable or unwilling.</li>
                <li><strong>File requirements:</strong> PDF, JPG, PNG, JPEG, DOC, or DOCX. Maximum 40 MB. Keep documents current, legible, uncropped, and unredacted.</li>
              </ul>
              <h4 className="font-bold">Form walkthrough</h4>
              <ol className="list-decimal pl-5 space-y-1.5">
                <li>Open the ACF form and enter any domain on the account. One request covers domains in the same account.</li>
                <li>Select Continue.</li>
                <li>Select the applicable account role.</li>
                <li>Select the change type. Add a description if you select Other.</li>
                <li>Indicate whether you are in contact with the listed owner. If the owner is unavailable or unwilling, select the acknowledgment about having a court order or legal documentation when applicable.</li>
                <li>Enter first and last name, address, phone, and email. The email entered becomes associated with the user profile.</li>
                <li>Acknowledge the separate ID verification email. After submission, complete verification using that email link. Review starts after verification is complete.</li>
                <li>Upload full-page color documents using Browse Files, confirm they meet the requirements, and add any requested details.</li>
                <li>Complete reCAPTCHA, agree to the terms, and submit. The ticket starts with ACF. Review SLA is 24–48 business hours.</li>
              </ol>
            </div>
          </details>

          <details className="bg-white border border-[#d5deeb] rounded-[10px] p-4">
            <summary className="cursor-pointer font-bold text-sm text-[#17243a]">
              Replacing a deceased account holder
            </summary>
            <div className="mt-3 space-y-3 text-sm text-[#17243a]">
              <ol className="list-decimal pl-5 space-y-1.5">
                <li>Open the ACF form, enter a domain associated with the deceased holder’s account, and select Continue.</li>
                <li>For your role, select <strong>Other</strong>.</li>
                <li>For what you are trying to do, select <strong>Account Holder Deceased</strong>.</li>
                <li>Use an existing User ID you control, separate from the current Primary Contact, or create a new User ID.</li>
                <li>Enter contact information, acknowledge the separate ID verification email, upload the required documents, accept the conditions, and submit. Complete verification using the separate email link. The ticket starts with ACF and has a 24–48 business-hour review SLA.</li>
              </ol>
              <h4 className="font-bold">Documents</h4>
              <p>
                Provide the requester’s full-color, unexpired government-issued physical photo ID and at least one supporting legal document. The reference lists a death certificate, letters of testimony, a will, government-issued documentation, a court order, or other legal documentation. Where letters of testimony are used to establish the requester as recipient, the requester must be listed. The supporting document must match the submitted photo ID name. Upload full, uncropped, unredacted pages within 40 MB through the form and complete the separate email verification.
              </p>
            </div>
          </details>
        </section>
      )}

      {/* Email Authentication Reference Panel */}
      {guide.authentication && (
        <section className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
              <h3 className="text-sm font-bold text-[#17243a] mb-1.5">SPF</h3>
              <p className="text-sm text-[#495d77]">A TXT policy authorizes sending servers for the envelope sender domain. Receivers check whether the sending IP is covered by that policy.</p>
            </div>
            <div className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
              <h3 className="text-sm font-bold text-[#17243a] mb-1.5">DKIM</h3>
              <p className="text-sm text-[#495d77]">A sending server signs the message. Receivers use the public key in DNS to verify the signature and check for changes to the signed content.</p>
            </div>
            <div className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4">
              <h3 className="text-sm font-bold text-[#17243a] mb-1.5">DMARC</h3>
              <p className="text-sm text-[#495d77]">Passes when SPF or DKIM passes and its authenticated domain aligns with the visible From domain. Policy and reporting help diagnose failures and reduce spoofing.</p>
            </div>
          </div>

          <p className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] px-4 py-3.5 text-sm text-[#17243a]">
            Authentication supports inbox placement, helps meet bulk sender requirements, and protects domain reputation. Aggregate reports show which infrastructure is sending mail using the domain before stricter enforcement.
          </p>

          <div>
            <h3 className="text-[15px] font-bold text-[#17243a] mb-2">Where to obtain records</h3>
            <div className="overflow-x-auto border border-[#d5deeb] rounded-[10px]">
              <table className="w-full min-w-[600px] border-collapse text-sm text-left">
                <thead className="bg-[#edf3fb] text-[#17243a]">
                  <tr>
                    <th scope="col" className="py-2.5 px-3 font-bold border-b border-[#d5deeb]">Provider</th>
                    <th scope="col" className="py-2.5 px-3 font-bold border-b border-[#d5deeb]">SPF source</th>
                    <th scope="col" className="py-2.5 px-3 font-bold border-b border-[#d5deeb]">DKIM setup</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d5deeb]">
                  {AUTH_PROVIDERS.map(row => (
                    <tr key={row.provider}>
                      <th scope="row" className="py-2.5 px-3 font-bold text-[#17243a] align-top w-[20%]">{row.provider}</th>
                      <td className="py-2.5 px-3 text-[#204f9e] font-semibold align-top w-[26%]">
                        {row.spf.startsWith('include:') ? <code className="text-xs">{row.spf}</code> : row.spf}
                      </td>
                      <td className="py-2.5 px-3 text-[#17243a] align-top">{row.dkim}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <p className="bg-[#fff5da] border border-[#e6c87a] rounded-[10px] px-4 py-3.5 text-sm text-[#17243a]">
            Publish one SPF policy and one <code className="font-semibold">_dmarc</code> record for the relevant domain. Use exact provider-issued DKIM records. Enter relative hostnames when the DNS editor appends the zone automatically.
          </p>

          <div>
            <h3 className="text-[15px] font-bold text-[#17243a] mb-2.5">DNS syntax examples</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {AUTH_DNS_EXAMPLES.map(example => (
                <div key={example.title} className="bg-[#f1f5fb] border border-[#dce4f0] rounded-[10px] p-4 flex flex-col justify-between gap-2.5">
                  <div className="space-y-2">
                    <h4 className="text-sm font-bold text-[#17243a]">{example.title}</h4>
                    <pre className="bg-[#142541] text-[#e8f1ff] text-xs p-3 rounded-lg whitespace-pre-wrap break-words overflow-x-auto">
                      <code>{example.code}</code>
                    </pre>
                    <p className="text-sm text-[#495d77]">{example.note}</p>
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() => handleCopyDnsExample(example.code)}
                      className="px-3.5 py-2 text-xs font-semibold bg-white border border-[#d5deeb] rounded-lg text-[#17243a] hover:bg-[#ebf2fd] transition-colors cursor-pointer"
                    >
                      Copy example
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {dnsCopyStatus && (
              <p className="mt-2 text-sm font-medium text-[#204f9e]" role="status">
                {dnsCopyStatus}
              </p>
            )}
            <p className="mt-3 text-sm">
              <a
                href="https://learn.microsoft.com/en-us/defender-office-365/email-authentication-troubleshoot"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#204f9e] underline hover:text-[#173f83] font-medium"
              >
                Microsoft email authentication troubleshooting
              </a>
            </p>
          </div>
        </section>
      )}

      {/* Checklist Toolbar & Progress Bar */}
      <div className="pt-1">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2.5">
          <div>
            <h3 className="text-base font-bold text-[#17243a]">Checks</h3>
            <p className="text-sm text-[#495d77] tabular-nums">
              {completedCount} of {totalSteps} checks complete
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onReset();
              setReceivingCopyStatus('');
              setShowReceivingFallback(false);
            }}
            className="px-3.5 py-2 text-sm font-semibold bg-white border border-[#d5deeb] rounded-lg text-[#17243a] hover:bg-[#ebf2fd] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Reset
          </button>
        </div>

        <div
          className="w-full h-2.5 bg-[#dce4f0] rounded-full overflow-hidden mb-4"
          role="progressbar"
          aria-valuenow={completedCount}
          aria-valuemin={0}
          aria-valuemax={totalSteps}
        >
          <div
            className="h-full bg-[#204f9e] transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Checkable Step Cards */}
        <div className={guide.receiving ? 'grid grid-cols-1 md:grid-cols-2 gap-2.5' : 'space-y-2.5'}>
          {steps.map((step, index) => {
            const isChecked = Boolean(state.checked[index]);
            return (
              <label
                key={step.title}
                className={`grid grid-cols-[22px_1fr] gap-3 items-start p-3.5 rounded-[10px] border transition-colors cursor-pointer ${
                  isChecked
                    ? 'bg-[#eef7f2] border-[#91baaa]'
                    : 'bg-white border-[#d5deeb] hover:bg-[#f8fafd]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => onToggleStep(index)}
                  className="w-[18px] h-[18px] mt-0.5 accent-[#216348] cursor-pointer"
                />
                <span>
                  <strong className="block text-[15px] font-bold text-[#17243a]">{step.title}</strong>
                  <span className="block text-sm text-[#495d77] mt-1">{step.detail}</span>
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Email Receiving Call Notes Builder */}
      {guide.receiving && (
        <section className="pt-1 space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopyReceivingNotes}
              className="px-4 py-2 text-sm font-semibold bg-white border border-[#d5deeb] rounded-lg text-[#17243a] hover:bg-[#ebf2fd] transition-colors cursor-pointer"
            >
              Copy call notes
            </button>
            {receivingCopyStatus && (
              <span className="text-sm font-medium text-[#204f9e]" role="status">
                {receivingCopyStatus}
              </span>
            )}
          </div>
          {showReceivingFallback && (
            <textarea
              rows={6}
              readOnly
              value={receivingNoteOutput}
              aria-label="Receiving troubleshooting call notes"
              className="w-full rounded-lg border border-[#d5deeb] bg-[#f8fafd] px-3 py-2.5 text-sm text-[#17243a]"
            />
          )}
        </section>
      )}

      {/* Escalation / Follow-up Panel */}
      {guide.escalation && (
        <section className="bg-[#fff5da] border border-[#e6c87a] rounded-[10px] px-4 py-4">
          <h3 className="text-[15px] font-bold text-[#17243a] mb-1.5">
            {guide.followUp || 'Escalation path'}
          </h3>
          <p className="text-[15px] text-[#17243a]">{guide.escalation}</p>
        </section>
      )}
    </div>
  );
};
