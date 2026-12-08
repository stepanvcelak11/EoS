import { useCallback, useEffect, useRef, useState } from 'react';
import BattleScreen from './components/BattleScreen';
import ChoiceModal from './components/ChoiceModal';
import { HelpContent } from './components/HelpContent';
import ShopScreen from './components/ShopScreen';
import StartScreen from './components/StartScreen';
import { SettingsModal } from './components/SettingsModal';
import { useSettings } from './utils/settings';
import VictoryModal, { type EndKind } from './components/VictoryModal';
import { Art, Modal } from './components/ui';
import { generateOpponent, snapshotGhost } from './engine/ai';
import { WIN_GOAL, applyBattleResult, beginDay, cancelChoice, chooseOption, createRun, enterEndless, type BattleOutcome, type RunOptions } from './engine/run';
import { checkAchievements, type AchDef } from './data/achievements';
import { MAX_RANK } from './data/modes';
import { sound } from './engine/soundEngine';
import { addGhost, defaultStats, loadGhosts, loadMuted, loadRun, loadRunBackup, loadStats, loadTutorialSeen, saveMuted, saveRun, saveStats, saveTutorialSeen } from './storage/db';
import type { GhostSnapshot, GlobalStats, HallOfFameEntry, RunState } from './types/game';

type Screen = 'LOADING' | 'START' | 'SHOP' | 'BATTLE';

function hofEntry(run: RunState, result: HallOfFameEntry['result']): HallOfFameEntry {
  return {
    runId: run.runId,
    nationId: run.nationId,
    wins: run.wins,
    day: run.day,
    endedAt: Date.now(),
    result,
    level: run.level,
    title: result === 'VICTORY' ? 'Vítěz' : '',
    rank: run.rank,
    daily: run.daily,
  };
}

/** Zápis konce (nebo milníku) výpravy do statistik: síň slávy, denní výzva, hodnosti */
function recordRun(stats: GlobalStats, run: RunState, result: HallOfFameEntry['result']): GlobalStats {
  let s = upsertHof(stats, hofEntry(run, result));
  if (run.daily) {
    const best = s.dailyBest ?? {};
    s = { ...s, dailyBest: { ...best, [run.daily]: Math.max(best[run.daily] ?? 0, run.wins) } };
  } else if (run.wins >= WIN_GOAL) {
    const r = run.rank ?? 0;
    s = { ...s, rankBeaten: Math.max(s.rankBeaten ?? -1, r), rankUnlocked: Math.max(s.rankUnlocked ?? 0, Math.min(MAX_RANK, r + 1)) };
  }
  return s;
}

function AchToast({ list, onDone }: { list: AchDef[]; onDone: () => void }) {
  useEffect(() => {
    if (!list.length) return;
    sound.play('levelup');
    const t = window.setTimeout(onDone, 3800);
    return () => clearTimeout(t);
  }, [list, onDone]);
  if (!list.length) return null;
  const a = list[0];
  return (
    <div className="pointer-events-none fixed inset-x-0 top-2 z-[90] flex justify-center px-2">
      <div key={a.id} className="parchment ach-toast flex items-center gap-2 rounded-xl px-3 py-1.5 shadow-2xl" style={{ border: '2px solid #b45309' }}>
        <Art k={a.art} size={34} />
        <div className="leading-tight">
          <div className="text-[10px] font-bold uppercase tracking-wide text-amber-700">Úspěch odemčen{list.length > 1 ? ` (+${list.length - 1})` : ''}</div>
          <div className="title-font text-base font-bold text-stone-900">{a.name}</div>
          <div className="text-[11px] text-stone-700">{a.desc}</div>
        </div>
      </div>
    </div>
  );
}

function upsertHof(stats: GlobalStats, e: HallOfFameEntry): GlobalStats {
  const list = stats.hallOfFame.filter((h) => h.runId !== e.runId);
  list.push(e);
  list.sort((a, b) => b.wins - a.wins || a.day - b.day || b.endedAt - a.endedAt);
  return { ...stats, hallOfFame: list.slice(0, 50) };
}

