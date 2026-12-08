import { useState } from 'react';
import { BookOpen, Crown, Play, RotateCcw, Trophy, Volume2, VolumeX } from 'lucide-react';
import { HEROES, NATIONS, NATION_MAP, HERO_MAP } from '../data/nations';
import type { GlobalStats, RunState } from '../types/game';
import { DifficultyBadge, Modal } from './ui';
import { HelpContent } from './HelpContent';
import { sound } from '../engine/soundEngine';

interface Props {
  savedRun: RunState | null;
  stats: GlobalStats;
  ghostCount: number;
  muted: boolean;
  onToggleMute: () => void;
  onStart: (nationId: string, heroId: string) => void;
  onContinue: () => void;
}

const RESULT_LABEL: Record<string, string> = {
  VICTORY: 'Vítězství',
  DEFEAT: 'Porážka',
  EMPEROR: 'Legendární Císař',
  ABANDONED: 'Opuštěno',
};

export default function StartScreen({ savedRun, stats, ghostCount, muted, onToggleMute, onStart, onContinue }: Props) {
  const [nationId, setNationId] = useState('iron');
  const [heroId, setHeroId] = useState('kaelen');
  const [showHof, setShowHof] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);
  const [diffFilter, setDiffFilter] = useState<0 | 1 | 2 | 3>(0);

  const favorite = Object.entries(stats.nationPlays).sort((a, b) => b[1] - a[1])[0];

  const start = () => {
    sound.unlock();
    if (savedRun && !confirmNew) {
      setConfirmNew(true);
      return;
    }
    onStart(nationId, heroId);
  };

  return (
    <div
      className="h-full overflow-y-auto scrollbar-thin"
      style={{
        background:
          'radial-gradient(ellipse at 50% 0%, rgba(217,119,6,0.25), transparent 60%), radial-gradient(ellipse at 50% 100%, rgba(21,128,61,0.25), transparent 60%), #1c1917',
      }}
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-4 p-4 pb-10">
        <div className="flex items-center justify-end gap-2">
          <button className="btn-stone px-2 py-1" onClick={() => setShowHelp(true)}>
            <BookOpen size={16} /> Jak hrát
          </button>
          <button className="btn-stone px-2 py-1" onClick={() => setShowHof(true)}>
            <Trophy size={16} /> Síň slávy
          </button>
          <button className="btn-stone px-2 py-1" onClick={onToggleMute} aria-label="Zvuk">
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
        </div>
        <header className="text-center">
          <div className="text-5xl">🏰</div>
          <h1 className="title-font gold-text text-4xl font-bold sm:text-6xl">Empires of Synergy</h1>
          <p className="mt-1 text-amber-100/80">Stavějte království, skládejte synergie a doveďte svou říši k 10 vítězstvím.</p>
          {stats.emperorTitle && (
            <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-500 px-3 py-0.5 font-bold text-stone-900">
              <Crown size={16} /> Legendární Císař
            </p>
          )}
        </header>

        {savedRun && savedRun.phase !== 'ENDED' && (
          <div className="parchment flex flex-wrap items-center justify-between gap-3 rounded-xl p-3">
            <div>
              <div className="title-font text-lg font-bold">Rozehraná výprava</div>
              <div className="text-sm text-stone-700">
                {NATION_MAP[savedRun.nationId]?.name} · {HERO_MAP[savedRun.heroId]?.name} · Den {savedRun.day} · 🏆 {savedRun.trophies} · ❤️ {savedRun.prestige}
                {savedRun.endless ? ' · Nekonečný režim' : ''}
              </div>
            </div>
            <button className="btn-gold text-lg" onClick={() => { sound.unlock(); onContinue(); }}>
              <Play size={18} /> Pokračovat
            </button>
          </div>
        )}

        <section>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="title-font text-xl font-bold text-amber-100">1. Zvolte národ ({NATIONS.length})</h2>
            <div className="flex gap-1">
              {(['Vše', 'Snadné', 'Střední', 'Těžké'] as const).map((l, i) => (
                <button key={l} className={diffFilter === i ? 'btn-gold px-2 py-0.5 text-sm' : 'btn-stone px-2 py-0.5 text-sm'} onClick={() => setDiffFilter(i as 0 | 1 | 2 | 3)}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {NATIONS.filter((n) => diffFilter === 0 || n.difficulty === diffFilter).map((n) => (
              <button
                key={n.id}
                onClick={() => {
                  sound.play('click');
                  setNationId(n.id);
                }}
                className={`parchment rounded-xl p-3 text-left transition ${nationId === n.id ? 'ring-4 ring-amber-400' : 'opacity-85 hover:opacity-100'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-block h-6 w-4 rounded-sm" style={{ background: n.color, border: '2px solid #292524' }} />
                    <span className="title-font text-lg font-bold">{n.name}</span>
                  </div>
                  <DifficultyBadge level={n.difficulty} />
                </div>
                <div className="text-xs italic text-stone-600">„{n.motto}“</div>
                <p className="mt-1 text-sm text-stone-800">{n.description}</p>
                <ul className="mt-2 space-y-0.5 text-xs text-stone-800">
                  {n.bonuses.map((b) => (
                    <li key={b}>✦ {b}</li>
                  ))}
                </ul>
                <p className="mt-2 rounded bg-stone-900/10 p-1.5 text-[11px] text-stone-700">{n.difficultyNote}</p>
              </button>
            ))}
          </div>
        </section>

        <section>
          <h2 className="title-font mb-2 text-xl font-bold text-amber-100">2. Zvolte počátečního hrdinu</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {HEROES.map((h) => (
              <button
                key={h.id}
                onClick={() => {
                  sound.play('click');
                  setHeroId(h.id);
                }}
                className={`parchment rounded-xl p-3 text-left transition ${heroId === h.id ? 'ring-4 ring-amber-400' : 'opacity-85 hover:opacity-100'}`}
              >
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full text-xl" style={{ background: h.color, border: '2px solid #292524' }}>
                    {h.id === 'sylvie' ? '🏹' : h.id === 'kaelen' ? '⚔️' : '🔮'}
                  </span>
                  <div>
                    <div className="title-font font-bold leading-tight">{h.name}</div>
                    <div className="text-xs text-stone-600">{h.title}</div>
                  </div>
                </div>
                <p className="mt-1 text-sm text-stone-800">{h.description}</p>
                <div className="mt-1 text-xs">
                  <b>{h.abilityName}:</b> {h.abilityDescription}
                </div>
                <div className="mt-1 text-xs">
                  <b>Aura – {h.auraName}:</b> {h.auraDescription}
                </div>
              </button>
            ))}
          </div>
        </section>

        <div className="flex justify-center">
          <button className="btn-gold px-8 py-3 text-xl" onClick={start}>
            ⚔️ Začít novou výpravu
          </button>
        </div>
      </div>

      {confirmNew && (
        <Modal onClose={() => setConfirmNew(false)} title="Začít novou výpravu?">
          <p>Rozehraná výprava bude ukončena a zapsána do Síně slávy jako opuštěná.</p>
          <div className="mt-4 flex justify-end gap-2">
            <button className="btn-stone" onClick={() => setConfirmNew(false)}>
              Zpět
            </button>
            <button
              className="btn-red"
              onClick={() => {
                setConfirmNew(false);
                onStart(nationId, heroId);
              }}
            >
              <RotateCcw size={16} /> Ano, začít znovu
            </button>
          </div>
        </Modal>
      )}

      {showHelp && (
        <Modal onClose={() => setShowHelp(false)} title="Jak hrát" wide>
          <HelpContent />
        </Modal>
      )}

      {showHof && (
        <Modal onClose={() => setShowHof(false)} title="Síň slávy a statistiky" wide>
          <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
            <Stat label="Odehrané výpravy" value={stats.totalRuns} />
            <Stat label="Vítězné výpravy" value={stats.victories} />
            <Stat label="Nejlepší série výher" value={`${stats.bestEndlessStreak} / 100`} />
            <Stat label="Nejoblíbenější národ" value={favorite ? NATION_MAP[favorite[0]]?.name ?? '–' : '–'} />
            <Stat label="Nejvyšší poškození v bitvě" value={Math.round(stats.highestBattleDamage).toLocaleString('cs-CZ')} />
            <Stat label="Nejsilnější úder" value={Math.round(stats.bestHit).toLocaleString('cs-CZ')} />
            <Stat label="Duchové v archivu" value={ghostCount} />
            <Stat label="Titul" value={stats.emperorTitle ? 'Legendární Císař 👑' : '–'} />
          </div>
          <h3 className="title-font mt-4 text-lg font-bold">Poslední výpravy</h3>
          {stats.hallOfFame.length === 0 && <p className="text-sm text-stone-600">Zatím žádné záznamy. Vaše legenda teprve začíná.</p>}
          <div className="mt-1 space-y-1">
            {[...stats.hallOfFame]
              .sort((a, b) => b.trophies - a.trophies || b.endedAt - a.endedAt)
              .slice(0, 15)
              .map((h) => (
                <div key={h.runId} className="flex items-center justify-between rounded bg-stone-900/10 px-2 py-1 text-sm">
                  <span>
                    {h.result === 'EMPEROR' ? '👑' : h.result === 'VICTORY' ? '🏆' : h.result === 'ABANDONED' ? '🏳️' : '💀'} {NATION_MAP[h.nationId]?.name} ·{' '}
                    {HERO_MAP[h.heroId]?.name}
                  </span>
                  <span className="font-bold">
                    {h.trophies} výher · den {h.day} · {RESULT_LABEL[h.result]}
                  </span>
                </div>
              ))}
          </div>
        </Modal>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg bg-stone-900/10 p-2">
      <div className="text-[11px] uppercase tracking-wide text-stone-600">{label}</div>
      <div className="title-font text-lg font-bold">{value}</div>
    </div>
  );
}
