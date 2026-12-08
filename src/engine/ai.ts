// AI soupeři: simulují celou výpravu podle stejných pravidel jako hráč (stejné zlato, obchod a úrovně)
import { AI_ARCHETYPES, type AIArchetype } from '../data/aiArchetypes';
import { ITEM_MAP, MIN_POOL, growsWithBattles } from '../data/items';
import { NATIONS, NATION_MAP } from '../data/nations';
import { CHOICE_MAP, PERK_MAP } from '../data/choices';
import type { GhostSnapshot, ItemDef, OwnedItem, RunState, SideSetup } from '../types/game';
import { Rng, hashString } from '../utils/rng';
import {
  XP_COST,
  beginDay,
  buyOffer,
  buyXp,
  chooseOption,
  createRun,
  firstFreeStash,
  hireCost,
  hireVillager,
  offerCost,
  payPlan,
  totalVillagers,
  openChest,
  playerSetup,
  START_LIVES,
  reroll,
  sellItem,
  unlockedSlots,
  wouldFuse,
  potionNeedsTarget,
  usePotion,
  buyWithVoucher,
} from './run';
import { fortPower } from './stats';

const RARITY_VAL: Record<string, number> = { BRONZE: 1, SILVER: 1.7, GOLD: 2.6, DIAMOND: 3.6 };
const STAR_VAL = [0, 1, 2.6, 6];

function isEconOnly(def: ItemDef): boolean {
  return !def.cooldown && def.passives.every((p) => p.k === 'DAY_GOLD' || p.k === 'DAY_XP' || p.k === 'GATHER' || p.k === 'VILLAGERS' || p.k === 'LUCK');
}

/** Kolik zlata si AI nechá do boje (předměty se štítem podle nevyužitého zlata) */
function goldReserve(state: RunState): number {
  const un = unlockedSlots(state);
  const per = state.slots.slice(0, un).reduce((a, s) => a + (s.item ? (ITEM_MAP[s.item.itemId].passives.find((p) => p.k === 'SHIELD_PER_GOLD')?.v ?? 0) : 0), 0);
  return per >= 3 ? Math.min(25, 4 + state.day * 2) : 0;
}

function itemValue(def: ItemDef, star: number, arche: AIArchetype): number {
  let pref = 0.6;
  for (const t of def.tags) pref = Math.max(pref, (arche.tags[t] ?? 0) * 0.6 + 0.6);
  return RARITY_VAL[def.rarity] * STAR_VAL[star] * pref;
}

function chooseBest(state: RunState): string {
  const pc = state.pendingChoice!;
  let best = pc.options[0];
  let bs = -1;
  for (const id of pc.options) {
    let s = 1;
    if (pc.kind === 'CHEST') {
      const def = ITEM_MAP[id];
      s = itemValueRaw(def) + [...state.slots.map((x) => x.item), ...state.stash].filter((x) => x?.itemId === id && x.star === 1).length * 2;
    } else if (pc.kind === 'PERK') {
      const p = PERK_MAP[id];
      s = (p.startGold ?? 0) * 0.4 + (p.maxHpFlat ?? 0) * 0.05 + (p.dmgFlat ?? 0) * 2 + (p.startShield ?? 0) * 0.1 + (p.freeItemRarity ? 3 : 0) + (p.critPct ?? 0) * 40 + (p.multiPct ?? 0) * 40 + (p.dailyMaxHp ?? 0) * 0.1 + (p.voucherEvery ? 5 : 0) + (p.grantSlots ? 4 : 0) + (p.luck ?? 0) * 0.2 + 1;
    } else {
      const c = CHOICE_MAP[id];
      for (const ef of c.effects) {
        if (ef.kind === 'GOLD') s += ef.amount * 0.5;
        if (ef.kind === 'XP') s += ef.amount * 0.5;
        if (ef.kind === 'FREE_ITEM') s += RARITY_VAL[ef.rarity === 'ANY' ? 'SILVER' : ef.rarity] * STAR_VAL[ef.star] * 2;
        if (ef.kind === 'UPGRADE_RANDOM') s += 5;
        if (ef.kind === 'MAXHP') s += ef.amount * 0.05;
        if (ef.kind === 'ADD_SLOT_TYPE') s += 3;
        if (ef.kind === 'LIFE') s += ef.amount * 1.5;
        if (ef.kind === 'RES') s += ef.amount * 0.15;
        if (ef.kind === 'VILLAGER') s += ef.amount * 2.5;
        if (ef.kind === 'POTION') s += ef.count * 2;
        if (ef.kind === 'RANDOM_SLOTS') s += ef.n * 2.5;
        if (ef.kind === 'BLESSING') s += 12;
        if (ef.kind === 'DAILY') s += (ef.xp ?? 0) * 1.5 + (ef.rerolls ?? 0) * 2 + (ef.gold ?? 0) * 3;
        if (ef.kind === 'BUFF') s += ef.one ? 5 : 7;
      }
    }
    if (s > bs) {
      bs = s;
      best = id;
    }
  }
  return best;
}

