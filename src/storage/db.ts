// Perzistence: IndexedDB s fallbackem na localStorage
import type { GhostSnapshot, GlobalStats, RunState } from '../types/game';
import { RUN_VERSION, levelXp } from '../engine/run';
import { FORT_SIZE } from '../engine/stats';

const DB_NAME = 'empires-of-synergy';
const STORE = 'kv';
let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') return resolve(null);
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

async function idbGet<T>(key: string): Promise<T | undefined> {
  const db = await openDb();
  if (!db) {
    const raw = localStorage.getItem(`eos_${key}`);
    return raw ? (JSON.parse(raw) as T) : undefined;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get(key);
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => resolve(undefined);
    } catch {
      resolve(undefined);
    }
  });
}

async function idbSet(key: string, value: unknown): Promise<void> {
  const db = await openDb();
  if (!db) {
    try {
      localStorage.setItem(`eos_${key}`, JSON.stringify(value));
    } catch {
      /* plné úložiště */
    }
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbDel(key: string): Promise<void> {
  const db = await openDb();
  if (!db) {
    localStorage.removeItem(`eos_${key}`);
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

// ---------------------------------------------------------------- aktivní výprava
function valid(r: RunState | undefined | null): RunState | undefined {
  if (r && r.version === 6 && Array.isArray(r.slots) && Array.isArray(r.stash)) r = migrate6(r);
  // nová křivka zkušeností: XP nesmí být pod začátkem aktuální úrovně
  if (r && typeof r.level === 'number') r = { ...r, xp: Math.max(r.xp ?? 0, levelXp(r.level)) };
  return r && r.version === RUN_VERSION && Array.isArray(r.slots) && Array.isArray(r.stash) ? r : undefined;
}

/** Věž 3 × 4 → 2 × 3: prvních 6 předmětů zůstane ve věži, zbytek jde do inventáře */
function migrate6(r: RunState): RunState {
  const items = r.slots.map((s) => s.item).filter(Boolean);
  const slots = Array.from({ length: FORT_SIZE }, (_, i) => ({ type: 'NORMAL' as const, item: items[i] ?? null }));
  const stash = [...r.stash.filter(Boolean), ...items.slice(FORT_SIZE)];
  return { ...r, version: RUN_VERSION, slots, stash, opponent: null, phase: r.phase === 'BATTLE' ? 'SHOP' : r.phase };
}

export async function loadRun(): Promise<RunState | undefined> {
  return valid(await idbGet<RunState>('run_v5'));
}

export function saveRun(run: RunState | null): Promise<void> {
  // zrcadlo v localStorage pro případ náhlého zavření (synchronní zápis)
  try {
    if (run) localStorage.setItem('eos_run_v5_backup', JSON.stringify(run));
    else localStorage.removeItem('eos_run_v5_backup');
  } catch {
    /* ignore */
  }
  return run ? idbSet('run_v5', run) : idbDel('run_v5');
}

export function loadRunBackup(): RunState | undefined {
  try {
    const raw = localStorage.getItem('eos_run_v5_backup');
    return raw ? valid(JSON.parse(raw) as RunState) : undefined;
  } catch {
    return undefined;
  }
}

// ---------------------------------------------------------------- archiv duchů
const GHOST_LIMIT = 80;

export async function loadGhosts(): Promise<GhostSnapshot[]> {
  return ((await idbGet<GhostSnapshot[]>('ghosts_v5')) ?? []).filter((g) => g.slots?.length === FORT_SIZE);
}

export async function addGhost(snap: GhostSnapshot): Promise<void> {
  const list = await loadGhosts();
  const filtered = list.filter((g) => g.id !== snap.id);
  filtered.push(snap);
  while (filtered.length > GHOST_LIMIT) filtered.shift();
  await idbSet('ghosts_v5', filtered);
}

// ---------------------------------------------------------------- statistiky
export function defaultStats(): GlobalStats {
  return {
    totalRuns: 0,
    victories: 0,
    bestWins: 0,
    highestBattleDamage: 0,
    nationPlays: {},
    hallOfFame: [],
  };
}

export async function loadStats(): Promise<GlobalStats> {
  const s = { ...defaultStats(), ...((await idbGet<GlobalStats>('stats_v5')) ?? {}) };
  s.hallOfFame = (s.hallOfFame ?? []).filter((h) => typeof h.wins === 'number');
  return s;
}

export async function saveStats(stats: GlobalStats): Promise<void> {
  await idbSet('stats_v5', stats);
}

// ---------------------------------------------------------------- nastavení
export function loadMuted(): boolean {
  return localStorage.getItem('eos_muted') === '1';
}

export function saveMuted(m: boolean): void {
  localStorage.setItem('eos_muted', m ? '1' : '0');
}

export function loadTutorialSeen(): boolean {
  return localStorage.getItem('eos_tutorial') === '1';
}

export function saveTutorialSeen(): void {
  localStorage.setItem('eos_tutorial', '1');
}
