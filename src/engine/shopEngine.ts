// Shop engine: zlato, XP/věky, obchod s chytrým vychýlením, fúze, prodej, setkání
import { BUILDINGS, BUILDING_MAP } from '../data/buildings';
import { CONSUMABLES, CONSUMABLE_MAP } from '../data/consumables';
import { ENCOUNTERS, ENCOUNTER_MAP, MILESTONE_DAYS, PERK_MAP } from '../data/encounters';
import { HERO_MAP, NATION_MAP } from '../data/nations';
import { SLOT_MAP, createBaseNodes, defaultLaneForNode } from '../data/slots';
import type {
  AgeTier,
  BuildingDef,
  ConsumableDef,
  InventoryItem,
  MapNode,
  PlacedBuilding,
  Rarity,
  RunState,
  ShopCard,
  SlotType,
  SynergyTag,
  Tier,
} from '../types/game';
import { Rng, uid } from '../utils/rng';
import { buildingAt, cloneModifier, fuseBuilding, nodeById, recomputeAll, sealPositional } from './synergyEngine';

export const RUN_VERSION = 3;
export const XP_COST = 4;
export const XP_GAIN = 4;
export const REROLL_COST = 1;
export const SHOP_SIZE = 5;
export const WIN_GOAL = 10;
export const ENDLESS_GOAL = 100;
export const START_PRESTIGE = 100;
export const AGE_THRESHOLDS = [0, 10, 26, 48]; // kumulativní XP pro věk I..IV
export const AGE_NAMES: Record<AgeTier, string> = { 1: 'Osada', 2: 'Království', 3: 'Impérium', 4: 'Zlatý věk' };
export const AGE_ROMAN: Record<AgeTier, string> = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV' };

export const RARITY_ODDS: Record<AgeTier, Record<Rarity, number>> = {
  1: { COMMON: 70, RARE: 25, EPIC: 5, LEGENDARY: 0 },
  2: { COMMON: 55, RARE: 32, EPIC: 11, LEGENDARY: 2 },
  3: { COMMON: 40, RARE: 35, EPIC: 19, LEGENDARY: 6 },
  4: { COMMON: 28, RARE: 35, EPIC: 25, LEGENDARY: 12 },
};

export interface ActionResult {
  state: RunState;
  ok: boolean;
  message?: string;
  sound?: 'drop' | 'fusion' | 'coin' | 'error' | 'potion' | 'sell' | 'levelup';
  fusedTier?: Tier;
}

const fail = (state: RunState, message: string): ActionResult => ({ state, ok: false, message, sound: 'error' });

export function ageForXp(xp: number): AgeTier {
  let age: AgeTier = 1;
  for (let i = 0; i < AGE_THRESHOLDS.length; i++) if (xp >= AGE_THRESHOLDS[i]) age = (i + 1) as AgeTier;
  return age;
}

export function isNodeUnlocked(state: Pick<RunState, 'age' | 'bonusNodes'>, node: MapNode): boolean {
  if (node.unlockOrder <= state.age) return true;
  return node.unlockOrder >= 5 && node.unlockOrder - 4 <= state.bonusNodes;
}

export interface IncomeBreakdown {
  base: number;
  age: number;
  buildings: number;
  slots: number;
  nation: number;
  perks: number;
  interest: number;
  total: number;
}

export function computeInterest(state: RunState): number {
  return NATION_MAP[state.nationId]?.interest ? Math.min(3, Math.floor(state.gold / 5)) : 0;
}

export function computeIncome(state: RunState): IncomeBreakdown {
  const base = 6;
  const age = state.age * 2;
  let buildings = 0;
  let slots = 0;
  for (const b of state.buildings) {
    const def = BUILDING_MAP[b.buildingId];
    if (def.goldPerDay) buildings += def.goldPerDay[b.tier - 1];
    const node = nodeById(state.nodes, b.nodeId);
    if (node) slots += SLOT_MAP[node.slotType].goldPerDay ?? 0;
  }
  const nation = NATION_MAP[state.nationId]?.goldBonus ?? 0;
  const perks = state.activePerks.reduce((s, p) => s + (PERK_MAP[p]?.goldBonus ?? 0), 0);
  const interest = computeInterest(state);
  return { base, age, buildings, slots, nation, perks, interest, total: base + age + buildings + slots + nation + perks + interest };
}

