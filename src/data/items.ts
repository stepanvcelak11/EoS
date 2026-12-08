// Předměty pevnosti – doba střelného prachu (vlastní obsah)
import { HOOKS } from './hooks';
import type { ItemAction, ItemDef, ItemPassive, Rarity, SlotType, StarUpgrade, Tag } from '../types/game';

export const RARITY_COST: Record<Rarity, number> = { BRONZE: 3, SILVER: 5, GOLD: 8, DIAMOND: 11 };
export const RARITY_LABEL: Record<Rarity, string> = { BRONZE: 'Bronzový', SILVER: 'Stříbrný', GOLD: 'Zlatý', DIAMOND: 'Diamantový' };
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

const I = (d: ItemDef) => d;

const RAW_ITEMS: ItemDef[] = [
  // ---------------- Prokleté předměty (Temný hrabě) – silné, s kletbou, nelze prodat ----------------
  I({ id: 'cursed_crown', name: 'Koruna uzurpátora', rarity: 'DIAMOND', special: 'CURSED', tags: [], actions: [], passives: [{ k: 'ALL_CD', v: 18 }], art: 'cursed_crown', flavor: 'Kdo ji nasadí, už ji nesundá.' }),
  I({ id: 'cursed_saber', name: 'Krvavá šavle', rarity: 'DIAMOND', special: 'CURSED', tags: ['CAVALRY'], cooldown: 2, actions: [{ k: 'DMG', v: 30 }], passives: [{ k: 'LIFESTEAL', v: 1 }], art: 'cursed_saber', flavor: 'Žízní po krvi – i po té vaší.' }),
  I({ id: 'cursed_pearl', name: 'Černá perla', rarity: 'DIAMOND', special: 'CURSED', tags: ['NAVAL'], actions: [], passives: [{ k: 'GLOBAL_DMG_PCT', v: 25 }, { k: 'MAXHP', v: -150 }], art: 'cursed_pearl', flavor: 'Z vraku lodi, která nikdy nedoplula.' }),
  I({ id: 'cursed_idol', name: 'Prokletý idol', rarity: 'DIAMOND', special: 'CURSED', tags: ['MYSTIC'], cooldown: 4, actions: [{ k: 'POISON', v: 10 }], passives: [], art: 'cursed_idol', flavor: 'Šeptá v noci jména padlých.' }),
  I({ id: 'cursed_hourglass', name: 'Přesýpací hodiny osudu', rarity: 'DIAMOND', special: 'CURSED', tags: [], actions: [], passives: [{ k: 'ADJ_MULTI', v: 50 }, { k: 'ADJ_CRIT', v: 25 }], art: 'cursed_hourglass', flavor: 'Písek v nich teče pozpátku.' }),
  // ---------------- Kované předměty (Mistr kovář) ----------------
  I({ id: 'forged_cuts', name: 'Tisíc sečí', rarity: 'DIAMOND', special: 'FORGED', tags: ['INFANTRY'], cooldown: 2.5, actions: [{ k: 'DMG', v: 14 }], passives: [], art: 'forged_cuts', flavor: 'Čepel, která nikdy neodpočívá.' }),
  I({ id: 'forged_rose', name: 'Černá růže', rarity: 'DIAMOND', special: 'FORGED', tags: ['INFANTRY'], actions: [], passives: [{ k: 'ALL_CRIT', v: 20 }], art: 'forged_rose', flavor: 'Kovář ji kul celou zimu.' }),
  I({ id: 'forged_core', name: 'Roztavené jádro', rarity: 'DIAMOND', special: 'FORGED', tags: ['ARTILLERY'], actions: [], passives: [], art: 'forged_core', flavor: 'Žhne i po tisíci výstřelech.' }),
  I({ id: 'forged_star', name: 'Hvězdná ocel', rarity: 'DIAMOND', special: 'FORGED', tags: ['CAVALRY'], actions: [], passives: [{ k: 'ADJ_MULTI', v: 30 }], art: 'forged_star', flavor: 'Kov z nebe, ukutý pro krále.' }),

  // ---------------- Pěchota ----------------
  I({ id: 'militia', name: 'Domobrana', rarity: 'BRONZE', tags: ['INFANTRY'], cooldown: 2, actions: [{ k: 'DMG', v: 6 }], passives: [], art: 'pitchfork', flavor: 'Sedláci s vidlemi a odhodláním.' }),
  I({ id: 'musketeer', name: 'Mušketýr', rarity: 'BRONZE', tags: ['INFANTRY'], cooldown: 3, actions: [{ k: 'DMG', v: 12 }], passives: [], art: 'musket', flavor: 'Nabít, zamířit, pal!' }),
  I({ id: 'pikeman', name: 'Pikenýr', rarity: 'BRONZE', tags: ['INFANTRY', 'FORT'], cooldown: 2.5, actions: [{ k: 'DMG', v: 5 }, { k: 'SHIELD', v: 7 }], passives: [], art: 'pike', flavor: 'Les kopí zastaví i jízdu.' }),
  I({ id: 'grenadier', name: 'Granátník', rarity: 'SILVER', tags: ['INFANTRY'], cooldown: 4, actions: [{ k: 'DMG', v: 16 }, { k: 'BURN', v: 3 }], passives: [], art: 'grenade', flavor: 'Doutnák, hod, výbuch.' }),
  I({ id: 'skirmisher', name: 'Ostrostřelec', rarity: 'SILVER', tags: ['INFANTRY'], cooldown: 2.5, actions: [{ k: 'DMG', v: 10 }], passives: [{ k: 'CRIT', v: 25 }], art: 'rifle', flavor: 'Míří na důstojníky.' }),
  I({ id: 'line_infantry', name: 'Řadová pěchota', rarity: 'SILVER', tags: ['INFANTRY'], cooldown: 3, actions: [{ k: 'DMG', v: 9 }], passives: [{ k: 'TAG_COUNT_DMG', v: 2, tag: 'INFANTRY' }], art: 'tricorn', flavor: 'Čím delší linie, tím ničivější salva.' }),
  I({ id: 'drill_sergeant', name: 'Seržant drilu', rarity: 'SILVER', tags: ['INFANTRY'], actions: [], passives: [{ k: 'ADJ_TAG_CD', v: 15, tag: 'INFANTRY' }], art: 'whistle', flavor: 'Rychleji, vy líná chátro!' }),
  I({ id: 'royal_guard', name: 'Královská garda', rarity: 'GOLD', tags: ['INFANTRY'], cooldown: 3.5, actions: [{ k: 'DMG', v: 30 }], passives: [{ k: 'MULTI', v: 20 }], art: 'bearskin', flavor: 'Elita v medvědích čepicích.' }),
  I({ id: 'volley_line', name: 'Salvová linie', rarity: 'GOLD', tags: ['INFANTRY'], cooldown: 6, actions: [{ k: 'DMG', v: 12 }, { k: 'TRIGGER_ADJ', v: 1, tag: 'INFANTRY' }], passives: [], art: 'volley', flavor: 'Celá řota pálí naráz.' }),
  I({ id: 'rifleman', name: 'Puškař', rarity: 'DIAMOND', tags: ['INFANTRY'], cooldown: 4, actions: [{ k: 'DMG', v: 60 }], passives: [{ k: 'CRIT', v: 30 }], art: 'scope', flavor: 'Drážkovaná hlaveň nemine.' }),

  // ---------------- Jízda ----------------
  I({ id: 'scout', name: 'Zvěd', rarity: 'BRONZE', tags: ['CAVALRY'], cooldown: 1.8, actions: [{ k: 'DMG', v: 4 }], passives: [], art: 'horse', flavor: 'Rychlý jako vítr, slabý jako stéblo.' }),
  I({ id: 'dragoon', name: 'Dragoun', rarity: 'BRONZE', tags: ['CAVALRY'], cooldown: 2.6, actions: [{ k: 'DMG', v: 8 }], passives: [], art: 'pistol', flavor: 'Jízdní střelec s karabinou.' }),
  I({ id: 'hussar', name: 'Husar', rarity: 'SILVER', tags: ['CAVALRY'], cooldown: 2, actions: [{ k: 'DMG', v: 7 }, { k: 'GROW', v: 1 }], passives: [], art: 'saber', flavor: 'S každým výpadem odvážnější.' }),
  I({ id: 'lancer', name: 'Kopiník', rarity: 'SILVER', tags: ['CAVALRY'], cooldown: 3.5, actions: [{ k: 'DMG', v: 22 }], passives: [], art: 'lance', flavor: 'Náraz, který rozbije šik.' }),
  I({ id: 'cuirassier', name: 'Kyrysník', rarity: 'GOLD', tags: ['CAVALRY', 'FORT'], cooldown: 3, actions: [{ k: 'DMG', v: 24 }, { k: 'SHIELD', v: 10 }], passives: [], art: 'cuirass', flavor: 'Ocelový pancíř a těžký kord.' }),
  I({ id: 'cossack', name: 'Kozák', rarity: 'GOLD', tags: ['CAVALRY'], cooldown: 1.8, actions: [{ k: 'DMG', v: 8 }, { k: 'GROW', v: 1 }], passives: [{ k: 'MULTI', v: 25 }], art: 'papakha', flavor: 'Nájezd za nájezdem.' }),
  I({ id: 'cavalry_horn', name: 'Jezdecká polnice', rarity: 'SILVER', tags: ['CAVALRY'], cooldown: 6, actions: [{ k: 'HASTE_ADJ', v: 2 }], passives: [{ k: 'ADJ_TAG_DMG', v: 4, tag: 'CAVALRY' }], art: 'horn', flavor: 'Signál k útoku.' }),
  I({ id: 'winged_hussar', name: 'Okřídlený husar', rarity: 'DIAMOND', tags: ['CAVALRY'], cooldown: 2.5, actions: [{ k: 'DMG', v: 26 }, { k: 'GROW', v: 3 }], passives: [], art: 'wings', flavor: 'Šum křídel ohlašuje zkázu.' }),

  // ---------------- Dělostřelectvo ----------------
  I({ id: 'powder_keg', name: 'Sud prachu', rarity: 'BRONZE', tags: ['ARTILLERY'], cooldown: 5, actions: [{ k: 'DMG', v: 18 }], passives: [], art: 'keg', flavor: 'Opatrně s pochodní.' }),
  I({ id: 'rocket_cart', name: 'Raketomet', rarity: 'SILVER', tags: ['ARTILLERY'], cooldown: 3.5, actions: [{ k: 'DMG', v: 8 }, { k: 'BURN', v: 4 }], passives: [], art: 'rocket', flavor: 'Nepřesné, ale děsivé.' }),
  I({ id: 'falconet', name: 'Falkonet', rarity: 'SILVER', tags: ['ARTILLERY'], cooldown: 4, actions: [{ k: 'DMG', v: 24 }], passives: [], art: 'cannon', flavor: 'Lehké polní dělo.' }),
  I({ id: 'gun_crew', name: 'Dělostřelecká obsluha', rarity: 'SILVER', tags: ['ARTILLERY'], actions: [], passives: [{ k: 'ADJ_TAG_CD', v: 25, tag: 'ARTILLERY' }], art: 'rammer', flavor: 'Vytřít, nabít, upěchovat.' }),
  I({ id: 'mortar', name: 'Moždíř', rarity: 'GOLD', tags: ['ARTILLERY'], cooldown: 6, actions: [{ k: 'DMG', v: 46 }, { k: 'BURN', v: 6 }], passives: [], art: 'mortar', flavor: 'Granát přeletí každou hradbu.' }),
  I({ id: 'culverin', name: 'Kulverina', rarity: 'GOLD', tags: ['ARTILLERY'], cooldown: 5, actions: [{ k: 'DMG', v: 40 }], passives: [{ k: 'CRIT', v: 20 }], art: 'longgun', flavor: 'Dlouhá hlaveň, dlouhý dostřel.' }),
  I({ id: 'canister', name: 'Kartáčová střela', rarity: 'GOLD', tags: ['ARTILLERY'], cooldown: 4, actions: [{ k: 'DMG', v: 20 }, { k: 'SLOW', v: 2 }], passives: [], art: 'shot', flavor: 'Hrst olověných kuliček.' }),
  I({ id: 'grand_battery', name: 'Velká baterie', rarity: 'DIAMOND', tags: ['ARTILLERY'], cooldown: 7, actions: [{ k: 'DMG', v: 110 }, { k: 'TRIGGER_ADJ', v: 1, tag: 'ARTILLERY' }], passives: [], art: 'battery', flavor: 'Hrom stovky hlavní.' }),

  // ---------------- Opevnění ----------------
  I({ id: 'palisade', name: 'Palisáda', rarity: 'BRONZE', tags: ['FORT'], cooldown: 3, actions: [{ k: 'SHIELD', v: 13 }], passives: [], art: 'palisade', flavor: 'Kůly zaražené do hlíny.' }),
  I({ id: 'sandbags', name: 'Pytle s pískem', rarity: 'BRONZE', tags: ['FORT'], actions: [], passives: [{ k: 'START_SHIELD', v: 32 }], art: 'sandbag', flavor: 'Levné a překvapivě odolné.' }),
  I({ id: 'outpost', name: 'Strážní věž', rarity: 'BRONZE', tags: ['FORT'], cooldown: 2.5, actions: [{ k: 'DMG', v: 7 }], passives: [{ k: 'MAXHP', v: 40 }], art: 'watchtower', flavor: 'Hlídka vidí nepřítele první.' }),
  I({ id: 'stone_wall', name: 'Kamenná hradba', rarity: 'SILVER', tags: ['FORT'], cooldown: 4, actions: [{ k: 'SHIELD', v: 28 }], passives: [{ k: 'START_SHIELD', v: 16 }], art: 'wall', flavor: 'Kámen na kameni.' }),
  I({ id: 'field_hospital', name: 'Polní lazaret', rarity: 'SILVER', tags: [], cooldown: 4, actions: [{ k: 'HEAL', v: 22 }], passives: [], art: 'tent', flavor: 'Obvazy, pila a modlitba.' }),
  I({ id: 'engineer', name: 'Ženista', rarity: 'SILVER', tags: ['FORT'], cooldown: 4, actions: [{ k: 'CHARGE_ADJ', v: 1 }, { k: 'SHIELD', v: 9 }], passives: [], art: 'hammer', flavor: 'Opraví, co se dá, a rychle.' }),
  I({ id: 'bastion', name: 'Bastion', rarity: 'GOLD', tags: ['FORT'], actions: [], passives: [{ k: 'MAXHP', v: 150 }, { k: 'START_SHIELD', v: 40 }, { k: 'BELOW_SHIELD', v: 10 }], art: 'star_fort', flavor: 'Hvězdicová pevnost bez slepých úhlů.' }),
  I({ id: 'citadel', name: 'Citadela', rarity: 'DIAMOND', tags: ['FORT'], cooldown: 5, actions: [{ k: 'SHIELD', v: 65 }], passives: [{ k: 'ADJ_SHIELD', v: 15 }], art: 'citadel', flavor: 'Srdce každé kolonie.' }),

  // ---------------- Obchod ----------------
  I({ id: 'market', name: 'Tržiště', rarity: 'BRONZE', tags: ['TRADE'], actions: [], passives: [{ k: 'DAY_GOLD', v: 1 }], art: 'stall', flavor: 'Funguje i z batohu.' }),
  I({ id: 'school', name: 'Kolej', rarity: 'BRONZE', tags: ['TRADE'], actions: [], passives: [{ k: 'DAY_XP', v: 1 }], art: 'book', flavor: 'Vzdělaní důstojníci, lepší velení. Funguje i z batohu.' }),
  I({ id: 'trading_post', name: 'Obchodní stanice', rarity: 'SILVER', tags: ['TRADE'], actions: [], passives: [{ k: 'DAY_GOLD', v: 2 }], art: 'trading_post', flavor: 'Kožešiny za olovo. Funguje i z batohu.' }),
  I({ id: 'treasurer', name: 'Pokladník', rarity: 'SILVER', tags: ['TRADE', 'FORT'], actions: [], passives: [{ k: 'SHIELD_PER_GOLD', v: 4 }], art: 'strongbox', flavor: 'Zlato v truhle chrání lépe než zeď.' }),
  I({ id: 'bank', name: 'Banka', rarity: 'GOLD', tags: ['TRADE'], actions: [], passives: [{ k: 'DAY_GOLD', v: 4 }], art: 'bank', flavor: 'Úvěr na válku. Funguje i z batohu.' }),
  I({ id: 'mercenary_camp', name: 'Žoldnéřský tábor', rarity: 'GOLD', tags: ['TRADE', 'INFANTRY'], cooldown: 3, actions: [{ k: 'DMG', v: 22 }], passives: [{ k: 'DAY_GOLD', v: 1 }], art: 'coins_sword', flavor: 'Bojují, dokud se platí.' }),

  // ---------------- Loďstvo ----------------
  I({ id: 'caravel', name: 'Karavela', rarity: 'BRONZE', tags: ['NAVAL'], cooldown: 2.8, actions: [{ k: 'DMG', v: 8 }, { k: 'HEAL', v: 4 }], passives: [], art: 'caravel', flavor: 'Malá loď, velké objevy.' }),
  I({ id: 'frigate', name: 'Fregata', rarity: 'SILVER', tags: ['NAVAL'], cooldown: 3.5, actions: [{ k: 'DMG', v: 20 }], passives: [], art: 'frigate', flavor: 'Třicet děl na každém boku.' }),
  I({ id: 'fire_ship', name: 'Zápalná loď', rarity: 'SILVER', tags: ['NAVAL'], cooldown: 5, actions: [{ k: 'BURN', v: 9 }], passives: [], art: 'fireship', flavor: 'Hořící vrak plující do přístavu.' }),
  I({ id: 'harbor', name: 'Přístav', rarity: 'SILVER', tags: ['NAVAL', 'TRADE'], actions: [], passives: [{ k: 'ADJ_TAG_CD', v: 20, tag: 'NAVAL' }, { k: 'DAY_GOLD', v: 1 }], art: 'anchor', flavor: 'Zásoby, opravy a clo.' }),
  I({ id: 'galleon', name: 'Galeona', rarity: 'GOLD', tags: ['NAVAL'], cooldown: 4.5, actions: [{ k: 'DMG', v: 30 }, { k: 'SHIELD', v: 15 }], passives: [], art: 'galleon', flavor: 'Plovoucí pevnost plná stříbra.' }),
  I({ id: 'ship_of_line', name: 'Řadová loď', rarity: 'DIAMOND', tags: ['NAVAL'], cooldown: 6, actions: [{ k: 'DMG', v: 70 }], passives: [{ k: 'MULTI', v: 20 }], art: 'man_o_war', flavor: 'Tři paluby děl.' }),

  // ---------------- Domorodí spojenci ----------------
  I({ id: 'shaman', name: 'Šaman', rarity: 'BRONZE', tags: ['MYSTIC'], cooldown: 3.5, actions: [{ k: 'POISON', v: 2 }], passives: [], art: 'feather', flavor: 'Bylinné odvary a tajemné písně.' }),
  I({ id: 'poison_arrows', name: 'Otrávené šípy', rarity: 'SILVER', tags: ['MYSTIC'], cooldown: 2.8, actions: [{ k: 'DMG', v: 4 }, { k: 'POISON', v: 2 }], passives: [], art: 'arrows', flavor: 'Jed z žabí kůže.' }),
  I({ id: 'healer', name: 'Léčitel', rarity: 'SILVER', tags: ['MYSTIC'], cooldown: 4, actions: [{ k: 'REGEN', v: 2 }, { k: 'HEAL', v: 6 }], passives: [], art: 'herbs', flavor: 'Zná sílu každé byliny.' }),
  I({ id: 'jaguar_warrior', name: 'Jaguáří válečník', rarity: 'SILVER', tags: ['MYSTIC'], cooldown: 2.6, actions: [{ k: 'DMG', v: 8 }, { k: 'GROW', v: 1 }], passives: [], art: 'mask', flavor: 'Plíží se jako šelma.' }),
  I({ id: 'war_chief', name: 'Válečný náčelník', rarity: 'GOLD', tags: ['MYSTIC'], cooldown: 5, actions: [{ k: 'HASTE_ADJ', v: 2 }], passives: [{ k: 'ADJ_DMG', v: 8 }], art: 'headdress', flavor: 'Jeho válečný pokřik burcuje.' }),
  I({ id: 'spirit_totem', name: 'Totem duchů', rarity: 'GOLD', tags: ['MYSTIC'], cooldown: 4, actions: [{ k: 'POISON', v: 6 }, { k: 'CLEANSE', v: 3 }], passives: [], art: 'totem', flavor: 'Předkové bdí.' }),
  I({ id: 'fire_dance', name: 'Ohnivý tanec', rarity: 'GOLD', tags: ['MYSTIC'], cooldown: 3, actions: [{ k: 'BURN', v: 6 }], passives: [{ k: 'MULTI', v: 15 }], art: 'flame', flavor: 'Plameny tančí s bubny.' }),
  I({ id: 'sun_temple', name: 'Chrám slunce', rarity: 'DIAMOND', tags: ['MYSTIC', 'FORT'], cooldown: 6, actions: [{ k: 'BURN', v: 16 }, { k: 'REGEN', v: 5 }], passives: [], art: 'sun', flavor: 'Slunce spaluje nepřátele a hřeje věrné.' }),

  // ---------------- Hospodářské stavby (fungují i z batohu) ----------------
  I({ id: 'farm', name: 'Statek', rarity: 'BRONZE', tags: ['TRADE'], actions: [], passives: [{ k: 'GATHER', v: 1, res: 'FOOD' }], art: 'food', flavor: 'Pole a stáda pro rostoucí osadu.' }),
  I({ id: 'lumber_camp', name: 'Dřevorubecký tábor', rarity: 'BRONZE', tags: ['TRADE'], actions: [], passives: [{ k: 'GATHER', v: 1, res: 'WOOD' }], art: 'lumber', flavor: 'Sekery nikdy nezahálejí.' }),
  I({ id: 'quarry', name: 'Kamenolom', rarity: 'BRONZE', tags: ['TRADE'], actions: [], passives: [{ k: 'GATHER', v: 1, res: 'STONE' }], art: 'quarry', flavor: 'Kámen na hradby i mosty.' }),
  I({ id: 'house', name: 'Dům osadníků', rarity: 'BRONZE', tags: ['TRADE'], actions: [], passives: [{ k: 'VILLAGERS', v: 1 }], art: 'house', flavor: 'Nová rodina, nové ruce k práci.' }),
  I({ id: 'mill', name: 'Větrný mlýn', rarity: 'SILVER', tags: ['TRADE'], actions: [], passives: [{ k: 'GATHER', v: 2, res: 'FOOD' }], art: 'mill', flavor: 'Mouka pro celou armádu.' }),
  I({ id: 'gold_mine', name: 'Zlatý důl', rarity: 'SILVER', tags: ['TRADE'], actions: [], passives: [{ k: 'GATHER', v: 1, res: 'GOLD' }], art: 'goldmine', flavor: 'Žíla, o které se šeptá v přístavech.' }),
  I({ id: 'town_center', name: 'Radnice', rarity: 'GOLD', tags: ['TRADE'], actions: [], passives: [{ k: 'VILLAGERS', v: 3 }, { k: 'DAY_GOLD', v: 2 }], art: 'town_center', flavor: 'Srdce kolonie.' }),

  // ---------------- Podpora (bez štítku) ----------------
  I({ id: 'regimental_flag', name: 'Plukovní prapor', rarity: 'BRONZE', tags: [], actions: [], passives: [{ k: 'ADJ_DMG', v: 3 }], art: 'flag', flavor: 'Za praporem až do pekel.' }),
  I({ id: 'war_drum', name: 'Válečný buben', rarity: 'SILVER', tags: [], actions: [], passives: [{ k: 'ADJ_CD', v: 15 }], art: 'drum', flavor: 'Rytmus pochodu.' }),
  I({ id: 'spyglass', name: 'Dalekohled', rarity: 'SILVER', tags: [], actions: [], passives: [{ k: 'ADJ_CRIT', v: 15 }, { k: 'ABOVE_DMG', v: 6 }], art: 'spyglass', flavor: 'Slabiny nepřítele jako na dlani.' }),
  I({ id: 'powder_magazine', name: 'Prachový sklad', rarity: 'GOLD', tags: ['ARTILLERY'], actions: [], passives: [{ k: 'ADJ_DMG', v: 10 }], art: 'barrels', flavor: 'Zásoby na celé tažení.' }),
  I({ id: 'church_bell', name: 'Kostelní zvon', rarity: 'GOLD', tags: [], cooldown: 6, actions: [{ k: 'TRIGGER_ADJ', v: 1 }], passives: [], art: 'bell', flavor: 'Na poplach!' }),
  I({ id: 'home_city_banner', name: 'Korouhev metropole', rarity: 'DIAMOND', tags: [], actions: [], passives: [{ k: 'GLOBAL_DMG_PCT', v: 12 }, { k: 'MAXHP', v: 100 }], art: 'crown', flavor: 'Celá říše stojí za vámi.' }),
  // ---------------- Flotila (synergie lodí) ----------------
  I({ id: 'bomb_ketch', name: 'Bombardovací keč', rarity: 'SILVER', tags: ['NAVAL', 'ARTILLERY'], cooldown: 4.5, actions: [{ k: 'DMG', v: 14 }, { k: 'BURN', v: 3 }], passives: [], art: 'ketch', flavor: 'Moždíř na palubě malé lodi.' }),
  I({ id: 'admiral', name: 'Admirál', rarity: 'GOLD', tags: ['NAVAL'], cooldown: 6, actions: [{ k: 'TRIGGER_ADJ', v: 1, tag: 'NAVAL' }], passives: [{ k: 'ADJ_TAG_DMG', v: 8, tag: 'NAVAL' }], art: 'admiral', flavor: 'Signální vlajky: celá flotila, pal!' }),
  // ---------------- Protiútok (poškození podle štítu) ----------------
  I({ id: 'spiked_palisade', name: 'Ostnatá palisáda', rarity: 'BRONZE', tags: ['FORT'], cooldown: 3, actions: [{ k: 'SHIELD', v: 8 }, { k: 'BASH', v: 15 }], passives: [], art: 'spikes', flavor: 'Kdo se opře, ten krvácí.' }),
  I({ id: 'sally_port', name: 'Výpadová brána', rarity: 'SILVER', tags: ['FORT', 'INFANTRY'], cooldown: 3.5, actions: [{ k: 'SHIELD', v: 10 }, { k: 'BASH', v: 30 }], passives: [], art: 'fort', flavor: 'Brána se otevře jen na okamžik – a z ní vyrazí šik.' }),
  I({ id: 'casemate', name: 'Kasematní baterie', rarity: 'GOLD', tags: ['FORT', 'ARTILLERY'], cooldown: 4, actions: [{ k: 'SHIELD', v: 16 }, { k: 'BASH', v: 50 }], passives: [], art: 'casemate', flavor: 'Děla ukrytá za metry kamene.' }),
  I({ id: 'iron_bulwark', name: 'Železný val', rarity: 'DIAMOND', tags: ['FORT'], cooldown: 4.5, actions: [{ k: 'SHIELD', v: 30 }, { k: 'BASH', v: 70 }], passives: [{ k: 'ADJ_SHIELD', v: 8 }], art: 'ironwall', flavor: 'Hradba, která vrací úder.' }),
  // ---------------- Veteráni (sílí s každou bitvou) ----------------
  I({ id: 'recruit', name: 'Rekrut', rarity: 'BRONZE', tags: ['INFANTRY'], cooldown: 3, actions: [{ k: 'DMG', v: 5 }], passives: [{ k: 'VETERAN', v: 12 }], art: 'recruit', flavor: 'Dnes zelenáč, zítra legenda.' }),
  I({ id: 'frontier_fort', name: 'Pohraniční srub', rarity: 'BRONZE', tags: ['FORT'], cooldown: 5, actions: [{ k: 'SHIELD', v: 15 }], passives: [{ k: 'VETERAN', v: 12 }], art: 'blockhouse', flavor: 'Každá zima přidá další kládu.' }),
  I({ id: 'veteran_company', name: 'Veteránská rota', rarity: 'SILVER', tags: ['INFANTRY'], cooldown: 3.5, actions: [{ k: 'DMG', v: 11 }], passives: [{ k: 'VETERAN', v: 11 }], art: 'veteran_co', flavor: 'Jizvy jsou jejich medaile.' }),
  I({ id: 'sacred_grove', name: 'Posvátný háj', rarity: 'SILVER', tags: ['MYSTIC'], cooldown: 5.5, actions: [{ k: 'POISON', v: 3 }, { k: 'REGEN', v: 1 }], passives: [{ k: 'VETERAN', v: 12 }], art: 'grove', flavor: 'Stromy pamatují každou bitvu.' }),
  I({ id: 'old_guard', name: 'Stará garda', rarity: 'GOLD', tags: ['INFANTRY'], cooldown: 4, actions: [{ k: 'DMG', v: 26 }], passives: [{ k: 'VETERAN', v: 10 }, { k: 'CRIT', v: 10 }], art: 'swords', flavor: 'Garda umírá, ale nevzdává se.' }),
  I({ id: 'privateer', name: 'Korzár', rarity: 'GOLD', tags: ['NAVAL', 'TRADE'], cooldown: 4.5, actions: [{ k: 'DMG', v: 22 }], passives: [{ k: 'VETERAN', v: 9 }, { k: 'DAY_GOLD', v: 1 }], art: 'jolly', flavor: 'Kořist roste s každou plavbou.' }),
  I({ id: 'legend_general', name: 'Legendární generál', rarity: 'DIAMOND', tags: ['INFANTRY', 'CAVALRY'], cooldown: 4, actions: [{ k: 'DMG', v: 42 }, { k: 'GROW', v: 2 }], passives: [{ k: 'VETERAN', v: 10 }, { k: 'ADJ_DMG', v: 6 }], art: 'laurel', flavor: 'Jeho jméno vyhrává bitvy dřív, než začnou.' }),

  // ================= Národní předměty =================
  // Nizozemí
  I({ id: 'fluyt', name: 'Fluita', rarity: 'BRONZE', tags: ['NAVAL', 'TRADE'], cooldown: 3, actions: [{ k: 'DMG', v: 8 }], passives: [{ k: 'DAY_GOLD', v: 1 }], art: 'fluyt', flavor: 'Levná nákladní loď, která vydělá i v míru.' }),
  I({ id: 'polder_dyke', name: 'Poldrová hráz', rarity: 'BRONZE', tags: ['FORT'], actions: [], passives: [{ k: 'START_SHIELD', v: 18 }, { k: 'MAXHP', v: 25 }], art: 'polder', flavor: 'Moře zadržené lidskou vůlí.' }),
  I({ id: 'amsterdam_exchange', name: 'Amsterdamská burza', rarity: 'DIAMOND', tags: ['TRADE'], actions: [], passives: [{ k: 'DAY_GOLD', v: 5 }, { k: 'SHIELD_PER_GOLD', v: 3 }], art: 'exchange', flavor: 'První akcie světa – a první krach.' }),
  // Portugalsko
  I({ id: 'navigator', name: 'Mořeplavec', rarity: 'BRONZE', tags: ['NAVAL'], cooldown: 2.5, actions: [{ k: 'DMG', v: 5 }], passives: [{ k: 'CRIT', v: 15 }], art: 'map', flavor: 'Mapa, astroláb a kus štěstí.' }),
  // Španělsko
  I({ id: 'rodelero', name: 'Rodelero', rarity: 'BRONZE', tags: ['INFANTRY', 'FORT'], cooldown: 2.5, actions: [{ k: 'DMG', v: 6 }, { k: 'SHIELD', v: 4 }], passives: [], art: 'buckler', flavor: 'Kulatý štít a toledská čepel.' }),
  I({ id: 'tercio', name: 'Tercio', rarity: 'SILVER', tags: ['INFANTRY', 'FORT'], cooldown: 3.5, actions: [{ k: 'DMG', v: 11 }, { k: 'SHIELD', v: 7 }], passives: [{ k: 'TAG_COUNT_DMG', v: 1.5, tag: 'INFANTRY' }], art: 'tercio', flavor: 'Čtverec píků a mušket, postrach Evropy.' }),
  I({ id: 'conquistador', name: 'Conquistador', rarity: 'GOLD', tags: ['CAVALRY'], cooldown: 3.5, actions: [{ k: 'DMG', v: 30 }], passives: [{ k: 'CRIT', v: 20 }], art: 'conquistador', flavor: 'Za zlato, slávu a krále.' }),
  // Habsburkové
  I({ id: 'grenzer', name: 'Hraničář', rarity: 'BRONZE', tags: ['INFANTRY', 'FORT'], cooldown: 3, actions: [{ k: 'DMG', v: 6 }], passives: [{ k: 'VETERAN', v: 10 }], art: 'grenzer', flavor: 'Celý život na Vojenské hranici.' }),
  // Francie
  I({ id: 'voltigeur', name: 'Voltižér', rarity: 'BRONZE', tags: ['INFANTRY'], cooldown: 1.8, actions: [{ k: 'DMG', v: 4 }], passives: [{ k: 'CRIT', v: 15 }], art: 'voltigeur', flavor: 'Rychlý lehký pěšák v rojnici.' }),
  I({ id: 'coureur', name: 'Lesní běžec', rarity: 'BRONZE', tags: ['MYSTIC', 'INFANTRY'], cooldown: 3, actions: [{ k: 'DMG', v: 5 }, { k: 'POISON', v: 1 }], passives: [], art: 'canoe', flavor: 'Kožešiny, kanoe a spojenci z kmenů.' }),
  // Rusko
  I({ id: 'strelets', name: 'Střelec', rarity: 'BRONZE', tags: ['INFANTRY'], cooldown: 2.2, actions: [{ k: 'DMG', v: 7 }], passives: [], art: 'strelets', flavor: 'Carova pěchota s berdyšem a pískalem.' }),
  I({ id: 'unicorn_gun', name: 'Jednorožec', rarity: 'SILVER', tags: ['ARTILLERY'], cooldown: 4, actions: [{ k: 'DMG', v: 18 }, { k: 'BURN', v: 2 }], passives: [], art: 'unicorn_gun', flavor: 'Houfnice s jednorožcem na hlavni.' }),
  I({ id: 'general_winter', name: 'Generál Zima', rarity: 'GOLD', tags: ['MYSTIC', 'FORT'], cooldown: 5, actions: [{ k: 'SLOW', v: 2.5 }, { k: 'SHIELD', v: 20 }], passives: [], art: 'snow', flavor: 'Nejlepší ruský velitel nikdy neprohrál.' }),
  I({ id: 'tsar_cannon', name: 'Car-puška', rarity: 'DIAMOND', tags: ['ARTILLERY'], cooldown: 8, actions: [{ k: 'DMG', v: 125 }], passives: [{ k: 'MAXHP', v: 60 }], art: 'tsar_cannon', flavor: 'Největší dělo světa. Vystřelí?' }),
  // Švédsko
  I({ id: 'carolean', name: 'Karolínec', rarity: 'BRONZE', tags: ['INFANTRY'], cooldown: 3.2, actions: [{ k: 'DMG', v: 7 }, { k: 'GROW', v: 1 }], passives: [], art: 'carolean', flavor: 'Útok na bodák, nikdy ústup.' }),
  I({ id: 'leather_gun', name: 'Kožené dělo', rarity: 'BRONZE', tags: ['ARTILLERY'], cooldown: 3, actions: [{ k: 'DMG', v: 10 }], passives: [], art: 'leathergun', flavor: 'Lehké, rychlé a trochu nebezpečné.' }),
  I({ id: 'lion_of_north', name: 'Lev severu', rarity: 'DIAMOND', tags: ['INFANTRY', 'ARTILLERY'], cooldown: 4, actions: [{ k: 'DMG', v: 40 }], passives: [{ k: 'ADJ_DMG', v: 8 }], art: 'lion', flavor: 'Gustav Adolf vede své brigády.' }),
  // Osmanská říše
  I({ id: 'azap', name: 'Azap', rarity: 'BRONZE', tags: ['INFANTRY'], cooldown: 2, actions: [{ k: 'DMG', v: 5 }], passives: [], art: 'azap', flavor: 'Lehký pěšák první linie.' }),
  I({ id: 'sipahi', name: 'Sipáhí', rarity: 'BRONZE', tags: ['CAVALRY'], cooldown: 2.8, actions: [{ k: 'DMG', v: 9 }], passives: [], art: 'sipahi', flavor: 'Jezdec s lénem od sultána.' }),
  I({ id: 'dervish', name: 'Derviš', rarity: 'BRONZE', tags: ['MYSTIC'], cooldown: 4, actions: [{ k: 'HEAL', v: 9 }, { k: 'REGEN', v: 1 }], passives: [], art: 'dervish', flavor: 'Tanec, modlitba a obvazy.' }),
  I({ id: 'janissary', name: 'Janičár', rarity: 'SILVER', tags: ['INFANTRY'], cooldown: 3, actions: [{ k: 'DMG', v: 14 }], passives: [{ k: 'CRIT', v: 15 }], art: 'janissary', flavor: 'Elitní garda sultána.' }),
  I({ id: 'great_bombard', name: 'Velká bombarda', rarity: 'GOLD', tags: ['ARTILLERY'], cooldown: 7, actions: [{ k: 'DMG', v: 64 }], passives: [], art: 'bombard', flavor: 'Kamenné koule, které bořily hradby Konstantinopole.' }),
  I({ id: 'grand_vizier', name: 'Velkovezír', rarity: 'DIAMOND', tags: ['TRADE'], cooldown: 5, actions: [{ k: 'HEAL', v: 24 }], passives: [{ k: 'GLOBAL_DMG_PCT', v: 10 }], art: 'vizier', flavor: 'Říše běží, dokud vezír myslí.' }),
  // Prusko
  I({ id: 'fusilier', name: 'Fyzilír', rarity: 'BRONZE', tags: ['INFANTRY'], cooldown: 2.6, actions: [{ k: 'DMG', v: 9 }], passives: [], art: 'fusilier', flavor: 'Tři rány za minutu – na povel.' }),
  I({ id: 'uhlan', name: 'Hulán', rarity: 'BRONZE', tags: ['CAVALRY'], cooldown: 2.3, actions: [{ k: 'DMG', v: 7 }], passives: [], art: 'uhlan', flavor: 'Kopí s praporkem a rychlý kůň.' }),
  I({ id: 'death_head_hussar', name: 'Husar smrtihlav', rarity: 'GOLD', tags: ['CAVALRY'], cooldown: 2.4, actions: [{ k: 'DMG', v: 14 }, { k: 'GROW', v: 2 }], passives: [], art: 'skull_hussar', flavor: 'Lebka na čapce, žádné slitování.' }),
  I({ id: 'potsdam_giants', name: 'Postupimští obři', rarity: 'GOLD', tags: ['INFANTRY'], cooldown: 4, actions: [{ k: 'DMG', v: 34 }], passives: [{ k: 'MAXHP', v: 40 }], art: 'giant', flavor: 'Nejvyšší pluk Evropy.' }),
  I({ id: 'old_fritz', name: 'Starý Fric', rarity: 'DIAMOND', tags: ['INFANTRY'], cooldown: 4, actions: [{ k: 'DMG', v: 20 }, { k: 'CHARGE_ADJ', v: 1.5 }], passives: [{ k: 'ADJ_TAG_DMG', v: 10, tag: 'INFANTRY' }], art: 'fritz', flavor: 'Šikmý šik a železná disciplína.' }),
  // Japonsko
  I({ id: 'ashigaru', name: 'Ašigaru', rarity: 'BRONZE', tags: ['INFANTRY'], cooldown: 2.5, actions: [{ k: 'DMG', v: 7 }], passives: [], art: 'ashigaru', flavor: 'Rolník s kopím, páteř armády.' }),
  I({ id: 'teppo', name: 'Teppó', rarity: 'BRONZE', tags: ['INFANTRY'], cooldown: 3.2, actions: [{ k: 'DMG', v: 12 }], passives: [{ k: 'CRIT', v: 10 }], art: 'teppo', flavor: 'Doutnákovka z Tanegašimy.' }),
  I({ id: 'ninja', name: 'Nindža', rarity: 'BRONZE', tags: ['MYSTIC'], cooldown: 2.4, actions: [{ k: 'DMG', v: 4 }, { k: 'POISON', v: 1 }], passives: [], art: 'ninja', flavor: 'Nikdo ho neviděl přijít.' }),
  I({ id: 'samurai', name: 'Samuraj', rarity: 'SILVER', tags: ['INFANTRY'], cooldown: 3, actions: [{ k: 'DMG', v: 13 }, { k: 'GROW', v: 1 }], passives: [], art: 'samurai', flavor: 'Cesta meče nemá konec.' }),
  I({ id: 'yumi', name: 'Lukostřelec jumi', rarity: 'SILVER', tags: ['INFANTRY'], cooldown: 2.2, actions: [{ k: 'DMG', v: 8 }], passives: [{ k: 'CRIT', v: 25 }], art: 'longbow', flavor: 'Dlouhý luk a klidný dech.' }),
  I({ id: 'daimyo', name: 'Daimjó', rarity: 'GOLD', tags: ['INFANTRY', 'CAVALRY'], cooldown: 3.5, actions: [{ k: 'DMG', v: 28 }], passives: [{ k: 'CRIT', v: 20 }], art: 'daimyo', flavor: 'Pán provincie v čele svých vazalů.' }),
  I({ id: 'atakebune', name: 'Atakebune', rarity: 'GOLD', tags: ['NAVAL', 'FORT'], cooldown: 4.5, actions: [{ k: 'DMG', v: 24 }, { k: 'SHIELD', v: 14 }], passives: [], art: 'atakebune', flavor: 'Plovoucí pevnost pobřežních válek.' }),
  I({ id: 'shogun', name: 'Šógun', rarity: 'DIAMOND', tags: ['INFANTRY'], cooldown: 4.5, actions: [{ k: 'DMG', v: 68 }], passives: [{ k: 'CRIT', v: 25 }], art: 'shogun', flavor: 'Vládce za trůnem císaře.' }),
  // Čína
  I({ id: 'fire_lance', name: 'Ohnivé kopí', rarity: 'BRONZE', tags: ['INFANTRY'], cooldown: 3, actions: [{ k: 'DMG', v: 6 }, { k: 'BURN', v: 2 }], passives: [], art: 'fire_lance', flavor: 'Prapředek všech pušek.' }),
  I({ id: 'repeating_crossbow', name: 'Opakovací kuše', rarity: 'BRONZE', tags: ['INFANTRY'], cooldown: 1.4, actions: [{ k: 'DMG', v: 3 }], passives: [], art: 'crossbow', flavor: 'Deset šipek za patnáct vteřin.' }),
  I({ id: 'banner_army', name: 'Praporová armáda', rarity: 'SILVER', tags: ['INFANTRY', 'FORT'], cooldown: 3, actions: [{ k: 'DMG', v: 10 }, { k: 'SHIELD', v: 6 }], passives: [], art: 'banners', flavor: 'Osm praporů, jedna říše.' }),
  I({ id: 'war_junk', name: 'Válečná džunka', rarity: 'GOLD', tags: ['NAVAL'], cooldown: 4.5, actions: [{ k: 'DMG', v: 24 }, { k: 'BURN', v: 5 }], passives: [], art: 'war_junk', flavor: 'Plachty z bambusu, paluby plné ohně.' }),
  // Mughalská říše
  I({ id: 'camel_rider', name: 'Velbloudí jezdec', rarity: 'BRONZE', tags: ['CAVALRY'], cooldown: 3, actions: [{ k: 'DMG', v: 7 }, { k: 'SLOW', v: 1 }], passives: [], art: 'camel', flavor: 'Koně se velbloudů bojí.' }),
  I({ id: 'zamindar', name: 'Zamíndár', rarity: 'BRONZE', tags: ['TRADE'], actions: [], passives: [{ k: 'DAY_GOLD', v: 1 }, { k: 'SHIELD_PER_GOLD', v: 2 }], art: 'coin', flavor: 'Výběrčí daní z úrodných polí.' }),
  I({ id: 'bargir', name: 'Bargír', rarity: 'BRONZE', tags: ['CAVALRY'], cooldown: 2.4, actions: [{ k: 'DMG', v: 6 }], passives: [], art: 'bargir', flavor: 'Jezdec na státním koni.' }),
  I({ id: 'mysore_rocket', name: 'Mysorské rakety', rarity: 'SILVER', tags: ['ARTILLERY'], cooldown: 3, actions: [{ k: 'DMG', v: 7 }, { k: 'BURN', v: 3 }], passives: [{ k: 'CRIT', v: 10 }], art: 'mysore', flavor: 'Železné tubusy, které děsí i Brity.' }),
  I({ id: 'sowar', name: 'Sovár', rarity: 'SILVER', tags: ['CAVALRY'], cooldown: 2.5, actions: [{ k: 'DMG', v: 11 }], passives: [{ k: 'CRIT', v: 20 }], art: 'sowar', flavor: 'Jezdec v zbroji z řetízků.' }),
  I({ id: 'war_elephant', name: 'Válečný slon', rarity: 'GOLD', tags: ['CAVALRY', 'FORT'], cooldown: 4, actions: [{ k: 'DMG', v: 26 }, { k: 'SHIELD', v: 10 }], passives: [{ k: 'MAXHP', v: 40 }], art: 'war_elephant', flavor: 'Živá věž s houfnicí na hřbetě.' }),
  I({ id: 'jewel_treasury', name: 'Klenotnice', rarity: 'GOLD', tags: ['TRADE'], actions: [], passives: [{ k: 'DAY_GOLD', v: 3 }, { k: 'SHIELD_PER_GOLD', v: 2 }], art: 'jewels', flavor: 'Kohinoor a tisíc dalších.' }),
  I({ id: 'great_mughal', name: 'Velký mogul', rarity: 'DIAMOND', tags: ['CAVALRY'], cooldown: 4, actions: [{ k: 'DMG', v: 46 }], passives: [{ k: 'ADJ_TAG_DMG', v: 10, tag: 'CAVALRY' }], art: 'mughal', flavor: 'Pán Paví trůn a sta tisíc jezdců.' }),
  // Aztékové
  I({ id: 'macehualli', name: 'Macehualli', rarity: 'BRONZE', tags: ['INFANTRY', 'MYSTIC'], cooldown: 2, actions: [{ k: 'DMG', v: 5 }], passives: [], art: 'macuahuitl', flavor: 'Obyčejný bojovník s obsidiánem.' }),
  I({ id: 'atlatl', name: 'Atlatl', rarity: 'BRONZE', tags: ['MYSTIC'], cooldown: 2.8, actions: [{ k: 'DMG', v: 6 }, { k: 'POISON', v: 1 }], passives: [], art: 'atlatl', flavor: 'Vrhač oštěpů s hrotem namočeným v jedu.' }),
  I({ id: 'teponaztli', name: 'Teponaztli', rarity: 'BRONZE', tags: ['MYSTIC'], actions: [], passives: [{ k: 'ADJ_TAG_CD', v: 15, tag: 'MYSTIC' }], art: 'slitdrum', flavor: 'Bubny chrámu udávají rytmus boje.' }),
  I({ id: 'eagle_warrior', name: 'Orlí válečník', rarity: 'SILVER', tags: ['MYSTIC'], cooldown: 2.6, actions: [{ k: 'DMG', v: 11 }], passives: [{ k: 'CRIT', v: 15 }], art: 'eagle_warrior', flavor: 'Elita Slunce v pernaté zbroji.' }),
  I({ id: 'skull_rack', name: 'Tzompantli', rarity: 'GOLD', tags: ['MYSTIC'], cooldown: 5, actions: [{ k: 'GROW_ADJ', v: 2 }, { k: 'POISON', v: 3 }], passives: [], art: 'skulls', flavor: 'Bohové žádají oběti.' }),
  // Irokézové
  I({ id: 'tomahawk', name: 'Tomahavk', rarity: 'BRONZE', tags: ['INFANTRY', 'MYSTIC'], cooldown: 2.2, actions: [{ k: 'DMG', v: 6 }], passives: [], art: 'tomahawk', flavor: 'Sekera, která se vrací do ruky.' }),
  I({ id: 'longhouse', name: 'Dlouhý dům', rarity: 'BRONZE', tags: ['FORT'], actions: [], passives: [{ k: 'START_REGEN', v: 1 }, { k: 'MAXHP', v: 30 }], art: 'longhouse', flavor: 'Domov celého klanu.' }),
  I({ id: 'thunderbird', name: 'Hromový pták', rarity: 'DIAMOND', tags: ['MYSTIC'], cooldown: 3.5, actions: [{ k: 'DMG', v: 28 }, { k: 'POISON', v: 6 }], passives: [], art: 'thunderbird', flavor: 'Mávnutí křídel, úder blesku.' }),

  // ================= Neutrální sady (fungují s každým typem) =================
  // Velitelství
  I({ id: 'bugler', name: 'Trubač', rarity: 'BRONZE', tags: [], actions: [], passives: [{ k: 'ADJ_CD', v: 10 }], art: 'bugle', flavor: 'Signál k útoku slyší celé pole.' }),
  I({ id: 'signal_flag', name: 'Signální vlajka', rarity: 'BRONZE', tags: [], actions: [], passives: [{ k: 'ADJ_DMG', v: 3 }], art: 'signal', flavor: 'Rozkazy viditelné přes dým.' }),
  I({ id: 'orderly', name: 'Pobočník', rarity: 'BRONZE', tags: [], cooldown: 4, actions: [{ k: 'CHARGE_ADJ', v: 0.8 }], passives: [], art: 'scroll', flavor: 'Doručí rozkaz dřív, než ho napíšete.' }),
  I({ id: 'staff_officer', name: 'Štábní důstojník', rarity: 'SILVER', tags: [], cooldown: 5, actions: [{ k: 'HASTE_ADJ', v: 2 }], passives: [{ k: 'ADJ_DMG', v: 3 }], art: 'baton', flavor: 'Mapa, kružítko a chladná hlava.' }),
  I({ id: 'war_council', name: 'Válečná rada', rarity: 'GOLD', tags: [], actions: [], passives: [{ k: 'ADJ_DMG', v: 7 }, { k: 'ADJ_CD', v: 10 }], art: 'council', flavor: 'Generálové se konečně shodli.' }),
  // Zásobování a lazaret
  I({ id: 'supply_wagon', name: 'Zásobovací vůz', rarity: 'BRONZE', tags: [], actions: [], passives: [{ k: 'START_SHIELD', v: 14 }, { k: 'MAXHP', v: 15 }], art: 'wagon', flavor: 'Prach, suchary a náhradní boty.' }),
  I({ id: 'field_surgeon', name: 'Ranhojič', rarity: 'BRONZE', tags: [], cooldown: 4, actions: [{ k: 'HEAL', v: 8 }], passives: [], art: 'heart', flavor: 'Pila je nejlepší lék.' }),
  I({ id: 'field_kitchen', name: 'Polní kuchyně', rarity: 'BRONZE', tags: [], actions: [], passives: [{ k: 'START_REGEN', v: 1 }, { k: 'MAXHP', v: 10 }], art: 'cauldron', flavor: 'Armáda pochoduje po žaludku.' }),
  I({ id: 'quartermaster', name: 'Proviantník', rarity: 'SILVER', tags: [], actions: [], passives: [{ k: 'ADJ_SHIELD', v: 6 }, { k: 'BELOW_SHIELD', v: 6 }], art: 'crates', flavor: 'Ví, kde leží každý pytel.' }),
  I({ id: 'apothecary', name: 'Lékárna', rarity: 'GOLD', tags: [], cooldown: 5, actions: [{ k: 'HEAL', v: 16 }, { k: 'CLEANSE', v: 4 }], passives: [], art: 'potion', flavor: 'Protijed na každý jed.' }),
  I({ id: 'fortified_depot', name: 'Opevněné skladiště', rarity: 'GOLD', tags: [], actions: [], passives: [{ k: 'START_SHIELD', v: 45 }, { k: 'MAXHP', v: 60 }], art: 'depot', flavor: 'Zásoby na celé obléhání.' }),
  I({ id: 'grand_hospital', name: 'Invalidovna', rarity: 'DIAMOND', tags: [], cooldown: 4, actions: [{ k: 'HEAL', v: 28 }, { k: 'REGEN', v: 3 }], passives: [], art: 'hospital', flavor: 'Veteráni se vracejí do služby.' }),
  // Zbrojnice
  I({ id: 'flint', name: 'Křesadlo', rarity: 'BRONZE', tags: [], actions: [], passives: [{ k: 'ADJ_CRIT', v: 12 }], art: 'crit', flavor: 'Nový pazourek, jistý výstřel.' }),
  I({ id: 'cartridge_box', name: 'Sumka s náboji', rarity: 'BRONZE', tags: [], actions: [], passives: [{ k: 'ABOVE_DMG', v: 6 }], art: 'cartridges', flavor: 'Papírové náboje, připravené k ruce.' }),
  I({ id: 'powder_horn', name: 'Prachovnice', rarity: 'BRONZE', tags: [], actions: [], passives: [{ k: 'ADJ_DMG', v: 2 }, { k: 'ADJ_CRIT', v: 5 }], art: 'powderhorn', flavor: 'Suchý prach je polovina vítězství.' }),
  I({ id: 'gunsmith', name: 'Zbrojíř', rarity: 'SILVER', tags: [], actions: [], passives: [{ k: 'ADJ_CRIT', v: 15 }, { k: 'ADJ_DMG', v: 3 }], art: 'anvil', flavor: 'Každou zbraň vyladí na míru.' }),
  I({ id: 'rifled_barrels', name: 'Drážkované hlavně', rarity: 'SILVER', tags: [], actions: [], passives: [{ k: 'ADJ_CRIT', v: 22 }], art: 'barrels_rifled', flavor: 'Koule letí rovně a daleko.' }),
  I({ id: 'arms_works', name: 'Zbrojovka', rarity: 'GOLD', tags: [], actions: [], passives: [{ k: 'ADJ_DMG', v: 9 }], art: 'workshop', flavor: 'Komíny kouří dnem i nocí.' }),
  I({ id: 'master_armorer', name: 'Zbrojmistr', rarity: 'GOLD', tags: [], cooldown: 5, actions: [{ k: 'GROW_ADJ', v: 2 }], passives: [], art: 'armor', flavor: 'Brousí čepele i během bitvy.' }),
  // Taktika
  I({ id: 'pocket_watch', name: 'Kapesní hodinky', rarity: 'BRONZE', tags: [], actions: [], passives: [{ k: 'ADJ_CD', v: 10 }], art: 'watch', flavor: 'Každá salva přesně na vteřinu.' }),
  I({ id: 'drill_book', name: 'Cvičební řád', rarity: 'BRONZE', tags: [], actions: [], passives: [{ k: 'ADJ_MULTI', v: 10 }], art: 'manual', flavor: 'Nabít, zamířit, pal – a hned znovu.' }),
  I({ id: 'lucky_coin', name: 'Šťastný tolar', rarity: 'BRONZE', tags: [], actions: [], passives: [{ k: 'ADJ_CRIT', v: 10 }, { k: 'LUCK', v: 3 }], art: 'lucky_coin', flavor: 'Nosí ho v kapse u srdce.' }),
  I({ id: 'semaphore', name: 'Optický telegraf', rarity: 'SILVER', tags: [], actions: [], passives: [{ k: 'ROW_CD', v: 15 }], art: 'semaphore', flavor: 'Rozkazy letí po celém patře rychlostí světla.' }),
  I({ id: 'drillmaster', name: 'Instruktor výcviku', rarity: 'SILVER', tags: [], actions: [], passives: [{ k: 'ADJ_MULTI', v: 14 }, { k: 'ADJ_CD', v: 6 }], art: 'drillmaster', flavor: 'Rekruti z něj mají strach víc než z nepřítele.' }),
  I({ id: 'war_clock', name: 'Věžní hodiny', rarity: 'GOLD', tags: [], actions: [], passives: [{ k: 'ALL_CD', v: 8 }], art: 'tower_clock', flavor: 'Celá pevnost žije v jednom rytmu.' }),
  I({ id: 'grand_tactician', name: 'Velký taktik', rarity: 'GOLD', tags: [], actions: [], passives: [{ k: 'ADJ_MULTI', v: 20 }, { k: 'ADJ_CRIT', v: 12 }], art: 'chess', flavor: 'Vidí bitvu o tři tahy dopředu.' }),
  I({ id: 'art_of_war', name: 'Umění války', rarity: 'DIAMOND', tags: [], actions: [], passives: [{ k: 'ALL_CD', v: 8 }, { k: 'ALL_CRIT', v: 10 }, { k: 'ADJ_MULTI', v: 20 }], art: 'bamboo', flavor: 'Nejvyšší umění je vyhrát dřív, než bitva začne.' }),
  // Odkaz předků – předměty, které rostou s každou bitvou
  I({ id: 'chronicler', name: 'Kronikář', rarity: 'BRONZE', tags: [], actions: [], passives: [{ k: 'MAXHP', v: 12 }, { k: 'GAIN_MAXHP', v: 5 }], art: 'chronicle', flavor: 'Zapisuje každou bitvu – a pevnost roste s legendou.' }),
  I({ id: 'ancestral_wall', name: 'Zeď předků', rarity: 'BRONZE', tags: ['FORT'], cooldown: 4, actions: [{ k: 'SHIELD', v: 8 }], passives: [{ k: 'GAIN_SHIELD', v: 4 }], art: 'ancestral_wall', flavor: 'Každá generace přidá jednu řadu kamenů.' }),
  I({ id: 'field_chaplain', name: 'Polní kaplan', rarity: 'BRONZE', tags: [], cooldown: 4.5, actions: [{ k: 'HEAL', v: 7 }], passives: [{ k: 'GAIN_HEAL', v: 1 }], art: 'chaplain', flavor: 'S každou bitvou zná víc modliteb.' }),
  I({ id: 'war_memorial', name: 'Válečný památník', rarity: 'SILVER', tags: ['FORT'], actions: [], passives: [{ k: 'GAIN_MAXHP', v: 10 }, { k: 'GAIN_SHIELD', v: 4 }], art: 'memorial', flavor: 'Jména padlých dodávají odvahu živým.' }),
  I({ id: 'battle_standard', name: 'Bitevní korouhev', rarity: 'SILVER', tags: ['INFANTRY'], cooldown: 3, actions: [{ k: 'DMG', v: 8 }], passives: [{ k: 'GAIN_DMG', v: 1.5 }], art: 'standard', flavor: 'Každé vítězství přišije na korouhev novou stuhu.' }),
  I({ id: 'trophy_hall', name: 'Síň trofejí', rarity: 'GOLD', tags: ['FORT'], actions: [], passives: [{ k: 'START_SHIELD', v: 20 }, { k: 'GAIN_MAXHP', v: 16 }, { k: 'GAIN_SHIELD', v: 6 }], art: 'trophy_hall', flavor: 'Ukořistěné prapory pod stropem.' }),
  I({ id: 'regimental_hospital', name: 'Plukovní nemocnice', rarity: 'GOLD', tags: [], cooldown: 4, actions: [{ k: 'HEAL', v: 20 }, { k: 'REGEN', v: 1.5 }], passives: [{ k: 'GAIN_HEAL', v: 3 }], art: 'hospital_reg', flavor: 'Zkušení ranhojiči zachrání každým rokem víc mužů.' }),
  I({ id: 'eternal_fortress', name: 'Věčná pevnost', rarity: 'DIAMOND', tags: ['FORT'], cooldown: 5, actions: [{ k: 'SHIELD', v: 34 }], passives: [{ k: 'GAIN_SHIELD', v: 9 }, { k: 'GAIN_MAXHP', v: 22 }], art: 'eternal', flavor: 'Nikdy nepadla – a každým obléháním sílí.' }),
  // Štěstí (hospodářství, funguje i z batohu)
  I({ id: 'horseshoe', name: 'Podkova pro štěstí', rarity: 'BRONZE', tags: ['TRADE'], actions: [], passives: [{ k: 'LUCK', v: 4 }], art: 'horseshoe', flavor: 'Přibitá nad branou. Funguje i z batohu.' }),
  I({ id: 'fortune_teller', name: 'Věštkyně', rarity: 'SILVER', tags: ['TRADE'], actions: [], passives: [{ k: 'LUCK', v: 7 }, { k: 'DAY_XP', v: 1 }], art: 'crystal', flavor: 'V křišťálové kouli vidí zítřejší trh. Funguje i z batohu.' }),
  I({ id: 'royal_arsenal', name: 'Královská zbrojnice', rarity: 'DIAMOND', tags: [], actions: [], passives: [{ k: 'GLOBAL_DMG_PCT', v: 10 }, { k: 'ADJ_CRIT', v: 15 }], art: 'arsenal_royal', flavor: 'Zbraně pro celou armádu.' }),
];

