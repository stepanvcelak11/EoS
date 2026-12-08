// Balíčky národů (3/3)
import { T, T4, add, apply, debuff, gain, heal, item, late, on, tick, trig } from './fxkit';
import type { ItemDef } from '../types/game';

// ---------------------------------------------------------------- Čína – šok (jako balíček Bouře)
export const CHINA: ItemDef[] = [
  item({ id: 'cn_rocket', name: 'Ohnivý šíp', art: 'rocket', r: 'C', kind: 'ORDER', price: 20, st: { cd: 3.3, shock: 2 },
    flags: [undefined, undefined, { applyTimes: 2 }, { applyTimes: 4 }], flavor: 'Prskající raketa, která zasáhne nervy.' }),
  item({ id: 'cn_knife', name: 'Bambusový nůž', art: 'bamboo', r: 'C', kind: 'DAGGER', price: 15, st: { dmg: 10, cd: 2.3 },
    fx: T([on('START', add('self', 'dmg', 3, false, 'nat'))], [on('START', add('self', 'dmg', 6, false, 'nat'))], [on('START', [add('self', 'dmg', 9, false, 'nat'), add('self', 'crit', 6, false, 'nat')])], [on('START', [add('self', 'dmg', 15, true, 'nat'), add('self', 'crit', 15, true, 'nat')])]), flavor: 'Čím víc spojenců, tím ostřejší.' }),
  item({ id: 'cn_mace', name: 'Hromový palcát', art: 'fire_lance', r: 'R', kind: 'MACE', price: 30, st: { dmg: 8, cd: 2.8, shock: 1 },
    fx: T([on('EVERY', add('self', 'shockDmg', 2, true), { n: 2 })], [on('EVERY', add('self', 'shockDmg', 4, true), { n: 2 })], [on('FIRE', add('self', 'shockDmg', 4, true))], [on('FIRE', add('self', 'shockDmg', 10, true))]), flavor: 'Každým úderem silnější výboj.' }),
  item({ id: 'cn_crossbow', name: 'Opakovací kuše', art: 'crossbow', r: 'L', kind: 'MUSKET', price: 45, st: { dmg: 25, cd: 2.9, multi: 3 },
    fx: T4([1, 2, 3, 4], (v) => [on('FIRE', tick('shock', v))]), flavor: 'Každý šíp spustí výboj na nepříteli.' }),
  item({ id: 'cn_guard', name: 'Bouřný štít', art: 'shield', r: 'E', kind: 'SHIELD', price: 40, st: { cd: 2.7, block: 35 },
    fx: T([on('FIRE', add('self', 'shockDmg', 2, true))], [on('FIRE', add('self', 'shockDmg', 4, true))], [on('FIRE', add('self', 'shockDmg', 8, true))], [on('START', add('self', 'shockDmg', 20, true)), on('FIRE', add('self', 'shockDmg', 20, true))]), flavor: 'Blesky se odrážejí od jeho povrchu.' }),
  item({ id: 'cn_halberd', name: 'Bouřná halapartna', art: 'lance', r: 'E', kind: 'PIKE', price: 30, st: { dmg: 15, cd: 3.8, shock: 1 },
    fx: T([on('FIRE', add('self', 'shock', 1, true))], [on('FIRE', add('self', 'shock', 2, true))], [on('FIRE', [add('self', 'shock', 3, true), add('self', 'shockDmg', 5, true)])], [on('FIRE', [add('self', 'shock', 4, true), add('self', 'shockDmg', 20, true)])]), flavor: 'Přitahuje blesky jako hromosvod.' }),
  item({ id: 'cn_dragon', name: 'Nebeský drak', art: 'banners', r: 'L', kind: 'PIKE', price: 40, st: { dmg: 50, cd: 3 }, flags: [{ immune: 'shock' }, { immune: 'shock' }, {}, {}],
    fx: T([on('SHOCK_TICK', trig('self', 1))], [on('SHOCK_TICK', trig('self', 2))], [on('SHOCK_TICK', trig('self', 3))], [on('SHOCK_TICK', trig('self', 6))]), flavor: 'Kdykoli udeří šok, zaútočí i drak.' }),
  item({ id: 'cn_wind', name: 'Vítr z Gobi', art: 'feather', r: 'L', kind: 'ORDER', price: 45, st: { dmg: 30, cd: 1.5, multi: 1 },
    fx: T([on('FIRE', add('self', 'dmg', 2))], [on('FIRE', add('self', 'dmg', 4))], [on('FIRE', add('self', 'dmg', 8))], [on('FIRE', add('self', 'dmg', 15, true))]), flavor: 'S každým poryvem silnější.' }),
  item({ id: 'cn_zeus', name: 'Žezlo nebes', art: 'baton', r: 'R', kind: 'STAFF', price: 35, st: { cd: 5, burn: 3, shock: 1 }, tags: ['MYSTIC'],
    flags: [{ burnFast: 25, shockTimes: 2 }, { burnFast: 50, shockTimes: 3 }, { burnFast: 75, shockTimes: 4 }, { burnFast: 150, shockTimes: 8 }], flavor: 'Nebe zrychlí oheň i blesky.' }),
];

