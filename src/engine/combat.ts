// Deterministický souboj dvou věží podle pravidel originálu:
// hoření tiká každých 0,5 s a slábne, jed tiká každou sekundu přes štít, krvácení přidává poškození ke každému zásahu,
// šok se spouští po stackách, opakování = spuštění navíc, náboje = jen tolik spuštění za boj,
// nejvýše 10 spuštění předmětu za sekundu, časovač nejméně 1 s.
import { Rng } from '../utils/rng';
import type { Fx, FxDo, FxPer, FxSel, ItemMods, SideSetup } from '../types/game';
import { computeFort, computeMaxHp, itemNations, selTargets, type EffItem } from './stats';
import { PERK_MAP } from '../data/choices';
import { ITEM_MAP } from '../data/items';

export const COMBAT_DT = 1 / 20;
export const OVERTIME_AT = 30;
export const TIME_LIMIT = 60;
/** základní poškození jednoho spuštění šoku */
export const SHOCK_BASE = 20;
const MAX_TRIGGERS_PER_SEC = 10;
const MAX_DEPTH = 6;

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
  /** efekt schopnosti (ne výstřel) */
  hook?: boolean;
}

export interface TickEvent {
  t: number;
  side: 0 | 1; // strana, která utrpěla / získala
  kind: 'BURN' | 'POISON' | 'SHOCK' | 'REGEN' | 'OVERTIME';
  amount: number;
}

type Bonus = { dmg: number; crit: number; burn: number; poison: number; bleed: number; shock: number; block: number; heal: number; multi: number; cdPct: number; charges: number };
const zeroBonus = (): Bonus => ({ dmg: 0, crit: 0, burn: 0, poison: 0, bleed: 0, shock: 0, block: 0, heal: 0, multi: 0, cdPct: 0, charges: 0 });

export interface LiveItem {
  eff: EffItem;
  timer: number;
  /** zmrazení (s) */
  slowT: number;
  hasteT: number;
  fires: number;
  dealt: number;
  flash: number;
  /** bonusy do konce boje (včetně trvalých zisků z tohoto boje) */
  bonus: Bonus;
  /** náhodné stavy získané v boji */
  debuffs: Set<string>;
  nations: string[];
  /** limit spuštění za sekundu */
  winStart: number;
  winCount: number;
  everyCnt: number[];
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
  /** stacky šoku: každou sekundu se jeden spustí za `shockDmg` poškození */
  shock: number;
  /** poškození jednoho spuštění šoku, který tato strana způsobuje */
  shockDmg: number;
  regen: number;
  items: LiveItem[];
  byIdx: Map<number, LiveItem>;
  dealt: number;
  burnBy: Map<LiveItem, number>;
  poisonBy: Map<LiveItem, number>;
  shockBy: Map<LiveItem, number>;
  /** trvalé zisky předmětů z tohoto boje (uid → vylepšení) */
  perm: Map<string, ItemMods>;
  /** součty za boj podle typu: co tato strana způsobila / získala */
  tot: Record<'DMG' | 'BURN' | 'POISON' | 'SHOCK' | 'HEAL' | 'SHIELD', number>;
  /** vlastnosti celé strany z předmětů */
  critMult: number;
  burnFast: number;
  shockTimes: number;
  execute: number;
  burnAcc: number;
  /** výsady: kritický zásah i u léčení / štítů */
  healCrit: boolean;
  shieldCrit: boolean;
  /** pozice Vitalita: léčení zvyšuje i max. životy */
  vitality: boolean;
}

function credit(by: Map<LiveItem, number>, amount: number): void {
  let tot = 0;
  for (const v of by.values()) tot += v;
  if (tot <= 0) return;
  for (const [it, v] of by) it.dealt += (amount * v) / tot;
}

const STATS = ['burn', 'poison', 'bleed', 'shock'] as const;

export class Combat {
  t = 0;
  rng: Rng;
  sides: [SideState, SideState];
  events: CombatEvent[] = [];
  ticks: TickEvent[] = [];
  finished = false;
  winner: 0 | 1 | null = null; // null = remíza
  private statusTimer = 0;
  private fatigueAcc = 0;
  private fatigueN = 0;
  bestHit = 0;

