import { useCallback, useEffect, useRef, useState } from 'react';
import StartScreen from './components/StartScreen';
import ShopScreen from './components/ShopScreen';
import BattleScreen, { type BattleResult } from './components/BattleScreen';
import EncounterModal from './components/EncounterModal';
import VictoryModal, { type EndKind } from './components/VictoryModal';
import { NATION_MAP } from './data/nations';
import { generateOpponent, snapshotKingdom } from './engine/aiOpponentEngine';
import { applyBattleResult, applyEncounter, beginDay, createRun, enterEndless } from './engine/shopEngine';
import { sound } from './engine/soundEngine';
import { computeTotalPower } from './engine/synergyEngine';
import { addGhost, defaultStats, loadGhosts, loadMuted, loadRun, loadRunBackup, loadStats, loadTutorialSeen, saveMuted, saveRun, saveStats, saveTutorialSeen } from './storage/db';
import type { GlobalStats, HallOfFameEntry, KingdomSnapshot, RunState } from './types/game';
import { Modal } from './components/ui';
import { HelpContent } from './components/HelpContent';

type Screen = 'LOADING' | 'START' | 'SHOP' | 'BATTLE';

function hofEntry(run: RunState, result: HallOfFameEntry['result']): HallOfFameEntry {
  return {
    runId: run.runId,
    nationId: run.nationId,
    heroId: run.heroId,
    trophies: run.trophies,
    day: run.day,
    endedAt: Date.now(),
    result,
    totalPower: computeTotalPower(run.buildings, run.nationId, run.activePerks),
    title: result === 'EMPEROR' ? 'Legendární Císař' : result === 'VICTORY' ? 'Vítěz' : '',
  };
}

function upsertHof(stats: GlobalStats, e: HallOfFameEntry): GlobalStats {
  const list = stats.hallOfFame.filter((h) => h.runId !== e.runId);
  list.push(e);
  list.sort((a, b) => b.trophies - a.trophies || b.endedAt - a.endedAt);
  return { ...stats, hallOfFame: list.slice(0, 50) };
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('LOADING');
  const [run, setRun] = useState<RunState | null>(null);
  const [stats, setStats] = useState<GlobalStats>(defaultStats());
  const [ghosts, setGhosts] = useState<KingdomSnapshot[]>([]);
  const [muted, setMuted] = useState(loadMuted());
  const [endModal, setEndModal] = useState<{ kind: EndKind | 'MILESTONE'; run: RunState } | null>(null);
  const [showTutorial, setShowTutorial] = useState(false);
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
      if (r && backup && backup.runId === r.runId && JSON.stringify(backup).length !== JSON.stringify(r).length) {
        // novější je záloha zapsaná synchronně těsně před zavřením
        active = backup;
      }
      if (active && active.phase === 'ENDED') active = null;
      setRun(active);
      setStats(s);
      setGhosts(g);
      setScreen('START');
    })();
  }, []);

  // automatické ukládání po každé změně
  useEffect(() => {
    if (screen === 'LOADING') return;
    void saveRun(run);
  }, [run, screen]);

  const updateStats = useCallback((fn: (s: GlobalStats) => GlobalStats) => {
    const next = fn(statsRef.current);
    statsRef.current = next;
    setStats(next);
    void saveStats(next);
  }, []);

  const startRun = (nationId: string, heroId: string) => {
    if (run && run.phase !== 'ENDED') updateStats((s) => upsertHof(s, hofEntry(run, run.victoryShown ? 'VICTORY' : 'ABANDONED')));
    const r = createRun(nationId, heroId);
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
    if (!run) return;
    const opp = generateOpponent(run, ghosts);
    setRun({ ...run, phase: 'BATTLE', opponent: opp });
    setScreen('BATTLE');
  };

  const finishBattle = (res: BattleResult) => {
    if (!run) return;
    const before = run;
    const post = applyBattleResult(before, res);
    if (res.won) {
      const snap = snapshotKingdom(before, computeTotalPower(before.buildings, before.nationId, before.activePerks), NATION_MAP[before.nationId]?.name ?? 'Říše');
      void addGhost(snap);
      setGhosts((g) => [...g.filter((x) => x.id !== snap.id), snap].slice(-80));
    }
    updateStats((s) => ({
      ...s,
      highestBattleDamage: Math.max(s.highestBattleDamage, res.damageDealt),
      bestHit: Math.max(s.bestHit, res.bestHit),
      bestEndlessStreak: Math.max(s.bestEndlessStreak, post.state.trophies),
    }));
    if (post.emperor) {
      updateStats((s) => upsertHof({ ...s, emperorTitle: true }, hofEntry(post.state, 'EMPEROR')));
      setRun(post.state);
      setEndModal({ kind: 'EMPEROR', run: post.state });
      return;
    }
    if (post.defeated) {
      updateStats((s) => upsertHof(s, hofEntry(post.state, post.state.victoryShown ? 'VICTORY' : 'DEFEAT')));
      setRun(post.state);
      setEndModal({ kind: post.state.victoryShown ? 'VICTORY' : 'DEFEAT', run: post.state });
      return;
    }
    if (post.showVictory) {
      updateStats((s) => upsertHof({ ...s, victories: s.victories + 1 }, hofEntry(post.state, 'VICTORY')));
      setRun({ ...post.state, phase: 'SHOP' });
      setEndModal({ kind: 'MILESTONE', run: post.state });
      return;
    }
    setRun(beginDay(post.state));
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
    updateStats((s) => upsertHof(s, hofEntry(run, run.victoryShown ? 'VICTORY' : 'ABANDONED')));
    setRun(null);
    void saveRun(null);
    setScreen('START');
  };

  if (screen === 'LOADING') {
    return (
      <div className="flex h-full items-center justify-center text-amber-100">
        <div className="text-center">
          <div className="animate-pulse text-5xl">🏰</div>
          <div className="title-font mt-2 text-xl">Načítání říše…</div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full" onPointerDown={() => sound.unlock()}>
      {screen === 'START' && (
        <StartScreen
          savedRun={run}
          stats={stats}
          ghostCount={ghosts.length}
          muted={muted}
          onToggleMute={() => setMuted((m) => !m)}
          onStart={startRun}
          onContinue={continueRun}
        />
      )}
      {screen === 'SHOP' && run && (
        <ShopScreen run={run} muted={muted} onToggleMute={() => setMuted((m) => !m)} onRunChange={setRun} onStartBattle={startBattle} onAbandon={abandon} />
      )}
      {screen === 'BATTLE' && run && run.opponent && <BattleScreen key={`${run.runId}_${run.day}`} run={run} onFinish={finishBattle} />}

      {screen === 'SHOP' && run && run.pendingEncounter && !endModal && (
        <EncounterModal
          run={run}
          onChoose={(id) => {
            const res = applyEncounter(run, id);
            if (res.sound) sound.play(res.sound);
            setRun(res.state);
          }}
        />
      )}

      {endModal && (
        <VictoryModal
          run={endModal.run}
          kind={endModal.kind}
          onEnd={() => {
            if (endModal.kind === 'MILESTONE') updateStats((s) => upsertHof(s, hofEntry(endModal.run, 'VICTORY')));
            endRunToMenu();
          }}
          onEndless={() => {
            setEndModal(null);
            setRun(beginDay(enterEndless(endModal.run)));
            setScreen('SHOP');
          }}
        />
      )}

      {showTutorial && (
        <Modal
          title="Vítejte, vládce!"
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
