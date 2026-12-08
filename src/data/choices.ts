// Výsady (na začátku výpravy), události (milníky) a zásilky z metropole
import type { ChoiceDef, PerkDef } from '../types/game';

export const PERKS: PerkDef[] = [
  { id: 'war_chest', name: 'Válečná pokladna', art: 'chest', description: '+8 zlatých na začátku výpravy.', startGold: 8 },
  { id: 'fast_rise', name: 'Rychlý vzestup', art: 'book', description: '+6 zkušeností na začátku výpravy.', startXp: 6 },
  { id: 'walls', name: 'Mohutné hradby', art: 'wall', description: '+60 max. životů pevnosti po celou výpravu.', maxHpFlat: 60 },
  { id: 'haggler', name: 'Smlouvání', art: 'coin', description: 'Každý den 1 přehození obchodu zdarma.', freeRerollsPerDay: 1 },
  { id: 'contract', name: 'Zbrojní kontrakt', art: 'scroll', description: 'Náhodný stříbrný předmět zdarma do batohu.', freeItemRarity: 'SILVER' },
  { id: 'wagons', name: 'Zásobovací vozy', art: 'wagon', description: '+8 zlatých a 1 přehození obchodu zdarma denně.', startGold: 8, freeRerollsPerDay: 1 },
  { id: 'powder', name: 'Jemný střelný prach', art: 'keg', description: 'Všechny poškozující předměty +2 poškození.', dmgFlat: 2 },
  { id: 'surgeons', name: 'Lékařská služba', art: 'tent', description: '+3 Regenerace na začátku každého boje.', startRegen: 3 },
  { id: 'adventurer', name: 'Dobrodruh', art: 'heart', description: '+2 srdce, ale −10 % max. životů pevnosti.', extraLives: 2, maxHpPct: -0.1 },
  { id: 'usury', name: 'Lichva', art: 'bank', description: 'Úroky: +1 zl. za každých 5 nevyužitých (max. 4).', interest: true },
  { id: 'cartography', name: 'Kartografie', art: 'map', description: 'V obchodě je o 1 nabídku víc.', shopBonus: 1 },
  { id: 'earthworks', name: 'Zemní valy', art: 'sandbag', description: '+25 štítu na začátku každého boje.', startShield: 25 },
  { id: 'greek_fire', name: 'Řecký oheň', art: 'flame', description: 'Hoření +30 %.', burnPct: 0.3 },
  { id: 'curare', name: 'Kurare', art: 'arrows', description: 'Jed +30 %.', poisonPct: 0.3 },
  { id: 'clover', name: 'Čtyřlístek', art: 'clover', description: '+10 % štěstí: častější šťastné nabídky v obchodě (kopie, vzácnější zboží, předměty vašeho národa).', luck: 10 },
  { id: 'merge', name: 'Mistr slučování', art: 'anvil', description: 'Od 7. dne: jakmile máte dva stejné předměty ★★, jednou se sloučí rovnou na ★★★.', mergeOnce: true },
  { id: 'drill', name: 'Pruský dril', art: 'whistle', description: 'Všechny předměty o 6 % rychlejší.', cdPct: 0.06 },
];
export const PERK_MAP: Record<string, PerkDef> = Object.fromEntries(PERKS.map((p) => [p.id, p]));