  constructor(a: SideSetup, b: SideSetup, seed: number) {
    this.rng = new Rng(seed);
    this.sides = [this.initSide(a), this.initSide(b)];
    for (const si of [0, 1] as const) {
      const s = this.sides[si];
      const perks = s.setup.perks.map((p) => PERK_MAP[p]).filter(Boolean);
      for (const it of s.items) {
        s.shield += it.eff.startShield;
        s.regen += it.eff.startRegen;
      }
      for (const p of perks) {
        s.shield += p.startShield ?? 0;
        s.regen += p.startRegen ?? 0;
      }
    }
    // efekty na začátku boje (obě strany)
    for (const si of [0, 1] as const) this.runStart(si);
  }

  private runStart(si: 0 | 1): void {
    const s = this.sides[si];
    const extra = s.items.reduce((m, it) => m + (it.eff.flags.startTimes ?? 0), 0);
    for (let k = 0; k <= extra; k++) for (const it of s.items) for (let n = 0; n < it.eff.startTimes; n++) for (const f of it.eff.fx) if (f.on === 'START') this.runFx(si, it, f, 0);
  }

  /** Trvalé zisky předmětů hráče z tohoto boje */
  permGains(si: 0 | 1 = 0): Record<string, ItemMods> {
    return Object.fromEntries(this.sides[si].perm);
  }

  private initSide(setup: SideSetup): SideState {
    const ctx = { slots: setup.slots, unlocked: setup.unlocked, nationId: setup.nationId, perks: setup.perks, gold: setup.gold, day: setup.day ?? setup.player?.day };
    const effs = computeFort(ctx);
    const maxHp = setup.maxHp > 0 ? setup.maxHp : computeMaxHp(ctx, setup.level, 0);
    const items: LiveItem[] = effs.map((eff) => ({
      eff,
      timer: 0,
      slowT: 0,
      hasteT: 0,
      fires: 0,
      dealt: 0,
      flash: 0,
      bonus: zeroBonus(),
      debuffs: new Set(),
      nations: itemNations(eff.item),
      winStart: 0,
      winCount: 0,
      everyCnt: eff.fx.map(() => 0),
    }));
    const flags = effs.map((e) => e.flags);
    return {
      setup,
      hp: maxHp,
      maxHp,
      shield: 0,
      burn: 0,
      poison: 0,
      bleed: 0,
      shock: 0,
      shockDmg: SHOCK_BASE + (setup.shockBonus ?? 0) + effs.reduce((a, e) => a + e.shockDmg, 0),
      regen: 0,
      items,
      byIdx: new Map(items.map((i) => [i.eff.idx, i])),
      dealt: 0,
      burnBy: new Map(),
      poisonBy: new Map(),
      shockBy: new Map(),
      perm: new Map(),
      tot: { DMG: 0, BURN: 0, POISON: 0, SHOCK: 0, HEAL: 0, SHIELD: 0 },
      critMult: Math.max(2, ...flags.map((f) => f.critMult ?? 2)),
      burnFast: Math.max(0, ...flags.map((f) => f.burnFast ?? 0)),
      shockTimes: Math.max(1, ...flags.map((f) => f.shockTimes ?? 1)),
      execute: Math.max(0, ...flags.map((f) => f.execute ?? 0)),
      burnAcc: 0,
      healCrit: setup.perks.some((p) => PERK_MAP[p]?.healCrit),
      shieldCrit: setup.perks.some((p) => PERK_MAP[p]?.shieldCrit),
      vitality: false,
    };
  }

  // ------------------------------------------------------------------ pomocné

  private foe(si: 0 | 1): SideState {
    return this.sides[(1 - si) as 0 | 1];
  }

  private val(it: LiveItem, k: keyof Bonus): number {
    const e = it.eff as unknown as Record<string, number>;
    const base = k === 'crit' ? e.crit * 100 : k === 'cdPct' || k === 'charges' ? 0 : e[k] ?? 0;
    return base + it.bonus[k];
  }

  private cd(it: LiveItem): number {
    const c = it.eff.cooldown;
    if (!c) return 0;
    return Math.max(1, c / Math.max(0.3, 1 + it.bonus.cdPct / 100));
  }