// ---------------------------------------------------------------- Mughalská říše – náhodné stavy (jako balíček Arkána)
export const MUGHAL: ItemDef[] = [
  item({ id: 'mg_mace', name: 'Klenotový palcát', art: 'mughal', r: 'C', kind: 'MACE', price: 25, st: { dmg: 10, cd: 3.2, burn: 3, shock: 1 },
    fx: late([on('FIRE', debuff('self', 1, true))], [on('FIRE', debuff('self', 2, true))]), flavor: 'S každým úderem nový drahokam – a nová moc.' }),
  item({ id: 'mg_spike', name: 'Tulvar', art: 'saber', r: 'C', kind: 'PIKE', price: 25, st: { dmg: 18, cd: 2.7 },
    fx: T([on('APPLY', add('self', 'dmg', 2), { st: 'any' })], [on('APPLY', add('self', 'dmg', 4), { st: 'any' })], [on('APPLY', add('self', 'dmg', 8), { st: 'any' })], [on('APPLY', add('self', 'dmg', 8, true), { st: 'any' })]), flavor: 'Sílí, kdykoli nepřítele něco trápí.' }),
  item({ id: 'mg_cleaver', name: 'Sekera radžy', art: 'war_elephant', r: 'R', kind: 'AXE', price: 30, st: { dmg: 10, cd: 3.7, burn: 4, poison: 2, bleed: 1 },
    fx: late([on('FIRE', debuff('self', 2, true))], [on('FIRE', debuff('self', 4, true))]), flavor: 'Hoří, otravuje i řeže.' }),
  item({ id: 'mg_orb', name: 'Koule z Agry', art: 'jewels', r: 'E', kind: 'GRENADE', price: 45, st: { cd: 5.2 },
    fx: T([on('FIRE', debuff('belowNat', 1, true))], [on('FIRE', debuff('belowNat', 2, true))], [on('FIRE', debuff('belowNat', 4, true))], [on('FIRE', [debuff('belowNat', 6, true), trig('belowNat', 1)])]), flavor: 'Obdaruje předmět pod sebou novou mocí.' }),
  item({ id: 'mg_shield', name: 'Runový štít', art: 'shield', r: 'E', kind: 'SHIELD', price: 45, st: { cd: 3.3, burn: 3, poison: 2, shock: 2, block: 20, multi: 1 },
    fx: late([on('FIRE', debuff('self', 1, true))], [on('FIRE', debuff('self', 1, true)), on('FIRE', debuff('self', 1, true))]), flavor: 'Štít, který útočí vším naráz.' }),
  item({ id: 'mg_splitter', name: 'Rozštěpovač duší', art: 'mughal', r: 'L', kind: 'AXE', price: 50, st: { dmg: 25, cd: 2.8, multi: 3 },
    fx: T([on('START', add('self', 'multi', 1, false, 'debuffs'))], [on('START', add('self', 'multi', 2, false, 'debuffs'))], [on('START', [add('self', 'multi', 4, false, 'debuffs'), add('self', 'dmg', 5, false, 'debuffs')])], [on('START', [add('self', 'multi', 4, true, 'debuffs'), add('self', 'dmg', 15, true, 'debuffs')])]), flavor: 'Čím víc stavů nese, tím víc ran.' }),
  item({ id: 'mg_stinger', name: 'Jedový tulvar', art: 'sowar', r: 'L', kind: 'SABRE', price: 45, st: { dmg: 45, cd: 2.5, burn: 2, poison: 2, bleed: 2 },
    fx: T([on('APPLY', add('self', 'dmg', 1, true), { st: 'any' })], [on('APPLY', add('self', 'dmg', 2, true), { st: 'any' })], [on('APPLY', add('self', 'dmg', 4, true), { st: 'any' })], [on('APPLY', [add('self', 'dmg', 5, true), debuff('self', 1, true)], { st: 'any' })]), flavor: 'Trvale sílí s každým stavem.' }),
  item({ id: 'mg_magic', name: 'Divoký kouzelník', art: 'crystal', r: 'E', kind: 'ORDER', price: 35, st: { dmg: 35, cd: 2.9 },
    fx: T4([1, 2, 3, 4], (v) => [on('START', add('right', 'dmg', 10 * v))]), flavor: 'Promění souseda vpravo v něco mocnějšího.' }),
  item({ id: 'mg_curses', name: 'Svitky kleteb', art: 'scroll', r: 'R', kind: 'ORDER', price: 35, st: { dmg: 20, cd: 5 },
    fx: T([on('FIRE', apply('poison', 1, 'debuffs'))], [on('FIRE', apply('poison', 2, 'debuffs'))], [on('FIRE', [apply('poison', 2, 'debuffs'), apply('burn', 2, 'debuffs')])], [on('FIRE', [apply('poison', 4, 'debuffs'), apply('burn', 4, 'debuffs')])]), flavor: 'Za každý druh stavu další kletba.' }),
];

