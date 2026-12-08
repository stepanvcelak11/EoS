import { ArrowLeft, Coins, Move, Trash2 } from 'lucide-react';
import { BUILDING_MAP, CATEGORY_LABEL, RARITY_COLOR, RARITY_LABEL, ROLE_LABEL, TIER_MULT } from '../data/buildings';
import { CONSUMABLE_MAP } from '../data/consumables';
import { PERK_MAP } from '../data/encounters';
import { HERO_BY_BUILDING } from '../data/nations';
import { SLOT_MAP, TERRAIN_DESC, TERRAIN_LABEL } from '../data/slots';
import { AGE_NAMES, computeIncome, isNodeUnlocked, sellValue } from '../engine/shopEngine';
import { describeModifier, previewUnit } from '../engine/synergyEngine';
import type { CardKind, Lane, PlacedBuilding, RunState } from '../types/game';
import { ModifierBlock, Stars, TagChip } from './ui';

export type InspectTarget =
  | { type: 'CARD'; kind: CardKind; defId: string; price: number; tier: number }
  | { type: 'BUILDING'; instanceId: string }
  | { type: 'NODE'; nodeId: string }
  | { type: 'OVERVIEW' };

interface Props {
  run: RunState;
  target: InspectTarget;
  onLane: (instanceId: string, lane: Lane) => void;
  onSell: (instanceId: string) => void;
  onMove: (instanceId: string) => void;
  moving: boolean;
}

const LANES: { id: Lane; label: string }[] = [
  { id: 'TOP', label: 'Horní' },
  { id: 'MID', label: 'Střed' },
  { id: 'BOT', label: 'Dolní' },
];

export default function Inspector({ run, target, onLane, onSell, onMove, moving }: Props) {
  if (target.type === 'CARD') return <CardInspector kind={target.kind} defId={target.defId} price={target.price} tier={target.tier} />;
  if (target.type === 'BUILDING') {
    const b = run.buildings.find((x) => x.instanceId === target.instanceId);
    if (b) return <BuildingInspector run={run} b={b} onLane={onLane} onSell={onSell} onMove={onMove} moving={moving} />;
  }
  if (target.type === 'NODE') {
    const n = run.nodes.find((x) => x.id === target.nodeId);
    if (n) {
      const slot = SLOT_MAP[n.slotType];
      const unlocked = isNodeUnlocked(run, n);
      return (
        <div className="space-y-2">
          <h3 className="title-font text-lg font-bold">
            {slot.icon} {slot.name}
          </h3>
          <p className="text-sm">{slot.description}</p>
          {n.terrainFeature && (
            <p className="rounded bg-stone-900/10 p-2 text-sm">
              <b>{TERRAIN_LABEL[n.terrainFeature]}:</b> {TERRAIN_DESC[n.terrainFeature]}
            </p>
          )}
          <p className="text-xs text-stone-600">Sousední pole: {n.adjacentNodeIds.length}. Podpůrné budovy posilují sousedy spojené cestou.</p>
          {!unlocked && (
            <p className="rounded bg-red-900/15 p-2 text-sm font-bold text-red-900">
              🔒 Zamčeno – {n.unlockOrder <= 4 ? `odemkne se ve věku ${['I', 'II', 'III', 'IV'][n.unlockOrder - 1]} (kupujte XP).` : 'odemkne se odměnou ze setkání.'}
            </p>
          )}
        </div>
      );
    }
  }
  return <Overview run={run} />;
}

function Overview({ run }: { run: RunState }) {
  const inc = computeIncome(run);
  return (
    <div className="space-y-3 text-sm">
      <div>
        <h3 className="title-font text-lg font-bold">Přehled říše</h3>
        <p className="text-stone-700">
          Věk: <b>{AGE_NAMES[run.age]}</b> · Budovy: <b>{run.buildings.length}</b>
        </p>
      </div>
      <div className="rounded bg-stone-900/10 p-2">
        <div className="font-bold">Denní příjem: {inc.total} 🪙</div>
        <div className="text-xs text-stone-700">
          Základ {inc.base} · Věk {inc.age} · Budovy {inc.buildings} · Pole {inc.slots} · Národ {inc.nation} · Efekty {inc.perks}
          {inc.interest ? ` · Úroky ${inc.interest}` : ''}
        </div>
      </div>
      <div>
        <div className="font-bold">Aktivní globální efekty</div>
        {run.activePerks.length === 0 && <p className="text-xs text-stone-600">Zatím žádné. Získáte je v setkáních (dny 3, 5, 8).</p>}
        <div className="space-y-1">
          {run.activePerks.map((p) => (
            <div key={p} className="rounded bg-amber-200/70 px-2 py-1 text-xs" style={{ border: '1.5px solid #292524' }}>
              <b>
                {PERK_MAP[p]?.icon} {PERK_MAP[p]?.name}
              </b>{' '}
              – {PERK_MAP[p]?.description}
            </div>
          ))}
        </div>
      </div>
      <div className="text-xs text-stone-600">
        Tip: Klepněte na kartu v obchodě pro detail, pak klepněte na zvýrazněné pole. Klepnutím na budovu zobrazíte její synergie.
      </div>
    </div>
  );
}

