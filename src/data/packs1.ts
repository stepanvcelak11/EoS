// Balíčky národů (1/3): každý národ = jedna mechanika jako balíček originálu; předměty jsou vlastní
import { E, T, T4, add, cdr, cleanse, deal, gold, income, item, late, level, on, potion, sell, tick, trig, xp } from './fxkit';
import type { ItemDef } from '../types/game';

// ---------------------------------------------------------------- Británie – opakování (jako balíček Měsíc)
export const BRITAIN: ItemDef[] = [
  item({ id: 'br_redcoat', name: 'Červenokabátník', art: 'musket', r: 'C', kind: 'MUSKET', price: 20, st: { dmg: 10, cd: 2.7, multi: 1 },
    fx: late([on('FIRE', deal(10))], [on('FIRE', deal(30))]), flavor: 'Dvě rány tam, kde jiní stihnou jednu.' }),
  item({ id: 'br_ensign', name: 'Praporčík', art: 'flag', r: 'C', kind: 'DAGGER', price: 30, st: { dmg: 15, cd: 2.4 },
    fx: T([on('OBTAIN', xp(16))], [on('OBTAIN', xp(24))], [on('OBTAIN', xp(32))], [on('OBTAIN', level(1)), on('FIRE', add('self', 'dmg', 2, true, 'level'))]), flavor: 'Mladý, ale učí se rychle.' }),
  item({ id: 'br_volley', name: 'Salvová linie', art: 'volley', r: 'R', kind: 'MUSKET', price: 25, st: { dmg: 8, cd: 3.4, multi: 3 },
    fx: late([on('FIRE', add('self', 'dmg', 1))], [on('FIRE', add('self', 'dmg', 2, true))]), flavor: 'Celá řada pálí naráz.' }),
  item({ id: 'br_drillbook', name: 'Polní řád', art: 'manual', r: 'R', kind: 'ORDER', price: 35, st: { dmg: 18, cd: 3.3 },
    fx: T4([1, 2, 4, 4], (v, i) => [on('LEVEL', i < 3 ? add('self', 'multi', v, true) : [add('self', 'multi', v, true), add('self', 'dmg', 25, true)])]), flavor: 'S každou povýšenou hodností víc výstřelů.' }),
  item({ id: 'br_drum', name: 'Pochodový buben', art: 'drum', r: 'E', kind: 'TOOL', price: 45, st: { cd: 6.6, multi: 1 },
    fx: T4([2, 4, 6, 6], (v, i) => [on('FIRE', i < 3 ? add('natOthers', 'dmg', v, true) : [add('natOthers', 'dmg', v, true), add('natOthers', 'crit', 3, true)])]), flavor: 'Rytmus, který zocelí celý pluk.' }),
  item({ id: 'br_sword', name: 'Důstojnický kord', art: 'saber', r: 'E', kind: 'SABRE', price: 40, st: { dmg: 35, cd: 5, multi: 1 },
    fx: T([on('START', add('self', 'cdPct', 4, true, 'nat'))], [on('START', add('self', 'cdPct', 8, true, 'nat'))], [on('START', add('self', 'dmg', 5, true, 'nat'))], [on('START', add('self', 'dmg', 10, true, 'nat'))]), flavor: 'Čím víc Britů kolem, tím rychlejší povely.' }),
  item({ id: 'br_guard', name: 'Gardista', art: 'bearskin', r: 'E', kind: 'MACE', price: 30, st: { dmg: 10, cd: 2.8, multi: 4 },
    fx: late([on('START', add('self', 'dmg', 2, true, 'nat'))], [on('START', add('self', 'dmg', 4, true, 'nat'))]), flavor: 'Medvědí čepice a čtyři rány za sebou.' }),
  item({ id: 'br_colonel', name: 'Plukovník', art: 'tricorn', r: 'L', kind: 'STAFF', price: 60, st: { dmg: 20, cd: 4.2, multi: 2 },
    fx: T4([1, 2, 4, 4], (v, i) => [on('START', add('nat', 'multi', v, i === 3))]), flavor: 'Celý pluk střílí o salvu víc.' }),
  item({ id: 'br_rifles', name: 'Puškaři', art: 'scope', r: 'L', kind: 'MUSKET', price: 50, st: { dmg: 40, cd: 6, crit: 20, multi: 2 },
    fx: T([on('CRIT', add('self', 'multi', 1))], [on('CRIT', add('self', 'multi', 2))], [on('CRIT', add('self', 'multi', 2, true))], [on('CRIT', add('self', 'multi', 3, true))]), flavor: 'Každý přesný zásah přidá další ránu.' }),
  item({ id: 'br_forged', name: 'Wellingtonova čepel', art: 'forged_cuts', r: 'L', kind: 'SABRE', price: 40, special: 'FORGED', st: { dmg: 180, cd: 3.2 },
    fx: T4([1, 2, 4, 4], (v, i) => [on('START', add('kind:SABRE', 'multi', v, i === 3))]), flavor: 'Kovaná čepel, se kterou šavle tančí.' }),
];

