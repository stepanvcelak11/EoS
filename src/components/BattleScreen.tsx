import { getSettings } from '../utils/settings';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ITEM_MAP } from '../data/items';
import { NATION_MAP } from '../data/nations';
import { COMBAT_DT, Combat, OVERTIME_AT, type LiveItem, type SideState } from '../engine/combat';
import { FORT_COLS, FORT_ROWS } from '../engine/stats';
import { lifeLoss, playerSetup, WIN_GOAL, type BattleOutcome } from '../engine/run';
import { sound, type SfxName } from '../engine/soundEngine';
import type { RunState } from '../types/game';
import { hashString } from '../utils/rng';
import { viewSize } from '../utils/zoom';
import { Art, ItemDetail, ItemTile, Modal, UiIcon } from './ui';
import { SCENE } from './scenery';

interface Props {
  run: RunState;
  onFinish: (r: BattleOutcome) => void;
}

/** střela letící z předmětu do soupeřovy věže */
interface Shot {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  color: string;
  born: number;
}
/** číslo poškození / léčení nad věží */
interface Pop {
  id: number;
  side: 0 | 1;
  text: string;
  color: string;
  big: boolean;
  x: number;
  born: number;
}

const TYPE_INFO: { k: 'DMG' | 'BURN' | 'POISON' | 'SHOCK' | 'HEAL' | 'SHIELD'; art: string; label: string; color: string }[] = [
  { k: 'DMG', art: 'swords', label: 'Poškození', color: '#fca5a5' },
  { k: 'BURN', art: 'burn', label: 'Hoření', color: '#fb923c' },
  { k: 'POISON', art: 'poison', label: 'Jed', color: '#86efac' },
  { k: 'SHOCK', art: 'shock', label: 'Šok', color: '#fde047' },
  { k: 'HEAL', art: 'regen', label: 'Léčení', color: '#4ade80' },
  { k: 'SHIELD', art: 'shield', label: 'Štít', color: '#93c5fd' },
];

