// Průběh výpravy: zlato, úrovně, obchod se zamykáním, batoh, pevnost, slučování 3 kopií, volby a výsledky bojů
import { ITEMS, ITEM_MAP, ITEM_NATION, NATION_SETS, POTIONS, RARITY_COST, SHOP_POTIONS, itemCost } from '../data/items';
import { CARD_IDS, FORGED_IDS } from '../data/neutral';
import { NATION_MAP } from '../data/nations';
import { BLESSINGS, CHOICE_MAP, ENCOUNTERS, ENCOUNTER_DAYS, PERKS, PERK_MAP, SHIPMENTS, VISITORS } from '../data/choices';
import type { Cost, EncounterEffect, Fx, FxDo, FortSlot, ItemDef, ItemMods, OwnedItem, Rarity, RunState, ShopOffer, SideSetup, SlotType, Star } from '../types/game';
import { Rng, uid } from '../utils/rng';
import { DAILY_MODS, combineMods, rankMods, type RunMods } from '../data/modes';
import { FORT_COLS, FORT_SIZE, computeFort, computeMaxHp, itemNations, selTargets, slotsForLevel, unityCounts } from './stats';

export const RUN_VERSION = 8;
export const XP_COST = 4;
export const XP_GAIN = 4;
/** přehození obchodu: 3 zl., po 15 přehozeních +2 zl. za každé další (jako v originále) */
export const REROLL_COST = 3;
export function rerollCost(state: Pick<RunState, 'rerollCount' | 'boons'>): number {
  if ((state.boons?.cheap ?? 0) > 0) return 1;
  return Math.max(1, REROLL_COST - (state.boons?.rerollDiscount ?? 0)) + 2 * Math.max(0, state.rerollCount - 14);
}
export const WIN_GOAL = 10;
export const BASE_STASH = 10;
export const START_LIVES = 10;
/** úrovně nejsou omezené – za 10. úrovní už jen roste pevnost, příjem a truhly */
export const MAX_LEVEL = Infinity;
/** kumulativní XP pro úroveň l (1 → 0, 2 → 4, 3 → 10, … 10 → 108, dál stále rychleji) */
/** XP potřebné na další úroveň – podle originálu (4 × úroveň + 48) */
export function levelStepXp(l: number): number {
  return 4 * l + 48;
}
/** Celkové XP pro dosažení úrovně l */
export function levelXp(l: number): number {
  let x = 0;
  for (let k = 1; k < l; k++) x += levelStepXp(k);
  return x;
}
export const AGE_NAMES = ['Věk objevů', 'Koloniální věk', 'Věk pevností', 'Průmyslový věk', 'Císařský věk'];

export function ageName(level: number): string {
  return AGE_NAMES[Math.min(4, Math.floor((level - 1) / 2))];
}

/** Šance na vzácnost podle úrovně – stejné jako v originále (od 7. úrovně se už nemění) */
export const RARITY_ODDS: Record<number, Record<Rarity, number>> = {
  1: { BRONZE: 75, SILVER: 25, GOLD: 0, DIAMOND: 0 },
  2: { BRONZE: 65, SILVER: 30, GOLD: 5, DIAMOND: 0 },
  3: { BRONZE: 54, SILVER: 35, GOLD: 10, DIAMOND: 1 },
  4: { BRONZE: 50, SILVER: 30, GOLD: 15, DIAMOND: 5 },
  5: { BRONZE: 40, SILVER: 30, GOLD: 20, DIAMOND: 10 },
  6: { BRONZE: 30, SILVER: 30, GOLD: 25, DIAMOND: 15 },
  7: { BRONZE: 20, SILVER: 30, GOLD: 30, DIAMOND: 20 },
  8: { BRONZE: 20, SILVER: 30, GOLD: 30, DIAMOND: 20 },
  9: { BRONZE: 20, SILVER: 30, GOLD: 30, DIAMOND: 20 },
  10: { BRONZE: 20, SILVER: 30, GOLD: 30, DIAMOND: 20 },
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
  while (xp >= levelXp(lvl + 1)) lvl++;
  return lvl;
}

export function xpToNext(state: RunState): { have: number; need: number } | null {
  return { have: state.xp - levelXp(state.level), need: levelXp(state.level + 1) - levelXp(state.level) };
}

function rngFor(state: RunState, salt: number): Rng {
  return new Rng((state.seed ^ Math.imul(state.day + 31, 2654435761) ^ Math.imul(salt + 7, 40503)) >>> 0);
}

export function unlockedSlots(state: Pick<RunState, 'level' | 'nationId'>): number {
  return slotsForLevel(state.level, state.nationId);
}

export function fortContext(state: RunState) {
  return { slots: state.slots, unlocked: unlockedSlots(state), nationId: state.nationId, perks: state.perks, gold: state.gold, day: state.day };
}

export function maxHpOf(state: RunState): number {
  const hp = computeMaxHp(fortContext(state), state.level, state.bonusMaxHp);
  const pct = runMods(state).playerHpPct;
  return pct ? Math.round(hp * (1 + pct / 100)) : hp;
}

/** Modifikátory výpravy z hodnosti a denní výzvy */
export function runMods(state: Pick<RunState, 'rank' | 'dailyMod'>): RunMods {
  return combineMods(rankMods(state.rank ?? 0), DAILY_MODS.find((d) => d.id === state.dailyMod)?.mods ?? {});
}

export function perkSum<K extends keyof (typeof PERKS)[number]>(state: Pick<RunState, 'perks'>, key: K): number {
  return state.perks.reduce((s, p) => s + ((PERK_MAP[p]?.[key] as number | undefined) ?? 0), 0);
}

