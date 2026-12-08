// Datové modely hry „Empires of Synergy" – autobattler s pevností, batohem a předměty na časovačích

export type Rarity = 'BRONZE' | 'SILVER' | 'GOLD' | 'DIAMOND';
export type Tag = 'INFANTRY' | 'CAVALRY' | 'ARTILLERY' | 'FORT' | 'TRADE' | 'NAVAL' | 'MYSTIC';
export type Star = 1 | 2 | 3;
export type SlotType = 'NORMAL' | 'POWDER' | 'BASTION' | 'ARSENAL' | 'CHAPEL' | 'TREASURY' | 'BELFRY' | 'FURNACE' | 'APOTHECARY' | 'WATCH' | 'ROD' | 'INFIRMARY' | 'BARRACKS';

/** Akce provedená při výstřelu předmětu. Hodnoty pro 1★/2★/3★ se dopočítají z `v`. */
export type ActionKind =
  | 'DMG' // poškození nepřátelské pevnosti
  | 'SHIELD' // štít vlastní pevnosti
  | 'HEAL' // okamžité léčení
  | 'BURN' // hoření na nepřítele
  | 'POISON' // jed na nepřítele (prochází štítem)
  | 'REGEN' // regenerace vlastní pevnosti
  | 'SLOW' // zpomalí náhodný nepřátelský předmět (v = sekundy)
  | 'HASTE_ADJ' // zrychlí sousední předměty (v = sekundy)
  | 'CHARGE_ADJ' // posune časovače sousedů (v = sekundy)
  | 'TRIGGER_ADJ' // okamžitě spustí sousední předměty (volitelně jen se štítkem)
  | 'GROW' // trvale (v boji) zvýší vlastní poškození
  | 'GROW_ADJ' // trvale zvýší poškození sousedů
  | 'CLEANSE' // odstraní vlastní hoření a jed
  | 'BASH' // poškození = v % aktuálního vlastního štítu
  | 'BLEED' // krvácení: každý zásah předmětu způsobí nepříteli +v poškození navíc
  | 'SHOCK'; // šok: v poškození za sekundu, každou sekundu slábne o 1

export interface ItemAction {
  k: ActionKind;
  v: number;
  tag?: Tag; // filtr pro TRIGGER_ADJ
}

export type Resource = 'FOOD' | 'WOOD' | 'STONE' | 'GOLD';
export type Cost = Partial<Record<Resource, number>>;

export type PassiveKind =
  | 'LIFESTEAL' // předmět léčí 50 % poškození, které způsobí
  | 'GATHER' // +v suroviny res za každého osadníka na ní (funguje i z batohu)
  | 'VILLAGERS' // +v osadníků navíc, dokud předmět vlastníte
  | 'ADJ_DMG' // sousední předměty +poškození
  | 'ADJ_TAG_DMG' // sousední předměty se štítkem +poškození
  | 'ADJ_CD' // sousední předměty rychlejší o v %
  | 'ADJ_TAG_CD' // sousední se štítkem rychlejší o v %
  | 'ADJ_SHIELD' // sousední štítové předměty +štít
  | 'ADJ_CRIT' // sousední předměty +v % kritického zásahu
  | 'ADJ_MULTI' // sousední předměty +v % šance vystřelit znovu
  | 'ADJ_TAG_CRIT' // sousední předměty se štítkem +v % kritického zásahu
  | 'NATION_DMG' // +v poškození za každý další předmět stejného národa v pevnosti (Bratrství)
  | 'ADJ_NATION_CD' // sousední předměty stejného národa rychlejší o v %
  | 'TAG_COUNT_SHIELD' // +v štítu za každý další předmět se štítkem v pevnosti
  | 'LUCK' // +v % štěstí (šance na šťastnou nabídku), funguje i z batohu
  | 'ROW_CD' // ostatní předměty ve stejném patře rychlejší o v %
  | 'ALL_CD' // všechny předměty v pevnosti rychlejší o v %
  | 'ALL_CRIT' // všechny útočící předměty +v % kritického zásahu
  | 'ABOVE_DMG' // předmět nad tímto +poškození
  | 'BELOW_SHIELD' // předmět pod tímto +štít
  | 'TAG_COUNT_DMG' // +v poškození za každý další předmět se štítkem v pevnosti
  | 'CRIT' // vlastní šance na kritický zásah (%)
  | 'MULTI' // vlastní šance na opakování (%)
  | 'MAXHP' // +max. životy pevnosti
  | 'START_SHIELD' // štít na začátku boje
  | 'START_REGEN' // regenerace na začátku boje
  | 'START_HASTE_ALL' // na začátku boje zrychlí všechny předměty (v = sekundy)
  | 'SHIELD_PER_GOLD' // na začátku boje štít = v × nevyužité zlato
  | 'DAY_GOLD' // na začátku dne +zlato (funguje i z batohu)
  | 'DAY_XP' // na začátku dne +zkušenosti (funguje i z batohu)
  | 'GLOBAL_DMG_PCT' // všechny předměty v pevnosti +v % poškození
  | 'VETERAN' // po každé bitvě v pevnosti trvale +v % ke všem hodnotám
  | 'GAIN_MAXHP' // po každé bitvě v pevnosti trvale +v max. životů (bez omezení)
  | 'GAIN_SHIELD' // po každé bitvě v pevnosti trvale +v štítu na začátku boje
  | 'GAIN_HEAL' // po každé bitvě v pevnosti trvale +v k léčení
  | 'GAIN_DMG'; // po každé bitvě v pevnosti trvale +v k poškození

