// Předměty: 14 národních balíčků + neutrální předměty (mechaniky podle originálu, vlastní obsah)
import type { ItemDef, Rarity, SlotType, Tag } from '../types/game';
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
  POWDER: { name: 'Prachárna', desc: 'Předmět zde: +6 poškození (×hvězdy) – jen u předmětů, které útočí.', color: '#c2410c' },
  BASTION: { name: 'Bašta', desc: 'Předmět zde: +20 štítu na začátku boje (×hvězdy).', color: '#64748b' },
  ARSENAL: { name: 'Zbrojnice', desc: 'Předmět zde: časovač o 15 % rychlejší.', color: '#0f766e' },
  CHAPEL: { name: 'Kaple', desc: 'Předmět zde: +3 Regenerace na začátku boje (×hvězdy).', color: '#16a34a' },
  TREASURY: { name: 'Pokladnice', desc: 'Předmět zde: každý den +1 k prodejní ceně.', color: '#ca8a04' },
  BELFRY: { name: 'Zvonice', desc: 'Předmět zde: +25 % šance na opakování.', color: '#7c3aed' },
  FURNACE: { name: 'Výheň', desc: 'Předmět zde: každý výstřel přidá nepříteli 2 Hoření.', color: '#dc2626' },
  APOTHECARY: { name: 'Travičská dílna', desc: 'Předmět zde: každý výstřel přidá nepříteli 1 Jed (×hvězdy).', color: '#16a34a' },
  WATCH: { name: 'Hláska', desc: 'Předmět zde: +15 % kritického zásahu (útočí-li).', color: '#0ea5e9' },
  ROD: { name: 'Hromosvod', desc: 'Předmět zde: každý výstřel přidá nepříteli 1 Šok (×hvězdy).', color: '#eab308' },
  INFIRMARY: { name: 'Ošetřovna', desc: 'Předmět zde: +6 léčení (×hvězdy) – jen u léčících předmětů; jinak +2 Regenerace na začátku boje.', color: '#f472b6' },
  BARRACKS: { name: 'Kasárna', desc: 'Předmět zde: +40 max. životů pevnosti (×hvězdy).', color: '#b45309' },
};