export function shopSize(state: RunState): number {
  return 7 + perkSum(state, 'shopBonus');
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

function ownedAll(state: RunState): OwnedItem[] {
  const out: OwnedItem[] = [];
  state.slots.forEach((s, i) => i < unlockedSlots(state) && s.item && out.push(s.item));
  state.stash.forEach((s) => s && out.push(s));
  return out;
}

/** Cena nabídky (jen zlato) */
export function offerCost(offer: string | ShopOffer): Cost {
  if (typeof offer !== 'string' && offer.free) return {};
  return { GOLD: typeof offer === 'string' ? itemCost(offer) : offer.price };
}

/** Lze zaplatit? (jen zlato) */
export function payPlan(state: RunState, cost: Cost): { GOLD: number } | null {
  const gold = cost.GOLD ?? 0;
  return gold > state.gold ? null : { GOLD: gold };
}

export function goldOnlyPrice(cost: Cost): number {
  return cost.GOLD ?? 0;
}

function pay(state: RunState, plan: NonNullable<ReturnType<typeof payPlan>>): void {
  state.gold -= plan.GOLD;
}

/** Denní příjem: 40 + 5 × úroveň (jako v originále) */
export function computeIncome(state: RunState): IncomeBreakdown {
  const base = 40 + 5 * runMods(state).incomeDelta;
  const level = 5 * state.level;
  const nation = 5 * (NATION_MAP[state.nationId]?.dayGold ?? 0);
  const items = (state.perDay?.gold ?? 0) + (state.income ?? 0);
  const interest = hasInterest(state) ? Math.min(20, Math.floor(state.gold / 5)) : 0;
  return { base, level, nation, items, interest, total: Math.max(1, base + level + nation + items + interest) };
}

function itemAllowed(state: RunState, def: ItemDef): boolean {
  if (def.special) return false; // zvláštní, prokleté a kované předměty jen ze setkání a efektů
  if (state.pool) {
    const n = ITEM_NATION[def.id];
    // neutrální předměty jsou ve hře vždy
    if (!n || (!n.startsWith('n:') && !state.pool.includes(n))) return false;
  }
  return true;
}

/** Zvýhodnění balíčků (jako v originále): +1 za každý vlastněný předmět balíčku, ★★ a výš +3, strop 4 */
function packBias(state: RunState): Record<string, number> {
  const out: Record<string, number> = {};
  for (const it of ownedAll(state)) {
    const n = ITEM_NATION[it.itemId];
    if (!n) continue;
    out[n] = Math.min(4, (out[n] ?? 0) + (it.star >= 2 ? 3 : 1));
  }
  return out;
}

function biasWeight(state: RunState, def: ItemDef, bias = packBias(state)): number {
  let w = 1 + (bias[ITEM_NATION[def.id]] ?? 0);
  if (state.favored?.includes(def.id)) w += 3;
  return w;
}

// ---------------------------------------------------------------------------
// Štěstí a šťastné nabídky (jako Lucky Shop v Oaken Tower)
// ---------------------------------------------------------------------------

export const LUCK_CAP = 35;
export type LuckyKind = 'COPIES' | 'RARE' | 'NATION' | 'SINGLE' | 'POTIONS' | 'SALE' | 'TAG';
export const LUCKY_INFO: Record<LuckyKind, { name: string; desc: string }> = {
  COPIES: { name: 'Šťastná nabídka: kopie', desc: 'Obchod nabízí kopie předmětů, které už máte – snadné slučování na ★★ a ★★★.' },
  RARE: { name: 'Šťastná nabídka: vzácné zboží', desc: 'Všechny nabídky jsou o stupeň vzácnější.' },
  NATION: { name: 'Šťastná nabídka: váš národ', desc: 'Obchod nabízí předměty národa, který ve vaší pevnosti převládá.' },
  SINGLE: { name: 'Šťastná nabídka: celý sklad jednoho druhu', desc: 'Všechny nabídky jsou stejný předmět – ideální na sloučení až na ★★★.' },
  POTIONS: { name: 'Šťastná nabídka: lékárna', desc: 'Obchod nabízí jen lektvary a esence.' },
  SALE: { name: 'Šťastná nabídka: výprodej', desc: 'Tři předměty jsou zdarma!' },
  TAG: { name: 'Šťastná nabídka: na míru', desc: 'Obchod nabízí předměty typu, který ve vaší pevnosti převládá.' },
};

/** Zdroje štěstí: národ, výsady, události a předměty (fungují i z batohu) */
export function luckBreakdown(state: RunState): { total: number; items: number; other: number } {
  let items = 0;
  const other = (state.luck ?? 0) + (NATION_MAP[state.nationId]?.luck ?? 0) + perkSum(state, 'luck');
  return { total: Math.min(LUCK_CAP, Math.round(items + other)), items: Math.round(items), other };
}
export function luckOf(state: RunState): number {
  return luckBreakdown(state).total;
}

/** Národ, který v pevnosti převládá (jinak vlastní národ) */
function mainNation(state: RunState): string {
  const counts = unityCounts(state.slots, unlockedSlots(state));
  let best = state.nationId;
  let bn = counts[best] ?? 0;
  for (const [n, c] of Object.entries(counts)) if (c > bn) {
    best = n;
    bn = c;
  }
  return best;
}

const odds0 = (state: RunState) => RARITY_ODDS[Math.min(7, state.level)];

/** Nejčastější typ jednotky v pevnosti */
function mainTag(state: RunState): import('../types/game').Tag {
  const cnt: Record<string, number> = {};
  state.slots.forEach((s, i) => {
    if (!s.item || i >= unlockedSlots(state)) return;
    for (const t of ITEM_MAP[s.item.itemId].tags) cnt[t] = (cnt[t] ?? 0) + 1;
  });
  const best = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
  return (best?.[0] as import('../types/game').Tag) ?? NATION_MAP[state.nationId]?.favoredTags[0] ?? 'INFANTRY';
}

const RARITY_UP: Record<Rarity, Rarity> = { BRONZE: 'SILVER', SILVER: 'GOLD', GOLD: 'DIAMOND', DIAMOND: 'DIAMOND' };

function offerOf(def: ItemDef): ShopOffer {
  return { uid: uid('o'), itemId: def.id, price: itemCost(def.id), frozen: false, sold: false };
}

/** Rozhodne o šťastné nabídce a případně ji vytvoří */
function maybeLucky(state: RunState, rng: Rng, chancePct: number): { shop: ShopOffer[]; lucky: LuckyKind } | null {
  if (chancePct <= 0 || rng.next() * 100 >= chancePct) return null;
  const owned = ownedAll(state).filter((o) => o.star < 2 && !ITEM_MAP[o.itemId].chest && itemAllowed(state, ITEM_MAP[o.itemId]));
  const kinds: LuckyKind[] = ['RARE', 'NATION', 'SINGLE', 'SALE', 'TAG'];
  if (owned.length) kinds.push('COPIES');
  if (state.day >= 2) kinds.push('POTIONS');
  const W: Record<LuckyKind, number> = { COPIES: 30, RARE: 22, NATION: 16, SINGLE: 10, POTIONS: 7, SALE: 8, TAG: 12 };
  const kind = rng.weighted(kinds, (k) => W[k]);
  if (kind === 'SALE') {
    // běžná nabídka, ale tři předměty zdarma
    const shop = rollShop(state, rng).map((o) => ({ ...o }));
    const cand = shop.filter((o) => !o.frozen && !ITEM_MAP[o.itemId].potion);
    for (const o of rng.shuffle(cand).slice(0, 3)) o.free = true;
    return { shop, lucky: kind };
  }
  const single = kind === 'SINGLE' ? rng.weighted(ITEMS.filter((i) => itemAllowed(state, i) && odds0(state)[i.rarity] > 0), (d) => biasWeight(state, d)) : null;
  const favTag = kind === 'TAG' ? mainTag(state) : null;
  const keep = state.shop.filter((o) => o.frozen && !o.sold);
  const out: ShopOffer[] = [...keep];
  const odds = RARITY_ODDS[Math.min(7, state.level)];
  const rarities: Rarity[] = ['BRONZE', 'SILVER', 'GOLD', 'DIAMOND'];
  let guard = 0;
  while (out.length < shopSize(state) && guard++ < 80) {
    if (kind === 'COPIES') {
      // kopie vlastněných předmětů; přednost mají ty, ke kterým chybí málo do trojice
      const o = rng.weighted(owned, (x) => 1 + owned.filter((y) => y.itemId === x.itemId && y.star === x.star).length * 2);
      out.push(offerOf(ITEM_MAP[o.itemId]));
    } else if (kind === 'SINGLE') {
      if (!single) break;
      out.push(offerOf(single));
    } else if (kind === 'POTIONS') {
      const pool = SHOP_POTIONS.filter((p) => (p.potion!.kind !== 'STAR' || state.level >= 6) && (p.potion!.kind !== 'LEVEL' || state.level >= 4) && (p.potion!.kind !== 'MULTI' || state.level >= 5));
      const p = rng.weighted(pool, (d) => (d.potion!.kind === 'STAR' ? 0.3 : 1));
      out.push({ uid: uid('o'), itemId: p.id, price: p.potion!.price, frozen: false, sold: false });
    } else if (kind === 'TAG') {
      const rarity = rng.weighted(rarities, (r) => odds[r]);
      const pool = ITEMS.filter((i) => i.rarity === rarity && itemAllowed(state, i) && !!favTag && i.tags.includes(favTag));
      if (pool.length) out.push(offerOf(rng.weighted(pool, (d) => biasWeight(state, d))));
    } else if (kind === 'RARE') {
      const rarity = RARITY_UP[rng.weighted(rarities, (r) => odds[r])];
      const pool = ITEMS.filter((i) => i.rarity === rarity && itemAllowed(state, i));
      if (pool.length) out.push(offerOf(rng.weighted(pool, (d) => biasWeight(state, d))));
    } else {
      const nat = mainNation(state);
      const ids = NATION_SETS[nat] ?? [];
      const pool = ids.map((id) => ITEM_MAP[id]).filter((d) => d && itemAllowed(state, d) && (odds[d.rarity] > 0 || d.rarity === 'SILVER'));
      if (!pool.length) break;
      out.push(offerOf(rng.weighted(pool, (d) => odds[d.rarity] + 8)));
    }
  }
  if (out.length < shopSize(state)) return null;
  return { shop: out, lucky: kind };
}

export function rollShop(state: RunState, rng: Rng): ShopOffer[] {
  const keep = state.shop.filter((o) => o.frozen && !o.sold);
  const out: ShopOffer[] = [...keep];
  const odds = RARITY_ODDS[Math.min(7, state.level)];
  const rarities: Rarity[] = ['BRONZE', 'SILVER', 'GOLD', 'DIAMOND'];
  const bias = packBias(state);
  let guard = 0;
  while (out.length < shopSize(state) && guard++ < 50) {
    const rarity = rng.weighted(rarities, (r) => odds[r]);
    const pool = ITEMS.filter((i) => i.rarity === rarity && itemAllowed(state, i));
    if (!pool.length) continue;
    const def = rng.weighted(pool, (d) => biasWeight(state, d, bias));
    out.push(offerOf(def));
  }
  return addPotion(state, out, rng);
}

/** Občas jedna nabídka obchodu je lektvar nebo esence (od 2. dne) */
function addPotion(state: RunState, out: ShopOffer[], rng: Rng): ShopOffer[] {
  if (state.day < 2 || out.some((o) => ITEM_MAP[o.itemId].potion) || rng.next() > 0.35) return out;
  const pool = SHOP_POTIONS.filter((p) => (p.potion!.kind !== 'STAR' || state.level >= 6) && (p.potion!.kind !== 'LEVEL' || state.level >= 4) && (p.potion!.kind !== 'MULTI' || state.level >= 5));
  const RW: Record<string, number> = { BRONZE: 1, SILVER: 0.7, GOLD: 0.4, DIAMOND: 0.2 };
  const p = rng.weighted(pool, (d) => (d.potion!.kind === 'STAR' ? 0.15 : d.potion!.kind === 'ESSENCE' ? 0.5 : d.potion!.kind === 'MULTI' ? 0.12 : RW[d.rarity] ?? 1));
  const idx = out.map((o, i) => (o.frozen ? -1 : i)).filter((i) => i >= 0).pop();
  if (idx === undefined) return out;
  const next = [...out];
  next[idx] = { uid: uid('o'), itemId: p.id, price: p.potion!.price, frozen: false, sold: false };
  return next;
}

function emptySlots(): FortSlot[] {
  return Array.from({ length: FORT_SIZE }, () => ({ type: 'NORMAL' as SlotType, item: null }));
}

export function newOwned(itemId: string, star: Star = 1): OwnedItem {
  return { uid: uid('it'), itemId, star, sellBonus: 0 };
}

export interface RunOptions {
  rank?: number;
  daily?: string;
  dailyMod?: string;
}

/** Speciální pozice (jako typy pozic v Oaken Tower) */
export const SPECIAL_SLOTS: SlotType[] = ['DMG', 'SHIELD', 'CRIT', 'MULTI', 'HEAL', 'LIFESTEAL', 'BURN', 'POISON', 'BLEED', 'SHOCK', 'MELEE', 'ARTILLERY', 'MAGIC'];

export function createRun(nationId: string, seed?: number, pool?: string[], opts: RunOptions = {}): RunState {
  const s = seed ?? Math.floor(Math.random() * 2 ** 31);
  const rng = new Rng(s);
  const nation = NATION_MAP[nationId];
  const slots = emptySlots();
  // zvláštní pozice nejsou od začátku – získávají se jen volbou (návštěvník, výsada)
  let state: RunState = {
    version: RUN_VERSION,
    runId: uid('run'),
    seed: s,
    nationId,
    pool: pool && pool.length ? [...new Set([nationId, ...pool])] : undefined,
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
    stash: Array.from({ length: BASE_STASH }, () => null),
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
    rank: opts.rank || undefined,
    daily: opts.daily,
    dailyMod: opts.dailyMod,
  };
  const mods = runMods(state);
  state.lives = Math.max(1, state.lives + mods.lifeDelta);
  state.freeRerollsLeft = mods.dailyRerolls;
  const income = computeIncome(state);
  state.gold = income.total + 5 * ((nation?.startGold ?? 0) + mods.startGold);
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
  else {
    while (state.stash.length <= loc.idx) state.stash.push(null);
    state.stash[loc.idx] = item;
  }
}

function cloneState(state: RunState): RunState {
  return { ...state, slots: state.slots.map((s) => ({ ...s })), stash: tidyStash(state.stash), shop: state.shop.map((o) => ({ ...o })), perks: [...state.perks] };
}

/** Batoh je neomezený: odstraní prázdná místa na konci (minimálně BASE_STASH míst) */
export function tidyStash(stash: (OwnedItem | null)[]): (OwnedItem | null)[] {
  const out = Array.from(stash, (x) => x ?? null);
  while (out.length > BASE_STASH && !out[out.length - 1]) out.pop();
  while (out.length < BASE_STASH) out.push(null);
  return out;
}

/** Kolik míst batohu zobrazit (vždy aspoň jedna volná řada) */
export function stashShown(state: Pick<RunState, 'stash'>): number {
  let last = -1;
  state.stash.forEach((x, i) => x && (last = i));
  return Math.max(BASE_STASH, Math.ceil((last + 2) / 5) * 5);
}

function allLocs(state: RunState): Loc[] {
  const out: Loc[] = [];
  const un = unlockedSlots(state);
  for (let i = 0; i < un; i++) out.push({ area: 'fort', idx: i });
  for (let i = 0; i < state.stash.length; i++) out.push({ area: 'stash', idx: i });
  return out;
}

export function firstFreeStash(state: RunState): number {
  const i = state.stash.findIndex((x) => !x);
  return i >= 0 ? i : state.stash.length;
}

/** Položí předmět na volné místo v inventáři (jako v Oaken Tower – kamkoliv na podlahu) */
export function placeInStash(state: RunState, idx: number, pos: [number, number]): RunState {
  const it = state.stash[idx];
  if (!it) return state;
  const stash = [...state.stash];
  stash[idx] = { ...it, pos: [Math.max(0, Math.min(1, pos[0])), Math.max(0, Math.min(1, pos[1]))] };
  return { ...state, stash };
}

/** Seřadí inventář: stejné předměty a národy k sobě, lektvary a truhly na konec */
export function sortStash(state: RunState): RunState {
  const items = state.stash.filter((x): x is OwnedItem => !!x).map((x) => ({ ...x }));
  const grp = (o: OwnedItem) => {
    const d = ITEM_MAP[o.itemId];
    return d.chest ? 3 : d.potion ? 2 : d.special ? 1 : 0;
  };
  items.sort((a, b) => {
    const da = ITEM_MAP[a.itemId];
    const db = ITEM_MAP[b.itemId];
    return (
      grp(a) - grp(b) ||
      (ITEM_NATION[a.itemId] ?? 'zz').localeCompare(ITEM_NATION[b.itemId] ?? 'zz') ||
      da.name.localeCompare(db.name, 'cs') ||
      b.star - a.star
    );
  });
  items.forEach((x) => delete x.pos);
  return { ...state, stash: tidyStash(items) };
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
      if (!it || it.star >= 3 || ITEM_MAP[it.itemId].chest || ITEM_MAP[it.itemId].potion) continue;
      const k = `${it.itemId}|${it.star}`;
      const g = groups.get(k) ?? [];
      g.push(loc);
      groups.set(k, g);
    }
    for (const [k, locs] of groups) {
      // sloučením jen ★ → ★★; ★★★ jen Korunním elixírem (jako v Oaken Tower)
      if (locs.length < 3 || !k.endsWith('|1')) continue;
      const trio = [...locs.filter((l) => l.area === 'fort'), ...locs.filter((l) => l.area === 'stash')].slice(0, 3);
      const items = trio.map((l) => getAt(state, l)!);
      const star = (items[0].star + 1) as Star;
      const merged: OwnedItem = { uid: uid('it'), itemId: items[0].itemId, star, sellBonus: items.reduce((s, i) => s + i.sellBonus, 0), vet: Math.max(0, ...items.map((i) => i.vet ?? 0)) || undefined, mods: mergeMods(items) };
      trio.forEach((l) => setAt(state, l, null));
      setAt(state, trio[0], merged);
      // odměna za sloučení: truhla o stupeň vzácnější (jako v originále)
      const RU: Record<Rarity, Rarity> = { BRONZE: 'SILVER', SILVER: 'GOLD', GOLD: 'DIAMOND', DIAMOND: 'DIAMOND' };
      giveItem(state, newOwned(`chest_${RU[ITEM_MAP[merged.itemId].rarity].toLowerCase()}`, 1));
      best = !best || star > best ? star : best;
      changed = true;
      break;
    }
    // výsada Mistr slučování: jednou dva předměty ★★ → ★★★ (od 7. dne)
    if (!changed && !state.mergeUsed && state.day >= 7 && state.perks.some((p) => PERK_MAP[p]?.mergeOnce)) {
      for (const [k, locs] of groups) {
        if (!k.endsWith('|2') || locs.length < 2) continue;
        const pair = [...locs.filter((l) => l.area === 'fort'), ...locs.filter((l) => l.area === 'stash')].slice(0, 2);
        const items = pair.map((l) => getAt(state, l)!);
        const merged: OwnedItem = { uid: uid('it'), itemId: items[0].itemId, star: 3, sellBonus: items[0].sellBonus + items[1].sellBonus, vet: Math.max(0, ...items.map((i) => i.vet ?? 0)) || undefined, mods: mergeMods(items) };
        pair.forEach((l) => setAt(state, l, null));
        setAt(state, pair[0], merged);
        state.mergeUsed = true;
        best = 3;
        changed = true;
        break;
      }
    }
  }
  return best;
}

