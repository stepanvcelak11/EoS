// Úspěchy – trvalé cíle napříč výpravami
import type { GlobalStats, RunState } from '../types/game';
import { ITEM_MAP } from './items';
import { NATIONS } from './nations';
import { unityCounts } from '../engine/stats';
import { WIN_GOAL, unlockedSlots } from '../engine/run';

export interface AchCtx {
  stats: GlobalStats;
  run: RunState | null;
  battle?: { won: boolean; damage: number; boss: boolean };
}

export interface AchDef {
  id: string;
  name: string;
  desc: string;
  art: string;
  test: (c: AchCtx) => boolean;
  /** volitelný průběh (aktuální / cíl) pro zobrazení */
  progress?: (s: GlobalStats) => [number, number];
}

const fortItems = (r: RunState) =>
  r.slots
    .slice(0, unlockedSlots(r))
    .map((s) => s.item)
    .filter((x): x is NonNullable<typeof x> => !!x);

const conquered = (s: GlobalStats) => new Set(s.hallOfFame.filter((h) => h.wins >= WIN_GOAL).map((h) => h.nationId)).size;

export const ACHIEVEMENTS: AchDef[] = [
  { id: 'first_blood', name: 'První krev', desc: 'Vyhrajte první bitvu.', art: 'swords', test: (c) => !!c.battle?.won },
  { id: 'five', name: 'Na vzestupu', desc: 'Dosáhněte 5 vítězství v jedné výpravě.', art: 'flag', test: (c) => (c.run?.wins ?? 0) >= 5 },
  { id: 'conquer', name: 'Dobyvatel', desc: `Dosáhněte ${WIN_GOAL} vítězství.`, art: 'trophy', test: (c) => (c.run?.wins ?? 0) >= WIN_GOAL },
  {
    id: 'flawless',
    name: 'Bez škrábnutí',
    desc: `Dosáhněte ${WIN_GOAL} vítězství bez jediné porážky.`,
    art: 'shield',
    test: (c) => !!c.run && c.run.wins >= WIN_GOAL && c.run.history.every((h) => h.won),
  },
  { id: 'endless15', name: 'Nekonečné tažení', desc: 'Dosáhněte 15 vítězství.', art: 'citadel', test: (c) => (c.run?.wins ?? 0) >= 15 },
  { id: 'endless25', name: 'Legenda kontinentu', desc: 'Dosáhněte 25 vítězství.', art: 'crown', test: (c) => (c.run?.wins ?? 0) >= 25 },
  { id: 'boss', name: 'Přemožitel šampionů', desc: 'Porazte šampiona v nekonečném tažení.', art: 'star_fort', test: (c) => !!c.battle?.won && c.battle.boss },
  { id: 'dmg1000', name: 'Dělostřelecká přehlídka', desc: 'Způsobte 1 000 poškození v jediné bitvě.', art: 'cannon', test: (c) => (c.battle?.damage ?? 0) >= 1000 },
  { id: 'dmg3000', name: 'Ohnivá bouře', desc: 'Způsobte 3 000 poškození v jediné bitvě.', art: 'burn', test: (c) => (c.battle?.damage ?? 0) >= 3000 },
  { id: 'star3', name: 'Mistr řemesla', desc: 'Mějte v pevnosti předmět se 3 hvězdami.', art: 'hammer', test: (c) => !!c.run && fortItems(c.run).some((i) => i.star >= 3) },
  { id: 'diamond', name: 'Klenot koruny', desc: 'Mějte v pevnosti diamantový předmět.', art: 'gem', test: (c) => !!c.run && fortItems(c.run).some((i) => ITEM_MAP[i.itemId]?.rarity === 'DIAMOND') },
  {
    id: 'unity',
    name: 'Jeden národ, jedna vůle',
    desc: 'Mějte v pevnosti 7 předmětů jednoho národa.',
    art: 'flag',
    test: (c) => !!c.run && Object.values(unityCounts(c.run.slots, unlockedSlots(c.run))).some((n) => n >= 7),
  },
  { id: 'full_fort', name: 'Plná posádka', desc: 'Obsaďte všech 12 pozic pevnosti.', art: 'fort', test: (c) => !!c.run && c.run.slots.every((s) => !!s.item) && unlockedSlots(c.run) >= 12 },
  { id: 'rich', name: 'Pokladník říše', desc: 'Mějte najednou 60 zlata.', art: 'gold', test: (c) => (c.run?.gold ?? 0) >= 60 },
  { id: 'rank2', name: 'Kapitánské lampasy', desc: 'Dokončete výpravu v hodnosti Kapitán.', art: 'tricorn', test: (c) => (c.stats.rankBeaten ?? -1) >= 2 },
  { id: 'rank5', name: 'Generál', desc: 'Dokončete výpravu v hodnosti Generál.', art: 'bearskin', test: (c) => (c.stats.rankBeaten ?? -1) >= 5 },
  { id: 'daily', name: 'Denní rozkaz', desc: 'Získejte v denní výzvě aspoň 5 vítězství.', art: 'scroll', test: (c) => Object.values(c.stats.dailyBest ?? {}).some((w) => w >= 5) },
  {
    id: 'nations3',
    name: 'Tři koruny',
    desc: 'Dobuďte (10 vítězství) se 3 různými národy.',
    art: 'crown',
    test: (c) => conquered(c.stats) >= 3,
    progress: (s) => [Math.min(3, conquered(s)), 3],
  },
  {
    id: 'nations_all',
    name: 'Pán světa',
    desc: 'Dobuďte se všemi národy.',
    art: 'map',
    test: (c) => conquered(c.stats) >= NATIONS.length,
    progress: (s) => [conquered(s), NATIONS.length],
  },
  {
    id: 'battles100',
    name: 'Ostřílený veterán',
    desc: 'Vyhrajte celkem 100 bitev.',
    art: 'musket',
    test: (c) => (c.stats.battlesWon ?? 0) >= 100,
    progress: (s) => [Math.min(100, s.battlesWon ?? 0), 100],
  },
  {
    id: 'runs10',
    name: 'Neúnavný',
    desc: 'Odehrajte 10 výprav.',
    art: 'wagon',
    test: (c) => c.stats.totalRuns >= 10,
    progress: (s) => [Math.min(10, s.totalRuns), 10],
  },
];

export const ACH_MAP: Record<string, AchDef> = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));

/** Vyhodnotí úspěchy a vrátí nové statistiky + nově odemčené */
export function checkAchievements(c: AchCtx): { stats: GlobalStats; unlocked: AchDef[] } {
  const have = c.stats.achievements ?? {};
  const unlocked = ACHIEVEMENTS.filter((a) => !have[a.id] && a.test(c));
  if (!unlocked.length) return { stats: c.stats, unlocked };
  const now = Date.now();
  return { stats: { ...c.stats, achievements: { ...have, ...Object.fromEntries(unlocked.map((a) => [a.id, now])) } }, unlocked };
}
