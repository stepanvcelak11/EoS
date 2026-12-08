import { useState } from 'react';
import { ENCOUNTER_MAP } from '../data/encounters';
import type { RunState } from '../types/game';
import { sound } from '../engine/soundEngine';

interface Props {
  run: RunState;
  onChoose: (encounterId: string) => void;
}

const CAT_LABEL: Record<string, string> = {
  SLOT: 'Speciální pole',
  PERK: 'Globální efekt',
  BUILDING: 'Budova zdarma',
  CONSUMABLE: 'Legendární předměty',
  ECONOMY: 'Ekonomika',
};

const CAT_COLOR: Record<string, string> = {
  SLOT: '#c2410c',
  PERK: '#7c3aed',
  BUILDING: '#15803d',
  CONSUMABLE: '#d97706',
  ECONOMY: '#ca8a04',
};

export default function EncounterModal({ run, onChoose }: Props) {
  const [picked, setPicked] = useState<string | null>(null);
  const ids = run.pendingEncounter ?? [];
  const decree = run.endless;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3">
      <div className="anim-in w-full max-w-4xl">
        <div className="mb-3 text-center">
          <div className="text-4xl">{decree ? '📜' : '🗺️'}</div>
          <h2 className="title-font gold-text text-3xl font-bold">{decree ? 'Císařský dekret' : 'Milník výpravy'}</h2>
          <p className="text-amber-100/80">Den {run.day} – vyberte jednu ze tří odměn. Volba je trvalá.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {ids.map((id) => {
            const e = ENCOUNTER_MAP[id];
            if (!e) return null;
            return (
              <button
                key={id}
                className={`parchment rounded-xl p-4 text-left transition hover:-translate-y-1 ${picked === id ? 'ring-4 ring-amber-400' : ''}`}
                onClick={() => {
                  sound.play('click');
                  setPicked(id);
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-4xl">{e.icon}</span>
                  <span className="rounded px-1.5 text-[11px] font-bold text-white" style={{ background: CAT_COLOR[e.category], border: '1.5px solid #292524' }}>
                    {e.endlessOnly ? 'Dekret' : CAT_LABEL[e.category]}
                  </span>
                </div>
                <h3 className="title-font mt-2 text-xl font-bold">{e.name}</h3>
                <p className="mt-1 text-sm text-stone-800">{e.description}</p>
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex justify-center">
          <button className="btn-gold px-8 py-2 text-lg" disabled={!picked} onClick={() => picked && onChoose(picked)}>
            Potvrdit volbu
          </button>
        </div>
      </div>
    </div>
  );
}