export function computeFreeRerolls(state: RunState): number {
  let n = 0;
  for (const b of state.buildings) {
    const def = BUILDING_MAP[b.buildingId];
    if (def.freeRerolls) n += def.freeRerolls[b.tier - 1];
  }
  return n;
}

function itemTags(kind: 'BUILDING' | 'CONSUMABLE', id: string): SynergyTag[] {
  return kind === 'BUILDING' ? BUILDING_MAP[id].tags : CONSUMABLE_MAP[id].tags;
}

/** Chytré vychýlení: +35 % váha za každou budovu na mapě se shodným tagem */
export function biasWeight(state: RunState, kind: 'BUILDING' | 'CONSUMABLE', id: string): number {
  const tags = itemTags(kind, id);
  let w = 1;
  for (const b of state.buildings) {
    const bt = BUILDING_MAP[b.buildingId].tags;
    if (bt.some((t) => tags.includes(t))) w += 0.35;
  }
  const nation = NATION_MAP[state.nationId];
  if (nation && tags.some((t) => nation.favoredTags.includes(t))) w += 0.25;
  return w;
}

export function rollShop(state: RunState, rng: Rng): ShopCard[] {
  const cards: ShopCard[] = [];
  const odds = RARITY_ODDS[state.age];
  const rarities: Rarity[] = ['COMMON', 'RARE', 'EPIC', 'LEGENDARY'];
  for (let i = 0; i < SHOP_SIZE; i++) {
    const rarity = rng.weighted(rarities, (r) => odds[r]);
    const wantConsumable = rng.chance(0.24);
    let pool: (BuildingDef | ConsumableDef)[] = wantConsumable
      ? CONSUMABLES.filter((c) => c.rarity === rarity)
      : BUILDINGS.filter((b) => b.rarity === rarity);
    let kind: 'BUILDING' | 'CONSUMABLE' = wantConsumable ? 'CONSUMABLE' : 'BUILDING';
    if (pool.length === 0) {
      pool = BUILDINGS.filter((b) => b.rarity === rarity);
      kind = 'BUILDING';
    }
    if (pool.length === 0) {
      pool = BUILDINGS.filter((b) => b.rarity === 'COMMON');
      kind = 'BUILDING';
    }
    const item = rng.weighted(pool, (it) => biasWeight(state, kind, it.id));
    cards.push({ uid: uid('card'), kind, defId: item.id, price: item.cost });
  }
  return cards;
}

function rngFor(state: RunState, salt: number): Rng {
  return new Rng((state.seed ^ Math.imul(state.day + 17, 2654435761) ^ Math.imul(salt + 3, 40503)) >>> 0);
}

function finalize(state: RunState): RunState {
  const buildings = recomputeAll(state.buildings, state.nodes, state.nationId);
  return { ...state, buildings, age: ageForXp(state.xp) };
}

export function createRun(nationId: string, heroId: string, seed?: number): RunState {
  const s = seed ?? Math.floor(Math.random() * 2 ** 31);
  const rng = new Rng(s);
  const nodes = createBaseNodes();
  // jedno náhodné speciální pole na začátku
  const startSlot = rng.pick<SlotType>(['BURN_CRATER', 'POISON_SWAMP', 'HOLY_WELL', 'ECHO_SPRING']);
  const startNode = rng.pick(['n2', 'n6', 'n1', 'n5']);
  nodes.forEach((n) => {
    if (n.id === startNode) n.slotType = startSlot;
  });
  const hero = HERO_MAP[heroId];
  const heroNode = nodes.find((n) => n.id === 'n3')!;
  const heroBuilding: PlacedBuilding = {
    instanceId: uid('hero'),
    buildingId: hero.buildingId,
    nodeId: heroNode.id,
    tier: 1,
    lane: 'MID',
    permanentModifiers: [],
    positionalModifiers: [],
    goldInvested: 0,
  };
  let state: RunState = {
    version: RUN_VERSION,
    runId: uid('run'),
    seed: s,
    nationId,
    heroId,
    day: 1,
    gold: 0,
    xp: 0,
    age: 1,
    trophies: 0,
    prestige: START_PRESTIGE,
    endless: false,
    victoryShown: false,
    victoryDay: 0,
    nodes,
    bonusNodes: 0,
    buildings: [heroBuilding],
    shop: [],
    freeRerollsLeft: 0,
    rerollCount: 0,
    inventory: [],
    activePerks: [],
    pendingEncounter: null,
    encounterDaysDone: [],
    history: [],
    phase: 'SHOP',
    opponent: null,
    bestHit: 0,
    totalDamage: 0,
    bestBattleDamage: 0,
    lastIncome: 0,
  };
  state = finalize(state);
  const income = computeIncome(state);
  state.gold = income.total + 2;
  state.lastIncome = income.total;
  state.shop = rollShop(state, rngFor(state, 1));
  state.freeRerollsLeft = computeFreeRerolls(state);
  return state;
}

