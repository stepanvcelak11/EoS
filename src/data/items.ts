// Předměty: 14 národních balíčků + neutrální předměty (mechaniky podle originálu, vlastní obsah)
import type { ItemDef, PotionDef, PotionGroup, PotionKind, Rarity, SlotType, Tag } from '../types/game';
import { BRITAIN, FRANCE, HABSBURG, NETHERLANDS, SPAIN } from './packs1';
import { JAPAN, OTTOMAN, PRUSSIA, RUSSIA, SWEDEN } from './packs2';
import { AZTEC, CHINA, IROQUOIS, MUGHAL } from './packs3';
import { NEUTRAL_ITEMS } from './neutral';

/** výchozí cena podle vzácnosti (zlato v měřítku originálu) */
export const RARITY_COST: Record<Rarity, number> = { BRONZE: 20, SILVER: 30, GOLD: 40, DIAMOND: 50 };
export const RARITY_LABEL: Record<Rarity, string> = { BRONZE: 'Běžný', SILVER: 'Vzácný', GOLD: 'Epický', DIAMOND: 'Legendární' };
export const RARITY_COLOR: Record<Rarity, string> = { BRONZE: '#b8713a', SILVER: '#a9b4c2', GOLD: '#f2b632', DIAMOND: '#5fd4f0' };
export const RARITY_DARK: Record<Rarity, string> = { BRONZE: '#6e3f1c', SILVER: '#5b6573', GOLD: '#9a6a0c', DIAMOND: '#1f7f99' };

export const TAG_LABEL: Record<Tag, string> = {
  INFANTRY: 'Pěchota',
  CAVALRY: 'Jízda',
  ARTILLERY: 'Dělostřelectvo',
  FORT: 'Opevnění',
  TRADE: 'Obchod',
  NAVAL: 'Loďstvo',
  MYSTIC: 'Domorodí spojenci',
};
export const TAG_COLOR: Record<Tag, string> = {
  INFANTRY: '#b91c1c',
  CAVALRY: '#a16207',
  ARTILLERY: '#44403c',
  FORT: '#57677a',
  TRADE: '#ca8a04',
  NAVAL: '#1d4ed8',
  MYSTIC: '#15803d',
};

