// AI Opponent engine: rozpočtově vyvážený stavitel + načítání Archivu duchů
import { AI_ARCHETYPES, BOSS_NAMES } from '../data/aiArchetypes';
import { BUILDING_MAP } from '../data/buildings';
import { CONSUMABLE_MAP } from '../data/consumables';
import { HERO_MAP, NATIONS } from '../data/nations';
import { createBaseNodes, defaultLaneForNode } from '../data/slots';
import type {
  AIArchetype,
  AgeTier,
  KingdomSnapshot,
  Lane,
  MapNode,
  Modifier,
  OpponentState,
  PlacedBuilding,
  RunState,
  SlotType,
  Tier,
} from '../types/game';
import { Rng, hashString } from '../utils/rng';
import { buildingAt, cloneModifier, computeTotalPower, fuseBuilding, recomputeAll, sealPositional } from './synergyEngine';
import { WIN_GOAL } from './shopEngine';

function aiAgeForDay(day: number): AgeTier {
  return Math.min(4, 1 + Math.floor((day - 1) / 3)) as AgeTier;
}

/** Odhad kumulativního zlata, které hráč do daného dne mohl utratit */
export function estimateBudget(day: number): number {
  let total = 2;
  for (let d = 1; d <= day; d++) total += 6 + aiAgeForDay(d) * 2 + Math.min(4, Math.floor(d / 3));
  return total;
}

export function isBossFight(state: RunState): boolean {
  const next = state.trophies + 1;
  return state.endless && next > WIN_GOAL && next % 10 === 0;
}

function ascensionLevel(state: RunState): number {
  if (!state.endless) return 0;
  return Math.floor(Math.max(0, state.trophies - WIN_GOAL) / 5);
}

let counter = 0;
const aiUid = (p: string) => `${p}_ai_${(counter++).toString(36)}`;

function scoreNode(
  node: MapNode,
  defId: string,
  buildings: PlacedBuilding[],
  arche: AIArchetype,
): number {
  const def = BUILDING_MAP[defId];
  let score = 0;
  for (const adj of node.adjacentNodeIds) {
    const nb = buildingAt(buildings, adj);
    if (!nb) {
      score += 0.3; // volný soused = potenciál
      continue;
    }
    const nd = BUILDING_MAP[nb.buildingId];
    if (def.category === 'SUPPORT' && nd.category !== 'SUPPORT' && nd.id !== 'market') score += 2;
    if (def.category !== 'SUPPORT' && nd.category === 'SUPPORT') score += 2;
  }
  if (node.slotType !== 'NORMAL') {
    if (def.category === 'SUPPORT' || def.id === 'market') score -= 1.5;
    else score += arche.preferredSlots.includes(node.slotType) ? 3 : 1.5;
  }
  if (def.category === 'SUPPORT') score += node.adjacentNodeIds.length * 0.4;
  return score;
}

function laneFor(strategy: AIArchetype['laneStrategy'], node: MapNode, idx: number): Lane {
  switch (strategy) {
    case 'FOCUS_MID':
      return idx % 3 === 2 ? defaultLaneForNode(node) : 'MID';
    case 'FOCUS_TOP_BOT':
      return idx % 2 === 0 ? 'TOP' : 'BOT';
    case 'SPREAD':
      return (['TOP', 'MID', 'BOT'] as Lane[])[idx % 3];
    default:
      return defaultLaneForNode(node);
  }
}

