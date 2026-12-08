import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Coins, Heart, Info, LogOut, RefreshCw, Sparkles, Swords, Trophy, Volume2, VolumeX, X } from 'lucide-react';
import { KingdomRenderer, type KingdomView } from '../canvas/kingdomRenderer';
import { NATION_MAP } from '../data/nations';
import {
  AGE_NAMES,
  AGE_ROMAN,
  AGE_THRESHOLDS,
  ENDLESS_GOAL,
  REROLL_COST,
  WIN_GOAL,
  XP_COST,
  buyCard,
  buyXp,
  canDropOn,
  computeIncome,
  isNodeUnlocked,
  moveBuilding,
  placeInventory,
  reroll,
  sellBuilding,
  setLane,
  type ActionResult,
} from '../engine/shopEngine';
import { sound } from '../engine/soundEngine';
import type { CardKind, Lane, RunState } from '../types/game';
import Inspector, { type InspectTarget } from './Inspector';
import { CardFace, Modal } from './ui';
import { HelpContent } from './HelpContent';

interface Props {
  run: RunState;
  muted: boolean;
  onToggleMute: () => void;
  onRunChange: (r: RunState) => void;
  onStartBattle: () => void;
  onAbandon: () => void;
}

interface Armed {
  source: 'SHOP' | 'INV';
  uid: string;
  kind: CardKind;
  defId: string;
  price: number;
  tier: number;
}

interface Toast {
  id: number;
  text: string;
  kind: 'ok' | 'err' | 'gold';
}

