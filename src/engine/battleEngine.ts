// Battle engine: deterministická 60Hz 2D simulace s pruhy a sběrnicí událostí
import { BUILDING_MAP, TIER_MULT } from '../data/buildings';
import { HERO_BY_BUILDING, HERO_MAP } from '../data/nations';
import { PERK_MAP } from '../data/encounters';
import type {
  Lane,
  MapNode,
  Modifier,
  PlacedBuilding,
  StatusType,
  TriggerDef,
  TriggerEvent,
  UnitRole,
} from '../types/game';
import { Rng } from '../utils/rng';
import { compileBuilding, type CompiledStats } from './synergyEngine';

export const WORLD_W = 1600;
export const WORLD_H = 900;
export const RIVER_X = 800;
export const LANE_Y: Record<Lane, number> = { TOP: 190, MID: 450, BOT: 710 };
export const KINGDOM_W = 400;
export const DT = 1 / 60;
const MAX_UNITS_PER_SIDE = 150;
const OVERTIME_START = 60;
const TIME_LIMIT = 120;

export type Side = 0 | 1;

export interface SideSetup {
  name: string;
  nationId: string;
  heroId: string;
  nodes: MapNode[];
  buildings: PlacedBuilding[];
  perks: string[];
  hpMultiplier: number;
  damageMultiplier: number;
  townCenterHp: number;
  extraModifiers: Modifier[];
  color: string;
}

export interface BattleSetup {
  seed: number;
  day: number;
  sides: [SideSetup, SideSetup];
}

type DynTrigger = TriggerDef & { sourceName?: string };

export interface Entity {
  id: number;
  side: Side;
  kind: 'UNIT' | 'BUILDING';
  role: UnitRole | 'STRUCTURE' | 'TOWN';
  name: string;
  lane: Lane;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  shield: number;
  dmg: number;
  atkSpeed: number;
  range: number;
  speed: number;
  splash: number;
  projectile?: 'ARROW' | 'BOLT' | 'STONE' | 'ORB';
  atkTimer: number;
  targetId: number;
  retarget: number;
  status: Record<StatusType, number>;
  statusSrc: Partial<Record<StatusType, string>>;
  tickTimer: number;
  stun: number;
  hasteTimer: number;
  hastePct: number;
  c: CompiledStats;
  srcId: string; // instanceId budovy (pro měřič)
  isHero: boolean;
  heroId?: string;
  abilityTimer: number;
  tier: number;
  isStructure: boolean;
  taunt: number;
  wp: number;
  moving: boolean;
  alive: boolean;
  swing: number;
  facing: number;
  flash: number;
  shockPower: number;
  auraAS: number;
  auraMC: number;
  auraGuard: boolean;
  defId: string;
  // budovy
  cooldown: number;
  timer: number;
  isTC: boolean;
  childUnitId: number; // hrdina nebo stavba
  childRespawn: number;
  count: number;
  unitTemplateDmg: number;
  icon: string;
}

export interface Projectile {
  x: number;
  y: number;
  sx: number;
  sy: number;
  attackerId: number;
  attacker: Entity;
  targetId: number;
  tx: number;
  ty: number;
  speed: number;
  kind: 'ARROW' | 'BOLT' | 'STONE' | 'ORB';
  color: string;
  mult: number;
  alive: boolean;
  t: number;
  dist: number;
}

export interface Floater {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  size: number;
}

