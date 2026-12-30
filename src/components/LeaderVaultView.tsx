import React, { useState, useMemo, useRef } from 'react';
import {
  Lock,
  Unlock,
  Upload,
  FileSpreadsheet,
  Trash2,
  Download,
  Copy,
  Check,
  Search,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  ArrowUpDown,
  BarChart3,
  FolderOpen,
  Calendar,
  AlertCircle,
  Save,
  ChevronLeft,
  ChevronRight,
  FileUp,
  TrendingUp,
  SlidersHorizontal,
  Camera,
  ImageDown,
  X,
  Users,
  Filter
} from 'lucide-react';
import { LeaderCsvCategory, LeaderCsvFileRecord } from '../types';
import {
  LEADER_CSV_CATEGORIES,
  verifyLeaderCode,
  updateLeaderCode,
  getAllLeaderCsvFiles,
  saveLeaderCsvFile,
  deleteLeaderCsvFile,
  parseRawCsvText,
  parseNumericValue,
  summarizeCsvColumns,
  computeCoreKpiAverages,
  buildFocusedCoreColumns,
  buildQualityScorecardColumns,
  DEFAULT_TABLE_SCORECARD_TARGETS,
  evaluateTableCellStatus,
  isSummaryOrTotalRow,
  TableScorecardTargets,
  formatDurationCompact,
  formatBytes
} from '../utils/leaderVaultStorage';
import {
  isExcelFilename,
  isSupportedReportFile,
  parseUploadedSpreadsheetFile
} from '../utils/excelImport';
import { renderLeaderTableToPngBlob } from '../utils/leaderTableImage';
import { CsatFcrForecastPanel } from './CsatFcrForecastPanel';
import { LeaderAgentScorecardPanel } from './LeaderAgentScorecardPanel';
import { classifyFcrResponse, detectCsatDetailColumns } from '../utils/csatDetailForecast';
import {
  analyzeSupervisorFilter,
  isAgentColumnHeader,
  isDeamRosterAgent,
  isRtupasSupervisor,
  normalizeSupervisorKey,
  resolveCanonicalAgentName
} from '../utils/agentDirectory';

interface Props {
  onShowToast: (msg: string) => void;
}

