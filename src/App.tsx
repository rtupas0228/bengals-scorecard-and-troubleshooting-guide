import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import {
  BENGALS_GUIDES,
  GUIDE_CATEGORIES,
  GuideCategory
} from './data/bengalsGuidesData';
import {
  ChecklistWorkflowView,
  GuideChecklistState
} from './components/bengals/ChecklistWorkflowView';
import { TopicReferenceViews } from './components/bengals/TopicReferenceViews';
import { AgentNotepadView } from './components/bengals/AgentNotepadView';
import { AgentMetricsView } from './components/bengals/AgentMetricsView';
import { TopAgentsView } from './components/bengals/TopAgentsView';
import { TlSmeMetricsView } from './components/bengals/TlSmeMetricsView';
import { LeaderCsvFileRecord } from './types';
import { getAllLeaderCsvFiles } from './utils/leaderVaultStorage';
import {
  DEFAULT_CSAT_CSV_URL,
  DEFAULT_CSAT_FILE_NAME,
  DEFAULT_TEAM_LEAD,
  mergeLiveMetricsIntoAgents,
  parseCsatDetailDataset,
  ParsedCsatDetailDataset,
  summarizeCsatDetail
} from './utils/bengalsMetricsStore';
import { auth } from './firebase';
import { subscribeSharedDatasets } from './utils/cloudDatasetSync';
import { YESTERDAY_STATS_PRESETS } from './yesterdayData';

type ActiveWorkspaceView = 'guide' | 'agent-metrics' | 'top-agents' | 'tl-sme-metrics';