/** Počet vlastněných kusů předmětu dané hvězdy (pevnost + batoh) */
export function ownedCopies(state: RunState, itemId: string, star: Star): number {
  let n = 0;
  for (const loc of allLocs(state)) {
    const it = getAt(state, loc);
    if (it && it.itemId === itemId && it.star === star) n++;
  }
  return n;
}

function mergeMods(items: OwnedItem[]): OwnedItem['mods'] {
  const out: NonNullable<OwnedItem['mods']> = {};
  for (const it of items) {
    const m = it.mods;
    if (!m) continue;
    for (const k of ['dmg', 'crit', 'shield', 'heal', 'cd'] as const) if (m[k]) out[k] = (out[k] ?? 0) + m[k]!;
    if (m.nation) out.nation = m.nation;
  }
  return Object.keys(out).length ? out : undefined;
}

/** Zjistí, zda by koupě dalšího kusu vytvořila trojici (lze koupit i s plným batohem) */
export function wouldFuse(state: RunState, itemId: string): boolean {
  if (ITEM_MAP[itemId]?.potion) return false;
  let n = 0;
  for (const loc of allLocs(state)) {
    const it = getAt(state, loc);
    if (it && it.itemId === itemId && it.star === 1) n++;
  }
  return n >= 2;
}

export function sellValue(it: OwnedItem): number {
  const ch = ITEM_MAP[it.itemId].chest;
  if (ch) return RARITY_COST[ch];
  const pot = ITEM_MAP[it.itemId].potion;
  if (pot) return Math.max(1, Math.floor(pot.price / 2));
  const copies = it.star === 1 ? 1 : it.star === 2 ? 3 : 9;
  return Math.max(1, Math.floor(itemCost(it.itemId) * copies * 0.5) + it.sellBonus);
}

// ---------------------------------------------------------------------------
// Akce hráče
// ---------------------------------------------------------------------------

export function buyOffer(state: RunState, offerUid: string, target?: Loc): ActionResult {
  const offer = state.shop.find((o) => o.uid === offerUid);
  if (!offer || offer.sold) return fail(state, 'Nabídka už není k dispozici.');
  const plan = payPlan(state, offerCost(offer));
  if (!plan) return fail(state, 'Nemáte dost zlata.');
  if (ITEM_MAP[offer.itemId].potion) {
    // lektvar: do batohu, případně rovnou použít na předmět, na který byl přetažen
    const next = cloneState(state);
    const fs = firstFreeStash(next);
    setAt(next, { area: 'stash', idx: fs }, newOwned(offer.itemId, 1));
    pay(next, plan);
    next.shop = next.shop.map((o) => (o.uid === offerUid ? { ...o, sold: true, frozen: false } : o));
    if (target && getAt(next, target)) {
      const r = usePotion(next, { area: 'stash', idx: fs }, target);
      if (r.ok) return r;
      return { state: next, ok: true, sound: 'drop', message: `${r.message} Lektvar je v batohu.` };
    }
    return { state: next, ok: true, sound: 'drop', message: potionNeedsTarget(ITEM_MAP[offer.itemId]) ? 'Lektvar je v batohu – přetáhněte ho na předmět.' : 'Lektvar je v batohu – použijte ho tlačítkem Použít.' };
  }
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
    pay(next, plan);
    next.shop = next.shop.map((o) => (o.uid === offerUid ? { ...o, sold: true, frozen: false } : o));
    return { state: next, ok: true, sound: 'fusion', fusedStar: star, message: `${ITEM_MAP[offer.itemId].name} sloučen na ${'★'.repeat(star ?? 2)}!` };
  }
  setAt(next, loc, item);
  pay(next, plan);
  next.shop = next.shop.map((o) => (o.uid === offerUid ? { ...o, sold: true, frozen: false } : o));
  itemTrigger(next, 'OBTAIN', item.uid, 7);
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
  if (to.area === 'stash' && to.idx < 0) return fail(state, 'Neplatné místo.');
  const b0 = getAt(state, to);
  if (ITEM_MAP[a.itemId].potion && b0 && !ITEM_MAP[b0.itemId].potion) return usePotion(state, from, to);
  if (to.area === 'fort' && ITEM_MAP[a.itemId].potion) return fail(state, 'Lektvar přetáhněte na předmět, který má vylepšit.');
  if (from.area === 'fort' && b0 && ITEM_MAP[b0.itemId].potion) return fail(state, 'Lektvar patří do batohu.');
  if ((to.area === 'fort' && ITEM_MAP[a.itemId].chest) || (from.area === 'fort' && b0 && ITEM_MAP[b0.itemId].chest))
    return fail(state, 'Truhla patří do batohu – otevřete ji nebo prodejte.');
  const next = cloneState(state);
  const b = getAt(next, to);
  // sloučení přetažením na stejný předmět stejné hvězdy (potřeba třetího kusu jinde)
  setAt(next, to, a);
  setAt(next, from, b);
  const star = resolveFusions(next);
  return { state: next, ok: true, sound: star ? 'fusion' : 'drop', fusedStar: star };
}

