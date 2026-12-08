// Deterministický souboj dvou pevností: předměty střílejí podle časovačů, stavy tikají každou sekundu
import { Rng } from '../utils/rng';
import type { SideSetup } from '../types/game';
import { computeFort, computeMaxHp, neighbors, type EffItem } from './stats';
import { PERK_MAP } from '../data/choices';

export const COMBAT_DT = 1 / 20;
export const OVERTIME_AT = 30;
export const TIME_LIMIT = 60;

export type FxKind = 'DMG' | 'SHIELD' | 'HEAL' | 'BURN' | 'POISON' | 'BLEED' | 'SHOCK' | 'REGEN' | 'SLOW' | 'HASTE' | 'CHARGE' | 'TRIGGER' | 'GROW' | 'CLEANSE';

export interface CombatEvent {
  t: number;
  side: 0 | 1;
  idx: number; // pozice předmětu (-1 = stav/pevnost)
  itemId: string;
  kinds: FxKind[];
  dmg: number;
  absorbed: number;
  crit: boolean;
  triggered: boolean;
}

export interface TickEvent {
  t: number;
  side: 0 | 1; // strana, která utrpěla / získala
  kind: 'BURN' | 'POISON' | 'SHOCK' | 'REGEN' | 'OVERTIME';
  amount: number;
}

export interface LiveItem {
  eff: EffItem;
  timer: number;
  slowT: number;
  hasteT: number;
  growDmg: number;
  fires: number;
  dealt: number;
  flash: number;
}

export interface SideState {
  setup: SideSetup;
  hp: number;
  maxHp: number;
  shield: number;
  burn: number;
  poison: number;
  /** krvácení: každý zásah předmětem způsobí tolik poškození navíc */
  bleed: number;
  /** šok: poškození za sekundu, slábne o 1 */
  shock: number;
  regen: number;
  items: LiveItem[];
  byIdx: Map<number, LiveItem>;
  dealt: number;
  /** kdo přispěl k hoření/jedu na této straně (pro přehled poškození) */
  burnBy: Map<LiveItem, number>;
  poisonBy: Map<LiveItem, number>;
  shockBy: Map<LiveItem, number>;
}

function credit(by: Map<LiveItem, number>, amount: number): void {
  let tot = 0;
  for (const v of by.values()) tot += v;
  if (tot <= 0) return;
  for (const [it, v] of by) it.dealt += (amount * v) / tot;
}

export class Combat {
  t = 0;
  rng: Rng;
  sides: [SideState, SideState];
  events: CombatEvent[] = [];
  ticks: TickEvent[] = [];
  finished = false;
  winner: 0 | 1 | null = null; // null = remíza
  private statusTimer = 0;
  bestHit = 0;

  constructor(a: SideSetup, b: SideSetup, seed: number) {
    this.rng = new Rng(seed);
    this.sides = [this.initSide(a), this.initSide(b)];
    // efekty na začátku boje
    for (const s of this.sides) {
      const perks = s.setup.perks.map((p) => PERK_MAP[p]).filter(Boolean);
      for (const it of s.items) {
        s.shield += it.eff.startShield;
        s.regen += it.eff.startRegen;
        if (it.eff.startHasteAll > 0) for (const o of s.items) o.hasteT = Math.max(o.hasteT, it.eff.startHasteAll);
      }
      for (const p of perks) {
        s.shield += p.startShield ?? 0;
        s.regen += p.startRegen ?? 0;
      }
    }
  }

  private initSide(setup: SideSetup): SideState {
    const ctx = { slots: setup.slots, unlocked: setup.unlocked, nationId: setup.nationId, perks: setup.perks, gold: setup.gold };
    const effs = computeFort(ctx);
    const maxHp = setup.maxHp > 0 ? setup.maxHp : computeMaxHp(ctx, setup.level, 0);
    const items: LiveItem[] = effs.map((eff) => ({ eff, timer: 0, slowT: 0, hasteT: 0, growDmg: 0, fires: 0, dealt: 0, flash: 0 }));
    return {
      setup,
      hp: maxHp,
      maxHp,
      shield: 0,
      burn: 0,
      poison: 0,
      bleed: 0,
      shock: 0,
      regen: 0,
      items,
      byIdx: new Map(items.map((i) => [i.eff.idx, i])),
      dealt: 0,
      burnBy: new Map(),
      poisonBy: new Map(),
      shockBy: new Map(),
    };
  }

  /** Poškození přes štít; vrací [do životů, pohlceno] */
  private hurt(side: SideState, amount: number, pierce = false): [number, number] {
    let absorbed = 0;
    if (!pierce && side.shield > 0) {
      absorbed = Math.min(side.shield, amount);
      side.shield -= absorbed;
      amount -= absorbed;
    }
    side.hp -= amount;
    return [amount, absorbed];
  }