function itemValueRaw(def: ItemDef): number {
  return RARITY_VAL[def.rarity] * (def.cooldown ? 1.2 : 1);
}

function resolveChoices(state: RunState): RunState {
  let guard = 0;
  while (guard++ < 20) {
    if (state.pendingChoice) {
      state = chooseOption(state, chooseBest(state)).state;
      continue;
    }
    const ci = state.stash.findIndex((x) => x && ITEM_MAP[x.itemId].chest);
    if (ci < 0) break;
    const r = openChest(state, { area: 'stash', idx: ci });
    if (!r.ok) break;
    state = r.state;
  }
  return state;
}

/** Rozmístí nejlepší předměty do pevnosti a zbytek nechá v batohu; zlepšuje výměnami dvojic */
function arrange(state: RunState, arche: AIArchetype): RunState {
  const un = unlockedSlots(state);
  const all: OwnedItem[] = [];
  state.slots.forEach((s) => s.item && all.push(s.item));
  state.stash.forEach((s) => s && all.push(s));
  const combat = all.filter((i) => !isEconOnly(ITEM_MAP[i.itemId]));
  const econ = all.filter((i) => isEconOnly(ITEM_MAP[i.itemId]));
  combat.sort((a, b) => itemValue(ITEM_MAP[b.itemId], b.star, arche) - itemValue(ITEM_MAP[a.itemId], a.star, arche));
  const inFort = combat.slice(0, un);
  const rest = [...combat.slice(un), ...econ];
  const slots = state.slots.map((s, i) => ({ ...s, item: i < un ? (inFort[i] ?? null) : null }));
  const stash: (OwnedItem | null)[] = state.stash.map(() => null);
  rest.forEach((it, i) => {
    stash[i] = it;
  });
  let next: RunState = { ...state, slots, stash };
  const ctx = () => ({ slots: next.slots, unlocked: un, nationId: next.nationId, perks: next.perks, gold: next.gold });
  let best = fortPower(ctx());
  for (let pass = 0; pass < 2; pass++) {
    let improved = false;
    for (let a = 0; a < un; a++) {
      for (let b = a + 1; b < un; b++) {
        const s2 = next.slots.map((s) => ({ ...s }));
        const tmp = s2[a].item;
        s2[a].item = s2[b].item;
        s2[b].item = tmp;
        const trial = { ...next, slots: s2 };
        const p = fortPower({ slots: s2, unlocked: un, nationId: trial.nationId, perks: trial.perks, gold: trial.gold });
        if (p > best + 0.01) {
          best = p;
          next = trial;
          improved = true;
        }
      }
    }
    if (!improved) break;
  }
  // výměny pevnost ↔ batoh: předmět, který v boji nic nepřinese (např. štít ze zlata bez zlata), jde do batohu
  for (let pass = 0; pass < 2; pass++) {
    let improved = false;
    for (let a = 0; a < un; a++) {
      for (let b = 0; b < next.stash.length; b++) {
        const it = next.stash[b];
        if (!it || ITEM_MAP[it.itemId].chest || ITEM_MAP[it.itemId].potion || isEconOnly(ITEM_MAP[it.itemId])) continue;
        const s2 = next.slots.map((s) => ({ ...s }));
        const out = s2[a].item;
        s2[a].item = it;
        const p = fortPower({ slots: s2, unlocked: un, nationId: next.nationId, perks: next.perks, gold: next.gold });
        if (p > best + 0.01) {
          const st2 = [...next.stash];
          st2[b] = out;
          best = p;
          next = { ...next, slots: s2, stash: st2 };
          improved = true;
        }
      }
    }
    if (!improved) break;
  }
  return next;
}

