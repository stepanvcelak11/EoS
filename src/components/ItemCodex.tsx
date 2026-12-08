// Encyklopedie předmětů – všechny předměty podle národů a sad
import { useMemo, useState } from 'react';
import { ITEMS, ITEM_MAP, NATION_SETS, NEUTRAL_SETS, POTIONS, RARITY_COLOR, RARITY_LABEL } from '../data/items';
import { NATIONS, NATION_MAP } from '../data/nations';
import type { ItemDef, Star } from '../types/game';
import { Art, ItemTile, StarExtras, TierLines, UiIcon, describeLines } from './ui';
import { KIND_LABEL } from './describe';

interface Group {
  id: string;
  name: string;
  art: string;
  desc?: string;
  items: string[];
}

const GROUPS: Group[] = [
  ...NATIONS.map((n) => ({ id: n.id, name: n.name, art: `flag:${n.flag}`, desc: n.description, items: NATION_SETS[n.id] ?? [] })),
  ...Object.entries(NEUTRAL_SETS).map(([id, s]) => ({ id, name: s.name, art: s.art, desc: `Neutrální sada – vždy ve hře. ${s.desc}`, items: s.items })),
  { id: 'cursed', name: 'Prokleté předměty', art: 'cursed_crown', desc: 'Jen ze setkání. Velmi silné, ale s kletbou a nelze je prodat.', items: ITEMS.filter((d) => d.special === 'CURSED').map((d) => d.id) },
  { id: 'forged', name: 'Kované předměty', art: 'forged_cuts', desc: 'Ze setkání a z Kovadliny. Mistrovské zbraně, které se v obchodě neprodávají.', items: ITEMS.filter((d) => d.special === 'FORGED').map((d) => d.id) },
  { id: 'special', name: 'Zvláštní předměty', art: 'chess', desc: 'Jen ze setkání a efektů předmětů (karty, kuriozity).', items: ITEMS.filter((d) => d.special === 'SPECIAL').map((d) => d.id) },
  { id: 'potions', name: 'Lektvary a esence', art: 'vial_red', desc: 'Objevují se v obchodě od 2. dne. Přetáhněte je na předmět – vylepšení je trvalé a zůstane i po sloučení.', items: POTIONS.map((p) => p.id) },
];

const fmtCd = (n: number) => (Math.round(n * 10) / 10).toString().replace('.', ',');