export function buildAIOpponent(state: RunState, rng: Rng): OpponentState {
  const boss = isBossFight(state);
  const asc = ascensionLevel(state);
  const arche = boss ? rng.pick(AI_ARCHETYPES.filter((a) => ['imperial_guard', 'mage_echo', 'pyro_legion', 'storm_cavalry'].includes(a.id))) : rng.pick(AI_ARCHETYPES);
  const day = state.day;
  const age = aiAgeForDay(day);
  const nationId = rng.chance(0.45) ? rng.pick(NATIONS).id : arche.nationId;
  const nodes = createBaseNodes();
  const unlockedCount = 4 + age + Math.min(2, Math.floor(day / 8));
  const unlocked = nodes.filter((n) => n.unlockOrder <= 6).sort((a, b) => a.unlockOrder - b.unlockOrder).slice(0, unlockedCount);

  // speciální pole
  const slotCount = Math.min(unlocked.length - 1, Math.floor(day / 3) + asc + (boss ? 2 : 0));
  const slotPool: SlotType[] = [...arche.preferredSlots, 'GOLD_VEIN', 'HOLY_WELL', 'ECHO_SPRING', 'BURN_CRATER', 'POISON_SWAMP'];
  const slotTargets = rng.shuffle(unlocked.filter((n) => n.id !== 'n3').slice());
  for (let i = 0; i < slotCount && i < slotTargets.length; i++) slotTargets[i].slotType = slotPool[i % slotPool.length];

  // rozpočet
  const early = Math.min(1, 0.72 + day * 0.03);
  let budget = Math.round(estimateBudget(day) * early * (boss ? 1.3 : 1) * (state.endless ? 1.05 + asc * 0.04 : 1));

  // hrdina
  const heroId = boss ? rng.pick(['kaelen', 'vael', 'sylvie']) : arche.heroId;
  const hero = HERO_MAP[heroId];
  const heroNode = unlocked.find((n) => n.id === 'n3') ?? unlocked[0];
  const heroTier: Tier = day >= 14 || boss ? 3 : day >= 7 ? 2 : 1;
  let buildings: PlacedBuilding[] = [
    {
      instanceId: aiUid('hero'),
      buildingId: hero.buildingId,
      nodeId: heroNode.id,
      tier: heroTier,
      lane: 'MID',
      permanentModifiers: [],
      positionalModifiers: [],
      goldInvested: 0,
    },
  ];

  const allowed = arche.preferredBuildings.filter((p) => {
    const r = BUILDING_MAP[p.id].rarity;
    if (r === 'EPIC') return age >= 2;
    if (r === 'LEGENDARY') return age >= 3;
    return true;
  });
  const consumableBudget = Math.floor(budget * (day >= 3 ? 0.18 : 0));
  budget -= consumableBudget;
  let placedIdx = 0;
  let guard = 0;
  while (budget > 0 && guard++ < 60) {
    const pref = rng.weighted(allowed, (p) => p.weight);
    const def = BUILDING_MAP[pref.id];
    if (def.cost > budget) {
      const cheaper = allowed.filter((p) => BUILDING_MAP[p.id].cost <= budget);
      if (cheaper.length === 0) break;
      continue;
    }
    const existing = buildings.filter((b) => b.buildingId === def.id && b.tier < 3);
    const empty = unlocked.filter((n) => !buildingAt(buildings, n.id));
    const wantFuse = existing.length > 0 && (empty.length === 0 || rng.chance(0.5));
    if (wantFuse) {
      buildings = recomputeAll(buildings, nodes, nationId);
      const target = existing.sort((a, b) => b.tier - a.tier)[0];
      const fused = fuseBuilding(buildings.find((b) => b.instanceId === target.instanceId)!, def.cost);
      buildings = buildings.map((b) => (b.instanceId === target.instanceId ? fused : b));
      budget -= def.cost;
      continue;
    }
    if (empty.length === 0) break;
    let best = empty[0];
    let bestScore = -Infinity;
    for (const n of empty) {
      const s = scoreNode(n, def.id, buildings, arche) + rng.next() * 0.5;
      if (s > bestScore) {
        bestScore = s;
        best = n;
      }
    }
    buildings.push({
      instanceId: aiUid('b'),
      buildingId: def.id,
      nodeId: best.id,
      tier: 1,
      lane: laneFor(arche.laneStrategy, best, placedIdx++),
      permanentModifiers: [],
      positionalModifiers: [],
      goldInvested: def.cost,
    });
    budget -= def.cost;
  }
  buildings = recomputeAll(buildings, nodes, nationId);

  // spotřební předměty
  let cb = consumableBudget;
  let cg = 0;
  while (cb > 0 && cg++ < 10) {
    const cid = rng.pick(arche.preferredConsumables);
    const c = CONSUMABLE_MAP[cid];
    if (c.cost > cb) break;
    const targets = buildings.filter((b) => {
      const d = BUILDING_MAP[b.buildingId];
      if (c.effect.kind === 'TIER_UP') return b.tier < 3 && !d.isHero;
      if (c.effect.kind === 'SEAL') return b.positionalModifiers.length > 0;
      return d.category !== 'SUPPORT' && d.id !== 'market';
    });
    if (targets.length === 0) break;
    const t = rng.pick(targets);
    let updated = t;
    if (c.effect.kind === 'TIER_UP') updated = fuseBuilding(t, c.cost);
    else if (c.effect.kind === 'SEAL') updated = sealPositional(t);
    else updated = { ...t, permanentModifiers: [...t.permanentModifiers, cloneModifier({ ...c.effect.modifier, id: aiUid('m'), isPermanent: true })] };
    buildings = recomputeAll(buildings.map((b) => (b.instanceId === t.instanceId ? updated : b)), nodes, nationId);
    cb -= c.cost;
  }

  const perks: string[] = [];
  if (day >= 4) perks.push(rng.pick(['p_war_drums', 'p_multicast', 'p_scorched', 'p_bloodlust', 'p_mobilize']));
  if (day >= 9) perks.push(rng.pick(['p_fortify', 'p_poison_heal', 'p_war_drums']));
  if (state.endless && asc >= 2) perks.push(rng.pick(['d_titan', 'd_echo', 'd_plague', 'd_inferno', 'd_aegis', 'd_thunder']));

  const bossModifiers: Modifier[] = boss
    ? [
        {
          id: 'boss_mod',
          sourceName: 'Císařská moc',
          isPermanent: true,
          statBonuses: { hpPercent: 0.25, damagePercent: 0.15, multicastChance: 0.3 },
          triggers: [{ event: 'ON_HIT', chance: 0.25, action: 'APPLY_STATUS', status: 'BURN', value: 3 }],
        },
      ]
    : [];

  const totalPower = computeTotalPower(buildings, nationId, perks);
  const bossIdx = Math.floor((state.trophies + 1) / 10) - 2;
  return {
    name: boss ? `Boss: ${BOSS_NAMES[Math.max(0, bossIdx) % BOSS_NAMES.length]}` : arche.name,
    archetypeId: arche.id,
    isGhost: false,
    isBoss: boss,
    nationId: nationId,
    heroId,
    nodes,
    buildings,
    activePerks: [...new Set(perks)],
    hpMultiplier: 1 + asc * 0.12,
    damageMultiplier: 1 + asc * 0.08,
    townCenterHp: boss ? 2000 : 1000 + (day >= 12 ? 200 : 0),
    bossModifiers,
    totalPower,
  };
}

