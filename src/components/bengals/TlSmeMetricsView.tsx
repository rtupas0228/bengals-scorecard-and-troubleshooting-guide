import React, { useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { Cloud, CloudOff, LogIn, LogOut, UploadCloud } from 'lucide-react';
import { AgentProfile, LeaderCsvCategory, LeaderCsvFileRecord } from '../../types';
import {
  computeCoreKpiAverages,
  deleteLeaderCsvFile,
  LEADER_CSV_CATEGORIES,
  parseRawCsvText,
  saveLeaderCsvFile,
  verifyLeaderCode
} from '../../utils/leaderVaultStorage';
import { isSupportedReportFile, parseUploadedSpreadsheetFile } from '../../utils/excelImport';
import {
  DEFAULT_CSAT_FILE_NAME,
  ParsedCsatDetailDataset
} from '../../utils/bengalsMetricsStore';
import { signInWithGoogle, signOutGoogle } from '../../firebase';
import { deleteCloudDataset, publishDatasetToCloud } from '../../utils/cloudDatasetSync';
import { TlSmeCalculator } from '../TlSmeCalculator';
import { LeaderVaultView } from '../LeaderVaultView';
import { BengalsPerformanceHubView } from './BengalsPerformanceHubView';

const SESSION_UNLOCK_KEY = 'bengals-tl-sme-unlocked-v1';

interface TlSmeMetricsViewProps {
  uploadedFiles: LeaderCsvFileRecord[];
  activeCsatFile: LeaderCsvFileRecord | null;
  activeScorecardFile: LeaderCsvFileRecord | null;
  csatDataset: ParsedCsatDetailDataset | null;
  mergedAgents: AgentProfile[];
  cloudUser: User | null;
  cloudSyncError?: string;
  onRefreshFiles: () => Promise<void>;
  onGoToAgentMetrics: () => void;
}

type TlSmeTab = 'hub' | 'uploads' | 'calculator' | 'vault';

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getCategoryLabel(cat: LeaderCsvCategory): string {
  return LEADER_CSV_CATEGORIES.find(c => c.id === cat)?.label || cat;
}

export const TlSmeMetricsView: React.FC<TlSmeMetricsViewProps> = ({
  uploadedFiles,
  activeCsatFile,
  activeScorecardFile,
  csatDataset,
  mergedAgents,
  cloudUser,
  cloudSyncError,
  onRefreshFiles,
  onGoToAgentMetrics
}) => {
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SESSION_UNLOCK_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [codeInput, setCodeInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isChecking, setIsChecking] = useState(false);

  const [activeTab, setActiveTab] = useState<TlSmeTab>('uploads');
  const [scorecardCategory, setScorecardCategory] = useState<'mtd' | 'yesterday'>('mtd');
  const [otherCategory, setOtherCategory] = useState<LeaderCsvCategory>('call_categories');
  const [isUploading, setIsUploading] = useState(false);
  const [isAuthBusy, setIsAuthBusy] = useState(false);
  const [syncingFileId, setSyncingFileId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [previewFileId, setPreviewFileId] = useState<string | null>(null);
  const [previewSearch, setPreviewSearch] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const csatInputRef = useRef<HTMLInputElement>(null);
  const scorecardInputRef = useRef<HTMLInputElement>(null);
  const otherInputRef = useRef<HTMLInputElement>(null);

  const showStatus = (msg: string) => {
    setStatusMsg(msg);
    setUploadError('');
    window.setTimeout(() => {
      setStatusMsg(prev => (prev === msg ? '' : prev));
    }, 4500);
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codeInput.trim()) {
      setErrorMsg('Enter the access code to continue.');
      return;
    }
    setIsChecking(true);
    setErrorMsg('');
    try {
      const ok = await verifyLeaderCode(codeInput);
      if (ok) {
        setIsUnlocked(true);
        setCodeInput('');
        try {
          sessionStorage.setItem(SESSION_UNLOCK_KEY, 'true');
        } catch {
          // ignore storage restrictions
        }
      } else {
        setErrorMsg('Incorrect access code.');
      }
    } catch {
      setErrorMsg('Could not verify access code.');
    } finally {
      setIsChecking(false);
    }
  };

  const handleLock = () => {
    setIsUnlocked(false);
    try {
      sessionStorage.removeItem(SESSION_UNLOCK_KEY);
    } catch {
      // ignore
    }
  };

  const handleGoogleSignIn = async () => {
    setIsAuthBusy(true);
    setUploadError('');
    try {
      const user = await signInWithGoogle();
      showStatus(
        `Signed in as ${user.displayName || user.email}. New uploads will automatically sync to everyone with this link.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setUploadError(`Could not sign in with Google: ${msg}`);
      }
    } finally {
      setIsAuthBusy(false);
    }
  };

  const handleGoogleSignOut = async () => {
    setIsAuthBusy(true);
    try {
      await signOutGoogle();
      showStatus('Signed out of shared cloud sync.');
    } catch {
      setUploadError('Could not sign out.');
    } finally {
      setIsAuthBusy(false);
    }
  };

  const processUploadFiles = async (
    fileList: FileList | File[],
    targetCategory: LeaderCsvCategory,
    autoDetect = false
  ) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setIsUploading(true);
    setUploadError('');

    let savedCount = 0;
    let cloudSyncedCount = 0;
    let lastSavedId: string | null = null;
    const errors: string[] = [];

    try {
      for (const file of files) {
        if (!isSupportedReportFile(file)) {
          errors.push(`"${file.name}" is not a supported CSV or Excel file.`);
          continue;
        }
        try {
          const sheets = await parseUploadedSpreadsheetFile(file, targetCategory, {
            autoDetectCategory: autoDetect,
            splitMultiSheet: false
          });
          for (const sheet of sheets) {
            const id = `csv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
            const today = new Date().toISOString().slice(0, 10);
            const record: LeaderCsvFileRecord = {
              id,
              fileName: sheet.displayName,
              category: sheet.category,
              reportDate: today,
              notes: sheet.sheetName ? `Sheet: ${sheet.sheetName}` : '',
              fileSize: sheet.fileSize,
              uploadedAt: new Date().toISOString(),
              headers: sheet.headers,
              rowCount: sheet.rowCount,
              delimiter: sheet.delimiter,
              rawContent: sheet.rawContent,
              storageScope: 'local'
            };

            // Save locally first so data is never lost even if offline
            await saveLeaderCsvFile(record);
            savedCount++;
            lastSavedId = id;

            // Publish to shared Firestore database when signed in so everyone with the link gets it
            if (cloudUser) {
              try {
                await publishDatasetToCloud(record);
                cloudSyncedCount++;
              } catch (cloudErr) {
                errors.push(
                  `"${sheet.displayName}" saved locally, but cloud share failed: ${
                    cloudErr instanceof Error ? cloudErr.message : 'Permission or size error'
                  }`
                );
              }
            }
          }
        } catch (err) {
          errors.push(
            `Failed to import "${file.name}": ${err instanceof Error ? err.message : 'Parse error'}`
          );
        }
      }

      await onRefreshFiles();

      if (lastSavedId) {
        setPreviewFileId(lastSavedId);
        setPreviewSearch('');
      }

      if (savedCount > 0) {
        if (cloudSyncedCount === savedCount) {
          showStatus(
            `Published ${cloudSyncedCount} file${cloudSyncedCount > 1 ? 's' : ''} to shared cloud. Everyone opening this link now sees the updated metrics, trends, and Top Agents.`
          );
        } else if (cloudSyncedCount > 0) {
          showStatus(
            `Saved ${savedCount} file${savedCount > 1 ? 's' : ''} (${cloudSyncedCount} published to shared cloud).`
          );
        } else {
          showStatus(
            `Saved ${savedCount} file${savedCount > 1 ? 's' : ''} locally. Sign in with Google above to share uploads with everyone using this link.`
          );
        }
      }
      if (errors.length > 0) {
        setUploadError(errors.join(' '));
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handlePublishLocalToCloud = async (file: LeaderCsvFileRecord) => {
    if (!cloudUser) {
      setUploadError('Sign in with Google above to publish local files to the shared link.');
      return;
    }
    setSyncingFileId(file.id);
    setUploadError('');
    try {
      await publishDatasetToCloud(file);
      await onRefreshFiles();
      showStatus(`Published "${file.fileName}" to shared cloud — everyone with this link now sees it.`);
    } catch (err) {
      setUploadError(
        `Could not publish "${file.fileName}": ${
          err instanceof Error ? err.message : 'Upload failed'
        }`
      );
    } finally {
      setSyncingFileId(null);
    }
  };

  const handleDeleteFile = async (file: LeaderCsvFileRecord) => {
    setUploadError('');
    try {
      if (file.storageScope === 'cloud') {
        if (!cloudUser) {
          setUploadError('Sign in with Google above to delete a cloud-shared file.');
          return;
        }
        await deleteCloudDataset(file.id);
      }
      // Clean any local browser copy as well
      try {
        await deleteLeaderCsvFile(file.id);
      } catch {
        // Ignore if not stored locally
      }
      if (previewFileId === file.id) {
        setPreviewFileId(null);
      }
      await onRefreshFiles();
      showStatus(
        file.storageScope === 'cloud'
          ? `Removed "${file.fileName}" from shared cloud.`
          : `Removed "${file.fileName}".`
      );
    } catch (err) {
      setUploadError(
        `Could not remove "${file.fileName}": ${
          err instanceof Error ? err.message : 'You may only delete files you uploaded or as an admin.'
        }`
      );
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void processUploadFiles(e.dataTransfer.files, otherCategory, true);
    }
  };

  const previewFile = useMemo(() => {
    if (!previewFileId) return null;
    return uploadedFiles.find(f => f.id === previewFileId) || null;
  }, [uploadedFiles, previewFileId]);

  const previewParsed = useMemo(() => {
    if (!previewFile) return null;
    const parsed = parseRawCsvText(previewFile.rawContent);
    const kpiSummary = computeCoreKpiAverages(parsed.headers, parsed.rows, true);
    const matchedKpis = kpiSummary.results.filter(r => r.matchedColIndex !== null && r.count > 0);
    return {
      ...parsed,
      matchedKpis
    };
  }, [previewFile]);

  const filteredPreviewRows = useMemo(() => {
    if (!previewParsed) return [];
    const q = previewSearch.trim().toLowerCase();
    if (!q) return previewParsed.rows.slice(0, 100);
    return previewParsed.rows
      .filter(r => r.some(cell => cell.toLowerCase().includes(q)))
      .slice(0, 100);
  }, [previewParsed, previewSearch]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#d5deeb]">
        <div>
          <p className="text-[13px] font-extrabold uppercase tracking-[0.09em] text-[#204f9e]">
            TL &amp; SME Metrics
          </p>
          <h2 className="text-[clamp(1.4rem,3vw,2rem)] font-extrabold leading-[1.15] text-[#17243a] mt-1">
            CSV Uploads, TL/SME Scorecard &amp; Leader Tools
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onGoToAgentMetrics}
            className="px-3.5 py-2 text-sm font-semibold rounded-lg bg-white border border-[#d5deeb] text-[#17243a] hover:bg-[#ebf2fd] transition-colors cursor-pointer whitespace-nowrap"
          >
            View Agent Metrics
          </button>
          {isUnlocked && (
            <button
              type="button"
              onClick={handleLock}
              className="px-3.5 py-2 text-sm font-semibold rounded-lg bg-white border border-[#d5deeb] text-[#495d77] hover:bg-[#ebf2fd] transition-colors cursor-pointer whitespace-nowrap"
            >
              Lock Access
            </button>
          )}
        </div>
      </div>

      {!isUnlocked ? (
        <form
          onSubmit={handleUnlock}
          className="max-w-md bg-[#f1f5fb] border border-[#d5deeb] rounded-xl p-5 space-y-4"
        >
          <div>
            <h3 className="text-base font-bold text-[#17243a]">Enter Leader Access Code</h3>
            <p className="text-sm text-[#495d77] mt-1">
              Access the Bengals Performance Hub (SME Daily Control, WFM Attendance, Hourly Report,
              Lead Counts, Call Categories &amp; Transfers), upload CSVs, or open the TL &amp; SME
              incentive calculator. Agent Metrics remain open without a code.
            </p>
          </div>

          <div>
            <label
              htmlFor="tl-sme-access-code"
              className="block text-sm font-semibold text-[#17243a] mb-1.5"
            >
              Access code
            </label>
            <input
              id="tl-sme-access-code"
              type="password"
              value={codeInput}
              onChange={e => setCodeInput(e.target.value)}
              placeholder="Enter access code"
              autoFocus
              className="block w-full rounded-lg border border-[#d5deeb] bg-white px-3 py-2.5 text-sm text-[#17243a]"
            />
          </div>

          {errorMsg && (
            <p className="text-sm font-semibold text-[#9b2c2c]" role="alert">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={isChecking}
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#204f9e] text-white hover:bg-[#173f83] transition-colors cursor-pointer disabled:opacity-60"
          >
            {isChecking ? 'Verifying…' : 'Unlock TL & SME Metrics'}
          </button>
        </form>
      ) : (
        <div className="space-y-5">
          {/* Sub-tabs */}
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#eef2f7] border border-[#d5deeb] rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('hub')}
              className={`px-3.5 py-1.5 text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'hub'
                  ? 'bg-[#204f9e] text-white'
                  : 'text-[#17243a] hover:bg-white'
              }`}
            >
              Bengals Performance Hub (SME)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('uploads')}
              className={`px-3.5 py-1.5 text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'uploads'
                  ? 'bg-[#204f9e] text-white'
                  : 'text-[#17243a] hover:bg-white'
              }`}
            >
              Upload Metrics CSVs
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('calculator')}
              className={`px-3.5 py-1.5 text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'calculator'
                  ? 'bg-[#204f9e] text-white'
                  : 'text-[#17243a] hover:bg-white'
              }`}
            >
              TL &amp; SME Calculator
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('vault')}
              className={`px-3.5 py-1.5 text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'vault'
                  ? 'bg-[#204f9e] text-white'
                  : 'text-[#17243a] hover:bg-white'
              }`}
            >
              Full Leader Vault &amp; Forecasts
            </button>
          </div>

          {statusMsg && (
            <p
              className="text-sm font-medium text-[#1b7f4b] bg-[#eefaf3] border border-[#b9e6cb] rounded-lg px-3.5 py-2"
              role="status"
            >
              {statusMsg}
            </p>
          )}

          {uploadError && (
            <p
              className="text-sm font-medium text-[#9b2c2c] bg-[#fff5f5] border border-[#f5c2c7] rounded-lg px-3.5 py-2"
              role="alert"
            >
              {uploadError}
            </p>
          )}

          {activeTab === 'uploads' && (
            <div className="space-y-6">
              {/* Shared Cloud Sync Bar */}
              <div className="bg-white border border-[#d5deeb] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  {cloudUser ? (
                    <Cloud className="w-5 h-5 text-[#137333] shrink-0 mt-0.5" />
                  ) : (
                    <CloudOff className="w-5 h-5 text-[#64748b] shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#17243a]">
                      {cloudUser
                        ? `Shared Cloud Sync Enabled · ${cloudUser.displayName || cloudUser.email}`
                        : 'Shared Cloud Sync — Sign In to Publish to Everyone with the Link'}
                    </p>
                    <p className="text-xs text-[#495d77] mt-0.5">
                      {cloudUser
                        ? 'CSV/Excel files uploaded here automatically publish to Firebase so anyone opening this link sees the latest CSAT, Trends, and Top Agents in real time.'
                        : 'Without signing in, uploads only save in this browser. Sign in with Google so everyone with this URL receives your uploaded files automatically.'}
                    </p>
                    {cloudSyncError && (
                      <p className="text-xs font-semibold text-[#9b2c2c] mt-1">{cloudSyncError}</p>
                    )}
                  </div>
                </div>

                {cloudUser ? (
                  <button
                    type="button"
                    disabled={isAuthBusy}
                    onClick={handleGoogleSignOut}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-white border border-[#d5deeb] text-[#495d77] hover:bg-[#f1f5fb] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isAuthBusy}
                    onClick={handleGoogleSignIn}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#204f9e] text-white hover:bg-[#173f83] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>{isAuthBusy ? 'Signing in…' : 'Sign in with Google'}</span>
                  </button>
                )}
              </div>

              {/* 3 Dedicated Upload Cards */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* 1. CSAT Detail Upload */}
                <div className="bg-[#f1f5fb] border border-[#d5deeb] rounded-xl p-4 flex flex-col justify-between gap-3">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-[0.07em] text-[#204f9e]">
                      1. CSAT Detail
                    </p>
                    <h3 className="text-base font-bold text-[#17243a] mt-1">
                      Voice CSAT &amp; FCR Raw CSV
                    </h3>
                    <p className="text-xs text-[#495d77] mt-1 leading-relaxed">
                      Updates Q1 Knowledge, Q2 Courtesy, Combined CSAT, FCR %, and Agent Resolution
                      across Agent Metrics and TL/SME Calculator.
                    </p>
                    <p className="text-xs text-[#17243a] mt-2.5 bg-white border border-[#d5deeb] rounded-lg px-2.5 py-1.5 truncate">
                      Active:{' '}
                      <span className="font-semibold">
                        {activeCsatFile ? activeCsatFile.fileName : DEFAULT_CSAT_FILE_NAME}
                      </span>
                    </p>
                  </div>

                  <div>
                    <input
                      ref={csatInputRef}
                      type="file"
                      accept=".csv,.tsv,.txt,.xlsx,.xls"
                      className="hidden"
                      onChange={e => {
                        if (e.target.files) {
                          void processUploadFiles(e.target.files, 'csat_detail', false);
                          e.target.value = '';
                        }
                      }}
                    />
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() => csatInputRef.current?.click()}
                      className="w-full px-3.5 py-2 text-sm font-semibold rounded-lg bg-[#204f9e] text-white hover:bg-[#173f83] transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {isUploading ? 'Uploading…' : 'Upload CSAT Detail CSV'}
                    </button>
                  </div>
                </div>

                {/* 2. Scorecard Upload */}
                <div className="bg-[#f1f5fb] border border-[#d5deeb] rounded-xl p-4 flex flex-col justify-between gap-3">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-[0.07em] text-[#204f9e]">
                      2. Scorecard
                    </p>
                    <h3 className="text-base font-bold text-[#17243a] mt-1">
                      MTD / Yesterday Scorecard
                    </h3>
                    <p className="text-xs text-[#495d77] mt-1 leading-relaxed">
                      Upload MTD or Yesterday scorecard CSV/Excel (Calls, AHT, P2P, Transfer %,
                      Take Rate, Sales, Leads).
                    </p>

                    <div className="mt-2.5">
                      <label
                        htmlFor="scorecard-period-select"
                        className="block text-[11px] font-bold uppercase tracking-[0.05em] text-[#495d77] mb-1"
                      >
                        Scorecard Type
                      </label>
                      <select
                        id="scorecard-period-select"
                        value={scorecardCategory}
                        onChange={e => setScorecardCategory(e.target.value as 'mtd' | 'yesterday')}
                        className="w-full rounded-lg border border-[#d5deeb] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#17243a]"
                      >
                        <option value="mtd">MTD Performance Scorecard</option>
                        <option value="yesterday">Yesterday&apos;s Performance Scorecard</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <input
                      ref={scorecardInputRef}
                      type="file"
                      accept=".csv,.tsv,.txt,.xlsx,.xls"
                      multiple
                      className="hidden"
                      onChange={e => {
                        if (e.target.files) {
                          void processUploadFiles(e.target.files, scorecardCategory, false);
                          e.target.value = '';
                        }
                      }}
                    />
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() => scorecardInputRef.current?.click()}
                      className="w-full px-3.5 py-2 text-sm font-semibold rounded-lg bg-[#204f9e] text-white hover:bg-[#173f83] transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {isUploading ? 'Uploading…' : 'Upload Scorecard CSV'}
                    </button>
                  </div>
                </div>

                {/* 3. Other Metrics Upload */}
                <div className="bg-[#f1f5fb] border border-[#d5deeb] rounded-xl p-4 flex flex-col justify-between gap-3">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-[0.07em] text-[#204f9e]">
                      3. Other Metrics
                    </p>
                    <h3 className="text-base font-bold text-[#17243a] mt-1">
                      Transfers, Categories &amp; Trends
                    </h3>
                    <p className="text-xs text-[#495d77] mt-1 leading-relaxed">
                      Upload Call Categories, Transfer Raw, Week-over-Week, or Day-on-Day CSV/Excel
                      files for inspection and vault storage.
                    </p>

                    <div className="mt-2.5">
                      <label
                        htmlFor="other-metrics-select"
                        className="block text-[11px] font-bold uppercase tracking-[0.05em] text-[#495d77] mb-1"
                      >
                        Metric Report Type
                      </label>
                      <select
                        id="other-metrics-select"
                        value={otherCategory}
                        onChange={e => setOtherCategory(e.target.value as LeaderCsvCategory)}
                        className="w-full rounded-lg border border-[#d5deeb] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#17243a]"
                      >
                        <option value="call_categories">Call Categories</option>
                        <option value="transfer_raw">Transfer Raw</option>
                        <option value="wow">WoW Performance</option>
                        <option value="dod">Day-on-Day Performance</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <input
                      ref={otherInputRef}
                      type="file"
                      accept=".csv,.tsv,.txt,.xlsx,.xls"
                      multiple
                      className="hidden"
                      onChange={e => {
                        if (e.target.files) {
                          void processUploadFiles(e.target.files, otherCategory, false);
                          e.target.value = '';
                        }
                      }}
                    />
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() => otherInputRef.current?.click()}
                      className="w-full px-3.5 py-2 text-sm font-semibold rounded-lg bg-white border border-[#204f9e] text-[#204f9e] hover:bg-[#e5effd] transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {isUploading ? 'Uploading…' : 'Upload Other Metrics CSV'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Quick Drag & Drop Zone */}
              <div
                onDragOver={e => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-xl px-5 py-4 text-center transition-colors ${
                  isDragging
                    ? 'border-[#204f9e] bg-[#ebf2fd]'
                    : 'border-[#c6d4e7] bg-white'
                }`}
              >
                <p className="text-sm font-semibold text-[#17243a]">
                  Or drag &amp; drop one or more CSV / Excel files here
                </p>
                <p className="text-xs text-[#495d77] mt-0.5">
                  Automatically detects CSAT Detail, Scorecard (MTD / Yesterday), Transfers, Call
                  Categories, WoW, and Day-on-Day files.{' '}
                  {cloudUser
                    ? 'Uploads publish automatically to everyone using this link.'
                    : 'Sign in with Google above to sync uploads across all devices.'}
                </p>
              </div>

              {/* Uploaded Files Library */}
              <section className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-[#17243a]">
                    Active &amp; Uploaded Metric Files ({uploadedFiles.length + 1})
                  </h3>
                  <span className="text-xs text-[#495d77]">
                    Cloud-shared files sync automatically to everyone with this link
                  </span>
                </div>

                <div className="overflow-x-auto border border-[#d5deeb] rounded-xl bg-white">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead>
                      <tr className="bg-[#f1f5fb] border-b border-[#d5deeb] text-xs font-bold uppercase tracking-[0.04em] text-[#495d77]">
                        <th className="py-2.5 px-3">File Name</th>
                        <th className="py-2.5 px-3">Category</th>
                        <th className="py-2.5 px-3">Visibility</th>
                        <th className="py-2.5 px-3 text-right">Rows</th>
                        <th className="py-2.5 px-3">Date</th>
                        <th className="py-2.5 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e5ecf5]">
                      {/* Built-in Dec 30 CSAT Detail CSV row */}
                      <tr className="bg-[#f9fbfe]">
                        <td className="py-2.5 px-3 font-semibold text-[#17243a]">
                          {DEFAULT_CSAT_FILE_NAME}
                          {!activeCsatFile && (
                            <span className="ml-2 text-xs font-semibold text-[#1b7f4b]">
                              (Active)
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-[#495d77]">CSAT Detail Raw</td>
                        <td className="py-2.5 px-3 text-xs text-[#495d77]">Built-in default</td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-[#17243a]">
                          {csatDataset?.sourceType === 'bundled'
                            ? csatDataset.rows.length.toLocaleString()
                            : '2,978'}
                        </td>
                        <td className="py-2.5 px-3 text-xs text-[#495d77] tabular-nums">
                          2026-12-30
                        </td>
                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={onGoToAgentMetrics}
                            className="text-xs font-semibold text-[#204f9e] hover:underline cursor-pointer bg-transparent border-0 p-0"
                          >
                            View in Agent Metrics
                          </button>
                        </td>
                      </tr>

                      {uploadedFiles.map(file => {
                        const isActiveSource =
                          file.id === activeCsatFile?.id || file.id === activeScorecardFile?.id;
                        const isCloud = file.storageScope === 'cloud';
                        return (
                          <tr
                            key={file.id}
                            className={
                              previewFileId === file.id ? 'bg-[#ebf2fd]' : 'hover:bg-[#f8fbff]'
                            }
                          >
                            <td className="py-2.5 px-3 font-semibold text-[#17243a]">
                              {file.fileName}
                              {isActiveSource && (
                                <span className="ml-2 text-xs font-semibold text-[#1b7f4b]">
                                  (Active)
                                </span>
                              )}
                              <span className="block text-xs font-normal text-[#64748b]">
                                {formatFileSize(file.fileSize)} · {file.headers.length} columns
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-[#495d77]">
                              {getCategoryLabel(file.category)}
                            </td>
                            <td className="py-2.5 px-3 text-xs">
                              {isCloud ? (
                                <span className="font-semibold text-[#137333]">
                                  Shared (Cloud)
                                  {file.uploadedByName && (
                                    <span className="block font-normal text-[#64748b]">
                                      by {file.uploadedByName}
                                    </span>
                                  )}
                                </span>
                              ) : (
                                <span className="text-[#64748b]">Local browser only</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-right tabular-nums text-[#17243a]">
                              {file.rowCount.toLocaleString()}
                            </td>
                            <td className="py-2.5 px-3 text-xs text-[#495d77] tabular-nums">
                              {file.reportDate}
                            </td>
                            <td className="py-2.5 px-3 text-right whitespace-nowrap space-x-3">
                              {!isCloud && cloudUser && (
                                <button
                                  type="button"
                                  disabled={syncingFileId === file.id}
                                  onClick={() => handlePublishLocalToCloud(file)}
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#137333] hover:underline cursor-pointer bg-transparent border-0 p-0 disabled:opacity-50"
                                >
                                  <UploadCloud className="w-3.5 h-3.5" />
                                  <span>
                                    {syncingFileId === file.id ? 'Syncing…' : 'Sync to Link'}
                                  </span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setPreviewFileId(prev => (prev === file.id ? null : file.id));
                                  setPreviewSearch('');
                                }}
                                className="text-xs font-semibold text-[#204f9e] hover:underline cursor-pointer bg-transparent border-0 p-0"
                              >
                                {previewFileId === file.id ? 'Hide Preview' : 'Preview'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteFile(file)}
                                className="text-xs font-semibold text-[#9b2c2c] hover:underline cursor-pointer bg-transparent border-0 p-0"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Selected Uploaded File Preview & KPI Averages */}
              {previewFile && previewParsed && (
                <section className="bg-[#f1f5fb] border border-[#d5deeb] rounded-xl p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-[#17243a]">
                        Preview: {previewFile.fileName}
                      </h3>
                      <p className="text-xs text-[#495d77]">
                        {getCategoryLabel(previewFile.category)} ·{' '}
                        {previewParsed.rows.length.toLocaleString()} rows ·{' '}
                        {previewParsed.headers.length} columns
                      </p>
                    </div>
                    <input
                      type="search"
                      value={previewSearch}
                      onChange={e => setPreviewSearch(e.target.value)}
                      placeholder="Filter rows…"
                      className="rounded-lg border border-[#d5deeb] bg-white px-3 py-1.5 text-sm text-[#17243a] w-56"
                    />
                  </div>

                  {previewParsed.matchedKpis.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                      {previewParsed.matchedKpis.map(kpi => (
                        <div
                          key={kpi.id}
                          className="bg-white border border-[#d5deeb] rounded-lg p-3"
                        >
                          <p className="text-[11px] font-bold uppercase tracking-[0.05em] text-[#495d77]">
                            {kpi.label}
                          </p>
                          <p className="text-lg font-extrabold text-[#17243a] mt-0.5 tabular-nums">
                            {kpi.formattedAvg}
                          </p>
                          <p className="text-[11px] text-[#64748b] truncate">
                            {kpi.matchedHeader} ({kpi.count} rows)
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="overflow-x-auto max-h-[380px] border border-[#d5deeb] rounded-lg bg-white">
                    <table className="w-full text-xs text-left border-collapse">
                      <thead className="sticky top-0 bg-[#eef2f7] border-b border-[#d5deeb]">
                        <tr>
                          {previewParsed.headers.slice(0, 14).map((h, i) => (
                            <th
                              key={`${h}-${i}`}
                              className="py-2 px-2.5 font-bold text-[#495d77] whitespace-nowrap"
                            >
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e5ecf5]">
                        {filteredPreviewRows.map((row, rIdx) => (
                          <tr key={rIdx} className="hover:bg-[#f8fbff]">
                            {previewParsed.headers.slice(0, 14).map((_, cIdx) => (
                              <td
                                key={cIdx}
                                className="py-1.5 px-2.5 text-[#17243a] whitespace-nowrap max-w-[220px] truncate"
                                title={row[cIdx] || ''}
                              >
                                {row[cIdx] || '—'}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}
            </div>
          )}

          {activeTab === 'hub' && (
            <BengalsPerformanceHubView
              uploadedFiles={uploadedFiles}
              mergedAgents={mergedAgents}
              csatDataset={csatDataset}
              onUploadReportFile={(files, cat) => processUploadFiles(files, cat, false)}
              onShowStatus={showStatus}
            />
          )}

          {activeTab === 'calculator' && (
            <div className="space-y-3">
              <div className="bg-[#f1f5fb] border border-[#d5deeb] rounded-xl px-4 py-3 text-sm text-[#495d77]">
                Live data sources:{' '}
                <strong className="text-[#17243a]">
                  {activeCsatFile ? activeCsatFile.fileName : DEFAULT_CSAT_FILE_NAME}
                </strong>
                {activeScorecardFile && (
                  <>
                    {' '}
                    + <strong className="text-[#17243a]">{activeScorecardFile.fileName}</strong>
                  </>
                )}
                . Upload newer CSVs in the Upload Metrics CSVs tab to refresh team averages
                automatically.
              </div>
              <div className="rounded-xl bg-slate-950 p-4 border border-[#d5deeb]">
                <TlSmeCalculator agents={mergedAgents} onShowToast={showStatus} />
              </div>
            </div>
          )}

          {activeTab === 'vault' && (
            <div className="rounded-xl bg-slate-950 p-4 border border-[#d5deeb]">
              <LeaderVaultView onShowToast={showStatus} />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
