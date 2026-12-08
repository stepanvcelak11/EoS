// Průběh výpravy: zlato, úrovně, obchod se zamykáním, batoh, pevnost, slučování 3 kopií, volby a výsledky bojů
import { ITEMS, ITEM_MAP, RARITY_COST, copiesOf } from '../data/items';
import { NATION_MAP } from '../data/nations';
import { CHOICE_MAP, ENCOUNTERS, ENCOUNTER_DAYS, PERKS, PERK_MAP, SHIPMENTS } from '../data/choices';
import type { EncounterEffect, FortSlot, ItemDef, OwnedItem, Rarity, RunState, ShopOffer, SideSetup, SlotType, Star } from '../types/game';
import { Rng, uid } from '../utils/rng';
import { FORT_SIZE, computeFort, computeMaxHp, slotsForLevel } from './stats';

export const RUN_VERSION = 5;
export const XP_COST = 4;
export const XP_GAIN = 4;
export const REROLL_COST = 1;
export const WIN_GOAL = 10;
export const BASE_STASH = 8;
export const START_LIVES = 10;
export const MAX_LEVEL = 10;
export const LEVEL_XP = [0, 0, 4, 10, 18, 28, 40, 54, 70, 88, 108]; // kumulativní XP pro úroveň 1..10
export const AGE_NAMES = ['Věk objevů', 'Koloniální věk', 'Věk pevností', 'Průmyslový věk', 'Císařský věk'];

export function ageName(level: number): string {
  return AGE_NAMES[Math.min(4, Math.floor((level - 1) / 2))];
}

export const RARITY_ODDS: Record<number, Record<Rarity, number>> = {
  1: { BRONZE: 90, SILVER: 10, GOLD: 0, DIAMOND: 0 },
  2: { BRONZE: 78, SILVER: 22, GOLD: 0, DIAMOND: 0 },
  3: { BRONZE: 62, SILVER: 32, GOLD: 6, DIAMOND: 0 },
  4: { BRONZE: 48, SILVER: 38, GOLD: 13, DIAMOND: 1 },
  5: { BRONZE: 38, SILVER: 40, GOLD: 19, DIAMOND: 3 },
  6: { BRONZE: 30, SILVER: 40, GOLD: 24, DIAMOND: 6 },
  7: { BRONZE: 22, SILVER: 38, GOLD: 30, DIAMOND: 10 },
  8: { BRONZE: 18, SILVER: 36, GOLD: 33, DIAMOND: 13 },
  9: { BRONZE: 15, SILVER: 33, GOLD: 36, DIAMOND: 16 },
  10: { BRONZE: 12, SILVER: 30, GOLD: 38, DIAMOND: 20 },
};

export type Loc = { area: 'fort' | 'stash'; idx: number };

export interface ActionResult {
  state: RunState;
  ok: boolean;
  message?: string;
  sound?: 'drop' | 'fusion' | 'coin' | 'error' | 'sell' | 'levelup' | 'reroll' | 'click';
  fusedStar?: Star;
}

const fail = (state: RunState, message: string): ActionResult => ({ state, ok: false, message, sound: 'error' });

export function levelForXp(xp: number): number {
  let lvl = 1;
  for (let l = 1; l <= MAX_LEVEL; l++) if (xp >= LEVEL_XP[l]) lvl = l;
  return lvl;
}

export function xpToNext(state: RunState): { have: number; need: number } | null {
  if (state.level >= MAX_LEVEL) return null;
  return { have: state.xp - LEVEL_XP[state.level], need: LEVEL_XP[state.level + 1] - LEVEL_XP[state.level] };
}

function rngFor(state: RunState, salt: number): Rng {
  return new Rng((state.seed ^ Math.imul(state.day + 31, 2654435761) ^ Math.imul(salt + 7, 40503)) >>> 0);
}

export function unlockedSlots(state: Pick<RunState, 'level' | 'nationId'>): number {
  return slotsForLevel(state.level, state.nationId);
}

export function fortContext(state: RunState) {
  return { slots: state.slots, unlocked: unlockedSlots(state), nationId: state.nationId, perks: state.perks, gold: state.gold };
}

