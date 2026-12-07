import type { MapNode, SlotDef, SlotType, TerrainFeature } from '../types/game';

export const SLOTS: SlotDef[] = [
  {
    type: 'NORMAL',
    name: 'Obyčejné pole',
    description: 'Úrodná půda bez zvláštních vlastností.',
    color: '#a3a370',
    glow: 'rgba(0,0,0,0)',
    icon: '▫️',
  },
  {
    type: 'BURN_CRATER',
    name: 'Ohnivý kráter',
    description: 'Budova na tomto poli: útoky mají 40% šanci přidat 2 Hoření.',
    color: '#c2410c',
    glow: 'rgba(249,115,22,0.55)',
    icon: '🌋',
    modifier: {
      sourceName: 'Ohnivý kráter',
      triggers: [{ event: 'ON_HIT', chance: 0.4, action: 'APPLY_STATUS', status: 'BURN', value: 2 }],
    },
  },
  {
    type: 'ECHO_SPRING',
    name: 'Pramen ozvěny',
    description: 'Budova na tomto poli: +30 % šance na Multicast.',
    color: '#ca8a04',
    glow: 'rgba(250,204,21,0.55)',
    icon: '✨',
    modifier: { sourceName: 'Pramen ozvěny', statBonuses: { multicastChance: 0.3 } },
  },
  {
    type: 'POISON_SWAMP',
    name: 'Jedovatá bažina',
    description: 'Budova na tomto poli: útoky mají 45% šanci přidat 2 Jed.',
    color: '#6b21a8',
    glow: 'rgba(168,85,247,0.5)',
    icon: '🫧',
    modifier: {
      sourceName: 'Jedovatá bažina',
      triggers: [{ event: 'ON_HIT', chance: 0.45, action: 'APPLY_STATUS', status: 'POISON', value: 2 }],
    },
  },
  {
    type: 'HOLY_WELL',
    name: 'Svatá studna',
    description: 'Budova na tomto poli: +25 % životů a 4 Regenerace při nasazení.',
    color: '#0ea5e9',
    glow: 'rgba(125,211,252,0.55)',
    icon: '⛲',
    modifier: {
      sourceName: 'Svatá studna',
      statBonuses: { hpPercent: 0.25 },
      triggers: [{ event: 'ON_SPAWN', chance: 1, action: 'APPLY_STATUS', status: 'REGEN', value: 4, selfTarget: true }],
    },
  },
  {
    type: 'GOLD_VEIN',
    name: 'Zlatá žíla',
    description: 'Jakákoliv budova na tomto poli přináší +2 zlaté denně a +10 % poškození.',
    color: '#d97706',
    glow: 'rgba(251,191,36,0.6)',
    icon: '🪙',
    goldPerDay: 2,
    modifier: { sourceName: 'Zlatá žíla', statBonuses: { damagePercent: 0.1 } },
  },
];

export const SLOT_MAP: Record<SlotType, SlotDef> = Object.fromEntries(SLOTS.map((s) => [s.type, s])) as Record<SlotType, SlotDef>;

export const TERRAIN_LABEL: Record<TerrainFeature, string> = {
  FOREST: 'Les',
  RIVER: 'Řeka',
  HILL: 'Kopec',
};

export const TERRAIN_DESC: Record<TerrainFeature, string> = {
  FOREST: 'Lesní pole: +5 % životů (Lesní království: +20 % poškození a šance na Jed i pro sousedy).',
  RIVER: 'Říční pole: vodní mlýn zkracuje dobu mezi vlnami o 12 %.',
  HILL: 'Kopec: +15 % poškození a +10 % dostřel.',
};

// Pevný graf uzlů království. Pořadí odemykání: 1 = od začátku, 2-4 věky, 5-6 setkání.
export function createBaseNodes(): MapNode[] {
  const raw: [string, number, number, number, TerrainFeature | undefined][] = [
    ['n1', 0.36, 0.17, 1, 'FOREST'],
    ['n2', 0.6, 0.2, 1, undefined],
    ['n3', 0.4, 0.5, 1, undefined],
    ['n4', 0.64, 0.5, 1, undefined],
    ['n5', 0.36, 0.83, 1, 'HILL'],
    ['n6', 0.6, 0.8, 1, undefined],
    ['n7', 0.84, 0.3, 2, 'RIVER'],
    ['n8', 0.85, 0.66, 3, undefined],
    ['n9', 0.19, 0.3, 4, 'FOREST'],
    ['n10', 0.19, 0.7, 5, 'HILL'],
    ['n11', 0.84, 0.91, 6, 'RIVER'],
  ];
  const edges: [string, string][] = [
    ['n1', 'n2'], ['n1', 'n3'], ['n1', 'n9'], ['n2', 'n4'], ['n2', 'n7'], ['n3', 'n4'], ['n3', 'n5'],
    ['n3', 'n9'], ['n3', 'n10'], ['n4', 'n6'], ['n4', 'n7'], ['n4', 'n8'], ['n5', 'n6'], ['n5', 'n10'],
    ['n6', 'n8'], ['n6', 'n11'], ['n7', 'n8'], ['n8', 'n11'], ['n9', 'n10'],
  ];
  return raw.map(([id, x, y, unlockOrder, terrainFeature]) => ({
    id,
    x,
    y,
    unlockOrder,
    terrainFeature,
    slotType: 'NORMAL' as SlotType,
    adjacentNodeIds: edges.filter((e) => e[0] === id || e[1] === id).map((e) => (e[0] === id ? e[1] : e[0])),
  }));
}

export function defaultLaneForNode(node: MapNode): 'TOP' | 'MID' | 'BOT' {
  if (node.y < 0.36) return 'TOP';
  if (node.y > 0.64) return 'BOT';
  return 'MID';
}