/** Vzácnější předměty jsou za svou cenu silnější */
// Vzácnost neznamená mnohonásobně vyšší čísla: vzácnější předměty mají hlavně
// lepší škálování hvězdami (viz STAR_FLAT), silnější synergie a nové schopnosti na ★★/★★★.
export const RARITY_POWER: Record<Rarity, number> = { BRONZE: 1, SILVER: 1.05, GOLD: 1, DIAMOND: 0.82 };
const SCALE_ACT = new Set(['DMG', 'SHIELD', 'HEAL', 'BURN', 'POISON', 'REGEN', 'GROW', 'GROW_ADJ']);
const SCALE_PAS = new Set(['ADJ_DMG', 'ADJ_TAG_DMG', 'ADJ_SHIELD', 'ABOVE_DMG', 'BELOW_SHIELD', 'TAG_COUNT_DMG', 'TAG_COUNT_SHIELD', 'NATION_DMG', 'MAXHP', 'START_SHIELD', 'START_REGEN']);

/** Synergie národních předmětů: Bratrství uvnitř národa, mosty přes typy jednotek k ostatním národům */
const SYNERGY: Record<string, ItemPassive[]> = {
  musketeer: [{ k: 'NATION_DMG', v: 2 }],
  stone_wall: [{ k: 'TAG_COUNT_SHIELD', v: 3, tag: 'INFANTRY' }],
  fluyt: [{ k: 'TAG_COUNT_DMG', v: 2, tag: 'TRADE' }],
  caravel: [{ k: 'NATION_DMG', v: 2 }],
  navigator: [{ k: 'LUCK', v: 3 }],
  dragoon: [{ k: 'NATION_DMG', v: 2 }],
  rodelero: [{ k: 'NATION_DMG', v: 1.5 }],
  pikeman: [{ k: 'TAG_COUNT_SHIELD', v: 1.5, tag: 'INFANTRY' }],
  lancer: [{ k: 'TAG_COUNT_DMG', v: 2, tag: 'CAVALRY' }],
  grenzer: [{ k: 'NATION_DMG', v: 2 }],
  palisade: [{ k: 'TAG_COUNT_SHIELD', v: 2, tag: 'FORT' }],
  engineer: [{ k: 'ADJ_NATION_CD', v: 10 }],
  scout: [{ k: 'ADJ_TAG_CD', v: 10, tag: 'CAVALRY' }],
  voltigeur: [{ k: 'NATION_DMG', v: 1.5 }],
  coureur: [{ k: 'NATION_DMG', v: 1 }],
  militia: [{ k: 'TAG_COUNT_DMG', v: 1, tag: 'INFANTRY' }],
  strelets: [{ k: 'NATION_DMG', v: 2 }],
  outpost: [{ k: 'ADJ_NATION_CD', v: 8 }],
  powder_keg: [{ k: 'ADJ_TAG_DMG', v: 4, tag: 'ARTILLERY' }],
  carolean: [{ k: 'NATION_DMG', v: 1.5 }],
  leather_gun: [{ k: 'NATION_DMG', v: 2 }],
  azap: [{ k: 'TAG_COUNT_DMG', v: 1, tag: 'INFANTRY' }],
  sipahi: [{ k: 'NATION_DMG', v: 2 }],
  janissary: [{ k: 'TAG_COUNT_DMG', v: 3, tag: 'ARTILLERY' }],
  dervish: [{ k: 'ADJ_NATION_CD', v: 10 }],
  fusilier: [{ k: 'NATION_DMG', v: 2 }],
  uhlan: [{ k: 'NATION_DMG', v: 2 }],
  regimental_flag: [{ k: 'ADJ_NATION_CD', v: 8 }],
  ashigaru: [{ k: 'NATION_DMG', v: 2 }],
  ninja: [{ k: 'ADJ_TAG_CRIT', v: 12, tag: 'INFANTRY' }],
  fire_lance: [{ k: 'NATION_DMG', v: 1.5 }],
  spiked_palisade: [{ k: 'TAG_COUNT_SHIELD', v: 1.5, tag: 'FORT' }],
  banner_army: [{ k: 'ADJ_NATION_CD', v: 10 }],
  camel_rider: [{ k: 'NATION_DMG', v: 2 }],
  bargir: [{ k: 'TAG_COUNT_DMG', v: 1.5, tag: 'CAVALRY' }],
  macehualli: [{ k: 'NATION_DMG', v: 2 }],
  atlatl: [{ k: 'NATION_DMG', v: 1.5 }],
  tomahawk: [{ k: 'NATION_DMG', v: 2 }],
  shaman: [{ k: 'ADJ_TAG_CD', v: 10, tag: 'MYSTIC' }],
  longhouse: [{ k: 'ADJ_NATION_CD', v: 8 }],
};

