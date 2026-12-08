// Synergy engine: graf sousedství, poziční bonusy, fúze a trvalé pečetění
import { BUILDING_MAP, TIER_MULT } from '../data/buildings';
import { HERO_BY_BUILDING, NATION_MAP } from '../data/nations';
import { SLOT_MAP } from '../data/slots';
import { PERK_MAP } from '../data/encounters';
import type { MapNode, Modifier, PlacedBuilding, StatBonuses, TriggerDef, Tier } from '../types/game';

export function cloneModifier(mod: Modifier): Modifier {
  return {
    ...mod,
    statBonuses: mod.statBonuses ? { ...mod.statBonuses } : undefined,
    triggers: mod.triggers ? mod.triggers.map((t) => ({ ...t })) : undefined,
  };
}

function scaleModifier(mod: Modifier, k: number): Modifier {
  if (k === 1) return mod;
  const sb: StatBonuses | undefined = mod.statBonuses
    ? Object.fromEntries(Object.entries(mod.statBonuses).map(([key, v]) => [key, (v as number) * k]))
    : undefined;
  return {
    ...mod,
    statBonuses: sb,
    triggers: mod.triggers?.map((t) => ({
      ...t,
      chance: Math.min(1, t.chance * k),
      value: t.action === 'APPLY_STATUS' ? Math.round(t.value * k) : t.value * k,
    })),
  };
}

export function nodeById(nodes: MapNode[], id: string): MapNode | undefined {
  return nodes.find((n) => n.id === id);
}

export function buildingAt(buildings: PlacedBuilding[], nodeId: string): PlacedBuilding | undefined {
  return buildings.find((b) => b.nodeId === nodeId);
}

/** Spočítá poziční modifikátory pro jednu budovu */
export function computePositionalFor(
  b: PlacedBuilding,
  buildings: PlacedBuilding[],
  nodes: MapNode[],
  nationId: string,
): Modifier[] {
  const out: Modifier[] = [];
  const node = nodeById(nodes, b.nodeId);
  if (!node) return out;
  const def = BUILDING_MAP[b.buildingId];
  const nation = NATION_MAP[nationId];
  const receivesBonuses = def.category !== 'SUPPORT' && def.id !== 'market';

  // Speciální pole
  const slot = SLOT_MAP[node.slotType];
  if (slot.modifier && receivesBonuses) {
    out.push({ ...cloneModifier(slot.modifier as Modifier), id: `pos_slot_${node.id}`, isPermanent: false, sourceNodeId: node.id });
  }

  // Terén
  if (node.terrainFeature && receivesBonuses) {
    if (node.terrainFeature === 'FOREST') {
      out.push({ id: `pos_forest_${node.id}`, sourceName: 'Les', isPermanent: false, statBonuses: { hpPercent: 0.05 }, sourceNodeId: node.id });
    } else if (node.terrainFeature === 'HILL') {
      out.push({ id: `pos_hill_${node.id}`, sourceName: 'Kopec', isPermanent: false, statBonuses: { damagePercent: 0.15, rangePercent: 0.1 }, sourceNodeId: node.id });
    } else if (node.terrainFeature === 'RIVER') {
      out.push({ id: `pos_river_${node.id}`, sourceName: 'Vodní mlýn', isPermanent: false, statBonuses: { cooldownReductionPercent: 0.12 }, sourceNodeId: node.id });
    }
  }

  // Lesní království – bonus u lesa (na lesním poli nebo vedle něj)
  if (nation?.forestBonus && receivesBonuses) {
    const nearForest =
      node.terrainFeature === 'FOREST' ||
      node.adjacentNodeIds.some((id) => nodeById(nodes, id)?.terrainFeature === 'FOREST');
    if (nearForest) {
      out.push({
        id: `pos_forestnation_${node.id}`,
        sourceName: 'Požehnání hvozdu',
        isPermanent: false,
        statBonuses: { damagePercent: 0.2 },
        triggers: [{ event: 'ON_HIT', chance: 0.3, action: 'APPLY_STATUS', status: 'POISON', value: 1 }],
        sourceNodeId: node.id,
      });
    }
  }

  // obecná afinita k terénu (na poli nebo vedle něj)
  if (nation?.terrainAffinity && receivesBonuses) {
    const aff = nation.terrainAffinity;
    const near = node.terrainFeature === aff.feature || node.adjacentNodeIds.some((id) => nodeById(nodes, id)?.terrainFeature === aff.feature);
    if (near) {
      out.push({
        id: `pos_affinity_${node.id}`,
        sourceName: aff.name,
        isPermanent: false,
        statBonuses: aff.statBonuses ? { ...aff.statBonuses } : undefined,
        triggers: aff.triggers?.map((t) => ({ ...t })),
        sourceNodeId: node.id,
      });
    }
  }

  if (!receivesBonuses) return out;

  // Sousední podpůrné budovy
  for (const adjId of node.adjacentNodeIds) {
    const nb = buildingAt(buildings, adjId);
    if (!nb) continue;
    const nbDef = BUILDING_MAP[nb.buildingId];
    if (nbDef.auraTargets !== 'ADJACENT') continue;
    if (nbDef.isHero) {
      const hero = HERO_BY_BUILDING[nbDef.id];
      if (hero?.id === 'vael') {
        out.push({
          id: `pos_vael_${adjId}`,
          sourceName: 'Arcimág Vael',
          isPermanent: false,
          statBonuses: { multicastChance: 0.25 * (nb.tier === 1 ? 1 : nb.tier === 2 ? 1.6 : 2.4) },
          sourceNodeId: adjId,
        });
      }
      continue;
    }
    const evo = nbDef.evolutions[nb.tier - 1];
    if (!evo.auraModifiers) continue;
    const mult =
      (nbDef.id === 'blacksmith' && nation?.smithyMultiplier ? nation.smithyMultiplier : 1) * (nation?.auraMultipliers?.[nbDef.id] ?? 1);
    for (const am of evo.auraModifiers) {
      const scaled = scaleModifier(cloneModifier(am), mult);
      out.push({ ...scaled, id: `pos_${am.id}_${adjId}`, isPermanent: false, sourceNodeId: adjId });
    }
  }
  return out;
}