export interface Arc {
  points: { x: number; y: number }[];
  life: number;
  color: string;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface Blast {
  x: number;
  y: number;
  r: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface MeterEntry {
  srcId: string;
  name: string;
  icon: string;
  side: Side;
  damage: number;
  healing: number;
  kills: number;
}

export type SoundEvent = 'hit' | 'arrow' | 'thunder' | 'fire' | 'death' | 'spawn' | 'blast' | 'multicast' | 'heal' | 'siege';

interface Scheduled {
  t: number;
  fn: () => void;
}

const STATUS_COLORS: Record<StatusType, string> = {
  BURN: '#f97316',
  POISON: '#84cc16',
  BLEED: '#e11d48',
  SHOCK: '#38bdf8',
  SHIELD: '#cbd5e1',
  REGEN: '#4ade80',
};

const COUNTERS: Partial<Record<UnitRole, UnitRole>> = { SPEARMAN: 'CAVALRY', CAVALRY: 'ARCHER', ARCHER: 'SPEARMAN' };

function emptyStatus(): Record<StatusType, number> {
  return { BURN: 0, POISON: 0, BLEED: 0, SHOCK: 0, SHIELD: 0, REGEN: 0 };
}

export function kingdomPos(side: Side, node: { x: number; y: number }): { x: number; y: number } {
  const x = 46 + node.x * 320;
  const y = 70 + node.y * 760;
  return side === 0 ? { x, y } : { x: WORLD_W - x, y };
}

export function townCenterPos(side: Side): { x: number; y: number } {
  return side === 0 ? { x: 70, y: 450 } : { x: WORLD_W - 70, y: 450 };
}

export class Battle {
  readonly setup: BattleSetup;
  rng: Rng;
  time = 0;
  ents: Entity[] = [];
  byId = new Map<number, Entity>();
  projectiles: Projectile[] = [];
  floaters: Floater[] = [];
  arcs: Arc[] = [];
  particles: Particle[] = [];
  blasts: Blast[] = [];
  sounds: SoundEvent[] = [];
  meter = new Map<string, MeterEntry>();
  statusApplied: [Record<StatusType, number>, Record<StatusType, number>] = [emptyStatus(), emptyStatus()];
  multicasts: [number, number] = [0, 0];
  totalDamage: [number, number] = [0, 0];
  bestHit = 0;
  winner: Side | null = null;
  finished = false;
  tc: [Entity, Entity];
  private nextId = 1;
  private scheduled: Scheduled[] = [];
  private stepCount = 0;
  private globalMods: [Modifier[], Modifier[]] = [[], []];

  constructor(setup: BattleSetup) {
    this.setup = setup;
    this.rng = new Rng(setup.seed);
    for (const side of [0, 1] as Side[]) {
      const s = setup.sides[side];
      const mods: Modifier[] = [...s.extraModifiers];
      this.globalMods[side] = mods;
    }
    this.tc = [this.makeTownCenter(0), this.makeTownCenter(1)];
    for (const side of [0, 1] as Side[]) this.initSide(side);
    // ON_BATTLE_START pro všechny počáteční jednotky
    for (const e of this.ents) if (e.kind === 'UNIT') this.emit('ON_BATTLE_START', e, null, undefined, 0);
  }

  // ------------------------------------------------------------------ setup
  private baseEntity(side: Side): Entity {
    return {
      id: this.nextId++,
      side,
      kind: 'UNIT',
      role: 'SPEARMAN',
      name: '',
      lane: 'MID',
      x: 0,
      y: 0,
      hp: 1,
      maxHp: 1,
      shield: 0,
      dmg: 0,
      atkSpeed: 1,
      range: 20,
      speed: 0,
      splash: 0,
      atkTimer: 0.3,
      targetId: -1,
      retarget: 0,
      status: emptyStatus(),
      statusSrc: {},
      tickTimer: 0.5,
      stun: 0,
      hasteTimer: 0,
      hastePct: 0,
      c: compileBuilding(
        { instanceId: '', buildingId: 'spear_barracks', nodeId: '', tier: 1, lane: 'MID', permanentModifiers: [], positionalModifiers: [], goldInvested: 0 },
        '',
        [],
      ),
      srcId: '',
      isHero: false,
      abilityTimer: 0,
      tier: 1,
      isStructure: false,
      taunt: 0,
      wp: 0,
      moving: false,
      alive: true,
      swing: 0,
      facing: side === 0 ? 1 : -1,
      flash: 0,
      shockPower: 20,
      auraAS: 0,
      auraMC: 0,
      auraGuard: false,
      defId: '',
      cooldown: 0,
      timer: 0,
      isTC: false,
      childUnitId: -1,
      childRespawn: 0,
      count: 0,
      unitTemplateDmg: 0,
      icon: '',
    };
  }

  private add(e: Entity): Entity {
    this.ents.push(e);
    this.byId.set(e.id, e);
    return e;
  }

  private makeTownCenter(side: Side): Entity {
    const s = this.setup.sides[side];
    const p = townCenterPos(side);
    const e = this.baseEntity(side);
    Object.assign(e, {
      kind: 'BUILDING',
      role: 'TOWN',
      name: side === 0 ? 'Vaše radnice' : 'Nepřátelská radnice',
      x: p.x,
      y: p.y,
      hp: s.townCenterHp,
      maxHp: s.townCenterHp,
      dmg: 16 * (1 + (this.setup.day - 1) * 0.06),
      atkSpeed: 1.1,
      range: 230,
      projectile: 'ARROW',
      isStructure: true,
      isTC: true,
      srcId: `tc_${side}`,
      icon: '🏰',
    });
    e.c = compileBuilding(
      { instanceId: '', buildingId: 'watchtower', nodeId: '', tier: 1, lane: 'MID', permanentModifiers: [], positionalModifiers: [], goldInvested: 0 },
      '',
      [],
    );
    e.c.triggers = [];
    this.meterEntry(e.srcId, 'Radnice', '🏰', side);
    return this.add(e);
  }

  private initSide(side: Side): void {
    const s = this.setup.sides[side];
    for (const b of s.buildings) {
      const def = BUILDING_MAP[b.buildingId];
      const node = s.nodes.find((n) => n.id === b.nodeId);
      if (!def || !node) continue;
      const pos = kingdomPos(side, node);
      const compiled = compileBuilding(b, s.nationId, s.perks, this.globalMods[side]);
      const mult = TIER_MULT[b.tier];
      const e = this.baseEntity(side);
      Object.assign(e, {
        kind: 'BUILDING',
        role: 'STRUCTURE',
        name: def.name,
        lane: b.lane,
        x: pos.x,
        y: pos.y,
        hp: def.buildingHp * mult * s.hpMultiplier,
        maxHp: def.buildingHp * mult * s.hpMultiplier,
        isStructure: true,
        srcId: b.instanceId,
        tier: b.tier,
        defId: def.id,
        icon: def.icon,
      });
      e.c = compiled;
      e.cooldown = (def.cooldown ?? 0) * Math.max(0.35, 1 - compiled.cooldownReductionPercent);
      e.timer = e.cooldown;
      e.count = (def.unit?.count ?? 0) + (def.evolutions[b.tier - 1].extraCount ?? 0);
      this.add(e);
      this.meterEntry(b.instanceId, `${def.name} ${'★'.repeat(b.tier)}`, def.icon, side);
      if (def.isHero) {
        const hu = this.spawnHero(e);
        e.childUnitId = hu.id;
      } else if (def.unit) {
        this.spawnSquad(e);
      } else if (def.structure) {
        const su = this.spawnStructure(e);
        e.childUnitId = su.id;
      }
    }
  }

  private meterEntry(srcId: string, name: string, icon: string, side: Side): MeterEntry {
    let m = this.meter.get(srcId);
    if (!m) {
      m = { srcId, name, icon, side, damage: 0, healing: 0, kills: 0 };
      this.meter.set(srcId, m);
    }
    return m;
  }

  private sideCount(side: Side): number {
    let n = 0;
    for (const e of this.ents) if (e.alive && e.kind === 'UNIT' && e.side === side && !e.isStructure) n++;
    return n;
  }

  private makeUnit(b: Entity, tmpl: { name: string; role: UnitRole; hp: number; damage: number; attackSpeed: number; range: number; speed: number; splash?: number; projectile?: Entity['projectile'] }, extraScale = 1): Entity {
    const s = this.setup.sides[b.side];
    const c = b.c;
    const mult = TIER_MULT[b.tier as 1 | 2 | 3] * extraScale;
    const u = this.baseEntity(b.side);
    const hp = tmpl.hp * mult * (1 + c.hpPercent) * s.hpMultiplier;
    Object.assign(u, {
      role: tmpl.role,
      name: tmpl.name,
      lane: b.lane,
      x: b.x + (this.rng.next() - 0.5) * 24,
      y: b.y + (this.rng.next() - 0.5) * 24,
      hp,
      maxHp: hp,
      shield: c.startingShield,
      dmg: (tmpl.damage * mult + c.damageFlat) * (1 + c.damagePercent) * s.damageMultiplier,
      atkSpeed: tmpl.attackSpeed * (1 + c.attackSpeedPercent),
      range: tmpl.range * (1 + c.rangePercent),
      speed: tmpl.speed * (1 + c.speedPercent),
      splash: tmpl.splash ?? 0,
      projectile: tmpl.projectile,
      atkTimer: 0.2 + this.rng.next() * 0.4,
      c,
      srcId: b.srcId,
      tier: b.tier,
      defId: b.defId,
      icon: b.icon,
    });
    u.shockPower = 18 + u.dmg * 1.2;
    return u;
  }

  private spawnSquad(b: Entity): void {
    const def = BUILDING_MAP[b.defId];
    if (!def.unit) return;
    if (this.sideCount(b.side) >= MAX_UNITS_PER_SIDE) return;
    for (let i = 0; i < b.count; i++) {
      const u = this.add(this.makeUnit(b, def.unit));
      this.emit('ON_SPAWN', u, null, undefined, 0);
    }
    if (this.time > 0.1 && b.side === 0) this.sounds.push('spawn');
  }

  private spawnHero(b: Entity): Entity {
    const def = BUILDING_MAP[b.defId];
    const hero = HERO_BY_BUILDING[def.id];
    const dayScale = 1 + (this.setup.day - 1) * 0.06;
    const u = this.makeUnit(b, hero.unit, dayScale);
    u.isHero = true;
    u.heroId = hero.id;
    u.abilityTimer = hero.abilityCooldown * 0.5;
    u.x = b.x;
    u.y = b.y;
    this.add(u);
    this.emit('ON_SPAWN', u, null, undefined, 0);
    return u;
  }

  private spawnStructure(b: Entity): Entity {
    const def = BUILDING_MAP[b.defId];
    const st = def.structure!;
    const s = this.setup.sides[b.side];
    const c = b.c;
    const mult = TIER_MULT[b.tier as 1 | 2 | 3];
    const u = this.baseEntity(b.side);
    const front = KINGDOM_W + (RIVER_X - KINGDOM_W) * st.frontX;
    const hp = st.hp * mult * (1 + c.hpPercent) * s.hpMultiplier;
    Object.assign(u, {
      role: 'STRUCTURE',
      name: st.name,
      lane: b.lane,
      x: b.side === 0 ? front : WORLD_W - front,
      y: LANE_Y[b.lane] + (st.taunt ? 0 : -36),
      hp,
      maxHp: hp,
      shield: c.startingShield,
      dmg: (st.damage * mult + c.damageFlat) * (1 + c.damagePercent) * s.damageMultiplier,
      atkSpeed: st.attackSpeed * (1 + c.attackSpeedPercent),
      range: st.range * (1 + c.rangePercent),
      speed: 0,
      projectile: st.taunt ? undefined : 'BOLT',
      isStructure: true,
      taunt: st.taunt ?? 0,
      c,
      srcId: b.srcId,
      tier: b.tier,
      defId: b.defId,
      icon: def.icon,
    });
    this.add(u);
    this.emit('ON_SPAWN', u, null, undefined, 0);
    return u;
  }

  // ------------------------------------------------------------------ helpers
  private dist2(a: { x: number; y: number }, b: { x: number; y: number }): number {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return dx * dx + dy * dy;
  }

  private enemiesOf(e: Entity): Side {
    return (1 - e.side) as Side;
  }

  private nearestEnemy(e: Entity, maxDist: number, filter?: (t: Entity) => boolean, includeBuildings = false): Entity | null {
    let best: Entity | null = null;
    let bd = maxDist * maxDist;
    const enemy = this.enemiesOf(e);
    for (const t of this.ents) {
      if (!t.alive || t.side !== enemy) continue;
      if (t.kind === 'BUILDING' && !includeBuildings) continue;
      if (filter && !filter(t)) continue;
      const d = this.dist2(e, t);
      if (d < bd) {
        bd = d;
        best = t;
      }
    }
    return best;
  }

  private unitsNear(x: number, y: number, r: number, side: Side, exclude?: Entity): Entity[] {
    const out: Entity[] = [];
    const r2 = r * r;
    for (const t of this.ents) {
      if (!t.alive || t.side !== side || t.kind !== 'UNIT' || t === exclude) continue;
      const dx = t.x - x;
      const dy = t.y - y;
      if (dx * dx + dy * dy <= r2) out.push(t);
    }
    return out;
  }

  private floater(x: number, y: number, text: string, color: string, size = 13, life = 0.9): void {
    if (this.floaters.length > 160) this.floaters.shift();
    this.floaters.push({ x: x + (this.rng.next() - 0.5) * 10, y: y - 14, text, color, life, maxLife: life, size });
  }

  private burst(x: number, y: number, color: string, n: number, spd = 60, size = 2.5): void {
    if (this.particles.length > 500) this.particles.splice(0, n);
    for (let i = 0; i < n; i++) {
      const a = this.rng.next() * Math.PI * 2;
      const v = spd * (0.3 + this.rng.next());
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, life: 0.6, maxLife: 0.6, color, size: size * (0.6 + this.rng.next() * 0.8) });
    }
  }