function CardInspector({ kind, defId, price, tier }: { kind: CardKind; defId: string; price: number; tier: number }) {
  if (kind === 'CONSUMABLE') {
    const c = CONSUMABLE_MAP[defId];
    return (
      <div className="space-y-2">
        <h3 className="title-font text-lg font-bold">
          {c.icon} {c.name}
        </h3>
        <div className="text-xs font-bold uppercase" style={{ color: RARITY_COLOR[c.rarity] }}>
          {RARITY_LABEL[c.rarity]} předmět · {price === 0 ? 'zdarma' : `${price} 🪙`}
        </div>
        <p className="text-sm">{c.description}</p>
        {c.effect.kind === 'MODIFIER' && (
          <ModifierBlock mod={{ ...c.effect.modifier, id: 'x', isPermanent: true }} gold />
        )}
        <p className="text-xs text-stone-600">Použijte na postavenou budovu (produkce, hrdina nebo obrana). Efekt je trvalý a přežije přesun.</p>
      </div>
    );
  }
  const d = BUILDING_MAP[defId];
  const u = d.unit;
  return (
    <div className="space-y-2">
      <h3 className="title-font text-lg font-bold">
        {d.icon} {d.name} {tier > 1 && <Stars tier={tier} />}
      </h3>
      <div className="text-xs font-bold uppercase" style={{ color: RARITY_COLOR[d.rarity] }}>
        {RARITY_LABEL[d.rarity]} · {CATEGORY_LABEL[d.category]} · {price === 0 ? 'zdarma' : `${price} 🪙`}
      </div>
      <div className="flex flex-wrap gap-1">
        {d.tags.map((t) => (
          <TagChip key={t} tag={t} />
        ))}
      </div>
      <p className="text-sm">{d.description}</p>
      {u && (
        <div className="grid grid-cols-3 gap-1 text-xs">
          <StatBox label="Jednotka" value={`${u.count}× ${u.name}`} wide />
          <StatBox label="Typ" value={ROLE_LABEL[u.role]} />
          <StatBox label="Životy" value={u.hp} />
          <StatBox label="Poškození" value={u.damage} />
          <StatBox label="Útoky/s" value={u.attackSpeed} />
          <StatBox label="Dostřel" value={u.range} />
          <StatBox label="Vlna každých" value={`${d.cooldown} s`} />
        </div>
      )}
      {d.structure && (
        <div className="grid grid-cols-3 gap-1 text-xs">
          <StatBox label="Stavba" value={d.structure.name} />
          <StatBox label="Životy" value={d.structure.hp} />
          <StatBox label="Poškození" value={d.structure.damage} />
        </div>
      )}
      <div className="space-y-1">
        <div className="text-xs font-bold uppercase text-stone-600">Evoluce</div>
        {d.evolutions.map((e, i) => (
          <div key={i} className={`rounded px-2 py-1 text-xs ${i + 1 === tier ? 'bg-amber-200' : 'bg-stone-900/10'}`}>
            <Stars tier={i + 1} /> <b>{e.name}</b> – {e.description}
          </div>
        ))}
      </div>
      <p className="text-xs text-stone-600">Položte na stejnou budovu pro fúzi (poziční bonusy se zapečetí).</p>
    </div>
  );
}

function StatBox({ label, value, wide }: { label: string; value: string | number; wide?: boolean }) {
  return (
    <div className={`rounded bg-stone-900/10 px-1.5 py-1 ${wide ? 'col-span-3' : ''}`}>
      <div className="text-[10px] uppercase text-stone-600">{label}</div>
      <div className="font-bold">{value}</div>
    </div>
  );
}