export function maxHpOf(state: RunState): number {
  return computeMaxHp(fortContext(state), state.level, state.bonusMaxHp);
}

export function perkSum<K extends keyof (typeof PERKS)[number]>(state: Pick<RunState, 'perks'>, key: K): number {
  return state.perks.reduce((s, p) => s + ((PERK_MAP[p]?.[key] as number | undefined) ?? 0), 0);
}

export function shopSize(state: RunState): number {
  return 5 + (state.level >= 5 ? 1 : 0) + perkSum(state, 'shopBonus');
}

export function hasInterest(state: RunState): boolean {
  return !!NATION_MAP[state.nationId]?.interest || state.perks.some((p) => PERK_MAP[p]?.interest);
}

export interface IncomeBreakdown {
  base: number;
  level: number;
  nation: number;
  items: number;
  interest: number;
  total: number;
}

/** Předměty s efektem „na začátku dne“ fungují z pevnosti i z batohu */
function dayPassiveSum(state: RunState, kind: 'DAY_GOLD' | 'DAY_XP'): number {
  let sum = 0;
  const all: (OwnedItem | null)[] = [...state.slots.map((s, i) => (i < unlockedSlots(state) ? s.item : null)), ...state.stash];
  for (const it of all) {
    if (!it) continue;
    const def = ITEM_MAP[it.itemId];
    for (const p of def.passives) if (p.k === kind) sum += p.v * copiesMult(it.star);
  }
  return sum;
}

function copiesMult(star: Star): number {
  return star === 1 ? 1 : star === 2 ? 2 : 4;
}

export function computeIncome(state: RunState): IncomeBreakdown {
  const base = 10;
  const level = state.level;
  const nation = NATION_MAP[state.nationId]?.dayGold ?? 0;
  const items = dayPassiveSum(state, 'DAY_GOLD');
  const interest = hasInterest(state) ? Math.min(4, Math.floor(state.gold / 5)) : 0;
  return { base, level, nation, items, interest, total: Math.max(3, base + level + nation + items + interest) };
}

function itemAllowed(state: RunState, def: ItemDef): boolean {
  const banned = NATION_MAP[state.nationId]?.bannedTags ?? [];
  return !def.tags.some((t) => banned.includes(t));
}

function biasWeight(state: RunState, def: ItemDef): number {
  let w = 1;
  const nation = NATION_MAP[state.nationId];
  if (nation && def.tags.some((t) => nation.favoredTags.includes(t))) w += 0.5;
  // lehké vychýlení k tomu, co už vlastníte
  for (const s of state.slots) if (s.item && ITEM_MAP[s.item.itemId].tags.some((t) => def.tags.includes(t))) w += 0.12;
  // kopie vlastněných předmětů (usnadňuje slučování)
  const owned = [...state.slots.map((s) => s.item), ...state.stash].some((x) => x?.itemId === def.id && x.star < 3);
  if (owned) w += 0.4;
  return w;
}

export function rollShop(state: RunState, rng: Rng): ShopOffer[] {
  const keep = state.shop.filter((o) => o.frozen && !o.sold);
  const out: ShopOffer[] = [...keep];
  const odds = RARITY_ODDS[Math.min(10, state.level)];
  const rarities: Rarity[] = ['BRONZE', 'SILVER', 'GOLD', 'DIAMOND'];
  let guard = 0;
  while (out.length < shopSize(state) && guard++ < 50) {
    const rarity = rng.weighted(rarities, (r) => odds[r]);
    const pool = ITEMS.filter((i) => i.rarity === rarity && itemAllowed(state, i));
    if (!pool.length) continue;
    const def = rng.weighted(pool, (d) => biasWeight(state, d));
    out.push({ uid: uid('o'), itemId: def.id, price: RARITY_COST[def.rarity], frozen: false, sold: false });
  }
  return out;
}

function emptySlots(): FortSlot[] {
  return Array.from({ length: FORT_SIZE }, () => ({ type: 'NORMAL' as SlotType, item: null }));
}

export function newOwned(itemId: string, star: Star = 1): OwnedItem {
  return { uid: uid('it'), itemId, star, sellBonus: 0 };
}

