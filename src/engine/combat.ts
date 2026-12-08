// Deterministický souboj dvou pevností: předměty střílejí podle časovačů, stavy tikají každou sekundu
import { Rng } from '../utils/rng';
import type { HookWhen, ItemHook, ItemMods, SideSetup } from '../types/game';
import { computeFort, computeMaxHp, itemNations, neighbors, type EffItem } from './stats';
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
  /** efekt jedinečné schopnosti (ne výstřel) */
  hook?: boolean;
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
  /** růst štítu / léčení / kritického zásahu ze schopností (do konce boje) */
  growSh: number;
  growHeal: number;
  critUp: number;
  hookCnt: number[];
  hookUsed: number[];
  everyT: number;
  nations: string[];
}

/* Na rozdíl od Oaken Tower bez limitu 10 spuštění za sekundu: počet útoků vždy odpovídá číslům (animace se jen zředí) */
const PERM_KEYS = { PERM_DMG: 'dmg', PERM_SHIELD: 'shield', PERM_HEAL: 'heal', PERM_MAXHP: 'maxHp' } as const;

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
  /** už se spustily schopnosti „pod 50 % životů“ */
  lowFired: boolean;
  /** trvalé zisky předmětů z tohoto boje (uid → vylepšení) */
  perm: Map<string, ItemMods>;
  /** součty za boj podle typu (pro statistiky): co tato strana způsobila / získala */
  tot: Record<'DMG' | 'BURN' | 'POISON' | 'SHOCK' | 'HEAL' | 'SHIELD', number>;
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
    this.emit(0, 'START', null, 0);
    this.emit(1, 'START', null, 0);
  }

  /** Trvalé zisky předmětů hráče (strana 0) z tohoto boje */
  permGains(si: 0 | 1 = 0): Record<string, ItemMods> {
    return Object.fromEntries(this.sides[si].perm);
  }

  /** Zásah nepřátelským předmětem: štít, životy a navázané schopnosti */
  private hit(ti: 0 | 1, amount: number, depth: number): [number, number] {
    const side = this.sides[ti];
    const before = side.shield;
    const res = this.hurt(side, amount);
    this.emit(ti, 'HURT', null, depth + 1);
    if (before > 0 && side.shield <= 0) this.emit(ti, 'SHIELD_GONE', null, depth + 1);
    this.checkLow(ti, depth);
    return res;
  }

  private heal(side: SideState, v: number): void {
    const before = side.hp;
    side.hp = Math.min(side.maxHp, side.hp + v);
    side.tot.HEAL += side.hp - before;
  }

  private checkLow(ti: 0 | 1, depth: number): void {
    const s = this.sides[ti];
    if (!s.lowFired && s.hp > 0 && s.hp < s.maxHp / 2) {
      s.lowFired = true;
      this.emit(ti, 'LOW_HP', null, depth + 1);
    }
  }

  /** Projde schopnosti předmětů strany si, které reagují na událost `when` */
  private emit(si: 0 | 1, when: HookWhen, src: LiveItem | null, depth: number): void {
    if (depth > 3) return;
    const s = this.sides[si];
    for (const it of s.items) {
      const hs = it.eff.hooks;
      for (let j = 0; j < hs.length; j++) {
        const h = hs[j];
        if (h.on !== when) continue;
        switch (when) {
          case 'FIRE':
          case 'CRIT':
            if (src !== it) continue;
            break;
          case 'ALLY_CRIT':
            if (!src || src === it) continue;
            break;
          case 'ALLY_TAG':
            if (!src || src === it || !h.tag || !src.eff.def.tags.includes(h.tag)) continue;
            break;
          case 'ALLY_NATION':
            if (!src || src === it || !src.nations.some((n) => it.nations.includes(n))) continue;
            break;
          case 'ADJ_FIRE':
            if (!src || src === it || !neighbors(it.eff.idx, s.setup.unlocked).includes(src.eff.idx)) continue;
            break;
        }
        this.runHook(si, it, j, depth);
      }
    }
  }

  private hookCond(si: 0 | 1, h: ItemHook): boolean {
    const me = this.sides[si];
    const foe = this.sides[(1 - si) as 0 | 1];
    switch (h.if) {
      case 'FOE_BURNING': return foe.burn > 0;
      case 'FOE_POISONED': return foe.poison > 0;
      case 'FOE_NO_SHIELD': return foe.shield <= 0;
      case 'MY_SHIELD': return me.shield > 0;
      case 'MY_LOW_HP': return me.hp < me.maxHp / 2;
      default: return true;
    }
  }

  private runHook(si: 0 | 1, it: LiveItem, j: number, depth: number): void {
    const h = it.eff.hooks[j];
    it.hookCnt[j]++;
    if (h.n && h.on !== 'EVERY' && it.hookCnt[j] % h.n !== 0) return;
    if (h.max && it.hookUsed[j] >= h.max) return;
    if (!this.hookCond(si, h)) return;
    it.hookUsed[j]++;
    const me = this.sides[si];
    const ti = (1 - si) as 0 | 1;
    const foe = this.sides[ti];
    const kinds: FxKind[] = [];
    let dealt = 0;
    let absorbed = 0;
    const v = h.v;
    const cdItems = (list: LiveItem[]) => list.filter((x) => x.eff.cooldown);
    const adj = () => neighbors(it.eff.idx, me.setup.unlocked).map((n) => me.byIdx.get(n)).filter((x): x is LiveItem => !!x);
    const charge = (x: LiveItem, sec: number) => {
      if (x.eff.cooldown) x.timer = Math.min(x.eff.cooldown - 0.01, x.timer + sec);
    };
    switch (h.do) {
      case 'DMG':
      case 'DMG_TAG': {
        const amount = h.do === 'DMG' ? v : v * me.items.filter((x) => h.tag && x.eff.def.tags.includes(h.tag)).length;
        if (amount > 0 && foe.hp > 0) {
          const [hp, ab] = this.hit(ti, amount + foe.bleed, depth);
          dealt += hp + ab;
          absorbed += ab;
          kinds.push('DMG');
        }
        break;
      }
      case 'SHIELD': me.shield += v; me.tot.SHIELD += v; kinds.push('SHIELD'); break;
      case 'HEAL': this.heal(me, v); kinds.push('HEAL'); break;
      case 'BURN': foe.burn += v; foe.burnBy.set(it, (foe.burnBy.get(it) ?? 0) + v); kinds.push('BURN'); break;
      case 'POISON': foe.poison += v; foe.poisonBy.set(it, (foe.poisonBy.get(it) ?? 0) + v); kinds.push('POISON'); break;
      case 'BLEED': foe.bleed += v; kinds.push('BLEED'); break;
      case 'SHOCK': foe.shock += v; foe.shockBy.set(it, (foe.shockBy.get(it) ?? 0) + v); kinds.push('SHOCK'); break;
      case 'REGEN': me.regen += v; kinds.push('REGEN'); break;
      case 'CLEANSE':
        me.burn = Math.max(0, me.burn - v);
        me.poison = Math.max(0, me.poison - v);
        me.shock = Math.max(0, me.shock - v);
        kinds.push('CLEANSE');
        break;
      case 'SLOW': {
        const t = cdItems(foe.items);
        if (t.length) {
          const x = t[Math.floor(this.rng.next() * t.length)];
          x.slowT = Math.max(x.slowT, v);
        }
        kinds.push('SLOW');
        break;
      }
      case 'GROW': it.growDmg += v; kinds.push('GROW'); break;
      case 'GROW_SH': it.growSh += v; kinds.push('GROW'); break;
      case 'GROW_HEAL': it.growHeal += v; kinds.push('GROW'); break;
      case 'GROW_TAG': for (const x of me.items) if (h.tag && x.eff.def.tags.includes(h.tag)) x.growDmg += v; kinds.push('GROW'); break;
      case 'GROW_ADJ': for (const x of adj()) x.growDmg += v; kinds.push('GROW'); break;
      case 'CRIT_UP': it.critUp += v / 100; kinds.push('GROW'); break;
      case 'CHARGE': charge(it, v); kinds.push('CHARGE'); break;
      case 'CHARGE_ADJ': for (const x of adj()) charge(x, v); kinds.push('CHARGE'); break;
      case 'CHARGE_ALL': for (const x of me.items) if (x !== it) charge(x, v); kinds.push('CHARGE'); break;
      case 'HASTE': it.hasteT = Math.max(it.hasteT, v); kinds.push('HASTE'); break;
      case 'HASTE_ADJ': for (const x of adj()) x.hasteT = Math.max(x.hasteT, v); kinds.push('HASTE'); break;
      case 'HASTE_ALL': for (const x of me.items) x.hasteT = Math.max(x.hasteT, v); kinds.push('HASTE'); break;
      case 'FIRE':
        if (it.eff.cooldown && depth < 2) for (let k = 0; k < v; k++) this.fire(si, it, depth + 1, true);
        kinds.push('TRIGGER');
        break;
      case 'TRIGGER_ADJ':
        if (depth < 2) for (const x of cdItems(adj())) if (!h.tag || x.eff.def.tags.includes(h.tag)) this.fire(si, x, depth + 1, true);
        kinds.push('TRIGGER');
        break;
      case 'TRIGGER_RANDOM': {
        const t = cdItems(me.items).filter((x) => x !== it);
        if (t.length && depth < 2) this.fire(si, t[Math.floor(this.rng.next() * t.length)], depth + 1, true);
        kinds.push('TRIGGER');
        break;
      }
      case 'SELF_POISON': me.poison += v; kinds.push('POISON'); break;
      case 'SELF_DMG': this.hurt(me, v, true); this.checkLow(si, depth); kinds.push('DMG'); break;
      case 'PERM_DMG':
      case 'PERM_SHIELD':
      case 'PERM_HEAL':
      case 'PERM_MAXHP': {
        const key = PERM_KEYS[h.do];
        const m = me.perm.get(it.eff.item.uid) ?? {};
        m[key] = (m[key] ?? 0) + v;
        me.perm.set(it.eff.item.uid, m);
        if (key === 'dmg') it.growDmg += v;
        else if (key === 'shield') it.growSh += v;
        else if (key === 'heal') it.growHeal += v;
        else {
          me.maxHp += v;
          me.hp += v;
        }
        kinds.push('GROW');
        break;
      }
    }
    if (dealt > 0) {
      it.dealt += dealt;
      me.dealt += dealt;
      me.tot.DMG += dealt;
    }
    if (kinds.length) this.events.push({ t: this.t, side: si, idx: it.eff.idx, itemId: it.eff.def.id, kinds, dmg: dealt, absorbed, crit: false, triggered: true, hook: true });
  }

  private initSide(setup: SideSetup): SideState {
    const ctx = { slots: setup.slots, unlocked: setup.unlocked, nationId: setup.nationId, perks: setup.perks, gold: setup.gold };
    const effs = computeFort(ctx);
    const maxHp = setup.maxHp > 0 ? setup.maxHp : computeMaxHp(ctx, setup.level, 0);
    const items: LiveItem[] = effs.map((eff) => ({ eff, timer: 0, slowT: 0, hasteT: 0, growDmg: 0, fires: 0, dealt: 0, flash: 0, growSh: 0, growHeal: 0, critUp: 0, hookCnt: eff.hooks.map(() => 0), hookUsed: eff.hooks.map(() => 0), everyT: 0, nations: itemNations(eff.item) }));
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
      lowFired: false,
      tot: { DMG: 0, BURN: 0, POISON: 0, SHOCK: 0, HEAL: 0, SHIELD: 0 },
      perm: new Map(),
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
          const critP = e.crit + it.critUp;
          if (critP > 0 && this.rng.next() < critP) {
            amount *= 2;
            crit = true;
          }
          amount += foe.bleed; // krvácení: každý zásah bolí víc
          const [hp, ab] = this.hit((1 - si) as 0 | 1, amount, depth);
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
          me.shield += (e.shield + it.growSh) * (c2 ? 2 : 1);
          me.tot.SHIELD += (e.shield + it.growSh) * (c2 ? 2 : 1);
          kinds.push('SHIELD');
          break;
        }
        case 'HEAL': {
          const c2 = e.supportCrit > 0 && this.rng.next() < e.supportCrit;
          if (c2) crit = true;
          this.heal(me, (e.heal + it.growHeal) * (c2 ? 2 : 1));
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
            const [hp, ab] = this.hit((1 - si) as 0 | 1, amount, depth);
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
    if (e.lifesteal > 0 && dealtNow > 0 && me.hp > 0) this.heal(me, Math.round(dealtNow * e.lifesteal));
    me.tot.DMG += dealtNow;
    it.dealt += dealtNow;
    me.dealt += dealtNow;
    this.bestHit = si === 0 ? Math.max(this.bestHit, dealtNow) : this.bestHit;
    this.events.push({ t: this.t, side: si, idx: e.idx, itemId: e.def.id, kinds, dmg: dealtNow, absorbed: absorbedNow, crit, triggered });
    // jedinečné schopnosti reagující na tento výstřel
    this.emit(si, 'FIRE', it, depth);
    if (crit) {
      this.emit(si, 'CRIT', it, depth);
      this.emit(si, 'ALLY_CRIT', it, depth);
    }
    this.emit(si, 'ALLY_TAG', it, depth);
    this.emit(si, 'ALLY_NATION', it, depth);
    this.emit(si, 'ADJ_FIRE', it, depth);
    this.emit((1 - si) as 0 | 1, 'FOE_FIRE', it, depth);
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
        if (it.eff.hooks.length) {
          const prev = it.everyT;
          it.everyT += dt;
          it.eff.hooks.forEach((h, j) => {
            if (h.on === 'EVERY' && h.n && Math.floor(it.everyT / h.n) > Math.floor(prev / h.n)) this.runHook(si, it, j, 0);
          });
        }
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
          this.sides[(1 - si) as 0 | 1].tot.BURN += hp + ab;
          credit(s.burnBy, hp + ab);
          this.ticks.push({ t: this.t, side: si, kind: 'BURN', amount });
          s.burn = Math.floor(s.burn * 0.8);
          for (const [k, v] of s.burnBy) s.burnBy.set(k, v * 0.8);
        }
        if (s.poison > 0) {
          this.hurt(s, s.poison, true);
          this.sides[(1 - si) as 0 | 1].dealt += s.poison;
          this.sides[(1 - si) as 0 | 1].tot.POISON += s.poison;
          credit(s.poisonBy, s.poison);
          this.ticks.push({ t: this.t, side: si, kind: 'POISON', amount: s.poison });
        }
        if (s.shock > 0) {
          const amount = s.shock;
          const [hp, ab] = this.hurt(s, amount);
          this.sides[(1 - si) as 0 | 1].dealt += hp + ab;
          this.sides[(1 - si) as 0 | 1].tot.SHOCK += hp + ab;
          credit(s.shockBy, hp + ab);
          this.ticks.push({ t: this.t, side: si, kind: 'SHOCK', amount });
          s.shock = Math.max(0, s.shock - 1);
        }
        this.checkLow(si, 0);
        if (s.regen > 0 && s.hp > 0) {
          const before = s.hp;
          s.hp = Math.min(s.maxHp, s.hp + s.regen);
          s.tot.HEAL += s.hp - before;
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