function scaleRarity(d00: ItemDef): ItemDef {
  const d0 = HOOKS[d00.id] ? { ...d00, hooks: HOOKS[d00.id] } : d00;
  const d = SYNERGY[d0.id] ? { ...d0, passives: [...d0.passives, ...SYNERGY[d0.id]] } : d0;
  const m = RARITY_POWER[d.rarity];
  if (m === 1) return d;
  const r = (v: number) => (v < 10 ? Math.round(v * m * 2) / 2 : Math.round(v * m));
  return {
    ...d,
    actions: d.actions.map((a) => (SCALE_ACT.has(a.k) ? { ...a, v: r(a.v) } : a)),
    passives: d.passives.map((p) => (SCALE_PAS.has(p.k) ? { ...p, v: r(p.v) } : p)),
  };
}
export const ITEMS: ItemDef[] = RAW_ITEMS.map(scaleRarity);

/** Rozdělení ceny předmětu do surovin podle typu (v „jednotkách“; 1 zlatý = 2 jednotky) */
const COST_SPLIT: [Tag | 'NONE', Partial<Record<'FOOD' | 'WOOD' | 'STONE' | 'GOLD', number>>][] = [
  ['FORT', { STONE: 0.6, WOOD: 0.4 }],
  ['ARTILLERY', { WOOD: 0.5, GOLD: 0.5 }],
  ['NAVAL', { WOOD: 0.7, GOLD: 0.3 }],
  ['CAVALRY', { FOOD: 0.6, GOLD: 0.4 }],
  ['INFANTRY', { FOOD: 0.6, WOOD: 0.4 }],
  ['MYSTIC', { FOOD: 0.7, WOOD: 0.3 }],
  ['TRADE', { WOOD: 0.6, STONE: 0.4 }],
  ['NONE', { WOOD: 0.5, GOLD: 0.5 }],
];
export const GOLD_UNITS = 2;

