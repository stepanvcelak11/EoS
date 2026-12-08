import { getSettings } from '../utils/settings';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SideBattleScene, sideFocus } from '../canvas/sideScene';
import { ITEM_MAP } from '../data/items';
import { NATION_MAP } from '../data/nations';
import { COMBAT_DT, Combat, OVERTIME_AT, type SideState } from '../engine/combat';
import { lifeLoss, playerSetup, type BattleOutcome } from '../engine/run';
import { sound, type SfxName } from '../engine/soundEngine';
import { fortPower } from '../engine/stats';
import type { RunState } from '../types/game';
import { hashString } from '../utils/rng';
import { Art, ItemDetail, ItemTile, Modal, SlotBadge, UiIcon } from './ui';
import type { LiveItem } from '../engine/combat';

interface Props {
  run: RunState;
  onFinish: (r: BattleOutcome) => void;
}

export default function BattleScreen({ run, onFinish }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const opp = run.opponent!;
  const seed = useMemo(() => hashString(`${run.runId}_${run.day}_${run.history.length}`), [run]);
  const combat = useMemo(() => new Combat(playerSetup(run), opp, seed), [run, opp, seed]);
  const [speed, setSpeed] = useState<number>(getSettings().battleSpeed);
  const [paused, setPaused] = useState(false);
  const [, setTick] = useState(0);
  const [done, setDone] = useState(false);
  const [info, setInfo] = useState<LiveItem | null>(null);
  const [intro, setIntro] = useState(getSettings().scoutReport);
  const [showFoe, setShowFoe] = useState(false);
  const sceneRef = useRef<SideBattleScene | null>(null);
  const viewRef = useRef({ scale: 1, ox: 0, oy: 0 });
  const speedRef = useRef(speed);
  const pausedRef = useRef(paused);
  speedRef.current = speed;
  pausedRef.current = paused || intro;

  const pColor = NATION_MAP[run.nationId]?.color ?? '#2563eb';
  const oNation = NATION_MAP[opp.nationId];
  const eColor = opp.isBoss ? '#1c1917' : oNation && oNation.color !== pColor ? oNation.color : '#7f1d1d';

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const r0 = cv.getBoundingClientRect();
    const scene = new SideBattleScene(seed, [pColor, eColor], r0.height > r0.width * 1.15);
    sceneRef.current = scene;
    const ctx = cv.getContext('2d')!;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let ui = 0;
    let seenEv = 0;
    let finishedFlag = false;
    const t0 = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!pausedRef.current && !combat.finished) {
        acc += dt * speedRef.current;
        let steps = 0;
        while (acc >= COMBAT_DT && steps < 20) {
          combat.step();
          acc -= COMBAT_DT;
          steps++;
        }
      }
      // zvuky nových událostí
      const sfx = new Set<SfxName>();
      for (; seenEv < combat.events.length; seenEv++) {
        const e = combat.events[seenEv];
        const def = ITEM_MAP[e.itemId];
        if (e.kinds.includes('DMG')) {
          if (def.tags.includes('ARTILLERY') || def.tags.includes('NAVAL')) sfx.add('siege');
          else if (def.tags.includes('MYSTIC')) sfx.add('arrow');
          else sfx.add('hit');
        }
        if (e.crit) sfx.add('thunder');
        if (e.kinds.includes('BURN')) sfx.add('fire');
        if (e.kinds.includes('HEAL') || e.kinds.includes('REGEN')) sfx.add('heal');
        if (e.kinds.includes('TRIGGER')) sfx.add('multicast');
      }
      [...sfx].slice(0, 3).forEach((s) => sound.play(s));
      // vykreslení
      const r = cv.getBoundingClientRect();
      const dpr = getSettings().lowGfx ? 1 : Math.min(2.5, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(r.width * dpr) || cv.height !== Math.round(r.height * dpr)) {
        cv.width = Math.max(1, Math.round(r.width * dpr));
        cv.height = Math.max(1, Math.round(r.height * dpr));
      }
      const f = sideFocus();
      const scale = Math.min(r.width / f.w, r.height / f.h);
      const ox = (r.width - f.w * scale) / 2 - f.x * scale;
      // na výšku posuneme scénu níž (nad ní je volné nebe pro hlášení)
      const oy = Math.max(0, (r.height - f.h * scale) * 0.5) - f.y * scale;
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * ox, dpr * oy);
      viewRef.current = { scale, ox, oy };
      scene.render(ctx, combat, (now - t0) / 1000, scale * dpr);
      ui += dt;
      if (ui > 0.1) {
        ui = 0;
        setTick((t) => t + 1);
      }
      if (combat.finished && !finishedFlag) {
        finishedFlag = true;
        if (combat.sides.some((x) => x.hp <= 0)) {
          sound.play('blast');
          setTimeout(() => sound.play('siege'), 180);
        }
        setTimeout(() => {
          setDone(true);
          sound.play(combat.winner === 0 ? 'victory' : 'defeat');
        }, 900 / Math.max(1, speedRef.current));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [combat, seed, pColor, eColor]);

  const me = combat.sides[0];
  const foe = combat.sides[1];
  const won = combat.winner === 0;
  const draw = combat.finished && combat.winner === null;
  const top = [...me.items].sort((a, b) => b.dealt - a.dealt).slice(0, 3);

  const finish = () =>
    onFinish({
      won,
      draw,
      damageDealt: Math.round(me.dealt),
      itemDamage: Object.fromEntries(me.items.filter((i) => i.dealt > 0).map((i) => [i.eff.item.uid, Math.round(i.dealt)])),
      opponentName: opp.name,
    });

  return (
    <div className="flex h-full flex-col overflow-hidden bg-stone-950">
      {/* horní lišta: životy */}
      <div className="parchment-dark z-10 grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-2 py-1.5 text-amber-50">
        <SideBar side={me} name={NATION_MAP[run.nationId]?.adjective ?? 'Vy'} flag={NATION_MAP[run.nationId]?.flag} color="#4ade80" />
        <div className="text-center">
          <div className="title-font text-lg font-bold leading-none">{Math.floor(combat.t)} s</div>
          {combat.t > OVERTIME_AT - 5 && !combat.finished && (
            <div className="text-[10px] font-bold text-red-400">{combat.t > OVERTIME_AT ? 'Vyčerpání zásob!' : 'Brzy vyčerpání'}</div>
          )}
        </div>
        <SideBar side={foe} name={opp.name} flag={oNation?.flag} color="#f87171" right />
      </div>

      {/* scéna */}
      <div className="relative min-h-0 flex-1">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full"
          onClick={(e) => {
            const sc = sceneRef.current;
            if (!sc) return;
            const r = e.currentTarget.getBoundingClientRect();
            const v = viewRef.current;
            const hit = sc.hitTest(combat, (e.clientX - r.left - v.ox) / v.scale, (e.clientY - r.top - v.oy) / v.scale);
            if (!hit) return;
            const it = combat.sides[hit.side].byIdx.get(hit.idx);
            if (it) {
              setInfo(it);
              setPaused(true);
            }
          }}
        />
        <div className="absolute bottom-2 right-2 z-10 flex gap-1" style={{ marginBottom: "env(safe-area-inset-bottom)" }}>
          {[1, 2, 4].map((s) => (
            <button key={s} className={`rounded-md px-2 py-1 text-xs font-bold ${speed === s ? 'bg-amber-400 text-stone-900' : 'bg-stone-900/70 text-amber-50'}`} style={{ border: '2px solid #1c1917' }} onClick={() => setSpeed(s)}>
              {s}×
            </button>
          ))}
          <button className="rounded-md bg-stone-900/70 px-2 py-1 text-amber-50" style={{ border: '2px solid #1c1917' }} onClick={() => setPaused((p) => !p)} aria-label={paused ? 'Pokračovat' : 'Pozastavit'}>
            <UiIcon name={paused ? 'play' : 'pause'} size={16} />
          </button>
          <button
            className="rounded-md bg-stone-900/70 px-2 py-1 text-amber-50"
            style={{ border: '2px solid #1c1917' }}
            onClick={() => {
              combat.runToEnd();
            }}
            aria-label="Přeskočit"
          >
            <UiIcon name="skip" size={16} />
          </button>
        </div>
        <button
          className="absolute bottom-2 left-2 z-10 flex items-center gap-1 rounded-md bg-stone-900/75 px-2 py-1 text-xs font-bold text-amber-50"
          style={{ border: '2px solid #1c1917', marginBottom: 'env(safe-area-inset-bottom)' }}
          onClick={() => {
            setShowFoe(true);
            setPaused(true);
          }}
        >
          <Art k="spyglass" size={16} /> Sestava soupeře
        </button>
        {opp.isBoss && <div className="absolute bottom-11 left-2 rounded bg-red-900/80 px-2 py-0.5 text-xs font-bold text-amber-100">ŠAMPION</div>}
      </div>


      {showFoe && (
        <Modal
          title={`Sestava: ${opp.name}`}
          onClose={() => {
            setShowFoe(false);
            setPaused(false);
          }}
        >
          <div className="text-xs text-stone-700">
            {oNation?.name} · úroveň {opp.level}
            {opp.player ? ` · den ${opp.player.day} · ${opp.player.wins} výher · ${opp.player.lives}♥` : ''}
          </div>
          <FortGrid
            side={foe}
            onInfo={(it) => {
              setShowFoe(false);
              setInfo(it);
            }}
          />
        </Modal>
      )}
      {intro && <ScoutModal run={run} combat={combat} onInfo={setInfo} onStart={() => { setIntro(false); sound.play('fanfare'); }} />}

      {info && (
        <Modal onClose={() => { setInfo(null); if (!intro) setPaused(false); }}>
          <ItemDetail def={info.eff.def} star={info.eff.item.star} eff={info.eff} footer={<div className="mt-2 text-xs text-stone-600">V tomto boji: {Math.round(info.dealt)} poškození, {info.fires}× výstřel.</div>} />
        </Modal>
      )}

      {done && (
        <div className="fixed inset-0 safe-fixed z-50 flex items-center justify-center bg-black/70 p-3">
          <div className="parchment anim-in max-h-full w-full max-w-md overflow-y-auto rounded-xl p-3 text-center scrollbar-thin">
            <div className="flex items-center justify-center gap-2">
              <Art k={won ? 'trophy' : draw ? 'shield' : 'heart'} size={44} />
              <h2 className="title-font text-3xl font-bold text-stone-900">{won ? 'Vítězství!' : draw ? 'Remíza' : 'Porážka'}</h2>
            </div>
            <p className="text-sm text-stone-700">
              {won ? `Pevnost ${opp.name} padla.` : draw ? 'Obě pevnosti vydržely stejně – ztrácíte 1 srdce.' : `Ztrácíte ${lifeLoss(run)} ${lifeLoss(run) === 1 ? 'srdce' : 'srdce'}.`}
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-md bg-stone-900/10 p-1">
                <div className="text-[11px] text-stone-600">Vaše poškození</div>
                <div className="font-bold">{Math.round(me.dealt)}</div>
              </div>
              <div className="rounded-md bg-stone-900/10 p-1">
                <div className="text-[11px] text-stone-600">Délka boje</div>
                <div className="font-bold">{Math.round(combat.t)} s</div>
              </div>
            </div>
            {top.length > 0 && (
              <div className="mt-2 text-left">
                <div className="text-xs font-bold text-stone-700">Nejlepší předměty</div>
                {top.map((it) => (
                  <div key={it.eff.idx} className="flex items-center gap-2 text-sm">
                    <Art k={it.eff.def.art} size={22} /> {it.eff.def.name} – {Math.round(it.dealt)} poškození, {it.fires}× výstřel
                  </div>
                ))}
              </div>
            )}
            <button className="btn-gold mt-2 w-full text-lg" onClick={finish}>
              <UiIcon name="continue" size={18} /> Pokračovat
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function SideBar({ side, name, flag, color, right = false }: { side: SideState; name: string; flag?: string; color: string; right?: boolean }) {
  const frac = Math.max(0, side.hp / side.maxHp);
  const sh = Math.min(1, side.shield / side.maxHp);
  return (
    <div className={`min-w-0 ${right ? 'text-right' : ''}`}>
      <div className={`flex items-center gap-1 ${right ? 'flex-row-reverse' : ''}`}>
        {flag && <Art k={`flag:${flag}`} size={20} />}
        <span className="truncate text-xs font-bold">{name}</span>
      </div>
      <div className="relative mt-0.5 h-3.5 overflow-hidden rounded bg-stone-800" style={{ border: '1.5px solid #0c0a09' }}>
        <div className="absolute inset-y-0 transition-all" style={{ [right ? 'right' : 'left']: 0, width: `${frac * 100}%`, background: color }} />
        {sh > 0 && <div className="absolute inset-y-0 opacity-70" style={{ [right ? 'right' : 'left']: 0, width: `${sh * 100}%`, background: 'repeating-linear-gradient(90deg,#bfdbfe 0 4px,#93c5fd 4px 8px)', height: '40%' }} />}
        <div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-white" style={{ textShadow: '0 1px 0 #000' }}>
          {Math.max(0, Math.ceil(side.hp))} / {side.maxHp}
        </div>
      </div>
      <div className={`mt-0.5 flex gap-1.5 text-[10px] font-bold ${right ? 'justify-end' : ''}`}>
        {side.shield > 0 && <StatusPip icon="shield" v={side.shield} />}
        {side.burn > 0 && <StatusPip icon="burn" v={side.burn} />}
        {side.poison > 0 && <StatusPip icon="poison" v={side.poison} />}
        {side.regen > 0 && <StatusPip icon="regen" v={side.regen} />}
      </div>
    </div>
  );
}

function StatusPip({ icon, v }: { icon: string; v: number }) {
  return (
    <span className="flex items-center gap-0.5">
      <Art k={icon} size={13} />
      {Math.round(v)}
    </span>
  );
}


function ScoutModal({ run, combat, onStart, onInfo }: { run: RunState; combat: Combat; onStart: () => void; onInfo: (it: LiveItem) => void }) {
  const opp = run.opponent!;
  const n = NATION_MAP[opp.nationId];
  const pw = (s: SideState) => fortPower({ slots: s.setup.slots, unlocked: s.setup.unlocked, nationId: s.setup.nationId, perks: s.setup.perks, gold: s.setup.gold });
  const mine = pw(combat.sides[0]) + combat.sides[0].maxHp * 0.02;
  const theirs = pw(combat.sides[1]) + combat.sides[1].maxHp * 0.02;
  const ratio = mine / Math.max(1, mine + theirs);
  const verdict = ratio > 0.6 ? ['Slabý soupeř', '#16a34a'] : ratio > 0.45 ? ['Vyrovnaný boj', '#ca8a04'] : ratio > 0.33 ? ['Silný soupeř', '#ea580c'] : ['Smrtelné nebezpečí', '#dc2626'];
  const items = combat.sides[1].items;
  return (
    <div className="fixed inset-0 safe-fixed z-50 flex items-center justify-center bg-black/70 p-3">
      <div className="parchment anim-in max-h-full w-full max-w-md overflow-y-auto rounded-xl p-3 scrollbar-thin">
        <div className="text-center text-[11px] font-bold uppercase tracking-wider text-stone-600">Hlášení zvědů · Den {run.day} · soupeř je hráč ve stejném dni</div>
        <div className="mt-1 flex items-center justify-center gap-2">
          {n && <Art k={`flag:${n.flag}`} size={34} />}
          <div>
            <div className="title-font text-xl font-bold leading-tight text-stone-900">{opp.name}</div>
            <div className="text-xs text-stone-700">
              {n?.name ?? ''} · úroveň {opp.level} · {combat.sides[1].maxHp} životů {opp.isBoss ? '· ŠAMPION' : ''}
            </div>
            {opp.player && (
              <div className="text-xs font-bold text-stone-800">
                Den {opp.player.day} · bilance {opp.player.wins} {opp.player.wins === 1 ? 'výhra' : opp.player.wins >= 2 && opp.player.wins <= 4 ? 'výhry' : 'výher'} · {opp.player.lives}♥
              </div>
            )}
          </div>
        </div>
        <div className="mt-2">
          <div className="flex justify-between text-[11px] font-bold text-stone-700">
            <span>Vaše síla</span>
            <span style={{ color: verdict[1] }}>{verdict[0]}</span>
            <span>Nepřítel</span>
          </div>
          <div className="mt-0.5 flex h-3 overflow-hidden rounded" style={{ border: '1.5px solid #1c1917' }}>
            <div style={{ width: `${ratio * 100}%`, background: 'linear-gradient(180deg,#4ade80,#15803d)' }} />
            <div className="flex-1" style={{ background: 'linear-gradient(180deg,#f87171,#991b1b)' }} />
          </div>
        </div>
        <div className="mt-2 text-xs font-bold text-stone-700">Sestava soupeře ({items.length} předmětů)</div>
        <FortGrid side={combat.sides[1]} onInfo={onInfo} />
        <div className="mt-1 text-[10px] text-stone-600">Klepněte na předmět pro podrobnosti.</div>
        <button className="btn-gold mt-3 w-full text-lg" onClick={onStart}>
          <Art k="swords" size={20} /> Do boje!
        </button>
      </div>
    </div>
  );
}

const FLOORS = ['Přízemí', 'Hradby', 'Věž'];

/** Pevnost strany jako mřížka 3 × 4 – stejně jako vlastní pevnost v obchodě */
function FortGrid({ side, onInfo }: { side: SideState; onInfo: (it: LiveItem) => void }) {
  const { slots, unlocked } = side.setup;
  return (
    <div className="mt-1 flex flex-col gap-1 rounded-lg p-1.5" style={{ background: 'linear-gradient(180deg,#78716c,#57534e)', border: '2px solid #1c1917' }}>
      {[2, 1, 0].map((floor) => (
        <div key={floor} className="flex items-center gap-1">
          <div className="w-3 text-[8px] font-bold uppercase text-amber-100/70" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>
            {FLOORS[floor]}
          </div>
          <div className="grid flex-1 grid-cols-4 gap-1">
            {[0, 1, 2, 3].map((col) => {
              const idx = floor * 4 + col;
              const it = side.byIdx.get(idx);
              const slot = slots[idx];
              const locked = idx >= unlocked;
              return (
                <div key={col} className="relative flex aspect-square items-center justify-center rounded-md" style={{ background: locked ? 'rgba(0,0,0,0.35)' : 'rgba(0,0,0,0.18)', border: '1.5px dashed rgba(255,255,255,0.18)' }}>
                  {it ? (
                    <button className="h-full w-full" onClick={() => onInfo(it)}>
                      <ItemTile item={it.eff.item} size={52} />
                    </button>
                  ) : locked ? (
                    <UiIcon name="lock" size={14} className="text-stone-300/60" />
                  ) : null}
                  {slot && slot.type !== 'NORMAL' && (
                    <span className="pointer-events-none absolute -right-1 -top-1">
                      <SlotBadge type={slot.type} size={16} />
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
