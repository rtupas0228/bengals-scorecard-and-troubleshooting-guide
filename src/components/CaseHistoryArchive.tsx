import React, { useState, useMemo } from 'react';
import {
  Search,
  History,
  Copy,
  Trash2,
  Download,
  ExternalLink,
  Tag,
  CheckCircle2,
  Clock,
  DollarSign,
  User,
  Phone,
  Globe,
  Check,
  Filter,
  ArrowUpDown,
  Sparkles,
  FileText,
  AlertCircle
} from 'lucide-react';
import { CaseHistoryItem, CaseStatus, AgentProfile } from '../types';
import { exportCasesToCSV } from '../utils/caseParser';
import { formatCurrency } from '../utils';

interface CaseHistoryArchiveProps {
  cases: CaseHistoryItem[];
  agents: AgentProfile[];
  currentAgentId: string;
  onSelectAgent: (agentId: string) => void;
  onLoadCaseToNotepad: (caseItem: CaseHistoryItem) => void;
  onDeleteCase: (caseId: string) => void;
  onShowToast: (msg: string) => void;
  onSwitchToEditor: () => void;
}

export function CaseHistoryArchive({
  cases,
  agents,
  currentAgentId,
  onSelectAgent,
  onLoadCaseToNotepad,
  onDeleteCase,
  onShowToast,
  onSwitchToEditor
}: CaseHistoryArchiveProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAgentFilter, setSelectedAgentFilter] = useState<string>('all'); // 'all' or agentId
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'ticket' | 'sales'>('newest');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedCaseId, setExpandedCaseId] = useState<string | null>(null);

  // Extract all available tags across current cases
  const availableTags = useMemo(() => {
    const tagSet = new Set<string>();
    cases.forEach(c => {
      c.tags?.forEach(t => tagSet.add(t));
    });
    return Array.from(tagSet).sort();
  }, [cases]);

  // Filtered and sorted cases
  const filteredCases = useMemo(() => {
    return cases
      .filter(item => {
        // Agent filter
        if (selectedAgentFilter !== 'all' && item.agentId !== selectedAgentFilter) {
          return false;
        }

        // Status filter
        if (selectedStatus !== 'all' && item.status !== selectedStatus) {
          return false;
        }

        // Tag filter
        if (selectedTag !== 'all' && (!item.tags || !item.tags.includes(selectedTag))) {
          return false;
        }

        // Search Query (matches ticket, domain, caller, phone, issue, resolution, tags, agent name)
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTicket = item.ticketNumber?.toLowerCase().includes(q);
          const matchDomain = item.domainName?.toLowerCase().includes(q);
          const matchCaller = item.callerName?.toLowerCase().includes(q);
          const matchPhone = item.phoneNumber?.toLowerCase().includes(q);
          const matchIssue = item.issue?.toLowerCase().includes(q);
          const matchResolution = item.resolution?.toLowerCase().includes(q);
          const matchAgent = item.agentName?.toLowerCase().includes(q);
          const matchTag = item.tags?.some(t => t.toLowerCase().includes(q));

          if (
            !matchTicket &&
            !matchDomain &&
            !matchCaller &&
            !matchPhone &&
            !matchIssue &&
            !matchResolution &&
            !matchAgent &&
            !matchTag
          ) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
        if (sortBy === 'oldest') {
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        }
        if (sortBy === 'ticket') {
          return (a.ticketNumber || '').localeCompare(b.ticketNumber || '');
        }
        if (sortBy === 'sales') {
          const salesA = (a.acqAmount || 0) + (a.renewalAmount || 0);
          const salesB = (b.acqAmount || 0) + (b.renewalAmount || 0);
          return salesB - salesA;
        }
        return 0;
      });
  }, [cases, selectedAgentFilter, selectedStatus, selectedTag, searchQuery, sortBy]);

  // Handle Copy Case Note
  const handleCopyNote = (caseItem: CaseHistoryItem) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(caseItem.rawNote).then(() => {
        setCopiedId(caseItem.id);
        onShowToast(`Case ${caseItem.ticketNumber} copied to clipboard!`);
        setTimeout(() => setCopiedId(null), 2000);
      });
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    if (filteredCases.length === 0) {
      onShowToast('No cases to export.');
      return;
    }
    const csvContent = exportCasesToCSV(filteredCases);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `agent_cases_history_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onShowToast(`Exported ${filteredCases.length} cases to CSV!`);
  };

  // Export JSON
  const handleExportJSON = () => {
    if (filteredCases.length === 0) {
      onShowToast('No cases to export.');
      return;
    }
    const jsonStr = JSON.stringify(filteredCases, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `agent_cases_history_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onShowToast(`Exported ${filteredCases.length} cases to JSON!`);
  };

  return (
    <div className="space-y-4">
      {/* Top Search & Filter Bar */}
      <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-4 shadow-md space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Main Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by Ticket # (e.g. TK-849201), Domain, Caller, Phone, or keyword (SSL, DNS, 500 error)..."
              className="w-full bg-slate-900 border border-slate-750 rounded-xl pl-10 pr-10 py-2 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-slate-200"
              >
                Clear
              </button>
            )}
          </div>

          {/* Action Buttons: Export & New Case */}
          <div className="flex items-center gap-2 self-end md:self-center shrink-0">
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3 py-1.5 bg-slate-750 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 border border-slate-650 transition-colors"
              title="Download filtered cases as CSV"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={handleExportJSON}
              className="px-2.5 py-1.5 bg-slate-750 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold border border-slate-650 transition-colors hidden sm:flex items-center gap-1.5"
              title="Download raw JSON"
            >
              <span>JSON</span>
            </button>

            <button
              type="button"
              onClick={onSwitchToEditor}
              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Open Live Notepad</span>
            </button>
          </div>
        </div>

        {/* Filter Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-1 border-t border-slate-750/70 text-xs">
          {/* Representative Filter */}
          <div className="flex items-center gap-1.5 bg-slate-900/80 px-2.5 py-1.5 rounded-lg border border-slate-750">
            <User className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <select
              value={selectedAgentFilter}
              onChange={e => setSelectedAgentFilter(e.target.value)}
              className="bg-transparent text-slate-200 focus:outline-none w-full text-xs cursor-pointer"
            >
              <option value="all" className="bg-slate-800 text-white">All Representatives ({cases.length})</option>
              {agents.map(a => {
                const count = cases.filter(c => c.agentId === a.id).length;
                return (
                  <option key={a.id} value={a.id} className="bg-slate-800 text-white">
                    {a.name} ({count})
                  </option>
                );
              })}
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5 bg-slate-900/80 px-2.5 py-1.5 rounded-lg border border-slate-750">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <select
              value={selectedStatus}
              onChange={e => setSelectedStatus(e.target.value)}
              className="bg-transparent text-slate-200 focus:outline-none w-full text-xs cursor-pointer"
            >
              <option value="all" className="bg-slate-800 text-white">All Statuses</option>
              <option value="Resolved" className="bg-slate-800 text-white">Resolved</option>
              <option value="Sale Closed" className="bg-slate-800 text-white">Sale Closed ($)</option>
              <option value="Follow-up Needed" className="bg-slate-800 text-white">Follow-up Needed</option>
              <option value="Escalated" className="bg-slate-800 text-white">Escalated</option>
              <option value="Transferred" className="bg-slate-800 text-white">Transferred</option>
            </select>
          </div>

          {/* Tag Filter */}
          <div className="flex items-center gap-1.5 bg-slate-900/80 px-2.5 py-1.5 rounded-lg border border-slate-750">
            <Tag className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <select
              value={selectedTag}
              onChange={e => setSelectedTag(e.target.value)}
              className="bg-transparent text-slate-200 focus:outline-none w-full text-xs cursor-pointer"
            >
              <option value="all" className="bg-slate-800 text-white">All Categories ({availableTags.length})</option>
              {availableTags.map(t => (
                <option key={t} value={t} className="bg-slate-800 text-white">{t}</option>
              ))}
            </select>
          </div>

          {/* Sort By */}
          <div className="flex items-center gap-1.5 bg-slate-900/80 px-2.5 py-1.5 rounded-lg border border-slate-750">
            <ArrowUpDown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value as any)}
              className="bg-transparent text-slate-200 focus:outline-none w-full text-xs cursor-pointer"
            >
              <option value="newest" className="bg-slate-800 text-white">Sort: Newest First</option>
              <option value="oldest" className="bg-slate-800 text-white">Sort: Oldest First</option>
              <option value="ticket" className="bg-slate-800 text-white">Sort: Ticket Number</option>
              <option value="sales" className="bg-slate-800 text-white">Sort: Highest Sales ($)</option>
            </select>
          </div>
        </div>

        {/* Quick Summary Pill Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-400">
          <div className="flex items-center gap-2">
            <span>Showing <strong className="text-white font-mono">{filteredCases.length}</strong> of <strong className="text-slate-300 font-mono">{cases.length}</strong> saved cases</span>
            {selectedAgentFilter !== 'all' && (
              <span className="bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded-full border border-indigo-500/30">
                Filtered: {agents.find(a => a.id === selectedAgentFilter)?.name}
              </span>
            )}
            {selectedTag !== 'all' && (
              <span className="bg-sky-500/20 text-sky-300 px-2 py-0.5 rounded-full border border-sky-500/30">
                Tag: {selectedTag}
              </span>
            )}
          </div>

          {/* Quick preset searches */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">Quick Search:</span>
            {['SSL', 'DNS', 'WordPress', 'Renewal', 'VPS'].map(kw => (
              <button
                key={kw}
                type="button"
                onClick={() => setSearchQuery(kw)}
                className="px-2 py-0.5 bg-slate-750 hover:bg-slate-700 text-slate-300 hover:text-white rounded text-[10px] transition-colors"
              >
                {kw}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Case List Display */}
      {filteredCases.length === 0 ? (
        <div className="bg-slate-800/60 border border-slate-700/80 rounded-xl p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-900/80 border border-slate-750 flex items-center justify-center mx-auto text-slate-500">
            <History className="w-6 h-6" />
          </div>
          <h4 className="text-base font-bold text-white">No Matching Cases Found</h4>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            No saved case records match your search criteria. Try clearing search keywords, selecting "All Representatives", or saving a new call note from the Live Notepad.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedAgentFilter('all');
                setSelectedStatus('all');
                setSelectedTag('all');
              }}
              className="px-3 py-1.5 bg-slate-700 hover:bg-slate-650 text-slate-200 rounded-lg text-xs font-semibold transition-colors"
            >
              Reset All Filters
            </button>
            <button
              onClick={onSwitchToEditor}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition-colors"
            >
              Go to Active Notepad
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filteredCases.map(c => {
            const isExpanded = expandedCaseId === c.id;
            const totalSales = (c.acqAmount || 0) + (c.renewalAmount || 0);

            // Status color mappings
            const statusColors: Record<string, string> = {
              'Resolved': 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
              'Sale Closed': 'bg-amber-500/15 text-amber-300 border-amber-500/30',
              'Follow-up Needed': 'bg-sky-500/15 text-sky-300 border-sky-500/30',
              'Escalated': 'bg-rose-500/15 text-rose-300 border-rose-500/30',
              'Transferred': 'bg-purple-500/15 text-purple-300 border-purple-500/30'
            };

            return (
              <div
                key={c.id}
                className="bg-slate-800/80 border border-slate-750 hover:border-slate-700 rounded-xl p-4 transition-all shadow-sm space-y-3"
              >
                {/* Header Row: Ticket, Status, Domain, Date */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-slate-750">
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Ticket Number Badge */}
                    <div className="px-2.5 py-1 bg-indigo-600/20 text-indigo-300 font-mono font-bold text-xs rounded-lg border border-indigo-500/30 flex items-center gap-1.5">
                      <span className="text-[10px] text-indigo-400">#</span>
                      <span>{c.ticketNumber}</span>
                    </div>

                    {/* Status Pill */}
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusColors[c.status] || 'bg-slate-700 text-slate-300'}`}>
                      {c.status}
                    </span>

                    {/* Domain Pill */}
                    {c.domainName && c.domainName !== 'N/A' && (
                      <span className="text-xs text-sky-300 font-mono bg-sky-950/40 px-2 py-0.5 rounded border border-sky-800/40 flex items-center gap-1">
                        <Globe className="w-3 h-3 text-sky-400" />
                        <span>{c.domainName}</span>
                      </span>
                    )}

                    {/* Total Sales Tag if any */}
                    {totalSales > 0 && (
                      <span className="text-xs font-bold text-amber-300 bg-amber-950/40 px-2 py-0.5 rounded border border-amber-800/40 flex items-center gap-1">
                        <DollarSign className="w-3 h-3 text-amber-400" />
                        <span>{formatCurrency(totalSales)} Sales</span>
                      </span>
                    )}
                  </div>

                  {/* Representative & Date Info */}
                  <div className="flex items-center gap-3 text-xs text-slate-400">
                    <div className="flex items-center gap-1.5 text-slate-300 font-medium">
                      <div className="w-5 h-5 rounded-full bg-indigo-600 flex items-center justify-center text-[10px] font-bold text-white">
                        {c.agentName.charAt(0)}
                      </div>
                      <span>{c.agentName}</span>
                    </div>
                    <span>&bull;</span>
                    <div className="flex items-center gap-1 text-[11px] text-slate-400">
                      <Clock className="w-3 h-3 text-slate-500" />
                      <span>{c.displayDate}</span>
                    </div>
                  </div>
                </div>

                {/* Body Details: Caller, Phone, Issue, Resolution */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
                  {/* Left Metadata (4 cols) */}
                  <div className="md:col-span-4 space-y-1.5 bg-slate-900/60 p-3 rounded-lg border border-slate-750/70">
                    <div className="flex items-center justify-between text-slate-300">
                      <span className="text-slate-500 text-[11px]">Caller:</span>
                      <span className="font-semibold text-slate-200">{c.callerName}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-300">
                      <span className="text-slate-500 text-[11px]">Phone:</span>
                      <span className="font-mono text-slate-300">{c.phoneNumber}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-300">
                      <span className="text-slate-500 text-[11px]">Authn / Pitch:</span>
                      <span className="font-medium text-emerald-400">
                        Auth: {c.authn} &bull; Survey: {c.surveySpiel}
                      </span>
                    </div>
                    {(c.acqAmount || 0) + (c.renewalAmount || 0) > 0 && (
                      <div className="flex items-center justify-between text-slate-300 pt-1 border-t border-slate-800">
                        <span className="text-slate-500 text-[11px]">Sales Breakdown:</span>
                        <span className="text-amber-300 font-mono">
                          ${c.acqAmount || 0} ACQ / ${c.renewalAmount || 0} REN
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Right Content: Issue & Resolution (8 cols) */}
                  <div className="md:col-span-8 space-y-2 flex flex-col justify-between">
                    <div>
                      <div className="text-slate-200 leading-relaxed font-medium">
                        <span className="text-indigo-400 font-bold mr-1">Issue:</span>
                        {c.issue}
                      </div>
                      <div className="text-slate-300 leading-relaxed mt-1 text-[11px]">
                        <span className="text-emerald-400 font-bold mr-1">Resolution:</span>
                        {c.resolution}
                      </div>
                    </div>

                    {/* Tag Pills */}
                    {c.tags && c.tags.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {c.tags.map((t, idx) => (
                          <span
                            key={idx}
                            onClick={() => setSelectedTag(t)}
                            className="text-[10px] px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-700/80 cursor-pointer hover:border-indigo-500 transition-colors"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Expanded Raw Note View */}
                {isExpanded && (
                  <div className="mt-3 pt-3 border-t border-slate-750 space-y-2">
                    <div className="text-[11px] font-bold text-slate-400 flex items-center justify-between">
                      <span>Complete Call Note Text</span>
                      <button
                        type="button"
                        onClick={() => handleCopyNote(c)}
                        className="text-indigo-400 hover:text-indigo-300 underline font-normal flex items-center gap-1"
                      >
                        <Copy className="w-3 h-3" />
                        <span>Copy Full Text</span>
                      </button>
                    </div>
                    <pre className="p-3 bg-slate-950 rounded-lg text-xs font-mono text-slate-300 whitespace-pre-wrap leading-relaxed border border-slate-800 max-h-60 overflow-y-auto">
                      {c.rawNote}
                    </pre>
                  </div>
                )}

                {/* Bottom Action Bar */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-750/70 text-xs">
                  <button
                    type="button"
                    onClick={() => setExpandedCaseId(isExpanded ? null : c.id)}
                    className="text-slate-400 hover:text-slate-200 transition-colors flex items-center gap-1 text-[11px]"
                  >
                    <span>{isExpanded ? 'Hide Raw Note' : 'View Full Note'}</span>
                    <span className="text-[10px]">{isExpanded ? '▲' : '▼'}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    {/* Delete Case */}
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteCase(c.id);
                      }}
                      className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg hover:bg-rose-950/30 transition-colors"
                      title="Delete this case from archive"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    {/* Copy to Clipboard */}
                    <button
                      type="button"
                      onClick={() => handleCopyNote(c)}
                      className="px-2.5 py-1 bg-slate-750 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-medium flex items-center gap-1 border border-slate-650 transition-colors"
                      title="Copy complete note"
                    >
                      {copiedId === c.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-400 font-semibold">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-slate-400" />
                          <span>Copy Note</span>
                        </>
                      )}
                    </button>

                    {/* Load into Active Notepad */}
                    <button
                      type="button"
                      onClick={() => onLoadCaseToNotepad(c)}
                      className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1 shadow-sm transition-colors"
                      title={`Load case ${c.ticketNumber} into ${c.agentName}'s notepad editor`}
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Load into Notepad</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
