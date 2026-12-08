import { useEffect, useRef, useState } from 'react';
import { drawTitle } from '../canvas/titleScene';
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
  const [short, setShort] = useState(() => viewSize().h < 520);
  const [vw, setVw] = useState(() => viewSize().w);
  useEffect(() => {
    const on = () => {
      setShort(viewSize().h < 520);
      setVw(viewSize().w);
    };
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

  const nationCard = (n: (typeof NATIONS)[number]) => {
    const on = n.id === nationId;
    return (
      <button
        key={n.id}
        onClick={() => {
          sound.unlock();
          setNationId(n.id);
          setConfirmNew(false);
        }}
        className={`relative flex flex-col items-center justify-center rounded-lg transition ${short ? 'gap-0.5 px-0.5 py-1' : 'gap-1 p-1.5'} ${on ? 'bg-amber-200 shadow-lg' : 'bg-amber-50/60 hover:-translate-y-0.5 hover:bg-amber-100'}`}
        style={{ border: on ? '3px solid #1c1917' : '2px solid rgba(28,25,23,0.3)', boxShadow: on ? '0 0 0 2px #fbbf24, 0 4px 10px rgba(0,0,0,0.35)' : undefined }}
      >
        <Art k={`flag:${n.flag}`} size={short ? 28 : 40} />
        <span className={`text-center font-bold leading-tight ${short ? 'text-[10px]' : 'text-xs'}`}>{n.name}</span>
        <span className="text-[10px] font-bold leading-none" style={{ color: DIFF_COL[n.difficulty] }}>
          {'◆'.repeat(n.difficulty)}
        </span>
        {stats.nationPlays[n.id] ? <span className="absolute right-1 top-0.5 text-[9px] font-bold text-stone-500">{stats.nationPlays[n.id]}×</span> : null}
      </button>
    );
  };

  return (
    <div className="relative h-full overflow-hidden bg-stone-900">
      <TitleBackdrop />
      <div className="pointer-events-none absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(12,10,9,0.35) 0%, rgba(12,10,9,0) 22%, rgba(12,10,9,0) 50%, rgba(12,10,9,0.55) 100%)' }} />
      <div className="relative flex h-full flex-col px-2 pb-safe pt-1.5" style={{ paddingLeft: 'max(0.5rem, env(safe-area-inset-left))', paddingRight: 'max(0.5rem, env(safe-area-inset-right))' }}>
        {/* záhlaví */}
        <div className="flex items-start justify-end gap-1.5">
          {short && (
            <h1 className="title-font gold-text mr-auto self-center pl-1 text-2xl font-bold leading-none" style={{ textShadow: '0 2px 0 #292524, 0 0 16px rgba(251,191,36,0.5), 0 0 2px #000' }}>
              Empires of Synergy
            </h1>
          )}
          <button className="btn-stone px-2 py-1 text-sm" onClick={() => setShowHelp(true)}>
            <UiIcon name="book" size={16} /> Jak hrát
          </button>
          <button className="btn-stone px-2 py-1 text-sm" onClick={() => setShowHof(true)}>
            <UiIcon name="trophy" size={16} /> Síň slávy
          </button>
          <button className="btn-stone px-2 py-1" onClick={onToggleMute} aria-label="Zvuk">
            <UiIcon name={muted ? 'mute' : 'sound'} size={16} />
          </button>
        </div>
        {!short && (
          <header className="pointer-events-none mb-2 mt-1 text-center">
            <h1 className="title-font gold-text text-5xl font-bold leading-none" style={{ textShadow: '0 3px 0 #292524, 0 0 24px rgba(251,191,36,0.55), 0 0 2px #000' }}>
              Empires of Synergy
            </h1>
            <p className="mt-1.5 text-sm font-bold text-amber-50" style={{ textShadow: '0 1px 3px #000, 0 0 8px #000' }}>
              Nakupujte, stavte pevnost a rozmístěte armádu. Každý den bitva – kdo první dosáhne {WIN_GOAL} vítězství?
            </p>
          </header>
        )}
        {!short && <div className="min-h-0 flex-1" />}

        {/* obsah */}
        <div className={`mx-auto flex min-h-0 w-full gap-2 ${short ? 'mt-1 flex-1' : 'mb-1'}`} style={{ maxWidth: short ? undefined : Math.max(760, Math.min(1040, vw * 0.66)), maxHeight: short ? undefined : 560 }}>
          <section className="parchment flex min-h-0 min-w-0 flex-1 flex-col rounded-xl p-2" style={{ background: 'linear-gradient(135deg, rgba(244,234,208,0.95), rgba(226,204,154,0.95))' }}>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <h2 className={`title-font font-bold ${short ? 'text-base' : 'text-xl'}`}>Zvolte národ</h2>
              <div className="flex gap-1 text-[11px]">
                {([0, 1, 2, 3] as const).map((d) => (
                  <button key={d} className={`rounded px-2 py-0.5 font-bold ${diffFilter === d ? 'bg-stone-900 text-amber-100' : 'bg-stone-900/10'}`} onClick={() => setDiffFilter(d)}>
                    {d === 0 ? 'Vše' : d === 1 ? 'Snadné' : d === 2 ? 'Střední' : 'Těžké'}
                  </button>
                ))}
              </div>
            </div>
            <div className={`grid min-h-0 grid-cols-5 gap-1.5 overflow-y-auto scrollbar-thin p-0.5 ${short ? 'flex-1 auto-rows-fr' : ''}`}>{list.map(nationCard)}</div>
          </section>

          <aside className="flex min-h-0 shrink-0 flex-col gap-1.5" style={{ width: short ? 250 : 'clamp(260px, 32%, 380px)' }}>
            {nation && (
              <div className="parchment anim-in flex min-h-0 flex-1 flex-col overflow-y-auto scrollbar-thin rounded-xl p-2.5" key={nation.id} style={{ background: 'linear-gradient(135deg, rgba(244,234,208,0.96), rgba(226,204,154,0.96))' }}>
                <div className="flex items-center gap-2.5">
                  <Art k={`flag:${nation.flag}`} size={short ? 40 : 56} />
                  <div className="min-w-0">
                    <div className={`title-font font-bold leading-tight ${short ? 'text-base' : 'text-xl'}`}>{nation.adjective}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1">
                      <DifficultyBadge d={nation.difficulty} />
                      {nation.favoredTags.map((t: Tag) => (
                        <TagChip key={t} tag={t} />
                      ))}
                    </div>
                  </div>
                </div>
                <p className={`mt-1.5 text-stone-800 ${short ? 'text-[11px] leading-snug' : 'text-sm'}`}>{nation.description}</p>
                <ul className={`mt-1 space-y-0.5 text-stone-900 ${short ? 'text-[11px] leading-snug' : 'text-sm'}`}>
                  {nation.bonuses.map((b) => (
                    <li key={b} className="flex gap-1">
                      <span className="text-amber-700">✦</span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                <p className={`mt-1 italic text-stone-600 ${short ? 'text-[10px]' : 'text-xs'}`}>{nation.difficultyNote}</p>
              </div>
            )}
            {!short && (
              <div className="grid grid-cols-4 gap-1 text-center text-amber-100">
                <MiniStat label="Výpravy" v={stats.totalRuns} />
                <MiniStat label="Vítězství" v={stats.victories} />
                <MiniStat label="Rekord" v={stats.bestWins} />
                <MiniStat label="Úder" v={stats.highestBattleDamage} />
              </div>
            )}
            {active && (
              <button className="parchment-dark flex items-center gap-2 rounded-xl px-2 py-1.5 text-left text-amber-50 hover:brightness-125" onClick={onContinue}>
                <Art k={`flag:${NATION_MAP[active.nationId]?.flag ?? active.nationId}`} size={28} />
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block text-sm font-bold">Pokračovat ve výpravě</span>
                  <span className="block truncate text-[10px] opacity-80">
                    {NATION_MAP[active.nationId]?.name} · den {active.day} · {ageName(active.level)} · {active.wins}/{WIN_GOAL} · {active.lives}♥
                  </span>
                </span>
                <UiIcon name="continue" size={18} />
              </button>
            )}
            {confirmNew && <div className="rounded bg-red-900/80 px-2 py-1 text-center text-[11px] font-bold text-amber-50">Rozehraná výprava bude ukončena. Klikněte znovu.</div>}
            <button className={`btn-gold pulse-glow w-full ${short ? 'py-1.5 text-lg' : 'py-2.5 text-xl'}`} onClick={start}>
              <UiIcon name="swords" size={20} /> {confirmNew ? 'Opravdu začít' : 'Nová výprava'}
            </button>
          </aside>
        </div>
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

const DIFF_COL = { 1: '#15803d', 2: '#c2410c', 3: '#b91c1c' } as const;

function TitleBackdrop() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    let raf = 0;
    const t0 = performance.now();
    const loop = () => {
      const r = cv.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(r.width * dpr));
      const h = Math.max(1, Math.round(r.height * dpr));
      if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
      }
      const c = cv.getContext('2d')!;
      c.setTransform(1, 0, 0, 1, 0, 0);
      drawTitle(c, w, h, (performance.now() - t0) / 1000);
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} className="absolute inset-0 h-full w-full" />;
}

function MiniStat({ label, v }: { label: string; v: number }) {
  return (
    <div className="parchment-dark rounded-lg px-1 py-0.5">
      <div className="text-[9px] uppercase tracking-wide opacity-70">{label}</div>
      <div className="title-font text-base font-bold leading-tight">{Math.round(v)}</div>
    </div>
  );
}
