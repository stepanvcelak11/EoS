// Výpočet efektivních hodnot předmětů v pevnosti (hvězdy, sousedé, pozice, národ, výsady)
import { ITEM_MAP, ITEM_NATION } from '../data/items';
import { NATION_MAP } from '../data/nations';
import { PERK_MAP } from '../data/choices';
import type { FortSlot, Fx, FxFlags, ItemDef, ItemStats, OwnedItem } from '../types/game';

export const FORT_COLS = 2;
export const FORT_ROWS = 3;
export const FORT_SIZE = FORT_COLS * FORT_ROWS;
export const MIN_COOLDOWN = 1; // jako Oaken Tower: časovač nejméně 1 s

/** Celá věž je otevřená od začátku (jako v Oaken Tower); úroveň ji neomezuje */
export function slotsForLevel(_level: number, nationId: string): number {
  const delta = NATION_MAP[nationId]?.slotDelta ?? 0;
  return Math.max(2, Math.min(FORT_SIZE, FORT_SIZE + delta));
}

/** Růst životů za úroveň podle originálu: zhruba +30 % až +50 % za úroveň do 15 000,
 *  pak +850 a postupně méně (nejméně +450) */
const HP_GROWTH = [0.3, 0.36, 0.42, 0.47, 0.5, 0.5, 0.48, 0.37];
/** Měřítko vůči originálu (naše předměty mají zatím menší čísla) */
export const HP_SCALE = 1;
const HP_TABLE: number[] = (() => {
  const t = [0, 500];
  for (let l = 2; l <= 200; l++) {
    const prev = t[l - 1];
    if (prev < 15000) t.push(prev * (1 + (HP_GROWTH[l - 2] ?? 0.3)));
    else t.push(prev + Math.max(450, 850 - 50 * (l - 1 - t.findIndex((x) => x >= 15000))));
  }
  return t;
})();
/** Dočasně zmírněný tvar křivky (exponent < 1), dokud předměty nemají čísla z originálu (pak 1) */
export const HP_CURVE_EXP = 1;
export function baseHpForLevel(level: number): number {
  const t = HP_TABLE[Math.max(1, Math.min(200, level))];
  return Math.round(500 * Math.pow(t / 500, HP_CURVE_EXP) * HP_SCALE);
}

/** Sousední pozice: vlevo, vpravo, nad, pod (index = patro*2 + sloupec, patro 0 = přízemí) */
export function neighbors(idx: number, unlocked: number): number[] {
  const col = idx % FORT_COLS;
  const out: number[] = [];
  if (col > 0) out.push(idx - 1);
  if (col < FORT_COLS - 1) out.push(idx + 1);
  out.push(idx + FORT_COLS);
  out.push(idx - FORT_COLS);
  return out.filter((n) => n >= 0 && n < unlocked);
}

/** Pořadí věže: index = patro*2 + sloupec, patro 0 = přízemí. „Vlevo/vpravo“ = předchozí/další předmět v tomto pořadí. */
export function selTargets(ctx: { slots: FortSlot[]; unlocked: number }, idx: number, sel: string, natOf: (i: number) => string[], kindOf: (i: number) => string | undefined, statOf?: (i: number, k: string) => number): number[] {
  const occ: number[] = [];
  for (let i = 0; i < Math.min(ctx.unlocked, ctx.slots.length); i++) if (ctx.slots[i]?.item && !ITEM_MAP[ctx.slots[i].item!.itemId]?.potion) occ.push(i);
  const myNat = natOf(idx);
  let base = sel;
  let natOnly = false;
  if (base.startsWith('one:')) base = base.slice(4);
  if (base.endsWith('Nat') && base !== 'nat') {
    natOnly = true;
    base = base.slice(0, -3);
  }
  const sameNat = (i: number) => natOf(i).some((n) => myNat.includes(n));
  let out: number[];
  switch (base) {
    case 'self': out = [idx]; break;
    case 'left': out = occ.filter((i) => i < idx && (!natOnly || sameNat(i))).slice(-1); break;
    case 'right': out = occ.filter((i) => i > idx && (!natOnly || sameNat(i))).slice(0, 1); break;
    case 'above': out = occ.filter((i) => i === idx + FORT_COLS); break;
    case 'below': out = occ.filter((i) => i === idx - FORT_COLS); break;
    case 'adj': out = occ.filter((i) => neighbors(idx, ctx.unlocked).includes(i)); break;
    case 'all': out = occ; break;
    case 'others': out = occ.filter((i) => i !== idx); break;
    case 'nat': out = occ.filter(sameNat); break;
    case 'natOthers': out = occ.filter((i) => i !== idx && sameNat(i)); break;
    default:
      if (base.startsWith('kind:')) out = occ.filter((i) => kindOf(i) === base.slice(5));
      else if (base.startsWith('kindOthers:')) out = occ.filter((i) => i !== idx && kindOf(i) === base.slice(11));
      else if (base.startsWith('adjKind:')) out = occ.filter((i) => neighbors(idx, ctx.unlocked).includes(i) && kindOf(i) === base.slice(8));
      else if (base.startsWith('has:')) out = occ.filter((i) => (statOf?.(i, base.slice(4)) ?? 0) > 0);
      else out = [];
  }
  if (natOnly && !['left', 'right'].includes(base)) out = out.filter(sameNat);
  return out;
}

