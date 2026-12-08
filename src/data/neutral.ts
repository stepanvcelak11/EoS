// Neutrální předměty (61) – mechaniky podle neutrálních předmětů originálu, vlastní jména a vzhled
import { E, T, T4, add, brk, cdr, cleanse, deal, gain, gold, income, item, late, on, restart, sell, shield, tick, trig } from './fxkit';
import type { ItemDef } from '../types/game';

// ---------------------------------------------------------------- běžné
const COMMON: ItemDef[] = [
  item({ id: 'nt_club', name: 'Kyj', art: 'hammer', r: 'C', kind: 'MACE', price: 15, st: { dmg: 25, cd: 3.2 },
    fx: late([on('FIRE', add('self', 'dmg', 3, true))], [on('FIRE', add('self', 'dmg', 6, true))]), flavor: 'Těžký, ale s každou ranou těžší.' }),
  item({ id: 'nt_hatchet', name: 'Sekáček', art: 'tomahawk', r: 'C', kind: 'AXE', price: 25, st: { dmg: 15, cd: 3.4 },
    fx: T([on('START', add('kind:AXE', 'dmg', 4, true))], [on('START', add('kind:AXE', 'dmg', 8, true))], [on('START', [add('kind:AXE', 'dmg', 16, true), add('kind:AXE', 'crit', 10, true)])], [on('FIRE', [add('kind:AXE', 'dmg', 16, true), add('kind:AXE', 'crit', 10, true)])]), flavor: 'Nabrousí všechny sekery v pevnosti.' }),
  item({ id: 'nt_holy_axe', name: 'Svěcená sekera', art: 'tomahawk', r: 'C', kind: 'AXE', price: 25, st: { dmg: 10, cd: 3, heal: 15 },
    fx: T([on('EVERY', cleanse(5), { n: 3 })], [on('EVERY', cleanse(10), { n: 3 })], [on('EVERY', cleanse(20), { n: 3 })], [on('FIRE', cleanse(20))]), flavor: 'Každý třetí úder smyje neduhy.' }),
  item({ id: 'nt_log', name: 'Kláda', art: 'wood', r: 'C', kind: 'MACE', price: 20, st: { dmg: 25, cd: 3 },
    fx: [E, E, E, [on('FIRE', deal(1000))]], flavor: 'Je to prostě kláda. Hodně velká kláda.' }),
  item({ id: 'nt_rapier', name: 'Kord nováčka', art: 'saber', r: 'C', kind: 'SABRE', price: 15, st: { dmg: 15, cd: 2.6, crit: 30 },
    fx: late([on('FIRE', brk(40))], [on('FIRE', brk(80))]), flavor: 'Hrot najde škvíru v každé hradbě.' }),
  item({ id: 'nt_bow', name: 'Lovecký luk', art: 'longbow', r: 'C', kind: 'MUSKET', price: 15, st: { dmg: 8, cd: 3, multi: 1 },
    fx: late([on('START', add('self', 'dmg', 3, true))], [on('START', [add('self', 'dmg', 10, true), add('self', 'multi', 1, true)])]), flavor: 'Obyčejný luk, který s léty sílí.' }),
  item({ id: 'nt_steel', name: 'Ocelová dýka', art: 'bamboo', r: 'C', kind: 'DAGGER', price: 30, st: { dmg: 25, cd: 3.2, crit: 30 },
    fx: T([on('CRIT', add('self', 'dmg', 1, true))], [on('CRIT', add('self', 'dmg', 2, true))], [on('CRIT', add('self', 'dmg', 4, true))], [on('CRIT', add('all', 'dmg', 5, true))]), flavor: 'Každý přesný zásah ji zostří.' }),
  item({ id: 'nt_spyglass', name: 'Dalekohled', art: 'spyglass', r: 'C', kind: 'TOOL', price: 30, st: { cd: 7 },
    fx: T([on('FIRE', add('adj', 'crit', 5, true))], [on('FIRE', add('adj', 'crit', 10, true))], [on('FIRE', add('adj', 'crit', 20, true))], [on('FIRE', [add('adj', 'crit', 40, true), add('adj', 'dmg', 10, true)])]), flavor: 'Sousedé vidí, kam mířit.' }),
  item({ id: 'nt_buckler', name: 'Pevný štít', art: 'buckler', r: 'C', kind: 'SHIELD', price: 15, st: { cd: 2.8, block: 15 },
    fx: late([on('START', add('self', 'block', 10, true))], [on('START', add('self', 'block', 10, true)), on('FIRE', add('self', 'block', 10, true))]), flavor: 'Prostý, ale spolehlivý.' }),
];