// ---------------------------------------------------------------- Aztékové – upíří léčení (jako balíček Upír)
export const AZTEC: ItemDef[] = [
  item({ id: 'az_obsidian', name: 'Obsidiánový nůž', art: 'macuahuitl', r: 'C', kind: 'DAGGER', price: 15, st: { dmg: 10, cd: 2.9, lifesteal: 1 },
    flags: [undefined, undefined, { lsTimes: 2 }, { lsTimes: 5 }], flavor: 'Krev nepřítele hojí vaše rány.' }),
  item({ id: 'az_skull', name: 'Lebka obětí', art: 'skulls', r: 'C', kind: 'ORDER', price: 20, st: { dmg: 10, cd: 2.9 },
    fx: T([on('EVERY', add('self', 'dmg', 1, true), { n: 2 })], [on('EVERY', add('self', 'dmg', 2, true), { n: 2 })], [on('EVERY', add('kind:ORDER', 'dmg', 2, true), { n: 2 })], [on('FIRE', add('kind:ORDER', 'dmg', 2, true))]), flavor: 'Hrůza, která roste.' }),
  item({ id: 'az_pact', name: 'Krvavá smlouva', art: 'mask', r: 'R', kind: 'ORDER', price: 30, st: { dmg: 15, cd: 3.6, lifesteal: 1 },
    fx: T4([1, 2, 4, 10], (v) => [on('FIRE', add('nat', 'dmg', v, true))]), flavor: 'Celý národ sílí krví.' }),
  item({ id: 'az_macuahuitl', name: 'Makuahuitl', art: 'eagle_warrior', r: 'R', kind: 'SABRE', price: 30, st: { dmg: 25, cd: 3, crit: 15, lifesteal: 1 },
    flags: [{ critLs: 1 }, { critLs: 2 }, { critLs: 3 }, { critLs: 5 }], flavor: 'Kritický zásah saje víc krve.' }),
  item({ id: 'az_temple', name: 'Chrámová pyramida', art: 'sun', r: 'E', kind: 'SHIELD', price: 45, st: { cd: 6, block: 100, charges: 3 },
    fx: T([on('FIRE', gain('az_skull', 1))], [on('FIRE', gain('az_skull', 2))], [on('FIRE', [gain('az_skull', 3), add('kind:ORDER', 'dmg', 2, true)])], [on('FIRE', [gain('az_skull', 4), trig('kind:ORDER', 1), add('kind:ORDER', 'dmg', 5, true)])]), flavor: 'Oběti přivolávají další lebky.' }),
  item({ id: 'az_heart', name: 'Krvavé srdce', art: 'heart', r: 'L', kind: 'TALISMAN', price: 45, st: { dmg: 60, cd: 6, lifesteal: 1 },
    fx: T([on('LIFESTEAL', trig('self', 1), { src: 'others' })], [on('LIFESTEAL', trig('self', 2), { src: 'others' })], [on('LIFESTEAL', trig('self', 3), { src: 'others' })], [on('LIFESTEAL', [trig('self', 4), add('self', 'maxHp', 100, true)], { src: 'others' })]), flavor: 'Bije s každou ukradenou krví.' }),
  item({ id: 'az_claw', name: 'Jaguáří dráp', art: 'eagle_warrior', r: 'L', kind: 'DAGGER', price: 50, st: { dmg: 60, cd: 2.8, lifesteal: 1 },
    fx: T([on('LIFESTEAL', add('self', 'dmg', 2, true), { src: 'self' })], [on('LIFESTEAL', add('self', 'dmg', 4, true), { src: 'self' })], [on('LIFESTEAL', add('self', 'dmg', 8, true), { src: 'self' })], [on('LIFESTEAL', [add('self', 'dmg', 12, true), add('self', 'maxHp', 50, true)], { src: 'self' })]), flavor: 'Čím víc krve, tím ostřejší.' }),
  item({ id: 'az_flower', name: 'Krvavý květ', art: 'grove', r: 'E', kind: 'TOOL', price: 35, st: { cd: 3, bleed: 2 },
    fx: T4([20, 30, 40, 80], (v) => [on('LIFESTEAL', add('self', 'maxHp', v, true))]), flavor: 'Každá ukradená krev trvale posílí hradby.' }),
  item({ id: 'az_mirror', name: 'Kouřové zrcadlo', art: 'mirror_drops', r: 'E', kind: 'SHIELD', price: 40, st: { cd: 2.7, block: 25 },
    fx: T([on('FIRE', trig('kind:ORDER', 1))], [on('FIRE', trig('kind:ORDER', 2))], [on('FIRE', [trig('kind:ORDER', 3), add('kind:ORDER', 'dmg', 2, true)])], [on('FIRE', [trig('kind:ORDER', 4), add('kind:ORDER', 'dmg', 10, true)])]), flavor: 'V zrcadle se probouzejí rozkazy.' }),
];

