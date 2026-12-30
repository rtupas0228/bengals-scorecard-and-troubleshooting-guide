import React, { useState, useMemo } from 'react';
import { 
  CheckCircle2, 
  Copy, 
  Search, 
  PhoneCall, 
  Sparkles, 
  ShieldCheck, 
  Target, 
  Lightbulb, 
  MessageSquare, 
  Users,
  Flame,
  Star,
  Zap,
  BookmarkCheck,
  AlertTriangle,
  Radio
} from 'lucide-react';
import { CALL_SPIELS, FCR_TEAM_ROSTER, UNIVERSAL_FCR_ASSURANCE, OUTAGE_SPIEL, REFERRAL_LEAD_SPIELS, SURVEY_SPIEL } from '../spielsData';
import { CallSpiel, SpielCategory } from '../types';

interface CallSpielsViewProps {
  onShowToast: (message: string) => void;
}

export const CallSpielsView: React.FC<CallSpielsViewProps> = ({ onShowToast }) => {
  const [selectedCategory, setSelectedCategory] = useState<SpielCategory | 'all'>('fcr');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [universalCopied, setUniversalCopied] = useState(false);
  const [downtimeCopied, setDowntimeCopied] = useState(false);
  const [outageFcrCopied, setOutageFcrCopied] = useState(false);
  const [leadNoWebCopied, setLeadNoWebCopied] = useState(false);
  const [leadHasWebCopied, setLeadHasWebCopied] = useState(false);
  const [surveyCopied, setSurveyCopied] = useState(false);

  const handleCopySurveySpiel = () => {
    navigator.clipboard.writeText(SURVEY_SPIEL.script);
    setSurveyCopied(true);
    onShowToast('Official Survey Spiel copied to clipboard!');
    setTimeout(() => setSurveyCopied(false), 2000);
  };

  const filteredSpiels = useMemo(() => {
    return CALL_SPIELS.filter(spiel => {
      const matchesCat = selectedCategory === 'all' || spiel.category === selectedCategory;
      if (!matchesCat) return false;

      if (!searchQuery.trim()) return true;
      const query = searchQuery.toLowerCase();
      return (
        spiel.title.toLowerCase().includes(query) ||
        spiel.script.toLowerCase().includes(query) ||
        spiel.triggerContext.toLowerCase().includes(query) ||
        spiel.objective.toLowerCase().includes(query) ||
        spiel.tags.some(t => t.toLowerCase().includes(query))
      );
    });
  }, [selectedCategory, searchQuery]);

  const handleCopyScript = (spiel: CallSpiel) => {
    // Strip surrounding quotes for clean clipboard usage
    const cleanText = spiel.script.replace(/^"|"$/g, '');
    navigator.clipboard.writeText(cleanText);
    setCopiedId(spiel.id);
    onShowToast(`Copied "${spiel.title}" spiel to clipboard!`);
    setTimeout(() => {
      setCopiedId(null);
    }, 2500);
  };

  const handleCopyUniversalAssurance = () => {
    navigator.clipboard.writeText(UNIVERSAL_FCR_ASSURANCE);
    setUniversalCopied(true);
    onShowToast('Copied Universal FCR Assurance spiel to clipboard!');
    setTimeout(() => {
      setUniversalCopied(false);
    }, 2500);
  };

  const handleCopyDowntimeSpiel = () => {
    navigator.clipboard.writeText(OUTAGE_SPIEL.downtime);
    setDowntimeCopied(true);
    onShowToast('Copied Outage Downtime Spiel to clipboard!');
    setTimeout(() => {
      setDowntimeCopied(false);
    }, 2500);
  };

  const handleCopyOutageFcrSpiel = () => {
    const cleanFcr = OUTAGE_SPIEL.fcr.replace(/^"|"$/g, '');
    navigator.clipboard.writeText(cleanFcr);
    setOutageFcrCopied(true);
    onShowToast('Copied Outage FCR Spiel to clipboard!');
    setTimeout(() => {
      setOutageFcrCopied(false);
    }, 2500);
  };

  const handleCopyLeadNoWeb = () => {
    navigator.clipboard.writeText(REFERRAL_LEAD_SPIELS.noWebsite);
    setLeadNoWebCopied(true);
    onShowToast('Copied Referral / Lead Spiel (No Website Yet) to clipboard!');
    setTimeout(() => {
      setLeadNoWebCopied(false);
    }, 2500);
  };

  const handleCopyLeadHasWeb = () => {
    navigator.clipboard.writeText(REFERRAL_LEAD_SPIELS.hasWebsite);
    setLeadHasWebCopied(true);
    onShowToast('Copied Referral / Lead Spiel (Has Website) to clipboard!');
    setTimeout(() => {
      setLeadHasWebCopied(false);
    }, 2500);
  };

  const getCategoryTheme = (cat: SpielCategory) => {
    switch (cat) {
      case 'outage':
        return {
          border: 'border-rose-500/50 hover:border-rose-400/80',
          badge: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
          accent: 'text-rose-400',
          bgHighlight: 'bg-rose-950/25',
          icon: AlertTriangle
        };
      case 'fcr':
        return {
          border: 'border-indigo-500/40 hover:border-indigo-400/80',
          badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
          accent: 'text-indigo-400',
          bgHighlight: 'bg-indigo-950/25',
          icon: PhoneCall
        };
      case 'lead':
        return {
          border: 'border-emerald-500/40 hover:border-emerald-400/80',
          badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
          accent: 'text-emerald-400',
          bgHighlight: 'bg-emerald-950/20',
          icon: Target
        };
      case 'sales_acq':
        return {
          border: 'border-amber-500/40 hover:border-amber-400/80',
          badge: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
          accent: 'text-amber-400',
          bgHighlight: 'bg-amber-950/20',
          icon: Sparkles
        };
      case 'sales_ren':
        return {
          border: 'border-purple-500/40 hover:border-purple-400/80',
          badge: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
          accent: 'text-purple-400',
          bgHighlight: 'bg-purple-950/20',
          icon: ShieldCheck
        };
      case 'survey':
        return {
          border: 'border-sky-500/40 hover:border-sky-400/80',
          badge: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
          accent: 'text-sky-400',
          bgHighlight: 'bg-sky-950/25',
          icon: Star
        };
    }
  };

  const fcrCount = CALL_SPIELS.filter(s => s.category === 'fcr').length;
  const outageCount = CALL_SPIELS.filter(s => s.category === 'outage').length;
  const leadCount = CALL_SPIELS.filter(s => s.category === 'lead').length;
  const acqCount = CALL_SPIELS.filter(s => s.category === 'sales_acq').length;
  const renCount = CALL_SPIELS.filter(s => s.category === 'sales_ren').length;
  const surveyCount = CALL_SPIELS.filter(s => s.category === 'survey').length;

  return (
    <div className="space-y-5">
      {/* Category Filter Pills and Search Bar - Pinned at Top under Tab */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-800/95 p-3 rounded-xl border border-slate-700/80 shadow-xl sticky top-0 z-20 backdrop-blur-md">
        {/* Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-thin">
          <button
            onClick={() => setSelectedCategory('survey')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 ${
              selectedCategory === 'survey'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'bg-slate-700/60 text-slate-300 hover:bg-slate-700 hover:text-white'
            }`}
          >
            <Star className="w-3.5 h-3.5 text-sky-400 fill-sky-400/40" />
            <span>Survey Spiel</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-sky-950 text-sky-300 font-bold border border-sky-500/30">
              {surveyCount}
            </span>
          </button>

          <button
            onClick={() => setSelectedCategory('fcr')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 ${
              selectedCategory === 'fcr'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-700/60 text-slate-300 hover:bg-slate-700 hover:text-white'
            }`}
          >
            <PhoneCall className="w-3.5 h-3.5 text-indigo-400" />
            <span>10 FCR Scenarios</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-indigo-950 text-indigo-300 font-bold border border-indigo-500/30">
              {fcrCount}
            </span>
          </button>

          <button
            onClick={() => setSelectedCategory('outage')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 ${
              selectedCategory === 'outage'
                ? 'bg-rose-600 text-white shadow-sm'
                : 'bg-slate-700/60 text-slate-300 hover:bg-slate-700 hover:text-white'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
            <span>Outage Spiels</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-rose-950 text-rose-300 font-bold border border-rose-500/30">
              {outageCount}
            </span>
          </button>

          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 ${
              selectedCategory === 'all'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-700/60 text-slate-300 hover:bg-slate-700 hover:text-white'
            }`}
          >
            <span>All Spiels</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-900/60 font-bold">
              {CALL_SPIELS.length}
            </span>
          </button>

          <button
            onClick={() => setSelectedCategory('lead')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 ${
              selectedCategory === 'lead'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-slate-700/60 text-slate-300 hover:bg-slate-700 hover:text-white'
            }`}
          >
            <Target className="w-3.5 h-3.5 text-emerald-400" />
            <span>LEAD Spiels</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-950 text-emerald-300 font-bold border border-emerald-500/30">
              {leadCount}
            </span>
          </button>

          <button
            onClick={() => setSelectedCategory('sales_acq')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 ${
              selectedCategory === 'sales_acq'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'bg-slate-700/60 text-slate-300 hover:bg-slate-700 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Sale Pitch (ACQ)</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-950 text-amber-300 font-bold border border-amber-500/30">
              {acqCount}
            </span>
          </button>

          <button
            onClick={() => setSelectedCategory('sales_ren')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 ${
              selectedCategory === 'sales_ren'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'bg-slate-700/60 text-slate-300 hover:bg-slate-700 hover:text-white'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
            <span>Sale Pitch (REN)</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-purple-950 text-purple-300 font-bold border border-purple-500/30">
              {renCount}
            </span>
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative min-w-[220px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search scenario, outage, survey keywords..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900/90 border border-slate-700 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Official Survey Spiel Banner */}
      {(selectedCategory === 'survey' || selectedCategory === 'all') && (
        <div className="bg-gradient-to-r from-sky-950/90 via-slate-900 to-indigo-950/80 border-2 border-sky-500/50 rounded-2xl p-5 shadow-2xl relative overflow-hidden">
          <div className="absolute -top-12 -right-12 w-48 h-48 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="flex flex-col gap-4 relative z-10">
            {/* Survey Banner Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-500/30 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-sky-600 text-white shadow-lg">
                  <Star className="w-5 h-5 text-amber-300 fill-amber-300" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase tracking-wider font-extrabold bg-sky-500/25 text-sky-300 border border-sky-500/40 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-amber-300" />
                      MANDATORY CLOSING SCRIPT
                    </span>
                    <span className="text-xs font-bold text-sky-300 bg-sky-950/60 px-2 py-0.5 rounded border border-sky-500/30">
                      OFFICIAL SURVEY SPIEL • Direct Routing & 5-Star Rating
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-white tracking-tight mt-0.5">
                    Official Post-Call Survey Spiel (Direct Survey Routing)
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="text-sky-300/90 bg-sky-950/70 border border-sky-700/50 px-2.5 py-1 rounded-lg font-semibold">
                  ⭐ Target: 25%+ Take Rate & 5.000 CSAT
                </span>
              </div>
            </div>

            {/* Script Box */}
            <div className="bg-slate-900/90 border border-sky-500/40 rounded-xl p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-sky-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                    Read Aloud to Customer Before Transferring / Disconnecting:
                  </span>
                  <span className="text-[10px] bg-sky-950 text-sky-400 px-2 py-0.5 rounded font-mono border border-sky-800/60">
                    Verbatim Pitch
                  </span>
                </div>
                <p className="text-sm sm:text-[15px] font-serif italic text-white leading-relaxed bg-sky-950/40 p-4 rounded-lg border-l-4 border-sky-400 shadow-inner">
                  "{SURVEY_SPIEL.script}"
                </p>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-slate-800">
                <span className="text-xs text-slate-300">
                  Deliver with warm confidence: lets the customer know the survey kicks in immediately once routed after the call and anchors a 5-star rating on your assistance today.
                </span>
                <button
                  type="button"
                  onClick={handleCopySurveySpiel}
                  className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-all shrink-0 ${
                    surveyCopied
                      ? 'bg-emerald-600 text-white'
                      : 'bg-sky-600 hover:bg-sky-500 text-white shadow-md'
                  }`}
                >
                  {surveyCopied ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Copied Survey Spiel!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy Survey Spiel</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Active Outage Spiel Emergency Banner */}
      {(selectedCategory === 'outage' || selectedCategory === 'all') && (
      <div className="bg-gradient-to-r from-rose-950/90 via-slate-900 to-amber-950/70 border-2 border-rose-500/50 rounded-2xl p-5 shadow-2xl relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col gap-4 relative z-10">
          {/* Outage Banner Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-500/30 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-rose-600 text-white shadow-lg animate-pulse">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase tracking-wider font-extrabold bg-rose-500/25 text-rose-300 border border-rose-500/40 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Radio className="w-3 h-3 text-rose-400 animate-ping" />
                    LIVE INCIDENT PROTOCOL
                  </span>
                  <span className="text-xs font-mono text-amber-300 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-500/30">
                    Active: Partial Outage (Receiving Emails)
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-bold text-white tracking-tight mt-0.5">
                  Official Outage & Downtime Spiels
                </h3>
              </div>
            </div>

            <div className="text-right text-xs text-rose-300/80">
              Mandatory wording for all customer contacts during email outages
            </div>
          </div>

          {/* Side-by-Side Dual Script Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 1. Downtime Spiel Card */}
            <div className="bg-slate-900/90 border border-rose-500/40 rounded-xl p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-rose-300 uppercase tracking-wider flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                    Downtime Spiel (Customer Announcement)
                  </span>
                  <span className="text-[10px] bg-rose-950 text-rose-400 px-2 py-0.5 rounded font-mono border border-rose-800/60">
                    Call Center Standard
                  </span>
                </div>
                <p className="text-xs sm:text-[13px] font-serif italic text-slate-100 leading-relaxed bg-rose-950/30 p-3 rounded-lg border-l-4 border-rose-500">
                  "{OUTAGE_SPIEL.downtime}"
                </p>
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-slate-800">
                <span className="text-[11px] text-slate-400">Use when customer inquires about missing emails</span>
                <button
                  type="button"
                  onClick={handleCopyDowntimeSpiel}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                    downtimeCopied
                      ? 'bg-emerald-600 text-white'
                      : 'bg-rose-600 hover:bg-rose-500 text-white shadow-md'
                  }`}
                >
                  {downtimeCopied ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Copied Downtime!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Downtime Spiel</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* 2. Outage FCR Closing Card */}
            <div className="bg-slate-900/90 border border-amber-500/40 rounded-xl p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                    <PhoneCall className="w-3.5 h-3.5 text-amber-400" />
                    For FCR (Outage Resolution Anchor)
                  </span>
                  <span className="text-[10px] bg-amber-950 text-amber-400 px-2 py-0.5 rounded font-mono border border-amber-800/60">
                    Mandatory Closer
                  </span>
                </div>
                <p className="text-xs sm:text-[13px] font-serif italic text-slate-100 leading-relaxed bg-amber-950/30 p-3 rounded-lg border-l-4 border-amber-500">
                  {OUTAGE_SPIEL.fcr}
                </p>
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-slate-800">
                <span className="text-[11px] text-slate-400">Protects FCR score on escalated outage tickets</span>
                <button
                  type="button"
                  onClick={handleCopyOutageFcrSpiel}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                    outageFcrCopied
                      ? 'bg-emerald-600 text-white'
                      : 'bg-amber-600 hover:bg-amber-500 text-white shadow-md'
                  }`}
                >
                  {outageFcrCopied ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Copied FCR!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy FCR Spiel</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Referral / Lead Spiel (Everyone) Banner */}
      {(selectedCategory === 'lead' || selectedCategory === 'all') && (
      <div className="bg-gradient-to-r from-emerald-950/90 via-slate-900 to-teal-950/80 border-2 border-emerald-500/50 rounded-2xl p-5 shadow-2xl relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col gap-4 relative z-10">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-500/30 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-emerald-600 text-white shadow-lg">
                <Target className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase tracking-wider font-extrabold bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-emerald-400" />
                    STANDARD REFERRAL PLAYBOOK
                  </span>
                  <span className="text-xs font-bold text-emerald-300 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-500/30">
                    REFERRAL/LEAD SPIEL • Everyone
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-bold text-white tracking-tight mt-0.5">
                  Mandatory Referral & Lead Consultation Spiels
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-emerald-300/90 bg-emerald-950/70 border border-emerald-700/50 px-2.5 py-1 rounded-lg font-semibold">
                🎯 Target: 25+ Opportunity Leads / Shift
              </span>
            </div>
          </div>

          {/* Dual Options: IF NO WEBSITE YET vs IF CUSTOMER HAS A WEBSITE */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Option 1: IF NO WEBSITE YET */}
            <div className="bg-slate-900/90 border border-emerald-500/40 rounded-xl p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-emerald-400" />
                    IF NO WEBSITE YET
                  </span>
                  <span className="text-[10px] bg-emerald-950 text-emerald-400 px-2 py-0.5 rounded font-mono border border-emerald-800/60">
                    Lead Qualification
                  </span>
                </div>
                <p className="text-xs sm:text-[13px] font-serif italic text-slate-100 leading-relaxed bg-emerald-950/30 p-3 rounded-lg border-l-4 border-emerald-500">
                  "{REFERRAL_LEAD_SPIELS.noWebsite}"
                </p>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-slate-800">
                <span className="text-[11px] text-amber-300 font-medium">
                  ⚠️ Check customer callback number!
                </span>
                <button
                  type="button"
                  onClick={handleCopyLeadNoWeb}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all shrink-0 ${
                    leadNoWebCopied
                      ? 'bg-emerald-600 text-white'
                      : 'bg-emerald-700 hover:bg-emerald-600 text-white shadow-md'
                  }`}
                >
                  {leadNoWebCopied ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Spiel (No Website)</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Option 2: IF CUSTOMER HAS A WEBSITE */}
            <div className="bg-slate-900/90 border border-teal-500/40 rounded-xl p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-teal-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                    IF CUSTOMER HAS A WEBSITE
                  </span>
                  <span className="text-[10px] bg-teal-950 text-teal-400 px-2 py-0.5 rounded font-mono border border-teal-800/60">
                    Optimization & Marketing
                  </span>
                </div>
                <p className="text-xs sm:text-[13px] font-serif italic text-slate-100 leading-relaxed bg-teal-950/30 p-3 rounded-lg border-l-4 border-teal-500">
                  "{REFERRAL_LEAD_SPIELS.hasWebsite}"
                </p>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-slate-800">
                <span className="text-[11px] text-amber-300 font-medium">
                  ⚠️ Disclose: Free consultation, fees if services signed up
                </span>
                <button
                  type="button"
                  onClick={handleCopyLeadHasWeb}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all shrink-0 ${
                    leadHasWebCopied
                      ? 'bg-emerald-600 text-white'
                      : 'bg-teal-700 hover:bg-teal-600 text-white shadow-md'
                  }`}
                >
                  {leadHasWebCopied ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Spiel (Has Website)</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Main Header & Universal Assurance Banner */}
      {(selectedCategory === 'fcr' || selectedCategory === 'all') && (
      <div className="bg-slate-800/95 border border-slate-700/80 rounded-2xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <div className="p-2 rounded-xl bg-gradient-to-tr from-indigo-600 via-blue-600 to-sky-500 text-white shadow-md">
                <MessageSquare className="w-5 h-5" />
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-white tracking-tight">
                FCR SPIELS FOR EVERY POSSIBLE SCENARIOS
              </h2>
              <span className="text-[10px] uppercase font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2.5 py-0.5 rounded-full hidden sm:inline-block">
                Standard Support Playbook
              </span>
            </div>
            
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
              Official operational scripts for <strong>First Call Resolution (FCR)</strong>, 
              <strong>Outage & Downtime Handling</strong>, 
              <strong>Lead Generation (LEAD)</strong>, and <strong>Sales Pitching (Acquisition & Renewals)</strong>.
            </p>
          </div>

          {/* Universal Quick Action Card */}
          <div className="bg-gradient-to-r from-indigo-950/80 to-slate-900 border border-indigo-500/40 rounded-xl p-3 sm:p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md shrink-0 lg:max-w-md">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-[11px] uppercase font-bold text-indigo-300 tracking-wider">
                  Universal FCR Assurance (Every Call)
                </span>
              </div>
              <p className="text-xs font-serif italic text-slate-200">
                "{UNIVERSAL_FCR_ASSURANCE}"
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyUniversalAssurance}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 ${
                universalCopied
                  ? 'bg-emerald-600 text-white'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm'
              }`}
            >
              {universalCopied ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Closer</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Team Members Roster Attribution */}
        <div className="mt-4 pt-3.5 border-t border-slate-700/60 flex flex-col md:flex-row items-start md:items-center gap-2 text-xs">
          <div className="flex items-center gap-1.5 text-slate-400 font-semibold shrink-0">
            <Users className="w-3.5 h-3.5 text-indigo-400" />
            <span>Team Roster:</span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {FCR_TEAM_ROSTER.map((name, idx) => (
              <span
                key={idx}
                className="text-[11px] bg-slate-900/90 text-slate-300 px-2 py-0.5 rounded-md border border-slate-750 font-medium hover:border-indigo-500/40 hover:text-white transition-colors"
              >
                {name}
              </span>
            ))}
          </div>
        </div>
      </div>
      )}

      {/* Grid of Spiel Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filteredSpiels.map(spiel => {
          const theme = getCategoryTheme(spiel.category);
          const Icon = theme.icon;
          const isCopied = copiedId === spiel.id;

          return (
            <div
              key={spiel.id}
              className={`bg-slate-800/85 border ${theme.border} rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-lg transition-all hover:shadow-xl relative`}
            >
              <div className="space-y-3">
                {/* Header Badge & Action Button */}
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[10px] uppercase tracking-wider font-bold px-2.5 py-0.5 rounded-full border ${theme.badge} flex items-center gap-1`}>
                        <Icon className="w-3 h-3" />
                        <span>{spiel.categoryLabel}</span>
                      </span>
                      <span className="text-[10px] text-slate-400 bg-slate-900/80 px-2 py-0.5 rounded border border-slate-750 font-mono">
                        {spiel.bestPracticeKey}
                      </span>
                    </div>
                    <h3 className="font-bold text-white text-base tracking-tight pt-1">
                      {spiel.title}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyScript(spiel)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 shadow-sm ${
                      isCopied
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-700 hover:bg-slate-650 text-slate-200 hover:text-white border border-slate-600/70'
                    }`}
                    title="Copy script to clipboard"
                  >
                    {isCopied ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-indigo-300" />
                        <span>Copy Script</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Call Trigger & Context */}
                <div className="bg-slate-900/80 border border-slate-750 rounded-xl p-3 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-slate-300 text-[11px] uppercase tracking-wider">
                    <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                    <span>Call Trigger & Scenario:</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed pl-5">
                    {spiel.triggerContext}
                  </p>
                </div>

                {/* The Script Speech Bubble */}
                <div className={`rounded-xl p-4 border border-slate-700/80 ${theme.bgHighlight} space-y-2 relative`}>
                  <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <MessageSquare className="w-3 h-3 text-indigo-400" />
                      <span>Verbal Spiel (Read Aloud):</span>
                    </span>
                    <span className="text-[10px] text-indigo-300 font-semibold flex items-center gap-1">
                      <BookmarkCheck className="w-3 h-3 text-indigo-400" />
                      {spiel.category === 'outage'
                        ? 'Outage Script'
                        : spiel.category === 'survey'
                        ? 'Survey Routing Script'
                        : spiel.category === 'sales_acq'
                        ? 'ACQ Sales Script'
                        : spiel.category === 'sales_ren'
                        ? 'Renewal Sales Script'
                        : spiel.category === 'lead'
                        ? 'Lead / Referral Script'
                        : 'Standard FCR Script'}
                    </span>
                  </div>
                  <p className="text-xs sm:text-[13px] text-slate-100 font-serif leading-relaxed italic border-l-2 border-indigo-400 pl-3">
                    {spiel.script}
                  </p>
                </div>

                {/* Coaching Pro-Tip */}
                <div className="text-[11px] text-slate-400 bg-slate-900/50 p-2.5 rounded-lg border border-slate-800 flex items-start gap-2">
                  <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-slate-200">Coach Delivery Tip: </strong>
                    <span>{spiel.proTip}</span>
                  </div>
                </div>
              </div>

              {/* Tags & Objective Footer */}
              <div className="pt-2 border-t border-slate-750 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[11px]">
                <div className="text-slate-400 flex items-center gap-1">
                  <span className="font-semibold text-slate-300">Goal:</span>
                  <span>{spiel.objective}</span>
                </div>
                <div className="flex items-center gap-1 flex-wrap">
                  {spiel.tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="text-[10px] bg-slate-900 text-slate-400 px-2 py-0.5 rounded border border-slate-800"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          );
        })}

        {filteredSpiels.length === 0 && (
          <div className="col-span-full p-12 bg-slate-800/50 border border-dashed border-slate-700 rounded-2xl text-center space-y-2">
            <Search className="w-8 h-8 text-slate-500 mx-auto" />
            <h4 className="text-sm font-bold text-white">No spiels found</h4>
            <p className="text-xs text-slate-400">
              No spiels matched your filter or search query "{searchQuery}". Try selecting "All Spiels".
            </p>
            <button
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
              }}
              className="mt-2 px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* Quick Coaching Summary Footer */}
      <div className="bg-slate-900/80 border border-slate-750 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <Star className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            <strong>Golden FCR Rule:</strong> Conclude call scenarios with the mandatory resolution anchor: 
            <span className="text-slate-200 font-medium italic ml-1">
              "Based on the details provided, this should fully resolve the issue and get things sorted."
            </span>
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] bg-indigo-950 text-indigo-300 px-2.5 py-1 rounded-lg border border-indigo-500/30 font-semibold">
            P2P Voice Target: ≥88.00% Resolution
          </span>
        </div>
      </div>
    </div>
  );
};