// ---------------------------------------------------------------- vzácné
const RARE: ItemDef[] = [
  item({ id: 'nt_brass', name: 'Mosazný nůž', art: 'coins_sword', r: 'R', kind: 'DAGGER', price: 35, st: { dmg: 12, cd: 3.8 },
    fx: T([on('FIRST', gold(3), { n: 5 })], [on('FIRST', gold(4), { n: 8 })], [on('FIRST', [gold(6), income(1)], { n: 12 })], [on('FIRST', [gold(8), income(2)], { n: 15 })]), flavor: 'Prvních pár ran se vyplatí.' }),
  item({ id: 'nt_nugget', name: 'Zlatý štít', art: 'gold', r: 'R', kind: 'SHIELD', price: 30, st: { cd: 2.5, block: 20 },
    fx: T([on('EVERY', gold(2), { n: 3 })], [on('EVERY', gold(4), { n: 3 })], [on('EVERY', [gold(4), income(1)], { n: 3 })], [on('FIRE', [gold(4), income(1)])]), flavor: 'Každý třetí odražený úder přinese zlato.' }),
  item({ id: 'nt_bulwark', name: 'Val', art: 'wall', r: 'R', kind: 'SHIELD', price: 35, st: { cd: 3.6, block: 20 },
    fx: T([on('FIRE', add('self', 'block', 1, true))], [on('FIRE', add('self', 'block', 2, true))], [on('FIRE', add('self', 'block', 4, true))], [on('FIRE', add('self', 'block', 8, true)), on('START', trig('self', 3))]), flavor: 'Roste s každou obranou.' }),
  item({ id: 'nt_goblet', name: 'Pohár', art: 'trophy', r: 'R', kind: 'TOOL', price: 20, st: { cd: 2.3 },
    fx: T([on('DAY', sell(15))], [on('DAY', sell(30))], [on('DAY', [sell(60), gold(15)])], [on('DAY', [sell(120), gold(30)])]), flavor: 'Každým dnem cennější.' }),
  item({ id: 'nt_hook', name: 'Hák', art: 'anchor', r: 'R', kind: 'DAGGER', price: 35, st: { dmg: 15, cd: 2.9, crit: 30 },
    fx: T([on('CRIT', gold(2))], [on('CRIT', gold(4))], [on('CRIT', gold(6))], [on('CRIT', gain('nt_goblet', 2))]), flavor: 'Přesný zásah vytáhne kořist.' }),
  item({ id: 'nt_hunter', name: 'Kniha lovce', art: 'book', r: 'R', kind: 'ORDER', price: 20, st: { dmg: 25, cd: 2.9 },
    fx: T([on('FIRE', add('self', 'dmg', 1, true))], [on('FIRE', add('self', 'dmg', 2, true))], [on('FIRE', [add('self', 'dmg', 3, true), add('self', 'crit', 5, true)])], [on('FIRE', [add('self', 'dmg', 6, true), add('self', 'crit', 10, true)])]), flavor: 'Každý lov ho něco naučí.' }),
  item({ id: 'nt_lifeguard', name: 'Strážní štít', art: 'shield', r: 'R', kind: 'SHIELD', price: 30, st: { cd: 2.9, block: 25 },
    fx: T4([2, 5, 10, 30], (v) => [on('FIRE', cleanse(v))]), flavor: 'Kryje před ranami i neduhy.' }),
  item({ id: 'nt_mace_study', name: 'Nauka o palcátu', art: 'manual', r: 'R', kind: 'ORDER', price: 30, st: { cd: 4.5, charges: 1 },
    fx: T([on('FIRE', add('below', 'multi', 1))], [on('FIRE', add('below', 'multi', 2))], [on('FIRE', [add('below', 'multi', 4), add('below', 'dmg', 3, true)])], [on('FIRE', [add('kind:MACE', 'multi', 4), add('kind:MACE', 'dmg', 3, true)])]), flavor: 'Palcát pod knihou udeří víckrát.' }),
  item({ id: 'nt_archery', name: 'Moderní lukostřelba', art: 'arrows', r: 'R', kind: 'ORDER', price: 40, st: { cd: 15 },
    fx: T([on('FIRE', add('left', 'multi', 1, true))], [on('FIRE', add('left', 'multi', 2, true))], [on('FIRE', add('kind:MUSKET', 'multi', 3, true))], [on('FIRE', [add('kind:MUSKET', 'multi', 6, true), add('kind:MUSKET', 'dmg', 10, true)])]), flavor: 'Naučí střelce vlevo pálit rychleji.' }),
  item({ id: 'nt_noble_spear', name: 'Šlechtické kopí', art: 'lance', r: 'R', kind: 'PIKE', price: 25, st: { dmg: 50, cd: 3.7 },
    fx: late([on('START', add('self', 'dmg', 50, true))], [on('START', add('self', 'dmg', 50, true)), on('FIRE', add('self', 'dmg', 50, true))]), flavor: 'Rodová zbraň, která sílí s každým bojem.' }),
  item({ id: 'nt_spiked', name: 'Ostnatý palcát', art: 'spikes', r: 'R', kind: 'MACE', price: 30, st: { dmg: 30, cd: 3.1 },
    fx: T([on('START', add('self', 'dmg', 5, true, 'kind:MACE'))], [on('START', add('self', 'dmg', 10, true, 'kind:MACE'))], [on('START', [add('self', 'dmg', 15, true, 'kind:MACE'), add('self', 'crit', 3, true, 'kind:MACE')])], [on('START', [add('self', 'dmg', 20, true, 'kind:MACE'), add('self', 'crit', 6, true, 'kind:MACE')])]), flavor: 'Za každý palcát v pevnosti ostřejší.' }),
  item({ id: 'nt_fencing', name: 'Šermířská příručka', art: 'manual', r: 'R', kind: 'ORDER', price: 30, st: { cd: 6 },
    fx: T([on('FIRE', [add('below', 'dmg', 3, true), add('below', 'crit', 5, true)])], [on('FIRE', [add('below', 'dmg', 6, true), add('below', 'crit', 10, true)])], [on('FIRE', [add('below', 'dmg', 10, true), add('below', 'crit', 15, true)])], [on('FIRE', [add('kind:SABRE', 'dmg', 20, true), add('kind:SABRE', 'crit', 20, true)])]), flavor: 'Šavle pod knihou se učí rychle.' }),
  item({ id: 'nt_blades', name: 'Kniha čepelí', art: 'chronicle', r: 'R', kind: 'ORDER', price: 35, st: { dmg: 15, cd: 2.9, crit: 30 },
    fx: T([on('START', add('self', 'multi', 1, false, 'kind:DAGGER'))], [on('START', add('self', 'multi', 2, false, 'kind:DAGGER'))], [on('START', add('self', 'multi', 4, false, 'kind:DAGGER'))], [on('START', [add('self', 'multi', 4, false, 'kind:DAGGER'), trig('self', 20)])]), flavor: 'Za každou dýku další úder.' }),
  item({ id: 'nt_warbow', name: 'Válečný luk', art: 'longbow', r: 'R', kind: 'MUSKET', price: 30, st: { dmg: 10, cd: 3.5, multi: 2 },
    fx: T([on('START', add('self', 'dmg', 2, true, 'kind:MUSKET'))], [on('START', add('self', 'dmg', 4, true, 'kind:MUSKET'))], [on('START', [add('self', 'dmg', 4, true, 'kind:MUSKET'), add('self', 'crit', 4, true, 'kind:MUSKET')])], [on('START', [add('self', 'dmg', 8, true, 'kind:MUSKET'), add('self', 'crit', 8, true, 'kind:MUSKET'), add('self', 'multi', 1, true, 'kind:MUSKET')])]), flavor: 'Sílí s každým lukem v pevnosti.' }),
];

