import type { ReactNode } from 'react';
import { artUrl } from '../canvas/art';
import { ITEM_MAP, ITEM_NATION, NEUTRAL_SETS, RARITY_COLOR, RARITY_DARK, RARITY_LABEL, SLOT_INFO, TAG_COLOR, TAG_LABEL } from '../data/items';
import { KIND_LABEL, flagLines, fxLines, shape, statLines, type Line } from './describe';
import type { EffItem } from '../engine/stats';
import { NATION_MAP } from '../data/nations';
import type { ItemDef, OwnedItem, SlotType, Star, Tag } from '../types/game';

// ---------------------------------------------------------------------------
// Vlastní ikony
// ---------------------------------------------------------------------------

export function Art({ k, size = 32, className = '', style }: { k: string; size?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <img
      src={artUrl(k, Math.max(32, Math.min(128, size)))}
      width={size}
      height={size}
      alt=""
      draggable={false}
      className={`pointer-events-none shrink-0 select-none object-contain ${className}`}
      style={{ width: size, height: size, ...style }}
    />
  );
}

type UiName =
  | 'play' | 'pause' | 'ff' | 'skip' | 'close' | 'book' | 'info' | 'exit' | 'reroll' | 'sound' | 'mute' | 'lock' | 'unlock'
  | 'swords' | 'chart' | 'up' | 'down' | 'crown' | 'infinity' | 'trash' | 'back' | 'plus' | 'trophy' | 'flagwave' | 'continue' | 'gear';

const UI_PATHS: Record<UiName, ReactNode> = {
  play: <path d="M7 4l13 8-13 8z" />,
  pause: <path d="M6 4h4v16H6zM14 4h4v16h-4z" />,
  ff: <path d="M3 5l9 7-9 7zM12 5l9 7-9 7z" />,
  skip: <path d="M4 5l10 7-10 7zM16 5h4v14h-4z" />,
  close: <path d="M6 4l6 6 6-6 2 2-6 6 6 6-2 2-6-6-6 6-2-2 6-6-6-6z" />,
  book: <path d="M3 5c3-1.5 6-1.5 9 1 3-2.5 6-2.5 9-1v14c-3-1.5-6-1.5-9 1-3-2.5-6-2.5-9-1z M12 6v14" />,
  info: <path d="M12 2a10 10 0 110 20 10 10 0 010-20zM11 10h2v8h-2zM11 6h2v2h-2z" />,
  exit: <path d="M4 3h10v4h-2V5H6v14h6v-2h2v4H4zM16 8l5 4-5 4v-3H9v-2h7z" />,
  reroll: <path d="M12 4a8 8 0 017.4 5H22l-3.5 4.5L15 9h2.2A6 6 0 006 12H4a8 8 0 018-8zm0 16a8 8 0 01-7.4-5H2l3.5-4.5L9 15H6.8A6 6 0 0018 12h2a8 8 0 01-8 8z" />,
  sound: <path d="M3 9h4l5-4v14l-5-4H3zM15 8a5 5 0 010 8M17.5 5.5a9 9 0 010 13" />,
  mute: <path d="M3 9h4l5-4v14l-5-4H3zM15 9l6 6M21 9l-6 6" />,
  lock: <path d="M7 10V8a5 5 0 0110 0v2h2v11H5V10zm2 0h6V8a3 3 0 00-6 0z" />,
  unlock: <path d="M7 10V8a5 5 0 019.6-2l-1.8.9A3 3 0 009 8v2h10v11H5V10z" />,
  swords: <path d="M3 3l9 9-2 2 2 2-2 2-2-2-3 3-2-2 3-3-2-2 2-2 2 2 2-2-9-9zM21 3l-6 7-2-2zM14 16l2 2 3 3 2-2-3-3 2-2-2-2z" />,
  chart: <path d="M3 20h18v2H3zM5 10h3v8H5zM10.5 5h3v13h-3zM16 13h3v5h-3z" />,
  up: <path d="M12 6l8 9H4z" />,
  down: <path d="M12 18L4 9h16z" />,
  crown: <path d="M3 18l-1-11 6 5 4-8 4 8 6-5-1 11zM3 19h18v2H3z" />,
  infinity: <path d="M6.5 8a4 4 0 100 8c2 0 3.5-1.6 5.5-4 2-2.4 3.5-4 5.5-4a4 4 0 110 8c-2 0-3.5-1.6-5.5-4C10 9.6 8.5 8 6.5 8z" />,
  trash: <path d="M8 3h8l1 2h4v2H3V5h4zM5 8h14l-1 13H6z" />,
  back: <path d="M10 5l-7 7 7 7v-4h11V9H10z" />,
  plus: <path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z" />,
  trophy: <path d="M6 3h12v3h3c0 4-2 6-4.5 6.5A6 6 0 0113 16v3h4v2H7v-2h4v-3a6 6 0 01-3.5-3.5C5 12 3 10 3 6h3zM5 8c.3 1.7 1 2.6 1.9 3L6 8zm13 0l-.9 3c.9-.4 1.6-1.3 1.9-3z" />,
  flagwave: <path d="M5 2h2v20H5zM8 3c4-2 7 2 12 0v10c-5 2-8-2-12 0z" />,
  continue: <path d="M4 11h11V6l7 6-7 6v-5H4z" />,
  gear: <path d="M10.3 2h3.4l.5 2.6 1.6.7 2.2-1.5 2.4 2.4-1.5 2.2.7 1.6 2.6.5v3.4l-2.6.5-.7 1.6 1.5 2.2-2.4 2.4-2.2-1.5-1.6.7-.5 2.6h-3.4l-.5-2.6-1.6-.7-2.2 1.5-2.4-2.4 1.5-2.2-.7-1.6L2 13.7v-3.4l2.6-.5.7-1.6-1.5-2.2 2.4-2.4 2.2 1.5 1.6-.7zM12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z" fillRule="evenodd" />,
};