  private fire(si: 0 | 1, it: LiveItem, depth: number, triggered: boolean): void {
    const me = this.sides[si];
    const foe = this.sides[(1 - si) as 0 | 1];
    const e = it.eff;
    const kinds: FxKind[] = [];
    let dealtNow = 0;
    let absorbedNow = 0;
    let crit = false;
    if (e.charges !== null && it.fires >= e.charges) return; // došly náboje
    it.fires++;
    it.flash = 1;
    for (const a of e.def.actions) {
      switch (a.k) {
        case 'DMG': {
          let amount = e.dmg + it.growDmg;
          if (e.crit > 0 && this.rng.next() < e.crit) {
            amount *= 2;
            crit = true;
          }
          amount += foe.bleed; // krvácení: každý zásah bolí víc
          const [hp, ab] = this.hurt(foe, amount);
          dealtNow += hp + ab;
          absorbedNow += ab;
          if (e.furnaceBurn) {
            foe.burn += e.furnaceBurn;
            foe.burnBy.set(it, (foe.burnBy.get(it) ?? 0) + e.furnaceBurn);
          }
          kinds.push('DMG');
          break;
        }
        case 'SHIELD': {
          const c2 = e.supportCrit > 0 && this.rng.next() < e.supportCrit;
          if (c2) crit = true;
          me.shield += e.shield * (c2 ? 2 : 1);
          kinds.push('SHIELD');
          break;
        }
        case 'HEAL': {
          const c2 = e.supportCrit > 0 && this.rng.next() < e.supportCrit;
          if (c2) crit = true;
          me.hp = Math.min(me.maxHp, me.hp + e.heal * (c2 ? 2 : 1));
          kinds.push('HEAL');
          break;
        }
        case 'BURN':
          foe.burn += e.burn;
          foe.burnBy.set(it, (foe.burnBy.get(it) ?? 0) + e.burn);
          kinds.push('BURN');
          break;
        case 'POISON':
          foe.poison += e.poison;
          foe.poisonBy.set(it, (foe.poisonBy.get(it) ?? 0) + e.poison);
          kinds.push('POISON');
          break;
        case 'REGEN':
          me.regen += e.regen;
          kinds.push('REGEN');
          break;
        case 'SLOW': {
          const targets = foe.items.filter((x) => x.eff.cooldown);
          if (targets.length) {
            const t = targets[Math.floor(this.rng.next() * targets.length)];
            t.slowT = Math.max(t.slowT, e.slow);
          }
          kinds.push('SLOW');
          break;
        }
        case 'HASTE_ADJ':
          for (const n of neighbors(e.idx, me.setup.unlocked)) {
            const x = me.byIdx.get(n);
            if (x?.eff.cooldown) x.hasteT = Math.max(x.hasteT, e.haste);
          }
          kinds.push('HASTE');
          break;
        case 'CHARGE_ADJ':
          for (const n of neighbors(e.idx, me.setup.unlocked)) {
            const x = me.byIdx.get(n);
            if (x?.eff.cooldown) x.timer = Math.min(x.eff.cooldown - 0.01, x.timer + e.charge);
          }
          kinds.push('CHARGE');
          break;
        case 'TRIGGER_ADJ':
          kinds.push('TRIGGER');
          break;
        case 'GROW':
          it.growDmg += e.grow;
          kinds.push('GROW');
          break;
        case 'GROW_ADJ':
          for (const n of neighbors(e.idx, me.setup.unlocked)) {
            const x = me.byIdx.get(n);
            if (x) x.growDmg += e.growAdj;
          }
          kinds.push('GROW');
          break;
        case 'BASH': {
          const amount = Math.round((me.shield * e.bash) / 100);
          if (amount > 0) {
            const [hp, ab] = this.hurt(foe, amount);
            dealtNow += hp + ab;
            absorbedNow += ab;
            kinds.push('DMG');
          }
          break;
        }
        case 'CLEANSE':
          me.burn = Math.max(0, me.burn - e.cleanse);
          me.poison = Math.max(0, me.poison - e.cleanse);
          kinds.push('CLEANSE');
          break;
      }
    }
    if (e.furnaceBurn && !kinds.includes('DMG')) foe.burn += e.furnaceBurn;
    // stavy z lektvarů a vlastností, které nejsou mezi akcemi předmětu
    if (e.burn > 0 && !kinds.includes('BURN')) {
      foe.burn += e.burn;
      foe.burnBy.set(it, (foe.burnBy.get(it) ?? 0) + e.burn);
      kinds.push('BURN');
    }
    if (e.poison > 0 && !kinds.includes('POISON')) {
      foe.poison += e.poison;
      foe.poisonBy.set(it, (foe.poisonBy.get(it) ?? 0) + e.poison);
      kinds.push('POISON');
    }
    if (e.bleed > 0) {
      foe.bleed += e.bleed;
      kinds.push('BLEED');
    }
    if (e.shock > 0) {
      foe.shock += e.shock;
      foe.shockBy.set(it, (foe.shockBy.get(it) ?? 0) + e.shock);
      kinds.push('SHOCK');
    }
    if (e.lifesteal > 0 && dealtNow > 0 && me.hp > 0) me.hp = Math.min(me.maxHp, me.hp + Math.round(dealtNow * e.lifesteal));
    it.dealt += dealtNow;
    me.dealt += dealtNow;
    this.bestHit = si === 0 ? Math.max(this.bestHit, dealtNow) : this.bestHit;
    this.events.push({ t: this.t, side: si, idx: e.idx, itemId: e.def.id, kinds, dmg: dealtNow, absorbed: absorbedNow, crit, triggered });
    // spuštění sousedů až po vlastním efektu (bez řetězení)
    if (e.trigger && depth === 0) {
      for (const n of neighbors(e.idx, me.setup.unlocked)) {
        const x = me.byIdx.get(n);
        if (!x || !x.eff.cooldown || x === it) continue;
        if (e.triggerTag && !x.eff.def.tags.includes(e.triggerTag)) continue;
        this.fire(si, x, depth + 1, true);
      }
    }
  }

