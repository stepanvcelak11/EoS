import type { ConsumableDef } from '../types/game';

export const CONSUMABLES: ConsumableDef[] = [
  {
    id: 'poison_elixir',
    name: 'Elixír jedu',
    rarity: 'COMMON',
    cost: 2,
    tags: ['POISON'],
    icon: '🧪',
    description: 'Trvale: útoky jednotek mají 40% šanci přidat 2 Jed.',
    effect: {
      kind: 'MODIFIER',
      modifier: {
        sourceName: 'Elixír jedu',
        triggers: [{ event: 'ON_HIT', chance: 0.4, action: 'APPLY_STATUS', status: 'POISON', value: 2 }],
      },
    },
  },
  {
    id: 'echo_rune',
    name: 'Runa ozvěny',
    rarity: 'RARE',
    cost: 4,
    tags: ['MULTICAST'],
    icon: '🔮',
    description: 'Trvale: +25 % šance na Multicast.',
    effect: { kind: 'MODIFIER', modifier: { sourceName: 'Runa ozvěny', statBonuses: { multicastChance: 0.25 } } },
  },
  {
    id: 'smith_blueprint',
    name: 'Kovářský nákres',
    rarity: 'LEGENDARY',
    cost: 7,
    tags: ['ECONOMY'],
    icon: '📜',
    description: 'Vylepší budovu o jednu úroveň (★ → ★★ → ★★★) a zapečetí její poziční bonusy.',
    effect: { kind: 'TIER_UP' },
  },
  {
    id: 'fire_scroll',
    name: 'Svitek ohně',
    rarity: 'COMMON',
    cost: 2,
    tags: ['FIRE'],
    icon: '📕',
    description: 'Trvale: útoky mají 35% šanci zapálit cíl (3 Hoření).',
    effect: {
      kind: 'MODIFIER',
      modifier: {
        sourceName: 'Svitek ohně',
        triggers: [{ event: 'ON_HIT', chance: 0.35, action: 'APPLY_STATUS', status: 'BURN', value: 3 }],
      },
    },
  },
  {
    id: 'storm_ampoule',
    name: 'Ampule bouře',
    rarity: 'RARE',
    cost: 3,
    tags: ['LIGHTNING'],
    icon: '🌀',
    description: 'Trvale: zásahy mají 45% šanci přidat 1 Šok a kritické zásahy vyšlou řetězový blesk (20).',
    effect: {
      kind: 'MODIFIER',
      modifier: {
        sourceName: 'Ampule bouře',
        triggers: [
          { event: 'ON_HIT', chance: 0.45, action: 'APPLY_STATUS', status: 'SHOCK', value: 1 },
          { event: 'ON_CRIT', chance: 1, action: 'CHAIN_LIGHTNING', value: 20, radius: 130 },
        ],
      },
    },
  },
  {
    id: 'life_blessing',
    name: 'Požehnání života',
    rarity: 'COMMON',
    cost: 3,
    tags: ['SHIELD'],
    icon: '💖',
    description: 'Trvale: +25 % životů a 4 Regenerace při nasazení.',
    effect: {
      kind: 'MODIFIER',
      modifier: {
        sourceName: 'Požehnání života',
        statBonuses: { hpPercent: 0.25 },
        triggers: [{ event: 'ON_SPAWN', chance: 1, action: 'APPLY_STATUS', status: 'REGEN', value: 4, selfTarget: true }],
      },
    },
  },
  {
    id: 'tactical_map',
    name: 'Taktická mapa',
    rarity: 'RARE',
    cost: 3,
    tags: ['ECONOMY'],
    icon: '🗺️',
    description: 'Trvale: −20 % doba mezi vlnami posil a +10 % rychlost útoku.',
    effect: {
      kind: 'MODIFIER',
      modifier: { sourceName: 'Taktická mapa', statBonuses: { cooldownReductionPercent: 0.2, attackSpeedPercent: 0.1 } },
    },
  },
  {
    id: 'royal_seal',
    name: 'Královská pečeť',
    rarity: 'EPIC',
    cost: 5,
    tags: ['MULTICAST', 'SHIELD'],
    icon: '🔏',
    description: 'Okamžitě zapečetí všechny aktuální poziční bonusy budovy jako trvalé.',
    effect: { kind: 'SEAL' },
  },
];

export const CONSUMABLE_MAP: Record<string, ConsumableDef> = Object.fromEntries(CONSUMABLES.map((c) => [c.id, c]));
