import { useState } from 'react';
import { sound } from '../engine/soundEngine';
import { resetSettings, setSettings, useSettings } from '../utils/settings';
import { Modal } from './ui';

interface Props {
  onClose: () => void;
  muted: boolean;
  onToggleMute: () => void;
  onShowTutorial?: () => void;
  onResetStats?: () => void;
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-stone-900/10 py-1.5">
      <div className="min-w-0">
        <div className="text-sm font-bold text-stone-900">{label}</div>
        {hint && <div className="text-[11px] leading-tight text-stone-600">{hint}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="relative h-6 w-11 rounded-full transition"
      style={{ background: on ? '#15803d' : '#a8a29e', border: '2px solid #1c1917' }}
    >
      <span className="absolute top-0.5 h-4 w-4 rounded-full bg-amber-50 transition-all" style={{ left: on ? 22 : 2, boxShadow: '0 1px 2px rgba(0,0,0,0.4)' }} />
    </button>
  );
}

function Choice<T extends string | number>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="flex overflow-hidden rounded-md" style={{ border: '2px solid #1c1917' }}>
      {options.map(([v, l]) => (
        <button key={String(v)} onClick={() => onChange(v)} className={`px-2 py-0.5 text-xs font-bold ${value === v ? 'bg-stone-900 text-amber-100' : 'bg-amber-50/60 text-stone-800'}`}>
          {l}
        </button>
      ))}
    </div>
  );
}

export function SettingsModal({ onClose, muted, onToggleMute, onShowTutorial, onResetStats }: Props) {
  const s = useSettings();
  const [confirmReset, setConfirmReset] = useState(false);
  return (
    <Modal title="Nastavení" onClose={onClose}>
      <div className="text-[11px] font-bold uppercase tracking-wide text-amber-800">Zvuk</div>
      <Row label="Zvuky">
        <Toggle on={!muted} onChange={() => onToggleMute()} />
      </Row>
      <Row label="Hlasitost">
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={Math.round(s.volume * 100)}
          disabled={muted}
          onChange={(e) => setSettings({ volume: +e.target.value / 100 })}
          onPointerUp={() => sound.play('click')}
          className="w-32 accent-amber-600"
        />
      </Row>

      <div className="mt-2 text-[11px] font-bold uppercase tracking-wide text-amber-800">Bitva</div>
      <Row label="Výchozí rychlost">
        <Choice value={s.battleSpeed} options={[[1, '1×'], [2, '2×'], [4, '4×']]} onChange={(v) => setSettings({ battleSpeed: v })} />
      </Row>
      <Row label="Čísla zásahů" hint="Létající čísla poškození nad pevnostmi">
        <Toggle on={s.dmgNumbers} onChange={(v) => setSettings({ dmgNumbers: v })} />
      </Row>
      <Row label="Zpráva zvědů před bojem" hint="Porovnání sil a předmětů soupeře">
        <Toggle on={s.scoutReport} onChange={(v) => setSettings({ scoutReport: v })} />
      </Row>

      <div className="mt-2 text-[11px] font-bold uppercase tracking-wide text-amber-800">Zobrazení</div>
      <Row label="Velikost rozhraní">
        <Choice
          value={s.uiScale}
          options={[
            [0.85, 'Menší'],
            [1, 'Auto'],
            [1.15, 'Větší'],
            [1.3, 'Největší'],
          ]}
          onChange={(v) => setSettings({ uiScale: v })}
        />
      </Row>
      <Row label="Animované menu" hint="Pohyblivá krajina na úvodní obrazovce">
        <Toggle on={s.titleAnim} onChange={(v) => setSettings({ titleAnim: v })} />
      </Row>
      <Row label="Úsporný režim" hint="Nižší rozlišení bitvy – šetří baterii">
        <Toggle on={s.lowGfx} onChange={(v) => setSettings({ lowGfx: v })} />
      </Row>

      <div className="mt-2 text-[11px] font-bold uppercase tracking-wide text-amber-800">Ostatní</div>
      <div className="mt-1 flex flex-wrap gap-1.5">
        {onShowTutorial && (
          <button className="btn-stone px-2 py-1 text-xs" onClick={onShowTutorial}>
            Znovu ukázat návod
          </button>
        )}
        <button className="btn-stone px-2 py-1 text-xs" onClick={() => resetSettings()}>
          Výchozí nastavení
        </button>
        {onResetStats && (
          <button
            className="btn-red px-2 py-1 text-xs"
            onClick={() => {
              if (!confirmReset) return setConfirmReset(true);
              onResetStats();
              setConfirmReset(false);
            }}
          >
            {confirmReset ? 'Opravdu smazat?' : 'Smazat statistiky'}
          </button>
        )}
      </div>
      <button className="btn-gold mt-3 w-full" onClick={onClose}>
        Hotovo
      </button>
    </Modal>
  );
}