  private schedule(delay: number, fn: () => void): void {
    this.scheduled.push({ t: this.time + delay, fn });
  }

  private srcBuildingEntity(e: Entity): Entity | undefined {
    for (const b of this.ents) if (b.kind === 'BUILDING' && b.srcId === e.srcId && b.side === e.side) return b;
    return undefined;
  }

  // ------------------------------------------------------------------ damage
  private overtimeMult(target: Entity): number {
    if (this.time < OVERTIME_START || target.kind !== 'BUILDING') return 1;
    return 1 + (this.time - OVERTIME_START) / 8;
  }

  dealDamage(src: Entity | null, srcId: string, srcSide: Side, tgt: Entity, amount: number, color: string, icon = '', trueDamage = false): number {
    if (!tgt.alive || amount <= 0) return 0;
    let dmg = amount * this.overtimeMult(tgt);
    if (tgt.auraGuard) dmg *= 0.85;
    if (!trueDamage && tgt.shield > 0) {
      const absorbed = Math.min(tgt.shield, dmg);
      tgt.shield -= absorbed;
      dmg -= absorbed;
      if (absorbed >= 4 && this.rng.chance(0.3)) this.floater(tgt.x, tgt.y - 8, `🛡️${Math.round(absorbed)}`, '#cbd5e1', 11);
    }
    if (dmg <= 0) return 0;
    tgt.hp -= dmg;
    tgt.flash = 0.12;
    const m = this.meter.get(srcId);
    if (m) m.damage += dmg;
    this.totalDamage[srcSide] += dmg;
    if (srcSide === 0 && dmg > this.bestHit) this.bestHit = dmg;
    if (dmg >= 1) {
      const big = dmg >= 40;
      this.floater(tgt.x, tgt.y, `-${Math.round(dmg)}${icon ? ' ' + icon : ''}`, color, big ? 16 : 12, big ? 1.1 : 0.8);
    }
    if (src && src.c.lifestealPercent > 0 && src.alive && src.kind === 'UNIT') {
      const heal = dmg * src.c.lifestealPercent;
      src.hp = Math.min(src.maxHp, src.hp + heal);
      const sm = this.meter.get(src.srcId);
      if (sm) sm.healing += heal;
    }
    if (tgt.hp <= 0) this.kill(tgt, src, srcId);
    return dmg;
  }