export function createRun(nationId: string, seed?: number): RunState {
  const s = seed ?? Math.floor(Math.random() * 2 ** 31);
  const rng = new Rng(s);
  const nation = NATION_MAP[nationId];
  const slots = emptySlots();
  // dvě náhodné speciální pozice v pevnosti
  const special: SlotType[] = ['POWDER', 'BASTION', 'ARSENAL', 'CHAPEL', 'BELFRY', 'FURNACE'];
  const posA = rng.int(1, 3);
  slots[posA].type = rng.pick(special);
  const posB = rng.int(5, 7);
  slots[posB].type = rng.pick(special.filter((x) => x !== slots[posA].type));
  let state: RunState = {
    version: RUN_VERSION,
    runId: uid('run'),
    seed: s,
    nationId,
    day: 1,
    gold: 0,
    xp: 0,
    level: 1,
    wins: 0,
    lives: START_LIVES + (nation?.startLives ?? 0),
    maxLivesBonus: 0,
    bonusMaxHp: 0,
    endless: false,
    victoryShown: false,
    slots,
    stash: Array.from({ length: BASE_STASH + (nation?.stashBonus ?? 0) }, () => null),
    shop: [],
    rerollCount: 0,
    freeRerollsLeft: 0,
    perks: [],
    pendingChoice: null,
    queuedShipments: 0,
    history: [],
    phase: 'SHOP',
    opponent: null,
    bestBattleDamage: 0,
    totalDamage: 0,
    lastIncome: 0,
  };
  const income = computeIncome(state);
  state.gold = income.total + 2 + (nation?.startGold ?? 0);
  state.lastIncome = income.total;
  state.shop = rollShop(state, rngFor(state, 1));
  // výběr výsady na začátku
  const perkPool = rng.shuffle(PERKS.map((p) => p.id));
  state.pendingChoice = { kind: 'PERK', options: perkPool.slice(0, 3) };
  return state;
}

// ---------------------------------------------------------------------------
// Pomocné funkce pro předměty
// ---------------------------------------------------------------------------

export function getAt(state: RunState, loc: Loc): OwnedItem | null {
  if (loc.area === 'fort') return state.slots[loc.idx]?.item ?? null;
  return state.stash[loc.idx] ?? null;
}

function setAt(state: RunState, loc: Loc, item: OwnedItem | null): void {
  if (loc.area === 'fort') state.slots[loc.idx] = { ...state.slots[loc.idx], item };
  else state.stash[loc.idx] = item;
}

function cloneState(state: RunState): RunState {
  return { ...state, slots: state.slots.map((s) => ({ ...s })), stash: [...state.stash], shop: state.shop.map((o) => ({ ...o })), perks: [...state.perks] };
}

function allLocs(state: RunState): Loc[] {
  const out: Loc[] = [];
  const un = unlockedSlots(state);
  for (let i = 0; i < un; i++) out.push({ area: 'fort', idx: i });
  for (let i = 0; i < state.stash.length; i++) out.push({ area: 'stash', idx: i });
  return out;
}

export function firstFreeStash(state: RunState): number {
  return state.stash.findIndex((x) => !x);
}

export function firstFreeFort(state: RunState): number {
  const un = unlockedSlots(state);
  for (let i = 0; i < un; i++) if (!state.slots[i].item) return i;
  return -1;
}

/** Sloučí trojice stejných předmětů (stejná hvězda). Mutuje stav. Vrací nejvyšší dosaženou hvězdu. */
function resolveFusions(state: RunState): Star | undefined {
  let best: Star | undefined;
  let changed = true;
  while (changed) {
    changed = false;
    const groups = new Map<string, Loc[]>();
    for (const loc of allLocs(state)) {
      const it = getAt(state, loc);
      if (!it || it.star >= 3) continue;
      const k = `${it.itemId}|${it.star}`;
      const g = groups.get(k) ?? [];
      g.push(loc);
      groups.set(k, g);
    }
    for (const [, locs] of groups) {
      if (locs.length < 3) continue;
      const trio = [...locs.filter((l) => l.area === 'fort'), ...locs.filter((l) => l.area === 'stash')].slice(0, 3);
      const items = trio.map((l) => getAt(state, l)!);
      const star = (items[0].star + 1) as Star;
      const merged: OwnedItem = { uid: uid('it'), itemId: items[0].itemId, star, sellBonus: items.reduce((s, i) => s + i.sellBonus, 0) };
      trio.forEach((l) => setAt(state, l, null));
      setAt(state, trio[0], merged);
      best = !best || star > best ? star : best;
      changed = true;
      break;
    }
  }
  return best;
}

