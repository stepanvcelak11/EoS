import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { BUILDING_MAP, CATEGORY_LABEL, RARITY_COLOR, RARITY_LABEL, TAG_COLOR, TAG_LABEL } from '../data/buildings';
import { CONSUMABLE_MAP } from '../data/consumables';
import { describeModifier } from '../engine/synergyEngine';
import type { CardKind, Modifier, SynergyTag } from '../types/game';

export function TagChip({ tag }: { tag: SynergyTag }) {
  return (
    <span
      className="rounded px-1 text-[10px] font-bold leading-4 text-white"
      style={{ background: TAG_COLOR[tag], border: '1px solid #292524' }}
    >
      {TAG_LABEL[tag]}
    </span>
  );
}

export function Stars({ tier, className = '' }: { tier: number; className?: string }) {
  return (
    <span className={`font-bold ${className}`} style={{ color: tier === 3 ? '#fde047' : '#fbbf24', textShadow: '0 1px 0 #292524, 0 0 6px rgba(251,191,36,0.6)' }}>
      {'★'.repeat(tier)}
    </span>
  );
}

export function Modal({ children, onClose, wide = false, title }: { children: ReactNode; onClose?: () => void; wide?: boolean; title?: string }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3" onPointerDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`parchment anim-in relative max-h-[92vh] w-full overflow-y-auto rounded-xl p-4 scrollbar-thin ${wide ? 'max-w-4xl' : 'max-w-lg'}`}>
        {title && <h2 className="title-font mb-3 pr-8 text-2xl font-bold text-stone-900">{title}</h2>}
        {onClose && (
          <button className="absolute right-2 top-2 rounded-full p-1 text-stone-700 hover:bg-stone-900/10" onClick={onClose} aria-label="Zavřít">
            <X size={22} />
          </button>
        )}
        {children}
      </div>
    </div>
  );
}

export function ModifierBlock({ mod, gold }: { mod: Modifier; gold: boolean }) {
  const lines = describeModifier(mod);
  return (
    <div
      className="rounded-md px-2 py-1 text-xs"
      style={{
        background: gold ? 'linear-gradient(135deg,#fde68a,#f59e0b)' : 'linear-gradient(135deg,#bbf7d0,#4ade80)',
        border: '1.5px solid #292524',
      }}
    >
      <div className="font-bold text-stone-900">{mod.sourceName}</div>
      {lines.map((l, i) => (
        <div key={i} className="leading-tight text-stone-800">
          • {l}
        </div>
      ))}
    </div>
  );
}

export function itemInfo(kind: CardKind, defId: string) {
  if (kind === 'BUILDING') {
    const d = BUILDING_MAP[defId];
    return { name: d.name, icon: d.icon, rarity: d.rarity, cost: d.cost, tags: d.tags, desc: d.description, sub: CATEGORY_LABEL[d.category] };
  }
  const c = CONSUMABLE_MAP[defId];
  return { name: c.name, icon: c.icon, rarity: c.rarity, cost: c.cost, tags: c.tags, desc: c.description, sub: 'Předmět' };
}

export function CardFace({
  kind,
  defId,
  price,
  tier,
  selected,
  disabled,
  sold,
  free,
  compact,
}: {
  kind: CardKind;
  defId: string;
  price?: number;
  tier?: number;
  selected?: boolean;
  disabled?: boolean;
  sold?: boolean;
  free?: boolean;
  compact?: boolean;
}) {
  const info = itemInfo(kind, defId);
  const rc = RARITY_COLOR[info.rarity];
  return (
    <div
      className={`relative flex h-full flex-col rounded-lg p-1.5 transition ${selected ? 'pulse-glow -translate-y-1' : ''} ${sold ? 'opacity-30' : ''} ${disabled && !sold ? 'opacity-60' : ''}`}
      style={{
        background: kind === 'CONSUMABLE' ? 'linear-gradient(160deg,#ede9fe,#d8b4fe 120%)' : 'linear-gradient(160deg,#fbf6e9,#e9d8ad)',
        border: `2.5px solid ${selected ? '#f59e0b' : '#292524'}`,
        boxShadow: `inset 0 0 0 2px ${rc}, 0 3px 0 #292524`,
      }}
    >
      <div className="flex items-start justify-between gap-1">
        <span className={compact ? 'text-xl' : 'text-2xl'}>{info.icon}</span>
        {price !== undefined && !sold && (
          <span className="flex items-center rounded-full px-1.5 text-xs font-bold text-stone-900" style={{ background: free ? '#86efac' : '#fcd34d', border: '1.5px solid #292524' }}>
            {free ? 'zdarma' : `${price} 🪙`}
          </span>
        )}
        {sold && <span className="text-xs font-bold text-stone-700">PRODÁNO</span>}
      </div>
      <div className={`title-font font-bold leading-tight text-stone-900 ${compact ? 'text-[11px]' : 'text-xs'}`}>
        {info.name} {tier && tier > 1 ? <Stars tier={tier} className="text-[11px]" /> : null}
      </div>
      <div className="text-[9px] font-bold uppercase tracking-wide" style={{ color: rc }}>
        {RARITY_LABEL[info.rarity]} · {info.sub}
      </div>
      {!compact && (
        <div className="mt-auto flex flex-wrap gap-0.5 pt-1">
          {info.tags.map((t) => (
            <TagChip key={t} tag={t} />
          ))}
        </div>
      )}
    </div>
  );
}

export function DifficultyBadge({ level }: { level: 1 | 2 | 3 }) {
  const label = level === 1 ? 'Snadná' : level === 2 ? 'Střední' : 'Těžká';
  const color = level === 1 ? '#16a34a' : level === 2 ? '#d97706' : '#b91c1c';
  return (
    <span className="inline-flex items-center gap-1 rounded px-1.5 text-[11px] font-bold text-white" style={{ background: color, border: '1.5px solid #292524' }}>
      {'⚔'.repeat(level)}
      <span>{label}</span>
    </span>
  );
}