// ---------------------------------------------------------------- epické
const EPIC: ItemDef[] = [
  item({ id: 'nt_conjure', name: 'Vyvolané kopí', art: 'pike', r: 'E', kind: 'ORDER', price: 45, st: { cd: 7, charges: 2 },
    fx: T4([1, 2, 3, 6], (v) => [on('FIRE', gain('below', v))]), flavor: 'Získá prosté kopie kopí pod sebou.' }),
  item({ id: 'nt_dream', name: 'Lapač snů', art: 'feather', r: 'E', kind: 'TOOL', price: 35, st: { cd: 5.4, charges: 4 },
    fx: T4([5, 10, 15, 90], (v) => [on('FIRE', add('above', 'cdPct', v, true))]), flavor: 'Trvale zrychlí předmět nad sebou.' }),
  item({ id: 'nt_launcher', name: 'Vrhací stroj', art: 'mortar', r: 'E', kind: 'MUSKET', price: 35, st: { dmg: 30, cd: 6.2, multi: 1 },
    fx: T([on('FIRE', trig('one:kindOthers:MUSKET', 1))], [on('FIRE', trig('one:kindOthers:MUSKET', 2))], [on('FIRE', [trig('one:kindOthers:MUSKET', 3), add('kindOthers:MUSKET', 'dmg', 2, true)])], [on('FIRE', [trig('kindOthers:MUSKET', 1), add('kindOthers:MUSKET', 'dmg', 10, true)])]), flavor: 'Spustí jiný luk nebo pušku.' }),
  item({ id: 'nt_midas', name: 'Midasův deník', art: 'chronicle', r: 'E', kind: 'ORDER', price: 35, st: { cd: 4 },
    fx: T4([1, 2, 3, 6], (v, i) => {
      const d = i >= 2 ? [gold(v), income(i - 1)] : [gold(v)];
      return [on('FIRE', d), on('ALLY', d, { src: 'kind:DAGGER' })];
    }), flavor: 'Každá dýka i stránka přinese zlato.' }),
  item({ id: 'nt_mythic', name: 'Bájná hůl', art: 'baton', r: 'E', kind: 'STAFF', price: 45, st: { dmg: 40, cd: 3.3 },
    fx: T([on('FIRE', add('self', 'dmg', 5, true))], [on('FIRE', add('self', 'dmg', 10, true))], [on('FIRE', add('self', 'dmg', 15, true))], [on('FIRE', [add('self', 'dmg', 30, true), add('self', 'crit', 5, true)])]), flavor: 'S každým úderem mocnější.' }),
  item({ id: 'nt_nature', name: 'Volání přírody', art: 'grove', r: 'E', kind: 'STAFF', price: 55, st: { dmg: 2, cd: 4, charges: 1 },
    fx: T([on('FIRE', add('below', 'multi', 1))], [on('FIRE', add('below', 'multi', 2))], [on('FIRE', add('below', 'multi', 3))], [on('FIRE', add('below', 'multi', 4, true))]), flavor: 'Předmět pod ní udeří víckrát.' }),
  item({ id: 'nt_nightquill', name: 'Noční brk', art: 'feather', r: 'E', kind: 'TALISMAN', price: 45, st: { cd: 7 },
    fx: T4([1, 2, 3, 6], (v) => [on('START', restart(v))]), flavor: 'Efekty začátku boje se zopakují.' }),
  item({ id: 'nt_recharge', name: 'Nabíjecí hůl', art: 'charge', r: 'E', kind: 'STAFF', price: 30, st: { cd: 8, charges: 1 },
    fx: T([on('FIRE', add('right', 'charges', 1))], [on('FIRE', add('right', 'charges', 2))], [on('FIRE', add('right', 'charges', 1, true))], [on('START', add('right', 'charges', 99))]), flavor: 'Dobije předmět vpravo.' }),
  item({ id: 'nt_pendant', name: 'Přívěsek času', art: 'watch', r: 'E', kind: 'TALISMAN', price: 30, st: { cd: 2 },
    fx: T([on('FIRE', cdr('below', 1))], [on('FIRE', cdr('below', 2))], [on('FIRE', cdr('below', 4))], [on('FIRE', trig('below', 1))]), flavor: 'Popožene předmět pod sebou.' }),
  item({ id: 'nt_turnring', name: 'Proměnlivý prsten', art: 'jewels', r: 'E', kind: 'RING', price: 30, st: { dmg: 20, cd: 3.4, multi: 1 },
    fx: T([], [on('DAY', add('self', 'dmg', 5, true))], [on('DAY', add('self', 'dmg', 10, true))], [on('DAY', [add('self', 'dmg', 20, true), add('self', 'multi', 2, true)])]), flavor: 'Každým dnem silnější.' }),
  item({ id: 'nt_venom', name: 'Jedová kuše', art: 'crossbow', r: 'E', kind: 'MUSKET', price: 40, st: { dmg: 10, cd: 3.8, poison: 4, multi: 3 },
    fx: late([on('POISON_TICK', add('self', 'poison', 1, true))], [on('POISON_TICK', add('self', 'poison', 3, true))]), flavor: 'Jed ji živí.' }),
  item({ id: 'nt_wardbinder', name: 'Strážní pečeť', art: 'seal', r: 'E', kind: 'TOOL', price: 45, st: { cd: 5.6 },
    fx: T([on('FIRE', trig('adjKind:SHIELD', 1))], [on('FIRE', trig('adjKind:SHIELD', 2))], [on('FIRE', trig('adjKind:SHIELD', 4))], [on('FIRE', trig('kind:SHIELD', 6))]), flavor: 'Spustí sousední štíty.' }),
  item({ id: 'nt_woodcut', name: 'Dřevorubectví', art: 'lumber', r: 'E', kind: 'ORDER', price: 40, st: { cd: 4.5 },
    fx: T([on('FIRE', add('kind:AXE', 'dmg', 3, true, 'kind:AXE'))], [on('FIRE', add('kind:AXE', 'dmg', 6, true, 'kind:AXE'))], [on('FIRE', add('kind:AXE', 'dmg', 12, true, 'kind:AXE'))], [on('FIRE', [add('kind:AXE', 'dmg', 24, true, 'kind:AXE'), add('kind:AXE', 'crit', 5, true, 'kind:AXE')])]), flavor: 'Za každou sekeru silnější všechny sekery.' }),
];