/** Lektvary a esence – objevují se v obchodě, nebojují, použijí se přetažením na předmět */
const PT = (id: string, name: string, art: string, kind: import('../types/game').PotionKind, v: number, price: number, rarity: Rarity, flavor: string): ItemDef => ({
  id,
  name,
  rarity,
  tags: [],
  actions: [],
  passives: [],
  art,
  flavor,
  potion: { kind, v, price },
});
export const POTIONS: ItemDef[] = [
  PT('vial_powder', 'Lahvička prachu', 'vial_red', 'DMG', 4, 15, 'BRONZE', 'Jemnější prach, silnější rána.'),
  PT('vial_aim', 'Lahvička přesnosti', 'vial_yellow', 'CRIT', 10, 15, 'BRONZE', 'Oko ostřílené jako jestřáb.'),
  PT('vial_walls', 'Lahvička hradeb', 'vial_grey', 'SHIELD', 8, 15, 'BRONZE', 'Malta, která tuhne v kámen.'),
  PT('vial_balm', 'Lahvička balzámu', 'vial_green', 'HEAL', 6, 15, 'BRONZE', 'Hojí rány i na hradbách.'),
  PT('tonic_haste', 'Tonikum rychlosti', 'vial_blue', 'CD', 8, 25, 'SILVER', 'Ruce nabíjejí samy.'),
  PT('alliance_seal', 'Pečeť spojenectví', 'seal', 'SEAL', 1, 25, 'SILVER', 'Smlouva zpečetěná voskem a krví.'),
  PT('lucky_draught', 'Lektvar štěstí', 'vial_clover', 'LUCKY', 2, 15, 'BRONZE', 'Kdo se napije, tomu trh přeje.'),
  PT('cloud_vial', 'Lahvička mraku', 'vial_cloud', 'REROLLS', 3, 10, 'BRONZE', 'Trhovci zapomenou, co nabízeli.'),
  PT('voucher', 'Kupecká směnka', 'voucher', 'VOUCHER', 1, 40, 'SILVER', 'Podpis kupce platí víc než zlato.'),
  PT('home_brew', 'Domácí pálenka', 'home_brew', 'BREW', 2, 20, 'SILVER', 'Nikdo neví, co v ní je. Ani ten, kdo ji pálil.'),
  PT('mirror_drops', 'Zrcadlové kapky', 'mirror_drops', 'MIRROR', 2, 25, 'SILVER', 'Kápněte na zboží a trh uvidí dvojmo.'),
  PT('blood_flask', 'Lahvička krve', 'vial_blood', 'BLEED', 2, 20, 'BRONZE', 'Kdo krvácí, toho bolí každá rána.'),
  PT('shock_vial', 'Lahvička blesku', 'vial_shock', 'SHOCK', 3, 20, 'BRONZE', 'Leydenská láhev plná bouřky.'),
  PT('fire_bottle', 'Láhev ohně', 'vial_fire', 'BURN', 3, 20, 'BRONZE', 'Řecký oheň v hliněné láhvi.'),
  PT('venom_flask', 'Baňka jedu', 'vial_venom', 'POISON', 3, 20, 'BRONZE', 'Šíp namočený do této baňky nikdy neminul.'),
  PT('phantom_brew', 'Přízračný nápoj', 'vial_phantom', 'MULTI', 1, 70, 'GOLD', 'Kdo ho vypije, je na dvou místech zároveň.'),
  PT('time_tonic', 'Časové tonikum', 'vial_time', 'CDSEC', 0.5, 30, 'SILVER', 'Hodinář by záviděl.'),
  PT('vampire_essence', 'Upíří esence', 'vial_vampire', 'LIFESTEAL', 1, 40, 'GOLD', 'Esence: předmět léčí polovinu poškození, které způsobí.'),
  PT('mirror_elixir', 'Zrcadlový elixír', 'vial_mirror', 'COPY', 1, 45, 'GOLD', 'Dvojník do batohu, jen bez hvězd.'),
  PT('morph_vial', 'Proměnná lahvička', 'vial_morph', 'MORPH', 1, 15, 'BRONZE', 'Z pěšáka husar, z husara dělo – kdo ví.'),
  PT('gold_plating', 'Pozlacení', 'plating', 'PLATING', 1, 20, 'SILVER', 'Zlato na kabátci zvedá cenu.'),
  PT('appear_potion', 'Lektvar přízně', 'vial_appear', 'APPEAR', 1, 15, 'BRONZE', 'Trh si vás zapamatuje.'),
  PT('gold_vial', 'Lahvička zlata', 'vial_gold', 'GOLD', 8, 20, 'BRONZE', 'Tekuté zlato – opravdu.'),
  PT('xp_vial', 'Lahvička zkušeností', 'vial_xp', 'XP', 8, 20, 'BRONZE', 'Válečné paměti v kapkách.'),
  PT('health_vial', 'Lahvička životů', 'vial_health', 'MAXHP', 60, 20, 'BRONZE', 'Hradby rostou do výšky.'),
  PT('excellence_flask', 'Baňka hojnosti', 'vial_income', 'INCOME', 2, 45, 'GOLD', 'Kupci se vracejí každý den.'),
  PT('liquid_knowledge', 'Tekuté vědění', 'vial_level', 'LEVEL', 1, 70, 'DIAMOND', 'Celá akademie v jedné lahvi.'),
  PT('liquid_luck', 'Tekuté štěstí', 'vial_luck', 'LUCK', 3, 25, 'SILVER', 'Natrvalo +3 % štěstí.'),
  PT('crown_brew', 'Korunní elixír', 'crown_brew', 'STAR', 1, 50, 'DIAMOND', 'Dar od krále pro nejlepší pluk.'),
];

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