export function itemCostRes(def: ItemDef): Partial<Record<'FOOD' | 'WOOD' | 'STONE' | 'GOLD', number>> {
  if (def.potion) return { GOLD: def.potion.price };
  const units = RARITY_COST[def.rarity] * 3;
  const split = (COST_SPLIT.find(([t]) => t !== 'NONE' && def.tags.includes(t)) ?? COST_SPLIT[COST_SPLIT.length - 1])[1];
  const out: Partial<Record<'FOOD' | 'WOOD' | 'STONE' | 'GOLD', number>> = {};
  for (const [r, w] of Object.entries(split) as ['FOOD' | 'WOOD' | 'STONE' | 'GOLD', number][]) {
    const u = units * w;
    out[r] = r === 'GOLD' ? Math.max(1, Math.round(u / GOLD_UNITS)) : Math.max(1, Math.round(u));
  }
  return out;
}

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
  PT('vial_powder', 'Lahvička prachu', 'vial_red', 'DMG', 4, 3, 'BRONZE', 'Jemnější prach, silnější rána.'),
  PT('vial_aim', 'Lahvička přesnosti', 'vial_yellow', 'CRIT', 10, 3, 'BRONZE', 'Oko ostřílené jako jestřáb.'),
  PT('vial_walls', 'Lahvička hradeb', 'vial_grey', 'SHIELD', 8, 3, 'BRONZE', 'Malta, která tuhne v kámen.'),
  PT('vial_balm', 'Lahvička balzámu', 'vial_green', 'HEAL', 6, 3, 'BRONZE', 'Hojí rány i na hradbách.'),
  PT('tonic_haste', 'Tonikum rychlosti', 'vial_blue', 'CD', 8, 5, 'SILVER', 'Ruce nabíjejí samy.'),
  PT('alliance_seal', 'Pečeť spojenectví', 'seal', 'SEAL', 1, 5, 'SILVER', 'Smlouva zpečetěná voskem a krví.'),
  PT('lucky_draught', 'Lektvar štěstí', 'vial_clover', 'LUCKY', 2, 3, 'BRONZE', 'Kdo se napije, tomu trh přeje.'),
  PT('cloud_vial', 'Lahvička mraku', 'vial_cloud', 'REROLLS', 3, 2, 'BRONZE', 'Trhovci zapomenou, co nabízeli.'),
  PT('voucher', 'Kupecká směnka', 'voucher', 'VOUCHER', 1, 8, 'SILVER', 'Podpis kupce platí víc než zlato.'),
  PT('home_brew', 'Domácí pálenka', 'home_brew', 'BREW', 2, 4, 'SILVER', 'Nikdo neví, co v ní je. Ani ten, kdo ji pálil.'),
  PT('mirror_drops', 'Zrcadlové kapky', 'mirror_drops', 'MIRROR', 2, 5, 'SILVER', 'Kápněte na zboží a trh uvidí dvojmo.'),
  PT('blood_flask', 'Lahvička krve', 'vial_blood', 'BLEED', 2, 4, 'BRONZE', 'Kdo krvácí, toho bolí každá rána.'),
  PT('shock_vial', 'Lahvička blesku', 'vial_shock', 'SHOCK', 3, 4, 'BRONZE', 'Leydenská láhev plná bouřky.'),
  PT('fire_bottle', 'Láhev ohně', 'vial_fire', 'BURN', 3, 4, 'BRONZE', 'Řecký oheň v hliněné láhvi.'),
  PT('venom_flask', 'Baňka jedu', 'vial_venom', 'POISON', 3, 4, 'BRONZE', 'Šíp namočený do této baňky nikdy neminul.'),
  PT('phantom_brew', 'Přízračný nápoj', 'vial_phantom', 'MULTI', 1, 14, 'GOLD', 'Kdo ho vypije, je na dvou místech zároveň.'),
  PT('time_tonic', 'Časové tonikum', 'vial_time', 'CDSEC', 0.5, 6, 'SILVER', 'Hodinář by záviděl.'),
  PT('vampire_essence', 'Upíří esence', 'vial_vampire', 'LIFESTEAL', 1, 8, 'GOLD', 'Esence: předmět léčí polovinu poškození, které způsobí.'),
  PT('mirror_elixir', 'Zrcadlový elixír', 'vial_mirror', 'COPY', 1, 9, 'GOLD', 'Dvojník do batohu, jen bez hvězd.'),
  PT('morph_vial', 'Proměnná lahvička', 'vial_morph', 'MORPH', 1, 3, 'BRONZE', 'Z pěšáka husar, z husara dělo – kdo ví.'),
  PT('gold_plating', 'Pozlacení', 'plating', 'PLATING', 1, 4, 'SILVER', 'Zlato na kabátci zvedá cenu.'),
  PT('appear_potion', 'Lektvar přízně', 'vial_appear', 'APPEAR', 1, 3, 'BRONZE', 'Trh si vás zapamatuje.'),
  PT('gold_vial', 'Lahvička zlata', 'vial_gold', 'GOLD', 8, 4, 'BRONZE', 'Tekuté zlato – opravdu.'),
  PT('xp_vial', 'Lahvička zkušeností', 'vial_xp', 'XP', 8, 4, 'BRONZE', 'Válečné paměti v kapkách.'),
  PT('health_vial', 'Lahvička životů', 'vial_health', 'MAXHP', 60, 4, 'BRONZE', 'Hradby rostou do výšky.'),
  PT('excellence_flask', 'Baňka hojnosti', 'vial_income', 'INCOME', 2, 9, 'GOLD', 'Kupci se vracejí každý den.'),
  PT('liquid_knowledge', 'Tekuté vědění', 'vial_level', 'LEVEL', 1, 14, 'DIAMOND', 'Celá akademie v jedné lahvi.'),
  PT('liquid_luck', 'Tekuté štěstí', 'vial_luck', 'LUCK', 3, 5, 'SILVER', 'Natrvalo +3 % štěstí.'),
  PT('crown_brew', 'Korunní elixír', 'crown_brew', 'STAR', 1, 10, 'DIAMOND', 'Dar od krále pro nejlepší pluk.'),
];