/** Komu předmět na pozici idx pomáhá svou polohou (efekty na sousedy, vlevo, vpravo, nad, pod) */
export function givesTo(ctx: { slots: FortSlot[]; unlocked: number }, idx: number): number[] {
  const it = ctx.slots[idx]?.item;
  if (!it) return [];
  const d = ITEM_MAP[it.itemId];
  const fx = d?.fx?.[it.star - 1] ?? [];
  const natOf = (i: number) => (ctx.slots[i]?.item ? itemNations(ctx.slots[i].item!) : []);
  const kindOf = (i: number) => (ctx.slots[i]?.item ? ITEM_MAP[ctx.slots[i].item!.itemId]?.kind : undefined);
  const out = new Set<number>();
  for (const f of fx)
    for (const x of f.do) {
      const to = 'to' in x ? x.to : null;
      if (!to) continue;
      const b = to.replace(/^one:/, '').replace(/Nat$/, '');
      if (['left', 'right', 'above', 'below', 'adj'].includes(b)) selTargets(ctx, idx, to, natOf, kindOf).forEach((n) => out.add(n));
    }
  out.delete(idx);
  return [...out];
}

export interface EffItem {
  idx: number;
  item: OwnedItem;
  def: ItemDef;
  star: number;
  cooldown: number | null;
  dmg: number;
  /** 0–1+ (nad 1 = jistý kritický zásah) */
  crit: number;
  burn: number;
  poison: number;
  bleed: number;
  shock: number;
  block: number;
  heal: number;
  /** spuštění navíc při každém nabití */
  multi: number;
  /** kolikrát předmět ukradne životy (50 % poškození) */
  lifesteal: number;
  charges: number | null;
  fx: Fx[];
  flags: FxFlags;
  /** trvale získané max. životy */
  maxHp: number;
  /** zvýšení poškození šoku */
  shockDmg: number;
  /** zvláštní pozice: štít a regenerace na začátku boje */
  startShield: number;
  startRegen: number;
  /** Pozice dělostřelectva: projektily navíc (po 10 poškození) */
  projectiles: number;
  /** Pozice noci: kolikrát se spustí efekty začátku boje */
  startTimes: number;
  /** Pozice vitality: léčení zvyšuje max. životy */
  vitality: boolean;
  bonuses: string[];
}

export interface FortContext {
  slots: FortSlot[];
  unlocked: number;
  nationId: string;
  perks: string[];
  gold: number;
  /** aktuální den (plošné bonusy pozic rostou každé 3 dny) */
  day?: number;
}

/** Národy, ke kterým se předmět počítá (vlastní sada + Pečeť spojenectví) */
/** Druhy pro podmíněné pozice */
export const MELEE_KINDS: string[] = ['SABRE', 'PIKE', 'AXE', 'DAGGER', 'MACE'];
export const RANGED_KINDS: string[] = ['MUSKET', 'CANNON', 'GRENADE'];
export const MAGIC_KINDS: string[] = ['ORDER', 'STAFF'];

export function itemNations(item: OwnedItem): string[] {
  const n = ITEM_NATION[item.itemId];
  const out = n && !n.startsWith('n:') ? [n] : [];
  if (item.mods?.nation && !out.includes(item.mods.nation)) out.push(item.mods.nation);
  for (const n of item.mods?.nations ?? []) if (!out.includes(n)) out.push(n);
  return out;
}

