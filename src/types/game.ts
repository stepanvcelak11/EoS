// Datové modely hry „Empires of Synergy" – autobattler s pevností, batohem a předměty na časovačích

export type Rarity = 'BRONZE' | 'SILVER' | 'GOLD' | 'DIAMOND';
export type Tag = 'INFANTRY' | 'CAVALRY' | 'ARTILLERY' | 'FORT' | 'TRADE' | 'NAVAL' | 'MYSTIC';
/** 1 = bez hvězdy (z obchodu), 2 = ★, 3 = ★★ (sloučením), 4 = ★★★ (jen elixírem, přáním nebo výsadou) – jako v originále */
export type Star = 1 | 2 | 3 | 4;

/** Druh předmětu (jako typy zbraní v originále: meč, luk, kopí…) */
export type Kind = 'SABRE' | 'MUSKET' | 'PIKE' | 'AXE' | 'DAGGER' | 'MACE' | 'SHIELD' | 'ORDER' | 'STAFF' | 'TALISMAN' | 'GRENADE' | 'TOOL' | 'CANNON' | 'RING' | 'RELIC';

/** Základní hodnoty předmětu (bez hvězdy); každá hvězda je zdvojnásobí, kromě časovače, opakování a nábojů */
export type StatKey = 'dmg' | 'crit' | 'burn' | 'poison' | 'bleed' | 'shock' | 'block' | 'heal' | 'multi' | 'lifesteal' | 'charges';
export type ItemStats = Partial<Record<StatKey | 'cd', number>>;

/** Komu efekt patří: pozice vůči předmětu a filtr
 *  self, left, right (nejbližší předmět před / za tímto v pořadí věže), above, below, adj (sousedé), all, others,
 *  přípona Nat = jen předměty stejného národa (např. rightNat, nat = všechny vlastního národa, natOthers),
 *  kind:SABRE = vaše předměty daného druhu, has:burn = vaše předměty s danou hodnotou, one: = jeden náhodný z výběru */
export type FxSel = string;
/** Násobení hodnoty: za každý předmět národa, druhu, za 50 % kritu, za druh stavu, za úroveň… */
export type FxPer = 'nat' | 'natOthers' | `kind:${Kind}` | `has:${string}` | `adjKind:${Kind}` | 'adjC' | 'crit50' | 'critPct' | 'tCrit' | 'debuffs' | 'items' | 'level' | 'multi' | 'sell' | 'block' | 'amount';
export type FxStat = StatKey | 'cdPct' | 'shockDmg' | 'maxHp';
export type FxDo =
  /** přidej hodnotu (bonus jen do konce boje, perm = natrvalo) */
  | { k: 'ADD'; to: FxSel; stat: FxStat; v: number; perm?: boolean; per?: FxPer }
  /** spusť předměty (n krát) */
  | { k: 'TRIGGER'; to: FxSel; n: number }
  /** aplikuj stav na nepřítele */
  | { k: 'APPLY'; st: 'burn' | 'poison' | 'bleed' | 'shock'; v: number; per?: FxPer }
  /** způsob poškození navíc */
  | { k: 'DEAL'; v: number; per?: FxPer }
  | { k: 'SHIELD'; v: number; pctHp?: boolean; per?: FxPer }
  | { k: 'HEAL'; v: number; per?: FxPer }
  /** uber z aktuálního časovače (s) */
  | { k: 'CDR'; to: FxSel; v: number }
  /** očisti vlastní stavy (pct = procenta) */
  | { k: 'CLEANSE'; v: number; pct?: boolean }
  /** zmraz n nepřátelských předmětů na sec s (n = 99 všechny) */
  | { k: 'FREEZE'; n: number; sec: number }
  /** spusť poškození jedu / šoku na nepříteli n krát */
  | { k: 'TICK'; st: 'poison' | 'shock'; n: number }
  /** zničí část nepřátelského štítu */
  | { k: 'BREAK'; pct: number }
  /** dej předmětu náhodný stav (hoření, jed, krvácení, šok) */
  | { k: 'DEBUFF'; to: FxSel; n: number; perm?: boolean }
  /** hospodářství (mimo boj, nebo i v boji) */
  | { k: 'GOLD'; v: number }
  | { k: 'XP'; v: number }
  | { k: 'SELL'; v: number }
  | { k: 'INCOME'; v: number }
  | { k: 'POTION'; n: number }
  | { k: 'LEVEL'; v: number }
  /** získej předmět(y) do batohu (id, nebo nat = náhodný předmět vlastního národa) */
  | { k: 'GAIN'; id: string; n: number }
  /** spusť znovu efekty „na začátku boje“ */
  | { k: 'RESTART'; n: number };