// ---------------------------------------------------------------- Nizozemí – lektvary a zboží (jako balíček Čarodějnice)
export const NETHERLANDS: ItemDef[] = [
  item({ id: 'nl_skipper', name: 'Kupecký lodník', art: 'fluyt', r: 'C', kind: 'STAFF', price: 35, st: { dmg: 12, cd: 3.6, crit: 25 },
    fx: T([on('CRIT', potion(1))], [on('CRIT', potion(2))], [on('CRIT', potion(3))], [on('CRIT', potion(4))]), flavor: 'Z každé plavby přiveze lahvičku.' }),
  item({ id: 'nl_dyke', name: 'Hrázní stráž', art: 'polder', r: 'C', kind: 'SHIELD', price: 20, st: { cd: 3.1, block: 20 },
    fx: T([on('POTION', add('self', 'block', 1, true))], [on('POTION', add('self', 'block', 2, true))], [on('POTION', [add('self', 'block', 3, true), add('self', 'heal', 1, true)])], [on('POTION', [add('self', 'block', 10, true), add('self', 'heal', 10, true)])]), flavor: 'Každý vypitý lektvar zpevní hráz.' }),
  item({ id: 'nl_broker', name: 'Makléř', art: 'exchange', r: 'R', kind: 'STAFF', price: 30, st: { dmg: 15, cd: 3.5 },
    fx: T4([5, 10, 20, 50], (v) => [on('POTION_ON', add('self', 'dmg', v, true))]), flavor: 'Investice, která se vrátí v ranách.' }),
  item({ id: 'nl_spice', name: 'Sklad koření', art: 'crates', r: 'R', kind: 'ORDER', price: 35, st: { cd: 5.2, charges: 3 },
    fx: T4([1, 2, 3, 4], (v) => [on('FIRE', potion(v))]), flavor: 'Zboží z Indií – každá bedna je lektvar.' }),
  item({ id: 'nl_tulip', name: 'Tulipánová horečka', art: 'clover', r: 'R', kind: 'TOOL', price: 30, st: { cd: 4 },
    fx: T4([2, 4, 6, 10], (v) => [on('POTION', gold(v))]), flavor: 'Každý obchod se cibulkami vydělá.' }),
  item({ id: 'nl_lantern', name: 'Přístavní lucerna', art: 'bell', r: 'E', kind: 'TOOL', price: 40, st: { cd: 3.1, burn: 1 },
    fx: T4([2, 4, 8, 20], (v, i) => [on('POTION', add('natOthers', 'dmg', v, i === 3))]), flavor: 'Lektvary rozsvítí celou flotilu.' }),
  item({ id: 'nl_satchel', name: 'Kupecká brašna', art: 'strongbox', r: 'E', kind: 'TOOL', price: 25, st: { cd: 7 },
    fx: T4([1, 2, 3, 10], (v) => [on('DAY', potion(v))]), flavor: 'Funguje i z inventáře: každé ráno nové zboží.' }),
  item({ id: 'nl_still', name: 'Palírna jenevru', art: 'cauldron', r: 'L', kind: 'TOOL', price: 50, st: { cd: 3.5, poison: 5 },
    fx: T([on('EVERY', potion(1), { n: 3 })], [on('EVERY', potion(2), { n: 3 })], [on('EVERY', potion(3), { n: 3 })], [on('FIRE', potion(1))]), flavor: 'Kotel nikdy nevychladne.' }),
  item({ id: 'nl_governor', name: 'Guvernérská hůl', art: 'baton', r: 'L', kind: 'STAFF', price: 50, st: { dmg: 20, cd: 4 },
    fx: T([on('POTION_ON', add('self', 'multi', 1, true))], [on('POTION_ON', add('self', 'multi', 2, true))], [on('POTION_ON', add('self', 'multi', 4, true))], [on('POTION_ON', [add('self', 'multi', 4, true), add('self', 'dmg', 15, true)])]), flavor: 'Každý lektvar na ni přidá další výstřel.' }),
];