  private kill(tgt: Entity, killer: Entity | null, killerSrcId: string): void {
    tgt.alive = false;
    tgt.hp = 0;
    const km = this.meter.get(killerSrcId);
    if (km && tgt.kind === 'UNIT') km.kills++;
    this.burst(tgt.x, tgt.y, tgt.side === 0 ? '#93c5fd' : '#fca5a5', tgt.kind === 'BUILDING' ? 30 : 8, tgt.kind === 'BUILDING' ? 120 : 60);
    if (tgt.kind === 'BUILDING') {
      this.blasts.push({ x: tgt.x, y: tgt.y, r: tgt.isTC ? 120 : 60, life: 0.8, maxLife: 0.8, color: '#f59e0b' });
      this.sounds.push('blast');
    } else if (this.rng.chance(0.3)) this.sounds.push('death');
    this.emit('ON_DEATH', tgt, killer, undefined, 0);
    if (killer && killer.alive) this.emit('ON_KILL', killer, tgt, undefined, 0);
    // Přenos jedu na nejbližšího živého spojence oběti
    if (tgt.kind === 'UNIT' && tgt.status.POISON > 0) {
      const near = this.unitsNear(tgt.x, tgt.y, 220, tgt.side, tgt).sort((a, b) => this.dist2(a, tgt) - this.dist2(b, tgt))[0];
      if (near) {
        const stacks = tgt.status.POISON;
        near.status.POISON += stacks;
        near.statusSrc.POISON = tgt.statusSrc.POISON;
        this.arcs.push({ points: [{ x: tgt.x, y: tgt.y }, { x: (tgt.x + near.x) / 2, y: Math.min(tgt.y, near.y) - 20 }, { x: near.x, y: near.y }], life: 0.35, color: '#a3e635' });
        this.floater(near.x, near.y - 10, `Přenos jedu ☠️${Math.round(stacks)}`, '#a3e635', 11);
      }
    }
    if (tgt.isTC) {
      this.finished = true;
      this.winner = this.enemiesOf(tgt);
    }
  }

  private counterMult(att: Entity, tgt: Entity): number {
    if (tgt.isStructure || tgt.kind === 'BUILDING') return att.role === 'SIEGE' ? 2.5 : 1;
    const beats = COUNTERS[att.role as UnitRole];
    if (beats && tgt.role === beats) return 1.4;
    return 1;
  }

  heal(src: Entity, amount: number, radius: number): void {
    let best: Entity | null = null;
    let bestMissing = 0;
    const r2 = radius * radius;
    for (const t of this.ents) {
      if (!t.alive || t.side !== src.side || t.kind !== 'UNIT') continue;
      if (this.dist2(src, t) > r2) continue;
      const missing = t.maxHp - t.hp;
      if (missing > bestMissing) {
        bestMissing = missing;
        best = t;
      }
    }
    if (!best) return;
    const h = Math.min(amount, best.maxHp - best.hp);
    best.hp += h;
    const m = this.meter.get(src.srcId);
    if (m) m.healing += h;
    if (h >= 2) this.floater(best.x, best.y - 6, `+${Math.round(h)} 💚`, '#4ade80', 12);
    if (this.rng.chance(0.15)) this.sounds.push('heal');
  }

  // ------------------------------------------------------------------ status
  applyStatus(src: Entity | null, srcSide: Side, srcId: string, tgt: Entity, st: StatusType, stacks: number, depth: number): void {
    if (!tgt.alive || stacks <= 0) return;
    if (tgt.kind === 'BUILDING' && st !== 'SHIELD') return;
    if (st === 'SHIELD') {
      tgt.shield += stacks;
    } else {
      tgt.status[st] += stacks;
      tgt.statusSrc[st] = srcId;
    }
    this.statusApplied[srcSide][st] += stacks;
    if (stacks >= 3 || this.rng.chance(0.18)) {
      const icons: Record<StatusType, string> = { BURN: '🔥', POISON: '☠️', BLEED: '🩸', SHOCK: '⚡', SHIELD: '🛡️', REGEN: '💚' };
      this.floater(tgt.x + 8, tgt.y - 4, `+${Math.round(stacks)}${icons[st]}`, STATUS_COLORS[st], 10, 0.7);
    }
    if (st === 'SHOCK') {
      if (src) tgt.shockPower = Math.max(tgt.shockPower, 18 + src.dmg * 1.2);
      if (tgt.status.SHOCK >= 5) {
        tgt.status.SHOCK -= 5;
        this.shockBurst(tgt, srcSide, srcId);
      }
    }
    if (src) this.emit('ON_STATUS_APPLIED', src, tgt, st, depth + 1);
  }

  private shockBurst(victim: Entity, srcSide: Side, srcId: string): void {
    const dmg = victim.shockPower;
    const chain: Entity[] = [victim];
    let cur = victim;
    for (let i = 0; i < 3; i++) {
      let best: Entity | null = null;
      let bd = 150 * 150;
      for (const t of this.ents) {
        if (!t.alive || t.side !== victim.side || t.kind !== 'UNIT' || chain.includes(t)) continue;
        const d = this.dist2(cur, t);
        if (d < bd) {
          bd = d;
          best = t;
        }
      }
      if (!best) break;
      chain.push(best);
      cur = best;
    }
    this.arcs.push({ points: this.jagged(chain), life: 0.4, color: '#7dd3fc' });
    this.floater(victim.x, victim.y - 18, 'ŠOK!', '#38bdf8', 15, 1);
    for (const t of chain) {
      t.stun = Math.max(t.stun, 0.6);
      this.dealDamage(null, srcId, srcSide, t, dmg, '#38bdf8', '⚡');
    }
    this.sounds.push('thunder');
  }

