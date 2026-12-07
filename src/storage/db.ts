// Perzistence: IndexedDB s fallbackem na localStorage
import type { GlobalStats, KingdomSnapshot, RunState } from '../types/game';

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
export async function loadRun(): Promise<RunState | undefined> {
  return idbGet<RunState>('activeRun');
}

export function saveRun(run: RunState | null): Promise<void> {
  // zrcadlo v localStorage pro případ náhlého zavření (synchronní zápis)
  try {
    if (run) localStorage.setItem('eos_activeRun_backup', JSON.stringify(run));
    else localStorage.removeItem('eos_activeRun_backup');
  } catch {
    /* ignore */
  }
  return run ? idbSet('activeRun', run) : idbDel('activeRun');
}

export function loadRunBackup(): RunState | undefined {
  try {
    const raw = localStorage.getItem('eos_activeRun_backup');
    return raw ? (JSON.parse(raw) as RunState) : undefined;
  } catch {
    return undefined;
  }
}

// ---------------------------------------------------------------- archiv duchů
const GHOST_LIMIT = 80;

export async function loadGhosts(): Promise<KingdomSnapshot[]> {
  return (await idbGet<KingdomSnapshot[]>('ghostArchive')) ?? [];
}

export async function addGhost(snap: KingdomSnapshot): Promise<void> {
  const list = await loadGhosts();
  const filtered = list.filter((g) => g.id !== snap.id);
  filtered.push(snap);
  while (filtered.length > GHOST_LIMIT) filtered.shift();
  await idbSet('ghostArchive', filtered);
}

// ---------------------------------------------------------------- statistiky
export function defaultStats(): GlobalStats {
  return {
    totalRuns: 0,
    victories: 0,
    bestEndlessStreak: 0,
    highestBattleDamage: 0,
    bestHit: 0,
    nationPlays: {},
    emperorTitle: false,
    hallOfFame: [],
  };
}

export async function loadStats(): Promise<GlobalStats> {
  return { ...defaultStats(), ...((await idbGet<GlobalStats>('globalStats')) ?? {}) };
}

export async function saveStats(stats: GlobalStats): Promise<void> {
  await idbSet('globalStats', stats);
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