export type FxWhen =
  | 'START' // na začátku boje
  | 'FIRE' // při spuštění tohoto předmětu
  | 'FIRST' // při prvních n spuštěních (n, výchozí 1)
  | 'EVERY' // každé n-té spuštění
  | 'CRIT' // když tento předmět kriticky zasáhne
  | 'ANY_CRIT' // když kterýkoli váš předmět kriticky zasáhne
  | 'ALLY' // když se spustí jiný váš předmět odpovídající src
  | 'APPLY' // když aplikujete stav st (any = jakýkoli)
  | 'LIFESTEAL' // když jiný váš předmět ukradne životy (self = i tento)
  | 'HEALED' // když se vaše pevnost vyléčí (jiným předmětem)
  | 'SHOCK_TICK' // když se na nepříteli spustí šok
  | 'POISON_TICK' // když na nepříteli zapůsobí jed
  | 'GAIN_SHIELD' // když získáte štít
  | 'HURT' // když vás zasáhne nepřítel
  | 'DAY' // na začátku dne (i z batohu)
  | 'OBTAIN' // při získání
  | 'POTION_ON' // když na tento předmět použijete lektvar
  | 'POTION' // když použijete jakýkoli lektvar
  | 'LEVEL' // když získáte úroveň
  | 'SELL' // při prodeji
  | 'GOLD'; // když v boji získáte zlato
export interface Fx {
  on: FxWhen;
  n?: number;
  /** filtr pro ALLY (např. kind:SABRE, nat, left) */
  src?: FxSel;
  st?: 'burn' | 'poison' | 'bleed' | 'shock' | 'any';
  do: FxDo[];
}
/** Trvalé vlastnosti předmětu (bez spouštěče) */
export interface FxFlags {
  /** popraví nepřítele pod tímto podílem životů */
  execute?: number;
  /** násobek kritického zásahu (výchozí 2) */
  critMult?: number;
  /** stavy aplikuje tolikrát */
  applyTimes?: number;
  /** upíří léčení tolikrát */
  lsTimes?: number;
  /** na kritický zásah ukradne životy navíc tolikrát */
  critLs?: number;
  /** krvácení se při zásahu započítá tolikrát */
  bleedTimes?: number;
  /** hoření tiká o tolik % rychleji */
  burnFast?: number;
  /** šok se spouští tolikrát za sekundu */
  shockTimes?: number;
  /** předmět nemůže získat stav */
  immune?: 'bleed' | 'shock' | 'multi';
  /** efekty „na začátku boje“ se spustí tolikrát navíc */
  startTimes?: number;
}
export type SlotType = 'NORMAL'
  // plošné bonusy (rostou každé 3 dny)
  | 'DMG' | 'SHIELD' | 'CRIT' | 'MULTI' | 'HEAL' | 'LIFESTEAL' | 'BURN' | 'POISON' | 'BLEED' | 'SHOCK'
  // podmíněné podle druhu předmětu
  | 'MELEE' | 'ARTILLERY' | 'MAGIC'
  // bojové zvláštnosti
  | 'NIGHT' | 'VITALITY' | 'FROG'
  // denní efekty
  | 'TIME' | 'MIDAS' | 'PANDORA' | 'HEX' | 'WILD';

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
  /** spotřební lektvar / esence (nebojuje, použije se na předmět) */
  potion?: PotionDef;
  /** druh předmětu */
  kind?: Kind;
  /** základní hodnoty (bez hvězdy) */
  st?: ItemStats;
  /** efekty podle hvězd: [bez hvězdy, ★, ★★, ★★★] */
  fx?: [Fx[], Fx[], Fx[], Fx[]];
  /** trvalé vlastnosti podle hvězd */
  flags?: [FxFlags?, FxFlags?, FxFlags?, FxFlags?];
  /** cena ve zlatě (jinak podle vzácnosti) */
  price?: number;
  /** zvláštní předmět mimo běžný obchod: speciální (šťastný obchod), prokletý, kovaný */
  special?: 'SPECIAL' | 'CURSED' | 'FORGED';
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
  /** otočení směrových efektů (0–3, po 90°) – po Lekci balení */
  rot?: number;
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
  /** trvale zvýšené poškození šoku */
  shockDmg?: number;
  /** násobič časovače (Pozice času: každý den ×0,95) */
  cdMult?: number;
  /** trvale získané náboje */
  charges?: number;
  /** předmět se počítá i k tomuto národu (esence) */
  nation?: string;
  /** další národy (Káťino kopí: +5 náhodných národů) */
  nations?: string[];
}

