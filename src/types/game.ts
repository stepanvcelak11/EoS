// ============================================================================
// Empires of Synergy – jediný zdroj pravdy pro všechny datové modely
// ============================================================================

export type Lane = 'TOP' | 'MID' | 'BOT';
export type AgeTier = 1 | 2 | 3 | 4; // I: Osada, II: Království, III: Impérium, IV: Zlatý věk
export type BuildingCategory = 'PRODUCTION' | 'SUPPORT' | 'ECONOMY_DEFENSE';
export type UnitRole = 'SPEARMAN' | 'ARCHER' | 'CAVALRY' | 'SIEGE' | 'HERO';
export type StatusType = 'BURN' | 'POISON' | 'BLEED' | 'SHOCK' | 'SHIELD' | 'REGEN';
export type Rarity = 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';
export type SynergyTag = 'FIRE' | 'POISON' | 'BLEED' | 'LIGHTNING' | 'MULTICAST' | 'SHIELD' | 'ECONOMY';
export type SlotType = 'NORMAL' | 'BURN_CRATER' | 'ECHO_SPRING' | 'POISON_SWAMP' | 'HOLY_WELL' | 'GOLD_VEIN';
export type TerrainFeature = 'FOREST' | 'RIVER' | 'HILL';
export type Tier = 1 | 2 | 3;

export type TriggerEvent =
  | 'ON_BATTLE_START'
  | 'ON_SPAWN'
  | 'ON_ATTACK'
  | 'ON_HIT'
  | 'ON_CRIT'
  | 'ON_KILL'
  | 'ON_DEATH'
  | 'ON_STATUS_APPLIED'; // např. při aplikaci JEDU spustí LÉČENÍ

export type ActionType =
  | 'APPLY_STATUS' // přidá stacky Hoření/Jedu/Krvácení/Šoku/Štítu/Regenerace
  | 'HEAL_NEAREST_ALLY'
  | 'CHAIN_LIGHTNING' // přeskočí na N cílů
  | 'AOE_BLAST' // plošné poškození
  | 'MULTICAST_REPEAT' // okamžitě zopakuje útok
  | 'REDUCE_COOLDOWN' // zkrátí cooldown mateřské budovy
  | 'BUFF_ATTACK_SPEED';

export interface StatBonuses {
  hpPercent?: number;
  damageFlat?: number;
  damagePercent?: number;
  attackSpeedPercent?: number;
  cooldownReductionPercent?: number;
  multicastChance?: number; // 0.0 až 1.0+ (hodnoty > 1.0 garantují extra seslání!)
  startingShield?: number;
  rangePercent?: number;
  speedPercent?: number;
  critChance?: number;
  lifestealPercent?: number;
}

export interface TriggerDef {
  event: TriggerEvent;
  filterStatus?: StatusType;
  chance: number; // 0.0 až 1.0
  action: ActionType;
  value: number; // stacky, poškození nebo léčení
  radius?: number;
  status?: StatusType; // pro APPLY_STATUS – jaký status aplikovat
  selfTarget?: boolean; // APPLY_STATUS na sebe (Štít, Regenerace)
}

export interface Modifier {
  id: string;
  sourceName: string; // např. "Kovárna", "Ohnivý kráter", "Elixír jedu"
  isPermanent: boolean; // zlatý odznak v UI pokud true, zelený pokud false
  statBonuses?: StatBonuses;
  triggers?: TriggerDef[];
  sourceNodeId?: string; // odkud pozičně pochází (pro šipky v inspektoru)
  sealed?: boolean;
}

export interface MapNode {
  id: string;
  x: number; // normalizované 0..1 souřadnice na plátně království
  y: number;
  adjacentNodeIds: string[]; // hrany grafu pro synergie sousedství
  slotType: SlotType;
  terrainFeature?: TerrainFeature;
  unlockOrder: number; // pořadí odemykání (1 = od začátku)
}