/** Lektvary, které se nepoužívají na předmět */
export function potionNeedsTarget(def: ItemDef): boolean {
  const k = def.potion?.kind;
  if (k === 'CANDY') return ['HEAL', 'DMG', 'SHIELD', 'CRIT'].includes(def.potion!.candy ?? '');
  return !['LUCKY', 'REROLLS', 'VOUCHER', 'MIRROR', 'ROYAL', 'GOLD', 'XP', 'MAXHP', 'INCOME', 'LEVEL', 'LUCK', 'SHOCKDMG', 'CHEAP', 'VAULT', 'PRESENT'].includes(k ?? '');
}

/** Ověří, zda lze lektvar použít na daný předmět (vrací důvod, proč ne) */
export function potionBlock(state: RunState, potion: ItemDef, target: OwnedItem): string | null {
  const td = ITEM_MAP[target.itemId];
  if (td.chest || td.potion) return 'Lektvar se použije na předmět, ne na truhlu či jiný lektvar.';
  const has = (k: string) => (k === 'DMG' ? td.st?.dmg : k === 'SHIELD' ? td.st?.block : k === 'HEAL' ? td.st?.heal : 0) ? true : false;
  switch (potion.potion!.kind) {
    case 'DMG':
    case 'CRIT':
      return has('DMG') ? null : 'Tento lektvar posílí jen útočící předmět.';
    case 'SHIELD':
      return has('SHIELD') ? null : 'Tento lektvar posílí jen předmět, který dává štít.';
    case 'HEAL':
      return has('HEAL') ? null : 'Tento lektvar posílí jen léčící předmět.';
    case 'CD':
      return td.cooldown ? null : 'Tento lektvar zrychlí jen předmět s časovačem.';
    case 'BREW':
      return td.cooldown ? null : 'Pálenku použijte na předmět s časovačem.';
    case 'BLEED':
    case 'SHOCK':
    case 'BURN':
    case 'POISON':
    case 'CDSEC':
      return td.cooldown ? null : 'Tento lektvar posílí jen předmět s časovačem.';
    case 'MULTI':
      return td.cooldown ? null : 'Tento lektvar posílí jen předmět s časovačem.';
    case 'LIFESTEAL':
      return has('DMG') ? (target.mods?.lifesteal ? 'Předmět už upíří léčení má.' : null) : 'Upíří esenci použijte na útočící předmět.';
    case 'MORPH':
      return ITEMS.some((d) => d.rarity === td.rarity && d.id !== target.itemId) ? null : 'Není v co proměnit.';
    case 'SEAL':
      if (!NATION_MAP[state.nationId]) return 'Není vůdčí národ.';
      return ITEM_NATION[target.itemId] === state.nationId || target.mods?.nation === state.nationId ? 'Předmět už k vašemu národu patří.' : null;
    case 'STAR':
      return target.star === 3 ? null : 'Korunní elixír vylepší jen předmět ★★★ na ★★★★.';
    case 'STARLIGHT':
      return target.star === 1 ? null : 'Hvězdný lektvar vylepší jen obyčejný předmět ★ na ★★.';
    case 'ESSENCE': {
      const n = potion.potion!.nation!;
      return ITEM_NATION[target.itemId] === n || target.mods?.nation === n || target.mods?.nations?.includes(n) ? 'Předmět už k tomuto národu patří.' : null;
    }
    case 'SHARP':
      return has('DMG') ? null : 'Tento lektvar posílí jen útočící předmět.';
    case 'CHARGES':
      return td.st?.charges ? null : 'Jen pro předmět s náboji.';
    case 'MORPH_ANY':
      return null;
    case 'CANDY':
      return td.cooldown ? null : 'Sladkost použijte na předmět s časovačem.';
    default:
      return null;
  }
}

/** Použije lektvar (na předmět, nebo bez cíle) */
export function usePotion(state: RunState, from: Loc, to?: Loc): ActionResult {
  const p = getAt(state, from);
  const pd = p && ITEM_MAP[p.itemId];
  if (!p || !pd?.potion) return fail(state, 'Tohle není lektvar.');
  const next = cloneState(state);
  const k = pd.potion.kind;
  const v = pd.potion.v;
  if (k === 'VOUCHER') return fail(state, 'Směnku vyměníte na trhu: vyberte nabídku a stiskněte „Za směnku“.');
  if (k === 'MIRROR') return fail(state, 'Kapky použijete na trhu: vyberte nabídku a stiskněte „Zkopírovat“.');
  if (!potionNeedsTarget(pd)) {
    setAt(next, from, null);
    if (k === 'LUCKY') next.luckyRerolls = (next.luckyRerolls ?? 0) + v;
    if (k === 'REROLLS') next.freeRerollsLeft += v;
    if (k === 'GOLD') next.gold += v;
    if (k === 'XP') {
      next.xp += v;
      applyLevel(next);
    }
    if (k === 'MAXHP') next.bonusMaxHp += v;
    if (k === 'INCOME') next.perDay = { xp: next.perDay?.xp ?? 0, rerolls: next.perDay?.rerolls ?? 0, gold: (next.perDay?.gold ?? 0) + v };
    if (k === 'LEVEL') {
      next.xp = Math.max(next.xp, levelXp(next.level + 1));
      applyLevel(next);
    }
    if (k === 'LUCK') next.luck = (next.luck ?? 0) + v;
    const boons = (next.boons = { ...(next.boons ?? {}) });
    if (k === 'SHOCKDMG') boons.shockDmg = (boons.shockDmg ?? 0) + v;
    if (k === 'CHEAP') boons.cheap = (boons.cheap ?? 0) + v;
    if (k === 'VAULT') {
      next.gold += 20;
      next.perDay = { xp: next.perDay?.xp ?? 0, rerolls: next.perDay?.rerolls ?? 0, gold: (next.perDay?.gold ?? 0) + 10 };
      next.xp += 8;
      applyLevel(next);
    }
    let extra = '';
    if (k === 'CANDY') {
      const eaten = boons.candy ?? 0;
      const val = (pd.potion.flat ?? 0) + v * (eaten + 1);
      boons.candy = eaten + 1;
      if (pd.potion.candy === 'CHEAP') boons.cheap = (boons.cheap ?? 0) + val;
      if (pd.potion.candy === 'MAXHP') next.bonusMaxHp += val;
      extra = pd.potion.candy === 'CHEAP' ? `+${val} levnějších přehození.` : `+${val} max. životů.`;
    }
    if (k === 'PRESENT') {
      const pr = pd.potion.present!;
      const rng = rngFor(state, 7300 + hashUid(p.uid));
      const got: string[] = [];
      if (pr === 'VIALS') {
        const vials = POTIONS.filter((x) => x.potion!.group === 'VIAL');
        for (let i = 0; i < v; i++) {
          const d = rng.pick(vials);
          next.stash[firstFreeStash(next)] = newOwned(d.id, 1);
          got.push(d.name);
        }
      } else {
        const pool = pr === 'SPECIAL' ? ITEMS.filter((d) => d.special === 'SPECIAL') : ITEMS.filter((d) => d.rarity === pr && !d.special && !d.potion && !d.chest && itemAllowed(state, d));
        if (pool.length) {
          const d = rng.pick(pool);
          giveItem(next, newOwned(d.id, 1));
          got.push(d.name);
        }
      }
      extra = `V dárku: ${got.join(', ')}.`;
    }
    const msgs: Record<string, string> = {
      LUCKY: `Příští ${v} přehození budou šťastná!`,
      REROLLS: `+${v} přehození zdarma.`,
      GOLD: `+${v} zlata.`,
      XP: `+${v} zkušeností.`,
      MAXHP: `+${v} max. životů.`,
      INCOME: `Každý den +${v} zl.`,
      LEVEL: `Úroveň ${next.level}!`,
      LUCK: `+${v} % štěstí.`,
      SHOCKDMG: `Šok natrvalo +${v} poškození.`,
      CHEAP: `+${v} levnější přehození.`,
      VAULT: '+20 zl., +10 příjmu, +8 zkušeností.',
      CANDY: extra,
      PRESENT: extra,
    };
    return { state: next, ok: true, sound: 'levelup', message: msgs[k] };
  }
  const t = to && getAt(next, to);
  if (!to || !t) return fail(state, 'Přetáhněte lektvar na předmět, který má vylepšit.');
  const why = potionBlock(state, pd, t);
  if (why) return fail(state, why);
  let item: OwnedItem = { ...t, mods: { ...(t.mods ?? {}) } };
  const m = item.mods!;
  if (k === 'DMG') m.dmg = (m.dmg ?? 0) + v;
  if (k === 'CRIT') m.crit = (m.crit ?? 0) + v;
  if (k === 'SHIELD') m.shield = (m.shield ?? 0) + v;
  if (k === 'HEAL') m.heal = (m.heal ?? 0) + v;
  if (k === 'CD') m.cd = (m.cd ?? 0) + v;
  if (k === 'SEAL') m.nation = state.nationId;
  if (k === 'BLEED') m.bleed = (m.bleed ?? 0) + v;
  if (k === 'SHOCK') m.shock = (m.shock ?? 0) + v;
  if (k === 'BURN') m.burn = (m.burn ?? 0) + v;
  if (k === 'POISON') m.poison = (m.poison ?? 0) + v;
  if (k === 'MULTI') m.multi = (m.multi ?? 0) + v;
  if (k === 'CDSEC') m.cdSec = Math.round(((m.cdSec ?? 0) + v) * 10) / 10;
  if (k === 'LIFESTEAL') m.lifesteal = true;
  if (k === 'ESSENCE') {
    if (!m.nation) m.nation = pd.potion.nation;
    else m.nations = [...(m.nations ?? []), pd.potion.nation!];
  }
  if (k === 'SHARP') {
    m.dmg = (m.dmg ?? 0) + v;
    m.crit = (m.crit ?? 0) + (pd.potion.v2 ?? 0);
  }
  if (k === 'CHARGES') m.charges = (m.charges ?? 0) + v;
  if (k === 'STARLIGHT') item = { ...item, star: 2 };
  if (k === 'MORPH_ANY') {
    const pool = ITEMS.filter((d) => d.id !== t.itemId && !d.special && !d.potion && !d.chest && itemAllowed(state, d));
    if (pool.length) item = { ...item, itemId: pool[Math.abs(hashUid(p.uid)) % pool.length].id, mods: undefined };
  }
  if (k === 'CANDY') {
    const boons = (next.boons = { ...(next.boons ?? {}) });
    const eaten = boons.candy ?? 0;
    const val = (pd.potion.flat ?? 0) + v * (eaten + 1);
    boons.candy = eaten + 1;
    const c = pd.potion.candy;
    if (c === 'DMG') m.dmg = (m.dmg ?? 0) + val;
    if (c === 'HEAL') m.heal = (m.heal ?? 0) + val;
    if (c === 'SHIELD') m.shield = (m.shield ?? 0) + val;
    if (c === 'CRIT') m.crit = (m.crit ?? 0) + val;
  }
  if (k === 'PLATING') item = { ...item, sellBonus: item.sellBonus + sellValue(t) };
  if (k === 'MORPH') {
    const td = ITEM_MAP[t.itemId];
    const pool = ITEMS.filter((d) => d.rarity === td.rarity && d.id !== t.itemId && itemAllowed(state, d));
    const pick = (pool.length ? pool : ITEMS.filter((d) => d.rarity === td.rarity && d.id !== t.itemId))[Math.abs(hashUid(p.uid)) % Math.max(1, pool.length)];
    item = { ...item, itemId: pick.id, mods: undefined };
  }
  if (k === 'APPEAR') next.favored = [...new Set([...(next.favored ?? []), t.itemId])];
  if (k === 'COPY') next.stash[firstFreeStash(next)] = newOwned(t.itemId, 1);
  if (k === 'STAR') item = { ...item, star: 4 };
  const brewed: string[] = [];
  if (k === 'BREW') {
    const td = ITEM_MAP[t.itemId];
    const has = (a: string) => !!(a === 'DMG' ? td.st?.dmg : a === 'SHIELD' ? td.st?.block : a === 'HEAL' ? td.st?.heal : 0);
    const opts: [keyof typeof m, number, string][] = [['cd', 6, 'rychlost']];
    if (has('DMG')) opts.push(['dmg', 3, 'poškození'], ['crit', 8, 'kritický zásah']);
    if (has('SHIELD')) opts.push(['shield', 6, 'štít']);
    if (has('HEAL')) opts.push(['heal', 5, 'léčení']);
    const rng = rngFor(state, 4000 + hashUid(p.uid));
    for (let i = 0; i < v; i++) {
      const [key, val, label] = rng.pick(opts);
      (m as Record<string, number>)[key] = ((m as Record<string, number>)[key] ?? 0) + val;
      brewed.push(label);
    }
  }
  setAt(next, from, null);
  setAt(next, to, item);
  // efekty „když použijete lektvar“ (na tento předmět / jakýkoli)
  itemTrigger(next, 'POTION_ON', item.uid, 9);
  itemTrigger(next, 'POTION', undefined, 10);
  const star = resolveFusions(next);
  const name = ITEM_MAP[t.itemId].name;
  const msg =
    k === 'SEAL' ? `${name}: nyní patří i k národu ${NATION_MAP[state.nationId]?.name}.` : k === 'STAR' ? `${name}: povýšení na ★★★!` : k === 'BREW' ? `${name}: pálenka přidala ${brewed.join(' a ')}.` : k === 'MORPH' ? `${name} se proměnil v: ${ITEM_MAP[item.itemId].name}.` : k === 'COPY' ? `Kopie: ${name} je v batohu.` : k === 'APPEAR' ? `${name} se teď bude objevovat častěji.` : k === 'PLATING' ? `${name}: prodejní cena zdvojnásobena.` : `${name}: vylepšení (${pd.name}).`;
  return { state: next, ok: true, sound: star || k === 'STAR' ? 'fusion' : 'levelup', fusedStar: star, message: msg };
}

