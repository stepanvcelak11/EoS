import { useEffect, useRef, useState } from 'react';
import { drawTitle } from '../canvas/titleScene';
import { NATIONS, NATION_MAP } from '../data/nations';
import { WIN_GOAL, ageName } from '../engine/run';
import { sound } from '../engine/soundEngine';
import type { GlobalStats, RunState, Tag } from '../types/game';
import { HelpContent } from './HelpContent';
import { ItemCodex } from './ItemCodex';
import { viewSize } from '../utils/zoom';
import { getSettings } from '../utils/settings';
import { Art, DifficultyBadge, ItemDetail, ItemTile, Modal, TagChip, UiIcon } from './ui';
import { ITEM_MAP, MIN_POOL, NATION_SETS, NEUTRAL_SETS } from '../data/items';
import { MAX_RANK, RANKS, dailyParams, describeMods, rankMods } from '../data/modes';
import { ACHIEVEMENTS } from '../data/achievements';
import type { RunOptions } from '../engine/run';

interface Props {
  savedRun: RunState | null;
  stats: GlobalStats;
  onOpenSettings: () => void;
  onStart: (nationId: string, pool: string[], opts?: RunOptions & { seed?: number }) => void;
  onContinue: () => void;
}

const RESULT_LABEL: Record<string, string> = { VICTORY: 'Vítězství', DEFEAT: 'Porážka', ABANDONED: 'Opuštěno' };