/** AI použije lektvary z batohu – každý na předmět, kterému nejvíc pomůže */
function usePotions(state: RunState): RunState {
  for (let guard = 0; guard < 30; guard++) {
    const pi = state.stash.findIndex((x) => x && ITEM_MAP[x.itemId].potion && !['VOUCHER', 'MIRROR'].includes(ITEM_MAP[x.itemId].potion!.kind));
    if (pi < 0) break;
    const from = { area: 'stash' as const, idx: pi };
    const pd = ITEM_MAP[state.stash[pi]!.itemId];
    if (!potionNeedsTarget(pd)) {
      state = usePotion(state, from).state;
      continue;
    }
    const un = unlockedSlots(state);
    let bestS: RunState | null = null;
    let bp = -Infinity;
    for (let i = 0; i < un; i++) {
      if (!state.slots[i].item) continue;
      const r = usePotion(state, from, { area: 'fort', idx: i });
      if (!r.ok) continue;
      const p = fortPower({ slots: r.state.slots, unlocked: un, nationId: r.state.nationId, perks: r.state.perks, gold: r.state.gold });
      if (p > bp) {
        bp = p;
        bestS = r.state;
      }
    }
    if (bestS) state = bestS;
    else state = sellItem(state, from).state;
  }
  // směnka: vyměnit za nejcennější nabídku
  const vi = state.stash.findIndex((x) => x && ITEM_MAP[x.itemId].potion?.kind === 'VOUCHER');
  if (vi >= 0) {
    const o = [...state.shop].filter((x) => !x.sold && !ITEM_MAP[x.itemId].potion).sort((a, b) => b.price - a.price)[0];
    if (o) state = buyWithVoucher(state, o.uid).state;
  }
  return state;
}

/** Rozdělení osadníků podle stylu armády a zásob */
function manageVillage(state: RunState, arche: AIArchetype): RunState {
  // najímání osadníků v první polovině výpravy
  let g = 0;
  const cap = 6 + state.day * (1 + arche.econ);
  while (state.day <= 8 && state.villagers < cap && state.res.FOOD >= hireCost(state) && g++ < 3) state = hireVillager(state).state;
  const total = totalVillagers(state);
  const t = arche.tags;
  const wWood = 0.28 + (t.ARTILLERY ?? 0) * 0.1 + (t.NAVAL ?? 0) * 0.15;
  const wStone = 0.08 + (t.FORT ?? 0) * 0.25;
  const wGold = 0.22 + (t.CAVALRY ?? 0) * 0.1 + (t.ARTILLERY ?? 0) * 0.08;
  const sum = 1 + wWood + wStone + wGold - 0.6;
  const work = {
    WOOD: Math.round((total * wWood) / sum),
    STONE: Math.round((total * wStone) / sum),
    GOLD: Math.round((total * wGold) / sum),
  };
  return { ...state, work };
}

