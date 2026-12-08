// Český popis předmětu z jeho hodnot a efektů (podle hvězdy)
import { ITEM_MAP } from '../data/items';
import type { EffItem } from '../engine/stats';
import type { Fx, FxDo, FxFlags, FxPer, ItemDef, Kind, Star } from '../types/game';

export type Line = { icon: string; text: string; boosted?: boolean };

export const KIND_LABEL: Record<Kind, string> = {
  SABRE: 'Šavle', MUSKET: 'Puška', PIKE: 'Píka', AXE: 'Sekera', DAGGER: 'Dýka', MACE: 'Palcát', SHIELD: 'Štít',
  ORDER: 'Rozkaz', STAFF: 'Hůl', TALISMAN: 'Talisman', GRENADE: 'Granát', TOOL: 'Nástroj', CANNON: 'Dělo', RING: 'Prsten', RELIC: 'Relikvie',
};
const KIND_PL: Record<Kind, string> = {
  SABRE: 'šavle', MUSKET: 'pušky', PIKE: 'píky', AXE: 'sekery', DAGGER: 'dýky', MACE: 'palcáty', SHIELD: 'štíty',
  ORDER: 'rozkazy', STAFF: 'hole', TALISMAN: 'talismany', GRENADE: 'granáty', TOOL: 'nástroje', CANNON: 'děla', RING: 'prsteny', RELIC: 'relikvie',
};
const KIND_GEN: Record<Kind, string> = {
  SABRE: 'šavlí', MUSKET: 'pušek', PIKE: 'pík', AXE: 'seker', DAGGER: 'dýk', MACE: 'palcátů', SHIELD: 'štítů',
  ORDER: 'rozkazů', STAFF: 'holí', TALISMAN: 'talismanů', GRENADE: 'granátů', TOOL: 'nástrojů', CANNON: 'děl', RING: 'prstenů', RELIC: 'relikvií',
};
const STAT: Record<string, string> = {
  dmg: 'poškození', crit: '% kritického zásahu', burn: 'hoření', poison: 'jedu', bleed: 'krvácení', shock: 'šoku', block: 'štítu', heal: 'léčení',
  multi: 'opakování', lifesteal: 'upíří léčení', charges: 'nábojů', cdPct: '% rychlejší časovač', shockDmg: 'poškození šoku', maxHp: 'max. životů',
};
const STAT_ICON: Record<string, string> = {
  dmg: 'dmg', crit: 'crit', burn: 'burn', poison: 'poison', bleed: 'bleed', shock: 'shock', block: 'shield', heal: 'heal', multi: 'multi',
  lifesteal: 'heal', charges: 'charge', cdPct: 'clock', shockDmg: 'shock', maxHp: 'heart',
};
const ST_NAME: Record<string, string> = { burn: 'hoření', poison: 'jed', bleed: 'krvácení', shock: 'šok', any: 'jakýkoli stav' };

export const fmt = (n: number) => (Math.round(n * 10) / 10).toString().replace('.', ',');
const sg = (v: number) => (v < 0 ? `−${fmt(-v)}` : `+${fmt(v)}`);

/** Komu efekt patří */
export function selText(sel: string): string {
  let s = sel;
  let pre = '';
  if (s.startsWith('one:')) {
    s = s.slice(4);
    pre = 'náhodný z: ';
  }
  let nat = '';
  if (s.endsWith('Nat') && s !== 'nat') {
    s = s.slice(0, -3);
    nat = ' stejného národa';
  }
  const base: Record<string, string> = {
    self: 'tento předmět', left: 'předmět vlevo', right: 'předmět vpravo', above: 'předmět nad ním', below: 'předmět pod ním',
    adj: 'sousední předměty', all: 'všechny vaše předměty', others: 'ostatní vaše předměty',
    nat: 'předměty stejného národa', natOthers: 'ostatní předměty stejného národa',
  };
  let t = base[s];
  if (!t) {
    if (s.startsWith('kind:')) t = `vaše ${KIND_PL[s.slice(5) as Kind]}`;
    else if (s.startsWith('kindOthers:')) t = `ostatní vaše ${KIND_PL[s.slice(11) as Kind]}`;
    else if (s.startsWith('adjKind:')) t = `sousední ${KIND_PL[s.slice(8) as Kind]}`;
    else if (s.startsWith('has:')) t = `vaše předměty s ${STAT[s.slice(4)] ?? s.slice(4)}`;
    else t = s;
  }
  return pre + t + nat;
}