export function reroll(state: RunState): ActionResult {
  const free = state.freeRerollsLeft > 0;
  if (!free && state.gold < REROLL_COST) return fail(state, 'Nemáte dost zlata na přehození.');
  const next: RunState = {
    ...state,
    gold: free ? state.gold : state.gold - REROLL_COST,
    freeRerollsLeft: free ? state.freeRerollsLeft - 1 : state.freeRerollsLeft,
    rerollCount: state.rerollCount + 1,
  };
  next.shop = rollShop(next, rngFor(next, 100 + next.rerollCount));
  return { state: next, ok: true, sound: 'coin' };
}

export function buyXp(state: RunState): ActionResult {
  if (state.age >= 4) return fail(state, 'Již jste dosáhli Zlatého věku.');
  if (state.gold < XP_COST) return fail(state, 'Nemáte dost zlata na zkušenosti.');
  const prevAge = state.age;
  const next = finalize({ ...state, gold: state.gold - XP_COST, xp: state.xp + XP_GAIN });
  const leveled = next.age > prevAge;
  return {
    state: next,
    ok: true,
    sound: leveled ? 'levelup' : 'coin',
    message: leveled ? `Nový věk: ${AGE_NAMES[next.age]}! Odemčeno nové pole a lepší karty.` : undefined,
  };
}

function newPlaced(buildingId: string, node: MapNode, tier: Tier, gold: number): PlacedBuilding {
  return {
    instanceId: uid('b'),
    buildingId,
    nodeId: node.id,
    tier,
    lane: defaultLaneForNode(node),
    permanentModifiers: [],
    positionalModifiers: [],
    goldInvested: gold,
  };
}

/** Společná logika umístění budovy / aplikace spotřebního předmětu */
function placeItem(
  state: RunState,
  kind: 'BUILDING' | 'CONSUMABLE',
  defId: string,
  tier: Tier,
  nodeId: string,
  price: number,
): ActionResult {
  const node = nodeById(state.nodes, nodeId);
  if (!node) return fail(state, 'Neplatné pole.');
  if (!isNodeUnlocked(state, node)) return fail(state, 'Toto pole je zatím zamčené.');
  if (state.gold < price) return fail(state, 'Nemáte dost zlata.');
  const existing = buildingAt(state.buildings, nodeId);

  if (kind === 'BUILDING') {
    const def = BUILDING_MAP[defId];
    if (!existing) {
      const placed = newPlaced(defId, node, tier, price);
      const pre = finalize({ ...state, gold: state.gold - price, buildings: [...state.buildings, placed] });
      return { state: pre, ok: true, sound: 'drop', message: `${def.name} postavena.` };
    }
    if (existing.buildingId !== defId) return fail(state, 'Pole je obsazené jinou budovou.');
    if (existing.tier >= 3) return fail(state, 'Budova už má maximální úroveň ★★★.');
    // fúze: nejprve zapečetit aktuální poziční bonusy
    let fused = fuseBuilding(existing, price);
    if (tier >= 2 && fused.tier < 3) fused = fuseBuilding(fused, 0);
    const buildings = state.buildings.map((b) => (b.instanceId === existing.instanceId ? fused : b));
    const next = finalize({ ...state, gold: state.gold - price, buildings });
    return {
      state: next,
      ok: true,
      sound: 'fusion',
      fusedTier: fused.tier,
      message: `${def.name} sloučena na ${'★'.repeat(fused.tier)}! Poziční bonusy zapečetěny.`,
    };
  }

  // spotřební předmět
  const c = CONSUMABLE_MAP[defId];
  if (!existing) return fail(state, 'Předmět musíte použít na postavenou budovu.');
  const edef = BUILDING_MAP[existing.buildingId];
  let updated: PlacedBuilding = existing;
  let msg = '';
  let sound: ActionResult['sound'] = 'potion';
  let fusedTier: Tier | undefined;
  if (c.effect.kind === 'TIER_UP') {
    if (existing.tier >= 3) return fail(state, 'Budova už má maximální úroveň.');
    updated = fuseBuilding(existing, price);
    fusedTier = updated.tier;
    sound = 'fusion';
    msg = `${edef.name} vylepšena na ${'★'.repeat(updated.tier)}!`;
  } else if (c.effect.kind === 'SEAL') {
    if (existing.positionalModifiers.length === 0) return fail(state, 'Budova nemá žádné poziční bonusy k zapečetění.');
    updated = { ...sealPositional(existing), goldInvested: existing.goldInvested + price };
    msg = `Poziční bonusy budovy ${edef.name} byly zapečetěny!`;
  } else {
    if (edef.category === 'SUPPORT' || edef.id === 'market') {
      return fail(state, 'Tato budova nevysílá jednotky – použijte předmět na produkční budovu, hrdinu nebo obranu.');
    }
    const mod = cloneModifier({ ...c.effect.modifier, id: uid('perm'), isPermanent: true });
    updated = { ...existing, permanentModifiers: [...existing.permanentModifiers, mod], goldInvested: existing.goldInvested + price };
    msg = `${c.name} použit na ${edef.name}.`;
  }
  const buildings = state.buildings.map((b) => (b.instanceId === existing.instanceId ? updated : b));
  return { state: finalize({ ...state, gold: state.gold - price, buildings }), ok: true, sound, message: msg, fusedTier };
}

