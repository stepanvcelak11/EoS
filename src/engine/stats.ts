// Výpočet efektivních hodnot předmětů v pevnosti (hvězdy, sousedé, pozice, národ, výsady)
import { ITEM_MAP, ITEM_NATION, defAtStar, starMult } from '../data/items';
import { NATION_MAP } from '../data/nations';
import { PERK_MAP } from '../data/choices';
import type { FortSlot, ItemDef, ItemHook, OwnedItem, Tag } from '../types/game';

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
export const HP_SCALE = 0.3;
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
export const HP_CURVE_EXP = 0.65;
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

/** Komu předmět na pozici idx pomáhá svou polohou (sousedé, řada, celá věž) */
export function givesTo(ctx: { slots: FortSlot[]; unlocked: number }, idx: number): number[] {
  const it = ctx.slots[idx]?.item;
  if (!it) return [];
  const d = defAtStar(ITEM_MAP[it.itemId], it.star);
  const out = new Set<number>();
  const nbs = neighbors(idx, ctx.unlocked);
  for (const p of d.passives) {
    if (p.k.startsWith('ADJ_')) nbs.forEach((n) => out.add(n));
    if (p.k === 'ABOVE_DMG' && idx + FORT_COLS < ctx.unlocked) out.add(idx + FORT_COLS);
    if (p.k === 'BELOW_SHIELD' && idx - FORT_COLS >= 0) out.add(idx - FORT_COLS);
    if (p.k.startsWith('ROW_')) for (let i = 0; i < ctx.unlocked; i++) if (i !== idx && Math.floor(i / FORT_COLS) === Math.floor(idx / FORT_COLS)) out.add(i);
  }
  for (const h of d.hooks ?? []) if (h.do.endsWith('_ADJ') || h.do === 'TRIGGER_ADJ') nbs.forEach((n) => out.add(n));
  out.delete(idx);
  return [...out].filter((n) => ctx.slots[n]?.item);
}

export interface EffItem {
  idx: number;
  item: OwnedItem;
  def: ItemDef;
  cooldown: number | null;
  dmg: number;
  shield: number;
  heal: number;
  burn: number;
  poison: number;
  regen: number;
  bleed: number;
  shock: number;
  /** podíl poškození, který předmět vrátí jako léčení (upíří léčení) */
  lifesteal: number;
  /** max. počet výstřelů za boj (náboje) */
  charges: number | null;
  slow: number;
  haste: number;
  charge: number;
  trigger: boolean;
  triggerTag?: Tag;
  grow: number;
  growAdj: number;
  cleanse: number;
  bash: number;
  crit: number;
  /** šance na dvojnásobný štít / léčení (výsady Ochranitel, Vyvolený) */
  supportCrit: number;
  multi: number;
  furnaceBurn: number;
  startShield: number;
  startRegen: number;
  startHasteAll: number;
  maxHp: number;
  /** jedinečné schopnosti s hodnotami podle hvězd */
  hooks: ItemHook[];
  bonuses: string[]; // lidsky čitelné zdroje bonusů
}

export interface FortContext {
  slots: FortSlot[];
  unlocked: number;
  nationId: string;
  perks: string[];
  gold: number;
}

function has(def: ItemDef, k: string): boolean {
  return def.actions.some((a) => a.k === k);
}

function actionVal(def: ItemDef, k: string): number {
  return def.actions.filter((a) => a.k === k).reduce((s, a) => s + a.v, 0);
}

/** Národy, ke kterým se předmět počítá (vlastní sada + Pečeť spojenectví) */
export function itemNations(item: OwnedItem): string[] {
  const n = ITEM_NATION[item.itemId];
  const out = n && !n.startsWith('n:') ? [n] : [];
  if (item.mods?.nation && !out.includes(item.mods.nation)) out.push(item.mods.nation);
  return out;
}