/** Přepočítá poziční modifikátory všech budov */
export function recomputeAll(buildings: PlacedBuilding[], nodes: MapNode[], nationId: string): PlacedBuilding[] {
  return buildings.map((b) => ({ ...b, positionalModifiers: computePositionalFor(b, buildings, nodes, nationId) }));
}

/** Zapečetí aktuální poziční modifikátory do trvalých */
export function sealPositional(b: PlacedBuilding): PlacedBuilding {
  const sealed = b.positionalModifiers.map((pm, i) => ({
    ...cloneModifier(pm),
    id: `sealed_${pm.id}_${Date.now().toString(36)}_${i}_${Math.floor(Math.random() * 1e6)}`,
    isPermanent: true,
    sealed: true,
    sourceName: `${pm.sourceName} [Zapečetěno]`,
    sourceNodeId: undefined,
  }));
  return { ...b, permanentModifiers: [...b.permanentModifiers, ...sealed] };
}

/** Fúze: zvýší úroveň a zapečetí poziční bonusy */
export function fuseBuilding(b: PlacedBuilding, extraGold: number): PlacedBuilding {
  if (b.tier >= 3) return b;
  const sealed = sealPositional(b);
  return { ...sealed, tier: (b.tier + 1) as Tier, goldInvested: b.goldInvested + extraGold };
}

// ---------------------------------------------------------------------------
// Kompilace statistik (sdíleno s bitvou a inspektorem)
// ---------------------------------------------------------------------------

export interface CompiledStats {
  hpPercent: number;
  damageFlat: number;
  damagePercent: number;
  attackSpeedPercent: number;
  cooldownReductionPercent: number;
  multicastChance: number;
  startingShield: number;
  rangePercent: number;
  speedPercent: number;
  critChance: number;
  lifestealPercent: number;
  triggers: (TriggerDef & { sourceName: string })[];
}

export function emptyCompiled(): CompiledStats {
  return {
    hpPercent: 0,
    damageFlat: 0,
    damagePercent: 0,
    attackSpeedPercent: 0,
    cooldownReductionPercent: 0,
    multicastChance: 0,
    startingShield: 0,
    rangePercent: 0,
    speedPercent: 0,
    critChance: 0.08,
    lifestealPercent: 0,
    triggers: [],
  };
}