function perText(per?: FxPer): string {
  if (!per) return '';
  const m: Record<string, string> = {
    nat: ' za každý předmět stejného národa', natOthers: ' za každý další předmět stejného národa', crit50: ' za každých 50 % kritu',
    critPct: ' × kritická šance (%)', tCrit: ' × kritická šance cíle (%)', debuffs: ' za každý druh stavu na předmětu', items: ' za každý váš předmět',
    level: ' × úroveň', multi: ' × opakování', block: ' × štít předmětu', amount: ' × získané množství', sell: '', adjC: ' za každý sousední běžný předmět',
  };
  if (m[per] !== undefined) return m[per];
  if (per.startsWith('kind:')) return ` × počet vašich ${KIND_GEN[per.slice(5) as Kind]}`;
  if (per.startsWith('adjKind:')) return ` × počet sousedních ${KIND_GEN[per.slice(8) as Kind]}`;
  if (per.startsWith('has:')) return ` × počet předmětů s ${STAT[per.slice(4)] ?? per.slice(4)}`;
  return '';
}

function times(n: number): string {
  return n > 1 ? ` ${n}×` : '';
}

function gainName(id: string, n: number): string {
  const c = n > 1 ? `${n}× ` : '';
  switch (id) {
    case 'forged': return `${c}náhodnou kovanou čepel`;
    case 'card': return `${c}náhodnou kartu`;
    case 'nat': return `${c}náhodný předmět svého národa`;
    case 'bomb': return `${c}granát`;
    case 'above': return `${c}prostou kopii předmětu nad ním`;
    case 'below': return `${c}prostou kopii předmětu pod ním`;
    case 'reroll': return `+${n} přehození obchodu zdarma`;
    default: return `${c}${ITEM_MAP[id]?.name ?? id}`;
  }
}

export function doText(d: FxDo): string {
  switch (d.k) {
    case 'ADD': {
      const who = d.to === 'self' ? '' : `${selText(d.to)} `;
      const val = d.stat === 'cdPct' ? (d.v >= 0 ? `o ${fmt(d.v)} % rychlejší časovač` : `o ${fmt(-d.v)} % pomalejší časovač`) : `${sg(d.v)} ${STAT[d.stat] ?? d.stat}`;
      return `${who}${val}${perText(d.per)}${d.perm ? ' natrvalo' : ''}`;
    }
    case 'TRIGGER':
      return d.to === 'self' ? `spustí se znovu${times(d.n)}` : `spustí ${selText(d.to)}${times(d.n)}`;
    case 'APPLY':
      return `nepříteli +${fmt(d.v)} ${ST_NAME[d.st] === 'jed' ? 'jedu' : ST_NAME[d.st] === 'šok' ? 'šoku' : ST_NAME[d.st]}${perText(d.per)}`;
    case 'DEAL':
      return `způsobí ${fmt(d.v)} poškození navíc${perText(d.per)}`;
    case 'SHIELD':
      return d.pctHp ? `štít ${fmt(d.v)} % max. životů${perText(d.per)}` : `+${fmt(d.v)} štítu${perText(d.per)}`;
    case 'HEAL':
      return `vyléčí ${fmt(d.v)}${perText(d.per)}`;
    case 'CDR':
      return `${selText(d.to)} o ${fmt(d.v)} s blíž ke spuštění`;
    case 'CLEANSE':
      return `očistí ${fmt(d.v)}${d.pct ? ' %' : ''} každého vašeho stavu`;
    case 'FREEZE':
      return `zmrazí ${d.n >= 99 ? 'všechny nepřátelské předměty' : d.n === 1 ? 'nepřátelský předmět' : `${d.n} nepřátelské předměty`} na ${fmt(d.sec)} s`;
    case 'TICK':
      return `spustí ${d.st === 'poison' ? 'jed' : 'šok'} na nepříteli${times(d.n)}`;
    case 'BREAK':
      return `zničí ${fmt(d.pct)} % nepřátelského štítu`;
    case 'DEBUFF':
      return `${d.to === 'self' ? '' : `${selText(d.to)} `}+${d.n} náhodn${d.n > 1 ? 'é stavy' : 'ý stav'} (hoření, jed, krvácení nebo šok)${d.perm ? ' natrvalo' : ''}`;
    case 'GOLD':
      return `+${fmt(d.v)} zl.`;
    case 'XP':
      return `+${fmt(d.v)} XP`;
    case 'SELL':
      return `prodejní cena +${fmt(d.v)} zl.`;
    case 'INCOME':
      return `příjem +${fmt(d.v)} zl. denně`;
    case 'POTION':
      return `+${d.n} náhodn${d.n > 1 ? 'é lektvary' : 'ý lektvar'}`;
    case 'LEVEL':
      return `+${d.v} úroveň`;
    case 'GAIN':
      return d.id === 'reroll' ? gainName(d.id, d.n) : `získáte ${gainName(d.id, d.n)}`;
    case 'RESTART':
      return `efekty „na začátku boje“ se spustí znovu${times(d.n)}`;
  }
}