function shopTurn(state: RunState, arche: AIArchetype, rng: Rng): RunState {
  state = resolveChoices(state);
  state = manageVillage(state, arche);
  const want = Math.min(10, 1 + Math.floor(state.day * (0.5 + arche.tempo * 0.35)));
  let g = 0;
  while (state.level < want && state.gold >= XP_COST + 2 && g++ < 6) {
    state = buyXp(state).state;
    state = resolveChoices(state);
  }
  let rerolls = 0;
  for (let iter = 0; iter < 14; iter++) {
    let bestUid: string | null = null;
    let bestScore = 0;
    const attackers = [...state.slots.map((x) => x.item), ...state.stash].filter((x) => x && ITEM_MAP[x.itemId].actions.some((a) => a.k === 'DMG' || a.k === 'BURN' || a.k === 'POISON')).length;
    for (const o of state.shop) {
      if (o.sold || !payPlan(state, offerCost(o))) continue;
      if (state.gold - (offerCost(o).GOLD ?? 0) < goldReserve(state)) continue;
      const def = ITEM_MAP[o.itemId];
      if (def.potion) continue;
      if (isEconOnly(def) && (state.day > 8 || state.slots.filter((x) => x.item).length < Math.min(unlockedSlots(state), 2 + state.day * 2) || rng.next() > arche.econ || [...state.slots.map((x) => x.item), ...state.stash].filter((x) => x && isEconOnly(ITEM_MAP[x.itemId])).length >= 4)) continue;
      let s = itemValue(def, 1, arche) / Math.max(1, o.price * 0.25);
      // bez útočníků se nevyhrává: podpůrné předměty až když je čím útočit
      const hurts = (d: ItemDef) => d.actions.some((a) => a.k === 'DMG' || a.k === 'BURN' || a.k === 'POISON');
      if (!hurts(def) && attackers < 3 + state.day / 2) s *= 0.45;
      const copies = [...state.slots.map((x) => x.item), ...state.stash].filter((x) => x?.itemId === def.id && x.star === 1).length;
      s += copies * 1.2;
      if (firstFreeStash(state) < 0 && !wouldFuse(state, def.id)) continue;
      if (s > bestScore) {
        bestScore = s;
        bestUid = o.uid;
      }
    }
    if (bestUid && bestScore > 0.5) {
      state = buyOffer(state, bestUid).state;
      continue;
    }
    if (state.gold >= 4 && rerolls < 3) {
      state = reroll(state).state;
      rerolls++;
      continue;
    }
    break;
  }
  state = resolveChoices(state);
  state = arrange(state, arche);
  state = usePotions(state);
  state = arrange(state, arche);
  // uvolnit batoh: prodat nejslabší přebytečné předměty
  let free = state.stash.filter((x) => !x).length;
  while (free < 2) {
    let worst = -1;
    let wv = Infinity;
    state.stash.forEach((it, i) => {
      if (!it) return;
      const v = isEconOnly(ITEM_MAP[it.itemId]) ? 50 : itemValue(ITEM_MAP[it.itemId], it.star, arche);
      if (v < wv) {
        wv = v;
        worst = i;
      }
    });
    if (worst < 0) break;
    state = sellItem(state, { area: 'stash', idx: worst }).state;
    free++;
  }
  return state;
}

/** AI si vybere 8 národů, jejichž sady se hodí k jejímu stylu */
export function aiPool(rng: Rng, arche: AIArchetype, nationId: string): string[] {
  const scored = NATIONS.filter((n) => n.id !== nationId).map((n) => ({ id: n.id, s: n.favoredTags.reduce((a, t) => a + (arche.tags[t] ?? 0), 0) + rng.next() * 3 }));
  scored.sort((a, b) => b.s - a.s);
  return [nationId, ...scored.slice(0, MIN_POOL - 1).map((x) => x.id)];
}

export function simulateAI(seed: number, arche: AIArchetype, nationId: string, targetDay: number): RunState {
  const rng = new Rng(seed ^ 0xa11ce);
  let state = createRun(nationId, seed, aiPool(new Rng(seed ^ 0x9001), arche, nationId));
  for (let d = 1; d <= targetDay; d++) {
    state = shopTurn(state, arche, rng);
    if (d < targetDay) {
      state = { ...state, slots: state.slots.map((sl) => (sl.item && growsWithBattles(ITEM_MAP[sl.item.itemId]) ? { ...sl, item: { ...sl.item, vet: (sl.item.vet ?? 0) + 1 } } : sl)) };
      state = beginDay(state);
    }
  }
  return state;
}

function pickArche(rng: Rng): AIArchetype {
  return rng.pick(AI_ARCHETYPES);
}

export function isBossFight(run: RunState): boolean {
  return run.endless && (run.wins + 1) % 5 === 0;
}