export function addModifier(c: CompiledStats, mod: Modifier | Omit<Modifier, 'id' | 'isPermanent'>): void {
  const s = mod.statBonuses;
  if (s) {
    c.hpPercent += s.hpPercent ?? 0;
    c.damageFlat += s.damageFlat ?? 0;
    c.damagePercent += s.damagePercent ?? 0;
    c.attackSpeedPercent += s.attackSpeedPercent ?? 0;
    c.cooldownReductionPercent += s.cooldownReductionPercent ?? 0;
    c.multicastChance += s.multicastChance ?? 0;
    c.startingShield += s.startingShield ?? 0;
    c.rangePercent += s.rangePercent ?? 0;
    c.speedPercent += s.speedPercent ?? 0;
    c.critChance += s.critChance ?? 0;
    c.lifestealPercent += s.lifestealPercent ?? 0;
  }
  if (mod.triggers) for (const t of mod.triggers) c.triggers.push({ ...t, sourceName: mod.sourceName });
}

/** Všechny modifikátory, které ovlivňují jednotky budovy */
export function compileBuilding(
  b: PlacedBuilding,
  nationId: string,
  perks: string[],
  extra: Modifier[] = [],
): CompiledStats {
  const c = emptyCompiled();
  const def = BUILDING_MAP[b.buildingId];
  const nation = NATION_MAP[nationId];
  if (nation) {
    addModifier(c, nation.globalModifier);
    const role = def.unit?.role;
    if (role && nation.roleBonuses?.[role]) addModifier(c, { sourceName: nation.name, statBonuses: nation.roleBonuses[role] });
    if (role && nation.roleTriggers?.[role]) addModifier(c, { sourceName: nation.name, triggers: nation.roleTriggers[role] });
  }
  // vlastní evoluce se nesčítají – platí jen aktuální úroveň (každá úroveň je kompletní)
  def.evolutions[b.tier - 1].ownModifiers?.forEach((m) => addModifier(c, m));
  b.permanentModifiers.forEach((m) => addModifier(c, m));
  b.positionalModifiers.forEach((m) => addModifier(c, m));
  for (const pid of perks) {
    const p = PERK_MAP[pid];
    if (p?.globalModifier) addModifier(c, p.globalModifier);
  }
  extra.forEach((m) => addModifier(c, m));
  return c;
}

export interface UnitPreview {
  name: string;
  role: string;
  hp: number;
  damage: number;
  attackSpeed: number;
  range: number;
  count: number;
  cooldown: number;
  multicast: number;
  shield: number;
}

export function previewUnit(b: PlacedBuilding, nationId: string, perks: string[]): UnitPreview | null {
  const def = BUILDING_MAP[b.buildingId];
  const c = compileBuilding(b, nationId, perks);
  const mult = TIER_MULT[b.tier];
  if (def.unit) {
    const evo = def.evolutions[b.tier - 1];
    const hero = HERO_BY_BUILDING[def.id];
    const u = hero ? hero.unit : def.unit;
    return {
      name: u.name,
      role: u.role,
      hp: Math.round(u.hp * mult * (1 + c.hpPercent)),
      damage: Math.round((u.damage * mult + c.damageFlat) * (1 + c.damagePercent)),
      attackSpeed: +(u.attackSpeed * (1 + c.attackSpeedPercent)).toFixed(2),
      range: Math.round(u.range * (1 + c.rangePercent)),
      count: u.count + (evo.extraCount ?? 0),
      cooldown: +((def.cooldown ?? 0) * Math.max(0.35, 1 - c.cooldownReductionPercent)).toFixed(1),
      multicast: c.multicastChance,
      shield: Math.round(c.startingShield),
    };
  }
  if (def.structure) {
    const s = def.structure;
    return {
      name: s.name,
      role: 'STRUCTURE',
      hp: Math.round(s.hp * mult * (1 + c.hpPercent)),
      damage: Math.round((s.damage * mult + c.damageFlat) * (1 + c.damagePercent)),
      attackSpeed: +(s.attackSpeed * (1 + c.attackSpeedPercent)).toFixed(2),
      range: Math.round(s.range * (1 + c.rangePercent)),
      count: 1,
      cooldown: 20,
      multicast: c.multicastChance,
      shield: Math.round(c.startingShield),
    };
  }
  return null;
}

