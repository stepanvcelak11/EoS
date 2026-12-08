import { useEffect } from 'react';
import { Crown, Infinity as InfinityIcon, PartyPopper } from 'lucide-react';
import { HERO_MAP, NATION_MAP } from '../data/nations';
import type { RunState } from '../types/game';
import { sound } from '../engine/soundEngine';

export type EndKind = 'VICTORY' | 'DEFEAT' | 'EMPEROR';

interface Props {
  run: RunState;
  kind: EndKind | 'MILESTONE';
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
  const wins = run.history.filter((h) => h.won).length;
  const losses = run.history.length - wins;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/80 p-3">
      {celebrate &&
        Array.from({ length: 40 }).map((_, i) => (
          <span
            key={i}
            className="confetti rounded-sm"
            style={{
              left: `${(i * 37) % 100}%`,
              background: COLORS[i % COLORS.length],
              animationDuration: `${3 + (i % 5)}s`,
              animationDelay: `${(i % 7) * 0.4}s`,
            }}
          />
        ))}
      <div className="parchment anim-in relative w-full max-w-lg rounded-2xl p-5 text-center">
        <div className="text-6xl">{kind === 'EMPEROR' ? '👑' : kind === 'DEFEAT' ? '🏳️' : '🏆'}</div>
        <h2 className="title-font text-3xl font-bold text-stone-900">
          {kind === 'EMPEROR' ? 'Legendární Císař!' : kind === 'DEFEAT' ? 'Říše padla' : kind === 'VICTORY' ? 'Výprava zakončena' : 'Vítězství výpravy!'}
        </h2>
        <p className="mt-1 text-stone-700">
          {kind === 'EMPEROR' && 'Dosáhli jste 100 vítězství. Vaše jméno bude navždy zapsáno v kronikách jako Legendární Císař!'}
          {kind === 'MILESTONE' && `${nation?.name} pod vedením ${HERO_MAP[run.heroId]?.name} dosáhlo 10 vítězství! Vaše sestava byla zapsána do Síně slávy.`}
          {kind === 'VICTORY' && `Vaše výprava skončila s ${run.trophies} vítězstvími. Sláva vaší říši!`}
          {kind === 'DEFEAT' && `Prestiž vaší říše klesla na nulu. Dosáhli jste ${run.trophies} vítězství.`}
        </p>
        <div className="mt-3 grid grid-cols-3 gap-1 text-xs">
          <div className="rounded bg-stone-900/10 p-1.5">
            <div className="text-stone-600">Vítězství</div>
            <div className="text-lg font-bold">{wins}</div>
          </div>
          <div className="rounded bg-stone-900/10 p-1.5">
            <div className="text-stone-600">Porážky</div>
            <div className="text-lg font-bold">{losses}</div>
          </div>
          <div className="rounded bg-stone-900/10 p-1.5">
            <div className="text-stone-600">Nejlepší úder</div>
            <div className="text-lg font-bold">{Math.round(run.bestHit)}</div>
          </div>
        </div>
        <div className="mt-5 flex flex-col gap-2">
          {kind === 'MILESTONE' && onEndless && (
            <button className="btn-gold py-3 text-lg" onClick={onEndless}>
              <InfinityIcon size={20} /> Vstoupit do Endless režimu (Cíl: 100 výher)
            </button>
          )}
          <button className={kind === 'MILESTONE' ? 'btn-stone py-2' : 'btn-gold py-3 text-lg'} onClick={onEnd}>
            {kind === 'MILESTONE' ? <PartyPopper size={18} /> : kind === 'EMPEROR' ? <Crown size={18} /> : null}
            {kind === 'MILESTONE' ? 'Ukončit a oslavit vítězství' : 'Zpět na hlavní obrazovku'}
          </button>
        </div>
      </div>
    </div>
  );
}