const NICKS = [
  'Jarda_z_Brna', 'Husar77', 'Admirál_Nelson', 'Kapitán_Vrána', 'Mušketýr', 'Baron_Prášil', 'Fortík', 'Lady_Hamilton', 'Kanonýr_Pepa', 'Tereza_K',
  'Vojta88', 'Grenadier', 'Old_Fritz', 'Samurajka', 'Kozák_Míša', 'Dragoun', 'Hrabě_Monte', 'Pirátka_Anna', 'Lukáš_V', 'Velitel_Ondra',
  'MarekCZ', 'Zuzka_Pevnost', 'Tomáš_TT', 'Sultán_Sulejman', 'Petr_Veliký', 'Kubík', 'Bára_Bašta', 'Strategik', 'Hejtman', 'Nováček_Jirka',
];

/** Bilance soupeře – hráči se párují s podobnou bilancí ve stejném dni */
function opponentRecord(rng: Rng, run: RunState): { wins: number; lives: number } {
  const played = run.day - 1;
  const wins = Math.max(0, Math.min(played, run.wins + rng.int(-1, 1)));
  let lives = START_LIVES;
  for (let d = 1; d <= played - wins; d++) lives -= d <= 3 ? 1 : d <= 7 ? 2 : 3;
  return { wins, lives: Math.max(1, lives) };
}

/**
 * Soupeř je jiný hráč, který hraje stejnou hru a je ve stejném dni:
 * pevnost postavená podle stejných pravidel (bez jakýchkoli zvýhodnění),
 * nebo uložená sestava některé z vašich dřívějších výprav.
 */
export function generateOpponent(run: RunState, ghosts: GhostSnapshot[]): SideSetup {
  const seed = (hashString(`${run.daily ?? run.runId}_${run.day}_${run.history.length}`) ^ run.seed) >>> 0;
  const rng = new Rng(seed);
  const champion = isBossFight(run);
  // denní výzva je pro všechny stejná – bez duchů
  const pool = run.daily ? [] : ghosts.filter((g) => g.day === run.day && !g.id.startsWith(run.runId));
  if (!champion && pool.length && rng.chance(0.4)) {
    const g = rng.pick(pool);
    return {
      name: `Vaše výprava (${NATION_MAP[g.nationId]?.name ?? ''})`,
      nationId: g.nationId,
      level: g.level,
      maxHp: g.maxHp,
      slots: g.slots.map((s) => ({ ...s, item: s.item ? { ...s.item } : null })),
      unlocked: g.unlocked,
      perks: [...g.perks],
      gold: g.gold,
      isGhost: true,
      isBoss: false,
      player: { nick: 'Vaše dřívější výprava', wins: g.wins, lives: START_LIVES, day: g.day },
    };
  }
  // šampion v nekonečném tažení = nejsilnější ze tří hráčů ve stejném dni (bez zvýhodnění)
  const tries = champion ? 3 : 1;
  let best: { setup: SideSetup; power: number } | null = null;
  for (let i = 0; i < tries; i++) {
    const arche = pickArche(rng);
    const nationId = rng.chance(0.55) ? rng.pick(arche.nations) : rng.pick(NATIONS).id;
    const sim = simulateAI((seed + i * 7919) >>> 0, arche, nationId, run.day);
    const setup = playerSetup(sim);
    const power = fortPower(fortContextOf(setup)) + setup.maxHp * 0.02;
    if (!best || power > best.power) best = { setup, power };
  }
  const setup = best!.setup;
  const rec = opponentRecord(rng, run);
  const nick = rng.pick(NICKS);
  setup.player = { nick, wins: champion ? Math.max(rec.wins, run.wins) : rec.wins, lives: rec.lives, day: run.day };
  setup.name = champion ? `Šampion ${nick}` : nick;
  setup.isBoss = champion;
  return setup;
}

function fortContextOf(s: SideSetup) {
  return { slots: s.slots, unlocked: s.unlocked, nationId: s.nationId, perks: s.perks, gold: s.gold };
}

export function snapshotGhost(run: RunState): GhostSnapshot {
  const s = playerSetup(run);
  return {
    id: `${run.runId}_d${run.day}`,
    day: run.day,
    wins: run.wins,
    nationId: run.nationId,
    level: run.level,
    maxHp: s.maxHp,
    slots: s.slots,
    unlocked: s.unlocked,
    perks: s.perks,
    gold: s.gold,
    label: `${NATION_MAP[run.nationId]?.name ?? 'Říše'}, den ${run.day}`,
    savedAt: Date.now(),
  };
}