export interface PlacedBuilding {
  instanceId: string;
  buildingId: string;
  nodeId: string;
  tier: Tier;
  lane: Lane;
  permanentModifiers: Modifier[]; // přežije přesun budovy!
  positionalModifiers: Modifier[]; // dynamicky přepočítávané z uzlu a sousedů
  goldInvested: number;
}

// ---------------------------------------------------------------------------
// Definice obsahu
// ---------------------------------------------------------------------------

export interface UnitTemplate {
  name: string;
  role: UnitRole;
  hp: number;
  damage: number;
  attackSpeed: number; // útoků za sekundu
  range: number; // px ve světě bitvy
  speed: number; // px/s
  count: number; // velikost oddílu
  projectile?: 'ARROW' | 'BOLT' | 'STONE' | 'ORB';
  splash?: number; // poloměr plošného poškození
}

export interface EvolutionDef {
  name: string;
  description: string;
  ownModifiers?: Modifier[]; // vlastní jednotky budovy
  auraModifiers?: Modifier[]; // dává sousedním budovám
  extraCount?: number;
}

export interface StructureTemplate {
  name: string;
  hp: number;
  damage: number;
  attackSpeed: number;
  range: number;
  taunt?: number; // poloměr provokace
  frontX: number; // vzdálenost od středu bojiště (0 = most, 1 = hrad)
}

export interface BuildingDef {
  id: string;
  name: string;
  category: BuildingCategory;
  rarity: Rarity;
  cost: number;
  tags: SynergyTag[];
  icon: string;
  description: string;
  unit?: UnitTemplate;
  cooldown?: number; // sekundy mezi vlnami
  structure?: StructureTemplate;
  goldPerDay?: [number, number, number];
  freeRerolls?: [number, number, number];
  auraTargets?: 'ADJACENT';
  evolutions: [EvolutionDef, EvolutionDef, EvolutionDef];
  buildingHp: number;
  isHero?: boolean;
}

export interface HeroDef {
  id: string;
  buildingId: string; // hrdina je umístěn na mapě jako speciální budova
  name: string;
  title: string;
  description: string;
  abilityName: string;
  abilityDescription: string;
  auraName: string;
  auraDescription: string;
  unit: UnitTemplate;
  abilityCooldown: number;
  color: string;
}

export interface NationDef {
  id: string;
  name: string;
  motto: string;
  description: string;
  bonuses: string[];
  color: string;
  accent: string;
  globalModifier: Modifier;
  goldBonus: number;
  forestBonus?: boolean;
  smithyMultiplier?: number;
  auraMultipliers?: Record<string, number>; // zesílení aur konkrétních podpůrných budov
  terrainAffinity?: { feature: TerrainFeature; name: string; statBonuses?: StatBonuses; triggers?: TriggerDef[] };
  roleBonuses?: Partial<Record<UnitRole, StatBonuses>>;
  roleTriggers?: Partial<Record<UnitRole, TriggerDef[]>>;
  favoredTags: SynergyTag[];
  difficulty: 1 | 2 | 3; // 1 = snadná, 2 = střední, 3 = těžká
  difficultyNote: string;
  prestigeLossMultiplier: number;
  interest?: boolean; // úroky z ušetřeného zlata (1 zl. za každých 5, max 3)
}

export type ConsumableEffect =
  | { kind: 'MODIFIER'; modifier: Omit<Modifier, 'id' | 'isPermanent'> }
  | { kind: 'TIER_UP' }
  | { kind: 'SEAL' };

export interface ConsumableDef {
  id: string;
  name: string;
  rarity: Rarity;
  cost: number;
  tags: SynergyTag[];
  icon: string;
  description: string;
  effect: ConsumableEffect;
}

export interface SlotDef {
  type: SlotType;
  name: string;
  description: string;
  color: string;
  glow: string;
  icon: string;
  modifier?: Omit<Modifier, 'id' | 'isPermanent'>;
  goldPerDay?: number;
}

export interface PerkDef {
  id: string;
  name: string;
  description: string;
  icon: string;
  globalModifier?: Omit<Modifier, 'id' | 'isPermanent'>;
  goldBonus?: number;
  townCenterHp?: number;
  shopDiscount?: number;
}

