// Předměty pevnosti – doba střelného prachu (vlastní obsah)
import type { ItemDef, Rarity, SlotType, Tag } from '../types/game';

export const RARITY_COST: Record<Rarity, number> = { BRONZE: 3, SILVER: 6, GOLD: 10, DIAMOND: 16 };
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
};

const I = (d: ItemDef) => d;

const RAW_ITEMS: ItemDef[] = [
  // ---------------- Pěchota ----------------
  I({ id: 'militia', name: 'Domobrana', rarity: 'BRONZE', tags: ['INFANTRY'], cooldown: 2, actions: [{ k: 'DMG', v: 6 }], passives: [], art: 'pitchfork', flavor: 'Sedláci s vidlemi a odhodláním.' }),
  I({ id: 'musketeer', name: 'Mušketýr', rarity: 'BRONZE', tags: ['INFANTRY'], cooldown: 3, actions: [{ k: 'DMG', v: 12 }], passives: [], art: 'musket', flavor: 'Nabít, zamířit, pal!' }),
  I({ id: 'pikeman', name: 'Pikenýr', rarity: 'BRONZE', tags: ['INFANTRY', 'FORT'], cooldown: 2.5, actions: [{ k: 'DMG', v: 5 }, { k: 'SHIELD', v: 7 }], passives: [], art: 'pike', flavor: 'Les kopí zastaví i jízdu.' }),
  I({ id: 'grenadier', name: 'Granátník', rarity: 'SILVER', tags: ['INFANTRY'], cooldown: 4, actions: [{ k: 'DMG', v: 16 }, { k: 'BURN', v: 3 }], passives: [], art: 'grenade', flavor: 'Doutnák, hod, výbuch.' }),
  I({ id: 'skirmisher', name: 'Ostrostřelec', rarity: 'SILVER', tags: ['INFANTRY'], cooldown: 2.5, actions: [{ k: 'DMG', v: 10 }], passives: [{ k: 'CRIT', v: 25 }], art: 'rifle', flavor: 'Míří na důstojníky.' }),
  I({ id: 'line_infantry', name: 'Řadová pěchota', rarity: 'SILVER', tags: ['INFANTRY'], cooldown: 3, actions: [{ k: 'DMG', v: 9 }], passives: [{ k: 'TAG_COUNT_DMG', v: 3, tag: 'INFANTRY' }], art: 'tricorn', flavor: 'Čím delší linie, tím ničivější salva.' }),
  I({ id: 'drill_sergeant', name: 'Seržant drilu', rarity: 'SILVER', tags: ['INFANTRY'], actions: [], passives: [{ k: 'ADJ_TAG_CD', v: 20, tag: 'INFANTRY' }], art: 'whistle', flavor: 'Rychleji, vy líná chátro!' }),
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
  I({ id: 'field_hospital', name: 'Polní lazaret', rarity: 'SILVER', tags: ['FORT'], cooldown: 4, actions: [{ k: 'HEAL', v: 22 }], passives: [], art: 'tent', flavor: 'Obvazy, pila a modlitba.' }),
  I({ id: 'engineer', name: 'Ženista', rarity: 'SILVER', tags: ['FORT'], cooldown: 4, actions: [{ k: 'CHARGE_ADJ', v: 1 }, { k: 'SHIELD', v: 9 }], passives: [], art: 'hammer', flavor: 'Opraví, co se dá, a rychle.' }),
  I({ id: 'bastion', name: 'Bastion', rarity: 'GOLD', tags: ['FORT'], actions: [], passives: [{ k: 'MAXHP', v: 150 }, { k: 'START_SHIELD', v: 40 }, { k: 'BELOW_SHIELD', v: 10 }], art: 'star_fort', flavor: 'Hvězdicová pevnost bez slepých úhlů.' }),
  I({ id: 'citadel', name: 'Citadela', rarity: 'DIAMOND', tags: ['FORT'], cooldown: 5, actions: [{ k: 'SHIELD', v: 65 }], passives: [{ k: 'ADJ_SHIELD', v: 15 }], art: 'citadel', flavor: 'Srdce každé kolonie.' }),

  // ---------------- Obchod ----------------
  I({ id: 'market', name: 'Tržiště', rarity: 'BRONZE', tags: ['TRADE'], actions: [], passives: [{ k: 'DAY_GOLD', v: 1 }], art: 'stall', flavor: 'Funguje i z batohu.' }),
  I({ id: 'school', name: 'Kolej', rarity: 'BRONZE', tags: ['TRADE'], actions: [], passives: [{ k: 'DAY_XP', v: 1 }], art: 'book', flavor: 'Vzdělaní důstojníci, lepší velení. Funguje i z batohu.' }),
  I({ id: 'trading_post', name: 'Obchodní stanice', rarity: 'SILVER', tags: ['TRADE'], actions: [], passives: [{ k: 'DAY_GOLD', v: 2 }], art: 'trading_post', flavor: 'Kožešiny za olovo. Funguje i z batohu.' }),
  I({ id: 'treasurer', name: 'Pokladník', rarity: 'SILVER', tags: ['TRADE', 'FORT'], actions: [], passives: [{ k: 'SHIELD_PER_GOLD', v: 3 }], art: 'chest', flavor: 'Zlato v truhle chrání lépe než zeď.' }),
  I({ id: 'bank', name: 'Banka', rarity: 'GOLD', tags: ['TRADE'], actions: [], passives: [{ k: 'DAY_GOLD', v: 4 }], art: 'bank', flavor: 'Úvěr na válku. Funguje i z batohu.' }),
  I({ id: 'mercenary_camp', name: 'Žoldnéřský tábor', rarity: 'GOLD', tags: ['TRADE', 'INFANTRY'], cooldown: 3, actions: [{ k: 'DMG', v: 22 }], passives: [{ k: 'DAY_GOLD', v: 1 }], art: 'coins_sword', flavor: 'Bojují, dokud se platí.' }),

  // ---------------- Loďstvo ----------------
  I({ id: 'caravel', name: 'Karavela', rarity: 'BRONZE', tags: ['NAVAL'], cooldown: 3, actions: [{ k: 'DMG', v: 7 }, { k: 'HEAL', v: 3 }], passives: [], art: 'caravel', flavor: 'Malá loď, velké objevy.' }),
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
  I({ id: 'bomb_ketch', name: 'Bombardovací keč', rarity: 'SILVER', tags: ['NAVAL', 'ARTILLERY'], cooldown: 4.5, actions: [{ k: 'DMG', v: 14 }, { k: 'BURN', v: 3 }], passives: [], art: 'mortar', flavor: 'Moždíř na palubě malé lodi.' }),
  I({ id: 'admiral', name: 'Admirál', rarity: 'GOLD', tags: ['NAVAL'], cooldown: 6, actions: [{ k: 'TRIGGER_ADJ', v: 1, tag: 'NAVAL' }], passives: [{ k: 'ADJ_TAG_DMG', v: 8, tag: 'NAVAL' }], art: 'spyglass', flavor: 'Signální vlajky: celá flotila, pal!' }),
  // ---------------- Protiútok (poškození podle štítu) ----------------
  I({ id: 'spiked_palisade', name: 'Ostnatá palisáda', rarity: 'BRONZE', tags: ['FORT'], cooldown: 3, actions: [{ k: 'SHIELD', v: 8 }, { k: 'BASH', v: 15 }], passives: [], art: 'palisade', flavor: 'Kdo se opře, ten krvácí.' }),
  I({ id: 'sally_port', name: 'Výpadová brána', rarity: 'SILVER', tags: ['FORT', 'INFANTRY'], cooldown: 3.5, actions: [{ k: 'SHIELD', v: 10 }, { k: 'BASH', v: 30 }], passives: [], art: 'fort', flavor: 'Brána se otevře jen na okamžik – a z ní vyrazí šik.' }),
  I({ id: 'casemate', name: 'Kasematní baterie', rarity: 'GOLD', tags: ['FORT', 'ARTILLERY'], cooldown: 4, actions: [{ k: 'SHIELD', v: 16 }, { k: 'BASH', v: 50 }], passives: [], art: 'battery', flavor: 'Děla ukrytá za metry kamene.' }),
  I({ id: 'iron_bulwark', name: 'Železný val', rarity: 'DIAMOND', tags: ['FORT'], cooldown: 4.5, actions: [{ k: 'SHIELD', v: 30 }, { k: 'BASH', v: 70 }], passives: [{ k: 'ADJ_SHIELD', v: 8 }], art: 'citadel', flavor: 'Hradba, která vrací úder.' }),
  // ---------------- Veteráni (sílí s každou bitvou) ----------------
  I({ id: 'recruit', name: 'Rekrut', rarity: 'BRONZE', tags: ['INFANTRY'], cooldown: 3, actions: [{ k: 'DMG', v: 5 }], passives: [{ k: 'VETERAN', v: 12 }], art: 'tricorn', flavor: 'Dnes zelenáč, zítra legenda.' }),
  I({ id: 'frontier_fort', name: 'Pohraniční srub', rarity: 'BRONZE', tags: ['FORT'], cooldown: 5, actions: [{ k: 'SHIELD', v: 15 }], passives: [{ k: 'VETERAN', v: 12 }], art: 'palisade', flavor: 'Každá zima přidá další kládu.' }),
  I({ id: 'veteran_company', name: 'Veteránská rota', rarity: 'SILVER', tags: ['INFANTRY'], cooldown: 3.5, actions: [{ k: 'DMG', v: 11 }], passives: [{ k: 'VETERAN', v: 11 }], art: 'bearskin', flavor: 'Jizvy jsou jejich medaile.' }),
  I({ id: 'sacred_grove', name: 'Posvátný háj', rarity: 'SILVER', tags: ['MYSTIC'], cooldown: 5.5, actions: [{ k: 'POISON', v: 3 }, { k: 'REGEN', v: 1 }], passives: [{ k: 'VETERAN', v: 12 }], art: 'herbs', flavor: 'Stromy pamatují každou bitvu.' }),
  I({ id: 'old_guard', name: 'Stará garda', rarity: 'GOLD', tags: ['INFANTRY'], cooldown: 4, actions: [{ k: 'DMG', v: 26 }], passives: [{ k: 'VETERAN', v: 10 }, { k: 'CRIT', v: 10 }], art: 'swords', flavor: 'Garda umírá, ale nevzdává se.' }),
  I({ id: 'privateer', name: 'Korzár', rarity: 'GOLD', tags: ['NAVAL', 'TRADE'], cooldown: 4.5, actions: [{ k: 'DMG', v: 22 }], passives: [{ k: 'VETERAN', v: 9 }, { k: 'DAY_GOLD', v: 1 }], art: 'anchor', flavor: 'Kořist roste s každou plavbou.' }),
  I({ id: 'legend_general', name: 'Legendární generál', rarity: 'DIAMOND', tags: ['INFANTRY', 'CAVALRY'], cooldown: 4, actions: [{ k: 'DMG', v: 42 }, { k: 'GROW', v: 2 }], passives: [{ k: 'VETERAN', v: 10 }, { k: 'ADJ_DMG', v: 6 }], art: 'crown', flavor: 'Jeho jméno vyhrává bitvy dřív, než začnou.' }),
];