/** Zjistí, zda by koupě dalšího kusu vytvořila trojici (lze koupit i s plným batohem) */
export function wouldFuse(state: RunState, itemId: string): boolean {
  let n = 0;
  for (const loc of allLocs(state)) {
    const it = getAt(state, loc);
    if (it && it.itemId === itemId && it.star === 1) n++;
  }
  return n >= 2;
}

export function sellValue(it: OwnedItem): number {
  return Math.max(1, Math.floor((ITEM_MAP[it.itemId].rarity ? RARITY_COST[ITEM_MAP[it.itemId].rarity] : 1) * copiesOf(it.star) * 0.5) + it.sellBonus);
}

// ---------------------------------------------------------------------------
// Akce hráče
// ---------------------------------------------------------------------------

export function buyOffer(state: RunState, offerUid: string, target?: Loc): ActionResult {
  const offer = state.shop.find((o) => o.uid === offerUid);
  if (!offer || offer.sold) return fail(state, 'Nabídka už není k dispozici.');
  if (state.gold < offer.price) return fail(state, 'Nemáte dost zlata.');
  const next = cloneState(state);
  const item = newOwned(offer.itemId, 1);
  let loc: Loc | null = null;
  if (target) {
    if (target.area === 'fort' && target.idx >= unlockedSlots(state)) return fail(state, 'Tato pozice pevnosti je zatím zamčená.');
    if (!getAt(next, target)) loc = target;
  }
  if (!loc) {
    const fs = firstFreeStash(next);
    if (fs >= 0) loc = { area: 'stash', idx: fs };
  }
  if (!loc) {
    if (!wouldFuse(next, offer.itemId)) return fail(state, 'Batoh je plný. Prodejte nebo umístěte předmět.');
    // dočasně přidáme na konec batohu a hned sloučíme
    next.stash.push(item);
    const star = resolveFusions(next);
    next.stash = next.stash.slice(0, state.stash.length);
    next.gold -= offer.price;
    next.shop = next.shop.map((o) => (o.uid === offerUid ? { ...o, sold: true, frozen: false } : o));
    return { state: next, ok: true, sound: 'fusion', fusedStar: star, message: `${ITEM_MAP[offer.itemId].name} sloučen na ${'★'.repeat(star ?? 2)}!` };
  }
  setAt(next, loc, item);
  next.gold -= offer.price;
  next.shop = next.shop.map((o) => (o.uid === offerUid ? { ...o, sold: true, frozen: false } : o));
  const star = resolveFusions(next);
  return {
    state: next,
    ok: true,
    sound: star ? 'fusion' : 'drop',
    fusedStar: star,
    message: star ? `${ITEM_MAP[offer.itemId].name} sloučen na ${'★'.repeat(star)}!` : undefined,
  };
}

export function moveItem(state: RunState, from: Loc, to: Loc): ActionResult {
  if (from.area === to.area && from.idx === to.idx) return { state, ok: true };
  const a = getAt(state, from);
  if (!a) return fail(state, 'Zde není žádný předmět.');
  if (to.area === 'fort' && to.idx >= unlockedSlots(state)) return fail(state, 'Tato pozice je zamčená – postupte na vyšší úroveň.');
  if (to.area === 'stash' && to.idx >= state.stash.length) return fail(state, 'Neplatné místo.');
  const next = cloneState(state);
  const b = getAt(next, to);
  // sloučení přetažením na stejný předmět stejné hvězdy (potřeba třetího kusu jinde)
  setAt(next, to, a);
  setAt(next, from, b);
  const star = resolveFusions(next);
  return { state: next, ok: true, sound: star ? 'fusion' : 'drop', fusedStar: star };
}

