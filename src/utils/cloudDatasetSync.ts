import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  writeBatch
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { LeaderCsvCategory, LeaderCsvFileRecord } from '../types';
import { parseRawCsvText } from './leaderVaultStorage';

const SHARED_DATASETS_COLLECTION = 'shared_datasets';
const CHUNKS_SUBCOLLECTION = 'chunks';

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const VALID_DATE_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const MAX_FILENAME_LENGTH = 200;
const MAX_NOTES_LENGTH = 500;
const MAX_HEADER_COUNT = 100;
const MAX_HEADER_LENGTH = 150;
const MAX_UPLOADER_NAME_LENGTH = 120;
const MAX_CHUNKS = 20;
const CHUNK_CHAR_SIZE = 440_000; // safely below 500,000 rule maxLength & 1 MiB doc limit
const MAX_ROW_COUNT = 250_000;

interface SharedDatasetMetaDoc {
  id: string;
  fileName: string;
  category: LeaderCsvCategory;
  reportDate: string;
  notes: string;
  fileSize: number;
  uploadedAt: string;
  headers: string[];
  rowCount: number;
  delimiter: ',' | '\t' | ';';
  chunkCount: number;
  visibility: 'shared';
  uploadedByUid: string;
  uploadedByName: string;
}

// In-memory cache of assembled CSV content by dataset ID to keep Firestore reads minimal
const assembledContentCache = new Map<string, string>();