export const ENCOUNTERS: ChoiceDef[] = [
  { id: 'e_gold', name: 'Ztracená truhla', art: 'chest', description: 'Průzkumníci našli truhlu se 12 zlatými.', effects: [{ kind: 'GOLD', amount: 12 }] },
  { id: 'e_xp', name: 'Válečná akademie', art: 'book', description: '+8 zkušeností.', effects: [{ kind: 'XP', amount: 8 }] },
  { id: 'e_life', name: 'Svatý poutník', art: 'heart', description: 'Morálka stoupá: +2 srdce.', effects: [{ kind: 'LIFE', amount: 2 }] },
  { id: 'e_silver', name: 'Zbrojní sklad', art: 'scroll', description: 'Náhodný stříbrný předmět do batohu.', effects: [{ kind: 'FREE_ITEM', rarity: 'SILVER', star: 1 }] },
  { id: 'e_gold_item', name: 'Královský dar', art: 'crown', description: 'Náhodný zlatý předmět do batohu.', minLevel: 3, effects: [{ kind: 'FREE_ITEM', rarity: 'GOLD', star: 1 }] },
  { id: 'e_upgrade', name: 'Mistr zbrojíř', art: 'hammer', description: 'Náhodný předmět v pevnosti získá hvězdu.', minLevel: 2, effects: [{ kind: 'UPGRADE_RANDOM' }] },
  { id: 'e_powder', name: 'Stavba prachárny', art: 'keg', description: 'Náhodná obyčejná pozice se změní na Prachárnu (+6 poškození).', effects: [{ kind: 'ADD_SLOT_TYPE', slotType: 'POWDER' }] },
  { id: 'e_bastion', name: 'Stavba bašty', art: 'star_fort', description: 'Náhodná obyčejná pozice se změní na Baštu (+20 štítu).', effects: [{ kind: 'ADD_SLOT_TYPE', slotType: 'BASTION' }] },
  { id: 'e_arsenal', name: 'Zbrojnice', art: 'rammer', description: 'Náhodná obyčejná pozice se změní na Zbrojnici (−15 % časovače).', effects: [{ kind: 'ADD_SLOT_TYPE', slotType: 'ARSENAL' }] },
  { id: 'e_chapel', name: 'Misijní kaple', art: 'bell', description: 'Náhodná obyčejná pozice se změní na Kapli (+3 Regenerace).', effects: [{ kind: 'ADD_SLOT_TYPE', slotType: 'CHAPEL' }] },
  { id: 'e_treasury', name: 'Pokladnice', art: 'bank', description: 'Náhodná obyčejná pozice se změní na Pokladnici (+1 prodejní cena denně).', effects: [{ kind: 'ADD_SLOT_TYPE', slotType: 'TREASURY' }] },
  { id: 'e_belfry', name: 'Zvonice', art: 'bell', description: 'Náhodná obyčejná pozice se změní na Zvonici (+25 % opakování).', effects: [{ kind: 'ADD_SLOT_TYPE', slotType: 'BELFRY' }] },
  { id: 'e_furnace', name: 'Výheň', art: 'flame', description: 'Náhodná obyčejná pozice se změní na Výheň (výstřely přidávají Hoření).', effects: [{ kind: 'ADD_SLOT_TYPE', slotType: 'FURNACE' }] },
  { id: 'e_hp', name: 'Zpevnění zdí', art: 'wall', description: '+80 max. životů pevnosti natrvalo.', effects: [{ kind: 'MAXHP', amount: 80 }] },
  { id: 'e_stash', name: 'Nový povoz', art: 'wagon', description: '6 zlatých a 10 dřeva.', effects: [{ kind: 'GOLD', amount: 6 }, { kind: 'RES', res: 'WOOD', amount: 10 }] },
  { id: 'e_natives', name: 'Spojenectví s kmenem', art: 'feather', description: 'Stříbrný předmět domorodých spojenců ★★ do batohu.', minLevel: 4, effects: [{ kind: 'FREE_ITEM', rarity: 'SILVER', star: 2, tag: 'MYSTIC' }] },
  { id: 'e_mercs', name: 'Žoldnéři u brány', art: 'coins_sword', description: 'Náhodný bronzový předmět ★★ do batohu.', effects: [{ kind: 'FREE_ITEM', rarity: 'BRONZE', star: 2 }] },
  { id: 'e_forest', name: 'Pradávný les', art: 'wood', description: 'Dřevorubci objevili hustý les: +25 dřeva.', effects: [{ kind: 'RES', res: 'WOOD', amount: 25 }] },
  { id: 'e_quarry', name: 'Skalní lom', art: 'stone', description: 'Odkrytá skála: +18 kamene.', effects: [{ kind: 'RES', res: 'STONE', amount: 18 }] },
  { id: 'e_hunt', name: 'Stádo bizonů', art: 'food', description: 'Lovci se vrátili s úlovkem: +30 jídla.', effects: [{ kind: 'RES', res: 'FOOD', amount: 30 }] },
  { id: 'e_refugees', name: 'Uprchlíci', art: 'villager', description: 'Do osady přišli 2 noví osadníci.', effects: [{ kind: 'VILLAGER', amount: 2 }] },
  { id: 'e_fortune', name: 'Kočovná věštkyně', art: 'crystal', description: 'Předpověď štěstí: +6 % štěstí natrvalo a 3 zlaté.', effects: [{ kind: 'LUCK', amount: 6 }, { kind: 'GOLD', amount: 3 }] },
  { id: 'e_trade', name: 'Obchodní cesta', art: 'trading_post', description: '+6 zlatých a +4 zkušenosti.', effects: [{ kind: 'GOLD', amount: 6 }, { kind: 'XP', amount: 4 }] },
  // ---------------- Riskantní obchody (něco za něco) ----------------
  { id: 'e_dice', name: 'Kostky v krčmě', art: 'coin', description: 'Výhra 16 zlatých, ale kocovina stojí 1 srdce.', minLevel: 2, effects: [{ kind: 'GOLD', amount: 16 }, { kind: 'LIFE', amount: -1 }] },
  { id: 'e_smith', name: 'Potulný kovář', art: 'hammer', description: 'Za 20 dřeva a 12 kamene vylepší náhodný předmět v pevnosti o hvězdu.', minLevel: 3, effects: [{ kind: 'RES', res: 'WOOD', amount: -20 }, { kind: 'RES', res: 'STONE', amount: -12 }, { kind: 'UPGRADE_RANDOM' }] },
  { id: 'e_feast', name: 'Hostina vítězů', art: 'food', description: 'Vojsko hoduje: −30 jídla, +12 zkušeností.', effects: [{ kind: 'RES', res: 'FOOD', amount: -30 }, { kind: 'XP', amount: 12 }] },
  { id: 'e_corvee', name: 'Robota na hradbách', art: 'wall', description: '2 osadníci odejdou stavět: +140 max. životů natrvalo.', minLevel: 3, effects: [{ kind: 'VILLAGER', amount: -2 }, { kind: 'MAXHP', amount: 140 }] },
  { id: 'e_pact', name: 'Krvavý pakt', art: 'mask', description: 'Zaplaťte 2 srdcemi za náhodný diamantový předmět.', minLevel: 6, effects: [{ kind: 'LIFE', amount: -2 }, { kind: 'FREE_ITEM', rarity: 'DIAMOND', star: 1 }] },
  { id: 'e_ransom', name: 'Zajatý důstojník', art: 'crown', description: 'Výkupné 10 zlatých za zlatý předmět do batohu.', minLevel: 4, effects: [{ kind: 'GOLD', amount: -10 }, { kind: 'FREE_ITEM', rarity: 'GOLD', star: 1 }] },
];