  private targets(si: 0 | 1, it: LiveItem, sel: FxSel): LiveItem[] {
    const s = this.sides[si];
    const ctx = { slots: s.setup.slots, unlocked: s.setup.unlocked };
    const natOf = (i: number) => s.byIdx.get(i)?.nations ?? [];
    const kindOf = (i: number) => s.byIdx.get(i)?.eff.def.kind;
    const statOf = (i: number, k: string) => {
      const x = s.byIdx.get(i);
      return x ? this.val(x, k as keyof Bonus) : 0;
    };
    const idxs = selTargets(ctx, it.eff.idx, sel, natOf, kindOf, statOf);
    let out = idxs.map((i) => s.byIdx.get(i)).filter((x): x is LiveItem => !!x);
    if (sel.startsWith('one:') && out.length) out = [out[Math.floor(this.rng.next() * out.length)]];
    return out;
  }

  private curAmount = 0;
  private per(si: 0 | 1, it: LiveItem, per: FxPer | undefined): number {
    if (!per) return 1;
    if (per === 'amount') return this.curAmount;
    const s = this.sides[si];
    switch (per) {
      case 'nat': return s.items.filter((x) => x.nations.some((n) => it.nations.includes(n))).length;
      case 'natOthers': return s.items.filter((x) => x !== it && x.nations.some((n) => it.nations.includes(n))).length;
      case 'crit50': return Math.floor(this.val(it, 'crit') / 50);
      case 'critPct': return this.val(it, 'crit');
      case 'debuffs': return STATS.filter((k) => this.val(it, k) > 0).length;
      case 'items': return s.items.length;
      case 'level': return s.setup.level;
      case 'multi': return this.val(it, 'multi');
      case 'sell': return 0;
      default:
        if (per.startsWith('adjKind:')) return this.targets(si, it, per).length;
        if (per === 'adjC') return this.targets(si, it, 'adj').filter((x) => x.eff.def.rarity === 'BRONZE').length;
        if (per.startsWith('kind:')) return s.items.filter((x) => x.eff.def.kind === per.slice(5)).length;
        if (per.startsWith('has:')) return s.items.filter((x) => this.val(x, per.slice(4) as keyof Bonus) > 0).length;
        if (per === 'block') return this.val(it, 'block');
        return 1;
    }
  }

  private heal(si: 0 | 1, v: number, src: LiveItem | null, depth: number): number {
    const side = this.sides[si];
    if (v <= 0 || side.hp <= 0) return 0;
    const before = side.hp;
    // Pozice vitality: léčení zároveň zvyšuje max. životy
    if (src?.eff.vitality) side.maxHp += v;
    side.hp = Math.min(side.maxHp, side.hp + v);
    const got = side.hp - before;
    side.tot.HEAL += got;
    this.on(si, 'HEALED', src, depth, {});
    return got;
  }