export default function ShopScreen({ run, muted, onToggleMute, onRunChange, onStartBattle, onAbandon }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<KingdomRenderer | null>(null);
  const [armed, setArmed] = useState<Armed | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [movingId, setMovingId] = useState<string | null>(null);
  const [draggingBuilding, setDraggingBuilding] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ armed: Armed; x: number; y: number; active: boolean } | null>(null);
  const [hoverNode, setHoverNode] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [showHelp, setShowHelp] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const toastId = useRef(0);
  const runRef = useRef(run);
  runRef.current = run;

  const nation = NATION_MAP[run.nationId];

  const toast = useCallback((text: string, kind: Toast['kind'] = 'ok') => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-3), { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600);
  }, []);

  const handle = useCallback(
    (res: ActionResult) => {
      if (res.sound) sound.play(res.sound);
      if (res.message) toast(res.message, res.ok ? (res.fusedTier ? 'gold' : 'ok') : 'err');
      if (res.ok) onRunChange(res.state);
      return res.ok;
    },
    [onRunChange, toast],
  );

  const place = useCallback(
    (a: Armed, nodeId: string) => {
      const r = runRef.current;
      const res = a.source === 'SHOP' ? buyCard(r, a.uid, nodeId) : placeInventory(r, a.uid, nodeId);
      if (handle(res)) {
        setArmed(null);
        const b = res.state.buildings.find((x) => x.nodeId === nodeId);
        if (b) {
          setSelectedId(b.instanceId);
          setSelectedNode(null);
        }
      }
    },
    [handle],
  );

  // --- valid nodes
  const validNodeIds = useMemo(() => {
    const a = drag?.armed ?? armed;
    if (a) return new Set(run.nodes.filter((n) => canDropOn(run, a.kind, a.defId, n.id)).map((n) => n.id));
    const mv = draggingBuilding ?? movingId;
    if (mv) {
      const b = run.buildings.find((x) => x.instanceId === mv);
      return new Set(run.nodes.filter((n) => isNodeUnlocked(run, n) && n.id !== b?.nodeId).map((n) => n.id));
    }
    return null;
  }, [armed, drag, movingId, draggingBuilding, run]);

  // --- renderer setup
  const cbRef = useRef({
    onNodeTap: (_n: string | null) => {},
    onBuildingDrop: (_i: string, _n: string | null) => {},
    onBuildingDragStart: (_i: string) => {},
  });
  cbRef.current.onNodeTap = (nodeId) => {
    const r = runRef.current;
    if (armed) {
      if (nodeId) place(armed, nodeId);
      else setArmed(null);
      return;
    }
    if (movingId) {
      if (nodeId) handle(moveBuilding(r, movingId, nodeId));
      setMovingId(null);
      return;
    }
    if (!nodeId) {
      setSelectedId(null);
      setSelectedNode(null);
      setSheetOpen(false);
      return;
    }
    sound.play('click');
    const b = r.buildings.find((x) => x.nodeId === nodeId);
    if (b) {
      setSelectedId(b.instanceId === selectedId ? null : b.instanceId);
      setSelectedNode(null);
      setSheetOpen(b.instanceId !== selectedId);
    } else {
      setSelectedId(null);
      setSelectedNode(nodeId);
      setSheetOpen(true);
    }
  };
  cbRef.current.onBuildingDrop = (instanceId, nodeId) => {
    setDraggingBuilding(null);
    setHoverNode(null);
    if (nodeId) {
      const ok = handle(moveBuilding(runRef.current, instanceId, nodeId));
      if (ok) setSelectedId(instanceId);
    }
  };
  cbRef.current.onBuildingDragStart = (instanceId) => {
    setDraggingBuilding(instanceId);
    setSelectedId(instanceId);
    setArmed(null);
  };

  useEffect(() => {
    if (!canvasRef.current) return;
    const r = new KingdomRenderer(canvasRef.current, {
      onNodeTap: (n) => cbRef.current.onNodeTap(n),
      onBuildingDrop: (i, n) => cbRef.current.onBuildingDrop(i, n),
      onBuildingDragStart: (i) => cbRef.current.onBuildingDragStart(i),
    });
    rendererRef.current = r;
    r.start();
    return () => r.destroy();
  }, []);

  useEffect(() => {
    const a = drag?.active ? drag.armed : armed;
    const view: KingdomView = {
      run,
      nationColor: nation?.color ?? '#2563eb',
      selectedInstanceId: selectedId,
      validNodeIds,
      hoverNodeId: drag?.active || draggingBuilding ? hoverNode : null,
      previewSupportId: a && a.kind === 'BUILDING' ? a.defId : null,
      movingInstanceId: movingId,
    };
    rendererRef.current?.setView(view);
  }, [run, selectedId, validNodeIds, hoverNode, drag, armed, movingId, draggingBuilding, nation]);

  // --- drag from cards (pointer events, funguje myší i dotykem)
  useEffect(() => {
    if (!drag) return;
    const move = (e: PointerEvent) => {
      setDrag((d) => {
        if (!d) return d;
        const active = d.active || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8;
        return active ? { ...d, x: e.clientX, y: e.clientY, active } : d;
      });
      setHoverNode(rendererRef.current?.nodeAtClient(e.clientX, e.clientY) ?? null);
    };
    const up = (e: PointerEvent) => {
      const d = drag;
      setDrag(null);
      setHoverNode(null);
      if (!d) return;
      if (d.active) {
        const nodeId = rendererRef.current?.nodeAtClient(e.clientX, e.clientY);
        if (nodeId) place(d.armed, nodeId);
      } else {
        // klepnutí = výběr karty
        sound.play('click');
        setArmed((cur) => (cur && cur.uid === d.armed.uid ? null : d.armed));
        setSelectedId(null);
        setSelectedNode(null);
        setMovingId(null);
        setSheetOpen(true);
      }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [drag, place]);

  const startCardDrag = (e: React.PointerEvent, a: Armed) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    sound.unlock();
    setDrag({ armed: a, x: e.clientX, y: e.clientY, active: false });
  };

  const inspectTarget: InspectTarget = armed
    ? { type: 'CARD', kind: armed.kind, defId: armed.defId, price: armed.price, tier: armed.tier }
    : selectedId
      ? { type: 'BUILDING', instanceId: selectedId }
      : selectedNode
        ? { type: 'NODE', nodeId: selectedNode }
        : { type: 'OVERVIEW' };

  const income = computeIncome(run);
  const xpNext = run.age < 4 ? AGE_THRESHOLDS[run.age] : AGE_THRESHOLDS[3];
  const xpPrev = AGE_THRESHOLDS[run.age - 1];
  const xpFrac = run.age >= 4 ? 1 : (run.xp - xpPrev) / (xpNext - xpPrev);
  const goal = run.endless ? ENDLESS_GOAL : WIN_GOAL;
  const freeReroll = run.freeRerollsLeft > 0;

  const inspector = (
    <Inspector
      run={run}
      target={inspectTarget}
      moving={!!movingId}
      onLane={(id, lane: Lane) => {
        sound.play('click');
        onRunChange(setLane(run, id, lane));
      }}
      onSell={(id) => {
        if (handle(sellBuilding(run, id))) setSelectedId(null);
      }}
      onMove={(id) => {
        sound.play('click');
        setMovingId((m) => (m === id ? null : id));
        setSheetOpen(false);
      }}
    />
  );

  return (
    <div className="flex h-full flex-col bg-stone-900">
      {/* ---------------- HUD */}
      <header className="parchment-dark z-20 flex flex-wrap items-center gap-x-3 gap-y-1 px-2 py-1.5 text-amber-50">
        <div className="flex items-center gap-2">
          <span className="inline-block h-5 w-3.5 rounded-sm" style={{ background: nation?.color, border: '2px solid #0c0a09' }} />
          <span className="title-font font-bold">Den {run.day}</span>
          {run.endless && <span className="rounded bg-purple-700 px-1.5 text-xs font-bold">Nekonečný</span>}
        </div>
        <div className="flex min-w-[130px] flex-col">
          <span className="text-[11px] leading-tight">
            Věk {AGE_ROMAN[run.age]}: <b>{AGE_NAMES[run.age]}</b> {run.age < 4 && <span className="text-amber-200/70">({run.xp}/{xpNext} XP)</span>}
          </span>
          <div className="h-1.5 w-full overflow-hidden rounded bg-stone-700">
            <div className="h-full bg-sky-400 transition-all" style={{ width: `${Math.min(100, xpFrac * 100)}%` }} />
          </div>
        </div>
        <div className="flex items-center gap-1 font-bold text-amber-300" title="Zlato">
          <Coins size={18} /> {run.gold}
          <span className="text-xs font-normal text-amber-200/70">(+{income.total}/den)</span>
        </div>
        <div className="flex items-center gap-1 font-bold text-yellow-300" title="Trofeje">
          <Trophy size={18} /> {run.trophies}/{goal}
        </div>
        <div className="flex items-center gap-1 font-bold text-rose-300" title="Prestiž">
          <Heart size={18} /> {run.prestige}
        </div>
        <div className="ml-auto flex items-center gap-1">
          <button className="btn-stone px-2 py-1 md:hidden" onClick={() => { setSheetOpen(true); setArmed(null); setSelectedId(null); setSelectedNode(null); }} aria-label="Přehled">
            <Info size={16} />
          </button>
          <button className="btn-stone px-2 py-1" onClick={() => setShowHelp(true)} aria-label="Nápověda">
            <BookOpen size={16} />
          </button>
          <button className="btn-stone px-2 py-1" onClick={onToggleMute} aria-label="Zvuk">
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          <button className="btn-stone px-2 py-1" onClick={() => setShowMenu(true)} aria-label="Nabídka">
            <LogOut size={16} />
          </button>
        </div>
      </header>

      {/* ---------------- Hlavní část */}
      <div className="relative flex min-h-0 flex-1">
        <div className="relative min-w-0 flex-1">
          <canvas ref={canvasRef} className="h-full w-full" />
          {(armed || movingId) && (
            <div className="pointer-events-none absolute left-1/2 top-2 -translate-x-1/2 rounded-full bg-stone-900/85 px-3 py-1 text-center text-sm font-bold text-amber-100">
              {armed ? 'Klepněte na zvýrazněné pole' : 'Klepněte na pole pro přesun'}
            </div>
          )}
          <div className="pointer-events-none absolute bottom-2 left-2 flex flex-col gap-1">
            {toasts.map((t) => (
              <div
                key={t.id}
                className="anim-in max-w-xs rounded-md px-3 py-1.5 text-sm font-bold shadow-lg"
                style={{
                  background: t.kind === 'err' ? '#7f1d1d' : t.kind === 'gold' ? 'linear-gradient(90deg,#f59e0b,#fbbf24)' : '#14532d',
                  color: t.kind === 'gold' ? '#292524' : '#fef3c7',
                  border: '2px solid #0c0a09',
                }}
              >
                {t.text}
              </div>
            ))}
          </div>
        </div>
        {/* panel inspektoru – desktop */}
        <aside className="parchment hidden w-80 shrink-0 overflow-y-auto p-3 scrollbar-thin md:block" style={{ borderRadius: 0, borderTop: 0, borderBottom: 0 }}>
          {inspector}
        </aside>
        {/* spodní list – mobil */}
        {sheetOpen && (
          <div className="parchment anim-in absolute inset-x-0 bottom-0 z-30 max-h-[62%] overflow-y-auto rounded-t-2xl p-3 pt-7 scrollbar-thin md:hidden">
            <button className="absolute right-2 top-1.5 rounded-full p-1" onClick={() => setSheetOpen(false)} aria-label="Zavřít">
              <X size={20} />
            </button>
            {inspector}
          </div>
        )}
      </div>

      {/* ---------------- Obchod */}
      <footer className="parchment-dark z-20 p-2">
        {run.inventory.length > 0 && (
          <div className="mb-1.5 flex items-center gap-2 overflow-x-auto scrollbar-thin">
            <span className="shrink-0 text-xs font-bold uppercase text-amber-200">Zásoby:</span>
            {run.inventory.map((it) => {
              const a: Armed = { source: 'INV', uid: it.uid, kind: it.kind, defId: it.defId, price: 0, tier: it.tier };
              return (
                <div key={it.uid} className="h-[62px] w-[104px] shrink-0 cursor-grab touch-none" onPointerDown={(e) => startCardDrag(e, a)}>
                  <CardFace kind={it.kind} defId={it.defId} price={0} free tier={it.tier} selected={armed?.uid === it.uid} compact />
                </div>
              );
            })}
          </div>
        )}
        <div className="flex flex-col items-stretch gap-1.5 sm:flex-row sm:gap-2">
          <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto pb-0.5 scrollbar-thin sm:grid sm:grid-cols-5 sm:overflow-visible">
            {run.shop.map((c) => {
              const a: Armed = { source: 'SHOP', uid: c.uid, kind: c.kind, defId: c.defId, price: c.price, tier: 1 };
              const affordable = run.gold >= c.price;
              return (
                <div
                  key={c.uid}
                  className={`h-[100px] w-[92px] shrink-0 touch-none sm:h-[118px] sm:w-auto sm:min-w-0 ${c.sold ? 'pointer-events-none' : 'cursor-grab'}`}
                  onPointerDown={(e) => !c.sold && startCardDrag(e, a)}
                >
                  <CardFace kind={c.kind} defId={c.defId} price={c.price} sold={c.sold} disabled={!affordable} selected={armed?.uid === c.uid} />
                </div>
              );
            })}
          </div>
          <div className="flex shrink-0 flex-row gap-1 sm:w-[132px] sm:flex-col">
            <button
              className="btn-stone flex-1 px-1 py-1.5 text-xs sm:text-sm"
              disabled={!freeReroll && run.gold < REROLL_COST}
              onClick={() => {
                sound.play('reroll');
                const res = reroll(run);
                if (res.ok) {
                  onRunChange(res.state);
                  setArmed(null);
                } else handle(res);
              }}
            >
              <RefreshCw size={14} /> Přehodit {freeReroll ? `(zdarma ×${run.freeRerollsLeft})` : `(${REROLL_COST}🪙)`}
            </button>
            <button className="btn-stone flex-1 px-1 py-1.5 text-xs sm:text-sm" disabled={run.age >= 4 || run.gold < XP_COST} onClick={() => handle(buyXp(run))}>
              <Sparkles size={14} /> {run.age >= 4 ? 'Max. věk' : `+4 XP (${XP_COST}🪙)`}
            </button>
            <button
              className="btn-gold flex-[1.4] px-1 py-1.5 text-sm sm:text-base"
              onClick={() => {
                sound.play('click');
                onStartBattle();
              }}
            >
              <Swords size={16} /> Do boje!
            </button>
          </div>
        </div>
      </footer>

      {/* duch tažené karty */}
      {drag?.active && (
        <div className="pointer-events-none fixed z-50 h-[96px] w-[96px] -translate-x-1/2 -translate-y-1/2 rotate-3 opacity-90" style={{ left: drag.x, top: drag.y }}>
          <CardFace kind={drag.armed.kind} defId={drag.armed.defId} price={drag.armed.price} tier={drag.armed.tier} selected compact />
        </div>
      )}

      {showHelp && (
        <Modal onClose={() => setShowHelp(false)} title="Jak hrát" wide>
          <HelpContent />
        </Modal>
      )}
      {showMenu && (
        <Modal onClose={() => setShowMenu(false)} title="Nabídka">
          <p className="text-sm">Výprava se automaticky ukládá po každé akci. Můžete se kdykoliv vrátit.</p>
          <div className="mt-4 flex flex-col gap-2">
            <button className="btn-gold" onClick={() => setShowMenu(false)}>
              Pokračovat ve hře
            </button>
            <button
              className="btn-red"
              onClick={() => {
                setShowMenu(false);
                onAbandon();
              }}
            >
              <LogOut size={16} /> Vzdát výpravu a zapsat do Síně slávy
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