function BuildingInspector({
  run,
  b,
  onLane,
  onSell,
  onMove,
  moving,
}: {
  run: RunState;
  b: PlacedBuilding;
  onLane: (id: string, l: Lane) => void;
  onSell: (id: string) => void;
  onMove: (id: string) => void;
  moving: boolean;
}) {
  const d = BUILDING_MAP[b.buildingId];
  const hero = HERO_BY_BUILDING[d.id];
  const evo = d.evolutions[b.tier - 1];
  const next = b.tier < 3 ? d.evolutions[b.tier as 1 | 2] : null;
  const p = previewUnit(b, run.nationId, run.activePerks);
  const sourceLabel = (nodeId?: string) => {
    if (!nodeId) return '';
    if (nodeId === b.nodeId) return 'toto pole';
    const nb = run.buildings.find((x) => x.nodeId === nodeId);
    return nb ? BUILDING_MAP[nb.buildingId].name : 'sousední pole';
  };
  return (
    <div className="space-y-2">
      <div>
        <h3 className="title-font text-lg font-bold leading-tight">
          {d.icon} {d.name} <Stars tier={b.tier} />
        </h3>
        <div className="text-xs font-bold uppercase text-stone-600">
          {CATEGORY_LABEL[d.category]} · {evo.name}
        </div>
        <p className="text-xs text-stone-700">{evo.description}</p>
      </div>
      {hero && (
        <div className="rounded bg-violet-200/70 p-2 text-xs" style={{ border: '1.5px solid #292524' }}>
          <div>
            <b>{hero.abilityName}:</b> {hero.abilityDescription}
          </div>
          <div>
            <b>Aura – {hero.auraName}:</b> {hero.auraDescription}
          </div>
        </div>
      )}
      {p && (
        <div className="grid grid-cols-3 gap-1 text-xs">
          <StatBox label="Jednotka" value={`${p.count}× ${p.name}`} wide />
          <StatBox label="Životy" value={p.hp} />
          <StatBox label="Poškození" value={p.damage} />
          <StatBox label="Útoky/s" value={p.attackSpeed} />
          <StatBox label="Dostřel" value={p.range} />
          <StatBox label={hero ? 'Návrat' : d.structure ? 'Obnova' : 'Vlna'} value={`${p.cooldown} s`} />
          <StatBox label="Multicast" value={`${Math.round(p.multicast * 100)} %`} />
          {p.shield > 0 && <StatBox label="Štít" value={p.shield} />}
        </div>
      )}
      {d.category === 'SUPPORT' && evo.auraModifiers && (
        <div>
          <div className="text-xs font-bold uppercase text-stone-600">Dává sousedům</div>
          {evo.auraModifiers.map((m) => (
            <div key={m.id} className="text-xs">
              {describeModifier(m).map((l) => (
                <div key={l}>• {l}</div>
              ))}
            </div>
          ))}
        </div>
      )}
      {d.goldPerDay && d.goldPerDay[b.tier - 1] > 0 && <div className="text-xs font-bold">+{d.goldPerDay[b.tier - 1]} 🪙 denně</div>}
      {d.freeRerolls && <div className="text-xs font-bold">{d.freeRerolls[b.tier - 1]} přehození zdarma denně</div>}

      <div>
        <div className="mb-1 text-xs font-bold uppercase" style={{ color: '#b45309' }}>
          🟡 Trvalé efekty ({b.permanentModifiers.length})
        </div>
        {b.permanentModifiers.length === 0 && <p className="text-xs text-stone-600">Žádné. Získáte je fúzí, předměty nebo Královskou pečetí.</p>}
        <div className="space-y-1">
          {b.permanentModifiers.map((m) => (
            <ModifierBlock key={m.id} mod={m} gold />
          ))}
        </div>
      </div>
      <div>
        <div className="mb-1 text-xs font-bold uppercase" style={{ color: '#15803d' }}>
          🟢 Aktivní synergie z pozice ({b.positionalModifiers.length})
        </div>
        {b.positionalModifiers.length === 0 && <p className="text-xs text-stone-600">Žádné. Postavte vedle podpůrné budovy nebo využijte speciální pole.</p>}
        <div className="space-y-1">
          {b.positionalModifiers.map((m) => (
            <div key={m.id}>
              <div className="flex items-center gap-1 text-[11px] font-bold text-green-800">
                <ArrowLeft size={12} /> z: {sourceLabel(m.sourceNodeId)}
              </div>
              <ModifierBlock mod={m} gold={false} />
            </div>
          ))}
        </div>
      </div>

      {(d.unit || d.structure) && (
        <div>
          <div className="mb-1 text-xs font-bold uppercase text-stone-600">Pruh útoku</div>
          <div className="grid grid-cols-3 gap-1">
            {LANES.map((l) => (
              <button key={l.id} className={b.lane === l.id ? 'btn-gold py-1 text-sm' : 'btn-stone py-1 text-sm'} onClick={() => onLane(b.instanceId, l.id)}>
                {l.label}
              </button>
            ))}
          </div>
        </div>
      )}
      {next && (
        <div className="rounded bg-stone-900/10 p-2 text-xs">
          <div className="font-bold">
            Další úroveň <Stars tier={b.tier + 1} />: {next.name}
          </div>
          <div>{next.description}</div>
          {d.unit && <div className="text-stone-600">Statistiky ×{TIER_MULT[(b.tier + 1) as 2 | 3]} základu.</div>}
        </div>
      )}
      <div className="grid grid-cols-2 gap-1">
        <button className={moving ? 'btn-gold py-1 text-sm' : 'btn-stone py-1 text-sm'} onClick={() => onMove(b.instanceId)}>
          <Move size={14} /> {moving ? 'Vyberte pole…' : 'Přesunout'}
        </button>
        <button className="btn-red py-1 text-sm" disabled={!!d.isHero} onClick={() => onSell(b.instanceId)}>
          {d.isHero ? <Trash2 size={14} /> : <Coins size={14} />} {d.isHero ? 'Nelze prodat' : `Prodat (${sellValue(b)} 🪙)`}
        </button>
      </div>
    </div>
  );
}