/** Kupecká směnka v batohu (index), nebo -1 */
export function voucherIdx(state: RunState): number {
  return state.stash.findIndex((i) => i && ITEM_MAP[i.itemId].potion?.kind === 'VOUCHER');
}

export function mirrorIdx(state: RunState): number {
  return state.stash.findIndex((i) => i && ['MIRROR', 'ROYAL'].includes(ITEM_MAP[i.itemId].potion?.kind ?? ''));
}

/** Zrcadlové kapky: další nabídky na trhu se změní na kopie vybrané */
export function mirrorOffer(state: RunState, offerUid: string): ActionResult {
  const mi = mirrorIdx(state);
  const offer = state.shop.find((o) => o.uid === offerUid);
  if (mi < 0) return fail(state, 'Nemáte Zrcadlové kapky.');
  if (!offer || offer.sold || ITEM_MAP[offer.itemId].potion) return fail(state, 'Vyberte předmět na trhu.');
  const n = ITEM_MAP[state.stash[mi]!.itemId].potion!.v;
  const others = state.shop.filter((o) => o.uid !== offerUid && !o.frozen && o.itemId !== offer.itemId);
  // přednostně nahradit prodané nabídky, pak ty nejvíc vpravo
  const order = [...others.filter((o) => o.sold), ...others.filter((o) => !o.sold).reverse()];
  const repl = new Set(order.slice(0, n).map((o) => o.uid));
  if (!repl.size) return fail(state, 'Na trhu není co nahradit (odemkněte zamčené nabídky).');
  const next = cloneState(state);
  next.stash[mi] = null;
  next.shop = next.shop.map((o) => (repl.has(o.uid) ? { uid: uid('o'), itemId: offer.itemId, price: offer.price, frozen: false, sold: false } : o));
  return { state: next, ok: true, sound: 'levelup', message: `Na trhu je teď ${repl.size + 1}× ${ITEM_MAP[offer.itemId].name}.` };
}

/** Koupí nabídku výměnou za kupeckou směnku */
export function buyWithVoucher(state: RunState, offerUid: string): ActionResult {
  const vi = voucherIdx(state);
  const offer = state.shop.find((o) => o.uid === offerUid);
  if (vi < 0) return fail(state, 'Nemáte kupeckou směnku.');
  if (!offer || offer.sold) return fail(state, 'Nabídka už není k dispozici.');
  if (ITEM_MAP[offer.itemId].potion?.kind === 'VOUCHER') return fail(state, 'Směnku nelze měnit za směnku.');
  const tmp = cloneState(state);
  tmp.stash[vi] = null;
  tmp.shop = tmp.shop.map((o) => (o.uid === offerUid ? { ...o, free: true } : o));
  const r = buyOffer(tmp, offerUid);
  if (!r.ok) return fail(state, r.message ?? 'Nelze koupit.');
  return { ...r, message: r.message ?? `${ITEM_MAP[offer.itemId].name} získán za směnku.` };
}

export function sellItem(state: RunState, loc: Loc): ActionResult {
  const it = getAt(state, loc);
  if (!it) return fail(state, 'Zde není žádný předmět.');
  if (ITEM_MAP[it.itemId].special === 'CURSED') return fail(state, 'Prokletý předmět nelze prodat.');
  const next = cloneState(state);
  const v = sellValue(it);
  itemTrigger(next, 'SELL', it.uid, 8);
  setAt(next, loc, null);
  next.gold += v;
  return { state: next, ok: true, sound: 'sell', message: `${ITEM_MAP[it.itemId].name} prodán za ${v} zl.` };
}

export function reroll(state: RunState): ActionResult {
  const free = state.freeRerollsLeft > 0;
  const cost = rerollCost(state);
  if (!free && state.gold < cost) return fail(state, 'Nemáte dost zlata na přehození.');
  const next = cloneState(state);
  if (free) next.freeRerollsLeft--;
  else {
    next.gold -= cost;
    if ((next.boons?.cheap ?? 0) > 0) next.boons = { ...next.boons, cheap: next.boons!.cheap - 1 };
  }
  next.rerollCount++;
  const rng = rngFor(next, 100 + next.rerollCount);
  const forced = (next.luckyRerolls ?? 0) > 0;
  const lucky = maybeLucky(next, rng, forced ? 100 : luckOf(next));
  if (lucky && forced) next.luckyRerolls = (next.luckyRerolls ?? 0) - 1;
  next.shop = lucky ? lucky.shop : rollShop(next, rng);
  next.lucky = lucky?.lucky ?? null;
  if (lucky) return { state: next, ok: true, sound: 'levelup', message: `🍀 ${LUCKY_INFO[lucky.lucky].name}!` };
  return { state: next, ok: true, sound: 'reroll' };
}

export function toggleFreeze(state: RunState, offerUid: string): RunState {
  return { ...state, shop: state.shop.map((o) => (o.uid === offerUid && !o.sold ? { ...o, frozen: !o.frozen } : o)) };
}