export function UiIcon({ name, size = 20, className = '' }: { name: UiName; size?: number; className?: string }) {
  const stroked = name === 'book' || name === 'sound' || name === 'mute';
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
      <g
        fill={stroked ? 'none' : 'currentColor'}
        stroke={stroked ? 'currentColor' : 'rgba(20,15,10,0.55)'}
        strokeWidth={stroked ? 2.2 : 0.8}
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {UI_PATHS[name]}
      </g>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Drobné prvky
// ---------------------------------------------------------------------------

export function Stars({ star, className = '' }: { star: number; className?: string }) {
  return (
    <span className={`font-bold leading-none ${className}`} style={{ color: star === 3 ? '#ffe066' : '#ffc94a', textShadow: '0 1px 0 #1c1917, 0 0 4px rgba(0,0,0,0.6)' }}>
      {'★'.repeat(star)}
    </span>
  );
}

export function TagChip({ tag }: { tag: Tag }) {
  return (
    <span className="rounded px-1.5 text-[10px] font-bold leading-4 text-white" style={{ background: TAG_COLOR[tag], border: '1px solid #1c1917' }}>
      {TAG_LABEL[tag]}
    </span>
  );
}

export function Modal({ children, onClose, wide = false, title }: { children: ReactNode; onClose?: () => void; wide?: boolean; title?: string }) {
  return (
    <div className="fixed inset-0 safe-fixed z-50 flex items-center justify-center bg-black/70 p-3" onPointerDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`parchment anim-in relative max-h-full w-full overflow-y-auto rounded-xl p-4 scrollbar-thin ${wide ? 'max-w-4xl' : 'max-w-lg'}`}>
        {title && <h2 className="title-font mb-3 pr-8 text-2xl font-bold text-stone-900">{title}</h2>}
        {onClose && (
          <button className="absolute right-2 top-2 rounded-full p-1.5 text-stone-700 hover:bg-stone-900/10" onClick={onClose} aria-label="Zavřít">
            <UiIcon name="close" size={20} />
          </button>
        )}
        {children}
      </div>
    </div>
  );
}