export function whenText(f: Fx): string {
  switch (f.on) {
    case 'START': return 'Na začátku boje';
    case 'FIRE': return 'Při spuštění';
    case 'FIRST': return (f.n ?? 1) > 1 ? `Při prvních ${f.n} spuštěních` : 'Při prvním spuštění';
    case 'EVERY': return `Každé ${f.n ?? 2}. spuštění`;
    case 'CRIT': return 'Při kritickém zásahu';
    case 'ANY_CRIT': return 'Když kterýkoli váš předmět kriticky zasáhne';
    case 'ALLY': return `Když se spustí ${f.src ? selText(f.src) : 'jiný váš předmět'}`;
    case 'APPLY': return `Když nepříteli přidáte ${ST_NAME[f.st ?? 'any']}`;
    case 'LIFESTEAL': return f.src === 'self' ? 'Když tento předmět ukradne životy' : f.src === 'others' ? 'Když jiný váš předmět ukradne životy' : 'Když ukradnete životy';
    case 'HEALED': return 'Když se vaše pevnost vyléčí';
    case 'SHOCK_TICK': return 'Když na nepříteli zapůsobí šok';
    case 'POISON_TICK': return 'Když na nepříteli zapůsobí jed';
    case 'GAIN_SHIELD': return f.src === 'self' ? 'Když tento předmět dá štít' : 'Když získáte štít';
    case 'HURT': return 'Když vás nepřítel zasáhne';
    case 'DAY': return 'Na začátku dne (i z batohu)';
    case 'OBTAIN': return 'Při získání';
    case 'POTION_ON': return 'Když na něj použijete lektvar';
    case 'POTION': return 'Když použijete lektvar';
    case 'LEVEL': return 'Při každé nové úrovni';
    case 'SELL': return 'Při prodeji';
    case 'GOLD': return 'Když v boji získáte zlato';
  }
}

const FX_ICON: Partial<Record<FxDo['k'], string>> = {
  TRIGGER: 'trigger', APPLY: 'burn', DEAL: 'dmg', SHIELD: 'shield', HEAL: 'heal', CDR: 'clock', CLEANSE: 'cleanse', FREEZE: 'snow',
  TICK: 'poison', BREAK: 'dmg', DEBUFF: 'poison', GOLD: 'gold', XP: 'xp', SELL: 'gold', INCOME: 'gold', POTION: 'potion', LEVEL: 'xp', GAIN: 'chest', RESTART: 'trigger',
};
function fxIcon(f: Fx): string {
  const d = f.do[0];
  if (!d) return 'trigger';
  if (d.k === 'ADD') return STAT_ICON[d.stat] ?? 'grow';
  if (d.k === 'APPLY') return STAT_ICON[d.st] ?? 'burn';
  if (d.k === 'TICK') return d.st;
  return FX_ICON[d.k] ?? 'trigger';
}