/** Zmrazí celý obchod (jako kostka ledu v Oaken Tower); když už je zmrazený, rozmrazí ho */
export function freezeShop(state: RunState): RunState {
  const open = state.shop.filter((o) => !o.sold);
  const all = open.length > 0 && open.every((o) => o.frozen);
  return { ...state, shop: state.shop.map((o) => (o.sold ? o : { ...o, frozen: !all })) };
}

export function shopFrozen(state: RunState): boolean {
  const open = state.shop.filter((o) => !o.sold);
  return open.length > 0 && open.every((o) => o.frozen);
}

function applyLevel(state: RunState): void {
  const lvl = levelForXp(state.xp);
  while (state.level < lvl) {
    state.level++;
    itemTrigger(state, 'LEVEL', undefined, 50 + state.level);
    const L = state.level;
    // liché úrovně: zásilka z metropole (truhly jsou jen za sloučení – jako v originále)
    if (L % 2 === 1) state.queuedShipments++;
  }
}

export function buyXp(state: RunState): ActionResult {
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
    message: up ? `Úroveň ${next.level}! Víc životů, vyšší příjem a lepší zboží.` : undefined,
  };
}

/** Cena okamžitého postupu na další úroveň (1 zl. za každou chybějící zkušenost) */
export function levelUpCost(state: RunState): number | null {
  const x = xpToNext(state);
  return x ? Math.max(1, x.need - x.have) : null;
}

export function levelUp(state: RunState): ActionResult {
  const cost = levelUpCost(state);
  if (cost === null) return fail(state, 'Dosáhli jste nejvyšší úrovně.');
  if (state.gold < cost) return fail(state, `Na vylepšení potřebujete ${cost} zl.`);
  const next = cloneState(state);
  next.gold -= cost;
  next.xp = levelXp(state.level + 1);
  applyLevel(next);
  promoteChoice(next);
  return { state: next, ok: true, sound: 'levelup', message: `Úroveň ${next.level}! Víc životů, vyšší příjem, vzácnější zboží a truhla v batohu.` };
}

/** Co přinese další úroveň */
export function nextLevelPreview(state: RunState): { hp: number; income: number; slot: boolean; chest: Rarity; shipment: boolean } | null {
  const L = state.level + 1;
  const up = { ...state, level: L };
  return {
    hp: maxHpOf(up) - maxHpOf(state),
    income: 5,
    slot: unlockedSlots(up) > unlockedSlots(state),
    chest: L <= 3 ? 'BRONZE' : L <= 5 ? 'SILVER' : L <= 8 ? 'GOLD' : 'DIAMOND',
    shipment: L % 2 === 1,
  };
}

export function openChest(state: RunState, loc: Loc): ActionResult {
  const it = getAt(state, loc);
  const r = it && ITEM_MAP[it.itemId].chest;
  if (!it || !r) return fail(state, 'Tohle není truhla.');
  if (state.pendingChoice) return fail(state, 'Nejdřív dokončete aktuální volbu.');
  const rng = rngFor(state, 900 + hashUid(it.uid));
  const pool = ITEMS.filter((i) => i.rarity === r && itemAllowed(state, i));
  const opts: string[] = [];
  const nOpts = state.perks.some((p) => PERK_MAP[p]?.chest4) ? 4 : 3;
  while (opts.length < nOpts && pool.length) {
    const d = rng.weighted(pool, (x) => biasWeight(state, x));
    opts.push(d.id);
    pool.splice(pool.indexOf(d), 1);
  }
  return { state: { ...state, pendingChoice: { kind: 'CHEST', options: opts, chestUid: it.uid } }, ok: true, sound: 'coin' };
}

export function cancelChoice(state: RunState): RunState {
  return state.pendingChoice?.kind === 'CHEST' ? { ...state, pendingChoice: null } : state;
}