/** Kdy se spustí jedinečná schopnost předmětu (vzor: efekty předmětů Oaken Tower) */
export type HookWhen =
  | 'START' // na začátku boje
  | 'FIRE' // při každém výstřelu tohoto předmětu (n = každý n-tý)
  | 'CRIT' // když tento předmět kriticky zasáhne
  | 'ALLY_CRIT' // když kterýkoli váš předmět kriticky zasáhne
  | 'ALLY_TAG' // když vystřelí jiný váš předmět se štítkem tag
  | 'ALLY_NATION' // když vystřelí jiný předmět stejného národa
  | 'ADJ_FIRE' // když vystřelí sousední předmět
  | 'HURT' // když vaši pevnost zasáhne nepřátelský předmět
  | 'LOW_HP' // poprvé, když životy klesnou pod 50 %
  | 'SHIELD_GONE' // když nepřítel prorazí váš štít
  | 'FOE_FIRE' // když vystřelí nepřátelský předmět
  | 'EVERY'; // každých n sekund
export type HookDo =
  | 'DMG' | 'SHIELD' | 'HEAL' | 'BURN' | 'POISON' | 'BLEED' | 'SHOCK' | 'REGEN' | 'CLEANSE' | 'SLOW'
  | 'GROW' // tento předmět +v poškození do konce boje
  | 'GROW_SH' // tento předmět +v štítu do konce boje
  | 'GROW_HEAL' // tento předmět +v léčení do konce boje
  | 'GROW_TAG' // všechny vaše předměty se štítkem tag +v poškození
  | 'GROW_ADJ' // sousedé +v poškození
  | 'CRIT_UP' // tento předmět +v % kritického zásahu do konce boje
  | 'CHARGE' // tento předmět se nabije o v s
  | 'CHARGE_ADJ' // sousedé se nabijí o v s
  | 'CHARGE_ALL' // všechny vaše předměty se nabijí o v s
  | 'FIRE' // tento předmět se spustí v×
  | 'TRIGGER_ADJ' // spustí sousední předměty
  | 'TRIGGER_RANDOM' // spustí náhodný váš předmět
  | 'HASTE' | 'HASTE_ADJ' | 'HASTE_ALL' // zrychlení na v s
  | 'DMG_TAG' // poškození v × počet vašich předmětů se štítkem tag
  | 'PERM_DMG' | 'PERM_SHIELD' | 'PERM_HEAL' | 'PERM_MAXHP' // trvalý zisk (zůstane po boji)
  | 'SELF_POISON' | 'SELF_DMG'; // kletba: jed / poškození vlastní pevnosti
export type HookIf = 'FOE_BURNING' | 'FOE_POISONED' | 'FOE_NO_SHIELD' | 'MY_SHIELD' | 'MY_LOW_HP';

export interface ItemHook {
  on: HookWhen;
  do: HookDo;
  v: number;
  /** každý n-tý výskyt (u EVERY: počet sekund) */
  n?: number;
  tag?: Tag;
  /** nejvýše tolikrát za boj */
  max?: number;
  if?: HookIf;
}

export interface ItemPassive {
  k: PassiveKind;
  v: number;
  tag?: Tag;
  res?: Resource;
}

