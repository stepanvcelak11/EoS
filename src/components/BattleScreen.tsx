import { useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, ChevronDown, ChevronUp, FastForward, Pause, Play, SkipForward } from 'lucide-react';
import { BattleRenderer } from '../canvas/battleRenderer';
import { STATUS_ICON, STATUS_LABEL } from '../data/buildings';
import { NATION_MAP } from '../data/nations';
import { Battle, DT, type MeterEntry } from '../engine/battleEngine';
import { createBattleSetup } from '../engine/battleSetup';
import { sound, type SfxName } from '../engine/soundEngine';
import type { RunState, StatusType } from '../types/game';

export interface BattleResult {
  won: boolean;
  damageDealt: number;
  bestHit: number;
  duration: number;
  opponentName: string;
  multicasts: number;
  statuses: Record<StatusType, number>;
  top: MeterEntry[];
}

interface Props {
  run: RunState;
  onFinish: (r: BattleResult) => void;
}

export default function BattleScreen({ run, onFinish }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const opp = run.opponent!;
  const battle = useMemo(() => new Battle(createBattleSetup(run, opp)), [run, opp]);
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const [meterOpen, setMeterOpen] = useState(window.innerWidth > 768);
  const [, setTick] = useState(0);
  const [result, setResult] = useState<BattleResult | null>(null);
  const speedRef = useRef(speed);
  const pausedRef = useRef(paused);
  speedRef.current = speed;
  pausedRef.current = paused;

  const playerColor = NATION_MAP[run.nationId]?.color ?? '#2563eb';
  const enemyColor = opp.isBoss ? '#a16207' : NATION_MAP[opp.nationId]?.color && NATION_MAP[opp.nationId].color !== playerColor ? NATION_MAP[opp.nationId].color : '#7f1d1d';

  useEffect(() => {
    if (!canvasRef.current) return;
    const renderer = new BattleRenderer(canvasRef.current, [playerColor, enemyColor]);
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let uiTimer = 0;
    let done = false;
    const t0 = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!pausedRef.current && !battle.finished) {
        acc += dt * speedRef.current;
        let steps = 0;
        while (acc >= DT && steps < 12) {
          battle.step();
          acc -= DT;
          steps++;
        }
        if (steps >= 12) acc = 0;
      }
      // zvuky
      if (battle.sounds.length) {
        const uniq = [...new Set(battle.sounds)].slice(0, 4);
        battle.sounds.length = 0;
        for (const s of uniq) sound.play(s as SfxName);
      }
      renderer.render(battle, (now - t0) / 1000);
      uiTimer += dt;
      if (uiTimer > 0.25) {
        uiTimer = 0;
        setTick((t) => t + 1);
      }
      if (battle.finished && !done) {
        done = true;
        const won = battle.winner === 0;
        sound.play(won ? 'victory' : 'defeat');
        setTimeout(() => {
          setResult({
            won,
            damageDealt: battle.totalDamage[0],
            bestHit: battle.bestHit,
            duration: battle.time,
            opponentName: opp.name,
            multicasts: battle.multicasts[0],
            statuses: { ...battle.statusApplied[0] },
            top: battle.topMeter(0, 5),
          });
        }, 900);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      renderer.destroy();
    };
  }, [battle, playerColor, enemyColor, opp.name]);

  const skip = () => {
    battle.runToEnd();
  };

  const tc0 = battle.tc[0];
  const tc1 = battle.tc[1];
  const top0 = battle.topMeter(0, 6);
  const top1 = battle.topMeter(1, 3);
  const maxDmg = Math.max(1, ...top0.map((m) => m.damage + m.healing));
  const statuses = battle.statusApplied[0];

  return (
    <div className="relative flex h-full flex-col bg-stone-900">
      <header className="parchment-dark z-10 grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-2 py-1.5 text-amber-50">
        <div className="min-w-0">
          <div className="truncate text-sm font-bold">{NATION_MAP[run.nationId]?.name}</div>
          <HpBar frac={tc0.hp / tc0.maxHp} color="#22c55e" label={`${Math.max(0, Math.ceil(tc0.hp))}`} />
        </div>
        <div className="text-center">
          <div className="title-font text-lg font-bold leading-none">{Math.floor(battle.time)} s</div>
          <div className="text-[10px] text-amber-200/70">Den {run.day}</div>
        </div>
        <div className="min-w-0 text-right">
          <div className="truncate text-sm font-bold" style={{ color: opp.isBoss ? '#fbbf24' : undefined }}>
            {opp.isGhost ? '👻 ' : opp.isBoss ? '👑 ' : ''}
            {opp.name}
          </div>
          <HpBar frac={tc1.hp / tc1.maxHp} color="#ef4444" label={`${Math.max(0, Math.ceil(tc1.hp))}`} reverse />
        </div>
      </header>

      <div className="relative min-h-0 flex-1">
        <canvas ref={canvasRef} className="h-full w-full" />

        {/* ovládání rychlosti */}
        <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1 rounded-lg bg-stone-900/80 p-1">
          <button className={paused ? 'btn-gold px-2 py-1' : 'btn-stone px-2 py-1'} onClick={() => setPaused((p) => !p)} aria-label="Pauza">
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
          {[1, 2, 4].map((s) => (
            <button
              key={s}
              className={speed === s && !paused ? 'btn-gold px-2.5 py-1 text-sm' : 'btn-stone px-2.5 py-1 text-sm'}
              onClick={() => {
                setSpeed(s);
                setPaused(false);
              }}
            >
              {s === 4 ? <FastForward size={14} /> : null}
              {s}×
            </button>
          ))}
          <button className="btn-stone px-2 py-1 text-sm" onClick={skip} disabled={battle.finished} aria-label="Přeskočit">
            <SkipForward size={16} />
          </button>
        </div>

        {/* měřič synergií a poškození */}
        <div className="absolute right-2 top-2 w-60 max-w-[70vw] rounded-lg bg-stone-900/85 text-amber-50 shadow-lg" style={{ border: '2px solid #0c0a09' }}>
          <button className="flex w-full items-center justify-between px-2 py-1 text-sm font-bold" onClick={() => setMeterOpen((o) => !o)}>
            <span className="flex items-center gap-1">
              <BarChart3 size={14} /> Měřič synergií
            </span>
            {meterOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          {meterOpen && (
            <div className="space-y-1 px-2 pb-2 text-xs">
              {top0.length === 0 && <div className="text-amber-200/60">Čekání na první střet…</div>}
              {top0.map((m) => (
                <div key={m.srcId}>
                  <div className="flex justify-between gap-1">
                    <span className="truncate">
                      {m.icon} {m.name}
                    </span>
                    <span className="shrink-0 font-bold">
                      {Math.round(m.damage)}
                      {m.healing > 0 && <span className="text-green-400"> +{Math.round(m.healing)}</span>}
                    </span>
                  </div>
                  <div className="flex h-1.5 overflow-hidden rounded bg-stone-700">
                    <div className="bg-amber-400" style={{ width: `${(m.damage / maxDmg) * 100}%` }} />
                    <div className="bg-green-500" style={{ width: `${(m.healing / maxDmg) * 100}%` }} />
                  </div>
                </div>
              ))}
              <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 border-t border-stone-700 pt-1">
                {(Object.keys(statuses) as StatusType[])
                  .filter((s) => statuses[s] > 0)
                  .map((s) => (
                    <span key={s} title={STATUS_LABEL[s]}>
                      {STATUS_ICON[s]} {Math.round(statuses[s])}
                    </span>
                  ))}
                {battle.multicasts[0] > 0 && <span className="text-fuchsia-300">✨ Multicast ×{battle.multicasts[0]}</span>}
              </div>
              {top1.length > 0 && (
                <div className="border-t border-stone-700 pt-1 text-red-300/80">
                  Nepřítel: {top1.map((m) => `${m.icon} ${Math.round(m.damage)}`).join(' · ')}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {result && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/60 p-3">
          <div className="parchment anim-in w-full max-w-md rounded-xl p-4 text-center">
            <div className="text-5xl">{result.won ? '🏆' : '💀'}</div>
            <h2 className={`title-font text-3xl font-bold ${result.won ? 'text-amber-700' : 'text-red-800'}`}>{result.won ? 'Vítězství!' : 'Porážka'}</h2>
            <p className="text-sm text-stone-700">
              {result.won ? `Porazili jste: ${result.opponentName}` : `Podlehli jste: ${result.opponentName}`} · {Math.round(result.duration)} s
            </p>
            <div className="mt-3 grid grid-cols-3 gap-1 text-xs">
              <div className="rounded bg-stone-900/10 p-1.5">
                <div className="text-stone-600">Poškození</div>
                <div className="text-base font-bold">{Math.round(result.damageDealt).toLocaleString('cs-CZ')}</div>
              </div>
              <div className="rounded bg-stone-900/10 p-1.5">
                <div className="text-stone-600">Nejsilnější úder</div>
                <div className="text-base font-bold">{Math.round(result.bestHit)}</div>
              </div>
              <div className="rounded bg-stone-900/10 p-1.5">
                <div className="text-stone-600">Multicasty</div>
                <div className="text-base font-bold">{result.multicasts}</div>
              </div>
            </div>
            {result.top.length > 0 && (
              <div className="mt-2 rounded bg-stone-900/10 p-2 text-left text-xs">
                <div className="mb-1 font-bold">Kdo nesl bitvu:</div>
                {result.top.slice(0, 3).map((m, i) => (
                  <div key={m.srcId}>
                    {['🥇', '🥈', '🥉'][i]} {m.icon} {m.name} – {Math.round(m.damage)} poškození
                    {m.healing > 0 ? `, ${Math.round(m.healing)} léčení` : ''} · {m.kills} zabití
                  </div>
                ))}
              </div>
            )}
            {!result.won && <p className="mt-2 text-sm font-bold text-red-800">Prestiž −{Math.round((10 + run.day * 2) * (NATION_MAP[run.nationId]?.prestigeLossMultiplier ?? 1))}</p>}
            <button className="btn-gold mt-4 w-full text-lg" onClick={() => onFinish(result)}>
              Pokračovat
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function HpBar({ frac, color, label, reverse }: { frac: number; color: string; label: string; reverse?: boolean }) {
  return (
    <div className="relative mt-0.5 h-3.5 overflow-hidden rounded bg-stone-700" style={{ border: '1.5px solid #0c0a09' }}>
      <div
        className="absolute inset-y-0 transition-all"
        style={{ width: `${Math.max(0, Math.min(1, frac)) * 100}%`, background: color, [reverse ? 'right' : 'left']: 0 }}
      />
      <div className="absolute inset-0 text-center text-[10px] font-bold leading-[12px] text-white">🏰 {label}</div>
    </div>
  );
}