/** Truhly z metropole (nejsou v obchodě; získáte je za každou novou úroveň) */
export const CHESTS: ItemDef[] = (['BRONZE', 'SILVER', 'GOLD', 'DIAMOND'] as Rarity[]).map((r) => ({
  id: `chest_${r.toLowerCase()}`,
  name: `${RARITY_LABEL[r].replace(/ý$/, 'á')} truhla`,
  rarity: r,
  tags: [],
  actions: [],
  passives: [],
  art: 'chest',
  flavor: 'Zásilka z metropole. Otevřete ji a vyberte si 1 ze 3 předmětů – nebo ji prodejte za plnou cenu.',
  chest: r,
}));

export const ITEM_MAP: Record<string, ItemDef> = Object.fromEntries([...ITEMS, ...CHESTS, ...POTIONS].map((i) => [i.id, i]));


/** Každý národ má vlastní sadu 8 předmětů (3 bronzové, 2 stříbrné, 2 zlaté, 1 diamantový) */
export const NATION_SETS: Record<string, string[]> = {
  britain: ['musketeer', 'sandbags', 'recruit', 'line_infantry', 'stone_wall', 'royal_guard', 'volley_line', 'rifleman'],
  netherlands: ['market', 'fluyt', 'polder_dyke', 'trading_post', 'treasurer', 'bank', 'admiral', 'amsterdam_exchange'],
  portugal: ['caravel', 'school', 'navigator', 'frigate', 'harbor', 'galleon', 'privateer', 'ship_of_line'],
  spain: ['pikeman', 'dragoon', 'rodelero', 'lancer', 'tercio', 'conquistador', 'mercenary_camp', 'legend_general'],
  habsburg: ['palisade', 'frontier_fort', 'grenzer', 'engineer', 'sally_port', 'cuirassier', 'bastion', 'citadel'],
  france: ['scout', 'voltigeur', 'coureur', 'hussar', 'grenadier', 'old_guard', 'canister', 'grand_battery'],
  russia: ['militia', 'strelets', 'outpost', 'veteran_company', 'unicorn_gun', 'cossack', 'general_winter', 'tsar_cannon'],
  sweden: ['powder_keg', 'carolean', 'leather_gun', 'falconet', 'gun_crew', 'culverin', 'powder_magazine', 'lion_of_north'],
  ottoman: ['azap', 'sipahi', 'dervish', 'janissary', 'war_drum', 'mortar', 'great_bombard', 'grand_vizier'],
  prussia: ['fusilier', 'uhlan', 'regimental_flag', 'drill_sergeant', 'skirmisher', 'death_head_hussar', 'potsdam_giants', 'old_fritz'],
  japan: ['ashigaru', 'teppo', 'ninja', 'samurai', 'yumi', 'daimyo', 'atakebune', 'shogun'],
  china: ['spiked_palisade', 'fire_lance', 'repeating_crossbow', 'rocket_cart', 'banner_army', 'war_junk', 'casemate', 'iron_bulwark'],
  mughal: ['camel_rider', 'zamindar', 'bargir', 'mysore_rocket', 'sowar', 'war_elephant', 'jewel_treasury', 'great_mughal'],
  aztec: ['macehualli', 'atlatl', 'teponaztli', 'jaguar_warrior', 'eagle_warrior', 'fire_dance', 'skull_rack', 'sun_temple'],
  iroquois: ['shaman', 'tomahawk', 'longhouse', 'poison_arrows', 'sacred_grove', 'war_chief', 'spirit_totem', 'thunderbird'],
};
/** Neutrální sady – volitelné, předměty posilují sousedy jakéhokoli typu */
export const NEUTRAL_SETS: Record<string, { name: string; art: string; desc: string; items: string[] }> = {
  'n:command': { name: 'Velitelství', art: 'flag', desc: 'Zrychlení, poškození a spouštění sousedů – hodí se ke každé armádě.', items: ['bugler', 'signal_flag', 'orderly', 'spyglass', 'staff_officer', 'church_bell', 'war_council', 'home_city_banner'] },
  'n:supply': { name: 'Zásobování a lazaret', art: 'tent', desc: 'Léčení, štíty a životy pro odolnější pevnost.', items: ['supply_wagon', 'field_surgeon', 'field_kitchen', 'field_hospital', 'quartermaster', 'apothecary', 'fortified_depot', 'grand_hospital'] },
  'n:tactics': { name: 'Taktika', art: 'hourglass', desc: 'Rychlejší časovače, opakované výstřely a kritické zásahy pro sousedy i celou pevnost.', items: ['pocket_watch', 'drill_book', 'lucky_coin', 'semaphore', 'drillmaster', 'war_clock', 'grand_tactician', 'art_of_war'] },
  'n:legacy': { name: 'Odkaz předků', art: 'trophy_hall', desc: 'Předměty, které po každé bitvě v pevnosti trvale rostou – víc životů, štítu, léčení i poškození.', items: ['chronicler', 'ancestral_wall', 'field_chaplain', 'war_memorial', 'battle_standard', 'trophy_hall', 'regimental_hospital', 'eternal_fortress'] },
  'n:arms': { name: 'Zbrojnice', art: 'swords', desc: 'Kritické zásahy a vyšší poškození pro sousední předměty.', items: ['flint', 'cartridge_box', 'powder_horn', 'gunsmith', 'rifled_barrels', 'arms_works', 'master_armorer', 'royal_arsenal'] },
};
/** Hospodářské stavby jsou společné všem */
export const COMMON_ITEMS = new Set(['farm', 'lumber_camp', 'quarry', 'house', 'mill', 'gold_mine', 'town_center', 'horseshoe', 'fortune_teller']);
export const ITEM_NATION: Record<string, string> = Object.fromEntries([
  ...Object.entries(NATION_SETS).flatMap(([n, ids]) => ids.map((id) => [id, n])),
  ...Object.entries(NEUTRAL_SETS).flatMap(([n, set]) => set.items.map((id) => [id, n])),
]);
export const MIN_POOL = 8;