// ---------------------------------------------------------------- Irokézové – rozkazy, které spouští další, a léčení (jako balíček Víly)
export const IROQUOIS: ItemDef[] = [
  item({ id: 'iq_flutes', name: 'Píšťaly', art: 'feather', r: 'C', kind: 'ORDER', price: 25, st: { dmg: 12, cd: 1.8 },
    fx: late([on('START', add('self', 'multi', 2))], [on('START', add('self', 'multi', 3, true))]), flavor: 'Rychlý tón, který se opakuje.' }),
  item({ id: 'iq_tale', name: 'Pověst', art: 'scroll', r: 'C', kind: 'ORDER', price: 25, st: { cd: 4, heal: 8 }, tags: ['MYSTIC'],
    fx: T([on('ALLY', trig('self', 1), { src: 'kindOthers:ORDER' })], [on('ALLY', trig('self', 1), { src: 'kindOthers:ORDER' }), on('EVERY', add('self', 'heal', 1), { n: 2 })], [on('ALLY', trig('self', 1), { src: 'kindOthers:ORDER' }), on('EVERY', add('self', 'heal', 2), { n: 2 })], [on('ALLY', [trig('self', 1), add('self', 'heal', 2, true)], { src: 'kindOthers:ORDER' })]), flavor: 'Vypráví se pokaždé, když zazní rozkaz.' }),
  item({ id: 'iq_harp', name: 'Želví chřestidlo', art: 'totem', r: 'R', kind: 'TOOL', price: 25, st: { dmg: 8, cd: 2.8, multi: 2 },
    fx: T([on('FIRE', add('nat', 'dmg', 1))], [on('FIRE', add('nat', 'dmg', 2))], [on('FIRE', add('nat', 'dmg', 3))], [on('FIRE', add('nat', 'dmg', 2, true))]), flavor: 'Rytmus, který posílí celý kmen.' }),
  item({ id: 'iq_charm', name: 'Vampum', art: 'jewels', r: 'E', kind: 'TALISMAN', price: 35, st: { cd: 4, heal: 30 },
    fx: T([on('FIRE', trig('rightNat', 1))], [on('FIRE', trig('rightNat', 2))], [on('FIRE', [trig('rightNat', 3), add('rightNat', 'heal', 10, true)])], [on('FIRE', [trig('rightNat', 4), add('rightNat', 'heal', 30, true)])]), flavor: 'Pás smlouvy probudí souseda vpravo.' }),
  item({ id: 'iq_orb', name: 'Duchovní koule', art: 'crystal', r: 'E', kind: 'GRENADE', price: 35, st: { cd: 11, charges: 3 },
    fx: T4([5, 10, 20, 25], (v) => [on('FIRE', add('aboveNat', 'cdPct', v, true))]), flavor: 'Duch zrychlí toho nad sebou.' }),
  item({ id: 'iq_idol', name: 'Totem', art: 'totem', r: 'E', kind: 'TOOL', price: 40, st: { cd: 12, charges: 2 },
    fx: T([on('FIRE', [add('nat', 'dmg', 5, true), add('nat', 'heal', 5, true)])], [on('FIRE', [add('nat', 'dmg', 10, true), add('nat', 'heal', 10, true)])], [on('FIRE', [add('nat', 'dmg', 15, true), add('nat', 'heal', 15, true)])], [on('FIRE', [add('all', 'dmg', 25, true), add('all', 'heal', 25, true)])]), flavor: 'Trvale posílí celý kmen.' }),
  item({ id: 'iq_rod', name: 'Duhová hůl', art: 'baton', r: 'L', kind: 'STAFF', price: 50, st: { dmg: 25, cd: 3.1, heal: 25, multi: 1 },
    fx: T([on('START', add('self', 'multi', 1, true))], [on('START', [add('self', 'multi', 1, true), add('self', 'dmg', 5, true)])], [on('START', [add('self', 'multi', 1, true), add('self', 'dmg', 10, true), add('self', 'heal', 10, true)])], [on('FIRE', [add('self', 'dmg', 5, true), add('self', 'heal', 5, true)])]), flavor: 'Barvy duchů ji trvale posilují.' }),
  item({ id: 'iq_wasps', name: 'Roj sršňů', art: 'arrows', r: 'L', kind: 'ORDER', price: 55, st: { dmg: 60, cd: 2.9, crit: 20 },
    fx: T([on('ALLY', add('self', 'dmg', 2, true), { src: 'kindOthers:ORDER' })], [on('ALLY', add('self', 'dmg', 4, true), { src: 'kindOthers:ORDER' })], [on('ALLY', add('self', 'dmg', 8, true), { src: 'kindOthers:ORDER' })], [on('ALLY', [add('self', 'dmg', 8, true), trig('self', 1)], { src: 'kindOthers:ORDER' })]), flavor: 'Každý rozkaz rozzuří roj.' }),
  item({ id: 'iq_lodge', name: 'Dlouhý dům', art: 'longhouse', r: 'R', kind: 'SHIELD', price: 30, st: { cd: 3.2, block: 20, heal: 10 },
    fx: T4([3, 6, 12, 25], (v, i) => [on('HEALED', add('self', 'block', v, i === 3), { src: 'others' })]), flavor: 'Kde se léčí, tam se i staví.' }),
];
void heal;