/** Na dotykových zařízeních na výšku vyzve k otočení – hra je navržena na šířku */
function RotateHint() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const touch = window.matchMedia('(pointer: coarse)').matches;
    const on = () => setShow(touch && window.innerHeight > window.innerWidth);
    on();
    window.addEventListener('resize', on);
    window.addEventListener('orientationchange', on);
    try {
      (screen.orientation as unknown as { lock?: (o: string) => Promise<void> })?.lock?.('landscape').catch(() => {});
    } catch {
      /* zámek orientace nemusí být podporován */
    }
    return () => {
      window.removeEventListener('resize', on);
      window.removeEventListener('orientationchange', on);
    };
  }, []);
  if (!show) return null;
  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 bg-stone-950 p-6 text-center text-amber-50">
      <div className="rotate-hint">
        <svg width="90" height="90" viewBox="0 0 90 90" fill="none" stroke="#fbbf24" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="28" y="10" width="34" height="62" rx="6" />
          <line x1="40" y1="64" x2="50" y2="64" />
          <path d="M14 58 A34 34 0 0 1 20 26" />
          <path d="M14 26 L20 26 L21 32" />
        </svg>
      </div>
      <div className="title-font text-2xl font-bold">Otočte zařízení na šířku</div>
      <div className="max-w-xs text-sm text-amber-100/80">Empires of Synergy se hraje na šířku – uvidíte celé bojiště i pevnost najednou.</div>
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('LOADING');
  const [run, setRun] = useState<RunState | null>(null);
  const [stats, setStats] = useState<GlobalStats>(defaultStats());
  const [ghosts, setGhosts] = useState<GhostSnapshot[]>([]);
  const [muted, setMuted] = useState(loadMuted());
  const [endModal, setEndModal] = useState<{ kind: EndKind; run: RunState } | null>(null);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const settings = useSettings();
  useEffect(() => sound.setVolume(settings.volume), [settings.volume]);
  const statsRef = useRef(stats);
  statsRef.current = stats;

  useEffect(() => {
    sound.setMuted(muted);
    saveMuted(muted);
  }, [muted]);

  useEffect(() => {
    (async () => {
      const [r, s, g] = await Promise.all([loadRun(), loadStats(), loadGhosts()]);
      const backup = loadRunBackup();
      let active = r ?? backup ?? null;
      if (r && backup && backup.runId === r.runId && JSON.stringify(backup) !== JSON.stringify(r)) active = backup;
      if (active && active.phase === 'ENDED') active = null;
      setRun(active);
      setStats(s);
      setGhosts(g);
      setScreen('START');
    })();
  }, []);

  useEffect(() => {
    if (screen === 'LOADING') return;
    void saveRun(run);
  }, [run, screen]);

  const [achQueue, setAchQueue] = useState<AchDef[]>([]);
  const updateStats = useCallback((fn: (s: GlobalStats) => GlobalStats, ctx?: { run: RunState | null; battle?: { won: boolean; damage: number; boss: boolean } }) => {
    let next = fn(statsRef.current);
    const chk = checkAchievements({ stats: next, run: ctx?.run ?? null, battle: ctx?.battle });
    next = chk.stats;
    if (chk.unlocked.length) setAchQueue((q) => [...q, ...chk.unlocked]);
    statsRef.current = next;
    setStats(next);
    void saveStats(next);
  }, []);

  const doneToast = useCallback(() => setAchQueue((q) => q.slice(1)), []);
  const startRun = (nationId: string, pool: string[], opts: RunOptions & { seed?: number } = {}) => {
    if (run && run.phase !== 'ENDED') updateStats((s) => recordRun(s, run, run.victoryShown ? 'VICTORY' : 'ABANDONED'));
    const r = createRun(nationId, opts.seed, pool, opts);
    updateStats((s) => ({ ...s, totalRuns: s.totalRuns + 1, nationPlays: { ...s.nationPlays, [nationId]: (s.nationPlays[nationId] ?? 0) + 1 } }));
    setRun(r);
    setScreen('SHOP');
    sound.play('levelup');
    if (!loadTutorialSeen()) setShowTutorial(true);
  };

  const continueRun = () => {
    if (!run) return;
    setScreen(run.phase === 'BATTLE' && run.opponent ? 'BATTLE' : 'SHOP');
  };

  const startBattle = () => {
    if (!run || run.pendingChoice) return;
    const opp = generateOpponent(run, ghosts);
    setRun({ ...run, phase: 'BATTLE', opponent: opp });
    setScreen('BATTLE');
  };

  const finishBattle = (res: BattleOutcome) => {
    if (!run) return;
    const before = run;
    const post = applyBattleResult(before, res);
    if (res.won) {
      const snap = snapshotGhost(before);
      void addGhost(snap);
      setGhosts((g) => [...g.filter((x) => x.id !== snap.id), snap].slice(-80));
    }
    updateStats(
      (s) => ({
        ...s,
        highestBattleDamage: Math.max(s.highestBattleDamage, res.damageDealt),
        bestWins: Math.max(s.bestWins, post.state.wins),
        battlesWon: (s.battlesWon ?? 0) + (res.won ? 1 : 0),
      }),
      { run: { ...post.state, slots: before.slots, gold: before.gold }, battle: { won: res.won, damage: res.damageDealt, boss: !!before.opponent?.isBoss } },
    );
    if (post.defeated) {
      updateStats((s) => recordRun(s, post.state, post.state.victoryShown ? 'VICTORY' : 'DEFEAT'), { run: post.state });
      setRun(post.state);
      setScreen('SHOP');
      setEndModal({ kind: post.state.victoryShown ? 'VICTORY' : 'DEFEAT', run: post.state });
      return;
    }
    if (post.showVictory) {
      updateStats((s) => recordRun({ ...s, victories: s.victories + 1 }, post.state, 'VICTORY'), { run: post.state });
      const st = { ...post.state, phase: 'SHOP' as const };
      setRun(st);
      setScreen('SHOP');
      setEndModal({ kind: 'MILESTONE', run: st });
      return;
    }
    setRun(beginDay({ ...post.state, phase: 'SHOP' }));
    setScreen('SHOP');
  };

  const endRunToMenu = () => {
    setEndModal(null);
    setRun(null);
    void saveRun(null);
    setScreen('START');
  };

  const abandon = () => {
    if (!run) return;
    updateStats((s) => recordRun(s, run, run.victoryShown ? 'VICTORY' : 'ABANDONED'), { run });
    setRun(null);
    void saveRun(null);
    setScreen('START');
  };

  if (screen === 'LOADING') {
    return (
      <div className="flex h-full items-center justify-center text-amber-100">
        <div className="text-center">
          <div className="flex animate-pulse justify-center">
            <Art k="citadel" size={72} />
          </div>
          <div className="title-font mt-2 text-xl">Načítání…</div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full" onPointerDown={() => sound.unlock()}>
      <RotateHint />
      <AchToast list={achQueue} onDone={doneToast} />
      {showSettings && (
        <SettingsModal
          onClose={() => setShowSettings(false)}
          muted={muted}
          onToggleMute={() => setMuted((m) => !m)}
          onShowTutorial={
            screen === 'SHOP'
              ? () => {
                  setShowSettings(false);
                  setShowTutorial(true);
                }
              : undefined
          }
          onResetStats={() => {
            const s = defaultStats();
            setStats(s);
            void saveStats(s);
          }}
        />
      )}
      {screen === 'START' && <StartScreen savedRun={run} stats={stats} onOpenSettings={() => setShowSettings(true)} onStart={startRun} onContinue={continueRun} />}
      {screen === 'SHOP' && run && (
        <ShopScreen run={run} onOpenSettings={() => setShowSettings(true)} onRunChange={setRun} onStartBattle={startBattle} onAbandon={abandon} onMenu={() => setScreen('START')} />
      )}
      {screen === 'BATTLE' && run && run.opponent && <BattleScreen key={`${run.runId}_${run.day}`} run={run} onFinish={finishBattle} />}

      {screen === 'SHOP' && run && run.pendingChoice && !endModal && !showTutorial && run.phase !== 'ENDED' && (
        <ChoiceModal
          run={run}
          onChoose={(id) => {
            const res = chooseOption(run, id);
            if (res.sound) sound.play(res.sound);
            setRun(res.state);
          }}
          onCancel={() => setRun(cancelChoice(run))}
        />
      )}

      {endModal && (
        <VictoryModal
          run={endModal.run}
          kind={endModal.kind}
          onEnd={endRunToMenu}
          onEndless={() => {
            setEndModal(null);
            setRun(beginDay(enterEndless(endModal.run)));
            setScreen('SHOP');
          }}
        />
      )}

      {showTutorial && (
        <Modal
          title="Vítejte, veliteli!"
          wide
          onClose={() => {
            setShowTutorial(false);
            saveTutorialSeen();
          }}
        >
          <HelpContent />
          <div className="mt-4 flex justify-end">
            <button
              className="btn-gold"
              onClick={() => {
                setShowTutorial(false);
                saveTutorialSeen();
              }}
            >
              Rozumím, do toho!
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
