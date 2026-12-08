// Stavebnice předmětů: krátké pomocné funkce pro zápis efektů po hvězdách
import type { Fx, FxDo, FxFlags, FxPer, FxSel, FxStat, ItemDef, ItemStats, Kind, Rarity, Tag } from '../types/game';

export const E: Fx[] = [];
export const on = (when: Fx['on'], d: FxDo | FxDo[], o: Partial<Fx> = {}): Fx => ({ on: when, do: Array.isArray(d) ? d : [d], ...o });
export const add = (to: FxSel, stat: FxStat, v: number, perm = false, per?: FxPer): FxDo => ({ k: 'ADD', to, stat, v, ...(perm ? { perm: true } : {}), ...(per ? { per } : {}) });
export const trig = (to: FxSel, n = 1): FxDo => ({ k: 'TRIGGER', to, n });
export const apply = (st: 'burn' | 'poison' | 'bleed' | 'shock', v: number, per?: FxPer): FxDo => ({ k: 'APPLY', st, v, ...(per ? { per } : {}) });
export const deal = (v: number, per?: FxPer): FxDo => ({ k: 'DEAL', v, ...(per ? { per } : {}) });
export const shield = (v: number, pctHp = false, per?: FxPer): FxDo => ({ k: 'SHIELD', v, ...(pctHp ? { pctHp } : {}), ...(per ? { per } : {}) });
export const heal = (v: number, per?: FxPer): FxDo => ({ k: 'HEAL', v, ...(per ? { per } : {}) });
export const cdr = (to: FxSel, v: number): FxDo => ({ k: 'CDR', to, v });
export const cleanse = (v: number, pct = false): FxDo => ({ k: 'CLEANSE', v, ...(pct ? { pct } : {}) });
export const freeze = (n: number, sec: number): FxDo => ({ k: 'FREEZE', n, sec });
export const tick = (st: 'poison' | 'shock', n: number): FxDo => ({ k: 'TICK', st, n });
export const brk = (pct: number): FxDo => ({ k: 'BREAK', pct });
export const debuff = (to: FxSel, n: number, perm = false): FxDo => ({ k: 'DEBUFF', to, n, ...(perm ? { perm } : {}) });
export const gold = (v: number): FxDo => ({ k: 'GOLD', v });
export const xp = (v: number): FxDo => ({ k: 'XP', v });
export const sell = (v: number): FxDo => ({ k: 'SELL', v });
export const income = (v: number): FxDo => ({ k: 'INCOME', v });
export const potion = (n: number): FxDo => ({ k: 'POTION', n });
export const level = (v: number): FxDo => ({ k: 'LEVEL', v });
export const gain = (id: string, n = 1): FxDo => ({ k: 'GAIN', id, n });
export const restart = (n: number): FxDo => ({ k: 'RESTART', n });

type Tiers = [Fx[], Fx[], Fx[], Fx[]];
/** 4 úrovně se stejnou stavbou: f(hodnota, index úrovně 0–3) */
export const T4 = (vals: [number, number, number, number], f: (v: number, i: number) => Fx[]): Tiers => vals.map((v, i) => f(v, i)) as Tiers;
/** jen ★★ a ★★★ přidávají efekt (jako mnoho běžných předmětů originálu) */
export const late = (a: Fx[], b: Fx[]): Tiers => [E, E, a, b];
export const T = (a: Fx[], b: Fx[], c: Fx[], d: Fx[]): Tiers => [a, b, c, d];

const R: Record<string, Rarity> = { C: 'BRONZE', R: 'SILVER', E: 'GOLD', L: 'DIAMOND' };
const KIND_TAG: Record<Kind, Tag> = {
  SABRE: 'CAVALRY', PIKE: 'INFANTRY', AXE: 'INFANTRY', DAGGER: 'INFANTRY', MACE: 'INFANTRY', MUSKET: 'INFANTRY',
  CANNON: 'ARTILLERY', GRENADE: 'ARTILLERY', SHIELD: 'FORT', TOOL: 'TRADE',
  ORDER: 'MYSTIC', STAFF: 'MYSTIC', TALISMAN: 'MYSTIC', RING: 'MYSTIC', RELIC: 'MYSTIC',
};

export interface ItemSpec {
  id: string;
  name: string;
  art: string;
  /** C běžný, R vzácný, E epický, L legendární */
  r: 'C' | 'R' | 'E' | 'L';
  kind: Kind;
  price: number;
  st: ItemStats;
  fx?: Tiers;
  flags?: [FxFlags?, FxFlags?, FxFlags?, FxFlags?];
  flavor: string;
  tags?: Tag[];
  special?: 'SPECIAL' | 'CURSED' | 'FORGED';
}
export function item(p: ItemSpec): ItemDef {
  return {
    id: p.id,
    name: p.name,
    rarity: R[p.r],
    tags: p.tags ?? [KIND_TAG[p.kind]],
    cooldown: p.st.cd,
    actions: [],
    passives: [],
    art: p.art,
    flavor: p.flavor,
    kind: p.kind,
    st: p.st,
    fx: p.fx ?? [E, E, E, E],
    flags: p.flags,
    price: p.price,
    special: p.special,
  };
}
