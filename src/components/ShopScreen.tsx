import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ITEM_MAP, ITEM_NATION, NEUTRAL_SETS, RARITY_COLOR, RARITY_LABEL, SLOT_INFO, TAG_LABEL } from '../data/items';
import { NATION_MAP } from '../data/nations';
import { CHOICE_MAP, ENCOUNTER_DAYS, PERK_MAP } from '../data/choices';
import { DAILY_MODS, RANKS } from '../data/modes';
import {
  REROLL_COST,
  WIN_GOAL,
  XP_COST,
  XP_GAIN,
  ageName,
  buyOffer,
  buyWithVoucher,
  mirrorIdx,
  mirrorOffer,
  voucherIdx,
  buyXp,
  computeIncome,
  fortContext,
  getAt,
  gatherYield,
  goldOnlyPrice,
  hireCost,
  hireVillager,
  offerCost,
  payPlan,
  setWork,
  totalVillagers,
  workForce,
  RES_ART,
  RES_LABEL,
  TRADE_BUY,
  TRADE_LOT,
  TRADE_SELL,
  tradeRes,
  levelUp,
  levelUpCost,
  nextLevelPreview,
  openChest,
  maxHpOf,
  moveItem,
  placeInStash,
  sortStash,
  firstFreeStash,
  reroll,
  sellItem,
  sellValue,
  toggleFreeze,
  freezeShop,
  shopFrozen,
  unlockedSlots,
  wouldFuse,
  xpToNext,
  ownedCopies,
  potionNeedsTarget,
  usePotion,
  luckBreakdown,
  isEncounterDay,
  RARITY_ODDS,
  LUCKY_INFO,
  LUCK_CAP,
  type ActionResult,
  type Loc,
} from '../engine/run';
import { FORT_COLS, FORT_ROWS, computeItem, fortPower, slotsForLevel, unityCounts, unityPct } from '../engine/stats';
import { sound } from '../engine/soundEngine';
import type { Cost, OwnedItem, Resource, RunState, SlotType } from '../types/game';
import { Art, ItemDetail, ItemTile, Modal, SlotBadge, Stars, UiIcon } from './ui';
import { HelpContent } from './HelpContent';
import { SCENE } from './scenery';
import { ItemCodex } from './ItemCodex';
import { uiZoom, viewSize } from '../utils/zoom';

interface Props {
  run: RunState;
  onOpenSettings: () => void;
  onRunChange: (r: RunState) => void;
  onStartBattle: () => void;
  onAbandon: () => void;
}

type Sel = { kind: 'offer'; uid: string } | { kind: 'owned'; loc: Loc } | null;

interface Toast {
  id: number;
  text: string;
  kind: 'ok' | 'err' | 'gold';
}

interface DragState {
  src: { kind: 'offer'; uid: string } | { kind: 'owned'; loc: Loc };
  itemId: string;
  star: number;
  x: number;
  y: number;
  sx: number;
  sy: number;
  active: boolean;
}

const FLOOR_NAMES = ['Přízemí', 'Hradby', 'Ochoz', 'Věž'];

function locKey(l: Loc): string {
  return `${l.area}:${l.idx}`;
}

function parseDrop(el: Element | null): Loc | 'sell' | 'floor' | null {
  const t = el?.closest('[data-drop]') as HTMLElement | null;
  if (!t) return null;
  const v = t.dataset.drop!;
  if (v === 'sell' || v === 'floor') return v;
  const [area, idx] = v.split(':');
  return { area: area as Loc['area'], idx: +idx };
}