function normalizeHeader(h: string): string {
  return (h || '').toLowerCase().replace(/[_/]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function escapeCsvField(val: string): string {
  const s = val ?? '';
  if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * Strips unused PII columns (customer IDs, emails, internal links) and compacts wide
 * CSAT Detail exports down to the essential analytics columns so a 2.7 MB file shrinks
 * to ~350 KB (1 Firestore chunk) while preserving 100% of dashboard metrics & trends.
 */
export function compactCsvForCloud(record: LeaderCsvFileRecord): {
  rawContent: string;
  headers: string[];
  delimiter: ',' | '\t' | ';';
  rowCount: number;
} {
  const parsed = parseRawCsvText(record.rawContent);
  if (parsed.headers.length === 0) {
    return {
      rawContent: record.rawContent,
      headers: record.headers.length > 0 ? record.headers : ['Column 1'],
      delimiter: record.delimiter,
      rowCount: record.rowCount
    };
  }

  const normHeaders = parsed.headers.map(normalizeHeader);

  let keepIndices: number[] = [];

  if (record.category === 'csat_detail' && parsed.headers.length > 16) {
    // Keep only the non-PII analytics columns used by CSAT Detail, Trends & Top Agents
    const wantedMatchers: Array<(h: string) => boolean> = [
      h => h === 'date' || h === 'created date' || h.includes('survey date') || h.includes('interaction date'),
      h => h === 'pega case' || h === 'case number' || h === 'case id',
      h => h === 'queue name' || h === 'queue',
      h => h === 'pega category' || h === 'category',
      h => h === 'pega subcategory' || h === 'subcategory',
      h => h === 'agent name' || h === 'agent' || h === 'representative',
      h => h === 'team lead' || h === 'supervisor 2' || h === 'supervisor',
      h => h === 'q1 - knowledge' || h === 'q1 knowledge' || h === 'knowledge',
      h => h === 'q2 - courtesy' || h === 'q2 courtesy' || h === 'courtesy',
      h => h === 'q3 - fcr' || h === 'q3 fcr' || h === 'fcr',
      h => h === 'q4 - comment' || h === 'q4 comment' || h === 'comment',
      h => h.includes('duplicate')
    ];

    const picked = new Set<number>();
    for (const matcher of wantedMatchers) {
      const idx = normHeaders.findIndex((h, i) => !picked.has(i) && matcher(h));
      if (idx !== -1) picked.add(idx);
    }
    keepIndices = Array.from(picked).sort((a, b) => a - b);
  } else {
    // For scorecards and other metrics, exclude obvious PII/email/phone/hyperlink columns
    keepIndices = normHeaders
      .map((h, i) => ({ h, i }))
      .filter(({ h }) => !/(^|\s)(email|e-mail|phone|customer id|hyperlink|conversation id|dw account id|genesys agent id|pega username)(\s|$)/.test(h))
      .map(x => x.i);
  }

  if (keepIndices.length === 0) {
    keepIndices = parsed.headers.map((_, i) => i).slice(0, MAX_HEADER_COUNT);
  } else if (keepIndices.length > MAX_HEADER_COUNT) {
    keepIndices = keepIndices.slice(0, MAX_HEADER_COUNT);
  }

  const nextHeaders = keepIndices.map(i =>
    (parsed.headers[i] || `Column ${i + 1}`).trim().slice(0, MAX_HEADER_LENGTH)
  );
  const lines: string[] = [nextHeaders.map(escapeCsvField).join(',')];
  for (const row of parsed.rows) {
    lines.push(keepIndices.map(i => escapeCsvField(row[i] ?? '')).join(','));
  }

  return {
    rawContent: lines.join('\n'),
    headers: nextHeaders,
    delimiter: ',',
    rowCount: parsed.rows.length
  };
}

function sanitizeDatasetId(id: string): string {
  const cleaned = id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  if (cleaned.length > 0 && VALID_ID_REGEX.test(cleaned)) {
    return cleaned;
  }
  return `csv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function sanitizeReportDate(dateStr: string): string {
  if (VALID_DATE_REGEX.test(dateStr)) return dateStr;
  return new Date().toISOString().slice(0, 10);
}

/**
 * Publishes a LeaderCsvFileRecord to Firestore so anyone opening the shared link
 * receives the updated dataset in real time.
 */
export async function publishDatasetToCloud(record: LeaderCsvFileRecord): Promise<LeaderCsvFileRecord> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in with Google first to sync uploads to everyone with the link.');
  }
  if (!user.emailVerified) {
    throw new Error('Your Google account email must be verified to publish shared datasets.');
  }

  const compacted = compactCsvForCloud(record);
  const content = compacted.rawContent;

  const chunks: string[] = [];
  for (let offset = 0; offset < content.length; offset += CHUNK_CHAR_SIZE) {
    chunks.push(content.slice(offset, offset + CHUNK_CHAR_SIZE));
  }
  if (chunks.length === 0) {
    throw new Error('The CSV file appears to be empty.');
  }
  if (chunks.length > MAX_CHUNKS) {
    throw new Error(
      `Compacted file is too large for shared cloud sync (${chunks.length} chunks; maximum is ${MAX_CHUNKS}).`
    );
  }

  const datasetId = sanitizeDatasetId(record.id);
  const fileName = (record.fileName || 'metrics.csv').trim().slice(0, MAX_FILENAME_LENGTH) || 'metrics.csv';
  const reportDate = sanitizeReportDate(record.reportDate);
  const notes = (record.notes || '').trim().slice(0, MAX_NOTES_LENGTH);
  const headers = compacted.headers
    .slice(0, MAX_HEADER_COUNT)
    .map(h => (h || 'Column').slice(0, MAX_HEADER_LENGTH));
  if (headers.length === 0) headers.push('Column 1');

  const rowCount = Math.max(0, Math.min(MAX_ROW_COUNT, Math.round(compacted.rowCount)));
  const fileSize = Math.max(0, Math.min(50_000_000, Math.round(record.fileSize || content.length)));
  const uploadedAt = (record.uploadedAt || new Date().toISOString()).slice(0, 64);
  const uploadedByName = (user.displayName || user.email || 'Leader')
    .trim()
    .slice(0, MAX_UPLOADER_NAME_LENGTH);

  const batch = writeBatch(db);
  const datasetRef = doc(db, SHARED_DATASETS_COLLECTION, datasetId);

  batch.set(datasetRef, {
    id: datasetId,
    fileName,
    category: record.category,
    reportDate,
    notes,
    fileSize,
    uploadedAt,
    headers,
    rowCount,
    delimiter: compacted.delimiter,
    chunkCount: chunks.length,
    visibility: 'shared',
    uploadedByUid: user.uid,
    uploadedByName,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  chunks.forEach((chunkText, idx) => {
    const chunkRef = doc(db, SHARED_DATASETS_COLLECTION, datasetId, CHUNKS_SUBCOLLECTION, `chunk_${idx}`);
    batch.set(chunkRef, {
      datasetId,
      index: idx,
      content: chunkText,
      visibility: 'shared',
      uploadedByUid: user.uid,
      createdAt: serverTimestamp()
    });
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${SHARED_DATASETS_COLLECTION}/${datasetId}`);
  }

  assembledContentCache.set(datasetId, content);

  return {
    ...record,
    id: datasetId,
    fileName,
    reportDate,
    notes,
    headers,
    rowCount,
    delimiter: compacted.delimiter,
    rawContent: content,
    storageScope: 'cloud',
    uploadedByUid: user.uid,
    uploadedByName
  };
}

/**
 * Deletes a shared dataset and its chunk subcollection documents from Firestore.
 */
export async function deleteCloudDataset(datasetId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in with Google to delete a cloud-synced dataset.');
  }

  const safeId = sanitizeDatasetId(datasetId);
  const chunksPath = `${SHARED_DATASETS_COLLECTION}/${safeId}/${CHUNKS_SUBCOLLECTION}`;

  let chunkDocs;
  try {
    const chunksQuery = query(
      collection(db, SHARED_DATASETS_COLLECTION, safeId, CHUNKS_SUBCOLLECTION),
      where('visibility', '==', 'shared'),
      limit(MAX_CHUNKS)
    );
    chunkDocs = await getDocs(chunksQuery);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, chunksPath);
  }

  const batch = writeBatch(db);
  chunkDocs.forEach(chunkSnap => {
    batch.delete(chunkSnap.ref);
  });
  batch.delete(doc(db, SHARED_DATASETS_COLLECTION, safeId));

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${SHARED_DATASETS_COLLECTION}/${safeId}`);
  }

  assembledContentCache.delete(safeId);
}

/**
 * Loads and assembles all chunks for a given cloud dataset (with in-memory caching).
 */
async function loadDatasetContent(meta: SharedDatasetMetaDoc): Promise<string> {
  const cached = assembledContentCache.get(meta.id);
  if (cached !== undefined) return cached;

  const chunksPath = `${SHARED_DATASETS_COLLECTION}/${meta.id}/${CHUNKS_SUBCOLLECTION}`;
  try {
    const q = query(
      collection(db, SHARED_DATASETS_COLLECTION, meta.id, CHUNKS_SUBCOLLECTION),
      where('visibility', '==', 'shared'),
      limit(MAX_CHUNKS)
    );
    const snap = await getDocs(q);
    const parts: Array<{ index: number; content: string }> = [];
    snap.forEach(docSnap => {
      const data = docSnap.data();
      parts.push({
        index: typeof data.index === 'number' ? data.index : 0,
        content: typeof data.content === 'string' ? data.content : ''
      });
    });
    parts.sort((a, b) => a.index - b.index);
    const combined = parts.map(p => p.content).join('');
    assembledContentCache.set(meta.id, combined);
    return combined;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, chunksPath);
  }
}

/**
 * Subscribes in real time to shared datasets in Firestore (no login required to read).
 * Automatically hydrates chunks for active datasets and caches them for quota efficiency.
 */
export function subscribeSharedDatasets(
  onUpdate: (files: LeaderCsvFileRecord[]) => void,
  onError?: (message: string) => void
): () => void {
  const q = query(
    collection(db, SHARED_DATASETS_COLLECTION),
    where('visibility', '==', 'shared'),
    limit(25)
  );

  let activeRequestVersion = 0;

  return onSnapshot(
    q,
    snapshot => {
      const version = ++activeRequestVersion;
      const metas: SharedDatasetMetaDoc[] = [];

      snapshot.forEach(docSnap => {
        const d = docSnap.data();
        metas.push({
          id: typeof d.id === 'string' ? d.id : docSnap.id,
          fileName: typeof d.fileName === 'string' ? d.fileName : 'dataset.csv',
          category: d.category as LeaderCsvCategory,
          reportDate: typeof d.reportDate === 'string' ? d.reportDate : '',
          notes: typeof d.notes === 'string' ? d.notes : '',
          fileSize: typeof d.fileSize === 'number' ? d.fileSize : 0,
          uploadedAt: typeof d.uploadedAt === 'string' ? d.uploadedAt : '',
          headers: Array.isArray(d.headers) ? d.headers.map(String) : [],
          rowCount: typeof d.rowCount === 'number' ? d.rowCount : 0,
          delimiter: d.delimiter === '\t' || d.delimiter === ';' ? d.delimiter : ',',
          chunkCount: typeof d.chunkCount === 'number' ? d.chunkCount : 1,
          visibility: 'shared',
          uploadedByUid: typeof d.uploadedByUid === 'string' ? d.uploadedByUid : '',
          uploadedByName: typeof d.uploadedByName === 'string' ? d.uploadedByName : 'Leader'
        });
      });

      // Sort newest uploadedAt first
      metas.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());

      // Hydrate content for all shared datasets (cached in memory after first read)
      void (async () => {
        try {
          const hydrated: LeaderCsvFileRecord[] = await Promise.all(
            metas.map(async meta => {
              const rawContent = await loadDatasetContent(meta);
              return {
                id: meta.id,
                fileName: meta.fileName,
                category: meta.category,
                reportDate: meta.reportDate,
                notes: meta.notes,
                fileSize: meta.fileSize,
                uploadedAt: meta.uploadedAt,
                headers: meta.headers,
                rowCount: meta.rowCount,
                delimiter: meta.delimiter,
                rawContent,
                storageScope: 'cloud',
                uploadedByUid: meta.uploadedByUid,
                uploadedByName: meta.uploadedByName
              };
            })
          );
          if (version === activeRequestVersion) {
            onUpdate(hydrated);
          }
        } catch (err) {
          if (version === activeRequestVersion && onError) {
            onError(
              err instanceof Error ? err.message : 'Could not load shared cloud datasets.'
            );
          }
        }
      })();
    },
    error => {
      try {
        handleFirestoreError(error, OperationType.LIST, SHARED_DATASETS_COLLECTION);
      } catch (wrapped) {
        if (onError) {
          onError(wrapped instanceof Error ? wrapped.message : 'Shared cloud sync unavailable.');
        }
      }
    }
  );
}