export default function BattleScreen({ run, onFinish }: Props) {
  const opp = run.opponent!;
  const seed = useMemo(() => hashString(`${run.runId}_${run.day}_${run.history.length}`), [run]);
  const combat = useMemo(() => new Combat(playerSetup(run), opp, seed), [run, opp, seed]);
  const [speed, setSpeed] = useState<number>(getSettings().battleSpeed);
  const [paused, setPaused] = useState(false);
  const [, setTick] = useState(0);
  const [done, setDone] = useState(false);
  const [info, setInfo] = useState<LiveItem | null>(null);
  const [showLog, setShowLog] = useState(false);
  const speedRef = useRef(speed);
  const pausedRef = useRef(paused);
  speedRef.current = speed;
  pausedRef.current = paused || !!info || showLog;
  const tileRefs = useRef(new Map<string, HTMLDivElement>());
  const towerRefs = useRef<(HTMLDivElement | null)[]>([null, null]);
  const rootRef = useRef<HTMLDivElement>(null);
  const shotsRef = useRef<Shot[]>([]);
  const popsRef = useRef<Pop[]>([]);
  const lastFire = useRef(new Map<string, number>());
  const fxId = useRef(0);
  const [vw, setVw] = useState(() => viewSize().w);
  const [vh, setVh] = useState(() => viewSize().h);
  useEffect(() => {
    const on = () => {
      setVw(viewSize().w);
      setVh(viewSize().h);
    };
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);

  const oNation = NATION_MAP[opp.nationId];
  const nation = NATION_MAP[run.nationId];

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let seenEv = 0;
    let seenTick = 0;
    let finishedFlag = false;
    const showNums = getSettings().dmgNumbers;
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!pausedRef.current && !combat.finished) {
        acc += dt * speedRef.current;
        let steps = 0;
        while (acc >= COMBAT_DT && steps < 40) {
          combat.step();
          acc -= COMBAT_DT;
          steps++;
        }
      }
      const root = rootRef.current?.getBoundingClientRect();
      const sfx = new Set<SfxName>();
      // nové výstřely: záblesk předmětu, střela k soupeři, číslo poškození
      for (; seenEv < combat.events.length; seenEv++) {
        const e = combat.events[seenEv];
        const def = ITEM_MAP[e.itemId];
        const key = `${e.side}:${e.idx}`;
        lastFire.current.set(key, now);
        const hitsFoe = e.kinds.some((k) => k === 'DMG' || k === 'BURN' || k === 'POISON' || k === 'SHOCK' || k === 'BLEED' || k === 'SLOW');
        const src = tileRefs.current.get(key)?.getBoundingClientRect();
        const dst = towerRefs.current[1 - e.side]?.getBoundingClientRect();
        if (hitsFoe && src && dst && root && shotsRef.current.length < 24) {
          const x = src.left + src.width / 2 - root.left;
          const y = src.top + src.height / 2 - root.top;
          const tx = dst.left + dst.width / 2 - root.left + (Math.random() - 0.5) * dst.width * 0.5;
          const ty = dst.top + dst.height * (0.25 + Math.random() * 0.5) - root.top;
          const color = e.kinds.includes('BURN') ? '#fb923c' : e.kinds.includes('POISON') ? '#4ade80' : e.kinds.includes('SHOCK') ? '#fde047' : e.crit ? '#fef08a' : '#fde68a';
          shotsRef.current.push({ id: ++fxId.current, x, y, dx: tx - x, dy: ty - y, color, born: now });
        }
        if (showNums && e.dmg > 0) addPop((1 - e.side) as 0 | 1, `${Math.round(e.dmg)}`, e.crit ? '#fde047' : '#fecaca', e.crit, now);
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
      for (; seenTick < combat.ticks.length; seenTick++) {
        const t = combat.ticks[seenTick];
        if (!showNums) continue;
        const col = t.kind === 'BURN' ? '#fb923c' : t.kind === 'POISON' ? '#4ade80' : t.kind === 'SHOCK' ? '#fde047' : t.kind === 'REGEN' ? '#86efac' : '#f87171';
        addPop(t.side, `${t.kind === 'REGEN' ? '+' : ''}${Math.round(t.amount)}`, col, false, now);
      }
      [...sfx].slice(0, 3).forEach((s) => sound.play(s));
      shotsRef.current = shotsRef.current.filter((s) => now - s.born < 450);
      popsRef.current = popsRef.current.filter((p) => now - p.born < 900);
      setTick((t) => (t + 1) % 1000000);
      if (combat.finished && !finishedFlag) {
        finishedFlag = true;
        if (combat.sides.some((x) => x.hp <= 0)) sound.play('blast');
        setTimeout(() => {
          setDone(true);
          sound.play(combat.winner === 0 ? 'victory' : 'defeat');
        }, 700 / Math.max(1, speedRef.current));
      }
      raf = requestAnimationFrame(loop);
    };
    const addPop = (side: 0 | 1, text: string, color: string, big: boolean, now: number) => {
      if (popsRef.current.length > 18) popsRef.current.shift();
      popsRef.current.push({ id: ++fxId.current, side, text, color, big, x: 0.2 + Math.random() * 0.6, born: now });
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [combat]);

  const me = combat.sides[0];
  const foe = combat.sides[1];
  const won = combat.winner === 0;
  const draw = combat.finished && combat.winner === null;
  const land = vw > vh;
  const tile = Math.max(40, Math.min(118, Math.floor((vh - 46 - 110) / FORT_ROWS) - 14, Math.floor((land ? vw * 0.3 : vw * 0.45) / FORT_COLS) - 14));

  const finish = () =>
    onFinish({
      won,
      draw,
      damageDealt: Math.round(me.dealt),
      itemDamage: Object.fromEntries(me.items.filter((i) => i.dealt > 0).map((i) => [i.eff.item.uid, Math.round(i.dealt)])),
      opponentName: opp.name,
      perm: combat.permGains(0),
    });

  const now = performance.now();
  const tower = (si: 0 | 1) => {
    const side = combat.sides[si];
    const n = si === 0 ? nation : oNation;
    return (
      <div className="flex flex-col items-center">
        <div className={`mb-1 flex items-center gap-1.5 text-amber-50 ${si === 1 ? 'flex-row-reverse' : ''}`} style={{ textShadow: '0 1px 2px #000' }}>
          {n && <Art k={`flag:${n.flag}`} size={22} />}
          <div className={`leading-tight ${si === 1 ? 'text-right' : ''}`}>
            <div className="title-font text-sm font-bold">{si === 0 ? n?.name ?? 'Vy' : opp.name}</div>
            <div className="text-[10px] text-amber-100/80">Úroveň {si === 0 ? run.level : opp.level}</div>
          </div>
        </div>
        <div ref={(el) => (towerRefs.current[si] = el)} className="relative rounded-xl p-2" style={{ ...SCENE.stone, border: '3px solid #1c1917', boxShadow: '0 10px 24px rgba(0,0,0,0.6)' }}>
          <div className="flex flex-col gap-2">
            {Array.from({ length: FORT_ROWS }, (_, r) => FORT_ROWS - 1 - r).map((floor) => (
              <div key={floor} className={`flex gap-2 ${si === 1 ? 'flex-row-reverse' : ''}`}>
                {Array.from({ length: FORT_COLS }, (_, c) => {
                  const idx = floor * FORT_COLS + c;
                  const it = side.byIdx.get(idx);
                  const key = `${si}:${idx}`;
                  const lf = lastFire.current.get(key) ?? -1e9;
                  const flash = Math.max(0, 1 - (now - lf) / 250);
                  const cd = it?.eff.cooldown ?? 0;
                  const frac = it && cd > 0 ? Math.min(1, it.timer / cd) : 0;
                  return (
                    <div
                      key={idx}
                      ref={(el) => {
                        if (el) tileRefs.current.set(key, el);
                      }}
                      className="relative flex flex-col items-center"
                      style={{ width: tile }}
                    >
                      <div className="flex items-center justify-center rounded-lg" style={{ width: tile, height: tile, background: 'rgba(28,25,23,0.45)', border: '2px dashed rgba(255,240,210,0.2)' }}>
                        {it && (
                          <button
                            onClick={() => setInfo(it)}
                            style={{ transform: `scale(${1 + flash * 0.12}) translateX(${flash * (si === 0 ? 6 : -6)}px)`, filter: flash > 0 ? `brightness(${1 + flash * 0.6})` : undefined }}
                          >
                            <ItemTile item={it.eff.item} size={tile - 4} />
                          </button>
                        )}
                      </div>
                      {it && cd > 0 && (
                        <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full" style={{ background: 'rgba(28,25,23,0.7)' }}>
                          <div className="h-full rounded-full" style={{ width: `${frac * 100}%`, background: it.slowT > 0 ? '#60a5fa' : it.hasteT > 0 ? '#fbbf24' : '#e7e5e4' }} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          {/* čísla poškození nad věží */}
          {popsRef.current
            .filter((p) => p.side === si)
            .map((p) => {
              const age = (now - p.born) / 900;
              return (
                <span
                  key={p.id}
                  className="pointer-events-none absolute font-bold"
                  style={{ left: `${p.x * 100}%`, top: `${40 - age * 30}%`, opacity: 1 - age, color: p.color, fontSize: p.big ? 22 : 15, textShadow: '0 2px 0 #1c1917, 0 0 4px #000', transform: 'translateX(-50%)' }}
                >
                  {p.text}
                </span>
              );
            })}
        </div>
        <HpBar side={side} width={tile * FORT_COLS + 8 * (FORT_COLS + 1)} right={si === 1} />
      </div>
    );
  };

  const statsRow = (label: string, si: 0 | 1) => (
    <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
      <span className="w-12 text-right text-[10px] font-bold text-amber-100/70">{label}</span>
      {TYPE_INFO.filter((t) => combat.sides[si].tot[t.k] > 0).map((t) => (
        <span key={t.k} className="flex items-center gap-0.5 text-xs font-bold" style={{ color: t.color }} title={t.label}>
          <Art k={t.art} size={14} /> {Math.round(combat.sides[si].tot[t.k])}
        </span>
      ))}
    </div>
  );

  return (
    <div ref={rootRef} className="relative flex h-full flex-col overflow-hidden" style={SCENE.screen}>
      {/* horní lišta: den, výhry, srdce, rychlost */}
      <div className="z-10 flex items-center gap-3 px-3 py-1.5 text-amber-50" style={{ background: 'rgba(28,25,23,0.75)', borderBottom: '2px solid #1c1917' }}>
        <span className="flex items-center gap-1 font-bold"><Art k="sun" size={18} /> {run.day}</span>
        <span className="flex items-center gap-1 font-bold"><Art k="trophy" size={18} /> {run.wins}/{WIN_GOAL}</span>
        <span className="flex items-center gap-1 font-bold"><Art k="heart" size={18} /> {run.lives}</span>
        <span className="ml-auto title-font text-lg font-bold">{Math.floor(combat.t)} s</span>
        {combat.t > OVERTIME_AT - 5 && !combat.finished && <span className="text-xs font-bold text-red-400">{combat.t > OVERTIME_AT ? 'Vyčerpání zásob!' : 'Brzy vyčerpání'}</span>}
        <div className="ml-auto flex gap-1">
          {[1, 2, 4].map((s) => (
            <button key={s} className={`rounded-md px-2 py-0.5 text-xs font-bold ${speed === s ? 'bg-amber-400 text-stone-900' : 'bg-stone-900/70 text-amber-50'}`} style={{ border: '2px solid #1c1917' }} onClick={() => setSpeed(s)}>
              {s}×
            </button>
          ))}
          <button className="rounded-md bg-stone-900/70 px-2 py-0.5 text-amber-50" style={{ border: '2px solid #1c1917' }} onClick={() => setPaused((p) => !p)} aria-label={paused ? 'Pokračovat' : 'Pozastavit'}>
            <UiIcon name={paused ? 'play' : 'pause'} size={14} />
          </button>
          {!combat.finished && (
            <button className="rounded-md bg-stone-900/70 px-2 py-0.5 text-amber-50" style={{ border: '2px solid #1c1917' }} onClick={() => combat.runToEnd()} aria-label="Přeskočit">
              <UiIcon name="skip" size={14} />
            </button>
          )}
        </div>
      </div>

      {/* dvě věže proti sobě, uprostřed výsledek */}
      <div className={`flex min-h-0 flex-1 items-center justify-between gap-2 px-3 pb-2 ${land ? '' : 'flex-col'}`}>
        {tower(0)}
        <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-2 text-center">
          {done ? (
            <div className="anim-in flex flex-col items-center gap-2">
              <div className="title-font text-5xl font-bold" style={{ color: won ? '#fde047' : draw ? '#e7e5e4' : '#f87171', textShadow: '0 3px 0 #1c1917, 0 0 18px rgba(0,0,0,0.6)' }}>
                {won ? 'VÍTĚZSTVÍ' : draw ? 'REMÍZA' : 'PORÁŽKA'}
              </div>
              <div className="text-sm font-bold text-amber-50" style={{ textShadow: '0 1px 2px #000' }}>
                {won ? `+1 výhra (${run.wins + 1}/${WIN_GOAL})` : `−${draw ? 1 : lifeLoss(run)} ♥`}
              </div>
              <button className="btn-gold px-6 text-lg" onClick={finish}>
                <UiIcon name="continue" size={18} /> Pokračovat
              </button>
              <button className="btn-stone px-4 text-sm" onClick={() => setShowLog(true)}>
                <UiIcon name="book" size={14} /> Záznam boje
              </button>
            </div>
          ) : (
            opp.isBoss && <div className="rounded bg-red-900/80 px-2 py-0.5 text-xs font-bold text-amber-100">ŠAMPION</div>
          )}
          <div className="rounded-lg px-2 py-1" style={{ background: 'rgba(28,25,23,0.55)' }}>
            {statsRow('Vy', 0)}
            {statsRow('Soupeř', 1)}
          </div>
        </div>
        {tower(1)}
      </div>

      {/* střely */}
      <div className="pointer-events-none absolute inset-0 z-20">
        {shotsRef.current.map((s) => {
          const k = Math.min(1, (now - s.born) / 380);
          const arc = Math.sin(k * Math.PI) * -40;
          return (
            <span
              key={s.id}
              className="absolute rounded-full"
              style={{ left: s.x + s.dx * k - 5, top: s.y + s.dy * k + arc - 5, width: 10, height: 10, background: s.color, boxShadow: `0 0 10px 3px ${s.color}`, opacity: k >= 1 ? 0 : 1 }}
            />
          );
        })}
      </div>

      {info && (
        <Modal onClose={() => setInfo(null)}>
          <ItemDetail def={ITEM_MAP[info.eff.item.itemId]} star={info.eff.item.star} eff={info.eff} footer={<div className="mt-2 text-xs text-stone-600">V tomto boji: {Math.round(info.dealt)} poškození, {info.fires}× výstřel.</div>} />
        </Modal>
      )}
      {showLog && (
        <Modal title="Záznam boje" wide onClose={() => setShowLog(false)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <LogSide title={nation?.name ?? 'Vy'} side={me} />
            <LogSide title={opp.name} side={foe} />
          </div>
          <div className="mt-2 text-center text-xs text-stone-600">Délka boje {Math.round(combat.t)} s</div>
        </Modal>
      )}
    </div>
  );
}

function HpBar({ side, width, right }: { side: SideState; width: number; right: boolean }) {
  const frac = Math.max(0, side.hp / side.maxHp);
  const sh = Math.min(1, side.shield / side.maxHp);
  const st: [string, number, string, string][] = [
    ['shield', side.shield, '#93c5fd', 'Štít'],
    ['burn', side.burn, '#fb923c', 'Hoření'],
    ['poison', side.poison, '#86efac', 'Jed'],
    ['bleed', side.bleed, '#fca5a5', 'Krvácení'],
    ['shock', side.shock, '#fde047', 'Šok'],
    ['regen', side.regen, '#4ade80', 'Regenerace'],
  ];
  return (
    <div className="mt-2" style={{ width }}>
      <div className="relative h-6 overflow-hidden rounded-md" style={{ background: '#3f1d1d', border: '2px solid #1c1917', boxShadow: '0 3px 6px rgba(0,0,0,0.5)' }}>
        <div className="absolute inset-y-0 transition-all duration-150" style={{ [right ? 'right' : 'left']: 0, width: `${frac * 100}%`, background: 'linear-gradient(180deg,#4ade80,#15803d)' }} />
        {sh > 0 && <div className="absolute inset-x-0 top-0 h-2" style={{ [right ? 'right' : 'left']: 0, width: `${sh * 100}%`, background: 'linear-gradient(180deg,#dbeafe,#60a5fa)' }} />}
        <div className="absolute inset-0 flex items-center justify-center text-sm font-bold text-white" style={{ textShadow: '0 1px 2px #000' }}>
          {Math.max(0, Math.ceil(side.hp))} / {side.maxHp}
        </div>
      </div>
      <div className={`mt-1 flex min-h-[22px] flex-wrap gap-1 ${right ? 'justify-end' : ''}`}>
        {st
          .filter(([, v]) => v > 0)
          .map(([icon, v, col, label]) => (
            <Chip key={icon} title={label} color={col}>
              <Art k={icon} size={14} /> {Math.round(v)}
            </Chip>
          ))}
      </div>
    </div>
  );
}

function Chip({ children, title, color }: { children: ReactNode; title: string; color: string }) {
  return (
    <span className="flex items-center gap-0.5 rounded-md px-1.5 text-xs font-bold leading-5" style={{ background: 'rgba(28,25,23,0.8)', border: `1.5px solid ${color}`, color }} title={title}>
      {children}
    </span>
  );
}

function LogSide({ title, side }: { title: string; side: SideState }) {
  const items = [...side.items].sort((a, b) => b.dealt - a.dealt);
  return (
    <div>
      <div className="title-font mb-1 font-bold text-stone-900">{title}</div>
      <div className="mb-1 flex flex-wrap gap-x-2 text-xs">
        {TYPE_INFO.filter((t) => side.tot[t.k] > 0).map((t) => (
          <span key={t.k} className="flex items-center gap-0.5 font-bold text-stone-800">
            <Art k={t.art} size={14} /> {t.label} {Math.round(side.tot[t.k])}
          </span>
        ))}
      </div>
      <table className="w-full text-xs">
        <thead>
          <tr className="text-left text-stone-600">
            <th className="font-normal">Předmět</th>
            <th className="text-right font-normal">Výstřely</th>
            <th className="text-right font-normal">Poškození</th>
          </tr>
        </thead>
        <tbody>
          {items.map((it) => (
            <tr key={it.eff.idx} className="border-t border-stone-900/10">
              <td className="flex items-center gap-1 py-0.5">
                <Art k={it.eff.def.art} size={18} /> {it.eff.def.name}
              </td>
              <td className="text-right">{it.fires}</td>
              <td className="text-right font-bold">{Math.round(it.dealt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