export const SHIPMENTS: ChoiceDef[] = [
  { id: 's_crates', name: 'Bedny zlata', art: 'crates', description: 'Loď z metropole přiváží 8 zlatých.', effects: [{ kind: 'GOLD', amount: 8 }] },
  { id: 's_settlers', name: 'Osadníci', art: 'wagon', description: '+2 osadníci.', effects: [{ kind: 'VILLAGER', amount: 2 }] },
  { id: 's_mercs', name: 'Najatí žoldnéři', art: 'coins_sword', description: 'Náhodný stříbrný předmět do batohu.', effects: [{ kind: 'FREE_ITEM', rarity: 'SILVER', star: 1 }] },
  { id: 's_lumber', name: 'Náklad dřeva', art: 'wood', description: '+30 dřeva a +10 kamene.', effects: [{ kind: 'RES', res: 'WOOD', amount: 30 }, { kind: 'RES', res: 'STONE', amount: 10 }] },
  { id: 's_provisions', name: 'Zásoby', art: 'food', description: '+40 jídla.', effects: [{ kind: 'RES', res: 'FOOD', amount: 40 }] },
  { id: 's_colonists', name: 'Kolonisté', art: 'villager', description: '+3 osadníci.', effects: [{ kind: 'VILLAGER', amount: 3 }] },
  { id: 's_scholars', name: 'Učenci', art: 'book', description: '+6 zkušeností.', effects: [{ kind: 'XP', amount: 6 }] },
  { id: 's_masons', name: 'Stavitelé', art: 'wall', description: '+60 max. životů pevnosti natrvalo.', effects: [{ kind: 'MAXHP', amount: 60 }] },
  { id: 's_infantry', name: 'Pluk pěchoty', art: 'musket', description: 'Stříbrná pěchota do batohu.', minLevel: 2, effects: [{ kind: 'FREE_ITEM', rarity: 'SILVER', star: 1, tag: 'INFANTRY' }] },
  { id: 's_cavalry', name: 'Jezdecká eskadrona', art: 'horse', description: 'Stříbrná jízda do batohu.', minLevel: 2, effects: [{ kind: 'FREE_ITEM', rarity: 'SILVER', star: 1, tag: 'CAVALRY' }] },
  { id: 's_artillery', name: 'Dělostřelecký park', art: 'cannon', description: 'Zlaté dělostřelectvo do batohu.', minLevel: 4, effects: [{ kind: 'FREE_ITEM', rarity: 'GOLD', star: 1, tag: 'ARTILLERY' }] },
  { id: 's_fleet', name: 'Eskadra', art: 'frigate', description: 'Zlatá loď do batohu.', minLevel: 4, effects: [{ kind: 'FREE_ITEM', rarity: 'GOLD', star: 1, tag: 'NAVAL' }] },
  { id: 's_engineers', name: 'Vojenští inženýři', art: 'star_fort', description: 'Nová Bašta v pevnosti a +40 max. životů.', minLevel: 3, effects: [{ kind: 'ADD_SLOT_TYPE', slotType: 'BASTION' }, { kind: 'MAXHP', amount: 40 }] },
  { id: 's_veterans', name: 'Veteráni', art: 'bearskin', description: 'Náhodný předmět v pevnosti získá hvězdu.', minLevel: 4, effects: [{ kind: 'UPGRADE_RANDOM' }] },
  { id: 's_gold_fleet', name: 'Stříbrná flotila', art: 'galleon', description: 'Obrovská zásilka: 16 zlatých.', minLevel: 6, effects: [{ kind: 'GOLD', amount: 16 }] },
  { id: 's_elite', name: 'Elitní pluk', art: 'crown', description: 'Náhodný diamantový předmět do batohu.', minLevel: 7, effects: [{ kind: 'FREE_ITEM', rarity: 'DIAMOND', star: 1 }] },
  { id: 's_charm', name: 'Talisman z metropole', art: 'horseshoe', description: '+5 % štěstí natrvalo a 1 přehození obchodu zdarma.', effects: [{ kind: 'LUCK', amount: 5 }, { kind: 'REROLL', amount: 1 }] },
  { id: 's_blessing', name: 'Požehnání koruny', art: 'heart', description: '+1 srdce a 5 zlatých.', minLevel: 3, effects: [{ kind: 'LIFE', amount: 1 }, { kind: 'GOLD', amount: 5 }] },
];

export const CHOICE_MAP: Record<string, ChoiceDef> = Object.fromEntries([...ENCOUNTERS, ...SHIPMENTS].map((c) => [c.id, c]));
export const ENCOUNTER_DAYS = [3, 5, 7, 9, 12];
