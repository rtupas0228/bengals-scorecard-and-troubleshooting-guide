import React, { useEffect, useRef, useState } from 'react';

const NOTE_STORAGE_KEY = 'bengals-agent-case-history-v1';

interface NoteValues {
  ticket: string;
  phone: string;
  caller: string;
  domain: string;
  authn: string;
  issue: string;
  resolution: string;
  trustpilot: string;
  upsell: string;
  leads: string;
  survey: string;
  acq: string;
  renewal: string;
}

interface SavedNoteRecord {
  id: string;
  values: NoteValues;
}

const NOTE_FIELDS: Array<{ key: keyof NoteValues; label: string; kind: 'text' | 'tel' | 'yn' | 'textarea' | 'money' }> = [
  { key: 'ticket', label: 'Ticket Number', kind: 'text' },
  { key: 'phone', label: 'Phone Number', kind: 'tel' },
  { key: 'caller', label: "Caller's Name", kind: 'text' },
  { key: 'domain', label: 'Domain Name', kind: 'text' },
  { key: 'authn', label: 'Authn', kind: 'yn' },
  { key: 'issue', label: 'Issue', kind: 'textarea' },
  { key: 'resolution', label: 'Resolution', kind: 'textarea' },
  { key: 'trustpilot', label: 'Trustpilot', kind: 'text' },
  { key: 'upsell', label: 'Upsell', kind: 'yn' },
  { key: 'leads', label: 'Leads', kind: 'yn' },
  { key: 'survey', label: 'Survey Spiel', kind: 'yn' },
  { key: 'acq', label: 'ACQ', kind: 'money' },
  { key: 'renewal', label: 'Renewal', kind: 'money' }
];

const EMPTY_NOTE: NoteValues = {
  ticket: '',
  phone: '',
  caller: '',
  domain: '',
  authn: '',
  issue: '',
  resolution: '',
  trustpilot: '',
  upsell: '',
  leads: '',
  survey: '',
  acq: '0.00',
  renewal: '0.00'
};

function formatNoteText(values: NoteValues): string {
  return NOTE_FIELDS.map(({ key, label, kind }) => {
    const val = (values[key] || '').trim();
    if (kind === 'money') {
      const numeric = Number(val || 0);
      return `${label}: $${Number.isFinite(numeric) ? numeric.toFixed(2) : '0.00'}`;
    }
    return `${label}: ${val}`;
  }).join('\n');
}

function readStoredNotes(): { records: SavedNoteRecord[]; error: boolean } {
  try {
    const raw = localStorage.getItem(NOTE_STORAGE_KEY);
    if (!raw) return { records: [], error: false };
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return { records: [], error: true };
    return { records: parsed, error: false };
  } catch {
    return { records: [], error: true };
  }
}