export interface ItemDef {
  id: string;
  name: string;
  rarity: Rarity;
  tags: Tag[];
  cooldown?: number; // sekundy; bez časovače = pasivní předmět
  actions: ItemAction[];
  passives: ItemPassive[];
  art: string; // klíč vlastní ikony
  flavor: string;
  chest?: Rarity; // truhla z metropole – otevřením vyberete 1 ze 3 předmětů
  /** nové schopnosti, které předmět získá na ★★ a ★★★ (jinak se použije obecné pravidlo) */
  upgrades?: Partial<Record<2 | 3, StarUpgrade>>;
  /** spotřební lektvar / esence (nebojuje, použije se na předmět) */
  potion?: PotionDef;
  /** předmět může vystřelit jen tolikrát za boj (náboje) */
  charges?: number;
  /** jedinečné schopnosti předmětu */
  hooks?: ItemHook[];
  /** zvláštní předmět mimo obchod: prokletý (silný, s nevýhodou, nelze prodat) / kovaný (od kováře) */
  special?: 'CURSED' | 'FORGED';
}

export interface StarUpgrade {
  actions?: ItemAction[];
  passives?: ItemPassive[];
}

export interface OwnedItem {
  uid: string;
  itemId: string;
  star: Star;
  sellBonus: number; // navýšení prodejní ceny (Pokladnice)
  vet?: number; // počet odbojovaných bitev (Veterán)
  /** trvalá vylepšení z lektvarů a esencí */
  mods?: ItemMods;
  /** volná pozice v inventáři (zlomky šířky a výšky plochy), bez ní se srovná do mřížky */
  pos?: [number, number];
}

export interface ItemMods {
  dmg?: number;
  crit?: number; // %
  shield?: number;
  heal?: number;
  cd?: number; // % rychlejší
  cdSec?: number; // o kolik sekund kratší časovač
  burn?: number;
  poison?: number;
  bleed?: number;
  shock?: number;
  multi?: number; // opakované výstřely navíc
  lifesteal?: boolean;
  /** trvale získané max. životy (schopnosti „trvale získej“) */
  maxHp?: number;
  /** předmět se počítá i k tomuto národu (Pečeť spojenectví) */
  nation?: string;
}

export type PotionKind = 'DMG' | 'CRIT' | 'SHIELD' | 'HEAL' | 'CD' | 'SEAL' | 'LUCKY' | 'REROLLS' | 'STAR' | 'VOUCHER' | 'BREW' | 'MIRROR'
  | 'BLEED' | 'SHOCK' | 'BURN' | 'POISON' | 'MULTI' | 'CDSEC' | 'LIFESTEAL' // vylepšení předmětu
  | 'COPY' | 'MORPH' | 'PLATING' | 'APPEAR' // práce s předmětem
  | 'GOLD' | 'XP' | 'MAXHP' | 'INCOME' | 'LEVEL' | 'LUCK'; // okamžitý zisk
export interface PotionDef {
  kind: PotionKind;
  v: number;
  /** cena ve zlatě */
  price: number;
}

export interface FortSlot {
  type: SlotType;
  item: OwnedItem | null;
}

export interface ShopOffer {
  uid: string;
  itemId: string;
  price: number;
  frozen: boolean;
  sold: boolean;
  /** šťastná nabídka „3 předměty zdarma“ */
  free?: boolean;
}

export interface NationDef {
  id: string;
  name: string;
  adjective: string;
  difficulty: 1 | 2 | 3;
  difficultyNote: string;
  description: string;
  bonuses: string[];
  color: string;
  flag: string; // klíč vlajky
  favoredTags: Tag[];
  bannedTags?: Tag[];
  tagDmgPct?: Partial<Record<Tag, number>>;
  tagCdPct?: Partial<Record<Tag, number>>;
  maxHpPct?: number;
  maxHpFlat?: number;
  dayGold?: number;
  startGold?: number;
  luck?: number; // % štěstí
  slotDelta?: number;
  shieldPct?: number;
  healPct?: number;
  burnPct?: number;
  poisonPct?: number;
  regenPct?: number;
  isolatedDmgPct?: number; // předměty bez sousedů
  adjacencyMult?: number; // násobič pasivních efektů na sousedy
  interest?: boolean;
  extraShipmentChoice?: boolean;
  multiPct?: number;
  bronzeCdPct?: number;
  dayXp?: number;
  lifeLossMult?: number;
  startLives?: number;
}