export const SLOT_INFO: Record<SlotType, { name: string; desc: string; color: string }> = {
  NORMAL: { name: 'Obyčejná pozice', desc: 'Bez zvláštních vlastností.', color: '#8b7355' },
  DMG: { name: 'Pozice síly', desc: 'Útočící předmět zde: +8 poškození, každé 3 dny o +3 víc.', color: '#c2410c' },
  SHIELD: { name: 'Pozice hradby', desc: 'Předmět se štítem zde: +10 štítu, každé 3 dny o +5 víc.', color: '#64748b' },
  CRIT: { name: 'Pozice přesnosti', desc: 'Útočící předmět zde: +25 % kritického zásahu.', color: '#0ea5e9' },
  MULTI: { name: 'Pozice ozvěny', desc: 'Předmět s časovačem zde: +1 opakování.', color: '#7c3aed' },
  HEAL: { name: 'Pozice léčení', desc: 'Předmět s časovačem zde při spuštění léčí 8, každé 3 dny o +3 víc.', color: '#16a34a' },
  LIFESTEAL: { name: 'Pozice krve', desc: 'Útočící předmět zde získá upíří léčení (50 % poškození).', color: '#9f1239' },
  BURN: { name: 'Pozice ohně', desc: 'Předmět s časovačem zde přidá při spuštění 2 Hoření, každé 3 dny o +1 víc.', color: '#dc2626' },
  POISON: { name: 'Pozice jedu', desc: 'Předmět s časovačem zde přidá při spuštění 1 Jed, každé 3 dny o +1 víc.', color: '#65a30d' },
  BLEED: { name: 'Pozice ostří', desc: 'Předmět s časovačem zde přidá při spuštění 1 Krvácení, každé 3 dny o +1 víc.', color: '#b91c1c' },
  SHOCK: { name: 'Pozice blesku', desc: 'Předmět s časovačem zde přidá při spuštění 1 Šok, každých 6 dní o +1 víc.', color: '#eab308' },
  MELEE: { name: 'Pozice chladných zbraní', desc: 'Šavle, píka, sekera, dýka nebo palcát zde: +25 % poškození.', color: '#a16207' },
  ARTILLERY: { name: 'Pozice dělostřelectva', desc: 'Mušketa, dělo nebo granát zde: každé spuštění vystřelí 2 projektily navíc po 10 poškození.', color: '#57534e' },
  MAGIC: { name: 'Pozice magie', desc: 'Rozkaz nebo hůl zde: +25 % ke všem hodnotám (poškození, štít, léčení, stavy).', color: '#6d28d9' },
  NIGHT: { name: 'Pozice noci', desc: 'Efekty „na začátku boje“ předmětu zde se spustí dvakrát.', color: '#1e1b4b' },
  VITALITY: { name: 'Pozice vitality', desc: 'Léčení předmětu zde zároveň zvýší max. životy o stejnou hodnotu.', color: '#22c55e' },
  FROG: { name: 'Žabí pozice', desc: 'Předmět zde: +5 % ke všem hodnotám za každý různý druh předmětu ve věži.', color: '#4d7c0f' },
  TIME: { name: 'Pozice času', desc: 'Každý den: časovač předmětu zde se trvale zkrátí o 5 % (nejméně 1 s).', color: '#0891b2' },
  MIDAS: { name: 'Midasova pozice', desc: 'Každý den: prodejní cena předmětu zde trvale +25 zl.', color: '#ca8a04' },
  PANDORA: { name: 'Pandořina pozice', desc: 'Každý den: obyčejná kopie předmětu zde do batohu.', color: '#db2777' },
  HEX: { name: 'Pozice kletby', desc: 'Každý den: předmět zde trvale přidá 1 náhodný stav (Hoření, Jed, Krvácení nebo Šok).', color: '#581c87' },
  WILD: { name: 'Divoká pozice', desc: 'Každý den: předmět zde se promění v jiný náhodný předmět stejné vzácnosti (hvězdy zůstanou).', color: '#be185d' },
};


/** Spotřební předměty – esence, lahvičky, menší lektvary, lektvary, sladkosti a dárky.
 *  Nebojují; použijí se přetažením na předmět (nebo klepnutím, pokud cíl nepotřebují). */
