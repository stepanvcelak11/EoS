import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ITEM_MAP, RARITY_COLOR, RARITY_LABEL, SLOT_INFO } from '../data/items';
import { NATION_MAP } from '../data/nations';
import { PERK_MAP } from '../data/choices';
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
  reroll,
  sellItem,
  sellValue,
  toggleFreeze,
  unlockedSlots,
  wouldFuse,
  xpToNext,
  firstFreeStash,
  stashShown,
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

const FLOOR_NAMES = ['Přízemí', 'Hradby', 'Věž'];

function locKey(l: Loc): string {
  return `${l.area}:${l.idx}`;
}

function parseDrop(el: Element | null): Loc | 'sell' | null {
  const t = el?.closest('[data-drop]') as HTMLElement | null;
  if (!t) return null;
  const v = t.dataset.drop!;
  if (v === 'sell') return 'sell';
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
  const wide = land && vh >= 600 && vw >= 1000;
  // širokoúhlé PC/notebooky: velká pevnost vlevo, vpravo tržiště, pod ním osada a batoh
  const wide16 = wide && vw / vh >= 1.55 && vh >= 600;
  const marketW = Math.round(Math.max(220, Math.min(wide ? 400 : 360, vw * 0.3)));
  const wideSlot = Math.max(60, Math.min(150, Math.floor((vh - 150) / 3) - 6, Math.floor((vw * 0.5 - 76) / 4) - 6));
  const wideRightW = vw - (wideSlot * 4 + 76) - 20;
  const offerPx = wide16 ? Math.max(48, Math.min(84, Math.floor(wideRightW / 7) - 16)) : land ? Math.max(36, Math.min(wide ? 84 : 72, Math.floor((marketW - 24) / 4) - 10, Math.floor((vh - 190) / 2) - 30)) : Math.max(44, Math.min(66, Math.floor((Math.min(vw, 640) - 20) / 7) - 6));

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
    if (sel?.kind === 'offer') {
      if (!here) {
        doBuy(sel.uid, loc);
        setSheet(false);
        return;
      }
    }
    if (sel?.kind === 'owned') {
      const same = sel.loc.area === loc.area && sel.loc.idx === loc.idx;
      if (same) {
        setSel(null);
        return;
      }
      doMove(sel.loc, loc);
      setSheet(false);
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
        const tgt = parseDrop(document.elementFromPoint(ev.clientX, ev.clientY));
        setHover(tgt === null ? null : tgt === 'sell' ? 'sell' : locKey(tgt));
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
      const tgt = parseDrop(document.elementFromPoint(ev.clientX, ev.clientY));
      if (!tgt) return;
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
  const tall = land && vh >= 640 && vw / vh < 1.6 && vw >= 900;
  const slotPx = wide16 ? wideSlot : tall ? Math.max(60, Math.min(150, Math.floor((vw - marketW - 106) / 4) - 4, Math.floor((vh - 335) / 3) - 8)) : land ? Math.max(40, Math.min(wide ? 140 : 80, Math.floor((vh - 150) / 3) - 6, Math.floor((vw * (wide ? 0.4 : 0.36) - 50) / 4) - 4)) : Math.max(52, Math.min(74, Math.floor((Math.min(vw, 400) - 60) / 4)));
  const midRef = useRef<HTMLDivElement>(null);
  const [midW, setMidW] = useState(320);
  useEffect(() => {
    const el = midRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setMidW(el.clientWidth));
    ro.observe(el);
    setMidW(el.clientWidth);
    return () => ro.disconnect();
  }, [land, tall, wide16]);
  const stashPx = land ? Math.max(32, Math.min(tall ? 80 : slotPx, Math.floor((Math.min(midW, 400) - 30) / 5) - 4)) : slotPx;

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
                  Teď klepněte na předmět v pevnosti nebo batohu (nebo na něj lektvar přetáhněte).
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
              {ITEM_MAP[selOwned.itemId].chest || ITEM_MAP[selOwned.itemId].potion ? null : sel.loc.area === 'stash' ? (
                <button
                  className="btn-green flex-1"
                  onClick={() => {
                    const free = run.slots.findIndex((s, i) => i < unlocked && !s.item);
                    if (free < 0) toast('Pevnost je plná – přetáhněte předmět na obsazenou pozici pro výměnu.', 'err');
                    else doMove(sel.loc, { area: 'fort', idx: free });
                    setSheet(false);
                  }}
                >
                  Do pevnosti
                </button>
              ) : (
                <button
                  className="btn-stone flex-1"
                  onClick={() => {
                    doMove(sel.loc, { area: 'stash', idx: firstFreeStash(run) });
                    setSheet(false);
                  }}
                >
                  Do batohu
                </button>
              )}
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
          <section className="relative w-full rounded-xl p-2 pt-7" style={{ maxWidth: Math.max(400, slotPx * 4 + 64), background: 'linear-gradient(180deg,#8c8577 0%,#6f695e 60%,#5a554c 100%)', border: '3px solid #1c1917', boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.25), 0 6px 18px rgba(0,0,0,0.5)' }}>
            {/* cimbuří */}
            <div className="absolute inset-x-2 -top-3 flex justify-between">
              {Array.from({ length: 9 }).map((_, i) => (
                <div key={i} className="h-4 w-6 rounded-t-sm" style={{ background: '#8c8577', border: '3px solid #1c1917', borderBottom: 'none' }} />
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
              {[2, 1, 0].map((floor) => (
                <div key={floor} className="flex items-center gap-1.5">
                  <div className="w-3 text-[8px] font-bold uppercase text-amber-100/60" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>
                    {FLOOR_NAMES[floor]}
                  </div>
                  <div className="flex flex-1 justify-between gap-1">{[0, 1, 2, 3].map((col) => renderSlot({ area: 'fort', idx: floor * FORT_COLS + col }))}</div>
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
  const stashEl = (
          <section className="w-full max-w-[400px] rounded-xl p-2" style={{ background: 'linear-gradient(180deg,#7a5530,#5a3c20)', border: '3px solid #1c1917', boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.18)' }}>
            <div className="mb-1 flex items-center justify-between text-xs font-bold text-amber-50">
              <span className="flex items-center gap-1">
                <Art k="wagon" size={18} /> Batoh ({run.stash.filter(Boolean).length})
              </span>
              {midW >= 300 && <span className="text-[10px] font-normal text-amber-100/70">Předměty zde nebojují</span>}
            </div>
            <div className="grid grid-cols-5 justify-items-center gap-1 sm:grid-cols-5">{Array.from({ length: stashShown(run) }, (_, i) => renderSlot({ area: 'stash', idx: i }, stashPx))}</div>
          </section>
  );
  const perkDefs = run.perks.map((id) => PERK_MAP[id]).filter(Boolean);
  const nextVisit = [1, 2, 3, 4, 5, 6].map((d) => run.day + d).find((d) => isEncounterDay({ ...run, day: d }));
  const idleInfo = (
    <div className="mt-3 space-y-2">
      <div className="text-center text-[11px] text-amber-100/50">Klepněte na předmět pro podrobnosti · táhněte pro koupi či přesun</div>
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
            <span className="flex items-center gap-1 font-bold">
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
        <div className={`${wide16 ? 'grid grid-cols-7 justify-items-center gap-x-1 gap-y-1' : land ? 'grid grid-cols-4 justify-items-center gap-x-1 gap-y-1' : 'flex justify-between gap-1 overflow-x-auto pb-1 scrollbar-thin sm:justify-start sm:gap-1.5'} ${hover === 'sell' ? 'rounded-lg ring-2 ring-red-400' : ''}`}>
          {shopFull.map((o) => {
            const def = ITEM_MAP[o.itemId];
            const afford = !!payPlan(run, offerCost(o));
            const isSel = sel?.kind === 'offer' && sel.uid === o.uid;
            const fuse = !o.sold && wouldFuse(run, o.itemId);
            return (
              <div key={o.uid} className="relative flex shrink-0 flex-col items-center">
                {o.sold ? (
                  <div className="flex items-center justify-center rounded-lg text-[10px] font-bold text-stone-500" style={{ width: offerPx, height: offerPx, border: '2px dashed #57534e' }}>
                    Prodáno
                  </div>
                ) : (
                  <div onPointerDown={(e) => startPointer(e, { kind: 'offer', uid: o.uid }, o.itemId, 1)} style={{ cursor: 'grab', touchAction: 'none', WebkitTouchCallout: 'none', opacity: drag?.active && drag.src.kind === 'offer' && drag.src.uid === o.uid ? 0.3 : 1 }}>
                    <ItemTile
                      def={def}
                      size={offerPx}
                      selected={isSel}
                      dim={!afford}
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
                {!o.sold && (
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
                <div className="mt-0.5 flex flex-wrap justify-center gap-x-1 text-[10px] font-bold leading-tight" style={{ color: afford ? '#fde68a' : '#a8a29e', maxWidth: offerPx + 8 }}>
                  {o.free ? <span className="rounded bg-emerald-500 px-1 text-[10px] font-bold text-white">ZDARMA</span> : <CostView cost={offerCost(o)} size={11} have={run} />}
                </div>
                <div className="truncate text-[9px] leading-tight" style={{ maxWidth: offerPx + 6, color: RARITY_COLOR[def.rarity] }}>
                  {def.name}
                </div>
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
          <div className="my-1 border-t border-amber-100/15" />
          <button className={`btn-gold pulse-glow w-full ${land ? '!py-2 !text-base' : 'px-3 py-2 text-base'}`} onClick={() => setConfirmFight(true)}>
            <UiIcon name="swords" size={18} /> Do boje!
          </button>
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

  const bg = { background: 'radial-gradient(ellipse at 50% 0%, #4a6b3a 0%, #2a3a22 45%, #1a1714 100%)' };
  if (wide16) {
    return (
      <div className="flex h-full flex-col overflow-hidden" style={bg}>
        {hudEl}
        <div className="flex min-h-0 flex-1 gap-2 p-1.5 pb-safe">
          <main className="flex min-h-0 shrink-0 flex-col items-center overflow-y-auto scrollbar-thin pt-2" style={{ width: slotPx * 4 + 76 }}>
            {fortEl}
          </main>
          <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-1.5">
            <footer className="parchment-dark flex min-h-0 flex-1 flex-col rounded-xl px-2 pb-1.5 pt-1" data-drop="sell">
              {marketHead}
              <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
                {offersEl}
                {(selOffer || selOwned) && <div className="parchment anim-in mx-auto mt-2 max-w-xl rounded-xl p-2.5 text-sm">{detail}</div>}
                {!selOffer && !selOwned && <>{idleInfo}</>}
              </div>
              {actionsEl}
            </footer>
            <div className="flex shrink-0 items-stretch gap-1.5">
              <div className="min-w-0 flex-1">
                <VillagePanel run={run} onChange={onRunChange} apply={apply} compact={midW < 340} />
              </div>
              <div ref={midRef} className="flex min-w-0 flex-1 flex-col items-center">
                {stashEl}
              </div>
            </div>
          </div>
        </div>
        {overlaysEl}
      </div>
    );
  }
  if (tall) {
    return (
      <div className="flex h-full flex-col overflow-hidden" style={bg}>
        {hudEl}
        <div className="flex min-h-0 flex-1 gap-2 p-1.5 pb-safe">
          <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-1.5 overflow-y-auto scrollbar-thin">
            <main className="flex shrink-0 flex-col items-center pt-2">{fortEl}</main>
            <div className="flex min-w-0 items-start gap-1.5">
              <div className="min-w-0 flex-1"><VillagePanel run={run} onChange={onRunChange} apply={apply} compact={midW < 340} /></div>
              <div ref={midRef} className="flex min-w-0 flex-1 flex-col items-center">{stashEl}</div>
            </div>
          </div>
          <footer className="parchment-dark flex min-h-0 shrink-0 flex-col rounded-xl px-2 pb-1.5 pt-1" data-drop="sell" style={{ width: marketW }}>
            {marketHead}
            <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
              {offersEl}
              {wide && (selOffer || selOwned) && <div className="parchment anim-in mt-2 rounded-xl p-2.5 text-sm">{detail}</div>}
              {wide && !selOffer && !selOwned && <>{idleInfo}</>}
            </div>
            {actionsEl}
          </footer>
        </div>
        {overlaysEl}
      </div>
    );
  }
  if (land) {
    return (
      <div className="flex h-full flex-col overflow-hidden" style={bg}>
        {hudEl}
        <div className="flex min-h-0 flex-1 gap-2 p-1.5 pb-safe">
          <main className="flex min-h-0 shrink-0 flex-col items-center overflow-y-auto scrollbar-thin pt-2" style={{ width: slotPx * 4 + 76 }}>{fortEl}</main>
          <div ref={midRef} className="flex min-h-0 min-w-0 flex-1 flex-col items-center gap-1.5 overflow-y-auto scrollbar-thin">
            <VillagePanel run={run} onChange={onRunChange} apply={apply} compact={midW < 340} />
            {stashEl}
          </div>
          <footer className="parchment-dark flex min-h-0 shrink-0 flex-col rounded-xl px-2 pb-1.5 pt-1" data-drop="sell" style={{ width: marketW }}>
            {marketHead}
            <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
              {offersEl}
              {wide && (selOffer || selOwned) && <div className="parchment anim-in mt-2 rounded-xl p-2.5 text-sm">{detail}</div>}
              {wide && !selOffer && !selOwned && <>{idleInfo}</>}
            </div>
            {actionsEl}
          </footer>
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
