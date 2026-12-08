import { useEffect } from 'react';
import { NATION_MAP } from '../data/nations';
import { sound } from '../engine/soundEngine';
import type { RunState } from '../types/game';
import { ITEM_MAP } from '../data/items';
import { unlockedSlots } from '../engine/run';
import { Art, ItemTile, UiIcon } from './ui';

export type EndKind = 'VICTORY' | 'DEFEAT' | 'MILESTONE';

interface Props {
  run: RunState;
  kind: EndKind;
  onEnd: () => void;
  onEndless?: () => void;
}

const COLORS = ['#f59e0b', '#fde047', '#dc2626', '#16a34a', '#2563eb', '#a855f7'];

export default function VictoryModal({ run, kind, onEnd, onEndless }: Props) {
  useEffect(() => {
    sound.play(kind === 'DEFEAT' ? 'defeat' : 'fanfare');
  }, [kind]);
  const celebrate = kind !== 'DEFEAT';
  const nation = NATION_MAP[run.nationId];
  const losses = run.history.filter((h) => !h.won).length;
  const fort = run.slots.slice(0, unlockedSlots(run)).map((s) => s.item).filter((x): x is NonNullable<typeof x> => !!x);
  const dmg = run.itemDamage ?? {};
  const mvp = [...fort].sort((a, b) => (dmg[b.uid] ?? 0) - (dmg[a.uid] ?? 0))[0];
  const mvpDmg = mvp ? (dmg[mvp.uid] ?? 0) : 0;
  const short = typeof window !== 'undefined' && window.innerHeight < 520;
  const tile = fort.length > 9 || short ? 30 : 36;
  return (
    <div className="fixed inset-0 safe-fixed z-50 flex overflow-y-auto overflow-x-hidden bg-black/80 p-3">
      {celebrate &&
        Array.from({ length: 40 }).map((_, i) => (
          <span
            key={i}
            className="confetti rounded-sm"
            style={{ left: `${(i * 37) % 100}%`, background: COLORS[i % COLORS.length], animationDuration: `${3 + (i % 5)}s`, animationDelay: `${(i % 7) * 0.4}s` }}
          />
        ))}
      <div className="parchment anim-in relative m-auto w-full max-w-md rounded-xl p-5 text-center short:max-w-xl short:p-3">
        <div className="flex justify-center gap-2">
          <Art k={`flag:${nation?.flag ?? run.nationId}`} size={short ? 30 : 48} />
          <Art k={celebrate ? 'trophy' : 'heart'} size={short ? 34 : 56} />
        </div>
        <h2 className="title-font mt-2 text-3xl short:mt-0 short:text-2xl font-bold text-stone-900">
          {kind === 'MILESTONE' ? 'Deset vítězství!' : kind === 'VICTORY' ? 'Tažení dokončeno' : 'Výprava skončila'}
        </h2>
        <p className="text-sm text-stone-700">
          {kind === 'MILESTONE'
            ? `${nation?.adjective ?? 'Vaše říše'} ovládla bojiště. Můžete výpravu ukončit, nebo pokračovat v nekonečném tažení – každý pátý soupeř je šampion – nejsilnější hráč dne.`
            : kind === 'VICTORY'
              ? 'Po slavném vítězství došla srdce i v nekonečném tažení.'
              : 'Došla vám srdce. Příště zkuste jiné složení pevnosti!'}
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2 text-sm short:mt-2 short:grid-cols-6 short:gap-1">
          <Stat label="Vítězství" v={run.wins} />
          <Stat label="Porážky" v={losses} />
          <Stat label="Den" v={run.day} />
          <Stat label="Úroveň" v={run.level} />
          <Stat label="Nejsilnější boj" v={run.bestBattleDamage} />
          <Stat label="Celkem poškození" v={run.totalDamage} />
        </div>
        {fort.length > 0 && (
          <div className="mt-3">
            <div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-stone-600">Závěrečná pevnost</div>
            <div className="flex flex-wrap justify-center gap-1">
              {fort.map((it) => (
                <ItemTile key={it.uid} item={it} size={tile} selected={mvpDmg > 0 && it.uid === mvp?.uid} />
              ))}
            </div>
            {mvp && mvpDmg > 0 && (
              <div className="mt-1.5 text-xs text-stone-700">
                Nejcennější předmět: <b>{ITEM_MAP[mvp.itemId].name}</b> · {Math.round(mvpDmg)} poškození
              </div>
            )}
          </div>
        )}
        <div className="mt-4 flex flex-col gap-2 short:mt-2 short:flex-row-reverse short:[&>*]:flex-1">
          {kind === 'MILESTONE' && onEndless && (
            <button className="btn-gold text-lg" onClick={onEndless}>
              <UiIcon name="infinity" size={18} /> Nekonečné tažení
            </button>
          )}
          <button className="btn-stone" onClick={onEnd}>
            <UiIcon name="exit" size={16} /> Do hlavní nabídky
          </button>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, v }: { label: string; v: number }) {
  return (
    <div className="rounded-md bg-stone-900/10 p-1.5">
      <div className="text-[10px] text-stone-600">{label}</div>
      <div className="font-bold">{Math.round(v)}</div>
    </div>
  );
}