// ---------------------------------------------------------------- legendární
const LEGEND: ItemDef[] = [
  item({ id: 'nt_anvil', name: 'Kovadlina', art: 'anvil', r: 'L', kind: 'TOOL', price: 50, st: { cd: 4.8, block: 40 },
    fx: T([on('EVERY', gain('forged', 1), { n: 20 })], [on('EVERY', gain('forged', 1), { n: 10 })], [on('EVERY', gain('forged', 1), { n: 7 })], [on('FIRE', gain('forged', 1))]), flavor: 'Z dost úderů vznikne kovaná čepel.' }),
  item({ id: 'nt_astral', name: 'Hvězdné kladivo', art: 'hammer', r: 'L', kind: 'MACE', price: 55, st: { dmg: 35, cd: 3.5, multi: 4 },
    fx: T([on('START', add('self', 'cdPct', 18, false, 'kind:MACE'))], [on('START', add('self', 'cdPct', 22, false, 'kind:MACE'))], [on('START', [add('self', 'cdPct', 85), add('self', 'dmg', 3, false, 'kind:MACE')])], [on('START', [add('self', 'dmg', 50), trig('self', 20)])]), flavor: 'Mezi palcáty zrychlí na hranici možností.' }),
  item({ id: 'nt_cutlass', name: 'Pirátská šavle', art: 'jolly', r: 'L', kind: 'SABRE', price: 45, st: { dmg: 25, cd: 2.7 },
    fx: T([on('GOLD', add('self', 'dmg', 2, true, 'amount'))], [on('GOLD', add('self', 'dmg', 4, true, 'amount'))], [on('GOLD', [add('self', 'dmg', 4, true, 'amount'), gold(2)])], [on('GOLD', [add('self', 'dmg', 6, true, 'amount'), gold(4)])]), flavor: 'Každá mince v boji ji trvale zostří.' }),
  item({ id: 'nt_fragment', name: 'Ztracený úlomek', art: 'crystal', r: 'L', kind: 'TOOL', price: 60, st: { cd: 4 },
    fx: T([on('FIRE', [add('above', 'multi', 1), add('self', 'cdPct', -50)])], [on('FIRE', [add('above', 'multi', 1), add('self', 'cdPct', -33)])], [on('FIRE', add('above', 'multi', 1))], [on('FIRE', add('above', 'multi', 1, true))]), flavor: 'Předmět nad ním udeří víckrát.' }),
  item({ id: 'nt_trigem', name: 'Trojkam', art: 'jewels', r: 'L', kind: 'RELIC', price: 50, st: { cd: 5.5 },
    fx: T([on('FIRE', add('all', 'dmg', 5, true))], [on('FIRE', add('all', 'dmg', 10, true))], [on('FIRE', add('all', 'dmg', 20, true))], [on('FIRE', [add('all', 'dmg', 40, true), add('all', 'crit', 15, true)])]), flavor: 'Trvale posílí všechny předměty.' }),
  item({ id: 'nt_warhorn', name: 'Válečný roh', art: 'horn', r: 'L', kind: 'TOOL', price: 55, st: { cd: 10 },
    fx: T([on('FIRE', add('adj', 'dmg', 1, false, 'tCrit'))], [on('FIRE', add('adj', 'dmg', 2, false, 'tCrit'))], [on('FIRE', add('adj', 'dmg', 4, false, 'tCrit'))], [on('FIRE', add('all', 'dmg', 6, false, 'tCrit'))]), flavor: 'Sousedé přidají poškození podle svého kritu.' }),
  item({ id: 'nt_warshield', name: 'Válečnický štít', art: 'armor', r: 'L', kind: 'SHIELD', price: 40, st: { cd: 2.8, block: 100 },
    fx: T([on('GAIN_SHIELD', deal(50))], [on('GAIN_SHIELD', deal(100))], [on('GAIN_SHIELD', [deal(200), shield(50)], { src: 'self' })], [on('GAIN_SHIELD', [deal(400), shield(200)], { src: 'self' })]), flavor: 'Každá obrana je i útokem.' }),
  item({ id: 'nt_cobalt', name: 'Kobaltové kopí', art: 'lance', r: 'L', kind: 'PIKE', price: 50, st: { dmg: 40, cd: 3.2 },
    fx: T4([5, 10, 20, 40], (v) => [on('START', add('self', 'dmg', v, true, 'kind:PIKE'))]), flavor: 'Pohlcuje sílu ostatních kopí.' }),
  item({ id: 'nt_whetstone', name: 'Brousek', art: 'stone', r: 'L', kind: 'TOOL', price: 50, st: { cd: 2.7, block: 50 },
    fx: T([on('EVERY', add('all', 'dmg', 5, true), { n: 6 })], [on('EVERY', add('all', 'dmg', 5, true), { n: 3 })], [on('EVERY', add('all', 'dmg', 5, true), { n: 2 })], [on('FIRE', add('all', 'dmg', 10, true))]), flavor: 'Nabrousí všechny zbraně.' }),
];