  step(): void {
    if (this.finished) return;
    const dt = COMBAT_DT;
    this.t += dt;
    for (const si of [0, 1] as const) {
      const s = this.sides[si];
      for (const it of s.items) {
        if (it.flash > 0) it.flash = Math.max(0, it.flash - dt * 4);
        const cd = it.eff.cooldown;
        if (!cd) continue;
        let rate = 1;
        if (it.hasteT > 0) {
          rate *= 1.5;
          it.hasteT -= dt;
        }
        if (it.slowT > 0) {
          rate *= 0.5;
          it.slowT -= dt;
        }
        it.timer += dt * rate;
        if (it.timer >= cd) {
          it.timer -= cd;
          this.fire(si, it, 0, false);
          let m = it.eff.multi;
          while (m > 0) {
            if (m >= 1 || this.rng.next() < m) this.fire(si, it, 0, false);
            m -= 1;
          }
        }
      }
    }
    // stavy každou sekundu
    this.statusTimer += dt;
    if (this.statusTimer >= 1) {
      this.statusTimer -= 1;
      for (const si of [0, 1] as const) {
        const s = this.sides[si];
        if (s.burn > 0) {
          const amount = s.burn;
          const [hp, ab] = this.hurt(s, amount);
          this.sides[(1 - si) as 0 | 1].dealt += hp + ab;
          credit(s.burnBy, hp + ab);
          this.ticks.push({ t: this.t, side: si, kind: 'BURN', amount });
          s.burn = Math.floor(s.burn * 0.8);
          for (const [k, v] of s.burnBy) s.burnBy.set(k, v * 0.8);
        }
        if (s.poison > 0) {
          this.hurt(s, s.poison, true);
          this.sides[(1 - si) as 0 | 1].dealt += s.poison;
          credit(s.poisonBy, s.poison);
          this.ticks.push({ t: this.t, side: si, kind: 'POISON', amount: s.poison });
        }
        if (s.shock > 0) {
          const amount = s.shock;
          const [hp, ab] = this.hurt(s, amount);
          this.sides[(1 - si) as 0 | 1].dealt += hp + ab;
          credit(s.shockBy, hp + ab);
          this.ticks.push({ t: this.t, side: si, kind: 'SHOCK', amount });
          s.shock = Math.max(0, s.shock - 1);
        }
        if (s.regen > 0 && s.hp > 0) {
          const before = s.hp;
          s.hp = Math.min(s.maxHp, s.hp + s.regen);
          if (s.hp > before) this.ticks.push({ t: this.t, side: si, kind: 'REGEN', amount: Math.round(s.hp - before) });
        }
        if (this.t > OVERTIME_AT) {
          const od = Math.round(10 * Math.pow(1.3, this.t - OVERTIME_AT));
          this.hurt(s, od, true);
          this.ticks.push({ t: this.t, side: si, kind: 'OVERTIME', amount: od });
        }
      }
    }
    const dead0 = this.sides[0].hp <= 0;
    const dead1 = this.sides[1].hp <= 0;
    if (dead0 || dead1) {
      this.finished = true;
      this.winner = dead0 && dead1 ? null : dead0 ? 1 : 0;
    } else if (this.t >= TIME_LIMIT) {
      this.finished = true;
      const f0 = this.sides[0].hp / this.sides[0].maxHp;
      const f1 = this.sides[1].hp / this.sides[1].maxHp;
      this.winner = Math.abs(f0 - f1) < 0.001 ? null : f0 > f1 ? 0 : 1;
    }
  }

  runToEnd(): void {
    let guard = 0;
    while (!this.finished && guard++ < 5000) this.step();
  }
}