export interface PerkDef {
  id: string;
  name: string;
  description: string;
  art: string;
  startGold?: number;
  startXp?: number;
  maxHpFlat?: number;
  maxHpPct?: number;
  freeRerollsPerDay?: number;
  luck?: number;
  mergeOnce?: boolean; // od 7. dne se jednou sloučí dva předměty ★★ na ★★★
  /** požehnání: jen od návštěvníka (ne na začátku výpravy) */
  blessing?: boolean;
  critPct?: number; // +krit. všem poškozujícím předmětům
  shieldCrit?: number; // šance na dvojnásobný štít
  healCrit?: number; // šance na dvojnásobné léčení
  multiPct?: number; // +opakovaný výstřel předmětům s časovačem
  chest4?: boolean; // truhly nabízejí 4 předměty
  extraVisitorOption?: boolean; // návštěvníci nabízejí 3 možnosti
  dailyMaxHp?: number; // +max. životy každý den
  voucherEvery?: number; // kupecká směnka každých N dní
  grantLucky?: number; // zaručená šťastná přehození při získání
  grantSlots?: { type: SlotType; n: number }; // přestavba pozic při získání
  dmgFlat?: number; // +poškození všem poškozujícím předmětům
  startRegen?: number;
  startShield?: number;
  extraLives?: number;
  interest?: boolean;
  shopBonus?: number;
  freeItemRarity?: Rarity;
  burnPct?: number;
  poisonPct?: number;
  cdPct?: number;
  /** předmět do batohu při výběru výsady */
  startItem?: string;
  /** speciální pozice hned při výběru */
  startSlots?: SlotType[];
  /** efekty v konkrétní dny (jako výsady Oaken Tower: „3. den získej pozici…“) */
  dayEffects?: { day: number; effects: EncounterEffect[] }[];
}

export type EncounterEffect =
  | { kind: 'GOLD'; amount: number }
  | { kind: 'XP'; amount: number }
  | { kind: 'LIFE'; amount: number }
  | { kind: 'FREE_ITEM'; rarity: Rarity | 'ANY'; star: Star; tag?: Tag | 'MAIN'; mods?: ItemMods }
  | { kind: 'ADD_SLOT_TYPE'; slotType: SlotType }
  | { kind: 'UPGRADE_RANDOM' }
  | { kind: 'MAXHP'; amount: number }
  | { kind: 'STASH'; amount: number }
  | { kind: 'PERK'; perkId: string }
  | { kind: 'RES'; res: Resource; amount: number }
  | { kind: 'VILLAGER'; amount: number }
  | { kind: 'LUCK'; amount: number }
  | { kind: 'REROLL'; amount: number }
  /** lektvar(y) do batohu; potionId 'RANDOM' = náhodná lahvička vylepšení */
  | { kind: 'POTION'; potionId: string; count: number }
  /** trvalý bonus na začátku každého dne */
  | { kind: 'DAILY'; xp?: number; rerolls?: number; gold?: number }
  /** nabídne výběr ze dvou náhodných požehnání */
  | { kind: 'BLESSING' }
  /** n náhodných obyčejných pozic se změní na náhodné speciální */
  | { kind: 'RANDOM_SLOTS'; n: number }
  /** náhodný zvláštní předmět (prokletý / kovaný) do batohu */
  | { kind: 'SPECIAL_ITEM'; special: 'CURSED' | 'FORGED' }
  /** efekt se uplatní až za `days` dní (jako „Zítra: najdi dračí poklad“ v Oaken Tower) */
  | { kind: 'DELAYED'; days: number; label: string; effects: EncounterEffect[] }
  /** trvalé vylepšení předmětů v pevnosti (jako lektvar); one = jen jeden náhodný vhodný předmět */
  | { kind: 'BUFF'; need: 'DMG' | 'SHIELD' | 'HEAL' | 'ANY'; mods: { dmg?: number; crit?: number; shield?: number; heal?: number; cd?: number }; one?: boolean };

export interface ChoiceDef {
  id: string;
  name: string;
  description: string;
  art: string;
  effects: EncounterEffect[];
  minLevel?: number;
  weight?: number;
  /** jen pro pevné návštěvy (nepadá náhodně) */
  fixed?: boolean;
}

