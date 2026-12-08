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
  { id: 'gathering', name: 'Hostinec u cesty', art: 'villager', description: 'Ve dnech 4, 6 a 9 přijdou 3 návštěvníci místo 2. +4 zlaté na začátku.', extraVisitorOption: true, startGold: 4 },
  { id: 'treasure', name: 'Pokladník', art: 'chest', description: 'Truhly nabízejí 4 předměty místo 3 a +4 zlaté na začátku.', startGold: 4, chest4: true },
  { id: 'edge', name: 'Broušená ocel', art: 'vial_yellow', description: 'Všechny poškozující předměty +8 % kritického zásahu.', critPct: 0.08 },
  { id: 'warden', name: 'Ochranitel', art: 'shield', description: 'Štíty mají 25% šanci na kritický zásah (dvojnásobný štít). +15 štítu na začátku boje.', shieldCrit: 0.25, startShield: 15 },
  { id: 'chosen', name: 'Vyvolený', art: 'chaplain', description: 'Léčení má 30% šanci na kritický zásah (dvojnásobné léčení). +2 Regenerace na začátku boje.', healCrit: 0.3, startRegen: 2 },
  // výsady podle Oaken Tower: začátek s předmětem/pozicí a další pozice v určitý den
  { id: 'scorch', name: 'Spálená země', art: 'flame', description: 'Začnete s Raketometem. 3. den: získáte Výheň (výstřely přidávají Hoření).', startItem: 'rocket_cart', dayEffects: [{ day: 3, effects: [{ kind: 'ADD_SLOT_TYPE', slotType: 'FURNACE' }] }] },
  { id: 'toxic', name: 'Travič', art: 'skulls', description: 'Začnete s Otrávenými šípy. 4. den: získáte Travičskou dílnu (výstřely přidávají Jed).', startItem: 'poison_arrows', dayEffects: [{ day: 4, effects: [{ kind: 'ADD_SLOT_TYPE', slotType: 'APOTHECARY' }] }] },
  { id: 'electric', name: 'Bouřlivák', art: 'thunderbird', description: '+5 zlatých. 3. den: získáte Hromosvod (výstřely přidávají Šok).', startGold: 5, dayEffects: [{ day: 3, effects: [{ kind: 'ADD_SLOT_TYPE', slotType: 'ROD' }] }] },
  { id: 'strike', name: 'Úder kopím', art: 'lance', description: 'Začnete s Kopiníkem. 8. den: získáte Zvonici (+25 % opakování).', startItem: 'lancer', dayEffects: [{ day: 8, effects: [{ kind: 'ADD_SLOT_TYPE', slotType: 'BELFRY' }] }] },
  { id: 'power', name: 'Síla', art: 'keg', description: 'Začnete s Prachárnou (+6 poškození) a Hláskou (+15 % krit.).', startSlots: ['POWDER', 'WATCH'] },
  { id: 'growth', name: 'Růst', art: 'rammer', description: 'Začnete se Zbrojnicí (−15 % časovače) a Kasárnami (+40 max. životů).', startSlots: ['ARSENAL', 'BARRACKS'] },
  { id: 'midas', name: 'Midasova přízeň', art: 'bank', description: '+5 zlatých. 4. den: získáte Pokladnici (předmět na ní každý den zdražuje).', startGold: 5, dayEffects: [{ day: 4, effects: [{ kind: 'ADD_SLOT_TYPE', slotType: 'TREASURY' }] }] },
  { id: 'gambit', name: 'Hazard', art: 'clover', description: '2. den: náhodný zlatý předmět. Ale začnete s −20 % max. životů a bez startovního zlata.', maxHpPct: -0.2, startGold: -15, dayEffects: [{ day: 2, effects: [{ kind: 'FREE_ITEM', rarity: 'GOLD', star: 1 }] }] },
  { id: 'rare_find', name: 'Vzácný nález', art: 'chest', description: '3. den: náhodný stříbrný předmět, který vždy vystřelí dvakrát (+1 opakování).', dayEffects: [{ day: 3, effects: [{ kind: 'FREE_ITEM', rarity: 'SILVER', star: 1, mods: { multi: 1 } }] }] },
  { id: 'refreshments', name: 'Občerstvení', art: 'vial_red', description: '+10 zlatých. 5. a 8. den: náhodná lahvička vylepšení.', startGold: 10, dayEffects: [{ day: 5, effects: [{ kind: 'POTION', potionId: 'RANDOM', count: 1 }] }, { day: 8, effects: [{ kind: 'POTION', potionId: 'RANDOM', count: 1 }] }] },
  { id: 'one_trick', name: 'Specialista', art: 'scroll', description: '6. a 9. den: náhodný předmět vašeho nejčastějšího typu jednotek.', dayEffects: [{ day: 6, effects: [{ kind: 'FREE_ITEM', rarity: 'ANY', star: 1, tag: 'MAIN' }] }, { day: 9, effects: [{ kind: 'FREE_ITEM', rarity: 'ANY', star: 1, tag: 'MAIN' }] }] },
  { id: 'drill', name: 'Pruský dril', art: 'whistle', description: 'Všechny předměty o 6 % rychlejší.', cdPct: 0.06 },
];
/** Požehnání – vybírají se od návštěvníka Královský dvůr (1 ze 2) */
export const BLESSINGS: PerkDef[] = [
  { id: 'b_luck', blessing: true, name: 'Požehnání štěstěny', art: 'clover', description: '+10 % štěstí a 3 zaručená šťastná přehození.', luck: 10, grantLucky: 3 },
  { id: 'b_vital', blessing: true, name: 'Požehnání hradeb', art: 'wall', description: '+100 max. životů hned a +40 každý další den.', maxHpFlat: 100, dailyMaxHp: 40 },
  { id: 'b_sharp', blessing: true, name: 'Požehnání ostří', art: 'vial_yellow', description: 'Všechny poškozující předměty +15 % kritického zásahu.', critPct: 0.15 },
  { id: 'b_crown', blessing: true, name: 'Královská přízeň', art: 'voucher', description: 'Každý 2. den kupecká směnka (výměna za libovolné zboží na trhu).', voucherEvery: 2 },
  { id: 'b_echo', blessing: true, name: 'Požehnání ozvěny', art: 'bell', description: 'Předměty s časovačem +12 % šance na opakovaný výstřel.', multiPct: 0.12 },
  { id: 'b_merchant', blessing: true, name: 'Kupecké požehnání', art: 'bank', description: '2 obyčejné pozice se změní na Pokladnice (předměty na nich každý den zdražují) a +6 zl.', grantSlots: { type: 'TREASURY', n: 2 }, startGold: 6 },
];
export const PERK_MAP: Record<string, PerkDef> = Object.fromEntries([...PERKS, ...BLESSINGS].map((p) => [p.id, p]));