export type EncounterEffect =
  | { kind: 'ADD_SLOT'; slotType: SlotType; count: number }
  | { kind: 'PERK'; perkId: string }
  | { kind: 'FREE_BUILDING'; tier: Tier; rarity: Rarity | 'ANY' }
  | { kind: 'FREE_CONSUMABLE'; consumableId: string; count: number }
  | { kind: 'GOLD'; amount: number }
  | { kind: 'UNLOCK_NODE'; count: number }
  | { kind: 'XP'; amount: number }
  | { kind: 'PRESTIGE'; amount: number };

export interface EncounterDef {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: 'SLOT' | 'PERK' | 'BUILDING' | 'CONSUMABLE' | 'ECONOMY';
  effects: EncounterEffect[];
  endlessOnly?: boolean;
  weight: number;
}

export interface AIArchetype {
  id: string;
  name: string;
  description: string;
  nationId: string;
  heroId: string;
  preferredBuildings: { id: string; weight: number }[];
  preferredConsumables: string[];
  preferredSlots: SlotType[];
  laneStrategy: 'SPREAD' | 'FOCUS_MID' | 'FOCUS_TOP_BOT' | 'BALANCED';
}

// ---------------------------------------------------------------------------
// Stav běhu
// ---------------------------------------------------------------------------

export type CardKind = 'BUILDING' | 'CONSUMABLE';

export interface ShopCard {
  uid: string;
  kind: CardKind;
  defId: string;
  price: number;
  sold?: boolean;
}

export interface InventoryItem {
  uid: string;
  kind: CardKind;
  defId: string;
  tier: Tier;
}

export interface BattleSummary {
  day: number;
  won: boolean;
  opponentName: string;
  damageDealt: number;
  bestHit: number;
  duration: number;
}

export interface KingdomSnapshot {
  id: string;
  day: number;
  nationId: string;
  heroId: string;
  placedBuildings: PlacedBuilding[];
  nodes: MapNode[];
  activePerks: string[];
  totalPower: number;
  label: string;
  savedAt: number;
}

export interface OpponentState {
  name: string;
  archetypeId: string;
  isGhost: boolean;
  isBoss: boolean;
  nationId: string;
  heroId: string;
  nodes: MapNode[];
  buildings: PlacedBuilding[];
  activePerks: string[];
  hpMultiplier: number;
  damageMultiplier: number;
  townCenterHp: number;
  bossModifiers: Modifier[];
  totalPower: number;
}

export interface RunState {
  version: number;
  runId: string;
  seed: number;
  nationId: string;
  heroId: string;
  day: number;
  gold: number;
  xp: number;
  age: AgeTier;
  trophies: number;
  prestige: number;
  endless: boolean;
  victoryShown: boolean;
  victoryDay: number;
  nodes: MapNode[];
  bonusNodes: number;
  buildings: PlacedBuilding[];
  shop: ShopCard[];
  freeRerollsLeft: number;
  rerollCount: number;
  inventory: InventoryItem[];
  activePerks: string[];
  pendingEncounter: string[] | null;
  encounterDaysDone: number[];
  history: BattleSummary[];
  phase: 'SHOP' | 'BATTLE' | 'ENDED';
  opponent: OpponentState | null;
  bestHit: number;
  totalDamage: number;
  bestBattleDamage: number;
  ended?: 'VICTORY' | 'DEFEAT' | 'EMPEROR';
  lastIncome: number;
}

export interface HallOfFameEntry {
  runId: string;
  nationId: string;
  heroId: string;
  trophies: number;
  day: number;
  endedAt: number;
  result: 'VICTORY' | 'DEFEAT' | 'EMPEROR' | 'ABANDONED';
  totalPower: number;
  title: string;
}

export interface GlobalStats {
  totalRuns: number;
  victories: number;
  bestEndlessStreak: number;
  highestBattleDamage: number;
  bestHit: number;
  nationPlays: Record<string, number>;
  emperorTitle: boolean;
  hallOfFame: HallOfFameEntry[];
}
