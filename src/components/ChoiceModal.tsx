import { CHOICE_MAP, PERK_MAP } from '../data/choices';
import { ITEM_MAP, RARITY_COLOR } from '../data/items';
import type { RunState } from '../types/game';
import { Art, ItemDetail, ItemTile } from './ui';

const TITLES = {
  PERK: { title: 'Zvolte výsadu výpravy', sub: 'Jedna trvalá výhoda na celou výpravu.' },
  ENCOUNTER: { title: 'Událost na cestě', sub: 'Zvolte jednu z možností.' },
  SHIPMENT: { title: 'Zásilka z metropole', sub: 'Metropole posílá posily. Vyberte jednu.' },
  CHEST: { title: 'Otevřená truhla', sub: 'Vyberte si 1 ze 3 předmětů. Půjde na místo truhly.' },
} as const;

export default function ChoiceModal({ run, onChoose, onCancel }: { run: RunState; onChoose: (id: string) => void; onCancel?: () => void }) {
  const pc = run.pendingChoice;
  if (!pc) return null;
  const t = TITLES[pc.kind];
  return (
    <div className="fixed inset-0 safe-fixed z-50 flex items-center justify-center bg-black/75 p-3">
      <div className="parchment anim-in max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-xl p-4">
        <h2 className="title-font text-center text-2xl font-bold text-stone-900">{t.title}</h2>
        <p className="mb-3 text-center text-sm text-stone-700">
          {t.sub}
          {pc.kind === 'SHIPMENT' && run.queuedShipments > 0 && ` (čeká dalších ${run.queuedShipments})`}
        </p>
        {pc.kind === 'CHEST' ? (
          <div className="grid gap-2 sm:grid-cols-3">
            {pc.options.map((id) => {
              const def = ITEM_MAP[id];
              return (
                <button
                  key={id}
                  className="flex flex-col items-stretch rounded-lg bg-amber-50/70 p-2 text-left transition hover:-translate-y-0.5 hover:bg-amber-100"
                  style={{ border: `2.5px solid ${RARITY_COLOR[def.rarity]}`, boxShadow: '0 3px 0 #1c1917' }}
                  onClick={() => onChoose(id)}
                >
                  <div className="flex justify-center">
                    <ItemTile def={def} size={64} />
                  </div>
                  <ItemDetail def={def} star={1} />
                </button>
              );
            })}
          </div>
        ) : (
          <div className={`grid gap-2 ${pc.options.length > 3 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>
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