/** Násobek základních hodnot podle hvězd (jako v originále: každá hvězda dvojnásobek) */
export function starScale(star: number): number {
  return Math.pow(2, Math.max(0, star - 1));
}

/** Hodnoty předmětu podle hvězdy (bez pevnosti) */
export function baseStats(def: ItemDef, star: number): Required<ItemStats> {
  const st = def.st ?? {};
  const m = starScale(star);
  return {
    dmg: (st.dmg ?? 0) * m,
    cd: st.cd ?? 0,
    crit: (st.crit ?? 0) * m,
    burn: (st.burn ?? 0) * m,
    poison: (st.poison ?? 0) * m,
    bleed: (st.bleed ?? 0) * m,
    shock: (st.shock ?? 0) * m,
    block: (st.block ?? 0) * m,
    heal: (st.heal ?? 0) * m,
    multi: st.multi ?? 0,
    lifesteal: st.lifesteal ?? 0,
    charges: st.charges ?? 0,
  };
}

export function itemFlags(def: ItemDef, star: number): FxFlags {
  return def.flags?.[star - 1] ?? {};
}

export function computeItem(ctx: FortContext, idx: number): EffItem | null {
  const slot = ctx.slots[idx];
  if (!slot?.item || idx >= ctx.unlocked) return null;
  const item = slot.item;
  const def = ITEM_MAP[item.itemId];
  if (!def || def.potion || def.chest) return null;
  const star = item.star;
  const b = baseStats(def, star);
  const nation = NATION_MAP[ctx.nationId];
  const perks = ctx.perks.map((p) => PERK_MAP[p]).filter(Boolean);
  const bonuses: string[] = [];
  let { dmg, crit, burn, poison, bleed, shock, block, heal, multi, lifesteal } = b;
  let charges = b.charges || 0;
  let cdPct = 0;
  let cdSec = 0;
  let dmgPct = 0;
  let startShield = 0;
  let startRegen = 0;
  let maxHp = 0;

  // trvalé zisky a lektvary
  const m = item.mods;
  if (m) {
    dmg += m.dmg ?? 0;
    crit += m.crit ?? 0;
    block += m.shield ?? 0;
    heal += m.heal ?? 0;
    burn += m.burn ?? 0;
    poison += m.poison ?? 0;
    bleed += m.bleed ?? 0;
    shock += m.shock ?? 0;
    multi += m.multi ?? 0;
    charges += charges > 0 ? (m.charges ?? 0) : 0;
    if (m.lifesteal && !lifesteal) lifesteal = 1;
    if (m.cd) cdPct += m.cd / 100;
    if (m.cdSec) cdSec += m.cdSec;
    maxHp += m.maxHp ?? 0;
    const parts = [
      m.dmg && `${m.dmg > 0 ? '+' : ''}${Math.round(m.dmg)} poškození`,
      m.crit && `+${Math.round(m.crit)} % krit.`,
      m.shield && `+${Math.round(m.shield)} štítu`,
      m.heal && `+${Math.round(m.heal)} léčení`,
      m.cd && `−${m.cd} % časovače`,
      m.cdSec && `−${m.cdSec} s časovače`,
      m.burn && `+${m.burn} hoření`,
      m.poison && `+${m.poison} jedu`,
      m.bleed && `+${m.bleed} krvácení`,
      m.shock && `+${m.shock} šoku`,
      m.multi && `+${m.multi} opakování`,
      m.charges && `+${m.charges} nábojů`,
      m.maxHp && `+${Math.round(m.maxHp)} max. životů`,
      m.shockDmg && `+${m.shockDmg} poškození šoku`,
      m.lifesteal && 'upíří léčení',
    ].filter(Boolean);
    if (parts.length) bonuses.push(`Trvale získáno: ${parts.join(', ')}`);
  }

  // zvláštní pozice (plošné bonusy rostou každé 3 dny podle aktuálního dne)
  const g3 = Math.floor(Math.max(1, ctx.day ?? 1) / 3);
  const timed = !!b.cd;
  let slotPct = 0;
  let projectiles = 0;
  let startTimes = 1;
  let vitality = false;
  switch (slot.type) {
    case 'DMG': if (dmg > 0) { dmg += 8 + 3 * g3; bonuses.push(`Pozice síly +${8 + 3 * g3} poškození`); } break;
    case 'SHIELD': if (block > 0) { block += 10 + 5 * g3; bonuses.push(`Pozice hradby +${10 + 5 * g3} štítu`); } break;
    case 'CRIT': if (dmg > 0) { crit += 25; bonuses.push('Pozice přesnosti +25 % krit.'); } break;
    case 'MULTI': if (timed) { multi += 1; bonuses.push('Pozice ozvěny +1 opakování'); } break;
    case 'HEAL': if (timed) { heal += 8 + 3 * g3; bonuses.push(`Pozice léčení +${8 + 3 * g3} léčení`); } break;
    case 'LIFESTEAL': if (dmg > 0) { lifesteal = Math.max(1, lifesteal); bonuses.push('Pozice krve: upíří léčení'); } break;
    case 'BURN': if (timed) { burn += 2 + g3; bonuses.push(`Pozice ohně +${2 + g3} Hoření`); } break;
    case 'POISON': if (timed) { poison += 1 + g3; bonuses.push(`Pozice jedu +${1 + g3} Jedu`); } break;
    case 'BLEED': if (timed) { bleed += 1 + g3; bonuses.push(`Pozice ostří +${1 + g3} Krvácení`); } break;
    case 'SHOCK': if (timed) { const v = 1 + Math.floor(g3 / 2); shock += v; bonuses.push(`Pozice blesku +${v} Šoku`); } break;
    case 'MELEE': if (def.kind && MELEE_KINDS.includes(def.kind) && dmg > 0) { dmgPct += 0.25; bonuses.push('Chladné zbraně +25 % poškození'); } break;
    case 'ARTILLERY': if (def.kind && RANGED_KINDS.includes(def.kind) && timed) { projectiles += 2; bonuses.push('Dělostřelectvo: +2 projektily po 10 poškození'); } break;
    case 'MAGIC': if (def.kind && MAGIC_KINDS.includes(def.kind)) { slotPct += 0.25; bonuses.push('Pozice magie +25 % hodnot'); } break;
    case 'NIGHT': startTimes = 2; bonuses.push('Pozice noci: efekty začátku boje 2×'); break;
    case 'VITALITY': vitality = true; bonuses.push('Pozice vitality: léčení zvyšuje max. životy'); break;
    case 'FROG': {
      const kinds = new Set<string>();
      ctx.slots.forEach((sl, i) => { const k = sl.item && i < ctx.unlocked ? ITEM_MAP[sl.item.itemId]?.kind : undefined; if (k) kinds.add(k); });
      slotPct += 0.05 * kinds.size;
      bonuses.push(`Žabí pozice +${kinds.size * 5} % hodnot (${kinds.size} druhů)`);
      break;
    }
    default: break;
  }
  if (slotPct) {
    if (dmg > 0) dmgPct += slotPct;
    block *= 1 + slotPct;
    heal *= 1 + slotPct;
    burn *= 1 + slotPct;
    poison *= 1 + slotPct;
    bleed *= 1 + slotPct;
    shock *= 1 + slotPct;
  }

  // národ a výsady
  if (nation) {
    for (const t of def.tags) if (nation.tagDmgPct?.[t] && dmg > 0) dmgPct += nation.tagDmgPct[t]!;
    if (def.tags.length && b.cd) {
      const vals = def.tags.map((t) => nation.tagCdPct?.[t] ?? 0);
      cdPct += vals.reduce((x, y) => (Math.abs(y) > Math.abs(x) ? y : x), 0);
    }
    if (nation.bronzeCdPct && def.rarity === 'BRONZE' && b.cd) cdPct += nation.bronzeCdPct;
    if (nation.isolatedDmgPct && neighbors(idx, ctx.unlocked).every((n) => !ctx.slots[n]?.item) && dmg > 0) {
      dmgPct += nation.isolatedDmgPct;
      bonuses.push(`Bez sousedů +${Math.round(nation.isolatedDmgPct * 100)} % poškození`);
    }
    if (nation.shieldPct) block *= 1 + nation.shieldPct;
    if (nation.healPct) heal *= 1 + nation.healPct;
    if (nation.burnPct) burn *= 1 + nation.burnPct;
    if (nation.poisonPct) poison *= 1 + nation.poisonPct;
    if (nation.multiPct && b.cd && nation.multiPct >= 1) multi += Math.floor(nation.multiPct);
  }
  for (const pk of perks) {
    if (pk.dmgFlat && dmg > 0) dmg += pk.dmgFlat * 5;
    if (pk.burnPct) burn *= 1 + pk.burnPct;
    if (pk.poisonPct) poison *= 1 + pk.poisonPct;
    if (pk.cdPct && b.cd) cdPct += pk.cdPct;
    if (pk.critPct && dmg > 0) crit += pk.critPct * 100;
  }

  // jednota národa
  const myNations = itemNations(item);
  if (myNations.length) {
    const counts = unityCounts(ctx.slots, ctx.unlocked);
    const cnt = Math.max(...myNations.map((n) => counts[n] ?? 0));
    const pct = unityPct(cnt);
    if (pct > 0) {
      if (dmg > 0) dmgPct += pct;
      block *= 1 + pct;
      heal *= 1 + pct;
      burn *= 1 + pct;
      poison *= 1 + pct;
    }
  }

  dmg = Math.round(dmg * (1 + dmgPct));
  let cooldown: number | null = null;
  if (b.cd) cooldown = Math.max(MIN_COOLDOWN, (b.cd / Math.max(0.5, 1 + cdPct) - cdSec) * (m?.cdMult ?? 1));

  return {
    idx,
    item,
    def,
    star,
    cooldown,
    dmg,
    crit: crit / 100,
    burn: Math.round(burn),
    poison: Math.round(poison),
    bleed: Math.round(bleed),
    shock: Math.round(shock),
    block: Math.round(block),
    heal: Math.round(heal),
    multi: Math.round(multi),
    lifesteal,
    charges: charges > 0 ? charges : null,
    fx: def.fx?.[star - 1] ?? [],
    flags: itemFlags(def, star),
    maxHp,
    shockDmg: m?.shockDmg ?? 0,
    startShield: Math.round(startShield),
    startRegen: Math.round(startRegen),
    projectiles,
    startTimes,
    vitality,
    bonuses,
  };
}