// ---------------------------------------------------------------- Španělsko – kritické zásahy a zlato (jako balíček Drak)
export const SPAIN: ItemDef[] = [
  item({ id: 'es_rodelero', name: 'Rodelero', art: 'buckler', r: 'C', kind: 'PIKE', price: 20, st: { dmg: 12, cd: 2.7, crit: 15 },
    fx: T([on('CRIT', add('one:rightNat', 'crit', 15, true))], [on('CRIT', add('one:rightNat', 'crit', 30, true))], [on('CRIT', add('one:rightNat', 'crit', 45, true))], [on('CRIT', add('one:rightNat', 'crit', 45, true))]), flavor: 'Svou odvahu předá sousedovi.' }),
  item({ id: 'es_arquebus', name: 'Arkebuza', art: 'longgun', r: 'C', kind: 'MUSKET', price: 30, st: { dmg: 10, cd: 3.8, crit: 25 },
    fx: T([on('START', add('self', 'multi', 1, false, 'crit50'))], [on('START', add('self', 'multi', 2, false, 'crit50'))], [on('START', [add('self', 'multi', 2, false, 'crit50'), add('self', 'dmg', 2, false, 'crit50')])], [on('START', [add('self', 'multi', 3, true, 'crit50'), add('self', 'dmg', 2, true, 'crit50')])]), flavor: 'Čím jistější ruka, tím víc ran.' }),
  item({ id: 'es_dagger', name: 'Toledská dýka', art: 'swords', r: 'R', kind: 'DAGGER', price: 35, st: { dmg: 15, cd: 3.3, crit: 10 },
    fx: T4([1, 2, 3, 5], (v) => [on('FIRE', deal(v, 'critPct'))]), flavor: 'Ocel, která najde mezeru v brnění.' }),
  item({ id: 'es_captain', name: 'Kapitán tercia', art: 'tercio', r: 'R', kind: 'DAGGER', price: 30, st: { dmg: 5, cd: 3 },
    fx: T([on('START', add('all', 'crit', 10, true))], [on('START', add('all', 'crit', 20, true))], [on('START', add('all', 'crit', 40, true))], [on('START', [add('all', 'crit', 100, true), add('all', 'dmg', 5, true)])]), flavor: 'Celý čtverec míří přesněji.' }),
  item({ id: 'es_musketeers', name: 'Mušketýři', art: 'musket', r: 'R', kind: 'MUSKET', price: 30, st: { dmg: 8, cd: 3.4, crit: 25, multi: 2 },
    fx: T([on('ANY_CRIT', add('self', 'dmg', 1))], [on('ANY_CRIT', add('self', 'dmg', 2))], [on('ANY_CRIT', add('self', 'dmg', 4))], [on('ANY_CRIT', add('self', 'dmg', 6, true))]), flavor: 'Každý zásah povzbudí celou řadu.' }),
  item({ id: 'es_galleon', name: 'Stříbrná flotila', art: 'galleon', r: 'E', kind: 'TOOL', price: 35, st: { cd: 5.1, crit: 25 }, tags: ['NAVAL', 'TRADE'],
    fx: T([on('FIRE', [gold(2), sell(2)])], [on('FIRE', [gold(4), sell(4)])], [on('FIRE', [gold(8), sell(8)])], [on('FIRE', [gold(16), sell(16), income(2)])]), flavor: 'Zlato z Nového světa – a občas dvojnásob.' }),
  item({ id: 'es_mission', name: 'Misie', art: 'bell', r: 'E', kind: 'GRENADE', price: 35, st: { cd: 3.9, crit: 25, heal: 50 },
    fx: T4([50, 100, 200, 400], (v) => [on('FIRE', add('self', 'maxHp', v, true))]), flavor: 'Každá modlitba posílí hradby.' }),
  item({ id: 'es_conquistador', name: 'Conquistador', art: 'conquistador', r: 'L', kind: 'SABRE', price: 55, st: { dmg: 100, cd: 3.6, crit: 15 },
    fx: T([on('FIRE', add('self', 'dmg', 1, true, 'nat'))], [on('FIRE', add('self', 'dmg', 2, true, 'nat'))], [on('FIRE', add('self', 'dmg', 3, true, 'nat'))], [on('START', add('self', 'dmg', 4, true, 'nat')), on('FIRE', add('self', 'dmg', 4, true, 'nat'))]), flavor: 'Každá výprava mu přidá slávy.' }),
  item({ id: 'es_armada', name: 'Armada', art: 'man_o_war', r: 'L', kind: 'MUSKET', price: 50, st: { dmg: 70, cd: 5.2, crit: 30, charges: 3 }, tags: ['NAVAL'],
    fx: T([on('FIRE', trig('kindOthers:MUSKET', 1))], [on('FIRE', trig('kindOthers:MUSKET', 2))], [on('FIRE', trig('kindOthers:MUSKET', 3))], [on('FIRE', [trig('kindOthers:MUSKET', 4), add('kindOthers:MUSKET', 'dmg', 4, true)])]), flavor: 'Když pálí vlajková loď, pálí všichni.' }),
  item({ id: 'es_forged', name: 'Zlatý halapartník', art: 'forged_star', r: 'L', kind: 'SABRE', price: 40, special: 'FORGED', st: { dmg: 50, cd: 1.8, crit: 50, burn: 10, poison: 7, bleed: 3, heal: 25, multi: 1 },
    fx: late([on('START', trig('self', 1))], [on('START', trig('self', 2))]), flavor: 'Kovaný pro krále, umí všechno.' }),
];