const fmt1 = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
const pl = (n: number) => (n === 1 ? 'předmět' : n < 5 ? 'předměty' : 'předmětů');

/** Maximální počet započtených bitev u Veteránů */
export const VET_CAP = 12;

export function computeItem(ctx: FortContext, idx: number): EffItem | null {
  const slot = ctx.slots[idx];
  if (!slot?.item || idx >= ctx.unlocked) return null;
  const item = slot.item;
  const baseDef = ITEM_MAP[item.itemId];
  if (!baseDef) return null;
  const star = item.star;
  const def = defAtStar(baseDef, star);
  const R = def.rarity;
  const nation = NATION_MAP[ctx.nationId];
  const perks = ctx.perks.map((p) => PERK_MAP[p]).filter(Boolean);
  const vetPass = def.passives.find((p) => p.k === 'VETERAN');
  const vetPct = vetPass ? (Math.min(VET_CAP, item.vet ?? 0) * vetPass.v * starMult(star, 'pct', R)) / 100 : 0;
  const F = starMult(star, 'flat', R) * (1 + vetPct);
  const P = starMult(star, 'pct', R);
  const D = starMult(star, 'dur', R);
  const bonuses: string[] = [];
  if (vetPct > 0) bonuses.push(`Veterán (${item.vet} bitev) +${Math.round(vetPct * 100)} %`);
  const adjMult = nation?.adjacencyMult ?? 1;

  let dmg = actionVal(def, 'DMG') * F;
  let shield = actionVal(def, 'SHIELD') * F;
  let heal = actionVal(def, 'HEAL') * F;
  let burn = actionVal(def, 'BURN') * F;
  let poison = actionVal(def, 'POISON') * F;
  let regen = actionVal(def, 'REGEN') * F;
  let bleed = actionVal(def, 'BLEED') * F;
  let shock = actionVal(def, 'SHOCK') * F;
  let lifesteal = def.passives.some((p) => p.k === 'LIFESTEAL') ? 0.5 : 0;
  let cdSec = 0;
  const slow = actionVal(def, 'SLOW') * D;
  const haste = actionVal(def, 'HASTE_ADJ') * D;
  const charge = actionVal(def, 'CHARGE_ADJ') * D;
  const grow = actionVal(def, 'GROW') * F;
  const growAdj = actionVal(def, 'GROW_ADJ') * F;
  const cleanse = actionVal(def, 'CLEANSE') * F;
  const bash = actionVal(def, 'BASH') * bashMult(star) * (1 + vetPct);
  const trig = def.actions.find((a) => a.k === 'TRIGGER_ADJ');
  let crit = 0;
  let multi = 0;
  let cdPct = 0;
  let dmgPct = 0;
  let startShield = 0;
  let startRegen = 0;
  let startHasteAll = 0;
  let maxHp = 0;
  let furnaceBurn = 0;

  const myNations = itemNations(item);
  const battles = item.vet ?? 0;
  for (const p of def.passives) {
    if (p.k === 'CRIT') crit += (p.v / 100) * P;
    if (p.k === 'MULTI') multi += (p.v / 100) * P;
    if (p.k === 'START_SHIELD') startShield += p.v * F;
    if (p.k === 'START_REGEN') startRegen += p.v * F;
    if (p.k === 'START_HASTE_ALL') startHasteAll += p.v * D;
    if (p.k === 'MAXHP') maxHp += p.v * F;
    if (p.k === 'SHIELD_PER_GOLD') startShield += p.v * F * Math.min(ctx.gold, 40);
    if (p.k === 'TAG_COUNT_SHIELD' && p.tag && shield > 0) {
      let n = 0;
      ctx.slots.forEach((s, i) => {
        if (i !== idx && i < ctx.unlocked && s.item && ITEM_MAP[s.item.itemId].tags.includes(p.tag!)) n++;
      });
      if (n > 0) {
        shield += p.v * F * n;
        bonuses.push(`+${Math.round(p.v * F * n)} štítu za ${n} ${pl(n)}`);
      }
    }
    if (p.k === 'NATION_DMG' && dmg > 0 && myNations.length) {
      let n = 0;
      ctx.slots.forEach((s, i) => {
        if (i !== idx && i < ctx.unlocked && s.item && itemNations(s.item).some((x) => myNations.includes(x))) n++;
      });
      if (n > 0) {
        dmg += p.v * F * n;
        bonuses.push(`Bratrství: +${Math.round(p.v * F * n)} poškození za ${n} ${pl(n)} národa`);
      }
    }
    if (p.k === 'TAG_COUNT_DMG' && p.tag && dmg > 0) {
      let n = 0;
      ctx.slots.forEach((s, i) => {
        if (i !== idx && i < ctx.unlocked && s.item && ITEM_MAP[s.item.itemId].tags.includes(p.tag!)) n++;
      });
      if (n > 0) {
        dmg += p.v * F * n;
        bonuses.push(`+${p.v * F * n} poškození za ${n} ${pl(n)}`);
      }
    }
  }

  // lektvary: trvalá vylepšení předmětu
  const m = item.mods;
  if (m) {
    if (m.dmg && dmg > 0) dmg += m.dmg;
    if (m.crit && dmg > 0) crit += m.crit / 100;
    if (m.shield && shield > 0) shield += m.shield;
    else if (m.shield) startShield += m.shield;
    if (m.heal && heal > 0) heal += m.heal;
    if (m.cd && def.cooldown) cdPct += m.cd / 100;
    if (m.cdSec && def.cooldown) cdSec += m.cdSec;
    if (m.burn) burn += m.burn;
    if (m.poison) poison += m.poison;
    if (m.bleed) bleed += m.bleed;
    if (m.shock) shock += m.shock;
    if (m.multi) multi += m.multi;
    if (m.lifesteal) lifesteal = 0.5;
    const parts = [
      m.dmg && `+${m.dmg} poškození`,
      m.crit && `+${m.crit} % krit.`,
      m.shield && `+${m.shield} štítu`,
      m.heal && `+${m.heal} léčení`,
      m.cd && `−${m.cd} % časovače`,
      m.cdSec && `−${m.cdSec} s časovače`,
      m.burn && `+${m.burn} hoření`,
      m.poison && `+${m.poison} jedu`,
      m.bleed && `+${m.bleed} krvácení`,
      m.shock && `+${m.shock} šoku`,
      m.multi && `+${m.multi} opakování`,
      m.lifesteal && 'upíří léčení',
    ].filter(Boolean);
    if (parts.length) bonuses.push(`Lektvary: ${parts.join(', ')}`);
  }

  // Odkaz předků: trvalý růst po každé bitvě (bez omezení)
  if (battles > 0) {
    for (const p of def.passives) {
      const g = p.v * starMult(star, 'flat', R) * battles;
      if (p.k === 'GAIN_MAXHP') maxHp += g;
      else if (p.k === 'GAIN_SHIELD') startShield += g;
      else if (p.k === 'GAIN_HEAL' && heal > 0) heal += g;
      else if (p.k === 'GAIN_DMG' && dmg > 0) dmg += g;
      else continue;
      bonuses.push(`Odkaz (${battles} bitev): +${Math.round(g)}`);
    }
  }

  // pozice
  switch (slot.type) {
    case 'POWDER':
      if (dmg > 0) {
        dmg += 6 * F;
        bonuses.push(`Prachárna +${6 * F} poškození`);
      }
      break;
    case 'BASTION':
      startShield += 20 * F;
      bonuses.push(`Bašta +${20 * F} štítu na začátku`);
      break;
    case 'ARSENAL':
      cdPct += 0.15;
      bonuses.push('Zbrojnice −15 % časovače');
      break;
    case 'CHAPEL':
      startRegen += 3 * F;
      bonuses.push(`Kaple +${3 * F} Regenerace`);
      break;
    case 'BELFRY':
      multi += 0.25;
      bonuses.push('Zvonice +25 % opakování');
      break;
    case 'FURNACE':
      furnaceBurn += 2;
      bonuses.push('Výheň +2 Hoření za výstřel');
      break;
    case 'APOTHECARY':
      if (def.cooldown) {
        poison += F;
        bonuses.push(`Travičská dílna +${fmt1(F)} Jed za výstřel`);
      }
      break;
    case 'WATCH':
      if (dmg > 0) {
        crit += 0.15;
        bonuses.push('Hláska +15 % krit.');
      }
      break;
    case 'ROD':
      if (def.cooldown) {
        shock += F;
        bonuses.push(`Hromosvod +${fmt1(F)} Šok za výstřel`);
      }
      break;
    case 'INFIRMARY':
      if (heal > 0) {
        heal += 6 * F;
        bonuses.push(`Ošetřovna +${fmt1(6 * F)} léčení`);
      } else {
        startRegen += 2 * F;
        bonuses.push(`Ošetřovna +${fmt1(2 * F)} Regenerace`);
      }
      break;
    case 'BARRACKS':
      maxHp += 40 * F;
      bonuses.push(`Kasárna +${fmt1(40 * F)} max. životů`);
      break;
    default:
      break;
  }

  // sousedé
  const nbs = neighbors(idx, ctx.unlocked);
  let occupiedNbs = 0;
  for (const n of nbs) {
    const ns = ctx.slots[n];
    if (!ns?.item) continue;
    occupiedNbs++;
    const nd = defAtStar(ITEM_MAP[ns.item.itemId], ns.item.star);
    const nF = starMult(ns.item.star, 'flat', nd.rarity);
    const nP = starMult(ns.item.star, 'pct', nd.rarity);
    for (const p of nd.passives) {
      const v = p.v * adjMult;
      if (p.k === 'ADJ_DMG' && dmg > 0) {
        dmg += Math.round(v * nF);
        bonuses.push(`${nd.name}: +${Math.round(v * nF)} poškození`);
      } else if (p.k === 'ADJ_TAG_DMG' && dmg > 0 && p.tag && def.tags.includes(p.tag)) {
        dmg += Math.round(v * nF);
        bonuses.push(`${nd.name}: +${Math.round(v * nF)} poškození`);
      } else if (p.k === 'ADJ_CD' && def.cooldown) {
        cdPct += (v / 100) * nP;
        bonuses.push(`${nd.name}: −${Math.round(v * nP)} % časovače`);
      } else if (p.k === 'ADJ_TAG_CD' && def.cooldown && p.tag && def.tags.includes(p.tag)) {
        cdPct += (v / 100) * nP;
        bonuses.push(`${nd.name}: −${Math.round(v * nP)} % časovače`);
      } else if (p.k === 'ADJ_SHIELD' && shield > 0) {
        shield += Math.round(v * nF);
        bonuses.push(`${nd.name}: +${Math.round(v * nF)} štítu`);
      } else if (p.k === 'ADJ_CRIT' && dmg > 0) {
        crit += (v / 100) * nP;
        bonuses.push(`${nd.name}: +${Math.round(v * nP)} % kritického zásahu`);
      } else if (p.k === 'ADJ_TAG_CRIT' && dmg > 0 && p.tag && def.tags.includes(p.tag)) {
        crit += (v / 100) * nP;
        bonuses.push(`${nd.name}: +${Math.round(v * nP)} % kritického zásahu`);
      } else if (p.k === 'ADJ_NATION_CD' && def.cooldown && itemNations(ns.item).some((x) => myNations.includes(x))) {
        cdPct += (v / 100) * nP;
        bonuses.push(`${nd.name} (stejný národ): −${Math.round(v * nP)} % časovače`);
      } else if (p.k === 'ADJ_MULTI' && def.cooldown) {
        multi += (v / 100) * nP;
        bonuses.push(`${nd.name}: +${Math.round(v * nP)} % opakovaného výstřelu`);
      } else if (p.k === 'ABOVE_DMG' && n === idx - FORT_COLS && dmg > 0) {
        dmg += Math.round(v * nF);
        bonuses.push(`${nd.name} (pod): +${Math.round(v * nF)} poškození`);
      } else if (p.k === 'BELOW_SHIELD' && n === idx + FORT_COLS && shield > 0) {
        shield += Math.round(v * nF);
        bonuses.push(`${nd.name} (nad): +${Math.round(v * nF)} štítu`);
      }
    }
  }

  // celopevnostní
  ctx.slots.forEach((s, i) => {
    if (!s.item || i >= ctx.unlocked) return;
    const gd = defAtStar(ITEM_MAP[s.item.itemId], s.item.star);
    for (const p of gd.passives) {
      const sp = starMult(s.item.star, 'pct', gd.rarity);
      const name = gd.name;
      if (p.k === 'GLOBAL_DMG_PCT' && dmg > 0) dmgPct += (p.v / 100) * sp;
      if (p.k === 'ALL_CD' && def.cooldown) {
        cdPct += (p.v / 100) * sp;
        bonuses.push(`${name}: −${Math.round(p.v * sp)} % časovače`);
      }
      if (p.k === 'ALL_CRIT' && dmg > 0) {
        crit += (p.v / 100) * sp;
        bonuses.push(`${name}: +${Math.round(p.v * sp)} % kritického zásahu`);
      }
      if (p.k === 'ROW_CD' && def.cooldown && i !== idx && Math.floor(i / FORT_COLS) === Math.floor(idx / FORT_COLS)) {
        cdPct += (p.v / 100) * sp;
        bonuses.push(`${name} (patro): −${Math.round(p.v * sp)} % časovače`);
      }
    }
  });

  // národ
  if (nation) {
    for (const t of def.tags) {
      if (nation.tagDmgPct?.[t] && dmg > 0) dmgPct += nation.tagDmgPct[t]!;
    }
    if (def.tags.length && def.cooldown) {
      // nejsilnější (v absolutní hodnotě) úprava časovače ze štítků předmětu
      const vals = def.tags.map((t) => nation.tagCdPct?.[t] ?? 0);
      cdPct += vals.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0);
    }
    if (nation.bronzeCdPct && def.rarity === 'BRONZE' && def.cooldown) cdPct += nation.bronzeCdPct;
    if (nation.isolatedDmgPct && occupiedNbs === 0 && dmg > 0) {
      dmgPct += nation.isolatedDmgPct;
      bonuses.push(`Bez sousedů +${Math.round(nation.isolatedDmgPct * 100)} % poškození`);
    }
    if (nation.shieldPct) {
      shield *= 1 + nation.shieldPct;
      startShield *= 1 + nation.shieldPct;
    }
    if (nation.healPct) heal *= 1 + nation.healPct;
    if (nation.regenPct) {
      regen *= 1 + nation.regenPct;
      startRegen *= 1 + nation.regenPct;
    }
    if (nation.burnPct) burn *= 1 + nation.burnPct;
    if (nation.poisonPct) poison *= 1 + nation.poisonPct;
    if (nation.multiPct && def.cooldown) multi += nation.multiPct;
  }
  for (const pk of perks) {
    if (pk.dmgFlat && dmg > 0) dmg += pk.dmgFlat;
    if (pk.burnPct) burn *= 1 + pk.burnPct;
    if (pk.poisonPct) poison *= 1 + pk.poisonPct;
    if (pk.cdPct && def.cooldown) cdPct += pk.cdPct;
    if (pk.critPct && dmg > 0) crit += pk.critPct;
    if (pk.multiPct && def.cooldown) multi += pk.multiPct;
  }

  // jednota národa: více předmětů stejného národa v pevnosti se navzájem posiluje
  if (myNations.length) {
    const counts = unityCounts(ctx.slots, ctx.unlocked);
    const cnt = Math.max(...myNations.map((n) => counts[n] ?? 0));
    const pct = unityPct(cnt);
    if (pct > 0) {
      if (dmg > 0) dmgPct += pct;
      shield *= 1 + pct;
      startShield *= 1 + pct;
      heal *= 1 + pct;
      burn *= 1 + pct;
      poison *= 1 + pct;
      regen *= 1 + pct;
      bonuses.push(`Jednota národa (${cnt} předměty) +${Math.round(pct * 100)} %`);
    }
  }

  dmg = Math.round(dmg * (1 + dmgPct));
  let cooldown: number | null = null;
  if (def.cooldown) cooldown = Math.max(MIN_COOLDOWN, def.cooldown / Math.max(0.5, 1 + cdPct) - cdSec);

  return {
    idx,
    item,
    def,
    cooldown,
    dmg,
    shield: Math.round(shield),
    heal: Math.round(heal),
    burn: Math.round(burn),
    poison: Math.round(poison),
    regen: Math.round(regen),
    bleed: Math.round(bleed),
    shock: Math.round(shock),
    lifesteal,
    charges: def.charges ?? null,
    slow,
    haste,
    charge,
    trigger: !!trig,
    triggerTag: trig?.tag,
    grow,
    growAdj,
    cleanse,
    bash,
    crit: Math.min(1, crit),
    supportCrit: Math.min(1, perks.reduce((a, pk) => a + (pk.shieldCrit && shield > 0 ? pk.shieldCrit : 0) + (pk.healCrit && heal > 0 ? pk.healCrit : 0), 0)),
    multi,
    furnaceBurn,
    startShield: Math.round(startShield),
    startRegen: Math.round(startRegen),
    startHasteAll,
    maxHp: maxHp + (item.mods?.maxHp ?? 0),
    hooks: scaleHooks(def, star),
    bonuses,
  };
}