/** Násobek hodnot podle hvězd – vzácnější předměty škálují hvězdami lépe */
export const STAR_FLAT: Record<Rarity, [number, number, number]> = { BRONZE: [1, 2, 3.5], SILVER: [1, 2, 4], GOLD: [1, 2.2, 4.5], DIAMOND: [1, 2.5, 5.5] };
export const STAR_PCT: Record<Rarity, [number, number, number]> = { BRONZE: [1, 1.4, 1.8], SILVER: [1, 1.5, 2], GOLD: [1, 1.6, 2.2], DIAMOND: [1, 1.7, 2.5] };
export function starMult(star: number, kind: 'flat' | 'pct' | 'dur', rarity: Rarity = 'SILVER'): number {
  const i = Math.max(0, Math.min(2, star - 1));
  return kind === 'flat' ? STAR_FLAT[rarity][i] : STAR_PCT[rarity][i];
}

// ---------------------------------------------------------------------------
// Nové schopnosti na ★★ a ★★★ (jako v Oaken Tower: vylepšení není jen větší číslo)
// ---------------------------------------------------------------------------

const ECON_KINDS = new Set(['DAY_GOLD', 'DAY_XP', 'GATHER', 'VILLAGERS', 'SHIELD_PER_GOLD', 'LUCK']);
const r1 = (v: number) => Math.max(1, Math.round(v));