export interface SideSetup {
  name: string;
  nationId: string;
  level: number;
  maxHp: number;
  slots: FortSlot[]; // 12 pozic (4 patra × 3)
  unlocked: number;
  perks: string[];
  gold: number;
  isGhost: boolean;
  isBoss: boolean;
  /** soupeř jako jiný hráč: přezdívka a jeho bilance ve stejném dni */
  player?: { nick: string; wins: number; lives: number; day: number };
}

export interface GhostSnapshot {
  id: string;
  day: number;
  wins: number;
  nationId: string;
  level: number;
  maxHp: number;
  slots: FortSlot[];
  unlocked: number;
  perks: string[];
  gold: number;
  label: string;
  savedAt: number;
}

export interface BattleSummary {
  day: number;
  won: boolean;
  draw: boolean;
  opponentName: string;
  damageDealt: number;
}

export interface RunState {
  version: number;
  runId: string;
  seed: number;
  nationId: string;
  /** národy, jejichž předměty se objevují v obchodě (min. 8) */
  pool?: string[];
  day: number;
  gold: number;
  res: { FOOD: number; WOOD: number; STONE: number };
  villagers: number; // najatí osadníci
  work: { WOOD: number; STONE: number; GOLD: number }; // zbytek sbírá jídlo
  xp: number;
  level: number;
  wins: number;
  lives: number;
  maxLivesBonus: number;
  bonusMaxHp: number;
  endless: boolean;
  victoryShown: boolean;
  slots: FortSlot[];
  stash: (OwnedItem | null)[];
  shop: ShopOffer[];
  rerollCount: number;
  freeRerollsLeft: number;
  perks: string[];
  pendingChoice: { kind: 'PERK' | 'ENCOUNTER' | 'SHIPMENT' | 'CHEST'; options: string[]; chestUid?: string; visitor?: string; visitors?: string[] } | null;
  queuedShipments: number;
  history: BattleSummary[];
  /** zvolené možnosti návštěv podle dne (den → id možnosti) */
  picks?: Record<number, string>;
  /** celkové poškození jednotlivých předmětů za výpravu (podle uid) */
  itemDamage?: Record<string, number>;
  /** hodnost obtížnosti (0 = Rekrut) */
  rank?: number;
  /** klíč denní výzvy (YYYY-MM-DD), pokud jde o denní výzvu */
  daily?: string;
  /** id modifikátoru denní výzvy */
  dailyMod?: string;
  /** zaručené šťastné nabídky (Lektvar štěstí) */
  luckyRerolls?: number;
  /** základní štěstí v % (z událostí a výsad) */
  luck?: number;
  /** aktuální šťastná nabídka v obchodě */
  lucky?: 'COPIES' | 'RARE' | 'NATION' | 'SINGLE' | 'POTIONS' | 'SALE' | 'TAG' | null;
  /** výsada Slučování už použita */
  mergeUsed?: boolean;
  /** předměty, které se díky Lektvaru přízně objevují v obchodě častěji */
  favored?: string[];
  /** trvalé denní bonusy od návštěvníků; přehození se sčítají (nevyužitá zůstávají) */
  perDay?: { xp: number; rerolls: number; gold: number };
  /** porazil boss během výpravy */
  bossKills?: number;
  phase: 'SHOP' | 'BATTLE' | 'ENDED';
  opponent: SideSetup | null;
  bestBattleDamage: number;
  totalDamage: number;
  ended?: 'VICTORY' | 'DEFEAT';
  lastIncome: number;
  /** odložené efekty od návštěvníků */
  delayed?: { day: number; label: string; effects: EncounterEffect[] }[];
}

export interface HallOfFameEntry {
  runId: string;
  nationId: string;
  wins: number;
  day: number;
  endedAt: number;
  result: 'VICTORY' | 'DEFEAT' | 'ABANDONED';
  level: number;
  title: string;
  rank?: number;
  daily?: string;
}

export interface GlobalStats {
  totalRuns: number;
  victories: number;
  bestWins: number;
  highestBattleDamage: number;
  nationPlays: Record<string, number>;
  hallOfFame: HallOfFameEntry[];
  /** nejvyšší odemčená hodnost obtížnosti */
  rankUnlocked?: number;
  /** nejvyšší dokončená hodnost (10 vítězství) */
  rankBeaten?: number;
  /** nejlepší počet vítězství v denní výzvě podle data */
  dailyBest?: Record<string, number>;
  /** odemčené úspěchy (id → čas) */
  achievements?: Record<string, number>;
  /** celkem vyhraných bitev */
  battlesWon?: number;
}