export function canDropOn(state: RunState, kind: 'BUILDING' | 'CONSUMABLE', defId: string, nodeId: string): boolean {
  const node = nodeById(state.nodes, nodeId);
  if (!node || !isNodeUnlocked(state, node)) return false;
  const existing = buildingAt(state.buildings, nodeId);
  if (kind === 'BUILDING') return !existing || (existing.buildingId === defId && existing.tier < 3);
  if (!existing) return false;
  const c = CONSUMABLE_MAP[defId];
  const edef = BUILDING_MAP[existing.buildingId];
  if (c.effect.kind === 'TIER_UP') return existing.tier < 3;
  if (c.effect.kind === 'SEAL') return existing.positionalModifiers.length > 0;
  return edef.category !== 'SUPPORT' && edef.id !== 'market';
}

export function buyCard(state: RunState, cardUid: string, nodeId: string): ActionResult {
  const card = state.shop.find((c) => c.uid === cardUid);
  if (!card || card.sold) return fail(state, 'Karta už není k dispozici.');
  const res = placeItem(state, card.kind, card.defId, 1, nodeId, card.price);
  if (!res.ok) return res;
  res.state = { ...res.state, shop: res.state.shop.map((c) => (c.uid === cardUid ? { ...c, sold: true } : c)) };
  return res;
}

export function placeInventory(state: RunState, invUid: string, nodeId: string): ActionResult {
  const item = state.inventory.find((i) => i.uid === invUid);
  if (!item) return fail(state, 'Předmět nenalezen.');
  const res = placeItem(state, item.kind, item.defId, item.tier, nodeId, 0);
  if (!res.ok) return res;
  res.state = { ...res.state, inventory: res.state.inventory.filter((i) => i.uid !== invUid) };
  return res;
}

export function moveBuilding(state: RunState, instanceId: string, nodeId: string): ActionResult {
  const b = state.buildings.find((x) => x.instanceId === instanceId);
  const node = nodeById(state.nodes, nodeId);
  if (!b || !node) return fail(state, 'Neplatný přesun.');
  if (b.nodeId === nodeId) return { state, ok: true };
  if (!isNodeUnlocked(state, node)) return fail(state, 'Toto pole je zatím zamčené.');
  const target = buildingAt(state.buildings, nodeId);
  if (target && target.buildingId === b.buildingId && target.tier === b.tier && target.tier < 3) {
    // sloučení dvou stejných budov přesunem
    const fused = fuseBuilding(target, b.goldInvested);
    const merged: PlacedBuilding = {
      ...fused,
      permanentModifiers: [...fused.permanentModifiers, ...b.permanentModifiers],
    };
    const buildings = state.buildings.filter((x) => x.instanceId !== b.instanceId).map((x) => (x.instanceId === target.instanceId ? merged : x));
    return { state: finalize({ ...state, buildings }), ok: true, sound: 'fusion', fusedTier: merged.tier, message: 'Budovy sloučeny!' };
  }
  const fromNode = b.nodeId;
  const buildings = state.buildings.map((x) => {
    if (x.instanceId === b.instanceId) return { ...x, nodeId };
    if (target && x.instanceId === target.instanceId) return { ...x, nodeId: fromNode };
    return x;
  });
  return { state: finalize({ ...state, buildings }), ok: true, sound: 'drop' };
}