export function opponentFromGhost(snap: KingdomSnapshot, state: RunState): OpponentState {
  const asc = ascensionLevel(state);
  const fortify = snap.activePerks.includes('p_fortify') ? 500 : 0;
  return {
    name: `Duch: ${snap.label}`,
    archetypeId: 'ghost',
    isGhost: true,
    isBoss: false,
    nationId: snap.nationId,
    heroId: snap.heroId,
    nodes: snap.nodes.map((n) => ({ ...n })),
    buildings: recomputeAll(snap.placedBuildings.map((b) => ({ ...b, instanceId: `ghost_${b.instanceId}` })), snap.nodes, snap.nationId),
    activePerks: [...snap.activePerks],
    hpMultiplier: 1 + asc * 0.12,
    damageMultiplier: 1 + asc * 0.08,
    townCenterHp: 1000 + fortify,
    bossModifiers: [],
    totalPower: snap.totalPower,
  };
}

/** Vybere soupeře: 30 % šance na ducha z archivu podobného dne (ne z aktuální výpravy) */
export function generateOpponent(state: RunState, ghosts: KingdomSnapshot[]): OpponentState {
  const rng = new Rng((state.seed ^ hashString(`opp_${state.day}_${state.trophies}`)) >>> 0);
  if (!isBossFight(state)) {
    const candidates = ghosts.filter((g) => Math.abs(g.day - state.day) <= 1 && !g.id.startsWith(state.runId));
    if (candidates.length > 0 && rng.chance(0.3)) {
      return opponentFromGhost(rng.pick(candidates), state);
    }
  }
  return buildAIOpponent(state, rng);
}

export function snapshotKingdom(state: RunState, power: number, nationName: string): KingdomSnapshot {
  return {
    id: `${state.runId}_d${state.day}`,
    day: state.day,
    nationId: state.nationId,
    heroId: state.heroId,
    placedBuildings: state.buildings.map((b) => ({
      ...b,
      permanentModifiers: b.permanentModifiers.map(cloneModifier),
      positionalModifiers: [],
    })),
    nodes: state.nodes.map((n) => ({ ...n, adjacentNodeIds: [...n.adjacentNodeIds] })),
    activePerks: [...state.activePerks],
    totalPower: power,
    label: `${nationName}, den ${state.day}`,
    savedAt: Date.now(),
  };
}