const PT = (id: string, name: string, art: string, kind: PotionKind, v: number, price: number, rarity: Rarity, group: PotionGroup, flavor: string, extra: Partial<PotionDef> = {}): ItemDef => ({
  id,
  name,
  rarity,
  tags: [],
  actions: [],
  passives: [],
  art,
  flavor,
  potion: { kind, v, price, group, ...extra },
});
/** Esence: přidá předmětu národ (balíček) – 15 zl. */
const ESSENCES: ItemDef[] = [
  ['britain', 'britské'], ['netherlands', 'nizozemské'], ['spain', 'španělské'], ['habsburg', 'habsburské'], ['france', 'francouzské'],
  ['ottoman', 'osmanské'], ['russia', 'ruské'], ['sweden', 'švédské'], ['prussia', 'pruské'], ['japan', 'japonské'], ['china', 'čínské'],
  ['mughal', 'mughalské'], ['aztec', 'aztécké'], ['iroquois', 'irokézské'],
].map(([n, adj]) => PT(`ess_${n}`, `Esence ${adj} krve`, `flag:${n}`, 'ESSENCE', 1, 15, 'BRONZE', 'ESSENCE', 'Kapka cizí krve – a předmět patří k dalšímu národu.', { nation: n }));
export const POTIONS: ItemDef[] = [
  ...ESSENCES,
  // lahvičky
  PT('vial_fire', 'Lahvička ohně', 'vial_fire', 'BURN', 1, 15, 'BRONZE', 'VIAL', 'Špetka řeckého ohně.'),
  PT('vial_aim', 'Lahvička přesnosti', 'vial_yellow', 'CRIT', 10, 15, 'BRONZE', 'VIAL', 'Oko ostřílené jako jestřáb.'),
  PT('vial_powder', 'Lahvička prachu', 'vial_red', 'DMG', 3, 15, 'BRONZE', 'VIAL', 'Jemnější prach, silnější rána.'),
  PT('cloud_vial', 'Lahvička mraku', 'vial_cloud', 'REROLLS', 3, 15, 'BRONZE', 'VIAL', 'Trhovci zapomenou, co nabízeli.'),
  PT('xp_vial', 'Lahvička zkušeností', 'vial_xp', 'XP', 12, 15, 'BRONZE', 'VIAL', 'Válečné paměti v kapkách.'),
  PT('time_vial', 'Lahvička času', 'vial_time', 'CDSEC', 0.2, 15, 'BRONZE', 'VIAL', 'Hodinky se zrychlí jen o vlásek.'),
  PT('vial_balm', 'Lahvička balzámu', 'vial_green', 'HEAL', 3, 15, 'BRONZE', 'VIAL', 'Hojí rány i na hradbách.'),
  PT('vial_walls', 'Lahvička hradeb', 'vial_grey', 'SHIELD', 3, 15, 'BRONZE', 'VIAL', 'Malta, která tuhne v kámen.'),
  PT('vial_venom', 'Lahvička jedu', 'vial_venom', 'POISON', 1, 15, 'BRONZE', 'VIAL', 'Kapka na hrot šípu.'),
  PT('shock_vial', 'Lahvička blesku', 'vial_shock', 'SHOCK', 1, 15, 'BRONZE', 'VIAL', 'Leydenská láhev plná bouřky.'),
  PT('gold_vial', 'Lahvička zlata', 'vial_gold', 'GOLD', 8, 15, 'BRONZE', 'VIAL', 'Tekuté zlato – opravdu.'),
  PT('health_vial', 'Lahvička životů', 'vial_health', 'MAXHP', 150, 15, 'BRONZE', 'VIAL', 'Hradby rostou do výšky.'),
  PT('morph_vial', 'Proměnná lahvička', 'vial_morph', 'MORPH', 1, 15, 'BRONZE', 'VIAL', 'Promění předmět v jiný stejné vzácnosti (hvězdy zůstanou).'),
  // menší lektvary
  PT('l_dmg', 'Menší lektvar síly', 'vial_red', 'DMG', 1, 6, 'BRONZE', 'LESSER', 'Na chuť jako střelný prach.'),
  PT('l_crit', 'Menší lektvar přesnosti', 'vial_yellow', 'CRIT', 3, 6, 'BRONZE', 'LESSER', 'Trocha soustředění.'),
  PT('l_heal', 'Menší lektvar léčení', 'vial_green', 'HEAL', 1, 6, 'BRONZE', 'LESSER', 'Heřmánek a líh.'),
  PT('l_shield', 'Menší lektvar hradeb', 'vial_grey', 'SHIELD', 1, 6, 'BRONZE', 'LESSER', 'Hrst malty.'),
  PT('l_gold', 'Menší lektvar zlata', 'vial_gold', 'GOLD', 4, 6, 'BRONZE', 'LESSER', 'Pár drobných na dně.'),
  PT('l_xp', 'Menší lektvar zkušeností', 'vial_xp', 'XP', 4, 6, 'BRONZE', 'LESSER', 'Stránka z vojenských pamětí.'),
  PT('l_health', 'Menší lektvar životů', 'vial_health', 'MAXHP', 30, 6, 'BRONZE', 'LESSER', 'Pár cihel do zdi.'),
  PT('l_cloud', 'Menší lektvar mraku', 'vial_cloud', 'CHEAP', 1, 6, 'BRONZE', 'LESSER', 'Další přehození obchodu stojí jen 1 zl.'),
  // lektvary
  PT('beetle_potion', 'Skarabeův lektvar', 'vial_gold', 'GOLD', 20, 25, 'SILVER', 'POTION', 'Brouk v lahvi přinese štěstí kupcům.'),
  PT('blood_flask', 'Baňka krve', 'vial_blood', 'BLEED', 1, 25, 'SILVER', 'POTION', 'Kdo krvácí, toho bolí každá rána.'),
  PT('cloud_bottle', 'Mrak v láhvi', 'vial_cloud', 'REROLLS', 8, 25, 'SILVER', 'POTION', 'Celé nebe přehození.'),
  PT('crown_brew', 'Korunní elixír', 'crown_brew', 'STAR', 1, 50, 'DIAMOND', 'POTION', 'Povýší předmět ★★★ na ★★★★.'),
  PT('excellence_flask', 'Baňka hojnosti', 'vial_income', 'INCOME', 10, 35, 'GOLD', 'POTION', 'Kupci se vracejí každý den.'),
  PT('fire_bottle', 'Láhev ohně', 'vial_fire', 'BURN', 2, 25, 'SILVER', 'POTION', 'Řecký oheň v hliněné láhvi.', { weapon: true }),
  PT('venom_flask', 'Baňka jedu', 'vial_venom', 'POISON', 2, 25, 'SILVER', 'POTION', 'Šíp namočený do této baňky nikdy neminul.', { weapon: true }),
  PT('fortitude', 'Lektvar odolnosti', 'vial_health', 'MAXHP', 400, 25, 'SILVER', 'POTION', 'Zdi pevné jako skála.'),
  PT('thunder_potion', 'Hromový lektvar', 'vial_shock', 'SHOCKDMG', 20, 35, 'GOLD', 'POTION', 'Šok natrvalo zraňuje o 20 víc.'),
  PT('time_tonic', 'Časové tonikum', 'vial_time', 'CDSEC', 0.5, 30, 'SILVER', 'POTION', 'Hodinář by záviděl.'),
  PT('mirror_elixir', 'Zrcadlový elixír', 'vial_mirror', 'COPY', 1, 40, 'GOLD', 'POTION', 'Obyčejná kopie předmětu do batohu.'),
  PT('iron_potion', 'Železný lektvar', 'vial_grey', 'SHIELD', 8, 25, 'SILVER', 'POTION', 'Kov v žilách.'),
  PT('charge_jar', 'Džbán nábojů', 'cartridges', 'CHARGES', 1, 30, 'SILVER', 'POTION', 'Předmět s náboji jich má natrvalo o 1 víc.'),
  PT('jungleblood', 'Krev džungle', 'vial_venom', 'POISON', 8, 40, 'GOLD', 'POTION', 'Šťáva z jedovatých lián.', { weapon: true }),
  PT('liquid_knowledge', 'Tekuté vědění', 'vial_level', 'LEVEL', 1, 45, 'GOLD', 'POTION', 'Celá akademie v jedné lahvi.'),
  PT('liquid_luck', 'Tekuté štěstí', 'vial_luck', 'LUCK', 3, 25, 'SILVER', 'POTION', 'Natrvalo +3 % štěstí.'),
  PT('small_luck', 'Kapka štěstí', 'vial_clover', 'LUCK', 1, 10, 'BRONZE', 'POTION', 'Natrvalo +1 % štěstí.'),
  PT('mending_serum', 'Hojivé sérum', 'vial_green', 'HEAL', 8, 25, 'SILVER', 'POTION', 'Ranhojičův poklad.'),
  PT('phantom_brew', 'Přízračný nápoj', 'vial_phantom', 'MULTI', 1, 45, 'GOLD', 'POTION', 'Kdo ho vypije, je na dvou místech zároveň.'),
  PT('appear_potion', 'Lektvar přízně', 'vial_appear', 'APPEAR', 1, 15, 'BRONZE', 'POTION', 'Trh si předmět zapamatuje a bude ho nabízet častěji.'),
  PT('xp_potion', 'Lektvar zkušeností', 'vial_xp', 'XP', 20, 25, 'SILVER', 'POTION', 'Celá válečná kampaň v doušku.'),
  PT('precision_flask', 'Baňka přesnosti', 'vial_yellow', 'CRIT', 25, 30, 'SILVER', 'POTION', 'Oko orla, ruka chirurga.', { weapon: true }),
  PT('lucky_draught', 'Duhový lektvar', 'vial_clover', 'LUCKY', 1, 25, 'SILVER', 'POTION', 'Příští přehození bude zaručeně šťastné.'),
  PT('royal_drops', 'Královské kapky', 'mirror_drops', 'ROYAL', 3, 40, 'GOLD', 'POTION', 'Kápněte na zboží: získáte 3 jeho kopie.'),
  PT('sharp_oil', 'Brusný olej', 'vial_red', 'SHARP', 4, 30, 'SILVER', 'POTION', 'Ostří, které řeže vzduch.', { v2: 15, weapon: true }),
  PT('shock_potion', 'Lektvar blesku', 'vial_shock', 'SHOCK', 3, 30, 'SILVER', 'POTION', 'Bouře v láhvi.', { weapon: true }),
  PT('starlight', 'Hvězdný lektvar', 'crown_brew', 'STARLIGHT', 1, 35, 'GOLD', 'POTION', 'Povýší obyčejný předmět ★ na ★★.'),
  PT('voucher', 'Kupecká směnka', 'voucher', 'VOUCHER', 1, 40, 'GOLD', 'POTION', 'Vyměníte ji za libovolné zboží na trhu.'),
  PT('wrath_potion', 'Lektvar hněvu', 'vial_red', 'DMG', 8, 30, 'SILVER', 'POTION', 'Zuřivost v každé kapce.', { weapon: true }),
  PT('gold_plating', 'Pozlacení', 'plating', 'PLATING', 1, 20, 'SILVER', 'POTION', 'Zdvojnásobí prodejní cenu předmětu.'),
  PT('morph_potion', 'Lektvar proměny', 'vial_morph', 'MORPH_ANY', 1, 20, 'SILVER', 'POTION', 'Promění předmět v libovolný jiný (hvězdy zůstanou).'),
  PT('home_brew', 'Domácí pálenka', 'home_brew', 'BREW', 2, 25, 'SILVER', 'POTION', 'Nikdo neví, co v ní je. Ani ten, kdo ji pálil.'),
  PT('vault_potion', 'Lektvar pokladníka', 'vial_income', 'VAULT', 1, 45, 'GOLD', 'SPECIAL', '+20 zl., +10 příjmu a +8 zkušeností.'),
  PT('mirror_drops', 'Zrcadlové kapky', 'mirror_drops', 'MIRROR', 2, 25, 'SILVER', 'SPECIAL', 'Kápněte na zboží a trh uvidí dvojmo.'),
  // sladkosti (každá zlepší i všechny budoucí sladkosti)
  PT('candy_blue', 'Borůvkový bonbon', 'candy_blue', 'CANDY', 1, 10, 'BRONZE', 'CANDY', 'Levnější přehození obchodu.', { candy: 'CHEAP', flat: 0 }),
  PT('candy_caramel', 'Karamel', 'candy_caramel', 'CANDY', 2, 10, 'BRONZE', 'CANDY', 'Sladké léčení.', { candy: 'HEAL', flat: 0 }),
  PT('candy_cherry', 'Třešňový bonbon', 'candy_cherry', 'CANDY', 3, 10, 'BRONZE', 'CANDY', 'Sladká síla.', { candy: 'DMG', flat: 0 }),
  PT('candy_liquorice', 'Lékořice', 'candy_liquorice', 'CANDY', 2, 10, 'BRONZE', 'CANDY', 'Tvrdá jako hradba.', { candy: 'SHIELD', flat: 0 }),
  PT('candy_mint', 'Mátový bonbon', 'candy_mint', 'CANDY', 25, 10, 'BRONZE', 'CANDY', 'Svěží dech pro hradby.', { candy: 'MAXHP', flat: 75 }),
  PT('candy_sun', 'Sluneční bonbon', 'candy_sun', 'CANDY', 2, 10, 'BRONZE', 'CANDY', 'Paprsek přesnosti.', { candy: 'CRIT', flat: 2 }),
  // dárky (barva napoví obsah)
  PT('present_green', 'Zelený dárek', 'present_green', 'PRESENT', 1, 15, 'BRONZE', 'PRESENT', 'Obsahuje něco zeleného (běžný předmět).', { present: 'BRONZE' }),
  PT('present_blue', 'Modrý dárek', 'present_blue', 'PRESENT', 1, 30, 'SILVER', 'PRESENT', 'Obsahuje něco modrého (vzácný předmět).', { present: 'SILVER' }),
  PT('present_purple', 'Fialový dárek', 'present_purple', 'PRESENT', 1, 45, 'GOLD', 'PRESENT', 'Obsahuje něco fialového (epický předmět).', { present: 'GOLD' }),
  PT('present_shiny', 'Třpytivý dárek', 'present_shiny', 'PRESENT', 1, 60, 'DIAMOND', 'PRESENT', 'Obsahuje něco třpytivého (legendární předmět).', { present: 'DIAMOND' }),
  PT('present_fragile', 'Křehký balíček', 'present_fragile', 'PRESENT', 3, 25, 'SILVER', 'PRESENT', 'Obsahuje 3 náhodné lahvičky.', { present: 'VIALS' }),
  PT('present_special', 'Zvláštní dárek', 'present_special', 'PRESENT', 1, 40, 'GOLD', 'PRESENT', 'Obsahuje něco zvláštního (speciální předmět).', { present: 'SPECIAL' }),
];
export const POTION_MAP: Record<string, ItemDef> = Object.fromEntries(POTIONS.map((p) => [p.id, p]));
/** Spotřební předměty, které se běžně objevují v obchodě */
export const SHOP_POTIONS = POTIONS.filter((p) => ['ESSENCE', 'VIAL', 'LESSER', 'POTION'].includes(p.potion!.group ?? ''));