export function sellValue(b: PlacedBuilding): number {
  return Math.floor(b.goldInvested * 0.6);
}

export function sellBuilding(state: RunState, instanceId: string): ActionResult {
  const b = state.buildings.find((x) => x.instanceId === instanceId);
  if (!b) return fail(state, 'Budova nenalezena.');
  if (BUILDING_MAP[b.buildingId].isHero) return fail(state, 'Hrdinu nelze prodat.');
  const refund = sellValue(b);
  const buildings = state.buildings.filter((x) => x.instanceId !== instanceId);
  return {
    state: finalize({ ...state, gold: state.gold + refund, buildings }),
    ok: true,
    sound: 'sell',
    message: `Prodáno za ${refund} zl.`,
  };
}

export function setLane(state: RunState, instanceId: string, lane: 'TOP' | 'MID' | 'BOT'): RunState {
  return { ...state, buildings: state.buildings.map((b) => (b.instanceId === instanceId ? { ...b, lane } : b)) };
}

// ---------------------------------------------------------------------------
// Setkání (milníky)
// ---------------------------------------------------------------------------

export function isMilestoneDay(state: RunState): boolean {
  if (state.encounterDaysDone.includes(state.day)) return false;
  if (!state.endless) return MILESTONE_DAYS.includes(state.day);
  return state.day % 5 === 0;
}

export function rollEncounters(state: RunState): string[] {
  const rng = rngFor(state, 777);
  const hasNormalNode = state.nodes.some((n) => n.slotType === 'NORMAL');
  const pool = ENCOUNTERS.filter((e) => {
    if (e.endlessOnly && !state.endless) return false;
    for (const ef of e.effects) {
      if (ef.kind === 'PERK' && state.activePerks.includes(ef.perkId)) return false;
      if (ef.kind === 'ADD_SLOT' && !hasNormalNode) return false;
      if (ef.kind === 'UNLOCK_NODE' && state.bonusNodes >= 2) return false;
    }
    return true;
  });
  const chosen: string[] = [];
  const cats = new Set<string>();
  while (chosen.length < 3 && pool.length > 0) {
    const e = rng.weighted(pool, (x) => (cats.has(x.category) ? x.weight * 0.35 : x.weight) * (state.endless && x.endlessOnly ? 1.6 : 1));
    chosen.push(e.id);
    cats.add(e.category);
    pool.splice(pool.indexOf(e), 1);
  }
  return chosen;
}

export function applyEncounter(state: RunState, encounterId: string): ActionResult {
  const enc = ENCOUNTER_MAP[encounterId];
  if (!enc) return fail(state, 'Neznámé setkání.');
  const rng = rngFor(state, 999 + state.encounterDaysDone.length);
  let next: RunState = {
    ...state,
    nodes: state.nodes.map((n) => ({ ...n })),
    inventory: [...state.inventory],
    activePerks: [...state.activePerks],
  };
  const messages: string[] = [];
  for (const ef of enc.effects) {
    switch (ef.kind) {
      case 'ADD_SLOT': {
        for (let i = 0; i < ef.count; i++) {
          const empties = next.nodes.filter((n) => n.slotType === 'NORMAL' && isNodeUnlocked(next, n) && !buildingAt(next.buildings, n.id));
          const normals = next.nodes.filter((n) => n.slotType === 'NORMAL' && isNodeUnlocked(next, n));
          const any = next.nodes.filter((n) => n.slotType === 'NORMAL');
          const pool = empties.length ? empties : normals.length ? normals : any;
          if (pool.length === 0) break;
          const target = rng.pick(pool);
          target.slotType = ef.slotType;
          messages.push(`${SLOT_MAP[ef.slotType].name} vzniklo na poli.`);
        }
        break;
      }
      case 'PERK':
        if (!next.activePerks.includes(ef.perkId)) next.activePerks.push(ef.perkId);
        messages.push(`Nový efekt: ${PERK_MAP[ef.perkId].name}.`);
        break;
      case 'FREE_BUILDING': {
        const pool =
          ef.rarity === 'ANY'
            ? BUILDINGS
            : BUILDINGS.filter((b) => b.rarity === ef.rarity || (ef.rarity === 'EPIC' && b.rarity === 'LEGENDARY'));
        const pick = rng.weighted(pool, (b) => biasWeight(next, 'BUILDING', b.id) * (b.rarity === 'COMMON' ? 0.7 : 1));
        next.inventory.push({ uid: uid('inv'), kind: 'BUILDING', defId: pick.id, tier: ef.tier });
        messages.push(`${pick.name} ${'★'.repeat(ef.tier)} přidána do zásob.`);
        break;
      }
      case 'FREE_CONSUMABLE':
        for (let i = 0; i < ef.count; i++) next.inventory.push({ uid: uid('inv'), kind: 'CONSUMABLE', defId: ef.consumableId, tier: 1 });
        messages.push(`${CONSUMABLE_MAP[ef.consumableId].name} přidán do zásob.`);
        break;
      case 'GOLD':
        next.gold += ef.amount;
        break;
      case 'UNLOCK_NODE':
        next.bonusNodes = Math.min(2, next.bonusNodes + ef.count);
        messages.push('Odemčeno nové pole.');
        break;
      case 'XP':
        next.xp += ef.amount;
        break;
      case 'PRESTIGE':
        next.prestige += ef.amount;
        break;
    }
  }
  next.pendingEncounter = null;
  next.encounterDaysDone = [...next.encounterDaysDone, next.day];
  next = finalize(next);
  return { state: next, ok: true, sound: 'levelup', message: messages.join(' ') };
}