  private gainShield(si: 0 | 1, v: number, src: LiveItem | null, depth: number): void {
    if (v <= 0) return;
    const s = this.sides[si];
    s.shield += v;
    s.tot.SHIELD += v;
    this.on(si, 'GAIN_SHIELD', src, depth, {});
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

  private checkExecute(si: 0 | 1): void {
    const me = this.sides[si];
    const foe = this.foe(si);
    if (me.execute > 0 && foe.hp > 0 && foe.hp <= foe.maxHp * me.execute) foe.hp = 0;
  }

  private applyStatus(si: 0 | 1, it: LiveItem | null, st: 'burn' | 'poison' | 'bleed' | 'shock', v: number, depth: number): void {
    if (v <= 0) return;
    const foe = this.foe(si);
    foe[st] += v;
    if (it) {
      if (st === 'burn') foe.burnBy.set(it, (foe.burnBy.get(it) ?? 0) + v);
      if (st === 'poison') foe.poisonBy.set(it, (foe.poisonBy.get(it) ?? 0) + v);
      if (st === 'shock') foe.shockBy.set(it, (foe.shockBy.get(it) ?? 0) + v);
    }
    this.on(si, 'APPLY', it, depth, { st, amount: v });
  }

  private addPerm(si: 0 | 1, it: LiveItem, stat: string, v: number): void {
    const s = this.sides[si];
    const key = stat === 'block' ? 'shield' : stat === 'cdPct' ? 'cd' : stat;
    const m = s.perm.get(it.eff.item.uid) ?? {};
    const r = m as Record<string, number>;
    r[key] = (r[key] ?? 0) + v;
    s.perm.set(it.eff.item.uid, m);
  }

  private addStat(si: 0 | 1, x: LiveItem, stat: string, v: number, perm: boolean): void {
    const s = this.sides[si];
    if (stat === 'maxHp') {
      s.maxHp += v;
      s.hp += v;
    } else if (stat === 'shockDmg') {
      s.shockDmg += v;
    } else if (stat === 'lifesteal') {
      // trvalé upíří léčení
    } else {
      if (stat === 'shock' && x.eff.flags.immune === 'shock') return;
      if (stat === 'bleed' && x.eff.flags.immune === 'bleed') return;
      if (stat === 'multi' && x.eff.flags.immune === 'multi') return;
      x.bonus[stat as keyof Bonus] += v;
    }
    if (perm) this.addPerm(si, x, stat, v);
  }

  // ------------------------------------------------------------------ efekty

  /** Projde efekty strany si reagující na událost */
  private on(si: 0 | 1, when: Fx['on'], src: LiveItem | null, depth: number, info: { st?: string; amount?: number; crit?: boolean }): void {
    if (depth > MAX_DEPTH) return;
    const s = this.sides[si];
    for (const it of s.items) {
      const fx = it.eff.fx;
      for (let j = 0; j < fx.length; j++) {
        const f = fx[j];
        if (f.on !== when) continue;
        switch (when) {
          case 'FIRE':
          case 'CRIT':
            if (src !== it) continue;
            break;
          case 'FIRST':
            if (src !== it || it.fires > (f.n ?? 1)) continue;
            break;
          case 'EVERY':
            if (src !== it) continue;
            it.everyCnt[j]++;
            if (it.everyCnt[j] % (f.n ?? 2) !== 0) continue;
            break;
          case 'ALLY': {
            if (!src || src === it) continue;
            if (f.src && !this.targets(si, it, f.src).includes(src)) continue;
            break;
          }
          case 'APPLY':
            if (f.st && f.st !== 'any' && f.st !== info.st) continue;
            if (f.src === 'others' && src === it) continue;
            break;
          case 'LIFESTEAL':
          case 'HEALED':
          case 'GAIN_SHIELD':
            if (f.src === 'others' && src === it) continue;
            if (f.src === 'self' && src !== it) continue;
            break;
          case 'ANY_CRIT':
            break;
        }
        this.runFx(si, it, f, depth + 1, info);
      }
    }
  }

  private runFx(si: 0 | 1, it: LiveItem, f: Fx, depth: number, info: { amount?: number } = {}): void {
    for (const d of f.do) this.doFx(si, it, d, depth, info);
  }

  private doFx(si: 0 | 1, it: LiveItem, d: FxDo, depth: number, info: { amount?: number }): void {
    this.curAmount = info.amount ?? 0;
    const me = this.sides[si];
    const foe = this.foe(si);
    const kinds: FxKind[] = [];
    let dealt = 0;
    let absorbed = 0;
    switch (d.k) {
      case 'ADD': {
        const mult = this.per(si, it, d.per);
        if (d.per === 'tCrit') {
          // hodnota podle kritické šance cíle (např. poškození = násobek kritu)
          for (const x of this.targets(si, it, d.to)) {
            const tv = this.val(x, 'crit') * d.v;
            if (tv) this.addStat(si, x, d.stat, tv, !!d.perm);
          }
          kinds.push('GROW');
          break;
        }
        const v = d.per === 'critPct' ? (this.val(it, 'crit') * d.v) / 100 : d.v * mult;
        if (!v) return;
        for (const x of this.targets(si, it, d.to)) this.addStat(si, x, d.stat, v, !!d.perm);
        kinds.push('GROW');
        break;
      }
      case 'TRIGGER':
        if (depth > MAX_DEPTH) return;
        for (const x of this.targets(si, it, d.to)) for (let k = 0; k < d.n; k++) this.fire(si, x, depth + 1, true);
        kinds.push('TRIGGER');
        break;
      case 'APPLY': {
        const v = d.v * this.per(si, it, d.per) * (it.eff.flags.applyTimes ?? 1);
        this.applyStatus(si, it, d.st, v, depth);
        kinds.push(d.st.toUpperCase() as 'BURN');
        break;
      }
      case 'DEAL': {
        const v = d.per === 'critPct' ? (this.val(it, 'crit') * d.v) : d.v * this.per(si, it, d.per);
        if (v > 0 && foe.hp > 0) {
          const [hp, ab] = this.hurt(foe, v + foe.bleed);
          dealt += hp + ab;
          absorbed += ab;
          kinds.push('DMG');
          this.checkExecute(si);
        }
        break;
      }
      case 'SHIELD': {
        const v = d.pctHp ? Math.round((me.maxHp * d.v) / 100) : d.v * this.per(si, it, d.per);
        this.gainShield(si, v, it, depth);
        kinds.push('SHIELD');
        break;
      }
      case 'HEAL':
        this.heal(si, d.v * this.per(si, it, d.per), it, depth);
        kinds.push('HEAL');
        break;
      case 'CDR':
        for (const x of this.targets(si, it, d.to)) {
          const c = this.cd(x);
          if (c) x.timer = Math.min(c - 0.01, x.timer + d.v);
        }
        kinds.push('CHARGE');
        break;
      case 'CLEANSE':
        for (const k of ['burn', 'poison', 'bleed', 'shock'] as const) {
          const cut = d.pct ? Math.ceil((me[k] * d.v) / 100) : d.v;
          me[k] = Math.max(0, me[k] - cut);
        }
        kinds.push('CLEANSE');
        break;
      case 'FREEZE': {
        const cands = foe.items.filter((x) => x.eff.cooldown);
        for (let k = 0; k < Math.min(d.n, cands.length); k++) {
          const i = Math.floor(this.rng.next() * cands.length);
          const x = cands.splice(i, 1)[0];
          x.slowT = Math.max(x.slowT, d.sec);
        }
        kinds.push('SLOW');
        break;
      }
      case 'TICK':
        for (let k = 0; k < d.n; k++) {
          if (d.st === 'poison') this.poisonTick(si, false);
          else this.shockTick(si, false);
        }
        kinds.push(d.st === 'poison' ? 'POISON' : 'SHOCK');
        break;
      case 'BREAK':
        foe.shield = Math.round(foe.shield * (1 - d.pct / 100));
        kinds.push('DMG');
        break;
      case 'DEBUFF': {
        for (const x of this.targets(si, it, d.to))
          for (let k = 0; k < d.n; k++) {
            const st = STATS[Math.floor(this.rng.next() * STATS.length)];
            const v = st === 'shock' ? 1 : st === 'bleed' ? 1 : 2;
            this.addStat(si, x, st, v, !!d.perm);
            x.debuffs.add(st);
          }
        kinds.push('GROW');
        break;
      }
      case 'RESTART':
        if (depth > 2) return;
        for (let k = 0; k < d.n; k++) for (const x of me.items) for (const g of x.eff.fx) if (g.on === 'START') this.runFx(si, x, g, depth + 1);
        kinds.push('TRIGGER');
        break;
      case 'GOLD':
      case 'SELL':
      case 'XP':
      case 'INCOME':
      case 'POTION':
      case 'LEVEL':
      case 'GAIN':
        // hospodářské efekty v boji: zaznamenají se jako trvalý zisk
        if (d.k === 'GOLD') this.addPerm(si, it, 'gold', d.v);
        if (d.k === 'POTION') this.addPerm(si, it, 'potions', d.n);
        if (d.k === 'XP') this.addPerm(si, it, 'xp', d.v);
        if (d.k === 'SELL') this.addPerm(si, it, 'sell', d.v);
        if (d.k === 'INCOME') this.addPerm(si, it, 'income', d.v);
        if (d.k === 'LEVEL') this.addPerm(si, it, 'level', d.v);
        if (d.k === 'GAIN') this.addPerm(si, it, 'gain:' + d.id, d.n);
        kinds.push('GROW');
        if (d.k === 'GOLD' && depth < MAX_DEPTH) this.on(si, 'GOLD', it, depth + 1, { amount: d.v });
        break;
    }
    if (dealt > 0) {
      it.dealt += dealt;
      me.dealt += dealt;
      me.tot.DMG += dealt;
    }
    void info;
    if (kinds.length) this.events.push({ t: this.t, side: si, idx: it.eff.idx, itemId: it.eff.def.id, kinds, dmg: dealt, absorbed, crit: false, triggered: true, hook: true });
  }

  // ------------------------------------------------------------------ spuštění předmětu

  private fire(si: 0 | 1, it: LiveItem, depth: number, triggered: boolean): void {
    const me = this.sides[si];
    const foe = this.foe(si);
    if (me.hp <= 0 || foe.hp <= 0) return;
    const e = it.eff;
    const charges = e.charges !== null ? e.charges + it.bonus.charges : null;
    if (charges !== null && it.fires >= charges) return; // došly náboje
    // limit 10 spuštění za sekundu
    if (this.t - it.winStart >= 1) {
      it.winStart = this.t;
      it.winCount = 0;
    }
    if (it.winCount >= MAX_TRIGGERS_PER_SEC) return;
    it.winCount++;
    it.fires++;
    it.flash = 1;
    const kinds: FxKind[] = [];
    let dealtNow = 0;
    let absorbedNow = 0;
    let crit = false;
    const dmg = this.val(it, 'dmg');
    if (dmg > 0) {
      let amount = dmg;
      const critP = this.val(it, 'crit') / 100;
      if (critP > 0 && this.rng.next() < critP) {
        amount *= me.critMult;
        crit = true;
      }
      amount += foe.bleed * (e.flags.bleedTimes ?? 1);
      const [hp, ab] = this.hurt(foe, Math.round(amount));
      dealtNow += hp + ab;
      absorbedNow += ab;
      kinds.push('DMG');
      this.on((1 - si) as 0 | 1, 'HURT', it, depth + 1, {});
      this.checkExecute(si);
    }
    // Pozice dělostřelectva: projektily navíc
    for (let k = 0; k < e.projectiles; k++) {
      const [hp, ab] = this.hurt(foe, 10 + foe.bleed);
      dealtNow += hp + ab;
      absorbedNow += ab;
      if (!kinds.includes('DMG')) kinds.push('DMG');
    }
    const block = this.val(it, 'block');
    if (block > 0) {
      const c2 = me.shieldCrit && this.rng.next() < this.val(it, 'crit') / 100;
      this.gainShield(si, c2 ? block * 2 : block, it, depth + 1);
      kinds.push('SHIELD');
    }
    const heal = this.val(it, 'heal');
    if (heal > 0) {
      const c2 = me.healCrit && this.rng.next() < this.val(it, 'crit') / 100;
      this.heal(si, c2 ? heal * 2 : heal, it, depth + 1);
      kinds.push('HEAL');
    }
    const times = e.flags.applyTimes ?? 1;
    for (const st of STATS) {
      const v = this.val(it, st);
      if (v > 0) {
        for (let k = 0; k < times; k++) this.applyStatus(si, it, st, v, depth + 1);
        kinds.push(st.toUpperCase() as FxKind);
      }
    }
    // upíří léčení: 50 % poškození, tolikrát, kolik má předmět
    let ls = e.lifesteal > 0 ? e.lifesteal * (e.flags.lsTimes ?? 1) : 0;
    if (ls && crit) ls += e.flags.critLs ?? 0;
    if (ls && dealtNow > 0) {
      for (let k = 0; k < ls; k++) {
        this.heal(si, Math.round(dealtNow * 0.5), it, depth + 1);
        this.on(si, 'LIFESTEAL', it, depth + 1, { amount: dealtNow * 0.5 });
      }
    }
    me.tot.DMG += dealtNow;
    it.dealt += dealtNow;
    me.dealt += dealtNow;
    if (si === 0) this.bestHit = Math.max(this.bestHit, dealtNow);
    this.events.push({ t: this.t, side: si, idx: e.idx, itemId: e.def.id, kinds, dmg: dealtNow, absorbed: absorbedNow, crit, triggered });
    this.on(si, 'FIRST', it, depth, {});
    this.on(si, 'FIRE', it, depth, {});
    this.on(si, 'EVERY', it, depth, {});
    if (crit) {
      this.on(si, 'CRIT', it, depth, { crit: true });
      this.on(si, 'ANY_CRIT', it, depth, { crit: true });
    }
    this.on(si, 'ALLY', it, depth, {});
  }

  // ------------------------------------------------------------------ stavy

  private burnTick(si: 0 | 1): void {
    const s = this.sides[si];
    if (s.burn <= 0) return;
    const amount = s.burn;
    const [hp, ab] = this.hurt(s, amount);
    const o = this.sides[(1 - si) as 0 | 1];
    o.dealt += hp + ab;
    o.tot.BURN += hp + ab;
    credit(s.burnBy, hp + ab);
    this.ticks.push({ t: this.t, side: si, kind: 'BURN', amount });
    s.burn = Math.max(0, s.burn - 1);
  }

  /** jed na straně si (způsobený soupeřem) */
  private poisonTick(by: 0 | 1, natural = true): void {
    const s = this.foe(by);
    if (s.poison <= 0) return;
    this.hurt(s, s.poison, true);
    const o = this.sides[by];
    o.dealt += s.poison;
    o.tot.POISON += s.poison;
    credit(s.poisonBy, s.poison);
    this.ticks.push({ t: this.t, side: (1 - by) as 0 | 1, kind: 'POISON', amount: s.poison });
    void natural;
    this.on(by, 'POISON_TICK', null, 1, {});
  }

  /** jedno spuštění šoku na soupeři strany by */
  private shockTick(by: 0 | 1, consume = true): void {
    const s = this.foe(by);
    if (s.shock <= 0) return;
    const o = this.sides[by];
    const amount = o.shockDmg;
    const [hp, ab] = this.hurt(s, amount);
    o.dealt += hp + ab;
    o.tot.SHOCK += hp + ab;
    credit(s.shockBy, hp + ab);
    this.ticks.push({ t: this.t, side: (1 - by) as 0 | 1, kind: 'SHOCK', amount });
    if (consume) s.shock = Math.max(0, s.shock - 1);
    this.on(by, 'SHOCK_TICK', null, 1, {});
  }

  step(): void {
    if (this.finished) return;
    const dt = COMBAT_DT;
    this.t += dt;
    for (const si of [0, 1] as const) {
      const s = this.sides[si];
      for (const it of s.items) {
        if (it.flash > 0) it.flash = Math.max(0, it.flash - dt * 4);
        const cd = this.cd(it);
        if (!cd) continue;
        if (it.slowT > 0) {
          it.slowT -= dt;
          continue; // zmrazený předmět stojí
        }
        let rate = 1;
        if (it.hasteT > 0) {
          rate *= 1.5;
          it.hasteT -= dt;
        }
        it.timer += dt * rate;
        if (it.timer >= cd) {
          it.timer -= cd;
          const n = 1 + Math.max(0, Math.round(this.val(it, 'multi')));
          for (let k = 0; k < n; k++) this.fire(si, it, 0, k > 0);
        }
      }
    }
    // hoření každých 0,5 s (rychleji s předměty, které ho zrychlují)
    for (const si of [0, 1] as const) {
      const s = this.sides[si];
      const by = this.foe(si);
      s.burnAcc += dt * (1 + by.burnFast / 100);
      while (s.burnAcc >= 0.5) {
        s.burnAcc -= 0.5;
        this.burnTick(si);
      }
    }
    // únava (náhlá smrt) tiká každých 0,5 s a rychle sílí
    if (this.t > OVERTIME_AT) {
      this.fatigueAcc += dt;
      while (this.fatigueAcc >= 0.5) {
        this.fatigueAcc -= 0.5;
        this.fatigueN++;
        for (const si of [0, 1] as const) {
          const s = this.sides[si];
          const od = Math.round(s.maxHp * 0.01 * Math.pow(1.25, this.fatigueN));
          this.hurt(s, od, true);
          this.ticks.push({ t: this.t, side: si, kind: 'OVERTIME', amount: od });
        }
      }
    }
    // jed, šok a regenerace každou sekundu
    this.statusTimer += dt;
    if (this.statusTimer >= 1) {
      this.statusTimer -= 1;
      for (const si of [0, 1] as const) {
        const s = this.sides[si];
        const by = (1 - si) as 0 | 1;
        this.poisonTick(by);
        for (let k = 0; k < this.sides[by].shockTimes; k++) this.shockTick(by);
        if (s.regen > 0 && s.hp > 0) {
          const before = s.hp;
          s.hp = Math.min(s.maxHp, s.hp + s.regen);
          s.tot.HEAL += s.hp - before;
          if (s.hp > before) this.ticks.push({ t: this.t, side: si, kind: 'REGEN', amount: Math.round(s.hp - before) });
        }
      }
      this.checkExecute(0);
      this.checkExecute(1);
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

/** Je předmět v souboji aktivní (má časovač)? */
export function isActive(itemId: string): boolean {
  return !!ITEM_MAP[itemId]?.st?.cd;
}