const DUR_DO = new Set(['CHARGE', 'CHARGE_ADJ', 'CHARGE_ALL', 'HASTE', 'HASTE_ADJ', 'HASTE_ALL', 'SLOW']);
const COUNT_DO = new Set(['FIRE', 'TRIGGER_ADJ', 'TRIGGER_RANDOM']);
/** Hodnoty jedinečných schopností podle hvězd */
export function scaleHooks(def: ItemDef, star: number): ItemHook[] {
  if (!def.hooks?.length) return [];
  const R = def.rarity;
  return def.hooks.map((h) => {
    if (COUNT_DO.has(h.do)) return h;
    const m = DUR_DO.has(h.do) ? starMult(star, 'dur', R) : h.do === 'CRIT_UP' ? starMult(star, 'pct', R) : starMult(star, 'flat', R);
    const v = h.v * m;
    return { ...h, v: v < 3 ? Math.round(v * 10) / 10 : Math.round(v) };
  });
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
      p += rate * (e.dmg * (1 + e.crit) + e.shield * 0.7 + e.heal * 0.8 + e.burn * 2.4 + e.poison * 4 + e.regen * 5 + e.grow * 6 + e.slow * 4 + e.haste * 5 + e.charge * 6 + e.bash * 0.45 + (e.trigger ? 12 : 0));
    }
    p += e.startShield * 0.04 + e.startRegen * 0.4 + e.maxHp * 0.03;
    // pasivní podpora: hodnota je už promítnutá do sousedů
  }
  return p;
}

export function hasDamage(def: ItemDef): boolean {
  return has(def, 'DMG') || has(def, 'BASH');
}

/** Protiútok roste s hvězdou rychleji než procentní bonusy */
export function bashMult(star: number): number {
  return star === 1 ? 1 : star === 2 ? 1.75 : 2.5;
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