/** Obecné pravidlo pro schopnosti získané hvězdami (pokud předmět nemá vlastní) */
function genericUpgrades(def: ItemDef): Partial<Record<2 | 3, StarUpgrade>> {
  const act = (k: string) => def.actions.filter((a) => a.k === k).reduce((s, a) => s + a.v, 0);
  const hasP = (k: string) => def.passives.some((p) => p.k === k);
  const has = (k: string) => def.actions.some((a) => a.k === k);
  const tag = (t: Tag) => def.tags.includes(t);
  if (has('DMG')) {
    const dmg = act('DMG');
    const two: StarUpgrade = hasP('CRIT') ? { passives: [{ k: 'MULTI', v: 10 }] } : { passives: [{ k: 'CRIT', v: 10 }] };
    let three: StarUpgrade;
    if (tag('ARTILLERY')) three = { actions: [{ k: 'BURN', v: r1(dmg * 0.08) }] };
    else if (tag('CAVALRY')) three = { actions: [{ k: 'GROW', v: Math.max(0.5, Math.round(dmg * 0.06 * 2) / 2) }] };
    else if (tag('MYSTIC')) three = { actions: [{ k: 'POISON', v: r1(dmg * 0.07) }] };
    else if (tag('NAVAL') || tag('FORT')) three = { actions: [{ k: 'SHIELD', v: r1(dmg * 0.3) }] };
    else three = hasP('MULTI') ? { passives: [{ k: 'CRIT', v: 15 }] } : { passives: [{ k: 'MULTI', v: 15 }] };
    return { 2: two, 3: three };
  }
  if (has('SHIELD')) {
    const sh = act('SHIELD');
    return { 2: { passives: [{ k: 'START_SHIELD', v: r1(sh * 0.5) }] }, 3: has('BASH') ? { passives: [{ k: 'ADJ_SHIELD', v: r1(sh * 0.2) }] } : { actions: [{ k: 'BASH', v: 10 }] } };
  }
  if (has('HEAL') || has('REGEN')) {
    return { 2: { passives: [{ k: 'START_REGEN', v: r1(act('HEAL') / 8 + act('REGEN')) }] }, 3: { actions: [{ k: 'CLEANSE', v: 3 }], passives: [{ k: 'MAXHP', v: 20 }] } };
  }
  if (has('BURN') || has('POISON')) return { 2: { passives: [{ k: 'MULTI', v: 10 }] }, 3: { actions: [{ k: 'SLOW', v: 1 }] } };
  if (def.actions.length) return { 2: { passives: [{ k: 'ADJ_CD', v: 5 }] }, 3: { passives: [{ k: 'ADJ_MULTI', v: 10 }] } };
  if (def.passives.length && def.passives.every((p) => ECON_KINDS.has(p.k))) return { 2: { passives: [{ k: 'LUCK', v: 2 }] }, 3: { passives: [{ k: 'LUCK', v: 3 }] } };
  if (def.passives.length) return { 2: { passives: [{ k: 'MAXHP', v: 20 }] }, 3: { passives: [{ k: 'ROW_CD', v: 5 }] } };
  return {};
}