  private jagged(chain: { x: number; y: number }[]): { x: number; y: number }[] {
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i < chain.length - 1; i++) {
      const a = chain[i];
      const b = chain[i + 1];
      const segs = 5;
      for (let s = 0; s < segs; s++) {
        const k = s / segs;
        pts.push({
          x: a.x + (b.x - a.x) * k + (s === 0 ? 0 : (this.rng.next() - 0.5) * 18),
          y: a.y + (b.y - a.y) * k + (s === 0 ? 0 : (this.rng.next() - 0.5) * 18),
        });
      }
    }
    pts.push({ ...chain[chain.length - 1] });
    return pts;
  }

  chainLightning(src: Entity, start: Entity | null, dmg: number, bounces: number, radius: number, stun: number): void {
    const first = start && start.alive && start.kind === 'UNIT' ? start : this.nearestEnemy(src, Math.max(radius, src.range + 60));
    if (!first) return;
    const chain: Entity[] = [first];
    let cur = first;
    for (let i = 0; i < bounces; i++) {
      let best: Entity | null = null;
      let bd = radius * radius;
      for (const t of this.ents) {
        if (!t.alive || t.side === src.side || t.kind !== 'UNIT' || chain.includes(t)) continue;
        const d = this.dist2(cur, t);
        if (d < bd) {
          bd = d;
          best = t;
        }
      }
      if (!best) break;
      chain.push(best);
      cur = best;
    }
    this.arcs.push({ points: this.jagged([{ x: src.x, y: src.y - 10 }, ...chain]), life: 0.35, color: '#e0f2fe' });
    for (const t of chain) {
      if (stun > 0) t.stun = Math.max(t.stun, stun);
      this.dealDamage(src, src.srcId, src.side, t, dmg * this.setup.sides[src.side].damageMultiplier, '#7dd3fc', '⚡');
    }
    this.sounds.push('thunder');
  }

  aoeBlast(src: Entity, cx: number, cy: number, dmg: number, radius: number): void {
    this.blasts.push({ x: cx, y: cy, r: radius, life: 0.45, maxLife: 0.45, color: '#fb923c' });
    this.burst(cx, cy, '#fdba74', 10, 90, 3);
    const victims = this.unitsNear(cx, cy, radius, this.enemiesOf(src));
    for (const v of victims) this.dealDamage(src, src.srcId, src.side, v, dmg * this.setup.sides[src.side].damageMultiplier, '#fb923c', '💥');
    if (this.rng.chance(0.5)) this.sounds.push('fire');
  }

  // ------------------------------------------------------------------ event bus
  private extraTriggers(e: Entity): DynTrigger[] {
    // aura Kaelena: 20% šance zapálit cíl
    if (e.auraGuard) return [{ event: 'ON_HIT', chance: 0.2, action: 'APPLY_STATUS', status: 'BURN', value: 2 }];
    return [];
  }

  emit(event: TriggerEvent, actor: Entity, other: Entity | null, status: StatusType | undefined, depth: number): void {
    if (depth > 4 || actor.kind === 'BUILDING') return;
    const trig = actor.c.triggers;
    const extra = this.extraTriggers(actor);
    const run = (t: DynTrigger) => {
      if (t.event !== event) return;
      if (event === 'ON_STATUS_APPLIED' && t.filterStatus && t.filterStatus !== status) return;
      if (!this.rng.chance(t.chance)) return;
      this.execute(t, actor, other, depth);
    };
    for (let i = 0; i < trig.length; i++) run(trig[i]);
    for (let i = 0; i < extra.length; i++) run(extra[i]);
  }

  private execute(t: DynTrigger, actor: Entity, other: Entity | null, depth: number): void {
    switch (t.action) {
      case 'APPLY_STATUS': {
        const target = t.selfTarget ? actor : other;
        if (!target || !t.status) return;
        if (!t.selfTarget && target.side === actor.side) return;
        this.applyStatus(actor, actor.side, actor.srcId, target, t.status, t.value, depth);
        break;
      }
      case 'HEAL_NEAREST_ALLY':
        if (actor.alive || t.event === 'ON_DEATH') this.heal(actor, t.value, t.radius ?? 160);
        break;
      case 'CHAIN_LIGHTNING':
        this.chainLightning(actor, other && other.side !== actor.side ? other : null, t.value, 3, t.radius ?? 140, 0.2);
        break;
      case 'AOE_BLAST': {
        const c = other && t.event !== 'ON_DEATH' ? other : actor;
        this.aoeBlast(actor, c.x, c.y, t.value, t.radius ?? 60);
        break;
      }
      case 'MULTICAST_REPEAT':
        if (depth < 2 && other && other.alive && actor.alive) {
          this.floater(actor.x, actor.y - 22, 'OZVĚNA!', '#e879f9', 12);
          this.performAttack(actor, other, depth + 1);
        }
        break;
      case 'REDUCE_COOLDOWN': {
        const b = this.srcBuildingEntity(actor);
        if (b && b.alive) b.timer = Math.max(0.1, b.timer - t.value);
        break;
      }
      case 'BUFF_ATTACK_SPEED':
        if (actor.alive) {
          actor.hasteTimer = 3;
          actor.hastePct = Math.max(actor.hastePct, t.value / 100);
        }
        break;
    }
  }

  // ------------------------------------------------------------------ attacks
  private rollCasts(e: Entity): number {
    const mc = Math.min(6, e.c.multicastChance + e.auraMC);
    if (mc <= 0) return 1;
    const guaranteed = Math.floor(mc);
    const frac = mc - guaranteed;
    return 1 + guaranteed + (this.rng.chance(frac) ? 1 : 0);
  }

  performAttack(att: Entity, target: Entity, depth: number): void {
    const casts = this.rollCasts(att);
    if (casts > 1) {
      this.multicasts[att.side] += casts - 1;
      this.floater(att.x, att.y - 24, casts > 2 ? `MULTICAST ×${casts}!` : 'MULTICAST!', '#e879f9', casts > 2 ? 14 : 12, 0.9);
      if (att.side === 0) this.sounds.push('multicast');
    }
    att.swing = 0.25;
    att.facing = target.x >= att.x ? 1 : -1;
    for (let i = 0; i < casts; i++) {
      const fire = () => {
        if (!att.alive && att.kind === 'UNIT') return;
        let tgt = target;
        if (!tgt.alive) {
          const alt = this.nearestEnemy(att, att.range + 40, undefined, true);
          if (!alt) return;
          tgt = alt;
        }
        this.emit('ON_ATTACK', att, tgt, undefined, depth);
        if (att.projectile) {
          this.launch(att, tgt, 1);
          // Sylvie: vícenásobný výstřel
          if (att.heroId === 'sylvie') {
            const extras = this.ents
              .filter((t) => t.alive && t.side !== att.side && t.kind === 'UNIT' && t !== tgt && this.dist2(att, t) < att.range * att.range)
              .slice(0, 2);
            for (const x of extras) this.launch(att, x, 0.6);
          }
        } else {
          this.resolveHit(att, tgt, 1, depth);
        }
      };
      if (i === 0) fire();
      else this.schedule(i * 0.09, fire);
    }
  }

  private launch(att: Entity, tgt: Entity, mult: number): void {
    const kind = att.projectile ?? 'ARROW';
    const color = kind === 'ORB' ? (att.heroId === 'vael' ? '#c4b5fd' : '#7dd3fc') : kind === 'STONE' ? '#78716c' : kind === 'BOLT' ? '#fde68a' : att.side === 0 ? '#fef3c7' : '#fee2e2';
    const speed = kind === 'STONE' ? 360 : kind === 'ORB' ? 430 : 560;
    const d = Math.sqrt(this.dist2(att, tgt));
    this.projectiles.push({ x: att.x, y: att.y - 8, sx: att.x, sy: att.y - 8, attackerId: att.id, attacker: att, targetId: tgt.id, tx: tgt.x, ty: tgt.y, speed, kind, color, mult, alive: true, t: 0, dist: d });
    if (att.side === 0 && this.rng.chance(0.25)) this.sounds.push(kind === 'STONE' ? 'siege' : 'arrow');
  }

  resolveHit(att: Entity, tgt: Entity, mult: number, depth: number): void {
    if (!tgt.alive) return;
    const crit = this.rng.chance(Math.min(0.9, att.c.critChance));
    let dmg = att.dmg * mult * this.counterMult(att, tgt) * (crit ? 1.75 : 1);
    if (att.isTC) dmg = att.dmg * mult;
    const color = att.side === 0 ? '#fde68a' : '#fecaca';
    this.dealDamage(att, att.srcId, att.side, tgt, dmg, crit ? '#facc15' : color, crit ? '💢' : '');
    if (crit && dmg > 25) this.floater(tgt.x, tgt.y - 20, 'KRITICKÝ!', '#facc15', 11, 0.7);
    if (this.rng.chance(0.2)) this.sounds.push('hit');
    if (tgt.kind === 'UNIT' || tgt.isStructure) {
      this.emit('ON_HIT', att, tgt, undefined, depth);
      if (crit) this.emit('ON_CRIT', att, tgt, undefined, depth);
    }
    if (att.splash > 0) {
      const victims = this.unitsNear(tgt.x, tgt.y, att.splash, tgt.side, tgt);
      for (const v of victims) this.dealDamage(att, att.srcId, att.side, v, dmg * 0.6, color);
      if (att.role === 'SIEGE') {
        this.blasts.push({ x: tgt.x, y: tgt.y, r: att.splash, life: 0.35, maxLife: 0.35, color: '#a8a29e' });
        this.burst(tgt.x, tgt.y, '#a8a29e', 8, 70);
      }
    }
  }

  private heroAbility(h: Entity): void {
    const hero = HERO_MAP[h.heroId!];
    const tier = h.tier;
    const casts = this.rollCasts(h);
    if (casts > 1) {
      this.multicasts[h.side] += casts - 1;
      this.floater(h.x, h.y - 30, `MULTICAST ×${casts}!`, '#e879f9', 14);
    }
    const dayScale = 1 + (this.setup.day - 1) * 0.05;
    for (let i = 0; i < casts; i++) {
      this.schedule(i * 0.25, () => {
        if (!h.alive) return;
        this.emit('ON_ATTACK', h, null, undefined, 0);
        if (hero.id === 'sylvie') {
          const center = this.nearestEnemy(h, 300);
          if (!center) return;
          this.floater(h.x, h.y - 30, 'Jedovatá salva!', '#a3e635', 13);
          this.blasts.push({ x: center.x, y: center.y, r: 110, life: 0.6, maxLife: 0.6, color: '#84cc16' });
          for (let k = 0; k < 10; k++) {
            this.particles.push({ x: center.x + (this.rng.next() - 0.5) * 180, y: center.y - 120, vx: 0, vy: 260, life: 0.45, maxLife: 0.45, color: '#d9f99d', size: 2 });
          }
          for (const v of this.unitsNear(center.x, center.y, 110, this.enemiesOf(h))) {
            this.dealDamage(h, h.srcId, h.side, v, 8 * tier * dayScale, '#a3e635', '🏹');
            this.applyStatus(h, h.side, h.srcId, v, 'POISON', 4 * tier, 0);
          }
          this.sounds.push('arrow');
        } else if (hero.id === 'kaelen') {
          h.shield += 60 * tier * dayScale;
          this.floater(h.x, h.y - 30, 'Ohnivá bašta!', '#f97316', 13);
          this.blasts.push({ x: h.x, y: h.y, r: 75, life: 0.5, maxLife: 0.5, color: '#f97316' });
          for (const v of this.unitsNear(h.x, h.y, 75, this.enemiesOf(h))) {
            this.dealDamage(h, h.srcId, h.side, v, 25 * tier * dayScale, '#fb923c', '🔥');
            this.applyStatus(h, h.side, h.srcId, v, 'BURN', 3, 0);
          }
          this.sounds.push('fire');
        } else if (hero.id === 'vael') {
          const t = this.nearestEnemy(h, 320);
          if (!t) return;
          this.floater(h.x, h.y - 30, 'Řetězový blesk!', '#c4b5fd', 13);
          this.chainLightning(h, t, 40 * tier * dayScale, 4, 170, 0.6);
        }
      });
    }
  }

  // ------------------------------------------------------------------ AI
  private findTarget(e: Entity): Entity | null {
    const enemy = this.enemiesOf(e);
    // provokace bašty
    for (const t of this.ents) {
      if (t.alive && t.side === enemy && t.taunt > 0 && this.dist2(e, t) < t.taunt * t.taunt) return t;
    }
    const aggro = e.range + (e.projectile ? 40 : 110);
    if (e.role === 'CAVALRY') {
      const prio = this.nearestEnemy(e, aggro * 1.8, (t) => t.role === 'ARCHER' || t.role === 'SIEGE');
      if (prio) return prio;
    }
    const unit = this.nearestEnemy(e, aggro, undefined, false);
    if (unit) return unit;
    if (e.speed === 0) return null;
    // budovy v nepřátelském království
    const inEnemyLand = e.side === 0 ? e.x > WORLD_W - KINGDOM_W - 40 : e.x < KINGDOM_W + 40;
    if (inEnemyLand || e.wp >= 2) {
      return this.nearestEnemy(e, Math.max(aggro, 260), (t) => t.kind === 'BUILDING', true);
    }
    return null;
  }

  private waypoint(e: Entity): { x: number; y: number } {
    const ly = LANE_Y[e.lane];
    const enemyTC = this.tc[this.enemiesOf(e)];
    const pts =
      e.side === 0
        ? [
            { x: KINGDOM_W + 10, y: ly },
            { x: WORLD_W - KINGDOM_W - 10, y: ly },
            { x: enemyTC.x, y: enemyTC.y },
          ]
        : [
            { x: WORLD_W - KINGDOM_W - 10, y: ly },
            { x: KINGDOM_W + 10, y: ly },
            { x: enemyTC.x, y: enemyTC.y },
          ];
    return pts[Math.min(e.wp, 2)];
  }

  private updateAuras(): void {
    const heroes = this.ents.filter((e) => e.alive && e.isHero);
    for (const e of this.ents) {
      if (!e.alive || e.kind !== 'UNIT') continue;
      e.auraAS = 0;
      e.auraMC = 0;
      e.auraGuard = false;
      for (const h of heroes) {
        if (h.side !== e.side || h === e) continue;
        if (h.lane !== e.lane && this.dist2(h, e) > 240 * 240) continue;
        if (this.dist2(h, e) > 300 * 300) continue;
        if (h.heroId === 'sylvie') e.auraAS = 0.15;
        else if (h.heroId === 'kaelen') e.auraGuard = true;
        else if (h.heroId === 'vael') e.auraMC = 0.1;
      }
    }
  }

  // ------------------------------------------------------------------ step
  step(): void {
    if (this.finished) return;
    this.time += DT;
    this.stepCount++;

    // naplánované akce (multicast zpoždění)
    if (this.scheduled.length) {
      const due = this.scheduled.filter((s) => s.t <= this.time);
      if (due.length) {
        this.scheduled = this.scheduled.filter((s) => s.t > this.time);
        for (const s of due) s.fn();
      }
    }

    if (this.stepCount % 15 === 0) this.updateAuras();

    // budovy: cooldowny a posily
    for (const b of this.ents) {
      if (!b.alive || b.kind !== 'BUILDING' || b.isTC) continue;
      const def = BUILDING_MAP[b.defId];
      if (def.isHero) {
        const hu = this.byId.get(b.childUnitId);
        if (!hu || !hu.alive) {
          b.childRespawn += DT;
          if (b.childRespawn >= 15) {
            b.childRespawn = 0;
            const nh = this.spawnHero(b);
            b.childUnitId = nh.id;
            this.floater(b.x, b.y - 20, 'Hrdina se vrací!', '#fde047', 13);
          }
        }
        continue;
      }
      if (def.structure) {
        const su = this.byId.get(b.childUnitId);
        if (!su || !su.alive) {
          b.childRespawn += DT;
          if (b.childRespawn >= 20) {
            b.childRespawn = 0;
            b.childUnitId = this.spawnStructure(b).id;
          }
        }
        continue;
      }
      if (def.unit && b.cooldown > 0) {
        b.timer -= DT;
        if (b.timer <= 0) {
          b.timer += b.cooldown;
          this.spawnSquad(b);
        }
      }
    }

    // entity
    for (let i = 0; i < this.ents.length; i++) {
      const e = this.ents[i];
      if (!e.alive) continue;
      if (e.flash > 0) e.flash -= DT;
      if (e.swing > 0) e.swing -= DT;

      // statusy
      if (e.kind === 'UNIT') {
        e.tickTimer -= DT;
        if (e.tickTimer <= 0) {
          e.tickTimer += 0.5;
          this.tickStatus(e);
          if (!e.alive) continue;
        }
        if (e.hasteTimer > 0) {
          e.hasteTimer -= DT;
          if (e.hasteTimer <= 0) e.hastePct = 0;
        }
      }
      if (e.stun > 0) {
        e.stun -= DT;
        e.moving = false;
        continue;
      }
      if (e.kind === 'BUILDING' && !e.isTC) continue;

      // hrdinská schopnost
      if (e.isHero) {
        e.abilityTimer -= DT;
        if (e.abilityTimer <= 0) {
          const near = this.nearestEnemy(e, 300);
          if (near) {
            e.abilityTimer = HERO_MAP[e.heroId!].abilityCooldown;
            this.heroAbility(e);
          } else e.abilityTimer = 0.5;
        }
      }

      // cíl
      e.retarget -= DT;
      let target = e.targetId >= 0 ? this.byId.get(e.targetId) ?? null : null;
      if (!target || !target.alive || e.retarget <= 0) {
        e.retarget = 0.25 + this.rng.next() * 0.1;
        target = this.findTarget(e);
        e.targetId = target ? target.id : -1;
      }

      e.atkTimer -= DT;
      e.moving = false;
      if (target) {
        const d = Math.sqrt(this.dist2(e, target));
        const reach = e.range + (target.kind === 'BUILDING' ? 22 : 6);
        if (d <= reach) {
          if (e.atkTimer <= 0) {
            const as = e.atkSpeed * (1 + e.hastePct + e.auraAS);
            e.atkTimer = 1 / Math.max(0.1, as);
            this.performAttack(e, target, 0);
          }
          // kiting střelců
          if (e.speed > 0 && e.projectile && e.role !== 'HERO') {
            const threat = this.nearestEnemy(e, e.range * 0.3, (t) => !t.projectile && t.kind === 'UNIT' && !t.isStructure);
            if (threat) {
              const dir = e.side === 0 ? -1 : 1;
              e.x += dir * e.speed * 0.5 * DT;
              e.moving = true;
            }
          }
        } else if (e.speed > 0) {
          this.moveToward(e, target.x, target.y, e.speed);
        }
      } else if (e.speed > 0) {
        const wp = this.waypoint(e);
        const d2 = this.dist2(e, wp);
        if (d2 < 14 * 14 && e.wp < 2) e.wp++;
        this.moveToward(e, wp.x, wp.y, e.speed);
      }
      if (e.kind === 'UNIT' && e.speed > 0) {
        // postup na trase podle pozice
        if (e.wp === 0 && (e.side === 0 ? e.x >= KINGDOM_W : e.x <= WORLD_W - KINGDOM_W)) e.wp = 1;
        if (e.wp === 1 && (e.side === 0 ? e.x >= WORLD_W - KINGDOM_W - 20 : e.x <= KINGDOM_W + 20)) e.wp = 2;
      }
    }

    // separace jednotek
    if (this.stepCount % 3 === 0) this.separate();

    // projektily
    for (const p of this.projectiles) {
      if (!p.alive) continue;
      const tgt = this.byId.get(p.targetId);
      if (tgt && tgt.alive) {
        p.tx = tgt.x;
        p.ty = tgt.y;
      }
      const dx = p.tx - p.x;
      const dy = p.ty - p.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      const stepLen = p.speed * DT;
      p.t += DT;
      if (d <= stepLen + 2) {
        p.alive = false;
        if (tgt && tgt.alive) this.resolveHit(p.attacker, tgt, p.mult, 0);
      } else {
        p.x += (dx / d) * stepLen;
        p.y += (dy / d) * stepLen;
      }
    }
    if (this.stepCount % 30 === 0) this.projectiles = this.projectiles.filter((p) => p.alive);

    this.updateVisuals(DT);

    if (this.stepCount % 120 === 0) {
      this.ents = this.ents.filter((e) => e.alive || e.kind === 'BUILDING');
      for (const [id, e] of this.byId) if (!e.alive && e.kind === 'UNIT') this.byId.delete(id);
    }

    if (!this.finished && this.time >= TIME_LIMIT) {
      const a = this.tc[0].hp / this.tc[0].maxHp;
      const b = this.tc[1].hp / this.tc[1].maxHp;
      this.finished = true;
      this.winner = a >= b ? (a === b ? (this.totalDamage[0] >= this.totalDamage[1] ? 0 : 1) : 0) : 1;
    }
  }

  private moveToward(e: Entity, x: number, y: number, speed: number): void {
    const dx = x - e.x;
    const dy = y - e.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < 0.5) return;
    const s = Math.min(d, speed * DT);
    e.x += (dx / d) * s;
    e.y += (dy / d) * s;
    e.moving = true;
    if (Math.abs(dx) > 1) e.facing = dx > 0 ? 1 : -1;
  }

  private separate(): void {
    const units = this.ents.filter((e) => e.alive && e.kind === 'UNIT' && e.speed > 0);
    const r = 13;
    for (let i = 0; i < units.length; i++) {
      const a = units[i];
      for (let j = i + 1; j < units.length; j++) {
        const b = units[j];
        const dx = b.x - a.x;
        if (dx > r || dx < -r) continue;
        const dy = b.y - a.y;
        if (dy > r || dy < -r) continue;
        const d2 = dx * dx + dy * dy;
        if (d2 >= r * r || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const push = (r - d) * 0.5;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
    for (const u of units) {
      u.y = Math.max(20, Math.min(WORLD_H - 20, u.y));
      u.x = Math.max(10, Math.min(WORLD_W - 10, u.x));
    }
  }

  private tickStatus(e: Entity): void {
    const s = e.status;
    if (s.BURN > 0) {
      const src = s.BURN;
      const srcId = e.statusSrc.BURN ?? '';
      const srcSide = this.enemiesOf(e);
      this.dealDamage(null, srcId, srcSide, e, src, '#f97316', '🔥');
      for (const n of this.unitsNear(e.x, e.y, 40, e.side, e)) this.dealDamage(null, srcId, srcSide, n, src * 0.5, '#fb923c', '🔥');
      if (this.rng.chance(0.4)) this.particles.push({ x: e.x, y: e.y - 6, vx: (this.rng.next() - 0.5) * 20, vy: -40, life: 0.5, maxLife: 0.5, color: '#fb923c', size: 3 });
      s.BURN = Math.max(0, s.BURN - Math.max(1, Math.ceil(s.BURN * 0.15)));
      if (!e.alive) return;
    }
    if (s.POISON > 0) {
      this.dealDamage(null, e.statusSrc.POISON ?? '', this.enemiesOf(e), e, s.POISON, '#84cc16', '☠️', true);
      if (this.rng.chance(0.3)) this.particles.push({ x: e.x, y: e.y - 4, vx: 0, vy: -25, life: 0.6, maxLife: 0.6, color: '#a855f7', size: 2.5 });
      if (!e.alive) return;
    }
    if (s.BLEED > 0) {
      const mult = e.moving ? 2 : 1;
      this.dealDamage(null, e.statusSrc.BLEED ?? '', this.enemiesOf(e), e, s.BLEED * mult, '#e11d48', mult > 1 ? '🩸🩸' : '🩸');
      s.BLEED = Math.max(0, s.BLEED - 1);
      if (!e.alive) return;
    }
    if (s.REGEN > 0) {
      const h = Math.min(e.maxHp - e.hp, s.REGEN * 3);
      if (h > 0) {
        e.hp += h;
        const m = this.meter.get(e.srcId);
        if (m) m.healing += h;
        if (h >= 6) this.floater(e.x, e.y - 6, `+${Math.round(h)} 💚`, '#4ade80', 10, 0.6);
      }
      s.REGEN = Math.max(0, s.REGEN - 1);
    }
  }

  private updateVisuals(dt: number): void {
    for (const f of this.floaters) {
      f.life -= dt;
      f.y -= 28 * dt;
    }
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 40 * dt;
    }
    for (const a of this.arcs) a.life -= dt;
    for (const b of this.blasts) b.life -= dt;
    if (this.stepCount % 10 === 0) {
      this.floaters = this.floaters.filter((f) => f.life > 0);
      this.particles = this.particles.filter((p) => p.life > 0);
      this.arcs = this.arcs.filter((a) => a.life > 0);
      this.blasts = this.blasts.filter((b) => b.life > 0);
    }
  }

  runToEnd(maxSeconds = TIME_LIMIT + 1): void {
    const steps = Math.ceil(maxSeconds / DT);
    for (let i = 0; i < steps && !this.finished; i++) this.step();
  }

  topMeter(side: Side, n = 6): MeterEntry[] {
    return [...this.meter.values()]
      .filter((m) => m.side === side && (m.damage > 0 || m.healing > 0))
      .sort((a, b) => b.damage + b.healing - (a.damage + a.healing))
      .slice(0, n);
  }

  get timeLimit(): number {
    return TIME_LIMIT;
  }
}

export function perkTownCenterBonus(perks: string[]): number {
  return perks.reduce((s, p) => s + (PERK_MAP[p]?.townCenterHp ?? 0), 0);
}