/** Truhly z metropole (nejsou v obchodě; získáte je za každou novou úroveň) */
export const CHESTS: ItemDef[] = (['BRONZE', 'SILVER', 'GOLD', 'DIAMOND'] as Rarity[]).map((r) => ({
  id: `chest_${r.toLowerCase()}`,
  name: `${RARITY_LABEL[r].replace(/ý$/, 'á').replace(/í$/, 'í')} truhla`,
  rarity: r,
  tags: [],
  actions: [],
  passives: [],
  art: 'chest',
  flavor: 'Zásilka z metropole. Otevřete ji a vyberte si 1 ze 3 předmětů – nebo ji prodejte za plnou cenu.',
  chest: r,
}));


/** Balíčky národů (národ = balíček s vlastní mechanikou) */
export const NATION_ITEMS: Record<string, ItemDef[]> = {
  britain: BRITAIN, netherlands: NETHERLANDS, spain: SPAIN, habsburg: HABSBURG, france: FRANCE,
  ottoman: OTTOMAN, russia: RUSSIA, sweden: SWEDEN, prussia: PRUSSIA, japan: JAPAN,
  china: CHINA, mughal: MUGHAL, aztec: AZTEC, iroquois: IROQUOIS,
};
export const ITEMS: ItemDef[] = [...Object.values(NATION_ITEMS).flat(), ...NEUTRAL_ITEMS];
export const ITEM_MAP: Record<string, ItemDef> = Object.fromEntries([...ITEMS, ...CHESTS, ...POTIONS].map((i) => [i.id, i]));

export const NATION_SETS: Record<string, string[]> = Object.fromEntries(Object.entries(NATION_ITEMS).map(([n, l]) => [n, l.map((i) => i.id)]));
/** Neutrální předměty – ve hře vždy */
export const NEUTRAL_SETS: Record<string, { name: string; art: string; desc: string; items: string[] }> = {
  'n:neutral': { name: 'Neutrální', art: 'flag', desc: 'Předměty bez národa – objevují se v každé hře.', items: NEUTRAL_ITEMS.map((i) => i.id) },
};
export const ITEM_NATION: Record<string, string> = Object.fromEntries([
  ...Object.entries(NATION_SETS).flatMap(([n, ids]) => ids.map((id) => [id, n])),
  ...Object.entries(NEUTRAL_SETS).flatMap(([n, set]) => set.items.map((id) => [id, n])),
]);
/** minimální počet národů v obchodě */
export const MIN_POOL = 8;

/** Cena předmětu ve zlatě */
export function itemCost(itemId: string): number {
  const d = ITEM_MAP[itemId];
  return d.potion?.price ?? d.price ?? RARITY_COST[d.rarity];
}
