// Herní režimy: hodnosti obtížnosti a denní výzva
import { NATIONS } from './nations';
import { NEUTRAL_SETS } from './items';
import { Rng, hashString } from '../utils/rng';

/** Modifikátory výpravy (sčítají se z hodnosti a denní výzvy) */
export interface RunMods {
  /** násobek životů soupeřů */
  hpMult: number;
  /** soupeři jsou simulováni o tolik dní napřed */
  dayAhead: number;
  /** změna počtu životů (srdcí) na startu */
  lifeDelta: number;
  /** změna denního příjmu zlata */
  incomeDelta: number;
  /** zlato navíc na startu */
  startGold: number;
  /** změna max. životů vlastní pevnosti v % */
  playerHpPct: number;
  /** přehození obchodu zdarma každý den */
  dailyRerolls: number;
}

export const NO_MODS: RunMods = { hpMult: 1, dayAhead: 0, lifeDelta: 0, incomeDelta: 0, startGold: 0, playerHpPct: 0, dailyRerolls: 0 };

export function combineMods(...list: Partial<RunMods>[]): RunMods {
  const m = { ...NO_MODS };
  for (const p of list) {
    m.hpMult *= p.hpMult ?? 1;
    m.dayAhead += p.dayAhead ?? 0;
    m.lifeDelta += p.lifeDelta ?? 0;
    m.incomeDelta += p.incomeDelta ?? 0;
    m.startGold += p.startGold ?? 0;
    m.playerHpPct += p.playerHpPct ?? 0;
    m.dailyRerolls += p.dailyRerolls ?? 0;
  }
  return m;
}

export interface RankDef {
  id: number;
  name: string;
  /** co tato hodnost přidává oproti předchozí */
  adds: string;
  mods: Partial<RunMods>;
}

/** Hodnosti – každá zahrnuje i postihy všech nižších */
export const RANKS: RankDef[] = [
  { id: 0, name: 'Rekrut', adds: 'Základní obtížnost.', mods: {} },
  { id: 1, name: 'Poručík', adds: 'Soupeři mají +10 % životů.', mods: { hpMult: 1.1 } },
  { id: 2, name: 'Kapitán', adds: 'Začínáte s o 2 srdce méně.', mods: { lifeDelta: -2 } },
  { id: 3, name: 'Major', adds: 'Soupeři jsou o den napřed ve vývoji.', mods: { dayAhead: 1 } },
  { id: 4, name: 'Plukovník', adds: 'Denní příjem −1 zlato.', mods: { incomeDelta: -1 } },
  { id: 5, name: 'Generál', adds: 'Soupeři mají dalších +15 % životů.', mods: { hpMult: 1.15 } },
];

export const MAX_RANK = RANKS.length - 1;

export function rankMods(rank: number): RunMods {
  return combineMods(...RANKS.slice(0, Math.max(0, Math.min(MAX_RANK, rank)) + 1).map((r) => r.mods));
}

/** Textový souhrn modifikátorů */
export function describeMods(m: RunMods): string[] {
  const out: string[] = [];
  if (m.hpMult !== 1) out.push(`Soupeři ${m.hpMult > 1 ? '+' : '−'}${Math.round(Math.abs(m.hpMult - 1) * 100)} % životů`);
  if (m.dayAhead) out.push(`Soupeři o ${m.dayAhead} ${m.dayAhead === 1 ? 'den' : 'dny'} napřed`);
  if (m.lifeDelta) out.push(`${m.lifeDelta > 0 ? '+' : '−'}${Math.abs(m.lifeDelta)} srdce na startu`);
  if (m.incomeDelta) out.push(`${m.incomeDelta > 0 ? '+' : '−'}${Math.abs(m.incomeDelta)} zlato denně`);
  if (m.startGold) out.push(`+${m.startGold} zlata na startu`);
  if (m.playerHpPct) out.push(`Pevnost ${m.playerHpPct > 0 ? '+' : '−'}${Math.abs(m.playerHpPct)} % životů`);
  if (m.dailyRerolls) out.push(`${m.dailyRerolls}× přehození obchodu zdarma denně`);
  return out;
}

// ---------------------------------------------------------------------------
// Denní výzva
// ---------------------------------------------------------------------------

export interface DailyModDef {
  id: string;
  name: string;
  desc: string;
  art: string;
  mods: Partial<RunMods>;
}

export const DAILY_MODS: DailyModDef[] = [
  { id: 'gold_rush', name: 'Zlatá horečka', desc: '+2 zlata denně, ale soupeři mají +15 % životů.', art: 'goldmine', mods: { incomeDelta: 2, hpMult: 1.15 } },
  { id: 'veterans', name: 'Ostřílení protivníci', desc: 'Soupeři jsou o den napřed, vy máte +2 srdce.', art: 'swords', mods: { dayAhead: 1, lifeDelta: 2 } },
  { id: 'glass', name: 'Křehké hradby', desc: 'Pevnost má −20 % životů, na startu +6 zlata.', art: 'wall', mods: { playerHpPct: -20, startGold: 6 } },
  { id: 'free_market', name: 'Volný trh', desc: 'Každý den 1 přehození obchodu zdarma, soupeři +10 % životů.', art: 'stall', mods: { dailyRerolls: 1, hpMult: 1.1 } },
  { id: 'bulwark', name: 'Den hradeb', desc: 'Pevnost má +25 % životů, příjem −1 zlato denně.', art: 'watchtower', mods: { playerHpPct: 25, incomeDelta: -1 } },
  { id: 'last_stand', name: 'Poslední bašta', desc: 'Jen polovina srdcí, soupeři ale mají −10 % životů.', art: 'heart', mods: { lifeDelta: -5, hpMult: 0.9 } },
  { id: 'war_chest', name: 'Válečná pokladna', desc: '+10 zlata na startu, soupeři o den napřed.', art: 'chest', mods: { startGold: 10, dayAhead: 1 } },
];

export interface DailyParams {
  key: string;
  label: string;
  seed: number;
  nationId: string;
  pool: string[];
  mod: DailyModDef;
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function dailyKey(d = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function dailyParams(d = new Date()): DailyParams {
  const key = dailyKey(d);
  const seed = hashString(`eos-daily-${key}`) >>> 0;
  const rng = new Rng(seed);
  const ids = rng.shuffle(NATIONS.map((n) => n.id));
  const nationId = ids[0];
  const neutral = rng.pick(Object.keys(NEUTRAL_SETS));
  return {
    key,
    label: `${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()}`,
    seed,
    nationId,
    pool: [...ids.slice(0, 8), neutral],
    mod: rng.pick(DAILY_MODS),
  };
}