// ---------------------------------------------------------------- Habsburkové – léčení a očista (jako balíček Svatí)
export const HABSBURG: ItemDef[] = [
  item({ id: 'hb_chaplain', name: 'Polní kaplan', art: 'chaplain', r: 'C', kind: 'ORDER', price: 25, st: { cd: 3, heal: 10 },
    fx: T([on('FIRE', add('self', 'heal', 3))], [on('FIRE', add('self', 'heal', 6))], [on('FIRE', add('self', 'heal', 12))], [on('FIRE', add('self', 'heal', 12, true))]), flavor: 'Modlitba sílí s každým slovem.' }),
  item({ id: 'hb_hammer', name: 'Palcát hraničáře', art: 'grenzer', r: 'C', kind: 'MACE', price: 25, st: { dmg: 8, cd: 2.6, heal: 20 },
    fx: T([on('FIRE', cleanse(5))], [on('FIRE', cleanse(10))], [on('FIRE', cleanse(15))], [on('FIRE', [cleanse(20), add('self', 'heal', 5, true)])]), flavor: 'Úder, který vyžene i jed z ran.' }),
  item({ id: 'hb_surgeon', name: 'Ranhojič', art: 'hospital', r: 'R', kind: 'MACE', price: 40, st: { dmg: 15, cd: 2.9 },
    fx: T([on('HEALED', trig('self', 1), { src: 'others' })], [on('HEALED', trig('self', 2), { src: 'others' })], [on('HEALED', [add('self', 'heal', 2), trig('self', 3)], { src: 'others' })], [on('HEALED', [add('self', 'heal', 3, true), trig('self', 4)], { src: 'others' })]), flavor: 'Kdo léčí, ten i bojuje.' }),
  item({ id: 'hb_lancet', name: 'Lazaretní kord', art: 'saber', r: 'R', kind: 'SABRE', price: 30, st: { dmg: 10, cd: 3.3, heal: 50 },
    fx: late([on('FIRE', add('self', 'maxHp', 200))], [on('FIRE', add('self', 'maxHp', 400))]), flavor: 'Rána i obvaz v jednom.' }),
  item({ id: 'hb_cross', name: 'Řádový kříž', art: 'laurel', r: 'E', kind: 'TOOL', price: 40, st: { cd: 3.8, heal: 40 },
    fx: T([on('FIRE', trig('leftNat', 1))], [on('FIRE', trig('leftNat', 2))], [on('FIRE', trig('leftNat', 3))], [on('FIRE', [trig('leftNat', 4), add('leftNat', 'heal', 50, true)])]), flavor: 'Požehná i sousedovi po levici.' }),
  item({ id: 'hb_sun', name: 'Zlaté slunce', art: 'sun', r: 'E', kind: 'AXE', price: 40, st: { dmg: 15, cd: 2.9, heal: 10, multi: 2 },
    fx: late([on('START', [add('self', 'multi', 1, true), add('self', 'heal', 10, true)])], [on('START', [add('self', 'multi', 2, true), add('self', 'heal', 20, true)])]), flavor: 'Svítí na spravedlivé i na nepřátele.' }),
  item({ id: 'hb_wall', name: 'Hradba Vídně', art: 'ironwall', r: 'L', kind: 'SHIELD', price: 50, st: { cd: 2.8, block: 30, heal: 20 },
    fx: T4([20, 40, 60, 80], (v) => [on('FIRE', cleanse(v, true))]), flavor: 'Za ní se zahojí každá rána.' }),
  item({ id: 'hb_eagle', name: 'Dvouhlavý orel', art: 'crown', r: 'L', kind: 'MACE', price: 50, st: { dmg: 25, cd: 4.2, heal: 50 },
    fx: T([on('HEALED', [add('self', 'dmg', 1, true), add('self', 'heal', 2, true)])], [on('HEALED', [add('self', 'dmg', 2, true), add('self', 'heal', 4, true)])], [on('HEALED', [add('self', 'dmg', 4, true), add('self', 'heal', 8, true)])], [on('HEALED', [add('self', 'dmg', 4, true), add('self', 'heal', 8, true), trig('self', 1)], { src: 'others' })]), flavor: 'Každé uzdravení mu dodá sílu.' }),
  item({ id: 'hb_hymn', name: 'Chorál', art: 'bell', r: 'C', kind: 'ORDER', price: 25, st: { cd: 4, heal: 8 }, tags: ['MYSTIC'],
    fx: T([on('ALLY', trig('self', 1), { src: 'kind:ORDER' })], [on('ALLY', trig('self', 1), { src: 'kind:ORDER' }), on('EVERY', add('self', 'heal', 1), { n: 2 })], [on('ALLY', trig('self', 1), { src: 'kind:ORDER' }), on('EVERY', add('self', 'heal', 2), { n: 2 })], [on('ALLY', [trig('self', 1), add('self', 'heal', 2, true)], { src: 'kind:ORDER' })]), flavor: 'Když zní jeden rozkaz, zpívá i chorál.' }),
];