export type PotionKind = 'DMG' | 'CRIT' | 'SHIELD' | 'HEAL' | 'CD' | 'SEAL' | 'LUCKY' | 'REROLLS' | 'STAR' | 'VOUCHER' | 'BREW' | 'MIRROR'
  | 'BLEED' | 'SHOCK' | 'BURN' | 'POISON' | 'MULTI' | 'CDSEC' | 'LIFESTEAL' // vylepšení předmětu
  | 'COPY' | 'MORPH' | 'PLATING' | 'APPEAR' // práce s předmětem
  | 'GOLD' | 'XP' | 'MAXHP' | 'INCOME' | 'LEVEL' | 'LUCK' // okamžitý zisk
  | 'ESSENCE' | 'SHARP' | 'CHARGES' | 'STARLIGHT' | 'MORPH_ANY' | 'SHOCKDMG' | 'CHEAP' | 'VAULT' | 'ROYAL'
  | 'CANDY' | 'PRESENT';
export type PotionGroup = 'ESSENCE' | 'VIAL' | 'LESSER' | 'POTION' | 'CANDY' | 'PRESENT' | 'SPECIAL';
export interface PotionDef {
  kind: PotionKind;
  v: number;
  /** cena ve zlatě */
  price: number;
  group?: PotionGroup;
  /** druhá hodnota (Brusný olej: krit.) */
  v2?: number;
  /** esence: národ, který předmětu přidá */
  nation?: string;
  /** lektvar pro posílení zbraně (Lékárník, Občerstvení) */
  weapon?: boolean;
  /** sladkost: co zlepšuje (hodnota = flat + v × počet snědených sladkostí) */
  candy?: 'CHEAP' | 'HEAL' | 'DMG' | 'SHIELD' | 'MAXHP' | 'CRIT';
  flat?: number;
  /** dárek: co obsahuje */
  present?: Rarity | 'VIALS' | 'SPECIAL';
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
  /** výprodej: poloviční cena */
  sale?: boolean;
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
  /** den výpravy (bonusy pozic) */
  day?: number;
  /** trvale zvýšené poškození šoku (Hromový lektvar) */
  shockBonus?: number;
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

export type TargetOp = 'UPGRADE' | 'SHIELD_MASTERY' | 'ENCHANT' | 'ASCEND' | 'CLAWS' | 'FROSTY' | 'WISH';
export interface PendingChoice {
  kind: 'PERK' | 'ENCOUNTER' | 'SHIPMENT' | 'CHEST' | 'DISCOVER' | 'TARGET';
  options: string[];
  chestUid?: string;
  visitor?: string;
  visitors?: string[];
  /** objev: vylepšení a hvězda nalezeného předmětu, případně den doručení */
  mods?: ItemMods;
  star?: Star;
  delayDay?: number;
  /** výběr cílového předmětu (možnosti = uid předmětů) */
  op?: TargetOp;
  cost?: number;
  title?: string;
  sub?: string;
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
  pendingChoice: PendingChoice | null;
  /** další volby čekající na řadu (dvojitá setkání ve dny 4, 6 a 9) */
  choiceQueue?: PendingChoice[];
  /** trvalé výhody ze setkání a požehnání (klíč → hodnota) */
  boons?: Record<string, number>;
  /** počitadla pro odemykání výsad (za tuto výpravu) */
  track?: Record<string, number>;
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
  /** trvalý příjem navíc z efektů předmětů (Přijem +X) */
  income?: number;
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
  /** počitadla pro odemykání výsad: ukončené výpravy */
  prog?: Record<string, number>;
  /** počitadla aktuální (poslední) výpravy */
  progLive?: { runId: string; track: Record<string, number> };
}