function hashUid(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h & 0xffff;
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

const sgn = (n: number) => (n >= 0 ? `+${n}` : `−${-n}`);

function applyEffects(state: RunState, effects: EncounterEffect[], rng: Rng): string[] {
  const msgs: string[] = [];
  for (const ef of effects) {
    switch (ef.kind) {
      case 'GOLD':
        state.gold = Math.max(0, state.gold + ef.amount);
        msgs.push(`${sgn(ef.amount)} zl.`);
        break;
      case 'XP':
        state.xp += ef.amount;
        applyLevel(state);
        msgs.push(`+${ef.amount} zkušeností.`);
        break;
      case 'LIFE':
        state.lives = Math.max(1, state.lives + ef.amount);
        msgs.push(`${sgn(ef.amount)} srdce.`);
        break;
      case 'MAXHP':
        state.bonusMaxHp += ef.amount;
        msgs.push(`+${ef.amount} max. životů.`);
        break;
      case 'LUCK':
        state.luck = (state.luck ?? 0) + ef.amount;
        msgs.push(`+${ef.amount} % štěstí.`);
        break;
      case 'REROLL':
        state.freeRerollsLeft += ef.amount;
        msgs.push(`+${ef.amount} přehození zdarma.`);
        break;
      case 'STASH':
        // batoh je neomezený – starší efekt dává zlato
        state.gold += ef.amount * 2;
        msgs.push(`+${ef.amount * 2} zlata.`);
        break;
      case 'RES':
      case 'VILLAGER':
        // dřívější suroviny a osadníci: nyní zlato
        state.gold = Math.max(0, state.gold + ef.amount * 5);
        msgs.push(`${sgn(ef.amount * 5)} zlata.`);
        break;
      case 'PERK':
        if (!state.perks.includes(ef.perkId)) state.perks.push(ef.perkId);
        break;
      case 'FREE_ITEM': {
        const def = randomItemOf(rng, state, ef.rarity, ef.tag === 'MAIN' ? mainTag(state) : ef.tag);
        if (def) {
          const ok = giveItem(state, { ...newOwned(def.id, ef.star), ...(ef.mods ? { mods: { ...ef.mods } } : {}) });
          msgs.push(ok ? `${def.name} ${'★'.repeat(ef.star)} získán.` : `${def.name} prodán (plno).`);
        }
        break;
      }
      case 'DELAYED': {
        state.delayed = [...(state.delayed ?? []), { day: state.day + ef.days, label: ef.label, effects: ef.effects }];
        msgs.push(`${ef.label} – za ${ef.days} ${ef.days === 1 ? 'den' : ef.days < 5 ? 'dny' : 'dní'}.`);
        break;
      }
      case 'SPECIAL_ITEM': {
        const pool = ITEMS.filter((d) => d.special === ef.special);
        if (pool.length) {
          const def = rng.pick(pool);
          const ok = giveItem(state, newOwned(def.id, 1));
          msgs.push(ok ? `${def.name} získán.` : `${def.name} se nevešel.`);
        }
        break;
      }
      case 'POTION': {
        const vials = POTIONS.filter((p) => ['DMG', 'CRIT', 'SHIELD', 'HEAL', 'CD'].includes(p.potion!.kind));
        const got: string[] = [];
        for (let i = 0; i < ef.count; i++) {
          const id = ef.potionId === 'RANDOM' ? rng.pick(vials).id : ef.potionId;
          state.stash[firstFreeStash(state)] = newOwned(id, 1);
          got.push(ITEM_MAP[id].name);
        }
        msgs.push(`Do batohu: ${got.join(', ')}.`);
        break;
      }
      case 'RANDOM_SLOTS': {
        const kinds: SlotType[] = SPECIAL_SLOTS;
        let done = 0;
        for (let i = 0; i < ef.n; i++) {
          const normals = state.slots.map((s, j) => ({ s, j })).filter((x) => x.s.type === 'NORMAL');
          if (!normals.length) break;
          const pick = rng.pick(normals);
          state.slots[pick.j] = { ...state.slots[pick.j], type: rng.pick(kinds) };
          done++;
        }
        msgs.push(done ? `Přestavěno pozic: ${done}.` : 'Není co přestavět.');
        if (!done) state.gold += 6;
        break;
      }
      case 'BLESSING': {
        const owned = new Set(state.perks);
        const pool = rng.shuffle(BLESSINGS.filter((b) => !owned.has(b.id)).map((b) => b.id));
        if (pool.length) {
          state.pendingChoice = { kind: 'PERK', options: pool.slice(0, 2) };
          msgs.push('Vyberte si požehnání.');
        }
        break;
      }
      case 'DAILY': {
        const d = { xp: 0, rerolls: 0, gold: 0, ...(state.perDay ?? {}) };
        d.xp += ef.xp ?? 0;
        d.rerolls += ef.rerolls ?? 0;
        d.gold += ef.gold ?? 0;
        state.perDay = d;
        const parts = [ef.xp && `+${ef.xp} zkušeností`, ef.rerolls && `+${ef.rerolls} přehození`, ef.gold && `+${ef.gold} zlaté`].filter(Boolean);
        msgs.push(`Každý den navíc: ${parts.join(', ')}.`);
        break;
      }
      case 'BUFF': {
        const fits = (it: OwnedItem) => {
          const d = ITEM_MAP[it.itemId];
          if (d.chest || d.potion) return false;
          if (ef.need === 'ANY') return !!d.cooldown;
          const st = d.st ?? {};
          return ef.need === 'DMG' ? !!st.dmg : ef.need === 'SHIELD' ? !!st.block : ef.need === 'HEAL' ? !!st.heal : !!d.cooldown;
        };
        let idx = state.slots.map((_, i) => i).filter((i) => state.slots[i].item && fits(state.slots[i].item!));
        if (ef.one && idx.length) idx = [rng.pick(idx)];
        for (const i of idx) {
          const it = state.slots[i].item!;
          const m = { ...(it.mods ?? {}) };
          for (const [k, v] of Object.entries(ef.mods)) (m as Record<string, number>)[k] = ((m as Record<string, number>)[k] ?? 0) + (v as number);
          state.slots[i] = { ...state.slots[i], item: { ...it, mods: m } };
        }
        msgs.push(idx.length ? (ef.one ? `${ITEM_MAP[state.slots[idx[0]].item!.itemId].name} trvale vylepšen.` : `Trvale vylepšeno předmětů: ${idx.length}.`) : 'V pevnosti není vhodný předmět – získáváte 6 zl.');
        if (!idx.length) state.gold += 6;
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
        const cands = state.slots.map((s, i) => ({ s, i })).filter((x) => x.s.item && x.s.item.star < 2 && !ITEM_MAP[x.s.item.itemId].special);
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
  if (pc.kind === 'CHEST') {
    const loc = allLocs(next).find((l) => getAt(next, l)?.uid === pc.chestUid);
    const item = newOwned(optionId, 1);
    if (loc) setAt(next, loc, item);
    else giveItem(next, item);
    const star = resolveFusions(next);
    promoteChoice(next);
    return { state: next, ok: true, sound: star ? 'fusion' : 'levelup', fusedStar: star, message: `Z truhly: ${ITEM_MAP[optionId].name}${star ? ` – sloučeno na ${'★'.repeat(star)}!` : ''}` };
  }
  if (pc.kind === 'PERK') {
    const p = PERK_MAP[optionId];
    next.perks.push(optionId);
    next.gold += p.startGold ?? 0;
    next.xp += p.startXp ?? 0;
    next.lives += p.extraLives ?? 0;
    next.freeRerollsLeft += p.freeRerollsPerDay ?? 0;
    if (p.freeItemRarity) {
      const def = randomItemOf(rng, next, p.freeItemRarity);
      if (def) giveItem(next, newOwned(def.id, 1));
    }
    if (p.shopBonus) next.shop = rollShop(next, rngFor(next, 3));
    if (p.grantLucky) next.luckyRerolls = (next.luckyRerolls ?? 0) + p.grantLucky;
    if (p.grantSlots) for (let i = 0; i < p.grantSlots.n; i++) applyEffects(next, [{ kind: 'ADD_SLOT_TYPE', slotType: p.grantSlots.type }], rng);
    for (const st of p.startSlots ?? []) applyEffects(next, [{ kind: 'ADD_SLOT_TYPE', slotType: st }], rng);
    if (p.startItem && ITEM_MAP[p.startItem]) giveItem(next, newOwned(p.startItem, 1));
    next.gold = Math.max(0, next.gold);
    applyLevel(next);
    msg = `${p.blessing ? 'Požehnání' : 'Výsada'}: ${p.name}.`;
  } else {
    const c = CHOICE_MAP[optionId];
    if (pc.kind === 'ENCOUNTER') next.picks = { ...(next.picks ?? {}), [next.day]: optionId };
    msg = `${c.name}: ${applyEffects(next, c.effects, rng).join(' ')}`;
  }
  promoteChoice(next);
  return { state: next, ok: true, sound: 'levelup', message: msg };
}

// ---------------------------------------------------------------------------
// Dny a boje
// ---------------------------------------------------------------------------

export function isEncounterDay(state: RunState): boolean {
  if (state.endless) return state.day % 3 === 0 || state.day === 18;
  return ENCOUNTER_DAYS.includes(state.day);
}

/** Den události jako v Oaken Tower: ve dny 3, 8, 11, 18 přijde vždy stejný návštěvník,
 *  ve dny 4, 6 a 9 si vybíráte ze 2 návštěvníků (s výsadou Hostinec ze 3), každý nabízí 2 možnosti */
export function rollVisitor(state: RunState): { visitor?: string; visitors?: string[]; options: string[] } {
  const fixed = VISITORS.find((v) => v.fixedDay === state.day && (!state.endless || v.fixedDay >= 18));
  if (fixed) return { visitor: fixed.id, options: [...fixed.options] };
  const valid = new Set(encounterPool(state).map((e) => e.id));
  const ok = VISITORS.filter((v) => !v.fixedDay && v.options.every((o) => valid.has(o)));
  if (!ok.length) return { options: rollEncounter(state) };
  const rng = rngFor(state, 778);
  const w = (id: string) => CHOICE_MAP[id].weight ?? 1;
  const n = state.perks.some((p) => PERK_MAP[p]?.extraVisitorOption) ? 3 : 2;
  const pick = (from: typeof ok, picked: typeof ok) => {
    const clash = (v: (typeof ok)[number]) => picked.some((p) => p === v || p.options.some((o) => v.options.includes(o)));
    let left = from.filter((v) => !clash(v));
    while (picked.length < n && left.length) {
      const v = rng.weighted(left, (x) => Math.min(w(x.options[0]), w(x.options[1])));
      picked.push(v);
      left = left.filter((x) => !clash(x));
    }
    return picked;
  };
  // nejdřív návštěvníci, kteří chodí právě dnes; když jich je málo (nekonečný režim), doplní je ostatní
  const picked = pick(ok, pick(ok.filter((v) => v.day === state.day), []));
  const options = [...new Set(picked.flatMap((v) => v.options))];
  return picked.length === 1 ? { visitor: picked[0].id, options } : { visitors: picked.map((v) => v.id), options };
}

function encounterPool(state: RunState) {
  return ENCOUNTERS.filter((e) => !e.fixed && (e.minLevel ?? 1) <= state.level).filter((e) => {
    for (const ef of e.effects) {
      if (ef.kind === 'ADD_SLOT_TYPE' && !state.slots.some((s) => s.type === 'NORMAL')) return false;
      // obchody „něco za něco“ jen když si je hráč může dovolit
      if (ef.kind === 'GOLD' && ef.amount < 0 && state.gold < -ef.amount) return false;
      if ((ef.kind === 'RES' || ef.kind === 'VILLAGER') && ef.amount < 0 && state.gold < -ef.amount * 5) return false;
      if (ef.kind === 'LIFE' && ef.amount < 0 && state.lives <= -ef.amount + 2) return false;
      if (ef.kind === 'UPGRADE_RANDOM' && !state.slots.some((s) => s.item && s.item.star < 2)) return false;
      if (ef.kind === 'POTION' && ef.potionId === 'crown_brew' && ![...state.slots.map((s) => s.item), ...state.stash].some((i) => i?.star === 2)) return false;
      if (ef.kind === 'BUFF' && state.slots.filter((s) => s.item).length < 2) return false;
    }
    return true;
  });
}

export function rollEncounter(state: RunState): string[] {
  const rng = rngFor(state, 777);
  const pool = encounterPool(state);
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
  // jako v originále: +12 XP za výhru, +8 XP za prohru předchozího dne
  const last = next.history[next.history.length - 1];
  next.xp += (last ? (last.won ? 12 : 8) : 0) + 5 * (NATION_MAP[next.nationId]?.dayXp ?? 0) + (next.perDay?.xp ?? 0);
  applyLevel(next);
  // denní pozice (vyhodnotí se po boji, na začátku dalšího dne)
  dailySlots(next);
  const income = computeIncome(next);
  next.gold += income.total;
  next.lastIncome = income.total;
  // efekty „na začátku dne“ (fungují i z batohu)
  itemTrigger(next, 'DAY', undefined, next.day);
  // přehození od návštěvníků se sčítají, ostatní denní přehození se obnovují
  const carried = next.perDay?.rerolls ? Math.max(0, state.freeRerollsLeft - perkSum(next, 'freeRerollsPerDay') - runMods(next).dailyRerolls) : 0;
  next.freeRerollsLeft = perkSum(next, 'freeRerollsPerDay') + runMods(next).dailyRerolls + (next.perDay?.rerolls ?? 0) + carried;
  if (next.delayed?.length) {
    const due = next.delayed.filter((d) => d.day <= next.day);
    next.delayed = next.delayed.filter((d) => d.day > next.day);
    for (const d of due) applyEffects(next, d.effects, rngFor(next, 56));
  }
  for (const pid of next.perks) {
    const pk = PERK_MAP[pid];
    for (const de of pk?.dayEffects ?? []) if (de.day === next.day) applyEffects(next, de.effects, rngFor(next, 55));
    if (pk?.dailyMaxHp) next.bonusMaxHp += pk.dailyMaxHp;
    if (pk?.voucherEvery && next.day % pk.voucherEvery === 0) next.stash[firstFreeStash(next)] = newOwned('voucher', 1);
  }
  {
    const rng = rngFor(next, 1);
    const lucky = maybeLucky({ ...next, shop: state.shop }, rng, luckOf(next));
    next.shop = lucky ? lucky.shop : rollShop({ ...next, shop: state.shop }, rng);
    next.lucky = lucky?.lucky ?? null;
  }
  if (!next.pendingChoice && isEncounterDay(next)) next.pendingChoice = { kind: 'ENCOUNTER', ...rollVisitor(next) };
  promoteChoice(next);
  return next;
}

/** Denní efekty zvláštních pozic: Čas, Midas, Pandora, Kletba, Divoká */
function dailySlots(state: RunState): void {
  const rng = rngFor(state, 6100 + state.day);
  const un = unlockedSlots(state);
  state.slots = state.slots.map((s, i) => {
    const it = s.item;
    if (!it || i >= un) return s;
    const def = ITEM_MAP[it.itemId];
    if (!def || def.potion || def.chest) return s;
    switch (s.type) {
      case 'TIME':
        return def.st?.cd ? { ...s, item: { ...it, mods: { ...(it.mods ?? {}), cdMult: Math.round((it.mods?.cdMult ?? 1) * 0.95 * 10000) / 10000 } } } : s;
      case 'MIDAS':
        return { ...s, item: { ...it, sellBonus: it.sellBonus + 25 } };
      case 'PANDORA':
        if (def.id !== 'nt_pandora') state.stash[firstFreeStash(state)] = newOwned(it.itemId, 1);
        return s;
      case 'HEX': {
        const st = rng.pick(['burn', 'poison', 'bleed', 'shock'] as const);
        return { ...s, item: { ...it, mods: { ...(it.mods ?? {}), [st]: (it.mods?.[st] ?? 0) + 1 } } };
      }
      case 'WILD': {
        const pool = ITEMS.filter((d) => d.rarity === def.rarity && d.id !== def.id && !d.special && !d.potion && !d.chest && itemAllowed(state, d));
        return pool.length ? { ...s, item: { ...it, itemId: rng.pick(pool).id } } : s;
      }
      default:
        return s;
    }
  });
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
    day: state.day,
    shockBonus: state.boons?.shockDmg ?? 0,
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
  /** poškození jednotlivých předmětů v této bitvě (uid → poškození) */
  itemDamage?: Record<string, number>;
  /** trvalé zisky předmětů ze schopností („trvale získej“) */
  perm?: Record<string, ItemMods>;
}

export function applyBattleResult(state: RunState, res: BattleOutcome): { state: RunState; showVictory: boolean; defeated: boolean; livesLost: number } {
  const next = cloneState(state);
  next.history = [...state.history, { day: state.day, won: res.won, draw: res.draw, opponentName: res.opponentName, damageDealt: res.damageDealt }];
  next.totalDamage += res.damageDealt;
  if (res.itemDamage) {
    const acc = { ...(state.itemDamage ?? {}) };
    for (const [k, v] of Object.entries(res.itemDamage)) acc[k] = (acc[k] ?? 0) + v;
    next.itemDamage = acc;
  }
  next.bestBattleDamage = Math.max(next.bestBattleDamage, res.damageDealt);
  let livesLost = 0;
  // trvalé zisky ze schopností předmětů
  if (res.perm) applyCombatGains(next, res.perm as Record<string, Record<string, number>>);
  if (res.won) {
    next.wins += 1;
    if (state.opponent?.isBoss) next.bossKills = (state.bossKills ?? 0) + 1;
  }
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
  } else if (next.endless && next.day >= ENDLESS_CAP) {
    // nekonečný režim končí 100. dnem (jako Oaken Tower)
    next.phase = 'ENDED';
    next.ended = 'VICTORY';
    defeated = true;
  } else if (next.wins >= WIN_GOAL && !next.victoryShown) {
    next.victoryShown = true;
    showVictory = true;
  }
  return { state: next, showVictory, defeated, livesLost };
}

/** Nekonečný režim končí 100. dnem */
export const ENDLESS_CAP = 100;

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

// ---------------------------------------------------------------------------
// Efekty předmětů mimo boj: na začátku dne (i z batohu), při získání, prodeji,
// úrovni a lektvaru; zisky předmětů v boji (zlato, XP, předměty…)
// ---------------------------------------------------------------------------

type ItemLoc = { it: OwnedItem; loc: Loc };

function ownedLocs(state: RunState): ItemLoc[] {
  const out: ItemLoc[] = [];
  const un = unlockedSlots(state);
  state.slots.forEach((s, i) => i < un && s.item && out.push({ it: s.item, loc: { area: 'fort', idx: i } }));
  state.stash.forEach((s, i) => s && out.push({ it: s, loc: { area: 'stash', idx: i } }));
  return out;
}

/** Konkrétní id předmětu pro „získej“ (náhodná kovaná čepel, karta, předmět národa, kopie nad/pod…) */
function resolveGain(state: RunState, id: string, src: OwnedItem, loc: Loc | null, rng: Rng): string | null {
  const pick = (ids: string[]) => (ids.length ? rng.pick(ids) : null);
  if (id === 'forged') return pick(FORGED_IDS.filter((x) => ITEM_MAP[x]));
  if (id === 'card') return pick(CARD_IDS);
  if (id === 'nat') {
    const n = ITEM_NATION[src.itemId];
    return pick((NATION_SETS[n] ?? []).filter((x) => !ITEM_MAP[x].special));
  }
  if (id === 'bomb') return pick((NATION_SETS.sweden ?? []).filter((x) => ITEM_MAP[x].kind === 'GRENADE'));
  if (id === 'above' || id === 'below') {
    if (!loc || loc.area !== 'fort') return null;
    const idx = loc.idx + (id === 'above' ? FORT_COLS : -FORT_COLS);
    return state.slots[idx]?.item?.itemId ?? null;
  }
  return ITEM_MAP[id] ? id : null;
}

function gainItems(state: RunState, id: string, n: number, src: OwnedItem, loc: Loc | null, rng: Rng): string[] {
  if (id === 'reroll') {
    state.freeRerollsLeft += n;
    return [`+${n} přehození zdarma`];
  }
  const got: string[] = [];
  for (let k = 0; k < n; k++) {
    const gid = resolveGain(state, id, src, loc, rng);
    if (!gid) break;
    giveItem(state, newOwned(gid, 1));
    got.push(ITEM_MAP[gid].name);
  }
  return got;
}

function addMod(it: OwnedItem, stat: string, v: number): OwnedItem {
  const m: Record<string, unknown> = { ...(it.mods ?? {}) };
  const key = stat === 'block' ? 'shield' : stat === 'cdPct' ? 'cd' : stat;
  m[key] = Math.round((((m[key] as number) ?? 0) + v) * 10) / 10;
  return { ...it, mods: m as OwnedItem['mods'] };
}

function replaceItem(state: RunState, uidStr: string, f: (it: OwnedItem) => OwnedItem): void {
  state.slots = state.slots.map((s) => (s.item?.uid === uidStr ? { ...s, item: f(s.item) } : s));
  state.stash = state.stash.map((s) => (s?.uid === uidStr ? f(s) : s));
}

/** Provede akce efektu mimo boj; vrací popisy pro hlášku */
function runEconFx(state: RunState, src: ItemLoc, acts: FxDo[], rng: Rng): string[] {
  const msgs: string[] = [];
  for (const d of acts) {
    switch (d.k) {
      case 'GOLD':
        state.gold += d.v;
        msgs.push(`+${d.v} zl.`);
        break;
      case 'XP':
        state.xp += d.v;
        applyLevel(state);
        msgs.push(`+${d.v} XP`);
        break;
      case 'SELL':
        replaceItem(state, src.it.uid, (x) => ({ ...x, sellBonus: x.sellBonus + d.v }));
        break;
      case 'INCOME':
        state.income = (state.income ?? 0) + d.v;
        msgs.push(`+${d.v} příjmu`);
        break;
      case 'LEVEL':
        for (let k = 0; k < d.v; k++) state.xp = Math.max(state.xp, levelXp(state.level + 1));
        applyLevel(state);
        msgs.push(`úroveň ${state.level}`);
        break;
      case 'POTION': {
        const vials = POTIONS.filter((p) => ['DMG', 'CRIT', 'SHIELD', 'HEAL', 'CD'].includes(p.potion!.kind));
        for (let k = 0; k < d.n; k++) state.stash[firstFreeStash(state)] = newOwned(rng.pick(vials).id, 1);
        msgs.push(`+${d.n} lektvar${d.n > 1 ? 'y' : ''}`);
        break;
      }
      case 'GAIN': {
        const got = gainItems(state, d.id, d.n, src.it, src.loc, rng);
        if (got.length) msgs.push(got.join(', '));
        break;
      }
      case 'ADD': {
        if (!d.perm && d.to !== 'self') break;
        const ctx = { slots: state.slots, unlocked: unlockedSlots(state) };
        const targets =
          src.loc.area === 'fort'
            ? selTargets(ctx, src.loc.idx, d.to, (i) => (state.slots[i]?.item ? itemNations(state.slots[i].item!) : []), (i) => (state.slots[i]?.item ? ITEM_MAP[state.slots[i].item!.itemId].kind : undefined))
                .map((i) => state.slots[i].item!.uid)
            : d.to === 'self'
              ? [src.it.uid]
              : [];
        for (const u of targets) replaceItem(state, u, (x) => addMod(x, d.stat, d.v));
        break;
      }
      default:
        break;
    }
  }
  return msgs;
}

/** Spustí efekty daného spouštěče u vlastněných předmětů (DAY funguje i z batohu) */
export function itemTrigger(state: RunState, when: Fx['on'], onlyUid?: string, salt = 0): string[] {
  const rng = rngFor(state, 3100 + salt);
  const msgs: string[] = [];
  for (const src of ownedLocs(state)) {
    if (onlyUid && src.it.uid !== onlyUid) continue;
    const def = ITEM_MAP[src.it.itemId];
    for (const f of def.fx?.[src.it.star - 1] ?? []) if (f.on === when) msgs.push(...runEconFx(state, src, f.do, rng));
  }
  return msgs;
}

/** Trvalé zisky a hospodářské efekty předmětů z boje */
function applyCombatGains(state: RunState, perm: Record<string, Record<string, number>>): void {
  const rng = rngFor(state, 4242);
  for (const [u, gains] of Object.entries(perm)) {
    const src = ownedLocs(state).find((x) => x.it.uid === u);
    for (const [k, v] of Object.entries(gains)) {
      if (!v) continue;
      if (k === 'gold') state.gold += v;
      else if (k === 'xp') {
        state.xp += v;
        applyLevel(state);
      } else if (k === 'income') state.income = (state.income ?? 0) + v;
      else if (k === 'sell') replaceItem(state, u, (x) => ({ ...x, sellBonus: x.sellBonus + v }));
      else if (k === 'level') {
        state.xp = Math.max(state.xp, levelXp(state.level + v));
        applyLevel(state);
      } else if (k === 'potions') {
        const vials = POTIONS.filter((p) => ['DMG', 'CRIT', 'SHIELD', 'HEAL', 'CD'].includes(p.potion!.kind));
        for (let i = 0; i < v; i++) state.stash[firstFreeStash(state)] = newOwned(rng.pick(vials).id, 1);
      } else if (k.startsWith('gain:')) {
        if (src) gainItems(state, k.slice(5), Math.min(10, Math.round(v)), src.it, src.loc, rng);
      } else if (k === 'lifesteal') {
        replaceItem(state, u, (x) => ({ ...x, mods: { ...(x.mods ?? {}), lifesteal: true } }));
      } else replaceItem(state, u, (x) => addMod(x, k, v));
    }
  }
}