export function sellItem(state: RunState, loc: Loc): ActionResult {
  const it = getAt(state, loc);
  if (!it) return fail(state, 'Zde není žádný předmět.');
  const next = cloneState(state);
  const v = sellValue(it);
  setAt(next, loc, null);
  next.gold += v;
  return { state: next, ok: true, sound: 'sell', message: `${ITEM_MAP[it.itemId].name} prodán za ${v} zl.` };
}

export function reroll(state: RunState): ActionResult {
  const free = state.freeRerollsLeft > 0;
  if (!free && state.gold < REROLL_COST) return fail(state, 'Nemáte dost zlata na přehození.');
  const next = cloneState(state);
  if (free) next.freeRerollsLeft--;
  else next.gold -= REROLL_COST;
  next.rerollCount++;
  next.shop = rollShop(next, rngFor(next, 100 + next.rerollCount));
  return { state: next, ok: true, sound: 'reroll' };
}

export function toggleFreeze(state: RunState, offerUid: string): RunState {
  return { ...state, shop: state.shop.map((o) => (o.uid === offerUid && !o.sold ? { ...o, frozen: !o.frozen } : o)) };
}

function applyLevel(state: RunState): void {
  const lvl = levelForXp(state.xp);
  if (lvl > state.level) {
    state.queuedShipments += lvl - state.level;
    state.level = lvl;
  }
}

export function buyXp(state: RunState): ActionResult {
  if (state.level >= MAX_LEVEL) return fail(state, 'Dosáhli jste nejvyšší úrovně.');
  if (state.gold < XP_COST) return fail(state, 'Nemáte dost zlata.');
  const next = cloneState(state);
  const before = next.level;
  next.gold -= XP_COST;
  next.xp += XP_GAIN;
  applyLevel(next);
  promoteChoice(next);
  const up = next.level > before;
  return {
    state: next,
    ok: true,
    sound: up ? 'levelup' : 'coin',
    message: up ? `Úroveň ${next.level}! Nová pozice v pevnosti, víc životů, lepší zboží a zásilka z metropole.` : undefined,
  };
}

/** Nastaví další čekající volbu (zásilky z metropole) */
function promoteChoice(state: RunState): void {
  if (state.pendingChoice || state.queuedShipments <= 0) return;
  state.queuedShipments--;
  const rng = rngFor(state, 300 + state.level * 7 + state.queuedShipments);
  const count = NATION_MAP[state.nationId]?.extraShipmentChoice ? 4 : 3;
  const pool = SHIPMENTS.filter((s) => (s.minLevel ?? 1) <= state.level);
  const opts: string[] = [];
  while (opts.length < count && pool.length) {
    const p = rng.weighted(pool, (s) => (s.weight ?? 1) * (1 + (s.minLevel ?? 1) * 0.25));
    opts.push(p.id);
    pool.splice(pool.indexOf(p), 1);
  }
  state.pendingChoice = { kind: 'SHIPMENT', options: opts };
}

function randomItemOf(rng: Rng, state: RunState, rarity: Rarity | 'ANY', tag?: string): ItemDef | null {
  let pool = ITEMS.filter((i) => (rarity === 'ANY' || i.rarity === rarity) && itemAllowed(state, i) && (!tag || i.tags.includes(tag as never)));
  if (!pool.length) pool = ITEMS.filter((i) => itemAllowed(state, i));
  return pool.length ? rng.pick(pool) : null;
}

function giveItem(state: RunState, item: OwnedItem): boolean {
  const fs = firstFreeStash(state);
  if (fs >= 0) {
    state.stash[fs] = item;
    resolveFusions(state);
    return true;
  }
  const ff = firstFreeFort(state);
  if (ff >= 0) {
    state.slots[ff] = { ...state.slots[ff], item };
    resolveFusions(state);
    return true;
  }
  state.gold += sellValue(item);
  return false;
}

