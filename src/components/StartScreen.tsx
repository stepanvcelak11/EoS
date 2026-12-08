import { useEffect, useState } from 'react';
import { NATIONS, NATION_MAP } from '../data/nations';
import { WIN_GOAL, ageName } from '../engine/run';
import { sound } from '../engine/soundEngine';
import type { GlobalStats, RunState, Tag } from '../types/game';
import { HelpContent } from './HelpContent';
import { viewSize } from '../utils/zoom';
import { Art, DifficultyBadge, Modal, TagChip, UiIcon } from './ui';

interface Props {
  savedRun: RunState | null;
  stats: GlobalStats;
  muted: boolean;
  onToggleMute: () => void;
  onStart: (nationId: string) => void;
  onContinue: () => void;
}

const RESULT_LABEL: Record<string, string> = { VICTORY: 'Vítězství', DEFEAT: 'Porážka', ABANDONED: 'Opuštěno' };

export default function StartScreen({ savedRun, stats, muted, onToggleMute, onStart, onContinue }: Props) {
  const [nationId, setNationId] = useState('britain');
  const [showHof, setShowHof] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);
  const [diffFilter, setDiffFilter] = useState<0 | 1 | 2 | 3>(0);
  const nation = NATION_MAP[nationId];
  const list = NATIONS.filter((n) => !diffFilter || n.difficulty === diffFilter);
  const active = savedRun && savedRun.phase !== 'ENDED' ? savedRun : null;
  const [short, setShort] = useState(() => viewSize().h < 560);
  useEffect(() => {
    const on = () => setShort(viewSize().h < 560);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);

  const start = () => {
    sound.unlock();
    if (active && !confirmNew) {
      setConfirmNew(true);
      return;
    }
    onStart(nationId);
  };

  return (
    <div className="h-full overflow-y-auto scrollbar-thin" style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(217,119,6,0.25), transparent 60%), radial-gradient(ellipse at 50% 100%, rgba(21,128,61,0.25), transparent 60%), #1c1917' }}>
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-1.5 pb-10 pt-2 sm:gap-4 sm:p-4" style={{ paddingBottom: 'calc(2.5rem + env(safe-area-inset-bottom))' }}>
        <div className="flex items-center justify-end gap-2">
          {short && (
            <div className="mr-auto flex items-center gap-2">
              <Art k="citadel" size={40} />
              <h1 className="title-font gold-text text-3xl font-bold">Empires of Synergy</h1>
            </div>
          )}
          <button className="btn-stone px-2 py-1" onClick={() => setShowHelp(true)}>
            <UiIcon name="book" size={16} /> Jak hrát
          </button>
          <button className="btn-stone px-2 py-1" onClick={() => setShowHof(true)}>
            <UiIcon name="trophy" size={16} /> Síň slávy
          </button>
          <button className="btn-stone px-2 py-1" onClick={onToggleMute} aria-label="Zvuk">
            <UiIcon name={muted ? 'mute' : 'sound'} size={16} />
          </button>
        </div>
        <header className={`text-center ${short ? 'hidden' : ''}`}>
          <div className="flex justify-center">
            <Art k="citadel" size={84} />
          </div>
          <h1 className="title-font gold-text text-4xl font-bold sm:text-6xl">Empires of Synergy</h1>
          <p className="mt-1 text-amber-100/80">Nakupujte, skládejte batoh a stavte pevnost. Každý den bitva – kdo první dosáhne {WIN_GOAL} vítězství?</p>
        </header>

        {active && (
          <div className="parchment flex flex-wrap items-center justify-between gap-3 rounded-xl p-3">
            <div className="flex items-center gap-3">
              <Art k={`flag:${NATION_MAP[active.nationId]?.flag ?? active.nationId}`} size={40} />
              <div>
                <div className="title-font text-lg font-bold">Rozehraná výprava</div>
                <div className="text-sm text-stone-700">
                  {NATION_MAP[active.nationId]?.name} · den {active.day} · {ageName(active.level)} · {active.wins}/{WIN_GOAL} vítězství · {active.lives} srdcí
                </div>
              </div>
            </div>
            <button className="btn-gold" onClick={onContinue}>
              <UiIcon name="continue" size={18} /> Pokračovat
            </button>
          </div>
        )}

        <section className="parchment rounded-xl p-2 sm:p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="title-font text-2xl font-bold">Zvolte národ</h2>
            <div className="flex gap-1 text-xs">
              {([0, 1, 2, 3] as const).map((d) => (
                <button key={d} className={`rounded px-2 py-1 font-bold ${diffFilter === d ? 'bg-stone-900 text-amber-100' : 'bg-stone-900/10'}`} onClick={() => setDiffFilter(d)}>
                  {d === 0 ? 'Vše' : d === 1 ? 'Snadné' : d === 2 ? 'Střední' : 'Těžké'}
                </button>
              ))}
            </div>
          </div>
          <div className={`grid gap-2 ${short ? 'grid-cols-7' : 'grid-cols-3 sm:grid-cols-5'}`}>
            {list.map((n) => (
              <button
                key={n.id}
                onClick={() => setNationId(n.id)}
                className={`flex flex-col items-center gap-1 rounded-lg ${short ? 'p-1' : 'p-2'} transition ${n.id === nationId ? 'bg-amber-200' : 'bg-amber-50/50 hover:bg-amber-100'}`}
                style={{ border: n.id === nationId ? '3px solid #1c1917' : '2px solid rgba(28,25,23,0.35)' }}
              >
                <Art k={`flag:${n.flag}`} size={short ? 32 : 44} />
                <span className="text-xs font-bold leading-tight">{n.name}</span>
                <DifficultyBadge d={n.difficulty} />
                {stats.nationPlays[n.id] ? <span className="text-[9px] text-stone-600">{stats.nationPlays[n.id]}× hráno</span> : null}
              </button>
            ))}
          </div>
          {nation && (
            <div className="mt-3 rounded-lg bg-stone-900/5 p-3" style={{ border: '2px solid rgba(28,25,23,0.3)' }}>
              <div className="flex items-center gap-3">
                <Art k={`flag:${nation.flag}`} size={56} />
                <div>
                  <div className="title-font text-xl font-bold">{nation.adjective}</div>
                  <div className="flex flex-wrap items-center gap-1">
                    <DifficultyBadge d={nation.difficulty} />
                    {nation.favoredTags.map((t: Tag) => (
                      <TagChip key={t} tag={t} />
                    ))}
                  </div>
                </div>
              </div>
              <p className="mt-2 text-sm text-stone-800">{nation.description}</p>
              <ul className="mt-1 list-inside list-disc text-sm text-stone-800">
                {nation.bonuses.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
              <p className="mt-1 text-xs italic text-stone-600">{nation.difficultyNote}</p>
            </div>
          )}
          <div className={`mt-3 flex flex-col items-center gap-2 ${short ? 'sticky bottom-1 z-10' : ''}`}>
            {confirmNew && <div className="text-sm font-bold text-red-800">Rozehraná výprava bude ukončena. Klikněte znovu pro potvrzení.</div>}
            <button className="btn-gold px-8 text-xl" onClick={start}>
              <UiIcon name="swords" size={20} /> {confirmNew ? 'Opravdu začít novou' : 'Nová výprava'}
            </button>
          </div>
        </section>

        <section className="grid grid-cols-2 gap-2 text-center text-amber-100 sm:grid-cols-4">
          <MiniStat label="Výpravy" v={stats.totalRuns} />
          <MiniStat label="Vítězství" v={stats.victories} />
          <MiniStat label="Nejvíc výher" v={stats.bestWins} />
          <MiniStat label="Nejsilnější boj" v={stats.highestBattleDamage} />
        </section>
      </div>

      {showHelp && (
        <Modal title="Jak hrát" wide onClose={() => setShowHelp(false)}>
          <HelpContent />
        </Modal>
      )}
      {showHof && (
        <Modal title="Síň slávy" onClose={() => setShowHof(false)}>
          {stats.hallOfFame.length === 0 ? (
            <p className="text-sm text-stone-700">Zatím žádné dokončené výpravy.</p>
          ) : (
            <div className="space-y-1">
              {stats.hallOfFame.map((h, i) => (
                <div key={h.runId} className="flex items-center gap-2 rounded bg-stone-900/5 p-1.5 text-sm">
                  <span className="w-5 font-bold">{i + 1}.</span>
                  <Art k={`flag:${NATION_MAP[h.nationId]?.flag ?? h.nationId}`} size={24} />
                  <span className="flex-1">
                    <b>{NATION_MAP[h.nationId]?.name}</b> · {h.wins} výher · den {h.day} · úr. {h.level}
                  </span>
                  <span className={`text-xs font-bold ${h.result === 'VICTORY' ? 'text-green-800' : 'text-stone-600'}`}>{RESULT_LABEL[h.result]}</span>
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}

function MiniStat({ label, v }: { label: string; v: number }) {
  return (
    <div className="parchment-dark rounded-lg p-2">
      <div className="text-[11px] opacity-80">{label}</div>
      <div className="title-font text-xl font-bold">{Math.round(v)}</div>
    </div>
  );
}