export function computeFort(ctx: FortContext): EffItem[] {
  const out: EffItem[] = [];
  for (let i = 0; i < Math.min(ctx.unlocked, ctx.slots.length); i++) {
    const e = computeItem(ctx, i);
    if (e) out.push(e);
  }
  return out;
}

export function computeMaxHp(ctx: FortContext, level: number, bonusMaxHp: number): number {
  const nation = NATION_MAP[ctx.nationId];
  const perks = ctx.perks.map((p) => PERK_MAP[p]).filter(Boolean);
  let hp = baseHpForLevel(level) + bonusMaxHp + (nation?.maxHpFlat ?? 0);
  for (const e of computeFort(ctx)) hp += e.maxHp;
  let pct = nation?.maxHpPct ?? 0;
  for (const p of perks) {
    hp += p.maxHpFlat ?? 0;
    pct += p.maxHpPct ?? 0;
  }
  return Math.round(hp * (1 + pct));
}

/** Hrubý odhad síly pevnosti (pro AI rozmístění a přehled) */
export function fortPower(ctx: FortContext): number {
  let p = 0;
  for (const e of computeFort(ctx)) {
    const cd = e.cooldown ?? 0;
    if (cd > 0) {
      const rate = (1 + e.multi) / cd;
      p += rate * (e.dmg * (1 + Math.min(1, e.crit)) + e.block * 0.7 + e.heal * 0.8 + e.burn * 6 + e.poison * 8 + e.bleed * 4 + e.shock * 10) + e.fx.length * 8;
    }
    p += e.startShield * 0.04 + e.maxHp * 0.03;
  }
  return p;
}

export function hasDamage(def: ItemDef): boolean {
  return (def.st?.dmg ?? 0) > 0;
}

/** Prahy jednoty národa (věž má 6 pozic): 2 předměty +10 %, 4 předměty +20 %, 6 předmětů +30 % */
export const UNITY_TIERS: [number, number][] = [
  [6, 0.3],
  [4, 0.2],
  [2, 0.1],
];
export function unityPct(count: number): number {
  for (const [n, p] of UNITY_TIERS) if (count >= n) return p;
  return 0;
}
/** Počet předmětů každého národa v odemčené části pevnosti */
export function unityCounts(slots: FortSlot[], unlocked: number): Record<string, number> {
  const out: Record<string, number> = {};
  slots.forEach((s, i) => {
    if (!s.item || i >= unlocked) return;
    for (const n of itemNations(s.item)) out[n] = (out[n] ?? 0) + 1;
  });
  return out;
}