/** Odhad síly království (pro Archiv duchů a vyvažování AI) */
export function computeTotalPower(buildings: PlacedBuilding[], nationId: string, perks: string[]): number {
  let total = 0;
  for (const b of buildings) {
    const def = BUILDING_MAP[b.buildingId];
    const p = previewUnit(b, nationId, perks);
    const c = compileBuilding(b, nationId, perks);
    const trig = c.triggers.reduce((s, t) => s + t.chance * Math.min(40, t.value) * 0.6, 0);
    if (p) {
      const dps = p.damage * p.attackSpeed * (1 + Math.min(3, p.multicast)) + trig;
      const waves = def.isHero ? 1.5 : 60 / Math.max(2, p.cooldown);
      total += (Math.sqrt(p.hp * dps) * p.count * waves) / 6;
    } else {
      const auraCount = (b.tier * 18 + b.positionalModifiers.length * 4) * (def.category === 'SUPPORT' ? 1 : 0.5);
      total += auraCount;
    }
  }
  return Math.round(total);
}

export function describeTrigger(t: TriggerDef): string {
  const pct = `${Math.round(t.chance * 100)} %`;
  const ev: Record<string, string> = {
    ON_BATTLE_START: 'Na začátku bitvy',
    ON_SPAWN: 'Při nasazení',
    ON_ATTACK: 'Při útoku',
    ON_HIT: 'Při zásahu',
    ON_CRIT: 'Při kritickém zásahu',
    ON_KILL: 'Při zabití',
    ON_DEATH: 'Při smrti',
    ON_STATUS_APPLIED: 'Při aplikaci statusu',
  };
  const st: Record<string, string> = {
    BURN: 'Hoření',
    POISON: 'Jed',
    BLEED: 'Krvácení',
    SHOCK: 'Šok',
    SHIELD: 'Štít',
    REGEN: 'Regenerace',
  };
  let evText = ev[t.event];
  if (t.event === 'ON_STATUS_APPLIED' && t.filterStatus) evText = `Při aplikaci: ${st[t.filterStatus]}`;
  let act = '';
  switch (t.action) {
    case 'APPLY_STATUS':
      act = `${t.selfTarget ? 'získá' : 'přidá'} ${Math.round(t.value)} ${st[t.status ?? 'BURN']}`;
      break;
    case 'HEAL_NEAREST_ALLY':
      act = `vyléčí spojence o ${Math.round(t.value)}`;
      break;
    case 'CHAIN_LIGHTNING':
      act = `řetězový blesk ${Math.round(t.value)}`;
      break;
    case 'AOE_BLAST':
      act = `výbuch ${Math.round(t.value)}`;
      break;
    case 'MULTICAST_REPEAT':
      act = 'zopakuje útok';
      break;
    case 'REDUCE_COOLDOWN':
      act = `zkrátí cooldown o ${t.value} s`;
      break;
    case 'BUFF_ATTACK_SPEED':
      act = `+${Math.round(t.value)} % rychlost útoku na 3 s`;
      break;
  }
  return `${evText} (${pct}): ${act}`;
}

export function describeStats(s?: StatBonuses): string[] {
  if (!s) return [];
  const out: string[] = [];
  const p = (v: number) => `${v > 0 ? '+' : ''}${Math.round(v * 100)} %`;
  if (s.hpPercent) out.push(`${p(s.hpPercent)} životů`);
  if (s.damageFlat) out.push(`+${Math.round(s.damageFlat)} poškození`);
  if (s.damagePercent) out.push(`${p(s.damagePercent)} poškození`);
  if (s.attackSpeedPercent) out.push(`${p(s.attackSpeedPercent)} rychlost útoku`);
  if (s.cooldownReductionPercent) out.push(`−${Math.round(s.cooldownReductionPercent * 100)} % cooldown`);
  if (s.multicastChance) out.push(`${p(s.multicastChance)} Multicast`);
  if (s.startingShield) out.push(`Štít ${Math.round(s.startingShield)}`);
  if (s.rangePercent) out.push(`${p(s.rangePercent)} dostřel`);
  if (s.speedPercent) out.push(`${p(s.speedPercent)} rychlost pohybu`);
  if (s.critChance) out.push(`${p(s.critChance)} kritická šance`);
  if (s.lifestealPercent) out.push(`${p(s.lifestealPercent)} krádež života`);
  return out;
}

export function describeModifier(m: Modifier | Omit<Modifier, 'id' | 'isPermanent'>): string[] {
  return [...describeStats(m.statBonuses), ...(m.triggers ?? []).map(describeTrigger)];
}
