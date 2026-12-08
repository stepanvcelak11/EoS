import { CHOICE_MAP, PERK_MAP, VISITOR_MAP } from '../data/choices';
import { useState } from 'react';
import { ITEM_MAP, RARITY_COLOR, RARITY_LABEL } from '../data/items';
import type { RunState } from '../types/game';
import { Art, ItemDetail, ItemTile } from './ui';

const TITLES = {
  PERK: { title: 'Zvolte výsadu výpravy', sub: 'Jedna trvalá výhoda na celou výpravu.' },
  ENCOUNTER: { title: 'Událost na cestě', sub: 'Zvolte jednu z možností.' },
  SHIPMENT: { title: 'Zásilka z metropole', sub: 'Metropole posílá posily. Vyberte jednu.' },
  CHEST: { title: 'Otevřená truhla', sub: 'Vyberte si 1 ze 3 předmětů. Půjde na místo truhly.' },
  DISCOVER: { title: 'Objev', sub: 'Vyberte si jeden předmět.' },
  TARGET: { title: 'Vyberte předmět', sub: 'Na který předmět se účinek použije?' },
} as const;

export default function ChoiceModal({ run, onChoose, onCancel }: { run: RunState; onChoose: (id: string) => void; onCancel?: () => void }) {
  const pc = run.pendingChoice;
  if (!pc) return null;
  const vis = pc.kind === 'ENCOUNTER' && pc.visitor ? VISITOR_MAP[pc.visitor] : undefined;
  const bless = pc.kind === 'PERK' && pc.options.every((o) => PERK_MAP[o]?.blessing);
  const many = pc.kind === 'ENCOUNTER' && pc.visitors && pc.visitors.length > 1 ? pc.visitors.map((v) => VISITOR_MAP[v]).filter(Boolean) : null;
  const t = many
    ? { title: 'Návštěva', sub: `Přišli ${many.length} návštěvníci. Vyberte jednu nabídku od jednoho z nich.` }
    : vis
    ? { title: `Návštěva: ${vis.name}`, sub: `${vis.text} Vyberte jednu z možností.` }
    : bless
      ? { title: 'Královské požehnání', sub: 'Vyberte jedno trvalé požehnání na zbytek výpravy.' }
      : TITLES[pc.kind];
  return (
    <div className="fixed inset-0 safe-fixed z-50 flex items-center justify-center bg-black/75 p-3">
      <div className="parchment anim-in max-h-full w-full max-w-4xl overflow-y-auto rounded-xl p-4">
        {vis && (
          <div className="mb-1 flex justify-center">
            <Art k={vis.art} size={64} />
          </div>
        )}
        <h2 className="title-font text-center text-2xl font-bold text-stone-900">{t.title}</h2>
        <p className="mb-3 text-center text-sm text-stone-700">
          {t.sub}
          {pc.kind === 'SHIPMENT' && run.queuedShipments > 0 && ` (čeká dalších ${run.queuedShipments})`}
        </p>
        {pc.kind === 'CHEST' ? (
          <ChestPicker options={pc.options} onChoose={onChoose} />
        ) : many ? (
          <div className={`grid gap-3 ${many.length === 3 ? 'md:grid-cols-3' : 'sm:grid-cols-2'}`}>
            {many.map((v) => (
              <div key={v.id} className="flex flex-col gap-2 rounded-lg bg-stone-900/10 p-2" style={{ border: '2px solid rgba(28,25,23,0.35)' }}>
                <div className="flex items-center gap-2">
                  <Art k={v.art} size={44} />
                  <div>
                    <div className="title-font text-lg font-bold leading-tight text-stone-900">{v.name}</div>
                    <div className="text-xs leading-snug text-stone-700">{v.text}</div>
                  </div>
                </div>
                {v.options
                  .filter((id) => pc.options.includes(id))
                  .map((id) => {
                    const d = CHOICE_MAP[id];
                    if (!d) return null;
                    return (
                      <button
                        key={id}
                        className="flex items-center gap-3 rounded-lg bg-amber-50/70 p-2 text-left transition hover:-translate-y-0.5 hover:bg-amber-100"
                        style={{ border: '2.5px solid #1c1917', boxShadow: '0 3px 0 #1c1917' }}
                        onClick={() => onChoose(id)}
                      >
                        <Art k={d.art} size={40} />
                        <div>
                          <div className="title-font text-sm font-bold text-stone-900">{d.name}</div>
                          <div className="text-xs text-stone-700">{d.description}</div>
                        </div>
                      </button>
                    );
                  })}
              </div>
            ))}
          </div>
        ) : (
          <div className={`grid gap-2 ${pc.options.length > 3 || pc.options.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>
            {pc.options.map((id) => {
              const d = pc.kind === 'PERK' ? PERK_MAP[id] : CHOICE_MAP[id];
              if (!d) return null;
              return (
                <button
                  key={id}
                  className="flex items-center gap-3 rounded-lg bg-amber-50/70 p-3 text-left transition hover:-translate-y-0.5 hover:bg-amber-100 sm:flex-col sm:text-center"
                  style={{ border: '2.5px solid #1c1917', boxShadow: '0 3px 0 #1c1917' }}
                  onClick={() => onChoose(id)}
                >
                  <Art k={d.art} size={56} />
                  <div>
                    <div className="title-font text-base font-bold text-stone-900">{d.name}</div>
                    <div className="text-xs text-stone-700">{d.description}</div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
        {pc.kind === 'CHEST' && onCancel && (
          <div className="mt-3 text-center">
            <button className="btn-stone" onClick={onCancel}>
              Zatím nechat zavřenou
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function ChestPicker({ options, onChoose }: { options: string[]; onChoose: (id: string) => void }) {
  const [pick, setPick] = useState<string | null>(null);
  const def = pick ? ITEM_MAP[pick] : null;
  return (
    <div>
      <div className={`grid gap-2 ${options.length > 3 ? 'grid-cols-4' : 'grid-cols-3'}`}>
        {options.map((id) => {
          const d = ITEM_MAP[id];
          const on = id === pick;
          return (
            <button
              key={id}
              className={`flex flex-col items-center gap-1 rounded-lg p-1.5 transition ${on ? '-translate-y-1 bg-amber-100' : 'bg-amber-50/50'}`}
              style={{ border: `3px solid ${on ? RARITY_COLOR[d.rarity] : 'rgba(28,25,23,0.3)'}`, boxShadow: on ? `0 0 0 2px #1c1917, 0 4px 12px ${RARITY_COLOR[d.rarity]}` : '0 2px 0 rgba(28,25,23,0.4)' }}
              onClick={() => setPick(id)}
            >
              <ItemTile def={d} size={56} selected={on} />
              <div className="title-font text-center text-xs font-bold leading-tight text-stone-900">{d.name}</div>
              <div className="text-[10px] font-bold" style={{ color: '#57534e' }}>
                {RARITY_LABEL[d.rarity]}
              </div>
            </button>
          );
        })}
      </div>
      {def && pick ? (
        <>
          <div key={pick} className="anim-in mt-3 rounded-lg bg-amber-50/60 p-2" style={{ border: '2px solid rgba(28,25,23,0.35)' }}>
            <ItemDetail def={def} star={1} />
          </div>
          <button className="btn-gold mt-3 w-full text-lg" onClick={() => onChoose(pick)}>
            <Art k="chest" size={20} /> Vzít: {def.name}
          </button>
        </>
      ) : (
        <p className="mt-3 text-center text-sm text-stone-600">Klepnutím na předmět zobrazíte jeho popis.</p>
      )}
    </div>
  );
}