// ---------------------------------------------------------------- zvláštní (karty a kuriozity)
const SPECIAL: ItemDef[] = [
  item({ id: 'nt_card_ace', name: 'Pikové eso', art: 'chess', r: 'R', kind: 'RELIC', price: 10, special: 'SPECIAL', st: { dmg: 30, cd: 3 },
    fx: T([on('ALLY', trig('self', 1), { src: 'kindOthers:RELIC' })], [on('ALLY', trig('self', 2), { src: 'kindOthers:RELIC' })], [on('ALLY', trig('self', 3), { src: 'kindOthers:RELIC' })], [on('ALLY', [trig('self', 3), add('self', 'dmg', 1, true)], { src: 'kindOthers:RELIC' })]), flavor: 'Kdykoli zahraje jiná karta, zahraje i eso.' }),
  item({ id: 'nt_card_jack', name: 'Křížový kluk', art: 'chess', r: 'R', kind: 'RELIC', price: 10, special: 'SPECIAL', st: { dmg: 25, cd: 1.8 },
    fx: T([on('FIRE', add('self', 'dmg', 1, true, 'adjKind:RELIC'))], [on('FIRE', add('self', 'dmg', 2, true, 'adjKind:RELIC'))], [on('FIRE', add('self', 'dmg', 4, true, 'adjKind:RELIC'))], [on('FIRE', [add('self', 'dmg', 5, true, 'adjKind:RELIC'), add('self', 'crit', 5, true, 'adjKind:RELIC')])]), flavor: 'Vedle jiné karty sílí.' }),
  item({ id: 'nt_card_queen', name: 'Srdcová dáma', art: 'heart', r: 'R', kind: 'RELIC', price: 10, special: 'SPECIAL', st: { dmg: 2, cd: 2.2, heal: 30 },
    fx: T([on('FIRE', add('self', 'heal', 2, true, 'adjKind:RELIC'))], [on('FIRE', add('self', 'heal', 4, true, 'adjKind:RELIC'))], [on('FIRE', add('self', 'heal', 8, true, 'adjKind:RELIC'))], [on('FIRE', [add('self', 'heal', 8, true, 'adjKind:RELIC'), add('self', 'maxHp', 100, true, 'adjKind:RELIC')])]), flavor: 'Vedle jiné karty léčí víc.' }),
  item({ id: 'nt_card_six', name: 'Křížová šestka', art: 'chess', r: 'R', kind: 'RELIC', price: 10, special: 'SPECIAL', st: { dmg: 45, cd: 2.1 },
    fx: T([on('FIRE', trig('adjKind:RELIC', 1))], [on('FIRE', trig('adjKind:RELIC', 2))], [on('FIRE', trig('adjKind:RELIC', 3))], [on('FIRE', [trig('kindOthers:RELIC', 3), add('kindOthers:RELIC', 'dmg', 2, true)])]), flavor: 'Spustí sousední karty.' }),
  item({ id: 'nt_card_two', name: 'Kárová dvojka', art: 'chess', r: 'R', kind: 'RELIC', price: 10, special: 'SPECIAL', st: { dmg: 5, cd: 1.6, block: 30 },
    fx: T([on('FIRE', add('self', 'block', 1, false, 'kind:RELIC'))], [on('FIRE', add('self', 'block', 2, false, 'kind:RELIC'))], [on('FIRE', add('self', 'block', 4, false, 'kind:RELIC'))], [on('FIRE', add('self', 'block', 2, true, 'kind:RELIC'))]), flavor: 'Za každou kartu silnější štít.' }),
  item({ id: 'nt_deck', name: 'Začarovaný balíček', art: 'chess', r: 'E', kind: 'STAFF', price: 45, special: 'SPECIAL', st: { cd: 4, charges: 6 },
    fx: T([on('FIRE', [gain('card', 1), add('kind:RELIC', 'dmg', 3, true)])], [on('FIRE', [gain('card', 2), add('kind:RELIC', 'dmg', 6, true)])], [on('FIRE', [gain('card', 3), add('kind:RELIC', 'dmg', 12, true)])], [on('FIRE', [gain('card', 4), add('kind:RELIC', 'dmg', 25, true)])]), flavor: 'Rozdá nové karty a posílí stávající.' }),
  item({ id: 'nt_banana', name: 'Banán', art: 'food', r: 'C', kind: 'CANNON', price: 10, special: 'SPECIAL', st: { dmg: 5, cd: 2.8, heal: 70 }, flavor: 'Prostě banán. Výživný.' }),
  item({ id: 'nt_pan', name: 'Pánev', art: 'cauldron', r: 'C', kind: 'CANNON', price: 20, special: 'SPECIAL', st: { dmg: 40, cd: 3 },
    fx: T4([4, 8, 16, 32], (v) => [on('FIRE', add('self', 'dmg', v, true, 'adjC'))]), flavor: 'Sílí vedle obyčejných předmětů.' }),
  item({ id: 'nt_goo', name: 'Slizák', art: 'mirror_drops', r: 'R', kind: 'SHIELD', price: 20, special: 'SPECIAL', st: { cd: 2.5, block: 20 },
    fx: T([on('ALLY', trig('self', 1), { src: 'left' })], [on('ALLY', trig('self', 2), { src: 'left' })], [on('ALLY', trig('self', 3), { src: 'left' })], [on('ALLY', [trig('self', 4), add('self', 'block', 2, true)], { src: 'left' })]), flavor: 'Opakuje vše, co udělá soused vlevo.' }),
  item({ id: 'nt_mimic', name: 'Napodobovací hůl', art: 'mirror_drops', r: 'E', kind: 'STAFF', price: 40, special: 'SPECIAL', st: { cd: 11 },
    fx: T4([1, 2, 3, 4], (v) => [on('FIRE', gain('above', v))]), flavor: 'Získá prosté kopie předmětu nad sebou.' }),
  item({ id: 'nt_piggy', name: 'Prasátko', art: 'strongbox', r: 'C', kind: 'TOOL', price: 20, special: 'SPECIAL', st: { dmg: 1, cd: 3.2 },
    fx: T4([3, 6, 12, 24], (v) => [on('FIRE', sell(v))]), flavor: 'Každým úderem cennější při prodeji.' }),
  item({ id: 'nt_toxins', name: 'Toxiny', art: 'poison', r: 'E', kind: 'ORDER', price: 40, special: 'SPECIAL', st: { cd: 1.6 },
    fx: T4([1, 2, 3, 4], (v) => [on('FIRE', tick('poison', v))]), flavor: 'Spustí jed na nepříteli.' }),
  item({ id: 'nt_treasure', name: 'Truhla s pokladem', art: 'chest', r: 'L', kind: 'TOOL', price: 55, special: 'SPECIAL', st: { cd: 7 },
    fx: T([on('SELL', gain('nt_goblet', 2))], [on('SELL', gain('nt_goblet', 4))], [on('SELL', gain('nt_goblet', 8))], [on('SELL', [gain('nt_goblet', 8), gold(40), income(40)])]), flavor: 'Po prodeji z ní vypadnou poháry.' }),
  item({ id: 'nt_clover', name: 'Čtyřlístek', art: 'clover', r: 'R', kind: 'TOOL', price: 25, special: 'SPECIAL', st: { cd: 15, charges: 1 },
    fx: T4([1, 2, 4, 8], (v) => [on('FIRE', gain('reroll', v))]), flavor: 'Přinese štěstí v obchodě.' }),
  item({ id: 'nt_silver_ring', name: 'Stříbrný prsten', art: 'jewels', r: 'E', kind: 'RING', price: 30, special: 'SPECIAL', st: { cd: 2.9 },
    fx: T4([1, 2, 3, 4], (v) => [on('FIRST', gain('reroll', v))]), flavor: 'Obchodník vám ochotně přehodí zboží.' }),
];

// ---------------------------------------------------------------- kované
const FORGED: ItemDef[] = [
  item({ id: 'nt_forged_cuts', name: 'Tisíc řezů', art: 'forged_rose', r: 'L', kind: 'SABRE', price: 40, special: 'FORGED', st: { dmg: 35, cd: 1.4, crit: 50 },
    fx: T([on('ALLY', trig('self', 1), { src: 'kindOthers:SABRE' })], [on('ALLY', trig('self', 2), { src: 'kindOthers:SABRE' })], [on('ALLY', trig('self', 4), { src: 'kindOthers:SABRE' })], [on('START', [add('self', 'dmg', 10, true), trig('self', 20)])]), flavor: 'Kdykoli sekne jiná šavle, sekne i tato.' }),
];

export const NEUTRAL_ITEMS: ItemDef[] = [...COMMON, ...RARE, ...EPIC, ...LEGEND, ...SPECIAL, ...FORGED];
/** kované čepele, které může dát Kovadlina */
export const FORGED_IDS = ['nt_forged_cuts', 'br_forged', 'es_forged', 'ot_forged', 'pr_forged'];
export const CARD_IDS = ['nt_card_ace', 'nt_card_jack', 'nt_card_queen', 'nt_card_six', 'nt_card_two'];
