export interface AgentDirectoryEntry {
  fullName: string;
  handles: string[];
}

export const DEAM_AGENT_DIRECTORY: AgentDirectoryEntry[] = [
  {
    fullName: 'Boris Dabandan',
    handles: ['boris.dabandan', 'boris_dabandan', 'boris dabandan']
  },
  {
    fullName: 'Brylle Justine Omeres',
    handles: ['brylle.omeres', 'brylle.justine.omeres', 'brylle_omeres', 'brylle omeres']
  },
  {
    fullName: 'Chris Jibriel Gentica',
    handles: [
      'chris.gentica',
      'chris.jibriel.gentica',
      'chris_gentica',
      'chris gentica',
      'chad.gentica',
      'chad gentica'
    ]
  },
  {
    fullName: 'Christopher Jake Versoza',
    handles: ['jake.versoza', 'christopher.versoza', 'christopher.jake.versoza', 'jake_versoza', 'jake versoza']
  },
  {
    fullName: 'Dave Puno',
    handles: ['dave.puno', 'dave_puno', 'dave puno']
  },
  {
    fullName: 'Edden-Mae Judilla',
    handles: ['edden-mae.judilla', 'edden.judilla', 'edden_mae.judilla', 'edden mae judilla', 'edden-mae judilla']
  },
  {
    fullName: 'Janine Candice Limbaga',
    handles: ['janine.limbaga', 'janine.candice.limbaga', 'janine_limbaga', 'janine limbaga']
  },
  {
    fullName: 'Jay Ann Sumayang',
    handles: ['jayann.sumayang', 'jay.ann.sumayang', 'jay.sumayang', 'jayann_sumayang', 'jayann sumayang', 'jay sumayang']
  },
  {
    fullName: 'Jera Bargamento',
    handles: ['jera.bargamento', 'jera_bargamento', 'jera bargamento']
  },
  {
    fullName: 'Carlo Baynosa',
    handles: ['carlo.baynosa', 'carlo_baynosa', 'carlo baynosa']
  },
  {
    fullName: 'Wrhinnon Ivanhoe Azcuna',
    handles: ['ivan.azcuna', 'wrhinnon.azcuna', 'wrhinnon.ivanhoe.azcuna', 'ivan_azcuna', 'ivan azcuna']
  }
];

function stripEmailAndDecorations(raw: string): string {
  let cleaned = (raw || '').trim();
  if (!cleaned) return '';
  const atIdx = cleaned.indexOf('@');
  if (atIdx > 0) {
    cleaned = cleaned.slice(0, atIdx);
  }
  return cleaned.replace(/\s+/g, ' ').trim();
}