export const ENCOUNTERS: ChoiceDef[] = [
  { id: 'e_gold', name: 'Ztracená truhla', art: 'chest', description: 'Průzkumníci našli truhlu se 12 zlatými.', effects: [{ kind: 'GOLD', amount: 12 }] },
  { id: 'e_xp', name: 'Válečná akademie', art: 'book', description: '+8 zkušeností.', effects: [{ kind: 'XP', amount: 8 }] },
  { id: 'e_life', name: 'Svatý poutník', art: 'heart', description: 'Morálka stoupá: +2 srdce.', effects: [{ kind: 'LIFE', amount: 2 }] },
  { id: 'e_silver', name: 'Zbrojní sklad', art: 'scroll', description: 'Náhodný stříbrný předmět do batohu.', effects: [{ kind: 'FREE_ITEM', rarity: 'SILVER', star: 1 }] },
  { id: 'e_gold_item', name: 'Královský dar', art: 'crown', description: 'Náhodný zlatý předmět do batohu.', minLevel: 3, effects: [{ kind: 'FREE_ITEM', rarity: 'GOLD', star: 1 }] },
  { id: 'e_upgrade', name: 'Mistr zbrojíř', art: 'hammer', description: 'Náhodný předmět ★ v pevnosti se povýší na ★★.', minLevel: 2, effects: [{ kind: 'UPGRADE_RANDOM' }] },
  { id: 'e_powder', name: 'Stavba prachárny', art: 'keg', description: 'Náhodná obyčejná pozice se změní na Prachárnu (+6 poškození).', effects: [{ kind: 'ADD_SLOT_TYPE', slotType: 'POWDER' }] },
  { id: 'e_bastion', name: 'Stavba bašty', art: 'star_fort', description: 'Náhodná obyčejná pozice se změní na Baštu (+20 štítu).', effects: [{ kind: 'ADD_SLOT_TYPE', slotType: 'BASTION' }] },
  { id: 'e_arsenal', name: 'Zbrojnice', art: 'rammer', description: 'Náhodná obyčejná pozice se změní na Zbrojnici (−15 % časovače).', effects: [{ kind: 'ADD_SLOT_TYPE', slotType: 'ARSENAL' }] },
  { id: 'e_chapel', name: 'Misijní kaple', art: 'bell', description: 'Náhodná obyčejná pozice se změní na Kapli (+3 Regenerace).', effects: [{ kind: 'ADD_SLOT_TYPE', slotType: 'CHAPEL' }] },
  { id: 'e_treasury', name: 'Pokladnice', art: 'bank', description: 'Náhodná obyčejná pozice se změní na Pokladnici (+1 prodejní cena denně).', effects: [{ kind: 'ADD_SLOT_TYPE', slotType: 'TREASURY' }] },
  { id: 'e_belfry', name: 'Zvonice', art: 'bell', description: 'Náhodná obyčejná pozice se změní na Zvonici (+25 % opakování).', effects: [{ kind: 'ADD_SLOT_TYPE', slotType: 'BELFRY' }] },
  { id: 'e_furnace', name: 'Výheň', art: 'flame', description: 'Náhodná obyčejná pozice se změní na Výheň (výstřely přidávají Hoření).', effects: [{ kind: 'ADD_SLOT_TYPE', slotType: 'FURNACE' }] },
  { id: 'e_apoth', name: 'Travičská dílna', art: 'skulls', description: 'Náhodná obyčejná pozice se změní na Travičskou dílnu (výstřely přidávají Jed).', effects: [{ kind: 'ADD_SLOT_TYPE', slotType: 'APOTHECARY' }] },
  { id: 'e_watch', name: 'Hláska', art: 'spyglass', description: 'Náhodná obyčejná pozice se změní na Hlásku (+15 % kritického zásahu).', effects: [{ kind: 'ADD_SLOT_TYPE', slotType: 'WATCH' }] },
  { id: 'e_rod', name: 'Hromosvod', art: 'thunderbird', description: 'Náhodná obyčejná pozice se změní na Hromosvod (výstřely přidávají Šok).', effects: [{ kind: 'ADD_SLOT_TYPE', slotType: 'ROD' }] },
  { id: 'e_infirmary', name: 'Ošetřovna', art: 'tent', description: 'Náhodná obyčejná pozice se změní na Ošetřovnu (+6 léčení).', effects: [{ kind: 'ADD_SLOT_TYPE', slotType: 'INFIRMARY' }] },
  { id: 'e_barracks', name: 'Kasárna', art: 'house', description: 'Náhodná obyčejná pozice se změní na Kasárna (+40 max. životů).', effects: [{ kind: 'ADD_SLOT_TYPE', slotType: 'BARRACKS' }] },
  // pevné návštěvy podle dnů (jako Kněz, Klerik a Biskup v Oaken Tower)
  { id: 'e_priest_hp', name: 'Léčivý dotek', art: 'heart', description: '+120 max. životů a +5 zlatých.', fixed: true, effects: [{ kind: 'MAXHP', amount: 120 }, { kind: 'GOLD', amount: 5 }] },
  { id: 'e_priest_inc', name: 'Požehnání úrody', art: 'coins_sword', description: '+60 max. životů a každý den +2 zlaté navíc.', fixed: true, effects: [{ kind: 'MAXHP', amount: 60 }, { kind: 'DAILY', gold: 2 }] },
  { id: 'e_cleric_life', name: 'Příval síly', art: 'heart', description: '+400 max. životů a +2 srdce.', fixed: true, effects: [{ kind: 'MAXHP', amount: 400 }, { kind: 'LIFE', amount: 2 }] },
  { id: 'e_cleric_hp', name: 'Vitalita', art: 'wall', description: '+600 max. životů.', fixed: true, effects: [{ kind: 'MAXHP', amount: 600 }] },
  { id: 'e_bishop_dmg', name: 'Povznesení', art: 'crown', description: '+1000 max. životů a všechny útočící předměty v pevnosti trvale +5 poškození.', fixed: true, effects: [{ kind: 'MAXHP', amount: 1000 }, { kind: 'BUFF', need: 'DMG', mods: { dmg: 5 } }] },
  { id: 'e_bishop_luck', name: 'Benedikce', art: 'clover', description: '+950 max. životů a 2× Lektvar štěstí (zaručeně šťastná přehození).', fixed: true, effects: [{ kind: 'MAXHP', amount: 950 }, { kind: 'POTION', potionId: 'lucky_draught', count: 2 }] },
  { id: 'e_cursed', name: 'Prokletý dar', art: 'cursed_crown', description: 'Náhodný prokletý předmět: velmi silný, ale s kletbou a nelze ho prodat.', minLevel: 5, weight: 0.7, effects: [{ kind: 'SPECIAL_ITEM', special: 'CURSED' }] },
  { id: 'e_sharp_claws', name: 'Ostré drápy', art: 'crit', description: 'Náhodný útočící předmět v pevnosti trvale +40 % kritického zásahu.', minLevel: 5, weight: 0.7, effects: [{ kind: 'BUFF', need: 'DMG', mods: { crit: 40 }, one: true }] },
  { id: 'e_forged', name: 'Mistrovské dílo', art: 'forged_cuts', description: 'Náhodný kovaný předmět – mistrovská zbraň, která se v obchodě neprodává.', minLevel: 4, weight: 0.8, effects: [{ kind: 'SPECIAL_ITEM', special: 'FORGED' }] },
  { id: 'e_hoard', name: 'Dračí poklad', art: 'chest', description: 'Zítra najdete poklad: +30 zlatých a náhodný zlatý předmět.', minLevel: 5, weight: 0.8, effects: [{ kind: 'DELAYED', days: 1, label: 'Dračí poklad', effects: [{ kind: 'GOLD', amount: 30 }, { kind: 'FREE_ITEM', rarity: 'GOLD', star: 1 }] }] },
  { id: 'e_star_wish', name: 'Přání ke hvězdám', art: 'crown_brew', description: 'Za 2 dny: Korunní elixír – povýší předmět ★★ na ★★★.', minLevel: 6, weight: 0.8, effects: [{ kind: 'DELAYED', days: 2, label: 'Přání ke hvězdám', effects: [{ kind: 'POTION', potionId: 'crown_brew', count: 1 }] }] },
  { id: 'e_shady_no', name: 'Díky, nechci', art: 'coin', description: 'Odmítnete – a při odchodu mu vyberete kapsu: +5 zlatých.', fixed: true, effects: [{ kind: 'GOLD', amount: 5 }] },
  { id: 'e_shady_deal', name: 'Poslouchej, hochu…', art: 'coins_sword', description: 'Teď −1 srdce. 23. den: +2 srdce a +60 zlatých.', fixed: true, effects: [{ kind: 'LIFE', amount: -1 }, { kind: 'DELAYED', days: 5, label: 'Úplata od podezřelého kupce', effects: [{ kind: 'LIFE', amount: 2 }, { kind: 'GOLD', amount: 60 }] }] },
  { id: 'e_hp', name: 'Zpevnění zdí', art: 'wall', description: '+80 max. životů pevnosti natrvalo.', effects: [{ kind: 'MAXHP', amount: 80 }] },
  { id: 'e_stash', name: 'Nový povoz', art: 'wagon', description: '6 zlatých a 10 dřeva.', effects: [{ kind: 'GOLD', amount: 6 }, { kind: 'RES', res: 'WOOD', amount: 10 }] },
  { id: 'e_natives', name: 'Spojenectví s kmenem', art: 'feather', description: 'Stříbrný předmět domorodých spojenců ★★ do batohu.', minLevel: 4, effects: [{ kind: 'FREE_ITEM', rarity: 'SILVER', star: 2, tag: 'MYSTIC' }] },
  { id: 'e_mercs', name: 'Žoldnéři u brány', art: 'coins_sword', description: 'Náhodný bronzový předmět ★★ do batohu.', effects: [{ kind: 'FREE_ITEM', rarity: 'BRONZE', star: 2 }] },
  { id: 'e_forest', name: 'Pradávný les', art: 'wood', description: 'Dřevorubci objevili hustý les: +25 dřeva.', effects: [{ kind: 'RES', res: 'WOOD', amount: 25 }] },
  { id: 'e_quarry', name: 'Skalní lom', art: 'stone', description: 'Odkrytá skála: +18 kamene.', effects: [{ kind: 'RES', res: 'STONE', amount: 18 }] },
  { id: 'e_hunt', name: 'Stádo bizonů', art: 'food', description: 'Lovci se vrátili s úlovkem: +30 jídla.', effects: [{ kind: 'RES', res: 'FOOD', amount: 30 }] },
  { id: 'e_refugees', name: 'Noví osadníci', art: 'villager', description: 'Do osady přišli 2 noví osadníci.', effects: [{ kind: 'VILLAGER', amount: 2 }] },
  { id: 'e_fortune', name: 'Kočovná věštkyně', art: 'crystal', description: 'Předpověď štěstí: +6 % štěstí natrvalo a 3 zlaté.', effects: [{ kind: 'LUCK', amount: 6 }, { kind: 'GOLD', amount: 3 }] },
  // ---------------- Návštěvníci (inspirováno Oaken Tower) ----------------
  { id: 'e_apothecary', name: 'Potulný lékárník', art: 'vial_green', description: 'Prodá vám za úsměv 2 náhodné lahvičky vylepšení (do batohu).', minLevel: 2, effects: [{ kind: 'POTION', potionId: 'RANDOM', count: 2 }] },
  { id: 'e_traveller', name: 'Oblačné lahvičky', art: 'vial_cloud', description: '3 Oblačné lahvičky (každá = 3 přehození zdarma).', effects: [{ kind: 'POTION', potionId: 'cloud_vial', count: 3 }] },
  { id: 'e_armorer', name: 'Zbrojmistr', art: 'anvil', description: 'Nabrousí zbraně: všechny útočící předměty v pevnosti trvale +3 poškození.', minLevel: 3, effects: [{ kind: 'BUFF', need: 'DMG', mods: { dmg: 3 } }] },
  { id: 'e_marksman', name: 'Výcvik střelce', art: 'vial_yellow', description: 'Vycvičí jeden náhodný útočící předmět v pevnosti: trvale +8 poškození a +25 % krit.', minLevel: 3, effects: [{ kind: 'BUFF', need: 'DMG', mods: { dmg: 8, crit: 25 }, one: true }] },
  { id: 'e_mason', name: 'Pevnější štíty', art: 'vial_grey', description: 'Všechny předměty se štítem v pevnosti trvale +6 štítu.', minLevel: 3, effects: [{ kind: 'BUFF', need: 'SHIELD', mods: { shield: 6 } }] },
  { id: 'e_cardreader', name: 'Karty štěstí', art: 'clover', description: 'Vyloží karty štěstí: +15 % štěstí natrvalo.', minLevel: 6, weight: 0.8, effects: [{ kind: 'LUCK', amount: 15 }] },
  { id: 'e_drillmaster', name: 'Seřízené mechanismy', art: 'tower_clock', description: 'Seřídí mechanismy: všechny předměty s časovačem v pevnosti trvale o 6 % rychlejší.', minLevel: 6, weight: 0.8, effects: [{ kind: 'BUFF', need: 'ANY', mods: { cd: 6 } }] },
  { id: 'e_wish', name: 'Královské přání', art: 'crown_brew', description: 'Panovník vám pošle Korunní elixír – povýší předmět ★★ rovnou na ★★★.', minLevel: 6, weight: 0.8, effects: [{ kind: 'POTION', potionId: 'crown_brew', count: 1 }] },
  { id: 'e_tutor', name: 'Učení praxí', art: 'book', description: '+4 zkušenosti hned a každý další den +4 zkušenosti navíc.', effects: [{ kind: 'XP', amount: 4 }, { kind: 'DAILY', xp: 4 }] },
  { id: 'e_roads', name: 'Obchodní stezky', art: 'wagon', description: '+1 přehození zdarma každý den – nevyužitá se sčítají.', effects: [{ kind: 'DAILY', rerolls: 1 }, { kind: 'REROLL', amount: 1 }] },
  { id: 'e_tithe', name: 'Desátky', art: 'coins_sword', description: 'Každý den +2 zlaté navíc.', minLevel: 3, effects: [{ kind: 'DAILY', gold: 2 }] },
  { id: 'e_voucher', name: 'Kupecká směnka', art: 'voucher', description: 'Směnka do batohu: vyměníte ji za libovolné zboží na trhu, i diamantové.', minLevel: 4, effects: [{ kind: 'POTION', potionId: 'voucher', count: 1 }] },
  { id: 'e_blessing', name: 'Prosba o požehnání', art: 'crown', description: 'Zaplaťte 12 zlatých a vyberte si 1 ze 2 trvalých požehnání.', minLevel: 4, effects: [{ kind: 'GOLD', amount: -12 }, { kind: 'BLESSING' }] },
  { id: 'e_tribute', name: 'Poklona koruně', art: 'chest', description: 'Zlatá truhla do batohu (prodáte, nebo otevřete).', minLevel: 4, effects: [{ kind: 'FREE_ITEM', rarity: 'GOLD', star: 1 }, { kind: 'GOLD', amount: 4 }] },
  { id: 'e_brew', name: 'Domácí pálenka', art: 'home_brew', description: '2 Domácí pálenky do batohu – každá dá předmětu 2 náhodná trvalá vylepšení.', minLevel: 2, effects: [{ kind: 'POTION', potionId: 'home_brew', count: 2 }] },
  { id: 'e_rebuild', name: 'Velká přestavba', art: 'star_fort', description: '3 náhodné obyčejné pozice se změní na speciální (Prachárna, Bašta, Zbrojnice, Kaple, Zvonice, Výheň).', minLevel: 5, weight: 0.8, effects: [{ kind: 'RANDOM_SLOTS', n: 3 }] },
  { id: 'e_mirror', name: 'Zrcadlové kapky', art: 'mirror_drops', description: '2× Zrcadlové kapky: vybraný předmět na trhu se objeví ještě dvakrát.', minLevel: 2, effects: [{ kind: 'POTION', potionId: 'mirror_drops', count: 2 }] },
  { id: 'e_luckdrink', name: 'Lektvar štěstí', art: 'vial_clover', description: '2× Lektvar štěstí (každý = 2 zaručeně šťastná přehození) a +3 % štěstí.', effects: [{ kind: 'POTION', potionId: 'lucky_draught', count: 2 }, { kind: 'LUCK', amount: 3 }] },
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

/** Návštěvníci: v den události přijde jeden návštěvník a nabídne dilema ze dvou možností */
export interface VisitorDef {
  id: string;
  name: string;
  art: string;
  text: string;
  options: [string, string];
  /** návštěvník přichází vždy v tento den (jako v Oaken Tower) */
  fixedDay?: number;
  /** den, kdy se návštěvník může objevit (4, 6 nebo 9 – jako v Oaken Tower) */
  day?: number;
}
export const VISITORS: VisitorDef[] = [
  { id: 'v_scout', name: 'Průzkumník', art: 'chest', text: 'Vrátil se z výzvědy a nese, co našel.', options: ['e_gold', 'e_silver'] },
  { id: 'v_scholar', name: 'Učenec', art: 'book', text: 'Rychlé vědění, nebo učení praxí každý den?', options: ['e_xp', 'e_tutor'] },
  { id: 'v_pilgrim', name: 'Poutník', art: 'heart', text: 'Žehná posádce i hradbám.', options: ['e_life', 'e_hp'] },
  { id: 'v_herald', name: 'Královský herold', art: 'crown', text: 'Koruna vám přeje – za určitou cenu.', options: ['e_gold_item', 'e_ransom'] },
  { id: 'v_smith', name: 'Potulný kovář', art: 'hammer', text: 'Jeden předmět povýší, nebo nabrousí všechny zbraně.', options: ['e_upgrade', 'e_armorer'] },
  { id: 'v_engineer', name: 'Vojenský inženýr', art: 'star_fort', text: 'Přestaví jednu pozici pevnosti.', options: ['e_powder', 'e_bastion'] },
  { id: 'v_quartermaster', name: 'Proviantmistr', art: 'rammer', text: 'Zařídí zbrojnici, nebo misijní kapli.', options: ['e_arsenal', 'e_chapel'] },
  { id: 'v_architect', name: 'Architekt', art: 'bank', text: 'Postaví pokladnici, nebo zvonici.', options: ['e_treasury', 'e_belfry'] },
  { id: 'v_mason', name: 'Stavitel hradeb', art: 'wall', text: 'Posílí štíty, nebo si vezme osadníky na stavbu.', options: ['e_mason', 'e_corvee'] },
  { id: 'v_forge', name: 'Kovář z hor', art: 'flame', text: 'Postaví výheň, nebo za suroviny vylepší předmět.', options: ['e_furnace', 'e_smith'] },
  { id: 'v_chief', name: 'Náčelník kmene', art: 'feather', text: 'Spojenectví, nebo společný lov.', options: ['e_natives', 'e_hunt'] },
  { id: 'v_captain', name: 'Kapitán žoldnéřů', art: 'coins_sword', text: 'Nabízí své muže, nebo výcvik vašich.', options: ['e_mercs', 'e_marksman'] },
  { id: 'v_steward', name: 'Správce panství', art: 'wood', text: 'Ukáže vám les, nebo skalní lom.', options: ['e_forest', 'e_quarry'] },
  { id: 'v_refugees', name: 'Uprchlíci', art: 'villager', text: 'Přidají se k vám, nebo vám prodají povoz.', options: ['e_refugees', 'e_stash'] },
  { id: 'v_seer', name: 'Kočovná věštkyně', art: 'crystal', text: 'Štěstí přeje odvážným.', options: ['e_fortune', 'e_dice'] },
  { id: 'v_innkeeper', name: 'Hostinský', art: 'food', text: 'Hostina pro vojáky, nebo nocleh pro uprchlíky.', options: ['e_feast', 'e_refugees'] },
  { id: 'v_traveller', name: 'Cestovatel', art: 'vial_cloud', text: 'Zná cesty i kupce z dalekých krajů.', options: ['e_traveller', 'e_roads'] },
  { id: 'v_jeweler', name: 'Klenotník', art: 'mirror_drops', text: 'Zrcadlí zboží, nebo vám dá lahvičku štěstí.', options: ['e_mirror', 'e_luckdrink'] },
  { id: 'v_apothecary', name: 'Lékárnice', art: 'vial_green', text: 'Lahvičky hned, nebo kupecká směnka?', options: ['e_apothecary', 'e_voucher'] },
  { id: 'v_merchant', name: 'Kupec', art: 'trading_post', text: 'Obchod teď, nebo stálý příjem?', options: ['e_trade', 'e_tithe'] },
  { id: 'v_cardreader', name: 'Pouťová kartářka', art: 'clover', text: 'Štěstí, nebo přesný čas?', options: ['e_cardreader', 'e_drillmaster'] },
  { id: 'v_court', name: 'Královský dvůr', art: 'crown', text: 'Panovník přijímá prosebníky – za dar uděluje požehnání.', options: ['e_blessing', 'e_tribute'] },
  { id: 'v_alchemist', name: 'Alchymista', art: 'home_brew', text: 'Pálí lektvary, nebo radí stavitelům.', options: ['e_brew', 'e_rebuild'] },
  { id: 'v_priest', name: 'Farář', art: 'heart', text: 'Přichází vždy 3. den a žehná pevnosti.', options: ['e_priest_hp', 'e_priest_inc'], fixedDay: 3 },
  { id: 'v_cleric', name: 'Polní kaplan', art: 'heart', text: 'Přichází vždy 8. den – posílí hradby i morálku.', options: ['e_cleric_life', 'e_cleric_hp'], fixedDay: 8 },
  { id: 'v_bishop', name: 'Biskup', art: 'crown', text: 'Přichází vždy 11. den s velkým požehnáním.', options: ['e_bishop_dmg', 'e_bishop_luck'], fixedDay: 11 },
  { id: 'v_count', name: 'Temný hrabě', art: 'cursed_crown', text: 'Nabízí moc, která má svou cenu.', options: ['e_cursed', 'e_sharp_claws'] },
  { id: 'v_mastersmith', name: 'Mistr kovář', art: 'forged_cuts', text: 'Ukoval mistrovskou zbraň – nebo nabrousí vaše.', options: ['e_forged', 'e_armorer'] },
  { id: 'v_hunter', name: 'Lovec pokladů', art: 'chest', text: 'Ví o dračím pokladu – vydá se tam zítra.', options: ['e_hoard', 'e_gold'] },
  { id: 'v_stargazer', name: 'Hvězdopravkyně', art: 'crown_brew', text: 'Hvězdy splní přání – ale až za dva dny.', options: ['e_star_wish', 'e_mirror'] },
  { id: 'v_shady', name: 'Podezřelý kupec', art: 'coins_sword', text: 'Přichází 18. den s nabídkou, která se nedá odmítnout… nebo ano?', options: ['e_shady_no', 'e_shady_deal'], fixedDay: 18 },
  { id: 'v_monarch', name: 'Panovník', art: 'crown_brew', text: 'Vzácný dar, nebo krvavá smlouva.', options: ['e_wish', 'e_pact'] },
];
/** Kdo chodí který den (jako v originále: 4. den drobné služby, 6. den stavby a vědění, 9. den vzácné nabídky) */
const VISITOR_DAY: Record<string, number> = {
  v_scout: 4, v_pilgrim: 4, v_smith: 4, v_chief: 4, v_captain: 4, v_steward: 4, v_refugees: 4, v_innkeeper: 4, v_traveller: 4, v_apothecary: 4, v_merchant: 4, v_seer: 4,
  v_scholar: 6, v_engineer: 6, v_quartermaster: 6, v_architect: 6, v_mason: 6, v_forge: 6, v_jeweler: 6, v_alchemist: 6, v_mastersmith: 6,
  v_herald: 9, v_court: 9, v_count: 9, v_hunter: 9, v_stargazer: 9, v_monarch: 9, v_cardreader: 9,
};
for (const v of VISITORS) if (!v.fixedDay) v.day = VISITOR_DAY[v.id] ?? 6;
export const VISITOR_MAP: Record<string, VisitorDef> = Object.fromEntries(VISITORS.map((v) => [v.id, v]));

export const CHOICE_MAP: Record<string, ChoiceDef> = Object.fromEntries([...ENCOUNTERS, ...SHIPMENTS].map((c) => [c.id, c]));
/** Dny návštěv jako v Oaken Tower: 3 (Farář), 4, 6, 8 (Kaplan), 9, 11 (Biskup), 18 (Podezřelý kupec) */
export const ENCOUNTER_DAYS = [3, 4, 6, 8, 9, 11, 18];