function applyEffects(state: RunState, effects: EncounterEffect[], rng: Rng): string[] {
  const msgs: string[] = [];
  for (const ef of effects) {
    switch (ef.kind) {
      case 'GOLD':
        state.gold += ef.amount;
        msgs.push(`+${ef.amount} zl.`);
        break;
      case 'XP':
        state.xp += ef.amount;
        applyLevel(state);
        msgs.push(`+${ef.amount} zkušeností.`);
        break;
      case 'LIFE':
        state.lives += ef.amount;
        msgs.push(`+${ef.amount} srdce.`);
        break;
      case 'MAXHP':
        state.bonusMaxHp += ef.amount;
        msgs.push(`+${ef.amount} max. životů.`);
        break;
      case 'STASH':
        for (let i = 0; i < ef.amount; i++) state.stash.push(null);
        msgs.push(`+${ef.amount} místo v batohu.`);
        break;
      case 'PERK':
        if (!state.perks.includes(ef.perkId)) state.perks.push(ef.perkId);
        break;
      case 'FREE_ITEM': {
        const def = randomItemOf(rng, state, ef.rarity, ef.tag);
        if (def) {
          const ok = giveItem(state, newOwned(def.id, ef.star));
          msgs.push(ok ? `${def.name} ${'★'.repeat(ef.star)} získán.` : `${def.name} prodán (plno).`);
        }
        break;
      }
      case 'ADD_SLOT_TYPE': {
        const normals = state.slots.map((s, i) => ({ s, i })).filter((x) => x.s.type === 'NORMAL');
        if (normals.length) {
          const pick = rng.pick(normals);
          state.slots[pick.i] = { ...state.slots[pick.i], type: ef.slotType };
          msgs.push('Pevnost získala novou speciální pozici.');
        }
        break;
      }
      case 'UPGRADE_RANDOM': {
        const cands = state.slots.map((s, i) => ({ s, i })).filter((x) => x.s.item && x.s.item.star < 3);
        if (cands.length) {
          const pick = rng.pick(cands);
          const it = pick.s.item!;
          state.slots[pick.i] = { ...pick.s, item: { ...it, star: (it.star + 1) as Star } };
          msgs.push(`${ITEM_MAP[it.itemId].name} povýšen na ${'★'.repeat(it.star + 1)}.`);
        } else {
          state.gold += 6;
          msgs.push('Nic k vylepšení – získáváte 6 zl.');
        }
        break;
      }
    }
  }
  return msgs;
}

export function chooseOption(state: RunState, optionId: string): ActionResult {
  const pc = state.pendingChoice;
  if (!pc || !pc.options.includes(optionId)) return fail(state, 'Neplatná volba.');
  const next = cloneState(state);
  next.pendingChoice = null;
  const rng = rngFor(state, 500 + optionId.length * 31 + state.history.length);
  let msg = '';
  if (pc.kind === 'PERK') {
    const p = PERK_MAP[optionId];
    next.perks.push(optionId);
    next.gold += p.startGold ?? 0;
    next.xp += p.startXp ?? 0;
    next.lives += p.extraLives ?? 0;
    for (let i = 0; i < (p.stashBonus ?? 0); i++) next.stash.push(null);
    next.freeRerollsLeft += p.freeRerollsPerDay ?? 0;
    if (p.freeItemRarity) {
      const def = randomItemOf(rng, next, p.freeItemRarity);
      if (def) giveItem(next, newOwned(def.id, 1));
    }
    if (p.shopBonus) next.shop = rollShop(next, rngFor(next, 3));
    applyLevel(next);
    msg = `Výsada: ${p.name}.`;
  } else {
    const c = CHOICE_MAP[optionId];
    msg = `${c.name}: ${applyEffects(next, c.effects, rng).join(' ')}`;
  }
  promoteChoice(next);
  return { state: next, ok: true, sound: 'levelup', message: msg };
}

// ---------------------------------------------------------------------------
// Dny a boje
// ---------------------------------------------------------------------------

export function isEncounterDay(state: RunState): boolean {
  if (state.endless) return state.day % 3 === 0;
  return ENCOUNTER_DAYS.includes(state.day);
}

