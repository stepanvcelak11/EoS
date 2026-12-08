// Uživatelská nastavení (ukládají se do localStorage)
import { useEffect, useState } from 'react';

export interface Settings {
  volume: number; // 0..1
  battleSpeed: 1 | 2 | 4;
  uiScale: number; // násobek automatického zvětšení (0.85–1.3)
  dmgNumbers: boolean;
  scoutReport: boolean;
  titleAnim: boolean;
  lowGfx: boolean;
}

const KEY = 'eos_settings';
const DEFAULTS: Settings = { volume: 0.8, battleSpeed: 1, uiScale: 1, dmgNumbers: true, scoutReport: false, titleAnim: true, lowGfx: false };

let current: Settings = load();
const subs = new Set<(s: Settings) => void>();

function load(): Settings {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    // v2: hlášení zvědů před bojem je ve výchozím stavu vypnuté
    if (!raw.v2) {
      raw.scoutReport = false;
      raw.v2 = true;
    }
    return { ...DEFAULTS, ...raw };
  } catch {
    return { ...DEFAULTS };
  }
}

export function getSettings(): Settings {
  return current;
}

export function setSettings(patch: Partial<Settings>): void {
  current = { ...current, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* ignore */
  }
  subs.forEach((f) => f(current));
}

export function resetSettings(): void {
  setSettings({ ...DEFAULTS });
}

export function onSettings(f: (s: Settings) => void): () => void {
  subs.add(f);
  return () => subs.delete(f);
}

export function useSettings(): Settings {
  const [s, set] = useState(current);
  useEffect(() => onSettings(set), []);
  return s;
}