export default function ShopScreen({ run, onOpenSettings, onRunChange, onStartBattle, onAbandon }: Props) {
  const [sel, setSel] = useState<Sel>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [showHelp, setShowHelp] = useState(false);
  const [showCodex, setShowCodex] = useState(false);
  const [confirmFight, setConfirmFight] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [slotInfo, setSlotInfo] = useState<SlotType | 'ALL' | null>(null);
  const [unityInfo, setUnityInfo] = useState(false);
  const toastId = useRef(0);
  const dragRef = useRef<DragState | null>(null);
  const runRef = useRef(run);
  runRef.current = run;
  const nation = NATION_MAP[run.nationId];
  const unlocked = unlockedSlots(run);
  const ctx = fortContext(run);
  const maxHp = maxHpOf(run);
  const income = computeIncome(run);
  const xp = xpToNext(run);
  const lvlPrev = nextLevelPreview(run);
  const lvlCost = levelUpCost(run);
  const [vw, setVw] = useState(() => viewSize().w);
  const [vh, setVh] = useState(() => viewSize().h);
  useEffect(() => {
    const on = () => {
      setVw(viewSize().w);
      setVh(viewSize().h);
    };
    window.addEventListener('resize', on);
    window.addEventListener('orientationchange', on);
    return () => {
      window.removeEventListener('resize', on);
      window.removeEventListener('orientationchange', on);
    };
  }, []);
  const land = vw > vh;
  // rozložení jako Oaken Tower: věž vlevo přes celou výšku, obchod (police) vpravo nahoře,
  // dole panel se zlatem/úrovní a dlouhá police inventáře
  const slotPxL = Math.max(40, Math.min(140, Math.floor((vh - 46 - 116) / 4), Math.floor((vw * 0.36 - 62) / 3)));
  const stripW = 34;
  const shopAreaW = vw - (slotPxL * 3 + 64) - stripW - (vh < 520 ? 24 : 48);
  const stashPxL = Math.max(36, Math.min(64, Math.round(slotPxL * 0.55)));
  /** nízké obrazovky (telefon na šířku): zboží v jedné řadě, inventář v jedné řadě */
  const shortL = land && vh < 520;
  const bottomH = shortL ? stashPxL + 34 : stashPxL * 2 + 46;
  const shopAreaH = vh - 46 - bottomH - 20;
  /** detail předmětu přímo vedle polic (jinak vysouvací panel) */
  const wide = false;
  const detailW = wide ? Math.min(300, Math.round(shopAreaW * 0.38)) : 0;
  const wide16 = false;
  const marketW = land ? shopAreaW - detailW : Math.round(Math.max(220, Math.min(360, vw * 0.3)));
  const offerPx = shortL
    ? Math.max(34, Math.min(80, Math.floor((marketW - 30) / 7) - 8, shopAreaH - 140))
    : land
    ? Math.max(36, Math.min(124, Math.floor((marketW - 40) / 4) - 26, Math.floor((shopAreaH - 150) / 2) - 48))
    : Math.max(44, Math.min(66, Math.floor((Math.min(vw, 640) - 20) / 7) - 6));

  const toast = useCallback((text: string, kind: Toast['kind'] = 'ok') => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-2), { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600);
  }, []);

  const apply = useCallback(
    (res: ActionResult, keepSel = false) => {
      if (res.sound) sound.play(res.sound);
      if (res.message) toast(res.message, res.ok ? (res.fusedStar ? 'gold' : 'ok') : 'err');
      if (res.ok) {
        onRunChange(res.state);
        if (!keepSel) setSel(null);
      }
      return res.ok;
    },
    [onRunChange, toast],
  );

  // ---------------- akce ----------------
  const doBuy = (uid: string, target?: Loc) => apply(buyOffer(runRef.current, uid, target));
  const doMove = (from: Loc, to: Loc) => apply(moveItem(runRef.current, from, to));
  const doSell = (loc: Loc) => apply(sellItem(runRef.current, loc));

  const onSlotTap = (loc: Loc) => {
    sound.unlock();
    const r = runRef.current;
    if (loc.area === 'fort' && loc.idx >= unlockedSlots(r)) {
      toast(`Tato pozice se odemkne na úrovni ${lockLevel(loc.idx)}.`, 'err');
      return;
    }
    const here = getAt(r, loc);
    // klepnutí jen zobrazí informace – přesouvá se výhradně tažením
    if (sel?.kind === 'owned' && sel.loc.area === loc.area && sel.loc.idx === loc.idx) {
      setSel(null);
      return;
    }
    if (here) {
      sound.play('click');
      setSel({ kind: 'owned', loc });
      setSheet(true);
    } else {
      setSel(null);
      const st = loc.area === 'fort' ? r.slots[loc.idx]?.type : undefined;
      if (st && st !== 'NORMAL') setSlotInfo(st);
    }
  };

  const lockLevel = (idx: number) => {
    for (let l = 1; l <= 10; l++) if (slotsForLevel(l, run.nationId) > idx) return l;
    return 10;
  };

  // ---------------- tažení ----------------
  const startPointer = (e: React.PointerEvent, src: DragState['src'], itemId: string, star: number) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    sound.unlock();
    const d: DragState = { src, itemId, star, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, active: false };
    dragRef.current = d;
    setDrag(d);
    const move = (ev: PointerEvent) => {
      const cur = dragRef.current;
      if (!cur) return;
      const moved = Math.hypot(ev.clientX - cur.sx, ev.clientY - cur.sy) > 8;
      const next = { ...cur, x: ev.clientX, y: ev.clientY, active: cur.active || moved };
      dragRef.current = next;
      setDrag(next);
      if (next.active) {
        // automatické posouvání batohu / tržiště, když táhnete k jejich okraji
        let sc = document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null;
        while (sc && !(sc.scrollHeight > sc.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
        if (sc) {
          const r = sc.getBoundingClientRect();
          if (ev.clientY < r.top + 36) sc.scrollTop -= 14;
          else if (ev.clientY > r.bottom - 36) sc.scrollTop += 14;
        }
        const tgt = parseDrop(document.elementFromPoint(ev.clientX, ev.clientY));
        setHover(tgt === null ? null : tgt === 'sell' || tgt === 'floor' ? tgt : locKey(tgt));
      }
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      const cur = dragRef.current;
      dragRef.current = null;
      setDrag(null);
      setHover(null);
      if (!cur) return;
      if (!cur.active) {
        // klepnutí
        if (cur.src.kind === 'offer') {
          sound.play('click');
          setSel({ kind: 'offer', uid: cur.src.uid });
          setSheet(true);
        } else onSlotTap(cur.src.loc);
        return;
      }
      let tgt = parseDrop(document.elementFromPoint(ev.clientX, ev.clientY));
      if (!tgt) return;
      // inventář je volná plocha: předmět (kromě lektvaru na předmět) se položí přesně tam, kam ho pustíte
      if (tgt !== 'sell' && tgt !== 'floor' && tgt.area === 'stash') {
        const r0 = runRef.current;
        const srcDef = ITEM_MAP[cur.itemId];
        const here = getAt(r0, tgt);
        if (!(srcDef?.potion && here && !ITEM_MAP[here.itemId].potion)) tgt = 'floor';
      }
      if (tgt === 'floor') {
        dropOnFloor(cur.src, ev.clientX, ev.clientY);
        return;
      }
      if (cur.src.kind === 'offer') {
        if (tgt === 'sell') return;
        doBuy(cur.src.uid, tgt);
      } else {
        if (tgt === 'sell') doSell(cur.src.loc);
        else doMove(cur.src.loc, tgt);
      }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  /** pozice na podlaze inventáře ze souřadnic ukazatele */
  const floorPos = (x: number, y: number): [number, number] => {
    const el = stashRef.current;
    if (!el) return [0, 0];
    const r = el.getBoundingClientRect();
    const px = stashPx;
    return [(x - r.left - px / 2) / Math.max(1, r.width - px), (y - r.top + el.scrollTop - px / 2) / Math.max(1, el.clientHeight - px)];
  };
  const dropOnFloor = (src: DragState['src'], x: number, y: number) => {
    const r0 = runRef.current;
    const pos = floorPos(x, y);
    if (src.kind === 'owned' && src.loc.area === 'stash') {
      sound.play('drop');
      onRunChange(placeInStash(r0, src.loc.idx, pos));
      return;
    }
    const fs = firstFreeStash(r0);
    const movingUid = src.kind === 'owned' ? getAt(r0, src.loc)?.uid : undefined;
    const res = src.kind === 'offer' ? buyOffer(r0, src.uid, { area: 'stash', idx: fs }) : moveItem(r0, src.loc, { area: 'stash', idx: fs });
    const landed = res.ok ? res.state.stash[fs] : null;
    if (landed && (src.kind === 'offer' || landed.uid === movingUid)) res.state = placeInStash(res.state, fs, pos);
    apply(res);
  };

  // ---------------- odvozené hodnoty ----------------
  const power = useMemo(() => Math.round(fortPower(ctx)), [run]);
  const selOffer = sel?.kind === 'offer' ? run.shop.find((o) => o.uid === sel.uid) : undefined;
  // náhled: o kolik se změní síla pevnosti, když vybraný předmět dáte na danou pozici
  const previewSrc = drag?.active ? drag.src : sel;
  const preview = useMemo(() => {
    const out = new Map<number, number>();
    if (!previewSrc) return out;
    const ctx = fortContext(run);
    const base = fortPower(ctx);
    let moving: OwnedItem | null = null;
    let fromFort = -1;
    if (previewSrc.kind === 'offer') {
      const o = run.shop.find((x) => x.uid === previewSrc.uid);
      if (!o || o.sold) return out;
      moving = { uid: 'preview', itemId: o.itemId, star: 1, sellBonus: 0 };
    } else {
      moving = getAt(run, previewSrc.loc);
      if (previewSrc.loc.area === 'fort') fromFort = previewSrc.loc.idx;
    }
    if (!moving || ITEM_MAP[moving.itemId].chest) return out;
    for (let i = 0; i < ctx.unlocked; i++) {
      if (i === fromFort) continue;
      const here = run.slots[i].item;
      if (previewSrc.kind === 'offer' && here) continue;
      const slots = run.slots.map((sl) => ({ ...sl }));
      slots[i] = { ...slots[i], item: moving };
      if (fromFort >= 0) slots[fromFort] = { ...slots[fromFort], item: here };
      out.set(i, Math.round(fortPower({ ...ctx, slots }) - base));
    }
    if ([...out.values()].every((v) => v === 0)) out.clear();
    return out;
  }, [run, previewSrc]);
  const selOwned = sel?.kind === 'owned' ? getAt(run, sel.loc) : null;
  const selEff = sel?.kind === 'owned' && sel.loc.area === 'fort' ? computeItem(ctx, sel.loc.idx) : null;
  const startShield = useMemo(() => {
    let s = 0;
    for (let i = 0; i < unlocked; i++) s += computeItem(ctx, i)?.startShield ?? 0;
    return s;
  }, [run]);

  // tablety 4:3 / 16:10 – pevnost přes celou šířku, osada a batoh pod ní
  // věž 3 × 4: velikost políčka podle výšky obrazovky (vše bez posouvání stránky)
  const slotPx = land
    ? slotPxL
    : Math.max(56, Math.min(96, Math.floor((Math.min(vw, 420) - 64) / 3)));
  const fortW = slotPx * 3 + 64;
  // na šířku: tržiště a osada jako záložky nad policemi
  const [shopTab, setShopTab] = useState<'shop' | 'village'>('shop');
  const midRef = useRef<HTMLDivElement>(null);
  // inventář: volná plocha (jako v Oaken Tower)
  const stashRef = useRef<HTMLDivElement>(null);
  const [floor, setFloor] = useState({ w: 300, h: 120 });
  useEffect(() => {
    const el = stashRef.current;
    if (!el) return;
    const on = () => setFloor({ w: el.clientWidth, h: el.clientHeight });
    const ro = new ResizeObserver(on);
    ro.observe(el);
    on();
    return () => ro.disconnect();
  }, [land, shopTab]);
  const stashPx = land ? stashPxL : Math.max(48, Math.min(64, Math.floor((Math.min(vw, 420) - 40) / 6)));
  // předměty bez vlastní pozice se srovnají do mřížky podle pořadí v inventáři
  const floorCols = Math.max(3, Math.floor((floor.w - 4) / (stashPx + 4)));
  const lastStash = run.stash.reduce((a, x, i) => (x ? i : a), -1);
  const floorInnerH = Math.max(floor.h, Math.ceil((lastStash + 1) / floorCols) * (stashPx + 4) + 4);

  const renderSlot = (loc: Loc, px: number = slotPx) => {
    const tileSize = `${px}px`;
    const tilePx = px - 6;
    const isFort = loc.area === 'fort';
    const locked = isFort && loc.idx >= unlocked;
    const slot = isFort ? run.slots[loc.idx] : null;
    const item = getAt(run, loc);
    const key = locKey(loc);
    const isSel = sel?.kind === 'owned' && locKey(sel.loc) === key;
    const isHover = hover === key;
    const dragging = drag?.active && drag.src.kind === 'owned' && locKey(drag.src.loc) === key;
    const canTarget = !!sel && !locked && !isSel && (sel.kind === 'owned' || !item);
    const special = slot && slot.type !== 'NORMAL';
    return (
      <div
        key={key}
        data-drop={locked ? undefined : key}
        className="relative flex items-center justify-center rounded-lg"
        style={{
          width: tileSize,
          height: tileSize,
          background: locked
            ? 'repeating-linear-gradient(135deg,#3a3430 0 6px,#2f2a27 6px 12px)'
            : special
              ? `radial-gradient(circle, ${SLOT_INFO[slot!.type].color}55, rgba(28,25,23,0.55))`
              : isFort
                ? 'rgba(28,25,23,0.45)'
                : 'rgba(60,40,20,0.35)',
          border: `2px ${item || locked ? 'solid' : 'dashed'} ${isHover ? '#fde68a' : canTarget ? 'rgba(134,239,172,0.9)' : special ? SLOT_INFO[slot!.type].color : 'rgba(255,240,210,0.25)'}`,
          boxShadow: isHover ? '0 0 0 3px rgba(253,230,138,0.6)' : undefined,
          // na dotykových zařízeních tah prstem po předmětu nesmí posouvat stránku
          touchAction: item ? 'none' : undefined,
          WebkitTouchCallout: 'none',
        }}
        onPointerDown={(e) => {
          if (locked) {
            onSlotTap(loc);
            return;
          }
          if (item) startPointer(e, { kind: 'owned', loc }, item.itemId, item.star);
        }}
        onClick={() => {
          if (!item && !locked) onSlotTap(loc);
        }}
      >
        {isFort && !locked && !!preview.get(loc.idx) && (
          <span
            className="pointer-events-none absolute bottom-0.5 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded px-1 text-[10px] font-bold leading-4"
            style={{ background: preview.get(loc.idx)! > 0 ? 'rgba(21,128,61,0.92)' : preview.get(loc.idx)! < 0 ? 'rgba(153,27,27,0.92)' : 'rgba(41,37,36,0.85)', color: '#fef3c7', border: '1px solid #0c0a09' }}
          >
            {preview.get(loc.idx)! > 0 ? '+' : ''}
            {preview.get(loc.idx)} síly
          </span>
        )}
        {special && (
          <button
            className="absolute -right-1.5 -top-1.5 z-20 h-6 w-6"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setSlotInfo(slot!.type);
            }}
            aria-label={`Bonus pozice: ${SLOT_INFO[slot!.type].name}`}
          >
            <SlotBadge type={slot!.type} size={16} />
          </button>
        )}
        {locked ? (
          <div className="flex flex-col items-center text-[9px] font-bold text-stone-400">
            <Art k="lock" size={22} />
            Úr. {lockLevel(loc.idx)}
          </div>
        ) : item ? (
          <div style={{ opacity: dragging ? 0.3 : 1 }}>
            <ItemTile item={item} size={tilePx} selected={isSel} />
          </div>
        ) : special ? (
          <span className="px-1 text-center text-[9px] font-bold leading-tight text-amber-100/80">{SLOT_INFO[slot!.type].name}</span>
        ) : null}
      </div>
    );
  };

  // ---------------- panel detailu ----------------
  const detail = (
    <div className="space-y-2">
      {selOffer && (
        <ItemDetail
          compact
          def={ITEM_MAP[selOffer.itemId]}
          star={1}
          owned={ownedCopies(run, selOffer.itemId, 1)}
          footer={
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                className="btn-gold flex-1"
                disabled={selOffer.sold || !payPlan(run, offerCost(selOffer))}
                onClick={() => {
                  doBuy(selOffer.uid);
                  setSheet(false);
                }}
              >
                Koupit <CostView cost={offerCost(selOffer)} /> {wouldFuse(run, selOffer.itemId) ? '(sloučí se!)' : ''}
              </button>
              {mirrorIdx(run) >= 0 && !selOffer.sold && !ITEM_MAP[selOffer.itemId].potion && (
                <button className="btn-stone" onClick={() => apply(mirrorOffer(runRef.current, selOffer.uid))}>
                  <Art k="mirror_drops" size={16} /> Zkopírovat
                </button>
              )}
              {voucherIdx(run) >= 0 && !selOffer.sold && ITEM_MAP[selOffer.itemId].potion?.kind !== 'VOUCHER' && (
                <button
                  className="btn-stone"
                  onClick={() => {
                    apply(buyWithVoucher(runRef.current, selOffer.uid));
                    setSheet(false);
                  }}
                >
                  <Art k="voucher" size={16} /> Za směnku
                </button>
              )}
              <button className="btn-stone" onClick={() => onRunChange(toggleFreeze(run, selOffer.uid))}>
                <UiIcon name={selOffer.frozen ? 'unlock' : 'lock'} size={16} /> {selOffer.frozen ? 'Odemknout' : 'Zamknout'}
              </button>
              <PlanNote run={run} cost={offerCost(selOffer)} />
            </div>
          }
        />
      )}
      {selOwned && sel?.kind === 'owned' && (
        <ItemDetail
          compact
          def={ITEM_MAP[selOwned.itemId]}
          star={selOwned.star}
          eff={selEff}
          owned={ITEM_MAP[selOwned.itemId].chest || ITEM_MAP[selOwned.itemId].potion ? undefined : ownedCopies(run, selOwned.itemId, selOwned.star)}
          item={selOwned}
          footer={
            <div className="mt-3 flex flex-wrap gap-2">
              {ITEM_MAP[selOwned.itemId].potion && potionNeedsTarget(ITEM_MAP[selOwned.itemId]) && (
                <div className="w-full rounded-md bg-sky-100 px-2 py-1 text-xs font-bold text-sky-950" style={{ border: '1.5px solid #0c4a6e' }}>
                  Přetáhněte lektvar na předmět v pevnosti nebo batohu.
                </div>
              )}
              {ITEM_MAP[selOwned.itemId].potion && !potionNeedsTarget(ITEM_MAP[selOwned.itemId]) && (
                <button
                  className="btn-gold w-full text-base"
                  onClick={() => {
                    apply(usePotion(run, sel.loc));
                    setSheet(false);
                  }}
                >
                  <Art k={ITEM_MAP[selOwned.itemId].art} size={18} /> Použít
                </button>
              )}
              {ITEM_MAP[selOwned.itemId].chest && (
                <button
                  className="btn-gold w-full text-base"
                  onClick={() => {
                    apply(openChest(run, sel.loc));
                    setSheet(false);
                  }}
                >
                  <Art k="chest" size={18} /> Otevřít truhlu
                </button>
              )}
              <button
                className="btn-red flex-1"
                onClick={() => {
                  doSell(sel.loc);
                  setSheet(false);
                }}
              >
                <UiIcon name="trash" size={16} /> Prodat za {sellValue(selOwned)}
              </button>
            </div>
          }
        />
      )}
      {!sel && (
        <div className="space-y-2 text-sm text-stone-800">
          <div className="title-font text-lg font-bold text-stone-900">Přehled pevnosti</div>
          <div className="grid grid-cols-2 gap-1.5">
            <Stat icon="heart" label="Max. životy" value={maxHp} />
            <Stat icon="dmg" label="Síla pevnosti" value={power} />
            <Stat icon="shield" label="Štít na začátku" value={startShield} />
            <Stat icon="gold" label="Zlato zítra" value={`+${income.total}`} />
          </div>
          {lvlPrev && (
            <div className="rounded-md bg-sky-900/10 px-2 py-1.5 text-xs" style={{ border: '1.5px solid rgba(30,64,175,0.35)' }}>
              <div className="flex items-center gap-1 font-bold text-stone-900">
                <Art k="xp" size={16} /> Úroveň {run.level + 1} přinese:
              </div>
              <div>
                +{lvlPrev.hp} max. životů · +{lvlPrev.income} zl. denně{lvlPrev.slot ? ' · +1 místo v pevnosti' : ''} · {RARITY_LABEL[lvlPrev.chest].replace(/ý$/, 'á').toLowerCase()} truhla
                {lvlPrev.shipment ? ' · zásilka z metropole' : ''}
              </div>
            </div>
          )}
          <div className="rounded-md bg-stone-900/10 px-2 py-1 text-xs">
            Zlato denně: metropole {income.base} + úroveň {income.level}{income.mine ? ` + doly ${income.mine}` : ''}
            {income.nation ? ` ${income.nation > 0 ? '+' : ''}${income.nation} národ` : ''}
            {income.items ? ` + ${income.items} předměty` : ''}
            {income.interest ? ` + ${income.interest} úroky` : ''}
          </div>
          <div>
            <div className="font-bold">{nation?.name}</div>
            <ul className="text-xs">
              {nation?.bonuses.map((b) => (
                <li key={b}>• {b}</li>
              ))}
            </ul>
          </div>
          {run.perks.length > 0 && (
            <div>
              <div className="font-bold">Výsady</div>
              {run.perks.map((p) => (
                <div key={p} className="flex items-center gap-1 text-xs">
                  <Art k={PERK_MAP[p]?.art ?? 'scroll'} size={16} /> <b>{PERK_MAP[p]?.name}</b> – {PERK_MAP[p]?.description}
                </div>
              ))}
            </div>
          )}
          <p className="text-[11px] text-stone-600">
            Sousedé = vlevo, vpravo, nad a pod. Předměty s efektem „na začátku dne“ fungují i z batohu. Tři stejné předměty se samy sloučí.
          </p>
        </div>
      )}
    </div>
  );

  const shopFull = run.shop;
  const xpFrac = xp ? xp.have / xp.need : 1;

  const hudEl = (
      <header className={`parchment-dark z-20 px-2 py-1 text-amber-50 ${land ? 'flex items-center gap-3' : ''}`}>
        <div className={`flex items-center gap-2 ${land ? 'min-w-0 flex-1' : ''}`}>
          <Art k={`flag:${nation?.flag}`} size={26} />
          <div className="min-w-0 flex-1 leading-tight">
            <div className="title-font truncate text-sm font-bold">{nation?.name}</div>
            <div className="truncate text-[10px] text-amber-200/80">
              Den {run.day} · {ageName(run.level)}
              {run.daily && <span className="ml-1 font-bold text-amber-300">· Výzva: {DAILY_MODS.find((d) => d.id === run.dailyMod)?.name}</span>}
              {!!run.rank && <span className="ml-1 font-bold text-amber-300">· {'★'.repeat(run.rank)} {RANKS[run.rank]?.name}</span>}
            </div>
          </div>
          <HudChip icon="sun" value={run.day} title="Den" color="#fde68a" />
          <HudChip icon="heart" value={run.lives} title="Srdce (životy výpravy)" color="#fca5a5" />
          <HudChip icon="trophy" value={`${run.wins}/${WIN_GOAL}`} title="Vítězství" color="#fde68a" />
          <div className="flex items-center">
            <button className="rounded p-1 hover:bg-white/10" onClick={() => setShowCodex(true)} aria-label="Encyklopedie předmětů" title="Encyklopedie předmětů">
              <Art k="chest" size={20} />
            </button>
            <button className="rounded p-1 hover:bg-white/10" onClick={() => setShowHelp(true)} aria-label="Nápověda">
              <UiIcon name="book" size={19} />
            </button>
            <button className="rounded p-1 hover:bg-white/10" onClick={onOpenSettings} aria-label="Nastavení">
              <UiIcon name="gear" size={19} />
            </button>
            <button className="rounded p-1 hover:bg-white/10" onClick={() => setShowMenu(true)} aria-label="Nabídka">
              <UiIcon name="exit" size={19} />
            </button>
          </div>
        </div>
        <div className={`flex items-center justify-between gap-2 ${land ? 'gap-4' : 'mt-0.5'}`}>
          <div className="flex items-center gap-2.5">
            <HudChip icon="gold" value={run.gold} title="Zlato" color="#fde68a" />
            <HudChip icon="food" value={run.res.FOOD} title="Jídlo" color="#fcd9a0" />
            <HudChip icon="wood" value={run.res.WOOD} title="Dřevo" color="#e7c08a" />
            <HudChip icon="stone" value={run.res.STONE} title="Kámen" color="#d6d3d1" />
          </div>
          <div className="flex items-center gap-1" title="Úroveň a zkušenosti">
            <Art k="xp" size={18} />
            <div className="leading-tight">
              <div className="text-[11px] font-bold">Úr. {run.level}</div>
              <div className="h-1.5 w-14 overflow-hidden rounded bg-stone-700">
                <div className="h-full bg-sky-400" style={{ width: `${xpFrac * 100}%` }} />
              </div>
            </div>
          </div>
        </div>
      </header>
  );
  const unityList = Object.entries(unityCounts(run.slots, unlocked))
    .filter(([, c]) => c >= 2)
    .sort((a, b) => b[1] - a[1]);
  const fortEl = (
          <section className="relative w-full rounded-xl p-2 pt-7" style={{ maxWidth: fortW, ...SCENE.stone, border: '3px solid #1c1917', boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.25), 0 10px 24px rgba(0,0,0,0.6)' }}>
            {/* cimbuří */}
            <div className="absolute inset-x-2 -top-3 flex justify-between">
              {Array.from({ length: 7 }).map((_, i) => (
                <div key={i} className="h-4 w-6 rounded-t-sm" style={{ background: '#857f76', border: '3px solid #1c1917', borderBottom: 'none' }} />
              ))}
            </div>
            <div className="absolute left-2 top-1 flex items-center gap-1 text-xs font-bold text-amber-50" style={{ textShadow: '0 1px 0 #000' }}>
              <UiIcon name="flagwave" size={14} /> Pevnost · {unlocked}/{FORT_COLS * FORT_ROWS} pozic
              <button className="ml-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-[11px] font-bold text-stone-900" style={{ border: '1.5px solid #1c1917', textShadow: 'none' }} onClick={() => setSlotInfo('ALL')} aria-label="Bonusy pozic">
                ?
              </button>
            </div>
            <div className="absolute right-2 top-1 flex items-center gap-1 text-xs font-bold text-amber-50" style={{ textShadow: '0 1px 0 #000' }}>
              <Art k="heart" size={14} /> {maxHp}
            </div>
            <div className="flex flex-col gap-1.5">
              {[3, 2, 1, 0].map((floor) => (
                <div key={floor} className="flex items-center gap-1.5">
                  <div className="w-3 text-[8px] font-bold uppercase text-amber-100/60" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>
                    {FLOOR_NAMES[floor]}
                  </div>
                  <div className="flex flex-1 justify-between gap-1">{[0, 1, 2].map((col) => renderSlot({ area: 'fort', idx: floor * FORT_COLS + col }))}</div>
                </div>
              ))}
            </div>
            {unityList.length > 0 && (
              <button className="mt-1.5 flex w-full flex-wrap items-center gap-1 text-left" onClick={() => setUnityInfo(true)} aria-label="Jednota národa">
                {unityList.map(([n, cnt]) => {
                  const pct = unityPct(cnt);
                  const next = [3, 5, 7].find((t) => t > cnt);
                  return (
                    <span key={n} className={`flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-bold ${pct ? 'bg-amber-300 text-stone-900' : 'bg-black/25 text-amber-50/80'}`} style={{ border: '1px solid #1c1917' }}>
                      <Art k={`flag:${NATION_MAP[n]?.flag ?? n}`} size={13} />
                      {cnt}
                      {pct ? ` +${Math.round(pct * 100)} %` : next ? `/${next}` : ''}
                    </span>
                  );
                })}
              </button>
            )}
          </section>
  );
  const stashCnt = run.stash.filter(Boolean).length;
  const stashEl = (
          <section className="relative flex min-h-0 w-full flex-1 flex-col rounded-xl" style={{ ...SCENE.floor, border: '3px solid #1c1917', boxShadow: 'inset 0 6px 10px rgba(0,0,0,0.35), 0 10px 24px rgba(0,0,0,0.55)', minHeight: land ? undefined : stashPx * 2 + 24 }}>
            <div className="pointer-events-none absolute inset-x-0 top-0.5 z-0 text-center font-serif text-[11px] font-bold tracking-wide text-amber-100/35">Inventář · předměty zde nebojují</div>
            <button
              className="absolute right-1 top-1 z-20 flex items-center gap-0.5 rounded-md px-1.5 text-[10px] font-bold leading-5 text-amber-50"
              style={{ background: 'rgba(28,25,23,0.6)', border: '1.5px solid #1c1917' }}
              onClick={() => {
                sound.play('click');
                onRunChange(sortStash(run));
              }}
              title="Srovná inventář – stejné předměty a národy k sobě"
            >
              <UiIcon name="reroll" size={11} /> Seřadit
            </button>
            <div
              ref={stashRef}
              data-drop="floor"
              className={`relative min-h-0 flex-1 overflow-y-auto scrollbar-thin ${hover === 'floor' ? 'rounded-lg ring-2 ring-amber-300' : ''}`}
              style={{ overscrollBehavior: 'contain' }}
            >
              <div className="relative" style={{ height: floorInnerH }}>
                {stashCnt === 0 && <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-[11px] text-amber-100/50">Sem přetáhněte předměty, které zrovna nepotřebujete</div>}
                {run.stash.map((it, i) => {
                  if (!it) return null;
                  const loc: Loc = { area: 'stash', idx: i };
                  const key = locKey(loc);
                  const isSel = sel?.kind === 'owned' && locKey(sel.loc) === key;
                  const dragging = drag?.active && drag.src.kind === 'owned' && locKey(drag.src.loc) === key;
                  const left = it.pos ? it.pos[0] * Math.max(0, floor.w - stashPx) : 2 + (i % floorCols) * (stashPx + 4);
                  const top = it.pos ? it.pos[1] * Math.max(0, floor.h - stashPx) : 14 + Math.floor(i / floorCols) * (stashPx + 4);
                  return (
                    <div
                      key={it.uid}
                      data-drop={key}
                      className="absolute"
                      style={{ left, top: Math.min(top, floorInnerH - stashPx), zIndex: isSel ? 15 : 1 + i, touchAction: 'none', WebkitTouchCallout: 'none', opacity: dragging ? 0.3 : 1, outline: hover === key ? '2px solid #fde68a' : undefined, borderRadius: 8 }}
                      onPointerDown={(e) => startPointer(e, { kind: 'owned', loc }, it.itemId, it.star)}
                    >
                      <ItemTile item={it} size={stashPx} selected={isSel} bare />
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
  );
  const perkDefs = run.perks.map((id) => PERK_MAP[id]).filter(Boolean);
  const nextVisit = [1, 2, 3, 4, 5, 6].map((d) => run.day + d).find((d) => isEncounterDay({ ...run, day: d }));
  const idleInfo = (
    <div className="mt-3 space-y-2">
      <div className="text-center text-[11px] text-amber-100/50">Klepnutí = informace · tažení = koupě, přesun, prodej</div>
      {nextVisit && (
        <div className="text-center text-[11px] text-amber-100/70">
          <Art k="villager" size={14} /> Další návštěvník přijde {nextVisit === run.day + 1 ? 'zítra' : `za ${nextVisit - run.day} ${nextVisit - run.day < 5 ? "dny" : "dní"}`} ({nextVisit}. den)
        </div>
      )}
      {(perkDefs.length > 0 || run.perDay) && (
        <div className="mx-auto max-w-xl rounded-lg px-2 py-1.5 text-[11px] text-amber-50" style={{ background: 'rgba(28,25,23,0.35)', border: '1px solid rgba(28,25,23,0.6)' }}>
          <div className="mb-1 font-bold text-amber-200">Výsady a požehnání</div>
          <div className="grid gap-1 sm:grid-cols-2">
            {perkDefs.map((p) => (
              <div key={p.id} className="flex items-start gap-1.5">
                <Art k={p.art} size={20} />
                <div className="leading-tight">
                  <b className={p.blessing ? 'text-emerald-300' : ''}>{p.name}</b> <span className="text-amber-100/75">– {p.description}</span>
                </div>
              </div>
            ))}
            {run.perDay && (
              <div className="flex items-start gap-1.5">
                <Art k="scroll" size={20} />
                <div className="leading-tight">
                  <b>Každý den navíc</b>{' '}
                  <span className="text-amber-100/75">
                    – {[run.perDay.xp && `+${run.perDay.xp} zkušeností`, run.perDay.gold && `+${run.perDay.gold} zl.`, run.perDay.rerolls && `+${run.perDay.rerolls} přehození (sčítají se)`].filter(Boolean).join(', ')}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
  const luck = luckBreakdown(run);
  const oddsRow = RARITY_ODDS[Math.min(10, run.level)];
  const oddsSum = Object.values(oddsRow).reduce((a, b) => a + b, 0) || 1;
  const marketHead = (
        <div className="mb-1">
          <div className="flex items-center justify-between gap-1 text-xs text-amber-100">
            <span className={`flex items-center gap-1 font-bold ${land ? 'hidden' : ''}`}>
              <Art k="stall" size={18} /> Tržiště {drag?.active && drag.src.kind === 'owned' ? '– pusťte sem pro prodej' : ''}
            </span>
            {!land && !luck.total && <span className="text-[10px] text-amber-100/70">Klepni = info · táhni = koupit · zámek = podržet</span>}
            <span
              className="ml-auto flex shrink-0 items-center gap-1 rounded-full px-1.5 text-[10px] font-bold leading-5"
              style={{ background: 'rgba(28,25,23,0.55)', border: '1px solid #1c1917' }}
              title="Šance na vzácnost zboží při vaší úrovni"
            >
              {(['BRONZE', 'SILVER', 'GOLD', 'DIAMOND'] as const).map((r) =>
                oddsRow[r] > 0 ? (
                  <span key={r} style={{ color: RARITY_COLOR[r] }}>
                    {Math.round((oddsRow[r] / oddsSum) * 100)}%
                  </span>
                ) : null,
              )}
            </span>
            <button
              className="flex shrink-0 items-center gap-0.5 rounded-full px-1.5 text-[11px] font-bold leading-5"
              style={{ background: luck.total ? 'rgba(22,163,74,0.85)' : 'rgba(28,25,23,0.55)', border: '1px solid #1c1917', color: '#f0fdf4' }}
              onClick={() => toast(`Štěstí ${luck.total} % (max. ${LUCK_CAP} %): šance, že nová nabídka bude šťastná – kopie vašich předmětů, vzácnější zboží nebo předměty vašeho národa. Zdroje: předměty se štěstím (i z batohu) ${luck.items} %, ostatní ${luck.other} %.`, 'ok')}
              title="Štěstí – šance na šťastnou nabídku"
            >
              <Art k="luck" size={14} /> {luck.total} %
            </button>
          </div>
          {run.lucky && (
            <div className="mt-0.5 flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-bold leading-tight text-emerald-950" style={{ background: 'linear-gradient(90deg,#bbf7d0,#4ade80)', border: '1.5px solid #14532d' }}>
              <Art k="luck" size={16} /> {LUCKY_INFO[run.lucky].name} <span className="font-normal">– {LUCKY_INFO[run.lucky].desc}</span>
            </div>
          )}
        </div>
  );
  const offersEl = (
        <div className={`${wide16 ? 'grid grid-cols-7 justify-items-center gap-x-1 gap-y-1' : land ? `grid ${shortL ? 'grid-cols-7' : 'grid-cols-4'} justify-items-center gap-x-0 gap-y-3 pt-1` : 'flex justify-between gap-1 overflow-x-auto pb-1 scrollbar-thin sm:justify-start sm:gap-1.5'} ${hover === 'sell' ? 'rounded-lg ring-2 ring-red-400' : ''}`}>
          {shopFull.map((o) => {
            const def = ITEM_MAP[o.itemId];
            const afford = !!payPlan(run, offerCost(o));
            const isSel = sel?.kind === 'offer' && sel.uid === o.uid;
            const fuse = !o.sold && wouldFuse(run, o.itemId);
            return (
              <div key={o.uid} className={`relative flex shrink-0 flex-col items-center ${land ? 'w-full pb-2.5' : ''}`}>
                {land && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3" style={{ background: 'linear-gradient(180deg,#9a6a3c 0%,#7a5030 30%,#4a2f1a 100%)', borderTop: '1px solid #c08a52', boxShadow: '0 5px 6px rgba(0,0,0,0.55)' }} />}
                {o.sold ? (
                  <div style={{ width: offerPx, height: offerPx }} />
                ) : (
                  <div onPointerDown={(e) => startPointer(e, { kind: 'offer', uid: o.uid }, o.itemId, 1)} style={{ cursor: 'grab', touchAction: 'none', WebkitTouchCallout: 'none', opacity: drag?.active && drag.src.kind === 'offer' && drag.src.uid === o.uid ? 0.3 : 1 }}>
                    <ItemTile
                      def={def}
                      size={offerPx}
                      selected={isSel}
                      dim={!afford}
                      bare={land}
                      badge={
                        fuse ? (
                          <span className="absolute -left-1 -top-1 rounded bg-amber-400 px-1 text-[9px] font-bold text-stone-900" style={{ border: '1px solid #1c1917' }}>★★!</span>
                        ) : ownedCopies(run, o.itemId, 1) > 0 ? (
                          <span className="absolute -left-1 -top-1 rounded bg-sky-200 px-1 text-[9px] font-bold text-stone-900" style={{ border: '1px solid #1c1917' }} title="Kolik kusů ★ už máte (3 = ★★)">
                            {ownedCopies(run, o.itemId, 1)}/3
                          </span>
                        ) : undefined
                      }
                    />
                  </div>
                )}
                {land && !o.sold && (
                  <div className="order-first mb-0.5 flex max-w-full flex-wrap justify-center gap-0.5 text-[9px] font-bold leading-3" style={{ maxWidth: offerPx + 20 }}>
                    {[NATION_MAP[ITEM_NATION[def.id]]?.name ?? NEUTRAL_SETS[ITEM_NATION[def.id]]?.name, def.tags[0] && TAG_LABEL[def.tags[0]]].filter(Boolean).map((t) => (
                      <span key={t} className="truncate rounded px-1 text-amber-100/85" style={{ background: 'rgba(28,25,23,0.55)' }}>
                        {t}
                      </span>
                    ))}
                  </div>
                )}
                {land && o.frozen && !o.sold && <div className="pointer-events-none absolute inset-x-0 top-3 z-10 rounded-lg" style={{ height: offerPx + 6, background: 'linear-gradient(160deg, rgba(186,230,253,0.35), rgba(56,189,248,0.18))', border: '2px solid rgba(186,230,253,0.8)' }} />}
                {!o.sold && !land && (
                  <button
                    className="absolute -right-1 -top-1 rounded-full p-0.5"
                    style={{ background: o.frozen ? '#38bdf8' : 'rgba(28,25,23,0.8)', border: '1.5px solid #1c1917', color: o.frozen ? '#0c4a6e' : '#e7e5e4' }}
                    onClick={() => {
                      sound.play('click');
                      onRunChange(toggleFreeze(run, o.uid));
                    }}
                    aria-label="Zamknout nabídku"
                  >
                    <UiIcon name={o.frozen ? 'lock' : 'unlock'} size={12} />
                  </button>
                )}
{!o.sold && (
                <div className={`mt-0.5 flex flex-wrap justify-center gap-x-1 font-bold leading-tight ${land && !shortL ? 'text-[13px]' : 'text-[10px]'}`} style={{ color: afford ? '#fde68a' : '#a8a29e', maxWidth: offerPx + 16, textShadow: '0 1px 2px #000' }}>
                  {o.free ? <span className="rounded bg-emerald-500 px-1 text-[10px] font-bold text-white">ZDARMA</span> : <CostView cost={offerCost(o)} size={land && !shortL ? 15 : 11} have={run} />}
                </div>
)}
                {!land && (
                  <div className="truncate text-[9px] leading-tight" style={{ maxWidth: offerPx + 6, color: RARITY_COLOR[def.rarity] }}>
                    {def.name}
                  </div>
                )}
              </div>
            );
          })}
        </div>
  );
  const ActBtn = ({ cls, icon, label, cost, onClick, disabled, title }: { cls: string; icon: ReactNode; label: string; cost: ReactNode; onClick: () => void; disabled?: boolean; title?: string }) => (
    <button className={`${cls} flex min-w-0 flex-1 flex-col items-center justify-center !gap-0 !px-1 !py-1 leading-tight`} disabled={disabled} onClick={onClick} title={title}>
      <span className="flex items-center gap-1 text-[13px] font-bold">
        {icon}
        <span className="truncate">{label}</span>
      </span>
      <span className="flex items-center gap-0.5 text-[11px] font-bold opacity-90">{cost}</span>
    </button>
  );
  const goldCost = (n: number) => (
    <>
      <Art k="gold" size={12} /> {n} zl.
    </>
  );
  const narrowAct = land ? !wide16 && marketW < 320 : vw < 520;
  const actionsEl = (
        <div className="mt-1 flex flex-col gap-1">
          <div className="flex gap-1">
            <ActBtn
              cls="btn-stone"
              icon={<UiIcon name="reroll" size={15} />}
              label={narrowAct ? 'Přehodit' : 'Nová nabídka'}
              cost={run.freeRerollsLeft > 0 ? 'zdarma' : goldCost(REROLL_COST)}
              disabled={run.freeRerollsLeft <= 0 && run.gold < REROLL_COST}
              onClick={() => apply(reroll(run), true)}
              title="Přehodí nezamčené předměty na tržišti"
            />
            <ActBtn
              cls="btn-stone"
              icon={<Art k="xp" size={15} />}
              label={narrowAct ? `+${XP_GAIN} zk.` : `+${XP_GAIN} zkušenosti`}
              cost={
                <>
                  {goldCost(XP_COST)}
                  {xp && !narrowAct && <span className="ml-1 opacity-75">({xp.have}/{xp.need})</span>}
                </>
              }
              disabled={run.level >= 10 || run.gold < XP_COST}
              onClick={() => apply(buyXp(run), true)}
              title={`Koupit ${XP_GAIN} zkušenosti za ${XP_COST} zlaté`}
            />
            <ActBtn
              cls={shopFrozen(run) ? 'btn-blue' : 'btn-stone'}
              icon={<span>❄</span>}
              label={shopFrozen(run) ? 'Rozmrazit' : 'Zmrazit'}
              cost={shopFrozen(run) ? 'zboží zůstane' : 'podrží zboží'}
              onClick={() => {
                sound.play('click');
                onRunChange(freezeShop(run));
              }}
              title="Zmrazí celý obchod – zboží zůstane i na další den (přehození ho zruší)"
            />
            {lvlCost !== null && (
              <ActBtn
                cls="btn-green"
                icon={<UiIcon name="up" size={14} />}
                label={narrowAct ? `Úr. ${run.level + 1}` : `Úroveň ${run.level + 1}`}
                cost={goldCost(lvlCost)}
                disabled={run.gold < lvlCost}
                onClick={() => apply(levelUp(run), true)}
                title={lvlPrev ? `Úroveň ${run.level + 1}: +${lvlPrev.hp} životů, +${lvlPrev.income} příjem${lvlPrev.slot ? ', +1 místo' : ''}, truhla` : ''}
              />
            )}
            {!(land && wide) && (
              <button
                className={`btn-stone !px-2 ${land ? '' : 'md:hidden'}`}
                onClick={() => {
                  setSel(null);
                  setSheet(true);
                }}
                aria-label="Přehled"
              >
                <UiIcon name="info" size={16} />
              </button>
            )}
          </div>
          {!land && (
            <>
              <div className="my-1 border-t border-amber-100/15" />
              <button className="btn-gold pulse-glow w-full px-3 py-2 text-base" onClick={() => setConfirmFight(true)}>
                <UiIcon name="swords" size={18} /> Do boje!
              </button>
            </>
          )}
        </div>
  );
  const overlaysEl = (
    <>


      {unityInfo && (
        <Modal title="Jednota národa" onClose={() => setUnityInfo(false)}>
          <p className="text-sm text-stone-800">Předměty stejného národa v pevnosti se navzájem posilují (poškození, štít, léčení, hoření i jed):</p>
          <ul className="mt-1 space-y-0.5 text-sm font-bold text-stone-900">
            <li>3 předměty: +10 %</li>
            <li>5 předmětů: +20 %</li>
            <li>7 předmětů: +30 %</li>
          </ul>
          <div className="mt-2 space-y-1">
            {unityList.map(([n, cnt]) => (
              <div key={n} className="flex items-center gap-2 rounded bg-stone-900/5 px-2 py-1 text-sm">
                <Art k={`flag:${NATION_MAP[n]?.flag ?? n}`} size={20} />
                <span className="flex-1 font-bold">{NATION_MAP[n]?.name}</span>
                <span>{cnt} předm.</span>
                <span className={`w-14 text-right font-bold ${unityPct(cnt) ? 'text-green-800' : 'text-stone-500'}`}>{unityPct(cnt) ? `+${Math.round(unityPct(cnt) * 100)} %` : '—'}</span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-stone-600">Batoh se nepočítá. Neutrální sady jednotu nemají.</p>
        </Modal>
      )}
      {slotInfo && (
        <Modal title={slotInfo === 'ALL' ? 'Zvláštní pozice v pevnosti' : SLOT_INFO[slotInfo].name} onClose={() => setSlotInfo(null)}>
          {slotInfo !== 'ALL' && (
            <div className="mb-3 flex items-center gap-2 rounded-lg p-2" style={{ background: `${SLOT_INFO[slotInfo].color}33`, border: `2px solid ${SLOT_INFO[slotInfo].color}` }}>
              <Art k={`slot_${slotInfo}`} size={32} />
              <div className="text-sm font-bold text-stone-900">{SLOT_INFO[slotInfo].desc}</div>
            </div>
          )}
          <p className="mb-2 text-xs text-stone-700">Bonus pozice platí pro předmět, který na ní stojí. Pozici poznáte podle barevného rámečku a odznaku v rohu (klepnutím na odznak zobrazíte popis). Nové zvláštní pozice získáte z událostí a zásilek. Sousedé předmětu jsou vlevo, vpravo, nad a pod ním.</p>
          <ul className="space-y-1">
            {(Object.keys(SLOT_INFO) as SlotType[])
              .filter((t) => t !== 'NORMAL')
              .map((t) => (
                <li key={t} className={`flex items-center gap-2 rounded-md px-1.5 py-1 text-sm ${t === slotInfo ? 'bg-amber-200/70' : ''}`}>
                  <span className="rounded-full p-0.5" style={{ background: SLOT_INFO[t].color, border: '1.5px solid #1c1917' }}>
                    <Art k={`slot_${t}`} size={18} />
                  </span>
                  <span>
                    <b>{SLOT_INFO[t].name}</b> – {SLOT_INFO[t].desc}
                    {run.slots.some((x, i) => x.type === t && i < unlocked) && <span className="ml-1 text-[11px] font-bold text-emerald-800">(máte)</span>}
                  </span>
                </li>
              ))}
          </ul>
        </Modal>
      )}
      {/* mobilní detail */}
      {sheet && (
        <div className={`fixed inset-0 safe-fixed z-40 flex items-end bg-black/40 ${land ? (wide ? 'hidden' : 'pointer-events-none !items-start justify-end !bg-transparent') : 'md:hidden'}`} onPointerDown={(e) => e.target === e.currentTarget && setSheet(false)}>
          <div className={`parchment anim-in w-full overflow-y-auto rounded-t-2xl p-3 scrollbar-thin ${land ? 'pointer-events-auto max-h-[calc(100%-4.2rem)] max-w-[min(26rem,56%)] !rounded-2xl shadow-2xl' : 'max-h-[75vh]'}`}>
            <div className="mb-1 flex justify-end">
              <button className="rounded-full p-1 text-stone-700" onClick={() => setSheet(false)} aria-label="Zavřít">
                <UiIcon name="close" size={18} />
              </button>
            </div>
            {detail}
          </div>
        </div>
      )}

      {/* táhnutý předmět */}
      {drag?.active && (
        <div className="pointer-events-none fixed z-50" style={{ left: drag.x / uiZoom() - 33, top: drag.y / uiZoom() - 40 }}>
          <ItemTile item={{ uid: '', itemId: drag.itemId, star: drag.star as 1, sellBonus: 0 }} size={66} />
        </div>
      )}

      {/* oznámení */}
      <div className="pointer-events-none fixed inset-x-0 top-14 z-50 flex flex-col items-center gap-1 px-3">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="anim-in rounded-lg px-3 py-1.5 text-center text-sm font-bold shadow-lg"
            style={{
              background: t.kind === 'err' ? '#7f1d1d' : t.kind === 'gold' ? 'linear-gradient(90deg,#f59e0b,#fde047)' : '#1c1917',
              color: t.kind === 'gold' ? '#1c1917' : '#fef3c7',
              border: '2px solid #0c0a09',
            }}
          >
            {t.kind === 'gold' && <Stars star={3} className="mr-1" />}
            {t.text}
          </div>
        ))}
      </div>

      {confirmFight && (
        <Modal title="Do boje?" onClose={() => setConfirmFight(false)}>
          <p className="text-sm text-stone-800">Vyrazíte do boje s aktuální sestavou pevnosti. Po boji začne nový den.</p>
          {(() => {
            const warn: string[] = [];
            const empty = run.slots.slice(0, unlocked).filter((s) => !s.item).length;
            const stashed = run.stash.filter(Boolean).length;
            if (empty > 0) warn.push(`V pevnosti ${empty === 1 ? 'zůstává 1 prázdná pozice' : `zůstávají ${empty} prázdné pozice`}${stashed ? ' a v batohu máte předměty' : ''}.`);
            if (run.gold >= 5) warn.push(`Máte nevyužitých ${run.gold} zlatých.`);
            return warn.length ? (
              <ul className="mt-2 space-y-1 rounded-lg bg-amber-200/70 p-2 text-sm font-bold text-stone-900" style={{ border: '1.5px solid #b45309' }}>
                {warn.map((w) => (
                  <li key={w}>⚠ {w}</li>
                ))}
              </ul>
            ) : null;
          })()}
          <div className="mt-3 flex gap-2">
            <button className="btn-stone flex-1" onClick={() => setConfirmFight(false)}>
              Zpět
            </button>
            <button
              className="btn-gold flex-1"
              onClick={() => {
                setConfirmFight(false);
                onStartBattle();
              }}
            >
              <UiIcon name="swords" size={18} /> Ano, do boje
            </button>
          </div>
        </Modal>
      )}
      {showCodex && <ItemCodex onClose={() => setShowCodex(false)} initial={run.nationId} />}
      {showHelp && (
        <Modal onClose={() => setShowHelp(false)} wide title="Jak hrát">
          <HelpContent />
        </Modal>
      )}
      {showMenu && (
        <Modal onClose={() => setShowMenu(false)} title="Nabídka">
          <div className="space-y-2">
            <button className="btn-stone w-full" onClick={() => setShowMenu(false)}>
              <UiIcon name="back" size={18} /> Zpět do hry
            </button>
            <button
              className="btn-red w-full"
              onClick={() => {
                setShowMenu(false);
                onAbandon();
              }}
            >
              <UiIcon name="exit" size={18} /> Ukončit výpravu a zapsat do Síně slávy
            </button>
            <p className="text-xs text-stone-600">Postup se ukládá automaticky – hru můžete kdykoliv zavřít a pokračovat později.</p>
          </div>
        </Modal>
      )}

    </>
  );

  const bg = SCENE.screen;
  if (land) {
    return (
      <div className="flex h-full flex-col overflow-hidden" style={bg}>
        {hudEl}
        <div className={`flex min-h-0 flex-1 pb-safe ${shortL ? 'gap-1.5 p-1.5' : 'gap-3 p-3'}`}>
          {/* úzký sloupec: výsady a dny návštěv (jako v Oaken Tower) */}
          <aside className="flex shrink-0 flex-col items-center gap-1 overflow-y-auto pt-1 scrollbar-thin" style={{ width: stripW }}>
            {perkDefs.map((p) => (
              <button key={p.id} className="rounded-md p-0.5" style={{ background: p.blessing ? 'rgba(16,185,129,0.35)' : 'rgba(28,25,23,0.45)', border: '1.5px solid #1c1917' }} onClick={() => toast(`${p.name}: ${p.description}`, 'ok')} title={p.name}>
                <Art k={p.art} size={22} />
              </button>
            ))}
            <div className="my-0.5 h-px w-6 bg-amber-100/30" />
            {ENCOUNTER_DAYS.map((d) => {
              const pick = run.picks?.[d] ? CHOICE_MAP[run.picks[d]] : undefined;
              return (
                <button
                  key={d}
                  className={`flex flex-col items-center rounded-md px-0.5 text-[9px] font-bold leading-none ${d === run.day ? 'bg-amber-300 text-stone-900' : pick ? 'bg-black/40 text-amber-100' : 'bg-black/25 text-amber-100/60'}`}
                  style={{ border: '1px solid rgba(28,25,23,0.6)' }}
                  title={pick ? `${d}. den: ${pick.name}` : `Návštěvník ${d}. den`}
                  onClick={() => toast(pick ? `${d}. den – ${pick.name}: ${pick.description}` : `${d}. den přijde návštěvník.`, 'ok')}
                >
                  <Art k={pick ? pick.art : 'villager'} size={18} />
                  {d}.
                </button>
              );
            })}
          </aside>
          {/* věž přes celou výšku */}
          <main className="flex min-h-0 shrink-0 flex-col items-center justify-center pt-2" style={{ width: fortW + 8 }}>
            {fortEl}
          </main>
          <div className={`flex min-h-0 min-w-0 flex-1 flex-col ${shortL ? 'gap-1.5' : 'gap-3'}`}>
            {/* obchod: police se zbožím */}
            <section className="relative flex min-h-0 flex-1 gap-2 rounded-xl px-2 pb-1.5 pt-1" data-drop="sell" style={{ ...SCENE.shopWall, border: '3px solid #1c1917', boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.12), 0 10px 24px rgba(0,0,0,0.55)' }}>
              <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                <div className="mb-1 flex shrink-0 gap-1 pr-28">
                  {(['shop', 'village'] as const).map((t) => (
                    <button
                      key={t}
                      className={`flex items-center justify-center gap-1 rounded-md px-2.5 text-xs font-bold leading-6 ${shopTab === t ? 'bg-amber-300 text-stone-900' : 'bg-black/35 text-amber-50'}`}
                      style={{ border: '1.5px solid #1c1917' }}
                      onClick={() => {
                        sound.play('click');
                        setShopTab(t);
                      }}
                    >
                      <Art k={t === 'shop' ? 'stall' : 'villager'} size={16} /> {t === 'shop' ? 'Tržiště' : `Osada (${totalVillagers(run)})`}
                    </button>
                  ))}
                </div>
                {shopTab === 'village' ? (
                  <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin" style={{ overscrollBehavior: 'contain' }}>
                    <VillagePanel run={run} onChange={onRunChange} apply={apply} compact={false} />
                  </div>
                ) : (
                  <>
                    {marketHead}
                    <div className="relative flex min-h-0 flex-1 flex-col justify-center overflow-y-auto scrollbar-thin" style={{ overscrollBehavior: 'contain' }}>
                      <div className="relative">{offersEl}</div>
                    </div>
                    {actionsEl}
                  </>
                )}
              </div>
              {wide && shopTab === 'shop' && (
                <div className="min-h-0 shrink-0 overflow-y-auto pt-10 scrollbar-thin" style={{ width: detailW }}>
                  {selOffer || selOwned ? <div className="parchment anim-in rounded-xl p-2.5 text-sm">{detail}</div> : idleInfo}
                </div>
              )}
              {/* cedule „Do boje“ jako „Leave Shop“ v Oaken Tower */}
              <button className="btn-gold pulse-glow absolute right-2 top-1 z-10 !px-3 !py-1.5 !text-sm" style={{ transform: 'rotate(-2deg)' }} onClick={() => setConfirmFight(true)}>
                <UiIcon name="swords" size={16} /> Do boje!
              </button>
            </section>
            {/* spodní pruh: zlato a úroveň + inventář / osada */}
            <div className={`flex shrink-0 ${shortL ? 'gap-1.5' : 'gap-3'}`} style={{ height: bottomH }}>
              <div className={`flex shrink-0 flex-col justify-center rounded-xl px-2 text-amber-50 ${shortL ? 'gap-0.5' : 'gap-1'}`} style={{ width: shortL ? 118 : 150, ...SCENE.parch, border: '3px solid #1c1917', boxShadow: '0 10px 24px rgba(0,0,0,0.55)' }}>
                <div className={`flex items-center gap-1 font-bold leading-none text-amber-200 ${shortL ? 'text-base' : 'text-2xl'}`}>
                  <Art k="gold" size={shortL ? 20 : 28} /> {run.gold}
                </div>
                <div className={`${shortL ? 'text-[10px]' : 'text-xs'} leading-none text-amber-100/80`}>Příjem: +{run.lastIncome ?? 0}/den</div>
                <div className={`${shortL ? 'text-[10px]' : 'text-xs'} leading-none`}>Úroveň {run.level}</div>
                <div className="flex items-center gap-1">
                  {lvlCost !== null && (
                    <button
                      className="shrink-0 rounded px-0.5 text-[11px] font-bold leading-4 text-white disabled:opacity-40"
                      style={{ background: 'linear-gradient(180deg,#f472b6,#be185d)', border: '1.5px solid #1c1917' }}
                      disabled={run.gold < lvlCost}
                      onClick={() => apply(levelUp(run), true)}
                      title={`Úroveň ${run.level + 1} za ${lvlCost} zl.`}
                    >
                      ▲
                    </button>
                  )}
                  <div className="relative h-3 flex-1 overflow-hidden rounded bg-stone-800" style={{ border: '1px solid #1c1917' }}>
                    <div className="h-full bg-sky-400" style={{ width: `${xpFrac * 100}%` }} />
                    {xp && <span className="absolute inset-0 text-center text-[9px] font-bold leading-3 text-white" style={{ textShadow: '0 1px 1px #000' }}>{xp.have}/{xp.need}</span>}
                  </div>
                </div>
                <div className={`${shortL ? 'text-[10px]' : 'text-xs'} leading-none text-emerald-200`}>Štěstí {luck.total} %</div>
                {lvlPrev && !shortL && (
                  <div className="text-xs leading-none text-amber-100/80">
                    Truhla: <b style={{ color: RARITY_COLOR[lvlPrev.chest] }}>{RARITY_LABEL[lvlPrev.chest]}</b>
                  </div>
                )}
              </div>
              <div ref={midRef} className="flex min-h-0 min-w-0 flex-1 flex-col">
                {stashEl}
              </div>
            </div>
          </div>
        </div>
        {overlaysEl}
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden" style={bg}>
      {hudEl}


      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto scrollbar-thin md:flex-row md:overflow-hidden">
        {/* Pevnost + batoh */}
        <main className="flex flex-1 flex-col items-center gap-2 p-2 md:overflow-y-auto">
          {fortEl}

          <VillagePanel run={run} onChange={onRunChange} apply={apply} />

          {stashEl}
        </main>

        {/* Detail (na širokých obrazovkách) */}
        <aside className="hidden w-[340px] shrink-0 overflow-y-auto p-2 scrollbar-thin md:block">
          <div className="parchment rounded-xl p-3">{detail}</div>
        </aside>
      </div>

      {/* Obchod */}
      <footer className="parchment-dark pb-safe z-20 px-2 pb-2 pt-1.5" data-drop="sell">
        {marketHead}
        {offersEl}
        {actionsEl}
      </footer>
      {overlaysEl}
    </div>
  );
}

function HudChip({ icon, value, title, color }: { icon: string; value: number | string; title: string; color: string }) {
  return (
    <div className="flex items-center gap-0.5" title={title}>
      <Art k={icon} size={20} />
      <span className="text-[15px] font-bold" style={{ color }}>
        {value}
      </span>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: string; label: string; value: number | string }) {
  return (
    <div className="flex items-center gap-1.5 rounded-md bg-stone-900/10 px-2 py-1">
      <Art k={icon} size={20} />
      <div className="leading-tight">
        <div className="text-[10px] text-stone-600">{label}</div>
        <div className="font-bold text-stone-900">{value}</div>
      </div>
    </div>
  );
}

function CostView({ cost, size = 16, have }: { cost: Cost; size?: number; have?: RunState }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1">
      {(['FOOD', 'WOOD', 'STONE', 'GOLD'] as Resource[])
        .filter((r) => cost[r])
        .map((r) => {
          const short = have && (r === 'GOLD' ? have.gold : have.res[r]) < (cost[r] ?? 0);
          return (
            <span key={r} className="inline-flex items-center" style={short ? { color: '#fca5a5' } : undefined}>
              <Art k={RES_ART[r]} size={size} />
              {cost[r]}
            </span>
          );
        })}
    </span>
  );
}

function PlanNote({ run, cost }: { run: RunState; cost: Cost }) {
  const plan = payPlan(run, cost);
  const all = goldOnlyPrice(cost);
  if (plan && plan.exchanged === 0) return null;
  return <p className="w-full text-[11px] text-stone-700">{plan ? `Doplatíte zlatem: +${plan.exchanged} zl.` : `Nestačí suroviny (za zlato ${all} zl.).`}</p>;
}

function VillagePanel({ run, onChange, apply, compact = false }: { run: RunState; onChange: (r: RunState) => void; apply: (r: ActionResult, keep?: boolean) => boolean; compact?: boolean }) {
  const w = workForce(run);
  const y = gatherYield(run);
  const total = totalVillagers(run);
  const cost = hireCost(run);
  const [market, setMarket] = useState(false);
  return (
    <section className="w-full max-w-[400px] rounded-xl p-2" style={{ background: 'linear-gradient(180deg,#5f7a3a,#435a27)', border: '3px solid #1c1917', boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.18)' }}>
      <div className="mb-1 flex items-center justify-between gap-2 text-xs font-bold text-amber-50">
        <span className="flex items-center gap-1">
          <Art k="villager" size={20} /> {compact ? total : `Osada · ${total} osadníků`}
        </span>
        <span className="flex items-center gap-1">
        <button className={`${market ? 'btn-gold' : 'btn-stone'} py-1 text-xs ${compact ? 'px-1' : 'px-2'}`} onClick={() => setMarket((m) => !m)} title="Tržiště – výměna surovin za zlato">
          <Art k="stall" size={14} /> Trh
        </button>
        <button className={`btn-stone py-1 text-xs ${compact ? 'px-1' : 'px-2'}`} disabled={run.res.FOOD < cost} onClick={() => apply(hireVillager(run), true)} title="Najmout dalšího osadníka">
          + Osadník <Art k="food" size={14} />
          {cost}
        </button>
        </span>
      </div>
      {market && (
        <div className={`anim-in mb-1 grid gap-1 rounded-lg bg-black/25 p-1 text-amber-50 ${compact ? 'grid-cols-1' : 'grid-cols-3'}`}>
          {(['FOOD', 'WOOD', 'STONE'] as const).map((r) => (
            <div key={r} className={`flex items-center gap-0.5 ${compact ? 'justify-between' : 'flex-col'}`}>
              <div className="flex items-center gap-0.5 text-[10px] font-bold">
                {TRADE_LOT}× <Art k={RES_ART[r]} size={16} />
              </div>
              <div className="flex gap-0.5">
                <button className="rounded bg-emerald-800/80 px-1.5 py-0.5 text-[10px] font-bold disabled:opacity-40" disabled={run.res[r] < TRADE_LOT} onClick={() => apply(tradeRes(run, r, 'SELL'), true)}>
                  {compact ? '' : 'Prodat '}+{TRADE_SELL}
                  <Art k="gold" size={11} />
                </button>
                <button className="rounded bg-red-900/80 px-1.5 py-0.5 text-[10px] font-bold disabled:opacity-40" disabled={run.gold < TRADE_BUY} onClick={() => apply(tradeRes(run, r, 'BUY'), true)}>
                  {compact ? '' : 'Koupit '}−{TRADE_BUY}
                  <Art k="gold" size={11} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {compact ? (
        <div className="flex flex-col gap-0.5">
          {(['FOOD', 'WOOD', 'STONE', 'GOLD'] as Resource[]).map((r) => (
            <div key={r} className="flex items-center gap-1 rounded-md bg-black/20 px-1 py-0.5 text-amber-50">
              <Art k={RES_ART[r]} size={18} />
              <span className="w-12 text-[11px] font-bold">{RES_LABEL[r]}</span>
              {r !== 'FOOD' ? (
                <button className="h-5 w-5 rounded bg-stone-900/60 text-xs font-bold leading-none" disabled={w[r] <= 0} onClick={() => onChange(setWork(run, r as 'WOOD', -1))} aria-label={`Méně na ${RES_LABEL[r]}`}>
                  −
                </button>
              ) : (
                <span className="w-5" />
              )}
              <span className="title-font w-5 text-center text-sm font-bold">{w[r]}</span>
              {r !== 'FOOD' ? (
                <button className="h-5 w-5 rounded bg-stone-900/60 text-xs font-bold leading-none" disabled={w.FOOD <= 0} onClick={() => onChange(setWork(run, r as 'WOOD', 1))} aria-label={`Více na ${RES_LABEL[r]}`}>
                  +
                </button>
              ) : (
                <span className="w-5" />
              )}
              <span className="ml-auto text-[11px] font-bold text-lime-200">+{y[r]}/den</span>
            </div>
          ))}
        </div>
      ) : (
      <div className="grid grid-cols-4 gap-1">
        {(['FOOD', 'WOOD', 'STONE', 'GOLD'] as Resource[]).map((r) => (
          <div key={r} className="flex flex-col items-center rounded-lg bg-black/20 px-1 py-1 text-amber-50" style={{ border: '1.5px solid rgba(0,0,0,0.35)' }}>
            <div className="flex items-center gap-0.5 text-[10px] font-bold">
              <Art k={RES_ART[r]} size={18} /> {!compact && RES_LABEL[r]}
            </div>
            <div className={`flex items-center gap-1 ${compact ? 'flex-col-reverse gap-0.5' : ''}`}>
              {r !== 'FOOD' && (
                <button className="h-6 w-6 rounded bg-stone-900/60 text-sm font-bold leading-none" disabled={w[r] <= 0} onClick={() => onChange(setWork(run, r as 'WOOD', -1))} aria-label={`Méně na ${RES_LABEL[r]}`}>
                  −
                </button>
              )}
              <span className="title-font min-w-[1.4rem] text-center text-lg font-bold">{w[r]}</span>
              {r !== 'FOOD' && (
                <button className="h-6 w-6 rounded bg-stone-900/60 text-sm font-bold leading-none" disabled={w.FOOD <= 0} onClick={() => onChange(setWork(run, r as 'WOOD', 1))} aria-label={`Více na ${RES_LABEL[r]}`}>
                  +
                </button>
              )}
            </div>
            <div className="text-[10px] text-lime-200">+{y[r]}/den</div>
          </div>
        ))}
      </div>
      )}
      <p className={`mt-1 text-[10px] text-amber-50/80 ${compact ? 'hidden' : ''}`}>Těžba proběhne po boji, volní osadníci sbírají jídlo. Chybějící suroviny se doplatí zlatem (2 : 1).</p>
    </section>
  );
}