export function rollEncounter(state: RunState): string[] {
  const rng = rngFor(state, 777);
  const pool = ENCOUNTERS.filter((e) => (e.minLevel ?? 1) <= state.level).filter((e) => {
    for (const ef of e.effects) if (ef.kind === 'ADD_SLOT_TYPE' && !state.slots.some((s) => s.type === 'NORMAL')) return false;
    return true;
  });
  const out: string[] = [];
  while (out.length < 3 && pool.length) {
    const e = rng.weighted(pool, (x) => x.weight ?? 1);
    out.push(e.id);
    pool.splice(pool.indexOf(e), 1);
  }
  return out;
}

export function beginDay(state: RunState): RunState {
  const next = cloneState(state);
  next.day += 1;
  next.phase = 'SHOP';
  next.opponent = null;
  next.rerollCount = 0;
  next.xp += 2 + (NATION_MAP[next.nationId]?.dayXp ?? 0) + dayPassiveSum(next, 'DAY_XP');
  applyLevel(next);
  // Pokladnice zvyšuje prodejní cenu
  next.slots = next.slots.map((s) => (s.type === 'TREASURY' && s.item ? { ...s, item: { ...s.item, sellBonus: s.item.sellBonus + 1 } } : s));
  const income = computeIncome(next);
  next.gold += income.total;
  next.lastIncome = income.total;
  next.freeRerollsLeft = perkSum(next, 'freeRerollsPerDay');
  next.shop = rollShop({ ...next, shop: state.shop }, rngFor(next, 1));
  if (!next.pendingChoice && isEncounterDay(next)) next.pendingChoice = { kind: 'ENCOUNTER', options: rollEncounter(next) };
  promoteChoice(next);
  return next;
}

export function playerSetup(state: RunState): SideSetup {
  const nation = NATION_MAP[state.nationId];
  return {
    name: nation?.adjective ?? 'Vaše pevnost',
    nationId: state.nationId,
    level: state.level,
    maxHp: maxHpOf(state),
    slots: state.slots.map((s) => ({ ...s })),
    unlocked: unlockedSlots(state),
    perks: [...state.perks],
    gold: state.gold,
    isGhost: false,
    isBoss: false,
  };
}

export function lifeLoss(state: RunState): number {
  const base = state.day <= 3 ? 1 : state.day <= 7 ? 2 : 3;
  const mult = NATION_MAP[state.nationId]?.lifeLossMult ?? 1;
  return Math.max(1, Math.round(base * mult));
}

export interface BattleOutcome {
  won: boolean;
  draw: boolean;
  damageDealt: number;
  opponentName: string;
}

export function applyBattleResult(state: RunState, res: BattleOutcome): { state: RunState; showVictory: boolean; defeated: boolean; livesLost: number } {
  const next = cloneState(state);
  next.history = [...state.history, { day: state.day, won: res.won, draw: res.draw, opponentName: res.opponentName, damageDealt: res.damageDealt }];
  next.totalDamage += res.damageDealt;
  next.bestBattleDamage = Math.max(next.bestBattleDamage, res.damageDealt);
  let livesLost = 0;
  if (res.won) next.wins += 1;
  else {
    livesLost = res.draw ? 1 : lifeLoss(state);
    next.lives -= livesLost;
  }
  next.opponent = null;
  let showVictory = false;
  let defeated = false;
  if (next.lives <= 0) {
    next.lives = 0;
    next.phase = 'ENDED';
    next.ended = next.wins >= WIN_GOAL ? 'VICTORY' : 'DEFEAT';
    defeated = true;
  } else if (next.wins >= WIN_GOAL && !next.victoryShown) {
    next.victoryShown = true;
    showVictory = true;
  }
  return { state: next, showVictory, defeated, livesLost };
}

export function enterEndless(state: RunState): RunState {
  return { ...state, endless: true };
}

export function endRun(state: RunState): RunState {
  return { ...state, phase: 'ENDED', ended: state.wins >= WIN_GOAL ? 'VICTORY' : 'DEFEAT' };
}

/** Celkový odhad účinnosti pevnosti pro přehled */
export function fortSummary(state: RunState) {
  return computeFort(fortContext(state));
}