export function ItemCodex({ onClose, initial }: { onClose: () => void; initial?: string }) {
  const [gid, setGid] = useState(initial && GROUPS.some((g) => g.id === initial) ? initial : GROUPS[0].id);
  const [star, setStar] = useState<Star>(1);
  const [q, setQ] = useState('');
  const group = GROUPS.find((g) => g.id === gid)!;
  const list: ItemDef[] = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (needle) {
      const all = GROUPS.flatMap((g) => g.items);
      return [...new Set(all)]
        .map((id) => ITEM_MAP[id])
        .filter((d) => d && (d.name.toLowerCase().includes(needle) || describeLines(d, 1).some((l) => l.text.toLowerCase().includes(needle))));
    }
    return group.items.map((id) => ITEM_MAP[id]).filter(Boolean);
  }, [group, q]);

  return (
    <div className="fixed inset-0 safe-fixed z-50 flex items-stretch justify-center bg-black/75 p-2 sm:p-3">
      <div className="parchment anim-in flex min-h-0 w-full max-w-6xl flex-col rounded-xl p-2 sm:p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Art k="book" size={26} />
          <h2 className="title-font text-xl font-bold text-stone-900">Encyklopedie předmětů</h2>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Hledat (název nebo účinek)…"
            className="min-w-0 flex-1 rounded-md border-2 border-stone-800/40 bg-amber-50/80 px-2 py-0.5 text-sm outline-none focus:border-amber-600"
            style={{ maxWidth: 280 }}
          />
          <div className="flex overflow-hidden rounded-md text-xs font-bold" style={{ border: '2px solid #1c1917' }}>
            {([1, 2, 3] as Star[]).map((s) => (
              <button key={s} className={`px-2 py-0.5 ${star === s ? 'bg-amber-400' : 'bg-amber-50/60'}`} onClick={() => setStar(s)}>
                {'★'.repeat(s)}
              </button>
            ))}
          </div>
          <button className="ml-auto rounded-full p-1 text-stone-700 hover:bg-stone-900/10" onClick={onClose} aria-label="Zavřít">
            <UiIcon name="close" size={22} />
          </button>
        </div>
        <div className="mt-2 flex min-h-0 flex-1 gap-2">
          {/* skupiny */}
          <nav className="flex w-28 shrink-0 flex-col gap-0.5 overflow-y-auto pr-1 scrollbar-thin sm:w-44">
            {GROUPS.map((g, i) => (
              <div key={g.id}>
                {(i === NATIONS.length || i === GROUPS.length - 2) && <div className="mx-1 my-1 border-t border-stone-800/25" />}
                <button
                  onClick={() => {
                    setGid(g.id);
                    setQ('');
                  }}
                  className={`flex w-full items-center gap-1.5 rounded-md px-1 py-0.5 text-left text-xs font-bold ${g.id === gid && !q ? 'bg-amber-300' : 'hover:bg-amber-200/70'}`}
                  style={{ border: g.id === gid && !q ? '1.5px solid #1c1917' : '1.5px solid transparent' }}
                >
                  <Art k={g.art} size={20} />
                  <span className="truncate">{g.name}</span>
                </button>
              </div>
            ))}
          </nav>
          {/* předměty */}
          <div className="min-h-0 min-w-0 flex-1 overflow-y-auto pr-1 scrollbar-thin">
            <div className="mb-1.5 flex items-center gap-2">
              {!q && <Art k={group.art} size={30} />}
              <div className="min-w-0 leading-tight">
                <div className="title-font text-lg font-bold">{q ? `Výsledky hledání (${list.length})` : group.name}</div>
                {!q && group.desc && <div className="text-xs text-stone-700">{group.desc}</div>}
                {!q && NATION_MAP[group.id] && (
                  <div className="text-[11px] text-stone-600">3 / 5 / 7 předmětů tohoto národa v pevnosti: Jednota národa +10 / +20 / +30 %.</div>
                )}
              </div>
            </div>
            <div className="grid gap-1.5 md:grid-cols-2 xl:grid-cols-3">
              {list.map((d) => (
                <CodexCard key={d.id} def={d} star={star} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CodexCard({ def, star }: { def: ItemDef; star: Star }) {
  return (
    <div className="flex gap-2 rounded-lg bg-amber-50/55 p-1.5" style={{ border: '1.5px solid rgba(28,25,23,0.3)' }}>
      <ItemTile def={def} item={{ uid: '', itemId: def.id, star, sellBonus: 0 }} size={48} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-sm font-bold leading-tight">{def.name}</span>
          <span className="rounded px-1 text-[9px] font-bold leading-4 text-stone-900" style={{ background: RARITY_COLOR[def.rarity], border: '1px solid #1c1917' }}>
            {RARITY_LABEL[def.rarity]}
          </span>
          {def.kind && <span className="rounded bg-stone-900/80 px-1 text-[9px] font-bold leading-4 text-amber-50">{KIND_LABEL[def.kind]}</span>}
        </div>
        <div className="text-[11px] font-bold text-stone-600">{def.potion ? `Lektvar · ${def.potion.price} zl.` : def.cooldown ? `Časovač ${fmtCd(def.cooldown)} s` : 'Pasivní'}</div>
        <div className="mt-0.5">
          <TierLines def={def} star={star} size="xs" />
          <StarExtras def={def} star={star} size="xs" />
        </div>
        <div className="mt-0.5 text-[10px] italic leading-tight text-stone-500">{def.flavor}</div>
      </div>
    </div>
  );
}