/** Vzácnější předměty jsou za svou cenu silnější */
export const RARITY_POWER: Record<Rarity, number> = { BRONZE: 1, SILVER: 1.35, GOLD: 1.65, DIAMOND: 1.8 };
const SCALE_ACT = new Set(['DMG', 'SHIELD', 'HEAL', 'BURN', 'POISON', 'REGEN', 'GROW', 'GROW_ADJ']);
const SCALE_PAS = new Set(['ADJ_DMG', 'ADJ_TAG_DMG', 'ADJ_SHIELD', 'ABOVE_DMG', 'BELOW_SHIELD', 'TAG_COUNT_DMG', 'MAXHP', 'START_SHIELD', 'START_REGEN']);
function scaleRarity(d: ItemDef): ItemDef {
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
  const units = RARITY_COST[def.rarity] * 3;
  const split = (COST_SPLIT.find(([t]) => t !== 'NONE' && def.tags.includes(t)) ?? COST_SPLIT[COST_SPLIT.length - 1])[1];
  const out: Partial<Record<'FOOD' | 'WOOD' | 'STONE' | 'GOLD', number>> = {};
  for (const [r, w] of Object.entries(split) as ['FOOD' | 'WOOD' | 'STONE' | 'GOLD', number][]) {
    const u = units * w;
    out[r] = r === 'GOLD' ? Math.max(1, Math.round(u / GOLD_UNITS)) : Math.max(1, Math.round(u));
  }
  return out;
}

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

export const ITEM_MAP: Record<string, ItemDef> = Object.fromEntries([...ITEMS, ...CHESTS].map((i) => [i.id, i]));

/** Násobek hodnot podle hvězd */
export function starMult(star: number, kind: 'flat' | 'pct' | 'dur'): number {
  if (kind === 'flat') return star === 1 ? 1 : star === 2 ? 2 : 4;
  if (kind === 'pct') return star === 1 ? 1 : star === 2 ? 1.5 : 2;
  return star === 1 ? 1 : star === 2 ? 1.5 : 2;
}

export function itemCost(itemId: string): number {
  return RARITY_COST[ITEM_MAP[itemId].rarity];
}

/** Počet základních kopií v předmětu dané hvězdy */
export function copiesOf(star: number): number {
  return star === 1 ? 1 : star === 2 ? 3 : 9;
}