// ---------------------------------------------------------------- Francie – jed (jako balíček Elfové)
export const FRANCE: ItemDef[] = [
  item({ id: 'fr_trapper', name: 'Lovec kožešin', art: 'canoe', r: 'C', kind: 'SHIELD', price: 30, st: { cd: 3.4, block: 15, poison: 2 },
    fx: late([on('DAY', add('self', 'poison', 8, true))], [on('DAY', add('self', 'poison', 20, true))]), flavor: 'Funguje i z inventáře: každé ráno víc jedu na pastech.' }),
  item({ id: 'fr_herbs', name: 'Bylinkářka', art: 'herbs', r: 'C', kind: 'STAFF', price: 35, st: { cd: 4.1, poison: 2 },
    fx: T([on('FIRST', add('self', 'poison', 1, true), { n: 2 })], [on('FIRST', add('self', 'poison', 2, true), { n: 2 })], [on('FIRST', add('self', 'poison', 4, true), { n: 2 })], [on('FIRE', [add('self', 'poison', 5, true), tick('poison', 1)])]), flavor: 'Lesní byliny – lék i jed.' }),
  item({ id: 'fr_voltigeur', name: 'Voltižér', art: 'voltigeur', r: 'C', kind: 'PIKE', price: 15, st: { dmg: 15, cd: 2.3 },
    fx: late([on('START', add('self', 'dmg', 12, true))], [on('START', add('self', 'dmg', 12, true)), on('FIRE', add('self', 'dmg', 12, true))]), flavor: 'Lehký pěšák, který se zlepšuje každým dnem.' }),
  item({ id: 'fr_bayonet', name: 'Otrávený bodák', art: 'pitchfork', r: 'R', kind: 'DAGGER', price: 35, st: { dmg: 8, cd: 2.9, poison: 3 },
    flags: [undefined, undefined, { applyTimes: 2 }, { applyTimes: 4 }], flavor: 'Jed na hrotu se vstřebá dvakrát.' }),
  item({ id: 'fr_manual', name: 'Lesní příručka', art: 'book', r: 'R', kind: 'ORDER', price: 30, st: { cd: 5.5 },
    fx: T([on('FIRE', add('rightNat', 'dmg', 3, true))], [on('FIRE', add('rightNat', 'dmg', 6, true))], [on('FIRE', add('rightNat', 'dmg', 12, true))], [on('FIRE', add('nat', 'dmg', 12, true))]), flavor: 'Co se naučí jeden, umí brzy i soused.' }),
  item({ id: 'fr_lily', name: 'Liliová pečeť', art: 'seal', r: 'R', kind: 'TALISMAN', price: 25, st: { cd: 2.9 }, special: 'SPECIAL',
    fx: T([on('FIRE', add('has:poison', 'poison', 1, true))], [on('FIRE', add('has:poison', 'poison', 2, true))], [on('FIRE', add('has:poison', 'poison', 4, true))], [on('FIRE', add('all', 'poison', 8, true))]), flavor: 'Králova pečeť na každé lahvičce jedu.' }),
  item({ id: 'fr_courier', name: 'Lesní kurýr', art: 'feather', r: 'E', kind: 'GRENADE', price: 50, st: { cd: 13 }, flags: [{ immune: 'multi' }, { immune: 'multi' }, { immune: 'multi' }, { immune: 'multi' }],
    fx: T([on('FIRE', add('aboveNat', 'multi', 1, true))], [on('FIRE', add('aboveNat', 'multi', 2, true))], [on('FIRE', add('aboveNat', 'multi', 4, true))], [on('FIRE', [add('aboveNat', 'multi', 5, true), trig('aboveNat', 1)])]), flavor: 'Rozkaz pro toho nad ním: střílej víc.' }),
  item({ id: 'fr_longrifle', name: 'Dlouhá puška', art: 'rifle', r: 'E', kind: 'MUSKET', price: 40, st: { dmg: 30, cd: 3, crit: 20 },
    fx: T([on('START', add('self', 'multi', 1, false, 'natOthers'))], [on('START', add('self', 'multi', 2, false, 'natOthers'))], [on('START', add('self', 'multi', 4, false, 'natOthers'))], [on('START', add('self', 'multi', 9))]), flavor: 'Každý spojenec ukáže další cíl.' }),
  item({ id: 'fr_storm', name: 'Šípová smršť', art: 'arrows', r: 'L', kind: 'ORDER', price: 55, st: { dmg: 40, cd: 10, multi: 9 },
    fx: T([on('ALLY', cdr('self', 1), { src: 'natOthers' })], [on('ALLY', cdr('self', 2), { src: 'natOthers' })], [on('ALLY', [trig('self', 1), add('self', 'dmg', 1)], { src: 'natOthers' })], [on('ALLY', [trig('self', 1), add('self', 'dmg', 1, true)], { src: 'natOthers' })]), flavor: 'Každý francouzský výstřel ji přiblíží.' }),
  item({ id: 'fr_ring', name: 'Prsten markýzy', art: 'jewels', r: 'L', kind: 'RING', price: 45, st: { cd: 4.8, poison: 5 },
    fx: T([on('FIRE', add('self', 'poison', 1, true, 'has:poison'))], [on('FIRE', add('self', 'poison', 2, true, 'has:poison'))], [on('FIRE', add('self', 'poison', 16, true))], [on('FIRE', add('self', 'poison', 20, true))]), flags: [undefined, undefined, undefined, { applyTimes: 2 }], flavor: 'Jed ve víčku prstenu – na večírek i do bitvy.' }),
];
void E;