export const LeaderVaultView: React.FC<Props> = ({ onShowToast }) => {
  // Authentication gate state
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  // Stored CSV files state (loaded only after unlock)
  const [files, setFiles] = useState<LeaderCsvFileRecord[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<'all' | LeaderCsvCategory>('all');
  const [fileSearch, setFileSearch] = useState('');

  // Upload state
  const [uploadCategory, setUploadCategory] = useState<LeaderCsvCategory>('yesterday');
  const [uploadReportDate, setUploadReportDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [uploadNotes, setUploadNotes] = useState('');
  const [splitExcelSheets, setSplitExcelSheets] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  // Passcode management UI
  const [showChangeCodePanel, setShowChangeCodePanel] = useState(false);
  const [newCodeInput, setNewCodeInput] = useState('');
  const [confirmCodeInput, setConfirmCodeInput] = useState('');
  const [codeUpdateError, setCodeUpdateError] = useState<string | null>(null);

  // Selected file metadata edit state
  const [editingMetaId, setEditingMetaId] = useState<string | null>(null);
  const [draftCategory, setDraftCategory] = useState<LeaderCsvCategory>('yesterday');
  const [draftDate, setDraftDate] = useState('');
  const [draftNotes, setDraftNotes] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Data table inspector state
  const [rowSearch, setRowSearch] = useState('');
  const [sortColIdx, setSortColIdx] = useState<number | null>(null);
  const [sortAsc, setSortAsc] = useState(true);
  const [pageSize, setPageSize] = useState<number>(50);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [copiedTable, setCopiedTable] = useState(false);
  const [copiedKpis, setCopiedKpis] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(true);
  const [excludeTotalRows, setExcludeTotalRows] = useState(true);
  const [showAll14Slots, setShowAll14Slots] = useState(true);
  const [showAllNumericCols, setShowAllNumericCols] = useState(false);
  const [tableColumnMode, setTableColumnMode] = useState<'all' | 'core' | 'scorecard'>('all');
  const [tableVisualTheme, setTableVisualTheme] = useState<'scorecard' | 'dark'>('scorecard');
  const [scorecardTargets, setScorecardTargets] = useState<TableScorecardTargets>(DEFAULT_TABLE_SCORECARD_TARGETS);
  const [normalizeAgentNames, setNormalizeAgentNames] = useState(true);
  const [supervisorSelection, setSupervisorSelection] = useState<string>('auto');
  const [showAgentScorecard, setShowAgentScorecard] = useState(true);
  const [copiedImage, setCopiedImage] = useState(false);
  const [isRenderingImage, setIsRenderingImage] = useState(false);
  const [shareImageModal, setShareImageModal] = useState<{
    dataUrl: string;
    fileName: string;
    blob: Blob;
    renderedRows: number;
    totalRows: number;
    clipboardBlocked: boolean;
  } | null>(null);

  const loadFilesFromVault = async () => {
    setIsLoadingFiles(true);
    try {
      const loaded = await getAllLeaderCsvFiles();
      setFiles(loaded);
      if (loaded.length > 0) {
        setSelectedFileId(prev => (prev && loaded.some(f => f.id === prev) ? prev : loaded[0].id));
      } else {
        setSelectedFileId(null);
      }
    } catch (err) {
      onShowToast('Could not read Leader Vault storage: ' + String(err));
    } finally {
      setIsLoadingFiles(false);
    }
  };

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!passcodeInput.trim()) {
      setAuthError('Please enter your leader access code.');
      return;
    }
    setIsVerifying(true);
    try {
      const ok = await verifyLeaderCode(passcodeInput);
      if (!ok) {
        setAuthError('Incorrect leader access code.');
        return;
      }
      setIsUnlocked(true);
      setPasscodeInput('');
      setShowPasscode(false);
      await loadFilesFromVault();
      onShowToast('Leader Vault unlocked.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleLockVault = () => {
    setIsUnlocked(false);
    setFiles([]);
    setSelectedFileId(null);
    setPasscodeInput('');
    setAuthError(null);
    setShowChangeCodePanel(false);
    setRowSearch('');
    setSortColIdx(null);
    onShowToast('Leader Vault locked.');
  };

  const handleChangeCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCodeUpdateError(null);
    if (newCodeInput.trim().length < 4) {
      setCodeUpdateError('New code must be at least 4 characters.');
      return;
    }
    if (newCodeInput.trim() !== confirmCodeInput.trim()) {
      setCodeUpdateError('Access codes do not match.');
      return;
    }
    try {
      await updateLeaderCode(newCodeInput);
      setNewCodeInput('');
      setConfirmCodeInput('');
      setShowChangeCodePanel(false);
      onShowToast('Leader access code updated securely.');
    } catch (err) {
      setCodeUpdateError(String(err));
    }
  };

  const processUploadedFiles = async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList).filter(f => isSupportedReportFile(f));

    if (incoming.length === 0) {
      onShowToast('Please select valid Excel (.xlsx, .xls, .xlsm, .xlsb, .ods) or .csv / .tsv report files.');
      return;
    }

    setIsUploading(true);
    try {
      const newRecords: LeaderCsvFileRecord[] = [];
      for (const file of incoming) {
        const sheets = await parseUploadedSpreadsheetFile(file, uploadCategory, {
          autoDetectCategory: incoming.length > 1,
          splitMultiSheet: splitExcelSheets
        });
        for (const sheet of sheets) {
          const record: LeaderCsvFileRecord = {
            id: `csv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
            fileName: sheet.displayName,
            category: sheet.category,
            reportDate: uploadReportDate || new Date().toISOString().slice(0, 10),
            notes: uploadNotes.trim(),
            fileSize: sheet.fileSize,
            uploadedAt: new Date().toISOString(),
            headers: sheet.headers,
            rowCount: sheet.rowCount,
            delimiter: sheet.delimiter,
            rawContent: sheet.rawContent
          };

          await saveLeaderCsvFile(record);
          newRecords.push(record);
        }
      }

      await loadFilesFromVault();
      if (newRecords.length > 0) {
        if (categoryFilter !== 'all' && categoryFilter !== newRecords[0].category) {
          setCategoryFilter(newRecords[0].category);
        }
        setSelectedFileId(newRecords[0].id);
        setSupervisorSelection('auto');
        setRowSearch('');
        setSortColIdx(null);
        setCurrentPage(1);
      }
      setUploadNotes('');
      onShowToast(`Uploaded ${newRecords.length} report${newRecords.length > 1 ? 's' : ''} to Leader Vault.`);
    } catch (err) {
      onShowToast('Upload failed: ' + String(err));
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteFile = async (id: string) => {
    try {
      await deleteLeaderCsvFile(id);
      setConfirmDeleteId(null);
      await loadFilesFromVault();
      onShowToast('Removed raw CSV file from Leader Vault.');
    } catch (err) {
      onShowToast('Delete failed: ' + String(err));
    }
  };

  const handleStartEditMeta = (file: LeaderCsvFileRecord) => {
    setEditingMetaId(file.id);
    setDraftCategory(file.category);
    setDraftDate(file.reportDate);
    setDraftNotes(file.notes);
  };

  const handleSaveMeta = async (file: LeaderCsvFileRecord) => {
    const updated: LeaderCsvFileRecord = {
      ...file,
      category: draftCategory,
      reportDate: draftDate,
      notes: draftNotes.trim()
    };
    await saveLeaderCsvFile(updated);
    setEditingMetaId(null);
    await loadFilesFromVault();
    onShowToast('Updated file metadata & leader notes.');
  };

  const handleDownloadRawCsv = (file: LeaderCsvFileRecord) => {
    const blob = new Blob([file.rawContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = isExcelFilename(file.fileName)
      ? file.fileName.replace(/\.(xlsx|xls|xlsm|xlsb|ods)$/i, '.csv')
      : file.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportVaultBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      version: 1,
      files
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Leader_Vault_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onShowToast(`Exported ${files.length} raw CSV file(s) to JSON backup.`);
  };

  const handleImportVaultBackup = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const list = Array.isArray(parsed?.files) ? parsed.files : [];
      if (list.length === 0) {
        onShowToast('No CSV records found in backup file.');
        return;
      }
      for (const item of list) {
        if (item?.id && item?.fileName && typeof item?.rawContent === 'string') {
          await saveLeaderCsvFile(item as LeaderCsvFileRecord);
        }
      }
      await loadFilesFromVault();
      onShowToast(`Restored ${list.length} file(s) into Leader Vault.`);
    } catch (err) {
      onShowToast('Invalid backup file: ' + String(err));
    }
  };

  const filteredFiles = useMemo(() => {
    const q = fileSearch.toLowerCase().trim();
    return files.filter(f => {
      if (categoryFilter !== 'all' && f.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        f.fileName.toLowerCase().includes(q) ||
        f.notes.toLowerCase().includes(q) ||
        f.reportDate.toLowerCase().includes(q)
      );
    });
  }, [files, categoryFilter, fileSearch]);

  const selectedFile = useMemo(() => {
    return files.find(f => f.id === selectedFileId) || null;
  }, [files, selectedFileId]);

  const parsedSelected = useMemo(() => {
    if (!selectedFile) return null;
    return parseRawCsvText(selectedFile.rawContent);
  }, [selectedFile]);

  const agentColIndices = useMemo(() => {
    if (!parsedSelected) return [];
    const indices: number[] = [];
    parsedSelected.headers.forEach((h, idx) => {
      if (isAgentColumnHeader(h)) indices.push(idx);
    });
    return indices;
  }, [parsedSelected]);

  const resolvedRows = useMemo(() => {
    if (!parsedSelected) return [];
    if (!normalizeAgentNames || agentColIndices.length === 0) {
      return parsedSelected.rows;
    }
    return parsedSelected.rows.map(row => {
      let changed = false;
      const copy = [...row];
      for (const idx of agentColIndices) {
        const rawVal = copy[idx] ?? '';
        const resolved = resolveCanonicalAgentName(rawVal);
        if (resolved !== rawVal) {
          copy[idx] = resolved;
          changed = true;
        }
      }
      return changed ? copy : row;
    });
  }, [parsedSelected, normalizeAgentNames, agentColIndices]);

  const supervisorInfo = useMemo(() => {
    if (!parsedSelected) {
      return {
        supervisorColIdx: null as number | null,
        options: [],
        hasRtupas: false,
        defaultFilterKey: 'all'
      };
    }
    return analyzeSupervisorFilter(parsedSelected.headers, parsedSelected.rows);
  }, [parsedSelected]);

  // Also detect if file lacks a "Reports To" column but mixes floor agents with the 9 DEAM/rtupas roster agents
  const rosterFallbackStats = useMemo(() => {
    if (!parsedSelected || supervisorInfo.supervisorColIdx !== null || agentColIndices.length === 0) {
      return { canFilterRoster: false, deamRowCount: 0, totalAgentRows: 0 };
    }
    const colIdx = agentColIndices[0];
    let deamRowCount = 0;
    let totalAgentRows = 0;
    for (const r of parsedSelected.rows) {
      const val = (r[colIdx] ?? '').trim();
      if (!val || val.toLowerCase().includes('total')) continue;
      totalAgentRows++;
      if (isDeamRosterAgent(val)) deamRowCount++;
    }
    return {
      canFilterRoster: deamRowCount > 0 && deamRowCount < totalAgentRows,
      deamRowCount,
      totalAgentRows
    };
  }, [parsedSelected, supervisorInfo.supervisorColIdx, agentColIndices]);

  const effectiveSupervisorKey = useMemo(() => {
    if (supervisorSelection === 'auto') {
      if (supervisorInfo.supervisorColIdx !== null) {
        return supervisorInfo.defaultFilterKey; // '__rtupas__' if present, else 'all'
      }
      if (rosterFallbackStats.canFilterRoster) {
        return '__deam_roster__';
      }
      return 'all';
    }
    return supervisorSelection;
  }, [supervisorSelection, supervisorInfo, rosterFallbackStats.canFilterRoster]);

  const supervisorDisplayLabel = useMemo(() => {
    if (effectiveSupervisorKey === 'all') return 'All Supervisors';
    if (effectiveSupervisorKey === '__deam_roster__') return 'rtupas Team Roster (DEAM 9 Agents)';
    if (effectiveSupervisorKey === '__rtupas__') {
      const opt = supervisorInfo.options.find(o => o.key === '__rtupas__');
      return opt ? opt.label : 'rtupas (Rinalyn Tupas)';
    }
    const opt = supervisorInfo.options.find(o => o.key === effectiveSupervisorKey);
    return opt ? opt.label : effectiveSupervisorKey;
  }, [effectiveSupervisorKey, supervisorInfo.options]);

  const supervisorScopedRows = useMemo(() => {
    if (effectiveSupervisorKey === 'all') return resolvedRows;

    if (supervisorInfo.supervisorColIdx !== null) {
      const colIdx = supervisorInfo.supervisorColIdx;
      return resolvedRows.filter(row => {
        const val = (row[colIdx] ?? '').trim();
        if (!val) return false;
        if (effectiveSupervisorKey === '__rtupas__') {
          return isRtupasSupervisor(val);
        }
        return normalizeSupervisorKey(val) === effectiveSupervisorKey;
      });
    }

    if (effectiveSupervisorKey === '__deam_roster__' && agentColIndices.length > 0) {
      const aCol = agentColIndices[0];
      return resolvedRows.filter(row => isDeamRosterAgent(row[aCol] ?? ''));
    }

    return resolvedRows;
  }, [resolvedRows, effectiveSupervisorKey, supervisorInfo.supervisorColIdx, agentColIndices]);

  const isCsatDetailFile = useMemo(() => {
    if (!selectedFile || !parsedSelected) return false;
    if (selectedFile.category === 'csat_detail') return true;
    // Only auto-open CSAT/FCR forecast panel on non-CSAT categories if genuine Q1-Q4 FCR survey responses appear across multiple rows
    const cols = detectCsatDetailColumns(parsedSelected.headers, supervisorScopedRows);
    if (cols.fcrCol !== null) {
      let hits = 0;
      const buckets = new Set<string>();
      for (const r of supervisorScopedRows.slice(0, 60)) {
        const b = classifyFcrResponse(r[cols.fcrCol!] ?? '');
        if (b) {
          hits++;
          buckets.add(b);
        }
      }
      return hits >= 3 && (buckets.size >= 2 || cols.csatCol !== null);
    }
    return false;
  }, [selectedFile, parsedSelected, supervisorScopedRows]);

  const filteredAndSortedRows = useMemo(() => {
    if (!parsedSelected) return [];
    const q = rowSearch.toLowerCase().trim();
    let rows = supervisorScopedRows;
    if (q) {
      rows = rows.filter(r => r.some(cell => cell.toLowerCase().includes(q)));
    }
    if (sortColIdx !== null) {
      const idx = sortColIdx;
      rows = [...rows].sort((a, b) => {
        const valA = a[idx] ?? '';
        const valB = b[idx] ?? '';
        const numA = parseNumericValue(valA);
        const numB = parseNumericValue(valB);
        if (numA !== null && numB !== null) {
          return sortAsc ? numA - numB : numB - numA;
        }
        return sortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
      });
    }
    return rows;
  }, [parsedSelected, supervisorScopedRows, rowSearch, sortColIdx, sortAsc]);

  const columnSummaries = useMemo(() => {
    if (!parsedSelected || parsedSelected.headers.length === 0) return [];
    return summarizeCsvColumns(parsedSelected.headers, filteredAndSortedRows, excludeTotalRows);
  }, [parsedSelected, filteredAndSortedRows, excludeTotalRows]);

  const coreKpiSummary = useMemo(() => {
    if (!parsedSelected || parsedSelected.headers.length === 0) {
      return { results: [], matchedCount: 0, dataRowCount: 0, excludedTotalRowCount: 0 };
    }
    return computeCoreKpiAverages(parsedSelected.headers, filteredAndSortedRows, excludeTotalRows);
  }, [parsedSelected, filteredAndSortedRows, excludeTotalRows]);

  const columnSummaryMap = useMemo(() => {
    const map = new Map<number, (typeof columnSummaries)[number]>();
    for (const s of columnSummaries) {
      map.set(s.colIndex, s);
    }
    return map;
  }, [columnSummaries]);

  const focusedColumns = useMemo(() => {
    if (!parsedSelected || parsedSelected.headers.length === 0) return [];
    return buildFocusedCoreColumns(parsedSelected.headers);
  }, [parsedSelected]);

  const qualityScorecardColumns = useMemo(() => {
    if (!parsedSelected || parsedSelected.headers.length === 0) return [];
    return buildQualityScorecardColumns(parsedSelected.headers);
  }, [parsedSelected]);

  const canUseFocusedMode = useMemo(() => {
    return focusedColumns.some(c => c.role === 'kpi');
  }, [focusedColumns]);

  const canUseQualityScorecardCols = useMemo(() => {
    return qualityScorecardColumns.filter(c => c.role === 'kpi').length >= 3;
  }, [qualityScorecardColumns]);

  const visibleColumns = useMemo(() => {
    if (!parsedSelected) return [];
    if (tableColumnMode === 'scorecard' && canUseQualityScorecardCols) {
      return qualityScorecardColumns;
    }
    if (tableColumnMode === 'core' && canUseFocusedMode) {
      return focusedColumns;
    }
    return parsedSelected.headers.map((h, idx) => ({
      colIndex: idx,
      header: h,
      displayLabel: h,
      role: isAgentColumnHeader(h) ? ('agent' as const) : ('kpi' as const)
    }));
  }, [
    parsedSelected,
    tableColumnMode,
    canUseFocusedMode,
    focusedColumns,
    canUseQualityScorecardCols,
    qualityScorecardColumns
  ]);

  const detectedDateRangeLabel = useMemo(() => {
    if (!parsedSelected) return '';
    const dateCol = focusedColumns.find(c => c.role === 'date');
    if (!dateCol) return '';
    for (const r of supervisorScopedRows) {
      if (isSummaryOrTotalRow(r)) continue;
      const val = (r[dateCol.colIndex] ?? '').trim();
      if (val && val.toLowerCase() !== 'total') return val;
    }
    return '';
  }, [parsedSelected, focusedColumns, supervisorScopedRows]);

  const scorecardSplitRows = useMemo(() => {
    const body: string[][] = [];
    let totalRow: string[] | null = null;
    for (const r of filteredAndSortedRows) {
      if (isSummaryOrTotalRow(r)) {
        if (!totalRow) totalRow = r;
      } else {
        body.push(r);
      }
    }
    return { body, totalRow };
  }, [filteredAndSortedRows]);

  const activeTableRows = tableVisualTheme === 'scorecard' ? scorecardSplitRows.body : filteredAndSortedRows;

  const totalPages = Math.max(1, Math.ceil(activeTableRows.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return activeTableRows.slice(start, start + pageSize);
  }, [activeTableRows, safePage, pageSize]);

  const totalVaultBytes = useMemo(() => files.reduce((acc, f) => acc + (f.fileSize || 0), 0), [files]);

  const handleCopyFilteredTsv = () => {
    if (!parsedSelected || visibleColumns.length === 0) return;
    const headerLine = visibleColumns.map(c => c.displayLabel).join('\t');
    const rowLines = filteredAndSortedRows.map(r => visibleColumns.map(c => r[c.colIndex] ?? '').join('\t'));
    const tsv = [headerLine, ...rowLines].join('\n');
    if (navigator.clipboard) {
      navigator.clipboard.writeText(tsv).then(() => {
        setCopiedTable(true);
        setTimeout(() => setCopiedTable(false), 2000);
        const modeLabel =
          tableColumnMode === 'scorecard' && canUseQualityScorecardCols
            ? 'Scorecard view'
            : tableColumnMode === 'core' && canUseFocusedMode
            ? 'Core KPIs view'
            : 'All columns';
        onShowToast(`Copied ${filteredAndSortedRows.length} rows (${modeLabel}) to clipboard (Excel TSV).`);
      });
    }
  };

  const handleCopyKpiAverages = () => {
    if (coreKpiSummary.results.length === 0) return;
    const headerLine = ['KPI Metric', 'Matched CSV Column', 'Average', 'Sum / Total', 'Min', 'Max', 'Rows Averaged'].join('\t');
    const lines = coreKpiSummary.results.map(k =>
      [
        k.label,
        k.matchedHeader || 'Not in CSV',
        k.formattedAvg,
        k.formattedSum,
        k.formattedMin,
        k.formattedMax,
        String(k.count)
      ].join('\t')
    );
    const tsv = [headerLine, ...lines].join('\n');
    if (navigator.clipboard) {
      navigator.clipboard.writeText(tsv).then(() => {
        setCopiedKpis(true);
        setTimeout(() => setCopiedKpis(false), 2000);
        onShowToast('Copied 14 KPI averages to clipboard (Excel TSV).');
      });
    }
  };

  const buildTablePngExport = async () => {
    if (!selectedFile || !parsedSelected || visibleColumns.length === 0) return null;
    const catMeta = LEADER_CSV_CATEGORIES.find(c => c.id === selectedFile.category);
    const avgRow: Record<number, string> = {};
    for (const col of visibleColumns) {
      const summary = columnSummaryMap.get(col.colIndex);
      const coreKpi = coreKpiSummary.results.find(k => k.matchedColIndex === col.colIndex);
      const isVolumeCountCol =
        col.displayLabel.toLowerCase().includes('answered') &&
        !col.displayLabel.toLowerCase().includes('aht') &&
        !col.displayLabel.toLowerCase().includes('take rate');

      if (isVolumeCountCol && summary && summary.kind === 'numeric' && summary.sum !== undefined) {
        avgRow[col.colIndex] = Math.round(summary.sum).toLocaleString('en-US');
      } else if (coreKpi && coreKpi.count > 0) {
        avgRow[col.colIndex] = coreKpi.formattedAvg;
      } else if (summary && summary.kind === 'numeric' && summary.avg !== undefined) {
        if (summary.isDuration) {
          avgRow[col.colIndex] = `${summary.avg.toLocaleString('en-US', { maximumFractionDigits: 1 })}s`;
        } else if (summary.isCurrency) {
          avgRow[col.colIndex] = `$${summary.avg.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        } else if (summary.isPercent) {
          avgRow[col.colIndex] = `${summary.avg.toFixed(2)}%`;
        } else {
          avgRow[col.colIndex] = summary.avg.toLocaleString('en-US', { maximumFractionDigits: 2 });
        }
      } else {
        avgRow[col.colIndex] = '—';
      }
    }

    const modeLabel =
      tableColumnMode === 'scorecard' && canUseQualityScorecardCols
        ? 'Executive Scorecard View'
        : tableColumnMode === 'core' && canUseFocusedMode
        ? 'Agent + Date + Core KPIs View'
        : `All ${visibleColumns.length} Columns`;
    const baseName = selectedFile.fileName.replace(/\.[^.]+$/, '');
    const periodLabel = detectedDateRangeLabel || selectedFile.reportDate;
    const scorecardTitle =
      selectedFile.category === 'mtd'
        ? `Month-to-Date Performance — ${periodLabel}`
        : `${catMeta?.label || 'Performance Report'} — ${periodLabel}`;

    const result = await renderLeaderTableToPngBlob({
      title: tableVisualTheme === 'scorecard' ? scorecardTitle : `${catMeta?.label || 'Performance Report'} — ${baseName}`,
      subtitle:
        tableVisualTheme === 'scorecard'
          ? `As of: ${new Date().toLocaleString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })}  •  Reports To: ${supervisorDisplayLabel}`
          : `Report Date: ${selectedFile.reportDate}  •  ${filteredAndSortedRows.length} row${filteredAndSortedRows.length === 1 ? '' : 's'}  •  ${modeLabel}`,
      badgeText: catMeta?.shortLabel ? `${catMeta.shortLabel} Scorecard` : 'Team Scorecard',
      columns: visibleColumns,
      rows: filteredAndSortedRows,
      avgRow,
      theme: tableVisualTheme,
      targets: scorecardTargets,
      totalFooterLabel: 'Total'
    });

    return {
      ...result,
      downloadName: `${baseName}_Scorecard_${selectedFile.reportDate}.png`
    };
  };

  const handleCopyTableAsImage = async () => {
    if (isRenderingImage) return;
    setIsRenderingImage(true);
    try {
      const rendered = await buildTablePngExport();
      if (!rendered) return;

      let copiedToClipboard = false;
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        try {
          await navigator.clipboard.write([
            new ClipboardItem({ 'image/png': rendered.blob })
          ]);
          copiedToClipboard = true;
        } catch {
          copiedToClipboard = false;
        }
      }

      if (copiedToClipboard) {
        setCopiedImage(true);
        setTimeout(() => setCopiedImage(false), 2500);
        onShowToast('Scorecard image copied to clipboard! Paste (Ctrl+V) in Slack, Teams, or Chat to share with agents.');
      } else {
        setShareImageModal({
          dataUrl: rendered.dataUrl,
          fileName: rendered.downloadName,
          blob: rendered.blob,
          renderedRows: rendered.renderedRows,
          totalRows: rendered.totalRows,
          clipboardBlocked: true
        });
        onShowToast('Image ready! Right-click to copy or click Download PNG to share with agents.');
      }
    } catch (err) {
      onShowToast('Could not render table image: ' + String(err));
    } finally {
      setIsRenderingImage(false);
    }
  };

  const handleSaveTableAsPng = async () => {
    if (isRenderingImage) return;
    setIsRenderingImage(true);
    try {
      const rendered = await buildTablePngExport();
      if (!rendered) return;
      const url = URL.createObjectURL(rendered.blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = rendered.downloadName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      onShowToast(`Saved ${rendered.downloadName} (${rendered.renderedRows} rows, full unclipped columns).`);
    } catch (err) {
      onShowToast('Could not save PNG image: ' + String(err));
    } finally {
      setIsRenderingImage(false);
    }
  };

  // LOCKED VIEW
  if (!isUnlocked) {
    return (
      <div className="max-w-lg mx-auto my-8">
        <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-slate-900 via-indigo-950/60 to-slate-900 px-6 py-5 border-b border-slate-700/80 flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-300 shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-wide">Leader Raw Performance Vault</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Restricted access for Team Lead raw CSV uploads &amp; historical trend files
              </p>
            </div>
          </div>

          <form onSubmit={handleUnlockSubmit} className="p-6 space-y-5">
            <div className="bg-slate-900/70 border border-slate-700/70 rounded-xl p-3.5 text-xs text-slate-300 space-y-2">
              <div className="font-semibold text-slate-200 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Protected Report Categories</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-400">
                {LEADER_CSV_CATEGORIES.map(cat => (
                  <div key={cat.id} className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-500"></span>
                    <span>{cat.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="leader-vault-code-input" className="block text-xs font-semibold text-slate-200">
                Leader Access Code
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="leader-vault-code-input"
                  type={showPasscode ? 'text' : 'password'}
                  value={passcodeInput}
                  onChange={e => {
                    setPasscodeInput(e.target.value);
                    if (authError) setAuthError(null);
                  }}
                  placeholder="Enter leader access code..."
                  autoComplete="off"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-hidden focus:ring-2 focus:ring-amber-500/60 focus:border-amber-400 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode(prev => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                  title={showPasscode ? 'Hide code' : 'Show code'}
                >
                  {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {authError && (
                <div className="flex items-center gap-1.5 text-xs text-rose-400 font-medium pt-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isVerifying}
              className="w-full py-2.5 px-4 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 disabled:opacity-60 text-slate-950 font-bold text-sm rounded-xl shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <Unlock className="w-4 h-4" />
              <span>{isVerifying ? 'Verifying...' : 'Unlock Leader Vault'}</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  // UNLOCKED WORKBENCH
  const allNumericSummaries = columnSummaries.filter(c => c.kind === 'numeric');
  const numericSummaries = showAllNumericCols ? allNumericSummaries : allNumericSummaries.slice(0, 12);
  const categoricalSummaries = columnSummaries
    .filter(c => c.kind === 'categorical' && c.topValues && c.topValues.length > 0 && c.topValues.length <= 6)
    .slice(0, 3);

  return (
    <div className="space-y-5">
      {/* Top Security & Vault Controls Banner */}
      <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white">Leader Raw CSV Vault</h2>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Unlocked
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {files.length} stored raw report{files.length === 1 ? '' : 's'} &bull; {formatBytes(totalVaultBytes)} saved locally in browser vault
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => {
              setShowChangeCodePanel(prev => !prev);
              setCodeUpdateError(null);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-700 text-slate-200 border border-slate-600 font-semibold transition-colors cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5 text-amber-400" />
            <span>Change Code</span>
          </button>

          <button
            type="button"
            onClick={handleExportVaultBackup}
            disabled={files.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-700 disabled:opacity-40 text-slate-200 border border-slate-600 font-semibold transition-colors cursor-pointer"
            title="Download a JSON backup of all uploaded raw CSV files"
          >
            <Download className="w-3.5 h-3.5 text-sky-400" />
            <span>Backup Vault</span>
          </button>

          <button
            type="button"
            onClick={() => backupInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-700 text-slate-200 border border-slate-600 font-semibold transition-colors cursor-pointer"
            title="Restore raw CSV files from a Leader Vault JSON backup"
          >
            <FileUp className="w-3.5 h-3.5 text-emerald-400" />
            <span>Restore Backup</span>
          </button>
          <input
            ref={backupInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={e => {
              const f = e.target.files?.[0];
              if (f) handleImportVaultBackup(f);
              e.target.value = '';
            }}
          />

          <button
            type="button"
            onClick={handleLockVault}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/40 font-bold transition-colors cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Lock Vault</span>
          </button>
        </div>
      </div>

      {/* Inline Change Passcode Panel */}
      {showChangeCodePanel && (
        <form
          onSubmit={handleChangeCodeSubmit}
          className="bg-slate-900/90 border border-amber-500/40 rounded-xl p-4 flex flex-wrap items-end gap-3 text-xs"
        >
          <div className="space-y-1 flex-1 min-w-[180px]">
            <label className="text-slate-300 font-semibold block">New Leader Access Code</label>
            <input
              type="password"
              value={newCodeInput}
              onChange={e => setNewCodeInput(e.target.value)}
              placeholder="Min 4 characters..."
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
            />
          </div>
          <div className="space-y-1 flex-1 min-w-[180px]">
            <label className="text-slate-300 font-semibold block">Confirm New Code</label>
            <input
              type="password"
              value={confirmCodeInput}
              onChange={e => setConfirmCodeInput(e.target.value)}
              placeholder="Re-enter code..."
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono focus:outline-hidden focus:ring-2 focus:ring-amber-500/50"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg transition-colors cursor-pointer"
          >
            Save New Code
          </button>
          <button
            type="button"
            onClick={() => setShowChangeCodePanel(false)}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Cancel
          </button>
          {codeUpdateError && (
            <div className="w-full text-rose-400 font-medium">{codeUpdateError}</div>
          )}
        </form>
      )}

      {/* 7 Report Category Filter Cards + All Files */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
            categoryFilter === 'all'
              ? 'border-amber-400/70 bg-amber-500/15 text-white shadow-sm'
              : 'border-slate-700/70 bg-slate-800/60 text-slate-300 hover:bg-slate-800'
          }`}
        >
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">All Files</div>
          <div className="text-xl font-extrabold font-mono mt-1">{files.length}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">All categories</div>
        </button>

        {LEADER_CSV_CATEGORIES.map(cat => {
          const count = files.filter(f => f.category === cat.id).length;
          const active = categoryFilter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategoryFilter(cat.id);
                setUploadCategory(cat.id);
              }}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                active
                  ? `${cat.accentClass} shadow-sm ring-1 ring-white/20`
                  : 'border-slate-700/70 bg-slate-800/60 text-slate-300 hover:bg-slate-800'
              }`}
              title={cat.description}
            >
              <div className="text-[11px] font-bold truncate">{cat.shortLabel}</div>
              <div className="text-xl font-extrabold font-mono mt-1">{count}</div>
              <div className="text-[10px] text-slate-400 truncate mt-0.5">{cat.label}</div>
            </button>
          );
        })}
      </div>

      {/* Upload Raw CSV Bar + Dropzone */}
      <div className="bg-slate-800/70 border border-slate-700/80 rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
          <div className="md:col-span-4 space-y-1">
            <label className="text-slate-300 font-semibold block">Report Category</label>
            <select
              value={uploadCategory}
              onChange={e => setUploadCategory(e.target.value as LeaderCsvCategory)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/60"
            >
              {LEADER_CSV_CATEGORIES.map(cat => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 space-y-1">
            <label className="text-slate-300 font-semibold block">Report Date / Period</label>
            <input
              type="date"
              value={uploadReportDate}
              onChange={e => setUploadReportDate(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono focus:outline-hidden focus:ring-2 focus:ring-indigo-500/60"
            />
          </div>

          <div className="md:col-span-5 space-y-1">
            <label className="text-slate-300 font-semibold block">Leader Notes (Optional)</label>
            <input
              type="text"
              value={uploadNotes}
              onChange={e => setUploadNotes(e.target.value)}
              placeholder="e.g., Yesterday raw export, Week 3 vs Week 2 comparison, Transfer audit..."
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white placeholder-slate-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/60"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 px-0.5">
          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={splitExcelSheets}
              onChange={e => setSplitExcelSheets(e.target.checked)}
              className="rounded border-slate-600 bg-slate-900 text-indigo-500 focus:ring-indigo-500"
            />
            <span>
              Split multi-sheet Excel tabs into separate files{' '}
              <span className="text-slate-500">(off = 1 workbook imports 1 primary report)</span>
            </span>
          </label>
          <span className="text-slate-500">
            Single-file uploads always keep the selected <strong className="text-slate-300">Report Category</strong> above.
          </span>
        </div>

        <div
          onDragOver={e => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={e => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files?.length) {
              processUploadedFiles(e.dataTransfer.files);
            }
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${
            isDragging
              ? 'border-amber-400 bg-amber-500/10'
              : 'border-slate-600 hover:border-indigo-400/70 bg-slate-900/50 hover:bg-slate-900/80'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.tsv,.txt,.xlsx,.xls,.xlsm,.xlsb,.ods,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
            multiple
            className="hidden"
            onChange={e => {
              if (e.target.files?.length) {
                processUploadedFiles(e.target.files);
              }
              e.target.value = '';
            }}
          />
          <div className="flex flex-col items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-300">
              <Upload className="w-5 h-5" />
            </div>
            <div className="text-sm font-semibold text-white">
              {isUploading ? 'Parsing & storing Excel / CSV file(s)...' : 'Drop Excel (.xlsx / .xls) or CSV / TSV files here, or click to upload'}
            </div>
            <div className="text-xs text-slate-400">
              Supports Yesterday&apos;s Performance, MTD Performance, CSAT Detail Raw, Call Categories, Transfer Raw Files, WoW &amp; Day-on-Day workbooks &amp; CSVs (multi-file &amp; multi-sheet supported)
            </div>
          </div>
        </div>
      </div>

      {/* Main Master-Detail Vault Browser & CSV Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Stored Raw CSV Files Library */}
        <div className="lg:col-span-4 bg-slate-800/80 border border-slate-700/80 rounded-2xl overflow-hidden">
          <div className="p-3.5 border-b border-slate-700/80 space-y-2.5 bg-slate-900/50">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <FolderOpen className="w-4 h-4 text-amber-400" />
                <span>Uploaded Raw CSV Files ({filteredFiles.length})</span>
              </h3>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={fileSearch}
                onChange={e => setFileSearch(e.target.value)}
                placeholder="Search filenames, dates, or notes..."
                className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/50"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-700/60 max-h-[620px] overflow-y-auto">
            {isLoadingFiles ? (
              <div className="p-6 text-center text-xs text-slate-400">Loading stored report files...</div>
            ) : filteredFiles.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <FileSpreadsheet className="w-8 h-8 text-slate-500 mx-auto" />
                <p className="text-xs text-slate-400">
                  {files.length === 0
                    ? 'No report files uploaded yet. Drop an Excel (.xlsx / .xls) or CSV report above.'
                    : 'No files match the current category filter or search.'}
                </p>
              </div>
            ) : (
              filteredFiles.map(file => {
                const catMeta = LEADER_CSV_CATEGORIES.find(c => c.id === file.category);
                const isSelected = file.id === selectedFileId;
                return (
                  <div
                    key={file.id}
                    onClick={() => {
                      setSelectedFileId(file.id);
                      setSupervisorSelection('auto');
                      setRowSearch('');
                      setSortColIdx(null);
                      setCurrentPage(1);
                    }}
                    className={`p-3.5 cursor-pointer transition-colors space-y-2 ${
                      isSelected ? 'bg-indigo-950/50 border-l-4 border-l-amber-400' : 'hover:bg-slate-800/90'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate" title={file.fileName}>
                          {file.fileName}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${catMeta?.badgeClass || ''}`}>
                            {catMeta?.shortLabel || file.category}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                            <Calendar className="w-2.5 h-2.5" />
                            {file.reportDate}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => handleDownloadRawCsv(file)}
                          className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-700 text-sky-300 border border-slate-700 cursor-pointer"
                          title="Download raw CSV"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteId === file.id ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteFile(file.id)}
                            className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold cursor-pointer"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(file.id)}
                            className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-950/60 text-slate-400 hover:text-rose-300 border border-slate-700 cursor-pointer"
                            title="Delete file"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                      <span>{file.rowCount.toLocaleString()} rows &bull; {file.headers.length} cols</span>
                      <span>{formatBytes(file.fileSize)}</span>
                    </div>
                    {file.notes && (
                      <div className="text-[11px] text-slate-300 bg-slate-900/60 px-2 py-1 rounded border border-slate-700/60 truncate">
                        {file.notes}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Raw CSV Inspector, Auto-Analytics & Table Viewer */}
        <div className="lg:col-span-8 bg-slate-800/80 border border-slate-700/80 rounded-2xl overflow-hidden">
          {!selectedFile || !parsedSelected ? (
            <div className="p-12 text-center space-y-2">
              <FileSpreadsheet className="w-10 h-10 text-slate-500 mx-auto" />
              <h3 className="text-sm font-bold text-slate-200">Select or Upload an Excel or CSV Report</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Upload Excel (.xlsx / .xls) workbooks or raw CSV exports from your reporting tools to inspect, search, sort, summarize numeric KPIs, forecast CSAT/FCR, and analyze call categories or transfer logs privately.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-700/80">
              {/* Selected File Header & Metadata Editor */}
              <div className="p-4 bg-slate-900/60 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                      <h3 className="text-sm font-bold text-white">{selectedFile.fileName}</h3>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                          LEADER_CSV_CATEGORIES.find(c => c.id === selectedFile.category)?.badgeClass || ''
                        }`}
                      >
                        {LEADER_CSV_CATEGORIES.find(c => c.id === selectedFile.category)?.label}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1 font-mono">
                      Report Date: {selectedFile.reportDate} &bull; {selectedFile.rowCount.toLocaleString()} rows &bull; {selectedFile.headers.length} columns &bull; {formatBytes(selectedFile.fileSize)} &bull; Uploaded {new Date(selectedFile.uploadedAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setShowAnalytics(prev => !prev)}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                        showAnalytics
                          ? 'bg-indigo-500/20 text-indigo-200 border-indigo-500/40'
                          : 'bg-slate-900 text-slate-300 border-slate-700'
                      }`}
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                      <span>{showAnalytics ? 'Hide Insights' : 'Show Insights'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        editingMetaId === selectedFile.id
                          ? setEditingMetaId(null)
                          : handleStartEditMeta(selectedFile)
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold cursor-pointer"
                    >
                      {editingMetaId === selectedFile.id ? 'Cancel Edit' : 'Edit Tag / Notes'}
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyFilteredTsv}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-700 text-emerald-300 border border-emerald-500/40 font-semibold cursor-pointer"
                    >
                      {copiedTable ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedTable ? 'Copied!' : 'Copy Filtered (Excel)'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadRawCsv(selectedFile)}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download CSV</span>
                    </button>
                  </div>
                </div>

                {editingMetaId === selectedFile.id && (
                  <div className="bg-slate-950/90 border border-slate-700 rounded-xl p-3 grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-xs items-end">
                    <div className="sm:col-span-4 space-y-1">
                      <label className="text-slate-400 block">Category</label>
                      <select
                        value={draftCategory}
                        onChange={e => setDraftCategory(e.target.value as LeaderCsvCategory)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      >
                        {LEADER_CSV_CATEGORIES.map(cat => (
                          <option key={cat.id} value={cat.id}>
                            {cat.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-3 space-y-1">
                      <label className="text-slate-400 block">Report Date</label>
                      <input
                        type="date"
                        value={draftDate}
                        onChange={e => setDraftDate(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
                      />
                    </div>
                    <div className="sm:col-span-4 space-y-1">
                      <label className="text-slate-400 block">Leader Notes</label>
                      <input
                        type="text"
                        value={draftNotes}
                        onChange={e => setDraftNotes(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <button
                        type="button"
                        onClick={() => handleSaveMeta(selectedFile)}
                        className="w-full py-1.5 px-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {selectedFile.notes && editingMetaId !== selectedFile.id && (
                  <div className="text-xs text-amber-200/90 bg-amber-950/30 border border-amber-500/30 rounded-lg px-3 py-1.5">
                    <strong className="text-amber-300">Leader Notes:</strong> {selectedFile.notes}
                  </div>
                )}

                {/* Reports To / Supervisor Filter Bar */}
                {(supervisorInfo.supervisorColIdx !== null || rosterFallbackStats.canFilterRoster || agentColIndices.length > 0) && (
                  <div className="bg-slate-950/80 border border-sky-500/30 rounded-xl px-3 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="flex items-center gap-1.5 font-bold text-sky-300">
                        <Filter className="w-3.5 h-3.5" />
                        <span>Reports To / Supervisor:</span>
                      </span>

                      {supervisorInfo.supervisorColIdx !== null ? (
                        <select
                          value={effectiveSupervisorKey}
                          onChange={e => {
                            setSupervisorSelection(e.target.value);
                            setCurrentPage(1);
                          }}
                          className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-white font-semibold focus:outline-hidden focus:ring-2 focus:ring-sky-500/50"
                        >
                          {supervisorInfo.options.map(opt => (
                            <option key={opt.key} value={opt.key}>
                              {opt.label} ({opt.count} row{opt.count === 1 ? '' : 's'})
                            </option>
                          ))}
                          <option value="all">
                            All Supervisors ({parsedSelected.rows.length} rows)
                          </option>
                        </select>
                      ) : rosterFallbackStats.canFilterRoster ? (
                        <div className="inline-flex items-center rounded-lg bg-slate-900 border border-slate-700 p-0.5 text-[11px]">
                          <button
                            type="button"
                            onClick={() => {
                              setSupervisorSelection('__deam_roster__');
                              setCurrentPage(1);
                            }}
                            className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                              effectiveSupervisorKey === '__deam_roster__'
                                ? 'bg-sky-600 text-white'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            rtupas / DEAM 9 Agents ({rosterFallbackStats.deamRowCount})
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSupervisorSelection('all');
                              setCurrentPage(1);
                            }}
                            className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                              effectiveSupervisorKey === 'all'
                                ? 'bg-indigo-600 text-white'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            All Agents ({rosterFallbackStats.totalAgentRows})
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-700">
                          All Rows Shown ({supervisorScopedRows.length.toLocaleString()})
                        </span>
                      )}

                      {effectiveSupervisorKey !== 'all' && (
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          Showing {supervisorScopedRows.length.toLocaleString()} of {parsedSelected.rows.length.toLocaleString()} rows
                        </span>
                      )}
                    </div>

                    {agentColIndices.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowAgentScorecard(prev => !prev)}
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                          showAgentScorecard
                            ? 'bg-sky-500/20 text-sky-200 border-sky-500/40'
                            : 'bg-slate-900 text-slate-300 border-slate-700'
                        }`}
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>{showAgentScorecard ? 'Hide Agent Scorecard' : 'Show Agent Scorecard'}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Conditional-Formatted Agent Performance Scorecard (scoped to Reports To filter) */}
              {showAnalytics && showAgentScorecard && agentColIndices.length > 0 && (
                <LeaderAgentScorecardPanel
                  file={selectedFile}
                  headers={parsedSelected.headers}
                  scopedRows={supervisorScopedRows}
                  vaultFiles={files}
                  supervisorFilterKey={effectiveSupervisorKey}
                  supervisorDisplayLabel={supervisorDisplayLabel}
                  onShowToast={onShowToast}
                  onOpenShareImageModal={setShareImageModal}
                />
              )}

              {/* CSAT Detail Raw: MTD FCR, CSAT, Day-to-Day & Needed Surveys Forecast */}
              {showAnalytics && isCsatDetailFile && (
                <CsatFcrForecastPanel
                  file={selectedFile}
                  headers={parsedSelected.headers}
                  rows={supervisorScopedRows}
                  vaultFiles={files}
                  onShowToast={onShowToast}
                  onOpenShareImageModal={setShareImageModal}
                />
              )}

              {/* Auto-Analytics Summary Panel */}
              {showAnalytics && (coreKpiSummary.matchedCount > 0 || numericSummaries.length > 0 || categoricalSummaries.length > 0) && (
                <div className="p-4 bg-slate-900/30 space-y-5">
                  {/* Core 14 Requested Performance KPI Averages */}
                  {coreKpiSummary.matchedCount > 0 && (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <TrendingUp className="w-4 h-4 text-emerald-400" />
                          <span className="text-xs font-bold uppercase tracking-wider text-white">
                            Performance KPI Averages ({coreKpiSummary.matchedCount} / 14 Matched)
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                            {coreKpiSummary.dataRowCount.toLocaleString()} row{coreKpiSummary.dataRowCount === 1 ? '' : 's'}
                          </span>
                          {coreKpiSummary.excludedTotalRowCount > 0 && (
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                              {coreKpiSummary.excludedTotalRowCount} Total row{coreKpiSummary.excludedTotalRowCount === 1 ? '' : 's'} excluded
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <button
                            type="button"
                            onClick={() => setExcludeTotalRows(prev => !prev)}
                            className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                              excludeTotalRows
                                ? 'bg-amber-500/15 text-amber-200 border-amber-500/30'
                                : 'bg-slate-900 text-slate-400 border-slate-700'
                            }`}
                            title="Prevent Total / Grand Total rows inside the CSV from skewing averages"
                          >
                            {excludeTotalRows ? 'Excluding Total Rows' : 'Including All Rows'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowAll14Slots(prev => !prev)}
                            className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 font-semibold cursor-pointer"
                          >
                            {showAll14Slots ? 'Matched Only' : 'Show All 14 Slots'}
                          </button>
                          <button
                            type="button"
                            onClick={handleCopyKpiAverages}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 font-semibold cursor-pointer"
                          >
                            {copiedKpis ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedKpis ? 'Copied!' : 'Copy Averages (Excel)'}</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5">
                        {coreKpiSummary.results
                          .filter(k => showAll14Slots || (k.matchedColIndex !== null && k.count > 0))
                          .map(kpi => {
                            const matched = kpi.matchedColIndex !== null && kpi.count > 0;
                            const groupAccent =
                              kpi.group === 'voice'
                                ? 'border-sky-500/40 bg-sky-950/20'
                                : kpi.group === 'quality'
                                ? 'border-indigo-500/40 bg-indigo-950/20'
                                : kpi.group === 'revenue'
                                ? 'border-emerald-500/40 bg-emerald-950/20'
                                : kpi.group === 'per_contact'
                                ? 'border-amber-500/40 bg-amber-950/20'
                                : 'border-purple-500/40 bg-purple-950/20';

                            return (
                              <div
                                key={kpi.id}
                                className={`rounded-xl p-3 border text-xs transition-colors ${
                                  matched
                                    ? `${groupAccent}`
                                    : 'border-slate-800 bg-slate-900/40 opacity-55'
                                }`}
                              >
                                <div className="text-[11px] font-bold text-slate-200 leading-tight" title={kpi.label}>
                                  {kpi.label}
                                </div>
                                <div className="text-[10px] text-slate-400 truncate mt-0.5 font-mono" title={kpi.matchedHeader || 'Column not found in this CSV'}>
                                  {matched ? `Col: ${kpi.matchedHeader}` : 'Not in this CSV'}
                                </div>

                                <div className="mt-2 flex items-baseline justify-between gap-1.5">
                                  <div>
                                    <span className="text-[10px] uppercase tracking-wider text-slate-400 mr-1">Avg</span>
                                    <span className={`text-base font-extrabold font-mono ${matched ? 'text-white' : 'text-slate-600'}`}>
                                      {kpi.formattedAvg}
                                    </span>
                                  </div>
                                  {kpi.subDetail && (
                                    <span className="text-[10px] font-mono text-sky-300">{kpi.subDetail}</span>
                                  )}
                                </div>

                                {matched && (
                                  <div className="mt-1.5 pt-1.5 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                                    <span>
                                      {kpi.format === 'currency' && !kpi.id.includes('per_contact')
                                        ? `Sum: ${kpi.formattedSum}`
                                        : `Range: ${kpi.formattedMin}–${kpi.formattedMax}`}
                                    </span>
                                    <span>n={kpi.count}</span>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}

                  {allNumericSummaries.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          All Numeric Column Averages &amp; Totals ({allNumericSummaries.length} columns)
                        </div>
                        {allNumericSummaries.length > 12 && (
                          <button
                            type="button"
                            onClick={() => setShowAllNumericCols(prev => !prev)}
                            className="text-[11px] font-semibold text-indigo-300 hover:text-indigo-200 cursor-pointer"
                          >
                            {showAllNumericCols ? 'Show Top 12' : `Show All ${allNumericSummaries.length} Columns`}
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                        {numericSummaries.map(col => {
                          const formatStat = (val: number | undefined) => {
                            if (val === undefined) return '0';
                            if (col.isDuration) return `${val.toLocaleString('en-US', { maximumFractionDigits: 1 })}s (${formatDurationCompact(val)})`;
                            if (col.isCurrency) return `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                            if (col.isPercent) return `${val.toFixed(2)}%`;
                            return val.toLocaleString('en-US', { maximumFractionDigits: 2 });
                          };
                          return (
                            <div
                              key={col.colIndex}
                              className="bg-slate-900/90 border border-slate-700/70 rounded-xl p-2.5 text-xs"
                            >
                              <div className="text-[11px] font-semibold text-slate-300 truncate" title={col.header}>
                                {col.header}
                              </div>
                              <div className="text-sm font-extrabold text-emerald-300 font-mono mt-1">
                                Avg {formatStat(col.avg)}
                              </div>
                              <div className="text-[10px] text-slate-400 font-mono mt-0.5 flex justify-between gap-1">
                                <span className="truncate">{col.isPercent || col.isDuration ? `Min: ${formatStat(col.min)}` : `Sum: ${formatStat(col.sum)}`}</span>
                                <span className="shrink-0">Max: {formatStat(col.max)}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {categoricalSummaries.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Top Category / Breakdown Counts
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                        {categoricalSummaries.map(col => (
                          <div
                            key={col.colIndex}
                            className="bg-slate-900/90 border border-slate-700/70 rounded-xl p-2.5 space-y-1.5 text-xs"
                          >
                            <div className="text-[11px] font-bold text-indigo-300 truncate" title={col.header}>
                              {col.header}
                            </div>
                            <div className="space-y-1">
                              {col.topValues?.map((item, idx) => (
                                <div key={idx} className="space-y-0.5">
                                  <div className="flex justify-between text-[10px] text-slate-300">
                                    <span className="truncate max-w-[140px]" title={item.value}>
                                      {item.value}
                                    </span>
                                    <span className="font-mono text-slate-400">
                                      {item.count} ({item.pct.toFixed(0)}%)
                                    </span>
                                  </div>
                                  <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                                    <div
                                      className="h-full bg-indigo-400 rounded-full"
                                      style={{ width: `${Math.min(100, item.pct)}%` }}
                                    ></div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Search, Column View Option, Rows Per Page & Raw CSV Table */}
              <div className="p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={rowSearch}
                      onChange={e => {
                        setRowSearch(e.target.value);
                        setCurrentPage(1);
                      }}
                      placeholder="Filter rows inside this CSV (agent, category, transfer queue, ticket, etc.)..."
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/50"
                    />
                  </div>

                  {(canUseFocusedMode || canUseQualityScorecardCols) && (
                    <div className="inline-flex flex-wrap items-center rounded-lg bg-slate-950 border border-slate-700 p-0.5 text-[11px]">
                      {canUseQualityScorecardCols && (
                        <button
                          type="button"
                          onClick={() => setTableColumnMode('scorecard')}
                          className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                            tableColumnMode === 'scorecard'
                              ? 'bg-sky-600 text-white shadow-sm'
                              : 'text-slate-300 hover:text-white'
                          }`}
                          title="Clean 10-Column Scorecard (Agent, Voice Answered, AHT, CSAT, FCR, Agent Res, P2P, Transfer %, Survey %, Take Rate)"
                        >
                          Clean Scorecard ({qualityScorecardColumns.length})
                        </button>
                      )}
                      {canUseFocusedMode && (
                        <button
                          type="button"
                          onClick={() => setTableColumnMode('core')}
                          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                            tableColumnMode === 'core'
                              ? 'bg-emerald-600 text-white shadow-sm'
                              : 'text-slate-300 hover:text-white'
                          }`}
                          title="Show only Agent Name, Date Range, and the 14 Core KPIs"
                        >
                          <SlidersHorizontal className="w-3 h-3" />
                          <span>Agent + Date + Core KPIs ({focusedColumns.length})</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setTableColumnMode('all')}
                        className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                          tableColumnMode === 'all'
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        All Columns ({parsedSelected.headers.length})
                      </button>
                    </div>
                  )}

                  <div className="inline-flex items-center rounded-lg bg-slate-950 border border-slate-700 p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setTableVisualTheme('scorecard')}
                      className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer transition-colors ${
                        tableVisualTheme === 'scorecard'
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Scorecard View
                    </button>
                    <button
                      type="button"
                      onClick={() => setTableVisualTheme('dark')}
                      className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer transition-colors ${
                        tableVisualTheme === 'dark'
                          ? 'bg-slate-700 text-white shadow-sm'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Dark Raw
                    </button>
                  </div>

                  {agentColIndices.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setNormalizeAgentNames(prev => !prev)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors ${
                        normalizeAgentNames
                          ? 'bg-teal-500/20 text-teal-200 border-teal-500/40'
                          : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-slate-200'
                      }`}
                      title="Convert agent handles (e.g., jake.versoza, ivan.azcuna) to full DEAM agent names"
                    >
                      {normalizeAgentNames ? 'Full Agent Names: ON' : 'Full Agent Names: OFF'}
                    </button>
                  )}

                  <div className="flex flex-wrap items-center gap-2 text-slate-400 font-mono text-[11px]">
                    <button
                      type="button"
                      disabled={isRenderingImage || filteredAndSortedRows.length === 0}
                      onClick={handleCopyTableAsImage}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 disabled:opacity-40 text-amber-200 border border-amber-500/40 font-sans font-bold cursor-pointer transition-colors"
                      title="Render the full unclipped table as a crisp PNG image and copy to clipboard to share with agents"
                    >
                      {copiedImage ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Camera className="w-3.5 h-3.5" />}
                      <span>{copiedImage ? 'Copied Image!' : isRenderingImage ? 'Rendering...' : 'Copy as Image'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isRenderingImage || filteredAndSortedRows.length === 0}
                      onClick={handleSaveTableAsPng}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-sky-300 border border-sky-500/30 font-sans font-semibold cursor-pointer transition-colors"
                      title="Download full unclipped table as PNG image"
                    >
                      <ImageDown className="w-3.5 h-3.5" />
                      <span>Save PNG</span>
                    </button>

                    <span>
                      Showing {activeTableRows.length.toLocaleString()} / {parsedSelected.rows.length.toLocaleString()} rows
                    </span>
                    <select
                      value={pageSize}
                      onChange={e => {
                        setPageSize(Number(e.target.value));
                        setCurrentPage(1);
                      }}
                      className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-200"
                    >
                      <option value={50}>50 / page</option>
                      <option value={100}>100 / page</option>
                      <option value={250}>250 / page</option>
                    </select>
                  </div>
                </div>

                {/* Inline Targets Bar for Red/Green Scorecard Highlighting */}
                {tableVisualTheme === 'scorecard' && (canUseFocusedMode || canUseQualityScorecardCols) && (
                  <div className="flex flex-wrap items-center gap-2.5 bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-2 text-[11px] text-slate-300">
                    <span className="font-bold text-sky-300 uppercase tracking-wider text-[10px]">
                      Scorecard Targets:
                    </span>
                    <label className="inline-flex items-center gap-1">
                      <span>AHT &le;</span>
                      <input
                        type="number"
                        value={scorecardTargets.ahtMax}
                        onChange={e => setScorecardTargets(prev => ({ ...prev, ahtMax: Number(e.target.value) || 1600 }))}
                        className="w-14 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-white font-mono text-center"
                      />
                    </label>
                    <label className="inline-flex items-center gap-1">
                      <span>CSAT &ge;</span>
                      <input
                        type="number"
                        step="0.01"
                        value={scorecardTargets.csatMin}
                        onChange={e => setScorecardTargets(prev => ({ ...prev, csatMin: Number(e.target.value) || 4.95 }))}
                        className="w-14 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-white font-mono text-center"
                      />
                    </label>
                    <label className="inline-flex items-center gap-1">
                      <span>FCR &ge;</span>
                      <input
                        type="number"
                        step="0.5"
                        value={scorecardTargets.fcrMin}
                        onChange={e => setScorecardTargets(prev => ({ ...prev, fcrMin: Number(e.target.value) || 87 }))}
                        className="w-12 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-white font-mono text-center"
                      />%
                    </label>
                    <label className="inline-flex items-center gap-1">
                      <span>Res &ge;</span>
                      <input
                        type="number"
                        step="0.5"
                        value={scorecardTargets.agentResMin}
                        onChange={e => setScorecardTargets(prev => ({ ...prev, agentResMin: Number(e.target.value) || 90 }))}
                        className="w-12 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-white font-mono text-center"
                      />%
                    </label>
                    <label className="inline-flex items-center gap-1">
                      <span>P2P &ge;</span>
                      <input
                        type="number"
                        step="0.5"
                        value={scorecardTargets.p2pMin}
                        onChange={e => setScorecardTargets(prev => ({ ...prev, p2pMin: Number(e.target.value) || 87 }))}
                        className="w-12 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-white font-mono text-center"
                      />%
                    </label>
                    <label className="inline-flex items-center gap-1">
                      <span>Xfer &le;</span>
                      <input
                        type="number"
                        step="0.5"
                        value={scorecardTargets.transferMax}
                        onChange={e => setScorecardTargets(prev => ({ ...prev, transferMax: Number(e.target.value) || 14.5 }))}
                        className="w-12 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-white font-mono text-center"
                      />%
                    </label>
                    <label className="inline-flex items-center gap-1">
                      <span>Survey &ge;</span>
                      <input
                        type="number"
                        step="1"
                        value={scorecardTargets.transferSurveyMin}
                        onChange={e => setScorecardTargets(prev => ({ ...prev, transferSurveyMin: Number(e.target.value) || 50 }))}
                        className="w-12 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-white font-mono text-center"
                      />%
                    </label>
                    <label className="inline-flex items-center gap-1">
                      <span>Take Rate &ge;</span>
                      <input
                        type="number"
                        step="0.5"
                        value={scorecardTargets.takeRateMin}
                        onChange={e => setScorecardTargets(prev => ({ ...prev, takeRateMin: Number(e.target.value) || 36 }))}
                        className="w-12 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-white font-mono text-center"
                      />%
                    </label>
                  </div>
                )}

                {tableVisualTheme === 'scorecard' ? (
                  <div className="bg-white rounded-xl border border-slate-300 shadow-lg overflow-hidden text-slate-900">
                    <div className="px-4 py-3 border-b border-slate-200 bg-white">
                      <div className="text-base font-extrabold text-[#1e3a8a]">
                        {selectedFile.category === 'mtd'
                          ? `Month-to-Date Performance — ${detectedDateRangeLabel || selectedFile.reportDate}`
                          : `${LEADER_CSV_CATEGORIES.find(c => c.id === selectedFile.category)?.label || 'Performance Report'} — ${detectedDateRangeLabel || selectedFile.reportDate}`}
                      </div>
                      <div className="text-[11px] text-slate-600 mt-0.5">
                        As of: {new Date().toLocaleString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })}
                        {' '}&bull; Scope: <span className="font-semibold">{supervisorDisplayLabel}</span>
                        {' '}&bull; <span className="font-semibold text-rose-700">Red cells are outside target.</span>
                      </div>
                    </div>

                    <div className="overflow-x-auto max-h-[520px]">
                      <table className="w-full text-[12px] border-collapse">
                        <thead className="sticky top-0 z-10 bg-[#3b6fd8] text-white">
                          <tr>
                            {visibleColumns.map(col => (
                              <th
                                key={col.colIndex}
                                onClick={() => {
                                  if (sortColIdx === col.colIndex) {
                                    setSortAsc(prev => !prev);
                                  } else {
                                    setSortColIdx(col.colIndex);
                                    setSortAsc(true);
                                  }
                                }}
                                title={col.header !== col.displayLabel ? `CSV Column: ${col.header}` : col.header}
                                className="py-2.5 px-3 font-bold border-r border-white/40 text-center cursor-pointer hover:bg-[#325ec0] select-none whitespace-nowrap"
                              >
                                <div className="inline-flex items-center justify-center gap-1">
                                  <span>{col.displayLabel}</span>
                                  <ArrowUpDown
                                    className={`w-3 h-3 ${
                                      sortColIdx === col.colIndex ? 'text-amber-300' : 'text-white/60'
                                    }`}
                                  />
                                </div>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {pagedRows.length === 0 ? (
                            <tr>
                              <td colSpan={visibleColumns.length} className="py-8 text-center text-slate-500">
                                No matching rows found.
                              </td>
                            </tr>
                          ) : (
                            pagedRows.map((row, rIdx) => (
                              <tr
                                key={rIdx}
                                className={`${rIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50'} border-b border-slate-200`}
                              >
                                {visibleColumns.map(col => {
                                  const rawCell = row[col.colIndex] ?? '';
                                  const status =
                                    col.role === 'agent' || col.role === 'date'
                                      ? 'neutral'
                                      : evaluateTableCellStatus(col.displayLabel, rawCell, scorecardTargets);

                                  const isVolumeCountCol =
                                    col.displayLabel.toLowerCase().includes('answered') &&
                                    !col.displayLabel.toLowerCase().includes('aht') &&
                                    !col.displayLabel.toLowerCase().includes('take rate');
                                  const numericVal = parseNumericValue(rawCell);
                                  const displayText =
                                    (isVolumeCountCol || col.displayLabel.toLowerCase().includes('aht')) &&
                                    numericVal !== null &&
                                    !rawCell.includes(':') &&
                                    !rawCell.includes(',') &&
                                    Math.abs(numericVal) >= 1000
                                      ? Math.round(numericVal).toLocaleString('en-US')
                                      : rawCell || '—';

                                  return (
                                    <td
                                      key={col.colIndex}
                                      className={`py-2 px-3 border-r border-slate-200 whitespace-nowrap ${
                                        col.role === 'agent'
                                          ? 'text-left font-bold text-slate-900'
                                          : 'text-center font-mono'
                                      } ${
                                        status === 'pass'
                                          ? 'bg-[#e6f4ea] text-[#137333] font-semibold'
                                          : status === 'fail'
                                          ? 'bg-[#fce8e6] text-[#c5221f] font-semibold'
                                          : ''
                                      }`}
                                      title={rawCell}
                                    >
                                      {displayText}
                                    </td>
                                  );
                                })}
                              </tr>
                            ))
                          )}
                        </tbody>
                        {(scorecardSplitRows.totalRow || (activeTableRows.length > 0 && columnSummaries.some(c => c.kind === 'numeric'))) && (
                          <tfoot className="sticky bottom-0 z-10 bg-[#e8f1fa] border-t-2 border-slate-400 font-bold">
                            <tr>
                              {visibleColumns.map(col => {
                                const summary = columnSummaryMap.get(col.colIndex);
                                const coreKpi = coreKpiSummary.results.find(k => k.matchedColIndex === col.colIndex);
                                const isVolumeCountCol =
                                  col.displayLabel.toLowerCase().includes('answered') &&
                                  !col.displayLabel.toLowerCase().includes('aht') &&
                                  !col.displayLabel.toLowerCase().includes('take rate');

                                let val = '—';
                                if (col.role === 'agent') {
                                  val = 'Total';
                                } else if (col.role === 'date') {
                                  val = '—';
                                } else if (
                                  scorecardSplitRows.totalRow &&
                                  (scorecardSplitRows.totalRow[col.colIndex] ?? '').trim()
                                ) {
                                  val = scorecardSplitRows.totalRow[col.colIndex].trim();
                                  const nv = parseNumericValue(val);
                                  if ((isVolumeCountCol || col.displayLabel.toLowerCase().includes('aht')) && nv !== null && !val.includes(',') && Math.abs(nv) >= 1000) {
                                    val = Math.round(nv).toLocaleString('en-US');
                                  }
                                } else if (isVolumeCountCol && summary && summary.kind === 'numeric' && summary.sum !== undefined) {
                                  val = Math.round(summary.sum).toLocaleString('en-US');
                                } else if (coreKpi && coreKpi.count > 0) {
                                  val = coreKpi.formattedAvg;
                                } else if (summary && summary.kind === 'numeric' && summary.avg !== undefined) {
                                  if (summary.isDuration) {
                                    val = `${summary.avg.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
                                  } else if (summary.isCurrency) {
                                    val = `$${summary.avg.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                                  } else if (summary.isPercent) {
                                    val = `${summary.avg.toFixed(2)}%`;
                                  } else {
                                    val = summary.avg.toLocaleString('en-US', { maximumFractionDigits: 2 });
                                  }
                                }

                                const status =
                                  col.role === 'agent' || col.role === 'date'
                                    ? 'neutral'
                                    : evaluateTableCellStatus(col.displayLabel, val, scorecardTargets);

                                return (
                                  <td
                                    key={col.colIndex}
                                    className={`py-2.5 px-3 border-r border-slate-300 whitespace-nowrap ${
                                      col.role === 'agent' ? 'text-left text-slate-900' : 'text-center font-mono'
                                    } ${
                                      status === 'pass'
                                        ? 'bg-[#e6f4ea] text-[#137333]'
                                        : status === 'fail'
                                        ? 'bg-[#fce8e6] text-[#c5221f]'
                                        : 'text-slate-900'
                                    }`}
                                  >
                                    {val}
                                  </td>
                                );
                              })}
                            </tr>
                          </tfoot>
                        )}
                      </table>
                    </div>
                  </div>
                ) : (
                <div className="overflow-x-auto border border-slate-700/80 rounded-xl max-h-[460px]">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="sticky top-0 bg-slate-900 z-10 border-b border-slate-700">
                      <tr>
                        <th className="py-2 px-2.5 text-[10px] font-mono text-slate-500 border-r border-slate-800 w-10 text-center">
                          #
                        </th>
                        {visibleColumns.map(col => (
                          <th
                            key={col.colIndex}
                            onClick={() => {
                              if (sortColIdx === col.colIndex) {
                                setSortAsc(prev => !prev);
                              } else {
                                setSortColIdx(col.colIndex);
                                setSortAsc(true);
                              }
                            }}
                            title={col.header !== col.displayLabel ? `CSV Column: ${col.header}` : col.header}
                            className={`py-2 px-3 font-bold border-r border-slate-800 whitespace-nowrap cursor-pointer hover:bg-slate-800 select-none ${
                              col.role === 'agent'
                                ? 'text-amber-300'
                                : col.role === 'date'
                                ? 'text-sky-300'
                                : 'text-slate-200'
                            }`}
                          >
                            <div className="flex items-center gap-1.5">
                              <span>{col.displayLabel}</span>
                              <ArrowUpDown
                                className={`w-3 h-3 ${
                                  sortColIdx === col.colIndex ? 'text-amber-400' : 'text-slate-600'
                                }`}
                              />
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 bg-slate-950/40 font-mono text-[11px]">
                      {pagedRows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={visibleColumns.length + 1}
                            className="py-8 text-center text-slate-400 font-sans"
                          >
                            No matching rows found in this CSV.
                          </td>
                        </tr>
                      ) : (
                        pagedRows.map((row, rIdx) => {
                          const absoluteRowNum = (safePage - 1) * pageSize + rIdx + 1;
                          return (
                            <tr key={rIdx} className="hover:bg-slate-800/50 transition-colors">
                              <td className="py-1.5 px-2.5 text-slate-500 border-r border-slate-800/70 text-center">
                                {absoluteRowNum}
                              </td>
                              {visibleColumns.map(col => {
                                const cell = row[col.colIndex] ?? '';
                                return (
                                  <td
                                    key={col.colIndex}
                                    className={`py-1.5 px-3 border-r border-slate-800/60 whitespace-nowrap ${
                                      col.role === 'agent'
                                        ? 'text-white font-semibold'
                                        : col.role === 'date'
                                        ? 'text-sky-200'
                                        : 'text-slate-200 max-w-[260px] truncate'
                                    }`}
                                    title={cell}
                                  >
                                    {cell || <span className="text-slate-600">--</span>}
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                    {filteredAndSortedRows.length > 0 && columnSummaries.some(c => c.kind === 'numeric') && (
                      <tfoot className="sticky bottom-0 bg-slate-900/95 border-t-2 border-emerald-500/50 z-10 font-mono text-[11px]">
                        <tr>
                          <td className="py-2 px-2.5 text-emerald-300 font-extrabold border-r border-slate-800 text-center">
                            AVG
                          </td>
                          {visibleColumns.map(col => {
                            const summary = columnSummaryMap.get(col.colIndex);
                            const coreKpi = coreKpiSummary.results.find(k => k.matchedColIndex === col.colIndex);
                            let displayAvg = '—';
                            if (coreKpi && coreKpi.count > 0) {
                              displayAvg = coreKpi.formattedAvg;
                            } else if (summary && summary.kind === 'numeric' && summary.avg !== undefined) {
                              if (summary.isDuration) {
                                displayAvg = `${summary.avg.toLocaleString('en-US', { maximumFractionDigits: 1 })}s`;
                              } else if (summary.isCurrency) {
                                displayAvg = `$${summary.avg.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                              } else if (summary.isPercent) {
                                displayAvg = `${summary.avg.toFixed(2)}%`;
                              } else {
                                displayAvg = summary.avg.toLocaleString('en-US', { maximumFractionDigits: 2 });
                              }
                            }
                            return (
                              <td
                                key={col.colIndex}
                                className={`py-2 px-3 border-r border-slate-800 whitespace-nowrap font-bold ${
                                  displayAvg !== '—' ? 'text-emerald-300' : 'text-slate-600'
                                }`}
                              >
                                {displayAvg}
                              </td>
                            );
                          })}
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                    <span>
                      Page {safePage} of {totalPages}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={safePage <= 1}
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 disabled:opacity-40 hover:bg-slate-800 text-slate-200 cursor-pointer flex items-center gap-1"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        Prev
                      </button>
                      <button
                        type="button"
                        disabled={safePage >= totalPages}
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 disabled:opacity-40 hover:bg-slate-800 text-slate-200 cursor-pointer flex items-center gap-1"
                      >
                        Next
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Shareable Scorecard PNG Preview Modal (for right-click Copy Image / Download PNG) */}
      {shareImageModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-6xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-700/80 flex flex-wrap items-center justify-between gap-3 bg-slate-950/70">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Camera className="w-4 h-4 text-amber-400" />
                  <span>Shareable Scorecard Image ({shareImageModal.renderedRows} rows &bull; Full Unclipped Columns)</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {shareImageModal.clipboardBlocked
                    ? 'Right-click the image below and choose "Copy image" to paste into Slack / Teams / Chat, or click Download PNG.'
                    : 'Ready to share with agents.'}
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
                        await navigator.clipboard.write([
                          new ClipboardItem({ 'image/png': shareImageModal.blob })
                        ]);
                        onShowToast('Image copied to clipboard!');
                        setShareImageModal(null);
                      } else {
                        onShowToast('Right-click the image and click "Copy image".');
                      }
                    } catch {
                      onShowToast('Browser blocked direct clipboard image write — please right-click the image -> "Copy image" or use Download PNG.');
                    }
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Image</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const url = URL.createObjectURL(shareImageModal.blob);
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = shareImageModal.fileName;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                    URL.revokeObjectURL(url);
                    onShowToast(`Downloaded ${shareImageModal.fileName}`);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                >
                  <ImageDown className="w-3.5 h-3.5" />
                  <span>Download PNG</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShareImageModal(null)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                  title="Close preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 overflow-auto bg-slate-950 flex-1">
              <img
                src={shareImageModal.dataUrl}
                alt="Shareable Team Performance Scorecard"
                className="max-w-none rounded-xl border border-slate-800 shadow-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