const upCache = new Map<string, Partial<Record<2 | 3, StarUpgrade>>>();
export function starUpgrades(def: ItemDef): Partial<Record<2 | 3, StarUpgrade>> {
  if (def.chest) return {};
  let u = upCache.get(def.id);
  if (!u) {
    u = def.upgrades ?? genericUpgrades(def);
    upCache.set(def.id, u);
  }
  return u;
}

function mergeActions(base: ItemAction[], extra: ItemAction[] = []): ItemAction[] {
  const out = base.map((a) => ({ ...a }));
  for (const e of extra) {
    const same = out.find((a) => a.k === e.k && a.tag === e.tag);
    if (same) same.v += e.v;
    else out.push({ ...e });
  }
  return out;
}
function mergePassives(base: ItemPassive[], extra: ItemPassive[] = []): ItemPassive[] {
  const out = base.map((p) => ({ ...p }));
  for (const e of extra) {
    const same = out.find((p) => p.k === e.k && p.tag === e.tag && p.res === e.res);
    if (same) same.v += e.v;
    else out.push({ ...e });
  }
  return out;
}

const starDefCache = new Map<string, ItemDef>();
/** Předmět včetně schopností odemčených hvězdami */
export function defAtStar(def: ItemDef, star: number): ItemDef {
  if (star <= 1 || def.chest) return def;
  const key = `${def.id}|${star}`;
  let d = starDefCache.get(key);
  if (!d) {
    const up = starUpgrades(def);
    let actions = mergeActions(def.actions, up[2]?.actions);
    let passives = mergePassives(def.passives, up[2]?.passives);
    if (star >= 3) {
      actions = mergeActions(actions, up[3]?.actions);
      passives = mergePassives(passives, up[3]?.passives);
    }
    d = { ...def, actions, passives };
    starDefCache.set(key, d);
  }
  return d;
}

export function itemCost(itemId: string): number {
  return RARITY_COST[ITEM_MAP[itemId].rarity];
}

/** Počet základních kopií v předmětu dané hvězdy */
export function copiesOf(star: number): number {
  return star === 1 ? 1 : star === 2 ? 3 : 9;
}

const GROW_KINDS = new Set(['VETERAN', 'GAIN_MAXHP', 'GAIN_SHIELD', 'GAIN_HEAL', 'GAIN_DMG']);
/** Předmět si pamatuje počet bitev v pevnosti (Veterán, Odkaz předků) */
export function growsWithBattles(def: ItemDef): boolean {
  return def.passives.some((p) => GROW_KINDS.has(p.k));
}