// ---------------------------------------------------------------------------
// Průběh dnů
// ---------------------------------------------------------------------------

export function beginDay(state: RunState): RunState {
  let next = finalize({ ...state, xp: state.xp + 2 });
  const income = computeIncome(next);
  next = {
    ...next,
    gold: next.gold + income.total,
    lastIncome: income.total,
    rerollCount: 0,
    phase: 'SHOP',
    opponent: null,
  };
  next.freeRerollsLeft = computeFreeRerolls(next);
  next.shop = rollShop(next, rngFor(next, 1));
  if (isMilestoneDay(next)) next.pendingEncounter = rollEncounters(next);
  return next;
}

export interface BattleOutcomeInfo {
  won: boolean;
  damageDealt: number;
  bestHit: number;
  duration: number;
  opponentName: string;
}

export interface PostBattle {
  state: RunState;
  showVictory: boolean;
  defeated: boolean;
  emperor: boolean;
  prestigeLoss: number;
}

export function applyBattleResult(state: RunState, info: BattleOutcomeInfo): PostBattle {
  let next: RunState = {
    ...state,
    history: [
      ...state.history,
      { day: state.day, won: info.won, opponentName: info.opponentName, damageDealt: info.damageDealt, bestHit: info.bestHit, duration: info.duration },
    ],
    bestHit: Math.max(state.bestHit, info.bestHit),
    totalDamage: state.totalDamage + info.damageDealt,
    bestBattleDamage: Math.max(state.bestBattleDamage, info.damageDealt),
    opponent: null,
  };
  let prestigeLoss = 0;
  let showVictory = false;
  let defeated = false;
  let emperor = false;
  if (info.won) {
    next.trophies += 1;
    if (next.trophies >= WIN_GOAL && !next.victoryShown) {
      showVictory = true;
      next.victoryShown = true;
      next.victoryDay = next.day;
    }
    if (next.endless && next.trophies >= ENDLESS_GOAL) {
      emperor = true;
      next.ended = 'EMPEROR';
      next.phase = 'ENDED';
    }
  } else {
    prestigeLoss = Math.round((10 + state.day * 2) * (NATION_MAP[state.nationId]?.prestigeLossMultiplier ?? 1));
    next.prestige -= prestigeLoss;
    if (next.prestige <= 0) {
      next.prestige = 0;
      defeated = true;
      next.ended = next.victoryShown ? 'VICTORY' : 'DEFEAT';
      next.phase = 'ENDED';
    }
  }
  next.day += 1;
  return { state: next, showVictory, defeated, emperor, prestigeLoss };
}

export function enterEndless(state: RunState): RunState {
  return { ...state, endless: true };
}

export function inventoryLabel(item: InventoryItem): string {
  return item.kind === 'BUILDING' ? BUILDING_MAP[item.defId].name : CONSUMABLE_MAP[item.defId].name;
}