export function DifficultyBadge({ d }: { d: 1 | 2 | 3 }) {
  const col = d === 1 ? '#16a34a' : d === 2 ? '#d97706' : '#dc2626';
  const label = d === 1 ? 'Snadný' : d === 2 ? 'Střední' : 'Těžký';
  return (
    <span className="inline-flex items-center gap-0.5 rounded px-1.5 text-[10px] font-bold text-white" style={{ background: col, border: '1px solid #1c1917' }}>
      {label} {'◆'.repeat(d)}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Dlaždice předmětu
// ---------------------------------------------------------------------------

export function ItemTile({
  item,
  def,
  size = 64,
  selected = false,
  dim = false,
  cooldownFrac,
  badge,
  showNation = true,
  bare = false,
}: {
  item?: OwnedItem | null;
  def?: ItemDef;
  size?: number;
  selected?: boolean;
  dim?: boolean;
  cooldownFrac?: number;
  badge?: ReactNode;
  /** zobrazit vlajku národa / znak neutrální sady v rohu */
  showNation?: boolean;
  /** bez rámečku – předmět leží volně na polici / podlaze (jako v Oaken Tower) */
  bare?: boolean;
}) {
  const d = def ?? (item ? ITEM_MAP[item.itemId] : undefined);
  if (!d) return null;
  const nid = ITEM_NATION[d.id];
  const nArt = nid ? (NATION_MAP[nid] ? `flag:${NATION_MAP[nid].flag}` : NEUTRAL_SETS[nid]?.art) : undefined;
  const col = RARITY_COLOR[d.rarity];
  const dark = RARITY_DARK[d.rarity];
  return (
    <div
      className={`relative flex items-center justify-center rounded-lg ${selected ? 'pulse-glow' : ''}`}
      style={{
        width: size,
        height: size,
        ...(bare
          ? {
              background: selected ? 'radial-gradient(circle, rgba(255,243,196,0.45), transparent 70%)' : `radial-gradient(circle at 50% 55%, ${col}55, transparent 68%)`,
              filter: 'drop-shadow(0 3px 2px rgba(0,0,0,0.6))',
            }
          : {
              background: `linear-gradient(160deg, ${col} 0%, ${dark} 100%)`,
              border: `2px solid ${selected ? '#fff3c4' : '#1c1917'}`,
              boxShadow: `inset 0 0 0 2px rgba(255,255,255,0.18), inset 0 -${size * 0.1}px ${size * 0.15}px rgba(0,0,0,0.25), 0 2px 0 #1c1917`,
            }),
        opacity: dim ? 0.45 : 1,
      }}
    >
      {!bare && <div className="absolute inset-[3px] rounded-md" style={{ background: 'radial-gradient(circle at 50% 40%, rgba(255,250,235,0.55), rgba(255,250,235,0.08) 70%)' }} />}
      <Art k={d.art} size={size * (bare ? 0.92 : 0.82)} className="relative" />
      {item && item.star > 1 && (
        <span className="absolute left-0.5 top-0 text-[11px]">
          <Stars star={item.star} />
        </span>
      )}
      {d.rarity === 'DIAMOND' && !bare && <div className="shine pointer-events-none absolute inset-[3px] rounded-md opacity-60" />}
      {showNation && nArt && size >= 30 && (
        <span
          className="pointer-events-none absolute right-0.5 top-0.5 overflow-hidden rounded-sm"
          style={{ width: Math.round(size * 0.3), height: Math.round(size * 0.3), border: '1px solid rgba(28,25,23,0.85)', background: 'rgba(255,250,235,0.85)' }}
          title={NATION_MAP[nid!]?.name ?? NEUTRAL_SETS[nid!]?.name}
        >
          <Art k={nArt} size={Math.round(size * 0.3) - 2} />
        </span>
      )}
      {showNation && item?.mods?.nation && NATION_MAP[item.mods.nation] && size >= 30 && (
        <span
          className="pointer-events-none absolute right-0.5 overflow-hidden rounded-sm"
          style={{ top: Math.round(size * 0.3) + 3, width: Math.round(size * 0.24), height: Math.round(size * 0.24), border: '1px solid #0c4a6e', background: 'rgba(224,242,254,0.95)' }}
          title={`Spojenec: ${NATION_MAP[item.mods.nation].name}`}
        >
          <Art k={`flag:${NATION_MAP[item.mods.nation].flag}`} size={Math.round(size * 0.24) - 2} />
        </span>
      )}
      {d.cooldown && (
        <span className="absolute bottom-0 right-0.5 rounded px-0.5 text-[9px] font-bold leading-3 text-amber-50" style={{ background: 'rgba(28,25,23,0.75)' }}>
          {cooldownFrac === undefined ? `${d.cooldown}s` : ''}
        </span>
      )}
      {cooldownFrac !== undefined && d.cooldown && (
        <div className="absolute inset-x-0 bottom-0 overflow-hidden rounded-b-md" style={{ height: `${Math.round(cooldownFrac * 100)}%`, background: 'rgba(255,212,59,0.32)', borderTop: '2px solid rgba(255,230,140,0.9)' }} />
      )}
      {badge}
    </div>
  );
}

export function SlotBadge({ type, size = 18 }: { type: SlotType; size?: number }) {
  if (type === 'NORMAL') return null;
  return (
    <span className="absolute -right-1.5 -top-1.5 z-10 rounded-full" style={{ background: SLOT_INFO[type].color, border: '1.5px solid #1c1917', padding: 1 }} title={SLOT_INFO[type].name}>
      <Art k={`slot_${type}`} size={size} />
    </span>
  );
}

// ---------------------------------------------------------------------------
// Popis předmětu
// ---------------------------------------------------------------------------

const fmt = (n: number) => (Math.round(n * 10) / 10).toString().replace('.', ',');

export function describeLines(def: ItemDef, star: Star, eff?: EffItem | null): Line[] {
  const out: Line[] = [];
  if (def.potion) {
    const v = def.potion.v;
    const T: Record<string, [string, string]> = {
      DMG: ['dmg', `Použijte na útočící předmět: trvale +${v} poškození`],
      CRIT: ['crit', `Použijte na útočící předmět: trvale +${v} % kritického zásahu`],
      SHIELD: ['shield', `Použijte na předmět se štítem: trvale +${v} štítu`],
      HEAL: ['heal', `Použijte na léčící předmět: trvale +${v} léčení`],
      CD: ['clock', `Použijte na předmět s časovačem: trvale o ${v} % rychlejší`],
      SEAL: ['flag', 'Esence: předmět se natrvalo počítá i k vašemu vůdčímu národu (Jednota národa, Bratrství) – most mezi národy'],
      LUCKY: ['luck', `Použijte: příští ${v} přehození obchodu budou zaručeně šťastná`],
      REROLLS: ['vial_cloud', `Použijte: +${v} přehození obchodu zdarma`],
      STAR: ['crown', 'Použijte na předmět ★★★: povýší ho na ★★★★'],
      STARLIGHT: ['crown', 'Použijte na obyčejný předmět ★: povýší ho na ★★'],
      ESSENCE: ['flag', `Esence: předmět se natrvalo počítá i k národu ${def.potion.nation ? (NATION_MAP[def.potion.nation]?.name ?? '') : ''}`],
      SHARP: ['dmg', `Použijte na útočící předmět: trvale +${v} poškození a +${def.potion.v2 ?? 0} % kritického zásahu`],
      CHARGES: ['charge', `Použijte na předmět s náboji: trvale +${v} náboj`],
      MORPH_ANY: ['trigger', 'Použijte na předmět: promění se v libovolný jiný předmět (hvězdy zůstanou)'],
      SHOCKDMG: ['shock', `Použijte: šok natrvalo zraňuje o +${v} víc`],
      CHEAP: ['vial_cloud', `Použijte: příští ${v} přehození obchodu stojí jen 1 zl.`],
      VAULT: ['gold', 'Použijte: +20 zlata, trvale +10 zl. každý den a +8 zkušeností'],
      ROYAL: ['grow', `Na trhu vyberte předmět a stiskněte „Zkopírovat“: ${v} další nabídky se změní na jeho kopie`],
      CANDY: ['luck', ({ CHEAP: `Použijte: +${v}× levnější přehození (1 zl.)`, HEAL: `Použijte na předmět s časovačem: trvale +${v} léčení`, DMG: `Použijte na předmět s časovačem: trvale +${v} poškození`, SHIELD: `Použijte na předmět s časovačem: trvale +${v} štítu`, MAXHP: `Použijte: trvale +${(def.potion.flat ?? 0) + v} max. životů`, CRIT: `Použijte na předmět s časovačem: trvale +${(def.potion.flat ?? 0) + v} % krit.` } as Record<string, string>)[def.potion.candy ?? 'DMG'] + '. Každá snědená sladkost zlepší všechny další.'],
      PRESENT: ['chest', `Použijte: ${def.flavor}`],
      BREW: ['vial_red', `Použijte na předmět s časovačem: ${v} náhodná trvalá vylepšení (poškození, krit., štít, léčení nebo rychlost – podle toho, co předmět umí)`],
      MIRROR: ['grow', `Na trhu vyberte předmět a stiskněte „Zkopírovat“: ${v} další nabídky se změní na jeho kopie (snazší slučování)`],
      BLEED: ['bleed', `Použijte na předmět s časovačem: trvale +${v} krvácení (každý další zásah nepřítele bolí víc)`],
      SHOCK: ['shock', `Použijte na předmět s časovačem: trvale +${v} šoku`],
      BURN: ['burn', `Použijte na předmět s časovačem: trvale +${v} hoření`],
      POISON: ['poison', `Použijte na předmět s časovačem: trvale +${v} jedu`],
      MULTI: ['multi', `Použijte na předmět s časovačem: trvale +${v} opakovaný výstřel (bez horního limitu; nápoj je vzácný)`],
      CDSEC: ['clock', `Použijte na předmět s časovačem: trvale o ${v} s rychlejší`],
      LIFESTEAL: ['heal', 'Esence: předmět natrvalo léčí 50 % poškození, které způsobí'],
      COPY: ['grow', 'Použijte na předmět: do batohu získáte jeho kopii ★'],
      MORPH: ['trigger', 'Použijte na předmět: promění se v náhodný předmět stejné vzácnosti (hvězdy zůstanou)'],
      PLATING: ['gold', 'Použijte na předmět: zdvojnásobí jeho prodejní cenu'],
      APPEAR: ['luck', 'Použijte na předmět: bude se v obchodě objevovat mnohem častěji'],
      GOLD: ['gold', `Použijte: +${v} zlata`],
      XP: ['xp', `Použijte: +${v} zkušeností`],
      MAXHP: ['heart', `Použijte: trvale +${v} max. životů`],
      INCOME: ['gold', `Použijte: trvale +${v} zl. každý den`],
      LEVEL: ['xp', 'Použijte: okamžitě o úroveň výš'],
      LUCK: ['luck', `Použijte: trvale +${v} % štěstí`],
      VOUCHER: ['coin', 'Vyměňte za libovolné zboží na trhu: vyberte nabídku a stiskněte „Za směnku“'],
    };
    const [icon, text] = T[def.potion.kind] ?? ['potion', def.flavor];
    return [{ icon, text }];
  }
  out.push(...statLines(def, star, eff));
  out.push(...flagLines(def.flags?.[star - 1]));
  const tiers = ([1, 2, 3, 4] as Star[]).map((t) => fxLines(def.fx?.[t - 1] ?? []));
  // efekty, které se na hvězdách liší jen čísly, patří sem; jinak je ukáže StarExtras
  if (tiers.every((t) => shape(t) === shape(tiers[0]))) out.push(...tiers[star - 1]);
  if (def.special === 'CURSED') out.push({ icon: 'poison', text: 'Prokletý předmět: nelze prodat a v obchodě se neobjevuje' });
  if (def.special === 'FORGED') out.push({ icon: 'crit', text: 'Kovaný předmět: mistrovské dílo, v obchodě se neobjevuje' });
  if (def.special === 'SPECIAL') out.push({ icon: 'luck', text: 'Zvláštní předmět: získáte ho jen ze setkání nebo efektů' });
  return out;
}

const NUM_RE = /(\d+(?:,\d+)?)/;

/** Řádky účinku s hodnotami všech hvězd: „6 › 12 › 24“, aktuální hvězda zvýrazněná (jako v Oaken Tower) */
export function TierLines({ def, star, eff, size = 'sm' }: { def: ItemDef; star: Star; eff?: EffItem | null; size?: 'sm' | 'xs' }) {
  const cur = describeLines(def, star, eff);
  const tiers = ([1, 2, 3, 4] as Star[]).map((s) => describeLines(def, s));
  const txt = size === 'sm' ? 'text-sm' : 'text-xs leading-snug';
  return (
    <ul className="space-y-0.5">
      {cur.map((l, i) => {
        const parts = l.text.split(NUM_RE);
        const tp = tiers.map((t) => t[i]?.text.split(NUM_RE));
        const ok = tp.every((p) => p && p.length === parts.length && p.every((x, j) => j % 2 === 1 || x === parts[j]));
        return (
          <li key={i} className={`flex items-start gap-1.5 ${txt} ${l.boosted ? 'font-bold text-emerald-800' : 'text-stone-800'}`}>
            <Art k={l.icon} size={size === 'sm' ? 16 : 13} className="mt-0.5 shrink-0" />
            <span>
              {parts.map((p, j) => {
                if (j % 2 === 0 || !ok) return <span key={j}>{p}</span>;
                const vals = tp.map((t) => t![j]);
                if (vals.every((v) => v === vals[0])) return <span key={j}>{p}</span>;
                return (
                  <span key={j} className="whitespace-nowrap">
                    {vals.map((v, k) => (
                      <span key={k}>
                        {k > 0 && <span className="mx-0.5 text-stone-400">›</span>}
                        <span className={k === star - 1 ? 'rounded bg-amber-300/80 px-0.5 font-bold text-stone-900' : 'text-stone-500'}>{k === star - 1 ? p : v}</span>
                      </span>
                    ))}
                  </span>
                );
              })}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Efekty podle hvězd, když se liší víc než čísly (jako tabulka hvězd v originále) */
export function StarExtras({ def, star, size = 'sm' }: { def: ItemDef; star: Star; size?: 'sm' | 'xs' }) {
  const tiers = ([1, 2, 3, 4] as Star[]).map((t) => fxLines(def.fx?.[t - 1] ?? []));
  if (tiers.every((t) => shape(t) === shape(tiers[0]))) return null;
  const txt = size === 'sm' ? 'text-xs' : 'text-[11px]';
  return (
    <div className="mt-1.5 space-y-0.5 rounded-md px-1.5 py-1" style={{ background: 'rgba(120,53,15,0.08)', border: '1px dashed rgba(120,53,15,0.35)' }}>
      {tiers.map((ls, i) => {
        const cur = i === star - 1;
        return (
          <div key={i} className={`flex items-start gap-1 ${txt} leading-snug ${cur ? 'font-bold text-stone-900' : 'text-stone-500'}`}>
            <span className="w-12 shrink-0 whitespace-nowrap font-bold text-amber-600">{'★'.repeat(i + 1)}</span>
            <span>{ls.length ? ls.map((l) => l.text).join(' ') : '—'}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Trvalá vylepšení z lektvarů */
export function ModsLine({ item }: { item: OwnedItem }) {
  const m = item.mods!;
  const parts = [m.dmg && `+${m.dmg} poškození`, m.crit && `+${m.crit} % kritického zásahu`, m.shield && `+${m.shield} štítu`, m.heal && `+${m.heal} léčení`, m.cd && `o ${m.cd} % rychlejší`].filter(Boolean);
  const nat = m.nation ? NATION_MAP[m.nation] : undefined;
  if (!parts.length && !nat) return null;
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-1 rounded-md bg-sky-100/80 px-1.5 py-1 text-[11px] font-bold leading-snug text-sky-950" style={{ border: '1px solid rgba(12,74,110,0.4)' }}>
      <Art k="vial_blue" size={14} /> Lektvary: {parts.join(', ')}
      {nat && (
        <span className="inline-flex items-center gap-0.5">
          {parts.length ? ' · ' : ''}
          <Art k={`flag:${nat.flag}`} size={12} /> spojenec národa {nat.name}
        </span>
      )}
    </div>
  );
}

/** Jak předmět vylepšit (3 stejné kusy = vyšší hvězda) */
export function MergeHint({ star, owned }: { star: Star; owned: number }) {
  const next = (star + 1) as Star;
  return (
    <div className="mt-1.5 rounded-md bg-amber-100/80 px-1.5 py-1 text-[11px] leading-snug text-stone-800" style={{ border: '1px solid rgba(28,25,23,0.25)' }}>
      {star === 1 ? (
        <>
          <b>Vylepšení:</b> 3 stejné předměty ★ se samy sloučí na {'★'.repeat(next)}. Máte <b>{owned}/3</b> ★ – kupte další kus v obchodě.
        </>
      ) : (
        <>
          <b>Vylepšení:</b> sloučením jen na ★★; ★★★ a ★★★★ jen zvláštními efekty (Korunní elixír, setkání).
        </>
      )}
    </div>
  );
}

const GLOSSARY: [RegExp, string, string][] = [
  [/BURN/, 'Hoření', 'každých 0,5 s zraní o počet stacků, pak 1 stack ubude; blokuje ho štít'],
  [/POISON/, 'Jed', 'každou 1 s zraní o počet stacků, projde štítem a nevyprchá'],
  [/BLEED/, 'Krvácení', 'každý zásah nepřítele je o počet stacků silnější; nevyprchá'],
  [/SHOCK/, 'Šok', 'každou 1 s zraní za 20, stacky = počet zbývajících tiků'],
  [/CRIT/, 'Kritický zásah', 'šance na dvojnásobné poškození (jen poškození)'],
  [/SHIELD/, 'Štít', 'pohlcuje poškození (kromě jedu)'],
  [/REGEN/, 'Regenerace', 'každou sekundu vyléčí'],
  [/MULTI/, 'Opakování', 'předmět se při nabití spustí víckrát (max. 10× za sekundu)'],
  [/FREEZE/, 'Zmrazení', 'zastaví časovač nepřátelského předmětu'],
  [/LIFESTEAL/, 'Upíří léčení', 'vyléčí 50 % způsobeného poškození'],
  [/HASTE/, 'Zrychlení', 'časovač běží rychleji'],
  [/CHARGE/, 'Nabití', 'posune časovač předmětu dopředu'],
];

/** slovníček pojmů, které předmět používá (jako panel vedle popisu v Oaken Tower) */
function Glossary({ def }: { def: ItemDef }) {
  const src = JSON.stringify([def.st, def.fx, def.flags, def.potion]).toUpperCase();
  const hits = GLOSSARY.filter(([re]) => re.test(src));
  if (!hits.length) return null;
  return (
    <div className="mt-2 grid gap-x-2 rounded-md px-2 py-1 text-[11px] leading-tight text-stone-700" style={{ background: 'rgba(28,25,23,0.07)', border: '1px solid rgba(28,25,23,0.25)' }}>
      {hits.map(([, n, d]) => (
        <div key={n}>
          <b className="text-stone-900">{n}:</b> {d}
        </div>
      ))}
    </div>
  );
}

export function ItemDetail({ def, star: ownStar, eff: ownEff, footer, compact = false, owned, item }: { def: ItemDef; star: Star; eff?: EffItem | null; footer?: ReactNode; compact?: boolean; owned?: number; item?: OwnedItem | null }) {
  const star = ownStar;
  const eff = ownEff;
  const cd = eff?.cooldown ?? (def.cooldown ?? null);
  return (
    <div>
      <div className="flex items-start gap-3">
        <ItemTile def={def} item={{ uid: '', itemId: def.id, star, sellBonus: 0 }} size={64} />
        <div className="min-w-0 flex-1">
          <div className="title-font text-lg font-bold leading-tight text-stone-900">
            {def.name} {star > 1 && <Stars star={star} />}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-1">
            <span className="rounded px-1.5 text-[10px] font-bold leading-4 text-stone-900" style={{ background: RARITY_COLOR[def.rarity], border: '1px solid #1c1917' }}>
              {RARITY_LABEL[def.rarity]}
            </span>
            {def.kind && <span className="rounded bg-stone-900/80 px-1.5 text-[10px] font-bold leading-4 text-amber-50">{KIND_LABEL[def.kind]}</span>}
            {ITEM_NATION[def.id] && NEUTRAL_SETS[ITEM_NATION[def.id]] && (
              <span className="inline-flex items-center gap-0.5 rounded bg-stone-900/10 px-1 text-[10px] font-bold leading-4 text-stone-800">
                <Art k={NEUTRAL_SETS[ITEM_NATION[def.id]].art} size={12} /> {NEUTRAL_SETS[ITEM_NATION[def.id]].name}
              </span>
            )}
            {ITEM_NATION[def.id] && NATION_MAP[ITEM_NATION[def.id]] && (
              <span className="inline-flex items-center gap-0.5 rounded bg-stone-900/10 px-1 text-[10px] font-bold leading-4 text-stone-800">
                <Art k={`flag:${NATION_MAP[ITEM_NATION[def.id]].flag}`} size={12} /> {NATION_MAP[ITEM_NATION[def.id]].name}
              </span>
            )}
          </div>
          <div className="mt-1 flex items-center gap-1 text-xs font-bold text-stone-700">
            <Art k="clock" size={14} />
            {cd ? `Časovač ${fmt(cd)} s` : 'Pasivní předmět'}
          </div>
        </div>
      </div>
      <div className="mt-2">
        <TierLines def={def} star={star} eff={eff} />
      </div>
      {eff && eff.bonuses.length > 0 && (
        <div className="mt-2 rounded-md px-2 py-1 text-xs" style={{ background: 'linear-gradient(135deg,#d9f99d,#86efac)', border: '1.5px solid #1c1917' }}>
          <div className="font-bold text-stone-900">Aktivní bonusy z pozice</div>
          {eff.bonuses.map((b, i) => (
            <div key={i} className="leading-tight text-stone-800">
              • {b}
            </div>
          ))}
        </div>
      )}
      {!def.potion && <StarExtras def={def} star={star} />}
      {item?.mods && <ModsLine item={item} />}
      {owned !== undefined && ownStar < 4 && !def.potion && !def.chest && <MergeHint star={ownStar} owned={owned} />}
      <Glossary def={def} />
      {!compact && <p className="mt-2 text-xs italic text-stone-600">{def.flavor}</p>}
      {footer}
    </div>
  );
}