export function fxLines(fx: Fx[]): Line[] {
  return fx.map((f) => ({ icon: fxIcon(f), text: `${whenText(f)}: ${f.do.map(doText).join(', ')}.` }));
}

export function flagLines(fl?: FxFlags): Line[] {
  if (!fl) return [];
  const out: Line[] = [];
  if (fl.execute) out.push({ icon: 'dmg', text: `Popraví nepřítele pod ${fmt(fl.execute * 100)} % životů` });
  if (fl.critMult) out.push({ icon: 'crit', text: `Kritický zásah ×${fmt(fl.critMult)}` });
  if (fl.applyTimes) out.push({ icon: 'trigger', text: `Stavy přidává ${fl.applyTimes}×` });
  if (fl.lsTimes) out.push({ icon: 'heal', text: `Upíří léčení ${fl.lsTimes}×` });
  if (fl.critLs) out.push({ icon: 'heal', text: `Kritický zásah ukradne životy navíc ${fl.critLs}×` });
  if (fl.bleedTimes) out.push({ icon: 'bleed', text: `Krvácení se při zásahu počítá ${fl.bleedTimes}×` });
  if (fl.burnFast) out.push({ icon: 'burn', text: `Vaše hoření tiká o ${fmt(fl.burnFast)} % rychleji` });
  if (fl.shockTimes && fl.shockTimes > 1) out.push({ icon: 'shock', text: `Šok na nepříteli působí ${fl.shockTimes}× za sekundu` });
  if (fl.immune) out.push({ icon: 'shield', text: `Nemůže získat ${fl.immune === 'multi' ? 'opakování' : ST_NAME[fl.immune]}` });
  if (fl.startTimes) out.push({ icon: 'trigger', text: `Vaše efekty „na začátku boje“ se spustí ${fl.startTimes}× navíc` });
  return out;
}

const SCALE = [1, 2, 4, 8];

/** Základní hodnoty předmětu na dané hvězdě (bez bonusů) */
export function statLines(def: ItemDef, star: Star, eff?: EffItem | null): Line[] {
  const st = def.st ?? {};
  const F = SCALE[star - 1];
  const out: Line[] = [];
  const row = (key: string, base: number | undefined, effV: number | undefined, text: (v: number) => string, scale = true) => {
    if (!base && !effV) return;
    const b = (base ?? 0) * (scale ? F : 1);
    const v = effV ?? b;
    out.push({ icon: STAT_ICON[key], text: text(v), boosted: effV !== undefined && Math.round(effV) !== Math.round(b) });
  };
  row('dmg', st.dmg, eff?.dmg, (v) => `Poškození ${fmt(v)}`);
  row('crit', st.crit, eff ? eff.crit * 100 : undefined, (v) => `${fmt(v)} % kritického zásahu`);
  row('block', st.block, eff?.block, (v) => `Štít ${fmt(v)}`);
  row('heal', st.heal, eff?.heal, (v) => `Léčení ${fmt(v)}`);
  row('burn', st.burn, eff?.burn, (v) => `Hoření ${fmt(v)} na nepřítele`);
  row('poison', st.poison, eff?.poison, (v) => `Jed ${fmt(v)} na nepřítele`);
  row('bleed', st.bleed, eff?.bleed, (v) => `Krvácení ${fmt(v)} na nepřítele`);
  row('shock', st.shock, eff?.shock, (v) => `Šok ${fmt(v)} na nepřítele`);
  row('multi', st.multi, eff?.multi, (v) => `Opakování ${fmt(v)} (spustí se ${fmt(v + 1)}×)`, false);
  row('lifesteal', st.lifesteal, eff?.lifesteal, () => 'Upíří léčení: vyléčí 50 % způsobeného poškození', false);
  row('charges', st.charges, eff?.charges ?? undefined, (v) => `Náboje: ${fmt(v)} spuštění za boj`, false);
  return out;
}

/** Struktura textu bez čísel – stejná napříč hvězdami = jen se mění čísla */
export const shape = (ls: Line[]) => ls.map((l) => l.text.replace(/\d+(?:,\d+)?/g, '#')).join('|');