export default function StartScreen({ savedRun, stats, onOpenSettings, onStart, onContinue }: Props) {
  const [nationId, setNationId] = useState(() => loadPick().leader);
  const [pool, setPool] = useState<string[]>(() => loadPick().pool);
  const [focusId, setFocusId] = useState(() => loadPick().leader);
  const [itemInfo, setItemInfo] = useState<string | null>(null);
  useEffect(() => {
    try {
      localStorage.setItem(PICK_KEY, JSON.stringify({ leader: nationId, pool }));
    } catch {
      /* ignore */
    }
  }, [nationId, pool]);
  const records: Record<string, { best: number; won: boolean }> = {};
  for (const h of stats.hallOfFame) {
    const r = (records[h.nationId] ??= { best: 0, won: false });
    r.best = Math.max(r.best, h.wins);
    if (h.wins >= WIN_GOAL) r.won = true;
  }
  const inPool = (id: string) => id === nationId || pool.includes(id);
  const poolCount = new Set([nationId, ...pool.filter((x) => NATION_MAP[x])]).size;
  const missing = Math.max(0, MIN_POOL - poolCount);
  const toggle = (id: string) => {
    if (id === nationId) return;
    setPool((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  };
  const randomPool = () => {
    const others = NATIONS.map((n) => n.id).filter((id) => id !== nationId);
    for (let i = others.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [others[i], others[j]] = [others[j], others[i]];
    }
    setPool([nationId, ...others.slice(0, MIN_POOL - 1), ...pool.filter((x) => NEUTRAL_SETS[x])]);
  };
  const [showHof, setShowHof] = useState(false);
  const [showAch, setShowAch] = useState(false);
  const [codex, setCodex] = useState<string | null>(null);
  const [showDaily, setShowDaily] = useState(false);
  const [showRank, setShowRank] = useState(false);
  // starší vítězné výpravy (před zavedením hodností) odemykají aspoň Poručíka
  const rankMax = Math.min(MAX_RANK, Math.max(stats.rankUnlocked ?? 0, stats.hallOfFame.some((h) => h.wins >= WIN_GOAL && !h.daily) ? 1 : 0));
  const [rank, setRank] = useState(() => Math.min(rankMax, Number(localStorage.getItem('eos-rank') ?? 0) || 0));
  useEffect(() => {
    try {
      localStorage.setItem('eos-rank', String(rank));
    } catch {
      /* ignore */
    }
  }, [rank]);
  const daily = dailyParams();
  const dailyBest = stats.dailyBest?.[daily.key];
  const achCount = Object.keys(stats.achievements ?? {}).filter((id) => ACHIEVEMENTS.some((a) => a.id === id)).length;
  const [pendingDaily, setPendingDaily] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);
  const nation = NATION_MAP[focusId];
  const list = NATIONS;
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
    if (missing > 0) return;
    onStart(nationId, [...new Set([nationId, ...pool])], { rank });
  };
  const startDaily = () => {
    sound.unlock();
    if (active && !pendingDaily) {
      setPendingDaily(true);
      return;
    }
    onStart(daily.nationId, daily.pool, { seed: daily.seed, daily: daily.key, dailyMod: daily.mod.id });
  };
  const wide = vw >= 760;

  const nationCard = (n: (typeof NATIONS)[number]) => {
    const on = inPool(n.id);
    const lead = n.id === nationId;
    const foc = n.id === focusId;
    return (
      <button
        key={n.id}
        onClick={() => {
          sound.unlock();
          setConfirmNew(false);
          if (foc || !on) toggle(n.id);
          setFocusId(n.id);
        }}
        className={`relative flex flex-col items-center justify-center rounded-lg transition ${short ? 'gap-0.5 px-0.5 py-1' : 'gap-1 p-1.5'} ${on ? 'bg-amber-200 shadow-lg' : 'bg-amber-50/60 hover:-translate-y-0.5 hover:bg-amber-100'}`}
        style={{ border: on ? '2px solid #1c1917' : '2px solid rgba(28,25,23,0.25)', boxShadow: foc ? '0 0 0 3px #fbbf24, 0 4px 10px rgba(0,0,0,0.35)' : undefined, opacity: on ? 1 : 0.72 }}
      >
        <span className="absolute left-1 top-1 flex h-4 w-4 items-center justify-center rounded text-[11px] font-bold leading-none" style={{ background: on ? '#15803d' : 'rgba(28,25,23,0.12)', color: '#fff', border: '1px solid #1c1917' }}>
          {on ? '✓' : ''}
        </span>
        {lead && (
          <span className="absolute right-0.5 top-0.5">
            <Art k="crown" size={short ? 16 : 20} />
          </span>
        )}
        {records[n.id]?.best > 0 && (
          <span
            className="absolute bottom-0.5 right-0.5 flex items-center gap-px rounded px-0.5 text-[9px] font-bold leading-3"
            style={{ background: records[n.id].won ? '#fbbf24' : 'rgba(28,25,23,0.15)', border: '1px solid rgba(28,25,23,0.6)' }}
            title={records[n.id].won ? 'Výprava dokončena' : `Rekord: ${records[n.id].best} vítězství`}
          >
            {records[n.id].won ? <Art k="trophy" size={13} /> : records[n.id].best}
          </span>
        )}
        <Art k={`flag:${n.flag}`} size={short ? 28 : 40} />
        <span className={`text-center font-bold leading-tight ${short ? 'text-[10px]' : 'text-xs'}`}>{n.name}</span>
        <span className="text-[10px] font-bold leading-none" style={{ color: DIFF_COL[n.difficulty] }}>
          {'◆'.repeat(n.difficulty)}
        </span>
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
          <button className="btn-gold px-2 py-1 text-sm" onClick={() => setShowDaily(true)} aria-label="Denní výzva">
            <Art k="scroll" size={18} /> {wide ? 'Denní výzva' : 'Výzva'}
            {dailyBest !== undefined && <span className="rounded bg-stone-900/80 px-1 text-[10px] text-amber-100">{dailyBest}</span>}
          </button>
          <button className="btn-stone px-2 py-1 text-sm" onClick={() => setShowAch(true)} aria-label="Úspěchy">
            <Art k="trophy" size={16} /> {wide ? 'Úspěchy' : ''} <span className="text-[11px] opacity-80">{achCount}/{ACHIEVEMENTS.length}</span>
          </button>
          <button className="btn-stone px-2 py-1 text-sm" onClick={() => setCodex(focusId)} aria-label="Encyklopedie předmětů">
            <Art k="chest" size={16} /> {wide ? 'Předměty' : ''}
          </button>
          <button className="btn-stone px-2 py-1 text-sm" onClick={() => setShowHelp(true)} aria-label="Jak hrát">
            <UiIcon name="book" size={16} /> {wide ? 'Jak hrát' : ''}
          </button>
          <button className="btn-stone px-2 py-1 text-sm" onClick={() => setShowHof(true)} aria-label="Síň slávy">
            <UiIcon name="trophy" size={16} /> {wide ? 'Síň slávy' : ''}
          </button>
          <button className="btn-stone px-2 py-1" onClick={onOpenSettings} aria-label="Nastavení">
            <UiIcon name="gear" size={16} />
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
              <div className="min-w-0 leading-tight">
                <h2 className={`title-font flex items-center gap-2 font-bold ${short ? 'text-base' : 'text-xl'}`}>
                  Národy výpravy
                  {Object.values(records).some((r) => r.won) && (
                    <span className="flex items-center gap-0.5 rounded bg-amber-400/80 px-1 font-sans text-[10px] leading-4 text-stone-900" title="Národy, se kterými jste dosáhli 10 vítězství">
                      <Art k="trophy" size={12} /> {Object.values(records).filter((r) => r.won).length}/{NATIONS.length}
                    </span>
                  )}
                </h2>
                <div className={`font-bold ${short ? 'text-[10px]' : 'text-xs'} ${missing ? 'text-red-800' : 'text-green-800'}`}>
                  Vybráno {poolCount} z min. {MIN_POOL} · jejich předměty budou v obchodě
                </div>
              </div>
              <div className="flex shrink-0 gap-1 text-[11px]">
                <button className="rounded bg-stone-900/10 px-2 py-0.5 font-bold hover:bg-stone-900/20" onClick={randomPool}>
                  Náhodně
                </button>
                <button className="rounded bg-stone-900/10 px-2 py-0.5 font-bold hover:bg-stone-900/20" onClick={() => setPool([...NATIONS.map((n) => n.id), ...pool.filter((x) => NEUTRAL_SETS[x])])}>
                  Vše
                </button>
                <button className="rounded bg-stone-900/10 px-2 py-0.5 font-bold hover:bg-stone-900/20" onClick={() => setPool([nationId, ...pool.filter((x) => NEUTRAL_SETS[x])])}>
                  Nic
                </button>
              </div>
            </div>
            <div className={`grid min-h-0 grid-cols-5 gap-1.5 overflow-y-auto scrollbar-thin p-0.5 ${short ? 'flex-1 auto-rows-fr' : ''}`}>{list.map(nationCard)}</div>
            <div className="mt-1.5 flex items-center gap-1.5">
              <span className={`shrink-0 font-bold leading-tight text-stone-700 ${short ? 'text-[10px]' : 'text-xs'}`}>
                Neutrální sady
                <br />
                <span className="font-normal">vždy ve hře</span>
              </span>
              {Object.entries(NEUTRAL_SETS).map(([id, ns]) => {
                return (
                  <button
                    key={id}
                    onClick={() => setFocusId(id)}
                    className={`flex min-w-0 flex-1 items-center gap-1 rounded-md bg-stone-300/70 px-1 py-0.5 text-left font-bold ${short ? 'text-[10px]' : 'text-xs'}`}
                    style={{ border: '2px solid #57534e', boxShadow: focusId === id ? '0 0 0 3px #fbbf24' : undefined }}
                  >
                    <Art k={ns.art} size={short ? 16 : 20} />
                    <span className="truncate">{ns.name}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <aside className="flex min-h-0 shrink-0 flex-col gap-1.5" style={{ width: short ? 250 : 'clamp(260px, 32%, 380px)' }}>
            {NEUTRAL_SETS[focusId] && (
              <div className="parchment anim-in flex min-h-0 flex-1 flex-col overflow-y-auto scrollbar-thin rounded-xl p-2.5" key={focusId} style={{ background: 'linear-gradient(135deg, rgba(244,234,208,0.96), rgba(226,204,154,0.96))' }}>
                <div className="flex items-center gap-2.5">
                  <Art k={NEUTRAL_SETS[focusId].art} size={short ? 36 : 48} />
                  <div>
                    <div className={`title-font font-bold leading-tight ${short ? 'text-base' : 'text-xl'}`}>{NEUTRAL_SETS[focusId].name}</div>
                    <div className="text-[11px] font-bold text-stone-600">Neutrální sada · vždy ve hře</div>
                  </div>
                </div>
                <p className={`mt-1.5 text-stone-800 ${short ? 'text-[11px] leading-snug' : 'text-sm'}`}>{NEUTRAL_SETS[focusId].desc} Její předměty se objevují v každé výpravě a nepočítají se do 8 národů.</p>
                <div className="mt-1.5 grid grid-cols-8 gap-0.5">
                  {NEUTRAL_SETS[focusId].items.map((id) => (
                    <button key={id} onClick={() => setItemInfo(id)} title={ITEM_MAP[id]?.name}>
                      <ItemTile def={ITEM_MAP[id]} size={short ? 24 : 29} />
                    </button>
                  ))}
                </div>
              </div>
            )}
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
                {(stats.nationPlays[nation.id] ?? 0) > 0 && (
                  <div className={`mt-1 flex items-center gap-1 font-bold text-stone-700 ${short ? 'text-[10px]' : 'text-xs'}`}>
                    <Art k="trophy" size={14} /> Rekord: {records[nation.id]?.best ?? 0} vítězství · výprav: {stats.nationPlays[nation.id]}
                    {records[nation.id]?.won && <span className="rounded bg-amber-400 px-1 text-stone-900">Dobyto</span>}
                  </div>
                )}
                <div className={`mt-1.5 flex items-center justify-between font-bold text-stone-800 ${short ? 'text-[10px]' : 'text-xs'}`}>
                  Předměty národa
                  <button className="rounded bg-stone-900/10 px-1.5 text-[10px] font-bold hover:bg-stone-900/20" onClick={() => setCodex(nation.id)}>
                    Podrobně ›
                  </button>
                </div>
                <div className="mt-0.5 grid grid-cols-8 gap-0.5">
                  {(NATION_SETS[nation.id] ?? []).map((id) => (
                    <button key={id} onClick={() => setItemInfo(id)} title={ITEM_MAP[id]?.name}>
                      <ItemTile def={ITEM_MAP[id]} size={short ? 24 : 29} />
                    </button>
                  ))}
                </div>
                <div className="mt-1.5 flex gap-1">
                  {nation.id === nationId ? (
                    <span className="flex flex-1 items-center justify-center gap-1 rounded bg-amber-300/60 px-1 py-1 text-[11px] font-bold">
                      <Art k="crown" size={14} /> Vůdčí národ – jeho bonusy platí
                    </span>
                  ) : (
                    <>
                      <button className={`flex-1 rounded px-1 py-1 text-[11px] font-bold ${inPool(nation.id) ? 'bg-stone-900/10' : 'bg-green-700 text-white'}`} onClick={() => toggle(nation.id)}>
                        {inPool(nation.id) ? 'Odebrat' : '+ Přidat'}
                      </button>
                      <button
                        className="flex flex-1 items-center justify-center gap-1 rounded bg-stone-900 px-1 py-1 text-[11px] font-bold text-amber-100"
                        onClick={() => {
                          setNationId(nation.id);
                          setPool((p) => (p.includes(nation.id) ? p : [...p, nation.id]));
                        }}
                      >
                        <Art k="crown" size={14} /> Hrát za něj
                      </button>
                    </>
                  )}
                </div>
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
            <div className="parchment-dark flex items-center gap-1 rounded-xl px-1 py-0.5 text-amber-50">
              <button className="rounded px-1.5 text-lg font-bold leading-none disabled:opacity-25" disabled={rank <= 0} onClick={() => setRank((r) => Math.max(0, r - 1))} aria-label="Nižší hodnost">
                ‹
              </button>
              <button className="min-w-0 flex-1 text-center leading-tight" onClick={() => setShowRank(true)}>
                <span className="block text-[9px] uppercase tracking-wide opacity-70">Hodnost {rank > 0 ? `· ${describeMods(rankMods(rank)).length} postihy` : ''}</span>
                <span className="title-font block truncate text-sm font-bold">
                  {'★'.repeat(rank)}
                  {rank > 0 ? ' ' : ''}
                  {RANKS[rank].name}
                </span>
              </button>
              <button
                className="rounded px-1.5 text-lg font-bold leading-none disabled:opacity-25"
                disabled={rank >= rankMax}
                onClick={() => setRank((r) => Math.min(rankMax, r + 1))}
                aria-label="Vyšší hodnost"
                title={rank >= rankMax && rank < MAX_RANK ? 'Další hodnost odemknete dokončením výpravy (10 vítězství) v této hodnosti' : undefined}
              >
                ›
              </button>
            </div>
            {confirmNew && <div className="rounded bg-red-900/80 px-2 py-1 text-center text-[11px] font-bold text-amber-50">Rozehraná výprava bude ukončena. Klikněte znovu.</div>}
            <button className={`btn-gold w-full ${missing ? '' : 'pulse-glow'} ${short ? 'py-1.5 text-lg' : 'py-2.5 text-xl'}`} onClick={start} disabled={missing > 0}>
              {missing > 0 ? (
                <span className="text-base">Vyberte ještě {missing} {missing === 1 ? 'národ' : missing < 5 ? 'národy' : 'národů'}</span>
              ) : (
                <>
                  <Art k={`flag:${NATION_MAP[nationId]?.flag}`} size={22} /> {confirmNew ? 'Opravdu začít' : 'Nová výprava'}
                </>
              )}
            </button>
          </aside>
        </div>
      </div>

      {itemInfo && ITEM_MAP[itemInfo] && (
        <Modal onClose={() => setItemInfo(null)}>
          <ItemDetail def={ITEM_MAP[itemInfo]} star={1} />
          <button className="btn-stone mt-3 w-full" onClick={() => setItemInfo(null)}>
            Zavřít
          </button>
        </Modal>
      )}
      {showHelp && (
        <Modal title="Jak hrát" wide onClose={() => setShowHelp(false)}>
          <HelpContent />
        </Modal>
      )}
      {codex && <ItemCodex onClose={() => setCodex(null)} initial={codex} />}
      {showRank && (
        <Modal title="Hodnosti" onClose={() => setShowRank(false)}>
          <p className="mb-2 text-sm text-stone-700">Dokončete výpravu (10 vítězství) a odemknete další hodnost. Postihy se sčítají.</p>
          <div className="space-y-1">
            {RANKS.map((r) => {
              const locked = r.id > rankMax;
              return (
                <button
                  key={r.id}
                  disabled={locked}
                  onClick={() => {
                    setRank(r.id);
                    setShowRank(false);
                  }}
                  className={`flex w-full items-center gap-2 rounded p-1.5 text-left text-sm ${r.id === rank ? 'bg-amber-300/70' : 'bg-stone-900/5'} ${locked ? 'opacity-45' : 'hover:bg-amber-200/70'}`}
                >
                  <span className="w-[4.5rem] shrink-0 text-xs text-amber-700">{'★'.repeat(r.id) || '–'}</span>
                  <span className="flex-1">
                    <b>{r.name}</b> <span className="text-stone-700">· {r.adds}</span>
                  </span>
                  {locked ? <UiIcon name="lock" size={14} /> : (stats.rankBeaten ?? -1) >= r.id ? <Art k="trophy" size={16} /> : null}
                </button>
              );
            })}
          </div>
          {rank > 0 && <div className="mt-2 text-xs text-stone-700">Celkem: {describeMods(rankMods(rank)).join(' · ')}</div>}
        </Modal>
      )}
      {showDaily && (
        <Modal title={`Denní výzva · ${daily.label}`} onClose={() => setShowDaily(false)}>
          <div className="flex items-center gap-3">
            <Art k={`flag:${NATION_MAP[daily.nationId]?.flag}`} size={52} />
            <div className="min-w-0">
              <div className="title-font text-xl font-bold leading-tight">{NATION_MAP[daily.nationId]?.adjective}</div>
              <div className="text-xs text-stone-700">Stejný národ, obchod i soupeři pro všechny hráče – jen dnes.</div>
            </div>
          </div>
          <div className="mt-2 flex items-center gap-2 rounded-lg bg-amber-200/70 p-2" style={{ border: '2px solid #1c1917' }}>
            <Art k={daily.mod.art} size={36} />
            <div className="leading-tight">
              <div className="font-bold">{daily.mod.name}</div>
              <div className="text-sm text-stone-800">{daily.mod.desc}</div>
            </div>
          </div>
          <div className="mt-2 text-xs font-bold text-stone-700">Národy výpravy</div>
          <div className="mt-0.5 flex flex-wrap gap-1">
            {daily.pool.map((id) => (
              <span key={id} className="flex items-center gap-1 rounded bg-stone-900/10 px-1 py-0.5 text-[11px] font-bold">
                <Art k={NATION_MAP[id] ? `flag:${NATION_MAP[id].flag}` : (NEUTRAL_SETS[id]?.art ?? 'flag')} size={16} />
                {NATION_MAP[id]?.name ?? NEUTRAL_SETS[id]?.name}
              </span>
            ))}
          </div>
          <div className="mt-2 text-sm">
            Dnešní rekord: <b>{dailyBest ?? '—'}</b> {dailyBest !== undefined ? 'vítězství' : ''}
          </div>
          {pendingDaily && <div className="mt-2 rounded bg-red-900/80 px-2 py-1 text-center text-[11px] font-bold text-amber-50">Rozehraná výprava bude ukončena. Klikněte znovu.</div>}
          <button className="btn-gold mt-3 w-full text-lg" onClick={startDaily}>
            <Art k="scroll" size={20} /> {pendingDaily ? 'Opravdu začít' : 'Přijmout výzvu'}
          </button>
        </Modal>
      )}
      {showAch && (
        <Modal title={`Úspěchy · ${achCount}/${ACHIEVEMENTS.length}`} wide onClose={() => setShowAch(false)}>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {ACHIEVEMENTS.map((a) => {
              const got = !!stats.achievements?.[a.id];
              const pr = a.progress?.(stats);
              return (
                <div key={a.id} className={`flex items-center gap-2 rounded-lg p-1.5 ${got ? 'bg-amber-300/60' : 'bg-stone-900/5'}`} style={{ border: got ? '2px solid #b45309' : '2px solid transparent' }}>
                  <span style={{ filter: got ? undefined : 'grayscale(1)', opacity: got ? 1 : 0.5 }}>
                    <Art k={a.art} size={32} />
                  </span>
                  <div className="min-w-0 flex-1 leading-tight">
                    <div className="text-sm font-bold">{a.name}</div>
                    <div className="text-[11px] text-stone-700">{a.desc}</div>
                    {pr && !got && (
                      <div className="mt-0.5 h-1.5 overflow-hidden rounded bg-stone-900/15">
                        <div className="h-full bg-amber-600" style={{ width: `${(100 * pr[0]) / pr[1]}%` }} />
                      </div>
                    )}
                  </div>
                  {got && <span className="text-lg text-green-800">✓</span>}
                </div>
              );
            })}
          </div>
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
                    {h.daily && <span className="ml-1 rounded bg-amber-400 px-1 text-[10px] font-bold">Výzva {h.daily.slice(5).split('-').reverse().map(Number).join('. ')}.</span>}
                    {!!h.rank && <span className="ml-1 text-[11px] font-bold text-amber-700">{'★'.repeat(h.rank)} {RANKS[h.rank]?.name}</span>}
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

const PICK_KEY = 'eos-nation-pick';
function loadPick(): { leader: string; pool: string[] } {
  try {
    const v = JSON.parse(localStorage.getItem(PICK_KEY) ?? 'null');
    if (v && NATION_MAP[v.leader] && Array.isArray(v.pool)) return { leader: v.leader, pool: v.pool.filter((x: string) => NATION_MAP[x] || NEUTRAL_SETS[x]) };
  } catch {
    /* ignore */
  }
  return { leader: 'britain', pool: ['britain', 'netherlands', 'spain', 'france', 'russia', 'sweden', 'ottoman', 'prussia', 'n:command'] };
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
      const st = getSettings();
      const r = cv.getBoundingClientRect();
      const dpr = st.lowGfx ? 1 : Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(r.width * dpr));
      const h = Math.max(1, Math.round(r.height * dpr));
      if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
      }
      const c = cv.getContext('2d')!;
      c.setTransform(1, 0, 0, 1, 0, 0);
      drawTitle(c, w, h, st.titleAnim ? (performance.now() - t0) / 1000 : 12);
      // bez animace kreslíme jen občas (kvůli změně velikosti okna)
      raf = st.titleAnim ? requestAnimationFrame(loop) : window.setTimeout(loop, 500);
    };
    loop();
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(raf);
    };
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
