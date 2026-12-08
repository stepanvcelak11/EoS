import { useEffect } from 'react';
import { NATION_MAP } from '../data/nations';
import { sound } from '../engine/soundEngine';
import type { RunState } from '../types/game';
import { Art, UiIcon } from './ui';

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
  return (
    <div className="fixed inset-0 safe-fixed z-50 flex items-center justify-center overflow-hidden bg-black/80 p-3">
      {celebrate &&
        Array.from({ length: 40 }).map((_, i) => (
          <span
            key={i}
            className="confetti rounded-sm"
            style={{ left: `${(i * 37) % 100}%`, background: COLORS[i % COLORS.length], animationDuration: `${3 + (i % 5)}s`, animationDelay: `${(i % 7) * 0.4}s` }}
          />
        ))}
      <div className="parchment anim-in relative w-full max-w-md rounded-xl p-5 text-center">
        <div className="flex justify-center gap-2">
          <Art k={`flag:${nation?.flag ?? run.nationId}`} size={48} />
          <Art k={celebrate ? 'trophy' : 'heart'} size={56} />
        </div>
        <h2 className="title-font mt-2 text-3xl font-bold text-stone-900">
          {kind === 'MILESTONE' ? 'Deset vítězství!' : kind === 'VICTORY' ? 'Tažení dokončeno' : 'Výprava skončila'}
        </h2>
        <p className="text-sm text-stone-700">
          {kind === 'MILESTONE'
            ? `${nation?.adjective ?? 'Vaše říše'} ovládla bojiště. Můžete výpravu ukončit, nebo pokračovat v nekonečném tažení – každý pátý protivník je boss.`
            : kind === 'VICTORY'
              ? 'Po slavném vítězství došla srdce i v nekonečném tažení.'
              : 'Došla vám srdce. Příště zkuste jiné složení pevnosti!'}
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
          <Stat label="Vítězství" v={run.wins} />
          <Stat label="Porážky" v={losses} />
          <Stat label="Den" v={run.day} />
          <Stat label="Úroveň" v={run.level} />
          <Stat label="Nejsilnější boj" v={run.bestBattleDamage} />
          <Stat label="Celkem poškození" v={run.totalDamage} />
        </div>
        <div className="mt-4 flex flex-col gap-2">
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