function compactKey(raw: string): string {
  return stripEmailAndDecorations(raw)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

const ALIAS_LOOKUP: Map<string, string> = (() => {
  const map = new Map<string, string>();
  for (const entry of DEAM_AGENT_DIRECTORY) {
    map.set(compactKey(entry.fullName), entry.fullName);
    for (const handle of entry.handles) {
      map.set(compactKey(handle), entry.fullName);
    }
  }
  return map;
})();

const DEAM_CANONICAL_SET = new Set(DEAM_AGENT_DIRECTORY.map(e => compactKey(e.fullName)));

/**
 * Resolves raw agent handles/usernames (e.g., "jake.versoza", "ivan.azcuna",
 * "boris.dabandan", "Chad Gentica") to canonical Full Display Names ("Christopher Jake Versoza", etc.).
 */
export function resolveCanonicalAgentName(rawName: string): string {
  const trimmed = (rawName || '').trim();
  if (!trimmed) return '';

  const key = compactKey(trimmed);
  if (!key) return trimmed;

  const direct = ALIAS_LOOKUP.get(key);
  if (direct) return direct;

  // Handle "Last, First" format (e.g. "Versoza, Christopher Jake" or "Versoza, Jake")
  if (trimmed.includes(',')) {
    const parts = trimmed.split(',').map(p => p.trim()).filter(Boolean);
    if (parts.length === 2) {
      const flippedKey = compactKey(`${parts[1]} ${parts[0]}`);
      const flippedMatch = ALIAS_LOOKUP.get(flippedKey);
      if (flippedMatch) return flippedMatch;
    }
  }

  return trimmed;
}

/**
 * Normalized lookup key for cross-file agent matching (CSAT Detail handles <-> MTD Full Names).
 */
export function getCanonicalAgentKey(rawName: string): string {
  return compactKey(resolveCanonicalAgentName(rawName));
}

/**
 * Checks whether a name/handle belongs to the 9-agent DEAM / Rinalyn Tupas roster.
 */
export function isDeamRosterAgent(rawName: string): boolean {
  const key = getCanonicalAgentKey(rawName);
  return key.length > 0 && DEAM_CANONICAL_SET.has(key);
}

/**
 * Detects whether a spreadsheet header represents an agent name/handle column.
 */
export function isAgentColumnHeader(header: string): boolean {
  const norm = header
    .toLowerCase()
    .replace(/[_/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!norm) return false;
  if (/resolution|count|id|score|avg|target|needed|rate|%|email|supervisor|manager|lead|report/.test(norm)) return false;

  return (
    norm === 'agent name' ||
    norm === 'agent' ||
    norm === 'representative' ||
    norm === 'rep name' ||
    norm === 'rep' ||
    norm === 'employee name' ||
    norm === 'handled by' ||
    norm === 'owner' ||
    norm === 'row labels' ||
    (norm.includes('agent') && norm.includes('name'))
  );
}

/**
 * Detects whether a spreadsheet header represents a "Reports To" / Supervisor / Team Lead column.
 */
export function findBestSupervisorColumn(headers: string[]): number | null {
  let bestIdx: number | null = null;
  let bestScore = 0;

  headers.forEach((h, idx) => {
    const norm = h
      .toLowerCase()
      .replace(/[_/]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!norm) return;
    if (/date|count|id|score|avg|rate|%/.test(norm)) return;

    let score = 0;
    if (norm === 'reports to' || norm === 'report to' || norm === 'reporting to') score = 100;
    else if (norm === 'supervisor' || norm === 'supervisor name' || norm === 'sup') score = 95;
    else if (norm.includes('reports to') || norm.includes('reporting to') || norm.includes('supervisor')) score = 90;
    else if (norm === 'team lead' || norm === 'team leader' || norm === 'tl') score = 85;
    else if (norm.includes('team lead')) score = 75;
    else if (norm === 'manager' || norm === 'manager name') score = 60;

    if (score > bestScore) {
      bestScore = score;
      bestIdx = idx;
    }
  });

  return bestIdx;
}

export function isRtupasSupervisor(rawValue: string): boolean {
  const cleaned = stripEmailAndDecorations(rawValue)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return false;
  const compact = cleaned.replace(/\s+/g, '');

  return (
    compact === 'rtupas' ||
    compact === 'rinalyntupas' ||
    compact === 'tupasrinalyn' ||
    cleaned.includes('rtupas') ||
    cleaned.includes('rinalyn tupas')
  );
}

export interface SupervisorOption {
  key: string;
  label: string;
  count: number;
  isRtupas: boolean;
}

export interface SupervisorFilterSummary {
  supervisorColIdx: number | null;
  options: SupervisorOption[];
  hasRtupas: boolean;
  defaultFilterKey: string; // 'all' | 'rtupas' | exact normalized key
}

export function normalizeSupervisorKey(rawValue: string): string {
  if (isRtupasSupervisor(rawValue)) return '__rtupas__';
  return stripEmailAndDecorations(rawValue).toLowerCase().trim();
}

export function analyzeSupervisorFilter(headers: string[], rows: string[][]): SupervisorFilterSummary {
  const supervisorColIdx = findBestSupervisorColumn(headers);
  if (supervisorColIdx === null) {
    return {
      supervisorColIdx: null,
      options: [],
      hasRtupas: false,
      defaultFilterKey: 'all'
    };
  }

  const counts = new Map<string, { label: string; count: number; isRtupas: boolean }>();

  for (const row of rows) {
    const rawVal = (row[supervisorColIdx] ?? '').trim();
    if (!rawVal) continue;
    const low = rawVal.toLowerCase();
    if (low === 'total' || low === 'grand total' || low === '(blank)' || low === 'blank') continue;

    const isRtupas = isRtupasSupervisor(rawVal);
    const key = isRtupas ? '__rtupas__' : low;
    const existing = counts.get(key);
    if (existing) {
      existing.count++;
    } else {
      counts.set(key, {
        label: isRtupas ? `${rawVal} (Rinalyn Tupas)` : rawVal,
        count: 1,
        isRtupas
      });
    }
  }

  const options: SupervisorOption[] = Array.from(counts.entries())
    .map(([key, info]) => ({
      key,
      label: info.label,
      count: info.count,
      isRtupas: info.isRtupas
    }))
    .sort((a, b) => {
      if (a.isRtupas !== b.isRtupas) return a.isRtupas ? -1 : 1;
      return b.count - a.count || a.label.localeCompare(b.label);
    });

  const hasRtupas = options.some(o => o.isRtupas);
  return {
    supervisorColIdx,
    options,
    hasRtupas,
    defaultFilterKey: hasRtupas ? '__rtupas__' : 'all'
  };
}