export default function App() {
  const [category, setCategory] = useState<GuideCategory>('Email');
  const [issueIndex, setIssueIndex] = useState<number>(0);
  const [activeView, setActiveView] = useState<ActiveWorkspaceView>('guide');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [checklistStates, setChecklistStates] = useState<Record<string, GuideChecklistState>>({});

  // Shared live metrics data: Firebase cloud datasets + local IndexedDB uploads + bundled Dec 30 CSAT CSV
  const [localFiles, setLocalFiles] = useState<LeaderCsvFileRecord[]>([]);
  const [cloudFiles, setCloudFiles] = useState<LeaderCsvFileRecord[]>([]);
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [cloudSyncError, setCloudSyncError] = useState<string>('');
  const [bundledCsatDataset, setBundledCsatDataset] = useState<ParsedCsatDetailDataset | null>(null);
  const [csatLoading, setCsatLoading] = useState<boolean>(true);
  const [csatError, setCsatError] = useState<string>('');

  const refreshUploadedFiles = useCallback(async () => {
    try {
      const files = await getAllLeaderCsvFiles();
      setLocalFiles(files.map(f => ({ ...f, storageScope: f.storageScope || 'local' })));
    } catch {
      setLocalFiles([]);
    }
  }, []);

  // Real-time Firebase Auth & shared cloud dataset subscription (readable by anyone with the link)
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, user => {
      setCloudUser(user);
    });
    const unsubDatasets = subscribeSharedDatasets(
      files => {
        setCloudFiles(files);
        setCloudSyncError('');
      },
      errMsg => {
        setCloudSyncError(errMsg);
      }
    );
    return () => {
      unsubAuth();
      unsubDatasets();
    };
  }, []);

  // Merge cloud-shared files and local browser files (preferring cloud record when same ID exists)
  const uploadedFiles = useMemo<LeaderCsvFileRecord[]>(() => {
    const byId = new Map<string, LeaderCsvFileRecord>();
    for (const file of localFiles) {
      byId.set(file.id, { ...file, storageScope: 'local' });
    }
    for (const file of cloudFiles) {
      byId.set(file.id, { ...file, storageScope: 'cloud' });
    }
    return Array.from(byId.values()).sort(
      (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
    );
  }, [localFiles, cloudFiles]);

  useEffect(() => {
    let cancelled = false;

    const initMetrics = async () => {
      setCsatLoading(true);
      setCsatError('');
      await refreshUploadedFiles();

      try {
        const res = await fetch(DEFAULT_CSAT_CSV_URL);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const rawText = await res.text();
        if (!cancelled) {
          const parsed = parseCsatDetailDataset(rawText, DEFAULT_CSAT_FILE_NAME, 'bundled');
          setBundledCsatDataset(parsed);
        }
      } catch {
        if (!cancelled) {
          setCsatError('Could not load the default CSAT Detail CSV file. You can upload one in TL & SME Metrics.');
        }
      } finally {
        if (!cancelled) {
          setCsatLoading(false);
        }
      }
    };

    void initMetrics();
    return () => {
      cancelled = true;
    };
  }, [refreshUploadedFiles]);

  const activeCsatFile = useMemo(() => {
    return uploadedFiles.find(f => f.category === 'csat_detail') || null;
  }, [uploadedFiles]);

  const activeScorecardFile = useMemo(() => {
    // Prefer latest uploaded MTD or Yesterday scorecard
    return (
      uploadedFiles.find(f => f.category === 'mtd' || f.category === 'yesterday') || null
    );
  }, [uploadedFiles]);

  const csatDataset = useMemo<ParsedCsatDetailDataset | null>(() => {
    if (activeCsatFile) {
      return parseCsatDetailDataset(
        activeCsatFile.rawContent,
        activeCsatFile.fileName,
        'uploaded',
        activeCsatFile.uploadedAt
      );
    }
    return bundledCsatDataset;
  }, [activeCsatFile, bundledCsatDataset]);

  const defaultTeamCsatSummary = useMemo(() => {
    if (!csatDataset) return null;
    const hasDefaultTl = csatDataset.teamLeads.some(
      tl => tl.toLowerCase() === DEFAULT_TEAM_LEAD.toLowerCase()
    );
    return summarizeCsatDetail(csatDataset.rows, {
      teamLead: hasDefaultTl ? DEFAULT_TEAM_LEAD : 'ALL'
    });
  }, [csatDataset]);

  const mergedAgents = useMemo(() => {
    return mergeLiveMetricsIntoAgents(
      YESTERDAY_STATS_PRESETS,
      defaultTeamCsatSummary,
      activeScorecardFile,
      Boolean(activeCsatFile)
    );
  }, [defaultTeamCsatSummary, activeScorecardFile, activeCsatFile]);

  const categoryGuides = BENGALS_GUIDES[category];
  const currentGuide = categoryGuides[issueIndex] || categoryGuides[0];

  const getGuideState = (guideId: string, stepCount: number): GuideChecklistState => {
    const existing = checklistStates[guideId];
    if (existing && existing.checked.length === stepCount) {
      return existing;
    }
    return {
      checked: Array.from({ length: stepCount }, () => false),
      test: existing?.test || '',
      scenario: existing?.scenario || ''
    };
  };

  const handleSelectCategory = (nextCategory: GuideCategory) => {
    setCategory(nextCategory);
    setIssueIndex(0);
    setActiveView('guide');
  };

  const handleSelectIssue = (idx: number) => {
    setIssueIndex(idx);
    setActiveView('guide');
  };

  const handleToggleStep = (guideId: string, stepCount: number, stepIdx: number) => {
    setChecklistStates(prev => {
      const current = prev[guideId] && prev[guideId].checked.length === stepCount
        ? prev[guideId]
        : { checked: Array.from({ length: stepCount }, () => false), test: '', scenario: '' };
      const nextChecked = [...current.checked];
      nextChecked[stepIdx] = !nextChecked[stepIdx];
      return {
        ...prev,
        [guideId]: {
          ...current,
          checked: nextChecked
        }
      };
    });
  };

  const handleChangeTest = (guideId: string, stepCount: number, value: string) => {
    setChecklistStates(prev => {
      const current = prev[guideId] && prev[guideId].checked.length === stepCount
        ? prev[guideId]
        : { checked: Array.from({ length: stepCount }, () => false), test: '', scenario: '' };
      return {
        ...prev,
        [guideId]: {
          ...current,
          test: value
        }
      };
    });
  };

  const handleChangeScenario = (guideId: string, stepCount: number, value: string) => {
    setChecklistStates(prev => {
      const current = prev[guideId] && prev[guideId].checked.length === stepCount
        ? prev[guideId]
        : { checked: Array.from({ length: stepCount }, () => false), test: '', scenario: '' };
      return {
        ...prev,
        [guideId]: {
          ...current,
          scenario: value
        }
      };
    });
  };

  const handleResetGuide = (guideId: string, stepCount: number) => {
    setChecklistStates(prev => ({
      ...prev,
      [guideId]: {
        checked: Array.from({ length: stepCount }, () => false),
        test: '',
        scenario: ''
      }
    }));
  };

  return (
    <div className="min-h-screen bg-[#eef2f7] text-[#17243a]">
      {/* Header matching Bengals Agent Troubleshooting */}
      <header className="bg-[#142541] text-white border-b-4 border-[#6fa8ff]">
        <div className="w-full max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[#a9caff] text-[13px] font-bold uppercase tracking-[0.12em]">
              Bengals Support
            </p>
            <h1 className="text-[clamp(1.5rem,3.5vw,2.35rem)] font-extrabold leading-[1.15] mt-1.5 text-balance">
              Agent Troubleshooting Guide
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setSidebarCollapsed(prev => !prev)}
            className="hidden md:inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-colors cursor-pointer whitespace-nowrap"
          >
            {sidebarCollapsed ? (
              <>
                <PanelLeftOpen className="w-4 h-4" />
                <span>Show Sidebar</span>
              </>
            ) : (
              <>
                <PanelLeftClose className="w-4 h-4" />
                <span>Expand Main View</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main 2-Column Workspace — expanded full-width canvas prioritizing the 2nd column */}
      <main
        className={`w-full max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 pb-12 grid grid-cols-1 gap-4 sm:gap-5 items-start ${
          sidebarCollapsed ? '' : 'md:grid-cols-[224px_minmax(0,1fr)]'
        }`}
      >
        {/* Left Navigation Sidebar */}
        {!sidebarCollapsed && (
          <nav
            aria-label="Troubleshooting categories and metrics"
            className="bg-white border border-[#d5deeb] rounded-2xl p-4 md:sticky md:top-5"
          >
          <h3 className="text-base font-bold text-[#17243a] mb-2">Choose a category</h3>

          <div className="grid grid-cols-2 md:grid-cols-1 gap-1.5">
            {GUIDE_CATEGORIES.map(item => {
              const isActive = activeView === 'guide' && category === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => handleSelectCategory(item.id)}
                  className={`w-full text-center md:text-left px-3 py-2.5 rounded-lg text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap truncate ${
                    isActive
                      ? 'bg-[#204f9e] text-white border-[#204f9e]'
                      : 'bg-white text-[#17243a] border-[#d5deeb] hover:bg-[#ebf2fd]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <label
            htmlFor="issue-selector"
            className="block text-sm font-bold text-[#17243a] mt-4 mb-1.5"
          >
            Issue
          </label>
          <select
            id="issue-selector"
            value={issueIndex}
            onChange={e => handleSelectIssue(Number(e.target.value))}
            className="w-full rounded-lg border border-[#d5deeb] bg-white px-3 py-2.5 text-sm text-[#17243a]"
          >
            {categoryGuides.map((guide, idx) => (
              <option key={guide.id} value={idx}>
                {guide.title}
              </option>
            ))}
          </select>

          {/* Metrics Section — Agent Metrics & Top Agents unhidden; TL & SME Metrics with shared CSV uploads */}
          <div className="mt-5 pt-4 border-t border-[#e5ecf5] space-y-2">
            <h3 className="text-sm font-bold text-[#17243a]">Metrics</h3>

            <button
              type="button"
              aria-pressed={activeView === 'agent-metrics'}
              onClick={() => setActiveView('agent-metrics')}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap truncate ${
                activeView === 'agent-metrics'
                  ? 'bg-[#204f9e] text-white border-[#204f9e]'
                  : 'bg-white text-[#17243a] border-[#d5deeb] hover:bg-[#ebf2fd]'
              }`}
            >
              Agent Metrics
            </button>

            <div>
              <button
                type="button"
                aria-pressed={activeView === 'top-agents'}
                onClick={() => setActiveView('top-agents')}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap truncate ${
                  activeView === 'top-agents'
                    ? 'bg-[#204f9e] text-white border-[#204f9e]'
                    : 'bg-white text-[#17243a] border-[#d5deeb] hover:bg-[#ebf2fd]'
                }`}
              >
                Top Agents
              </button>
              <small className="block text-xs text-[#495d77] mt-1 px-0.5">
                Top 3 · Daily / Weekly / MTD
              </small>
            </div>

            <div>
              <button
                type="button"
                aria-pressed={activeView === 'tl-sme-metrics'}
                onClick={() => setActiveView('tl-sme-metrics')}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap truncate ${
                  activeView === 'tl-sme-metrics'
                    ? 'bg-[#204f9e] text-white border-[#204f9e]'
                    : 'bg-white text-[#17243a] border-[#d5deeb] hover:bg-[#ebf2fd]'
                }`}
              >
                TL &amp; SME Metrics
              </button>
              <small className="block text-xs text-[#495d77] mt-1 px-0.5">
                Shared CSV uploads · Leader access
              </small>
            </div>
          </div>
        </nav>
        )}

        {/* Main Content Card */}
        <article className="bg-white border border-[#d5deeb] rounded-2xl p-5 sm:p-7 min-w-0 w-full">
          {activeView === 'agent-metrics' ? (
            <AgentMetricsView
              csatDataset={csatDataset}
              csatLoading={csatLoading}
              csatError={csatError}
              activeScorecardFile={activeScorecardFile}
              mergedAgents={mergedAgents}
              onGoToTlUpload={() => setActiveView('tl-sme-metrics')}
            />
          ) : activeView === 'top-agents' ? (
            <TopAgentsView
              csatDataset={csatDataset}
              csatLoading={csatLoading}
              mergedAgents={mergedAgents}
              uploadedFiles={uploadedFiles}
              onGoToTlUpload={() => setActiveView('tl-sme-metrics')}
            />
          ) : activeView === 'tl-sme-metrics' ? (
            <TlSmeMetricsView
              uploadedFiles={uploadedFiles}
              activeCsatFile={activeCsatFile}
              activeScorecardFile={activeScorecardFile}
              csatDataset={csatDataset}
              mergedAgents={mergedAgents}
              cloudUser={cloudUser}
              cloudSyncError={cloudSyncError}
              onRefreshFiles={refreshUploadedFiles}
              onGoToAgentMetrics={() => setActiveView('agent-metrics')}
            />
          ) : (
            <>
              <p className="text-[13px] font-extrabold uppercase tracking-[0.09em] text-[#204f9e]">
                {category === 'Notepad' ? 'Agent Notepad' : category}
              </p>
              <h2 className="text-[clamp(1.45rem,3.5vw,2.15rem)] font-extrabold leading-[1.15] text-[#17243a] mt-1 mb-5 text-balance">
                {currentGuide.title}
              </h2>

              {currentGuide.reference === 'notepad-guide' ? (
                <AgentNotepadView />
              ) : currentGuide.reference ? (
                <TopicReferenceViews key={currentGuide.reference} topicId={currentGuide.reference} />
              ) : (
                <ChecklistWorkflowView
                  key={currentGuide.id}
                  guide={currentGuide}
                  state={getGuideState(currentGuide.id, currentGuide.steps?.length || 0)}
                  onToggleStep={idx =>
                    handleToggleStep(currentGuide.id, currentGuide.steps?.length || 0, idx)
                  }
                  onChangeTest={val =>
                    handleChangeTest(currentGuide.id, currentGuide.steps?.length || 0, val)
                  }
                  onChangeScenario={val =>
                    handleChangeScenario(currentGuide.id, currentGuide.steps?.length || 0, val)
                  }
                  onReset={() =>
                    handleResetGuide(currentGuide.id, currentGuide.steps?.length || 0)
                  }
                />
              )}
            </>
          )}
        </article>
      </main>
    </div>
  );
}