export const AgentNotepadView: React.FC = () => {
  const [values, setValues] = useState<NoteValues>(EMPTY_NOTE);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [records, setRecords] = useState<SavedNoteRecord[]>(() => readStoredNotes().records);
  const [storageError, setStorageError] = useState<boolean>(() => readStoredNotes().error);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [copyFallbackText, setCopyFallbackText] = useState('');

  const ticketInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === NOTE_STORAGE_KEY) {
        const res = readStoredNotes();
        setRecords(res.records);
        setStorageError(res.error);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const updateField = (key: keyof NoteValues, nextValue: string) => {
    setValues(prev => ({ ...prev, [key]: nextValue }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedValues: NoteValues = {
      ticket: values.ticket.trim(),
      phone: values.phone.trim(),
      caller: values.caller.trim(),
      domain: values.domain.trim(),
      authn: values.authn.trim(),
      issue: values.issue.trim(),
      resolution: values.resolution.trim(),
      trustpilot: values.trustpilot.trim(),
      upsell: values.upsell.trim(),
      leads: values.leads.trim(),
      survey: values.survey.trim(),
      acq: values.acq.trim() || '0.00',
      renewal: values.renewal.trim() || '0.00'
    };

    if (!trimmedValues.ticket) {
      setStatusMessage('Enter a ticket number to save this note.');
      ticketInputRef.current?.focus();
      return;
    }

    try {
      const { records: existing } = readStoredNotes();
      const id =
        activeNoteId ||
        (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `note-${Date.now()}`);
      const updated = [{ id, values: trimmedValues }, ...existing.filter(r => r.id !== id)];
      localStorage.setItem(NOTE_STORAGE_KEY, JSON.stringify(updated));
      setRecords(updated);
      setStorageError(false);
      setActiveNoteId(id);
      setStatusMessage(`Saved ticket ${trimmedValues.ticket} to case history.`);
    } catch {
      setStatusMessage('Could not save this note. You can still copy it.');
    }
  };

  const handleCopyNote = async () => {
    const formatted = formatNoteText(values);
    setCopyFallbackText('');
    try {
      await navigator.clipboard.writeText(formatted);
      setStatusMessage('Note copied.');
    } catch {
      setCopyFallbackText(formatted);
      setStatusMessage('Note ready below — copy it using your keyboard.');
    }
  };

  const handleNewNote = () => {
    setValues(EMPTY_NOTE);
    setActiveNoteId(null);
    setCopyFallbackText('');
    setStatusMessage('New note ready.');
    ticketInputRef.current?.focus();
  };

  const handleOpenRecord = (record: SavedNoteRecord) => {
    setActiveNoteId(record.id);
    setValues({ ...EMPTY_NOTE, ...record.values });
    setCopyFallbackText('');
    setStatusMessage(`Opened ticket ${record.values.ticket}.`);
    ticketInputRef.current?.focus();
  };

  const handleDeleteRecord = (id: string, ticket: string) => {
    try {
      const updated = records.filter(r => r.id !== id);
      localStorage.setItem(NOTE_STORAGE_KEY, JSON.stringify(updated));
      setRecords(updated);
      if (activeNoteId === id) {
        setActiveNoteId(null);
      }
      setStatusMessage(`Removed ticket ${ticket} from case history.`);
    } catch {
      setStatusMessage('Could not remove saved note.');
    }
  };

  const words = searchQuery.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const matchingRecords = records.filter(record => {
    if (words.length === 0) return true;
    const searchable = formatNoteText(record.values).toLowerCase();
    return words.every(w => searchable.includes(w));
  });

  const historyCountLabel = storageError
    ? 'Case history is unavailable in this browser.'
    : matchingRecords.length
      ? `${matchingRecords.length} ${matchingRecords.length === 1 ? 'saved case' : 'saved cases'}`
      : records.length
        ? 'No matching cases.'
        : 'No saved cases yet.';

  const inputClass =
    'block w-full rounded-lg border border-[#d5deeb] bg-white px-3 py-2 text-sm text-[#17243a]';

  return (
    <div className="space-y-6 text-[15px] text-[#17243a]">
      <p className="text-sm text-[#495d77]">
        Notes are saved in this browser only. Use the ticket system for the official record.
      </p>

      <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <label htmlFor="note-ticket" className="block text-sm font-semibold">
            <span className="block mb-1">Ticket Number</span>
            <input
              ref={ticketInputRef}
              id="note-ticket"
              name="ticket"
              type="text"
              required
              value={values.ticket}
              onChange={e => updateField('ticket', e.target.value)}
              className={inputClass}
            />
          </label>

          <label htmlFor="note-phone" className="block text-sm font-semibold">
            <span className="block mb-1">Phone Number</span>
            <input
              id="note-phone"
              name="phone"
              type="tel"
              value={values.phone}
              onChange={e => updateField('phone', e.target.value)}
              className={inputClass}
            />
          </label>

          <label htmlFor="note-caller" className="block text-sm font-semibold">
            <span className="block mb-1">Caller&apos;s Name</span>
            <input
              id="note-caller"
              name="caller"
              type="text"
              value={values.caller}
              onChange={e => updateField('caller', e.target.value)}
              className={inputClass}
            />
          </label>

          <label htmlFor="note-domain" className="block text-sm font-semibold">
            <span className="block mb-1">Domain Name</span>
            <input
              id="note-domain"
              name="domain"
              type="text"
              value={values.domain}
              onChange={e => updateField('domain', e.target.value)}
              className={inputClass}
            />
          </label>

          <label htmlFor="note-authn" className="block text-sm font-semibold">
            <span className="block mb-1">Authn</span>
            <select
              id="note-authn"
              name="authn"
              value={values.authn}
              onChange={e => updateField('authn', e.target.value)}
              className={inputClass}
            >
              <option value="">Select Y/N</option>
              <option value="Y">Y</option>
              <option value="N">N</option>
            </select>
          </label>

          <label htmlFor="note-trustpilot" className="block text-sm font-semibold">
            <span className="block mb-1">Trustpilot</span>
            <input
              id="note-trustpilot"
              name="trustpilot"
              type="text"
              value={values.trustpilot}
              onChange={e => updateField('trustpilot', e.target.value)}
              className={inputClass}
            />
          </label>

          <label htmlFor="note-issue" className="block text-sm font-semibold sm:col-span-2 lg:col-span-3">
            <span className="block mb-1">Issue</span>
            <textarea
              id="note-issue"
              name="issue"
              rows={3}
              value={values.issue}
              onChange={e => updateField('issue', e.target.value)}
              className={`${inputClass} resize-y`}
            />
          </label>

          <label htmlFor="note-resolution" className="block text-sm font-semibold sm:col-span-2 lg:col-span-3">
            <span className="block mb-1">Resolution</span>
            <textarea
              id="note-resolution"
              name="resolution"
              rows={3}
              value={values.resolution}
              onChange={e => updateField('resolution', e.target.value)}
              className={`${inputClass} resize-y`}
            />
          </label>

          <label htmlFor="note-upsell" className="block text-sm font-semibold">
            <span className="block mb-1">Upsell</span>
            <select
              id="note-upsell"
              name="upsell"
              value={values.upsell}
              onChange={e => updateField('upsell', e.target.value)}
              className={inputClass}
            >
              <option value="">Select Y/N</option>
              <option value="Y">Y</option>
              <option value="N">N</option>
            </select>
          </label>

          <label htmlFor="note-leads" className="block text-sm font-semibold">
            <span className="block mb-1">Leads</span>
            <select
              id="note-leads"
              name="leads"
              value={values.leads}
              onChange={e => updateField('leads', e.target.value)}
              className={inputClass}
            >
              <option value="">Select Y/N</option>
              <option value="Y">Y</option>
              <option value="N">N</option>
            </select>
          </label>

          <label htmlFor="note-survey" className="block text-sm font-semibold">
            <span className="block mb-1">Survey Spiel</span>
            <select
              id="note-survey"
              name="survey"
              value={values.survey}
              onChange={e => updateField('survey', e.target.value)}
              className={inputClass}
            >
              <option value="">Select Y/N</option>
              <option value="Y">Y</option>
              <option value="N">N</option>
            </select>
          </label>

          <label htmlFor="note-acq" className="block text-sm font-semibold">
            <span className="block mb-1">ACQ</span>
            <input
              id="note-acq"
              name="acq"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={values.acq}
              onChange={e => updateField('acq', e.target.value)}
              className={`${inputClass} tabular-nums font-mono`}
            />
          </label>

          <label htmlFor="note-renewal" className="block text-sm font-semibold">
            <span className="block mb-1">Renewal</span>
            <input
              id="note-renewal"
              name="renewal"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={values.renewal}
              onChange={e => updateField('renewal', e.target.value)}
              className={`${inputClass} tabular-nums font-mono`}
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-1">
          <button
            type="submit"
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#204f9e] text-white hover:bg-[#173f83] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {activeNoteId ? 'Update saved note' : 'Save to history'}
          </button>
          <button
            type="button"
            onClick={handleCopyNote}
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-white border border-[#d5deeb] text-[#17243a] hover:bg-[#ebf2fd] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Copy note
          </button>
          <button
            type="button"
            onClick={handleNewNote}
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-white border border-[#d5deeb] text-[#17243a] hover:bg-[#ebf2fd] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            New note
          </button>
        </div>

        {copyFallbackText && (
          <textarea
            rows={7}
            readOnly
            value={copyFallbackText}
            aria-label="Formatted note to copy"
            className="block w-full rounded-lg border border-[#d5deeb] bg-[#f8fafd] px-3 py-2.5 text-sm font-mono text-[#17243a]"
          />
        )}

        {statusMessage && (
          <p className="text-sm font-medium text-[#204f9e]" role="status">
            {statusMessage}
          </p>
        )}
      </form>

      <section aria-labelledby="note-history-title" className="pt-4 border-t border-[#d5deeb] space-y-3">
        <h3 id="note-history-title" className="text-base font-bold text-[#17243a]">
          Case history
        </h3>

        <div>
          <label htmlFor="note-search" className="block text-sm font-semibold mb-1">
            Search case history
          </label>
          <input
            id="note-search"
            type="search"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Ticket, caller, phone, domain, issue…"
            className={inputClass}
          />
        </div>

        <p className="text-sm text-[#495d77] tabular-nums" aria-live="polite">
          {historyCountLabel}
        </p>

        {matchingRecords.length > 0 && (
          <ul className="space-y-2 list-none p-0 m-0">
            {matchingRecords.map(record => {
              const summaryLine = [record.values.caller, record.values.domain, record.values.issue]
                .filter(Boolean)
                .join(' · ');
              return (
                <li
                  key={record.id}
                  className="border border-[#d5deeb] rounded-lg p-3 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <strong className="block text-sm font-bold text-[#17243a]">{record.values.ticket}</strong>
                    {summaryLine && (
                      <span className="block text-sm text-[#495d77] break-words mt-0.5">{summaryLine}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleOpenRecord(record)}
                      aria-label={`Open note ${record.values.ticket}`}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-white border border-[#d5deeb] text-[#17243a] hover:bg-[#ebf2fd] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Open note
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteRecord(record.id, record.values.ticket)}
                      aria-label={`Delete note ${record.values.ticket}`}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-white border border-[#d5deeb] text-[#9b2c2c] hover:bg-[#fef2f2] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};
