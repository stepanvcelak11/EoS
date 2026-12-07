import type { BuildingDef, Modifier, StatBonuses, TriggerDef } from '../types/game';
import { HEROES } from './nations';

function m(id: string, sourceName: string, statBonuses?: StatBonuses, triggers?: TriggerDef[]): Modifier {
  return { id, sourceName, isPermanent: false, statBonuses, triggers };
}

export const TIER_MULT: Record<1 | 2 | 3, number> = { 1: 1, 2: 2, 3: 3.5 };

export const BUILDINGS: BuildingDef[] = [
  // ---------------------------------------------------------------- PRODUKCE
  {
    id: 'spear_barracks',
    name: 'Kasárna kopiníků',
    category: 'PRODUCTION',
    rarity: 'COMMON',
    cost: 3,
    tags: ['BLEED', 'SHIELD'],
    icon: '🛡️',
    description: 'Cvičí oddíly kopiníků – pevnou páteř každé armády. Silní proti jízdě.',
    unit: { name: 'Kopiník', role: 'SPEARMAN', hp: 95, damage: 9, attackSpeed: 1, range: 24, speed: 44, count: 3 },
    cooldown: 7,
    buildingHp: 240,
    evolutions: [
      { name: 'Domobrana', description: 'Tři kopiníci v každé vlně.' },
      {
        name: 'Falanga',
        description: 'Kopiníci začínají se Štítem 25.',
        ownModifiers: [m('ev_spear2', 'Falanga', { startingShield: 25 })],
      },
      {
        name: 'Železná stěna',
        description: 'Štít 60, +1 kopiník a 30% šance způsobit 3 Krvácení.',
        ownModifiers: [
          m('ev_spear3', 'Železná stěna', { startingShield: 60 }, [
            { event: 'ON_HIT', chance: 0.3, action: 'APPLY_STATUS', status: 'BLEED', value: 3 },
          ]),
        ],
        extraCount: 1,
      },
    ],
  },
  {
    id: 'archery_range',
    name: 'Střelnice lučištníků',
    category: 'PRODUCTION',
    rarity: 'COMMON',
    cost: 3,
    tags: ['POISON', 'MULTICAST'],
    icon: '🏹',
    description: 'Lučištníci drží odstup a kropí nepřítele šípy. Silní proti kopiníkům.',
    unit: { name: 'Lučištník', role: 'ARCHER', hp: 55, damage: 10, attackSpeed: 0.9, range: 160, speed: 44, count: 3, projectile: 'ARROW' },
    cooldown: 7,
    buildingHp: 200,
    evolutions: [
      { name: 'Lovci', description: 'Tři lučištníci v každé vlně.' },
      {
        name: 'Dlouhé luky',
        description: '+15 % dostřel a +15 % poškození.',
        ownModifiers: [m('ev_arch2', 'Dlouhé luky', { rangePercent: 0.15, damagePercent: 0.15 })],
      },
      {
        name: 'Šípová smršť',
        description: '+35 % Multicast a +1 lučištník.',
        ownModifiers: [m('ev_arch3', 'Šípová smršť', { rangePercent: 0.15, damagePercent: 0.15, multicastChance: 0.35 })],
        extraCount: 1,
      },
    ],
  },
  {
    id: 'cavalry_stables',
    name: 'Stáje těžké jízdy',
    category: 'PRODUCTION',
    rarity: 'RARE',
    cost: 4,
    tags: ['BLEED'],
    icon: '🐎',
    description: 'Těžká jízda prorazí frontu a vrhne se na lučištníky v zadních řadách.',
    unit: { name: 'Rytíř', role: 'CAVALRY', hp: 145, damage: 14, attackSpeed: 0.8, range: 26, speed: 78, count: 2 },
    cooldown: 8,
    buildingHp: 240,
    evolutions: [
      { name: 'Jezdci', description: 'Dva jezdci v každé vlně.' },
      {
        name: 'Rytíři',
        description: '35% šance způsobit 3 Krvácení při zásahu.',
        ownModifiers: [
          m('ev_cav2', 'Rytíři', undefined, [{ event: 'ON_HIT', chance: 0.35, action: 'APPLY_STATUS', status: 'BLEED', value: 3 }]),
        ],
      },
      {
        name: 'Kyrysníci',
        description: '+20 % životů; zabití zrychlí útoky o 40 % na 3 s.',
        ownModifiers: [
          m('ev_cav3', 'Kyrysníci', { hpPercent: 0.2 }, [
            { event: 'ON_HIT', chance: 0.35, action: 'APPLY_STATUS', status: 'BLEED', value: 3 },
            { event: 'ON_KILL', chance: 1, action: 'BUFF_ATTACK_SPEED', value: 40 },
          ]),
        ],
      },
    ],
  },
  {
    id: 'siege_workshop',
    name: 'Dílna katapultů',
    category: 'PRODUCTION',
    rarity: 'RARE',
    cost: 5,
    tags: ['FIRE'],
    icon: '🪨',
    description: 'Katapulty metají balvany na velkou vzdálenost. 2,5× poškození budovám a hradbám.',
    unit: { name: 'Katapult', role: 'SIEGE', hp: 90, damage: 34, attackSpeed: 0.35, range: 230, speed: 30, count: 1, projectile: 'STONE', splash: 42 },
    cooldown: 10,
    buildingHp: 220,
    evolutions: [
      { name: 'Katapult', description: 'Jeden katapult v každé vlně.' },
      {
        name: 'Trebuchety',
        description: 'Každý dopad vyvolá výbuch (12 poškození, poloměr 60).',
        ownModifiers: [m('ev_siege2', 'Trebuchety', undefined, [{ event: 'ON_HIT', chance: 1, action: 'AOE_BLAST', value: 12, radius: 60 }])],
      },
      {
        name: 'Ohnivé koule',
        description: 'Výbuchy 20 poškození a každý zásah zapálí cíl (4 Hoření).',
        ownModifiers: [
          m('ev_siege3', 'Ohnivé koule', undefined, [
            { event: 'ON_HIT', chance: 1, action: 'AOE_BLAST', value: 20, radius: 65 },
            { event: 'ON_HIT', chance: 1, action: 'APPLY_STATUS', status: 'BURN', value: 4 },
          ]),
        ],
      },
    ],
  },
  {
    id: 'assassin_guild',
    name: 'Cech vrahů',
    category: 'PRODUCTION',
    rarity: 'EPIC',
    cost: 6,
    tags: ['BLEED', 'POISON'],
    icon: '🗡️',
    description: 'Rychlí zabijáci s otrávenými dýkami. Každý zásah může krvácet i otrávit.',
    unit: { name: 'Vrah', role: 'CAVALRY', hp: 70, damage: 8, attackSpeed: 1.8, range: 22, speed: 72, count: 2 },
    cooldown: 6,
    buildingHp: 200,
    evolutions: [
      {
        name: 'Stíny',
        description: '50% šance na 1 Krvácení a 50% šance na 1 Jed při zásahu.',
        ownModifiers: [
          m('ev_ass1', 'Stíny', undefined, [
            { event: 'ON_HIT', chance: 0.5, action: 'APPLY_STATUS', status: 'BLEED', value: 1 },
            { event: 'ON_HIT', chance: 0.5, action: 'APPLY_STATUS', status: 'POISON', value: 1 },
          ]),
        ],
      },
      {
        name: 'Jedové dýky',
        description: '+15 % kritická šance; kritický zásah přidá 4 Jed.',
        ownModifiers: [
          m('ev_ass2', 'Jedové dýky', { critChance: 0.15 }, [
            { event: 'ON_CRIT', chance: 1, action: 'APPLY_STATUS', status: 'POISON', value: 4 },
          ]),
        ],
      },
      {
        name: 'Stínové ostří',
        description: '+50 % Multicast; každé zabití zkrátí cooldown cechu o 1 s.',
        ownModifiers: [
          m('ev_ass3', 'Stínové ostří', { multicastChance: 0.5 }, [
            { event: 'ON_KILL', chance: 1, action: 'REDUCE_COOLDOWN', value: 1 },
          ]),
        ],
      },
    ],
  },
  {
    id: 'lightning_temple',
    name: 'Chrám blesků',
    category: 'PRODUCTION',
    rarity: 'EPIC',
    cost: 6,
    tags: ['LIGHTNING', 'MULTICAST'],
    icon: '⚡',
    description: 'Kněží bouře vrhají elektrické koule. Každý zásah přidá Šok – při 5 stacích udeří řetězový blesk.',
    unit: { name: 'Kněz bouře', role: 'ARCHER', hp: 52, damage: 8, attackSpeed: 0.8, range: 150, speed: 40, count: 2, projectile: 'ORB' },
    cooldown: 8,
    buildingHp: 200,
    evolutions: [
      {
        name: 'Akolyté',
        description: 'Každý zásah přidá 1 Šok.',
        ownModifiers: [m('ev_lt1', 'Akolyté', undefined, [{ event: 'ON_HIT', chance: 1, action: 'APPLY_STATUS', status: 'SHOCK', value: 1 }])],
      },
      {
        name: 'Bouřní kněží',
        description: 'Každý zásah přidá 2 Šok.',
        ownModifiers: [m('ev_lt2', 'Bouřní kněží', undefined, [{ event: 'ON_HIT', chance: 1, action: 'APPLY_STATUS', status: 'SHOCK', value: 2 }])],
      },
      {
        name: 'Hromovládci',
        description: '2 Šok při zásahu a 25% šance vyslat řetězový blesk (25) při útoku.',
        ownModifiers: [
          m('ev_lt3', 'Hromovládci', undefined, [
            { event: 'ON_HIT', chance: 1, action: 'APPLY_STATUS', status: 'SHOCK', value: 2 },
            { event: 'ON_ATTACK', chance: 0.25, action: 'CHAIN_LIGHTNING', value: 25, radius: 140 },
          ]),
        ],
      },
    ],
  },
  // ---------------------------------------------------------------- PODPORA
  {
    id: 'blacksmith',
    name: 'Kovárna',
    category: 'SUPPORT',
    rarity: 'COMMON',
    cost: 3,
    tags: ['BLEED'],
    icon: '⚒️',
    description: 'Ostří zbraně sousedních budov: více poškození a šance na Krvácení.',
    auraTargets: 'ADJACENT',
    buildingHp: 220,
    evolutions: [
      {
        name: 'Kovárna',
        description: 'Sousedé: +3 poškození, 30% šance na 2 Krvácení.',
        auraModifiers: [
          m('aura_smith1', 'Kovárna', { damageFlat: 3 }, [{ event: 'ON_HIT', chance: 0.3, action: 'APPLY_STATUS', status: 'BLEED', value: 2 }]),
        ],
      },
      {
        name: 'Zbrojnice',
        description: 'Sousedé: +5 poškození, +10 % poškození, 45% šance na 2 Krvácení.',
        auraModifiers: [
          m('aura_smith2', 'Zbrojnice', { damageFlat: 5, damagePercent: 0.1 }, [
            { event: 'ON_HIT', chance: 0.45, action: 'APPLY_STATUS', status: 'BLEED', value: 2 },
          ]),
        ],
      },
      {
        name: 'Mistrovská výheň',
        description: 'Sousedé: +8 poškození, +20 % poškození, 60% šance na 3 Krvácení.',
        auraModifiers: [
          m('aura_smith3', 'Mistrovská výheň', { damageFlat: 8, damagePercent: 0.2 }, [
            { event: 'ON_HIT', chance: 0.6, action: 'APPLY_STATUS', status: 'BLEED', value: 3 },
          ]),
        ],
      },
    ],
  },
  {
    id: 'alchemist_tower',
    name: 'Alchymistická věž',
    category: 'SUPPORT',
    rarity: 'RARE',
    cost: 4,
    tags: ['POISON'],
    icon: '⚗️',
    description: 'Napouští zbraně sousedů jedem. Kdykoliv jejich jednotky otráví nepřítele, mohou vyléčit spojence.',
    auraTargets: 'ADJACENT',
    buildingHp: 200,
    evolutions: [
      {
        name: 'Alchymistická věž',
        description: 'Sousedé: 40% šance na 2 Jed; při aplikaci Jedu 25% šance vyléčit spojence o 6.',
        auraModifiers: [
          m('aura_alch1', 'Alchymistická věž', undefined, [
            { event: 'ON_HIT', chance: 0.4, action: 'APPLY_STATUS', status: 'POISON', value: 2 },
            { event: 'ON_STATUS_APPLIED', filterStatus: 'POISON', chance: 0.25, action: 'HEAL_NEAREST_ALLY', value: 6, radius: 160 },
          ]),
        ],
      },
      {
        name: 'Laboratoř toxinů',
        description: 'Sousedé: 55% šance na 3 Jed; při Jedu 35% šance vyléčit spojence o 10.',
        auraModifiers: [
          m('aura_alch2', 'Laboratoř toxinů', undefined, [
            { event: 'ON_HIT', chance: 0.55, action: 'APPLY_STATUS', status: 'POISON', value: 3 },
            { event: 'ON_STATUS_APPLIED', filterStatus: 'POISON', chance: 0.35, action: 'HEAL_NEAREST_ALLY', value: 10, radius: 170 },
          ]),
        ],
      },
      {
        name: 'Velmistr jedů',
        description: 'Sousedé: 70% šance na 4 Jed; při Jedu 50% šance vyléčit o 15.',
        auraModifiers: [
          m('aura_alch3', 'Velmistr jedů', undefined, [
            { event: 'ON_HIT', chance: 0.7, action: 'APPLY_STATUS', status: 'POISON', value: 4 },
            { event: 'ON_STATUS_APPLIED', filterStatus: 'POISON', chance: 0.5, action: 'HEAL_NEAREST_ALLY', value: 15, radius: 180 },
          ]),
        ],
      },
    ],
  },
  {
    id: 'pitch_pit',
    name: 'Smolná jáma',
    category: 'SUPPORT',
    rarity: 'RARE',
    cost: 4,
    tags: ['FIRE'],
    icon: '🔥',
    description: 'Zapalné šípy a smola: sousedé zapalují cíle a zabití vyvolávají výbuchy.',
    auraTargets: 'ADJACENT',
    buildingHp: 200,
    evolutions: [
      {
        name: 'Smolná jáma',
        description: 'Sousedé: 35% šance na 2 Hoření; zabití: 30% šance na výbuch 15.',
        auraModifiers: [
          m('aura_pitch1', 'Smolná jáma', undefined, [
            { event: 'ON_HIT', chance: 0.35, action: 'APPLY_STATUS', status: 'BURN', value: 2 },
            { event: 'ON_KILL', chance: 0.3, action: 'AOE_BLAST', value: 15, radius: 60 },
          ]),
        ],
      },
      {
        name: 'Ohnivá dílna',
        description: 'Sousedé: 50% šance na 3 Hoření; zabití: 45% šance na výbuch 25.',
        auraModifiers: [
          m('aura_pitch2', 'Ohnivá dílna', undefined, [
            { event: 'ON_HIT', chance: 0.5, action: 'APPLY_STATUS', status: 'BURN', value: 3 },
            { event: 'ON_KILL', chance: 0.45, action: 'AOE_BLAST', value: 25, radius: 65 },
          ]),
        ],
      },
      {
        name: 'Pekelná výheň',
        description: 'Sousedé: 65% šance na 4 Hoření; zabití: 60% šance na výbuch 40.',
        auraModifiers: [
          m('aura_pitch3', 'Pekelná výheň', undefined, [
            { event: 'ON_HIT', chance: 0.65, action: 'APPLY_STATUS', status: 'BURN', value: 4 },
            { event: 'ON_KILL', chance: 0.6, action: 'AOE_BLAST', value: 40, radius: 75 },
          ]),
        ],
      },
    ],
  },
  {
    id: 'storm_tower',
    name: 'Věž bouří',
    category: 'SUPPORT',
    rarity: 'EPIC',
    cost: 5,
    tags: ['LIGHTNING'],
    icon: '🌩️',
    description: 'Nabíjí zbraně sousedů elektřinou: Šok a řetězové blesky při kritických zásazích.',
    auraTargets: 'ADJACENT',
    buildingHp: 200,
    evolutions: [
      {
        name: 'Věž bouří',
        description: 'Sousedé: 40% šance na 1 Šok; kritický zásah: 50% šance na řetězový blesk 18.',
        auraModifiers: [
          m('aura_storm1', 'Věž bouří', undefined, [
            { event: 'ON_HIT', chance: 0.4, action: 'APPLY_STATUS', status: 'SHOCK', value: 1 },
            { event: 'ON_CRIT', chance: 0.5, action: 'CHAIN_LIGHTNING', value: 18, radius: 130 },
          ]),
        ],
      },
      {
        name: 'Hromová věž',
        description: 'Sousedé: 55% šance na 2 Šok; kritický zásah: 70% šance na blesk 28.',
        auraModifiers: [
          m('aura_storm2', 'Hromová věž', undefined, [
            { event: 'ON_HIT', chance: 0.55, action: 'APPLY_STATUS', status: 'SHOCK', value: 2 },
            { event: 'ON_CRIT', chance: 0.7, action: 'CHAIN_LIGHTNING', value: 28, radius: 140 },
          ]),
        ],
      },
      {
        name: 'Oko uragánu',
        description: 'Sousedé: 70% šance na 2 Šok; kritický zásah vždy blesk 42; 10% šance na blesk při útoku.',
        auraModifiers: [
          m('aura_storm3', 'Oko uragánu', undefined, [
            { event: 'ON_HIT', chance: 0.7, action: 'APPLY_STATUS', status: 'SHOCK', value: 2 },
            { event: 'ON_CRIT', chance: 1, action: 'CHAIN_LIGHTNING', value: 42, radius: 150 },
            { event: 'ON_ATTACK', chance: 0.1, action: 'CHAIN_LIGHTNING', value: 30, radius: 150 },
          ]),
        ],
      },
    ],
  },
  {
    id: 'echo_shrine',
    name: 'Svatyně ozvěny',
    category: 'SUPPORT',
    rarity: 'LEGENDARY',
    cost: 7,
    tags: ['MULTICAST'],
    icon: '🔔',
    description: 'Posvátný zvon, jehož ozvěna nutí útoky sousedů opakovat se. Nad 100 % zaručuje extra útoky!',
    auraTargets: 'ADJACENT',
    buildingHp: 220,
    evolutions: [
      { name: 'Svatyně ozvěny', description: 'Sousedé: +20 % Multicast.', auraModifiers: [m('aura_echo1', 'Svatyně ozvěny', { multicastChance: 0.2 })] },
      { name: 'Chrám ozvěn', description: 'Sousedé: +40 % Multicast.', auraModifiers: [m('aura_echo2', 'Chrám ozvěn', { multicastChance: 0.4 })] },
      {
        name: 'Věčná rezonance',
        description: 'Sousedé: +75 % Multicast a 15% šance zopakovat celý útok.',
        auraModifiers: [
          m('aura_echo3', 'Věčná rezonance', { multicastChance: 0.75 }, [{ event: 'ON_ATTACK', chance: 0.15, action: 'MULTICAST_REPEAT', value: 1 }]),
        ],
      },
    ],
  },
  {
    id: 'monastery',
    name: 'Klášter',
    category: 'SUPPORT',
    rarity: 'RARE',
    cost: 4,
    tags: ['SHIELD'],
    icon: '⛪',
    description: 'Mniši žehnají vojákům sousedů: krádež života a Regenerace při nasazení.',
    auraTargets: 'ADJACENT',
    buildingHp: 220,
    evolutions: [
      {
        name: 'Klášter',
        description: 'Sousedé: 8% krádež života, při nasazení 3 Regenerace.',
        auraModifiers: [
          m('aura_mon1', 'Klášter', { lifestealPercent: 0.08 }, [
            { event: 'ON_SPAWN', chance: 1, action: 'APPLY_STATUS', status: 'REGEN', value: 3, selfTarget: true },
          ]),
        ],
      },
      {
        name: 'Opatství',
        description: 'Sousedé: 12% krádež života, 5 Regenerace; zabití vyléčí spojence o 15.',
        auraModifiers: [
          m('aura_mon2', 'Opatství', { lifestealPercent: 0.12 }, [
            { event: 'ON_SPAWN', chance: 1, action: 'APPLY_STATUS', status: 'REGEN', value: 5, selfTarget: true },
            { event: 'ON_KILL', chance: 1, action: 'HEAL_NEAREST_ALLY', value: 15, radius: 150 },
          ]),
        ],
      },
      {
        name: 'Svatá katedrála',
        description: 'Sousedé: 18% krádež života, 8 Regenerace; zabití vyléčí spojence o 25.',
        auraModifiers: [
          m('aura_mon3', 'Svatá katedrála', { lifestealPercent: 0.18 }, [
            { event: 'ON_SPAWN', chance: 1, action: 'APPLY_STATUS', status: 'REGEN', value: 8, selfTarget: true },
            { event: 'ON_KILL', chance: 1, action: 'HEAL_NEAREST_ALLY', value: 25, radius: 160 },
          ]),
        ],
      },
    ],
  },
  {
    id: 'granary',
    name: 'Sýpka',
    category: 'SUPPORT',
    rarity: 'COMMON',
    cost: 3,
    tags: ['SHIELD', 'ECONOMY'],
    icon: '🌾',
    description: 'Dobře živení vojáci vydrží víc. Sousedé získají životy a počáteční Štít.',
    auraTargets: 'ADJACENT',
    buildingHp: 260,
    evolutions: [
      { name: 'Sýpka', description: 'Sousedé: +15 % životů, Štít 15.', auraModifiers: [m('aura_gran1', 'Sýpka', { hpPercent: 0.15, startingShield: 15 })] },
      { name: 'Zásobárna', description: 'Sousedé: +30 % životů, Štít 35.', auraModifiers: [m('aura_gran2', 'Zásobárna', { hpPercent: 0.3, startingShield: 35 })] },
      {
        name: 'Královské sklady',
        description: 'Sousedé: +50 % životů, Štít 70. +1 zlatý denně.',
        auraModifiers: [m('aura_gran3', 'Královské sklady', { hpPercent: 0.5, startingShield: 70 })],
      },
    ],
    goldPerDay: [0, 0, 1],
  },
  // ---------------------------------------------------- EKONOMIKA A OBRANA
  {
    id: 'market',
    name: 'Tržiště',
    category: 'ECONOMY_DEFENSE',
    rarity: 'COMMON',
    cost: 3,
    tags: ['ECONOMY'],
    icon: '💰',
    description: 'Přináší zlato každý den a bezplatná přehození obchodu.',
    buildingHp: 220,
    goldPerDay: [2, 4, 7],
    freeRerolls: [1, 2, 3],
    evolutions: [
      { name: 'Tržiště', description: '+2 zlaté denně, 1 přehození zdarma.' },
      { name: 'Obchodní dům', description: '+4 zlaté denně, 2 přehození zdarma.' },
      { name: 'Královská banka', description: '+7 zlatých denně, 3 přehození zdarma.' },
    ],
  },
  {
    id: 'watchtower',
    name: 'Strážní věž',
    category: 'ECONOMY_DEFENSE',
    rarity: 'COMMON',
    cost: 3,
    tags: ['SHIELD'],
    icon: '🗼',
    description: 'Postaví obrannou věž na svém pruhu, která střílí na blížící se nepřátele. Přijímá synergie sousedů.',
    structure: { name: 'Strážní věž', hp: 320, damage: 12, attackSpeed: 1, range: 190, frontX: 0.3 },
    buildingHp: 260,
    evolutions: [
      { name: 'Strážní věž', description: 'Věž: 320 životů, 12 poškození, dostřel 190.' },
      {
        name: 'Opevněná věž',
        description: 'Věž +30 % Multicast.',
        ownModifiers: [m('ev_tower2', 'Opevněná věž', { multicastChance: 0.3 })],
      },
      {
        name: 'Citadela',
        description: 'Věž +60 % Multicast, +40 % životů a +15 % dostřel.',
        ownModifiers: [m('ev_tower3', 'Citadela', { multicastChance: 0.6, hpPercent: 0.4, rangePercent: 0.15 })],
      },
    ],
  },
  {
    id: 'stone_bastion',
    name: 'Kamenná bašta',
    category: 'ECONOMY_DEFENSE',
    rarity: 'RARE',
    cost: 4,
    tags: ['SHIELD'],
    icon: '🧱',
    description: 'Mohutná hradba na svém pruhu. Provokuje nepřátele v okolí, aby útočili na ni.',
    structure: { name: 'Bašta', hp: 700, damage: 6, attackSpeed: 0.6, range: 34, taunt: 170, frontX: 0.55 },
    buildingHp: 300,
    evolutions: [
      { name: 'Kamenná bašta', description: 'Hradba 700 životů, provokuje v okruhu 170.' },
      {
        name: 'Pevnost',
        description: 'Hradba začíná se Štítem 150.',
        ownModifiers: [m('ev_bast2', 'Pevnost', { startingShield: 150 })],
      },
      {
        name: 'Hřebíková hradba',
        description: 'Štít 300 a každý úder hradby vyvolá výbuch 20 kolem sebe.',
        ownModifiers: [
          m('ev_bast3', 'Hřebíková hradba', { startingShield: 300 }, [{ event: 'ON_ATTACK', chance: 1, action: 'AOE_BLAST', value: 20, radius: 55 }]),
        ],
      },
    ],
  },
];

// Hrdinové jako speciální budovy (nejsou v obchodě)
export const HERO_BUILDINGS: BuildingDef[] = HEROES.map((h) => ({
  id: h.buildingId,
  name: h.name,
  category: 'PRODUCTION' as const,
  rarity: 'LEGENDARY' as const,
  cost: 0,
  tags: h.id === 'sylvie' ? ['POISON' as const] : h.id === 'kaelen' ? ['FIRE' as const, 'SHIELD' as const] : ['LIGHTNING' as const, 'MULTICAST' as const],
  icon: h.id === 'sylvie' ? '🏹' : h.id === 'kaelen' ? '⚔️' : '🔮',
  description: h.description,
  unit: h.unit,
  cooldown: 15,
  buildingHp: 400,
  isHero: true,
  evolutions: [
    { name: `${h.title}`, description: `${h.abilityName}: ${h.abilityDescription}` },
    { name: 'Veterán', description: 'Dvojnásobné životy a poškození, schopnost silnější.' },
    { name: 'Legenda', description: '3,5× životy a poškození, schopnost na maximum.' },
  ],
  auraTargets: h.id === 'vael' ? ('ADJACENT' as const) : undefined,
}));

export const ALL_BUILDINGS: BuildingDef[] = [...BUILDINGS, ...HERO_BUILDINGS];
export const BUILDING_MAP: Record<string, BuildingDef> = Object.fromEntries(ALL_BUILDINGS.map((b) => [b.id, b]));

export const CATEGORY_LABEL: Record<string, string> = {
  PRODUCTION: 'Produkce',
  SUPPORT: 'Podpora',
  ECONOMY_DEFENSE: 'Ekonomika a obrana',
};

export const RARITY_LABEL: Record<string, string> = {
  COMMON: 'Běžná',
  RARE: 'Vzácná',
  EPIC: 'Epická',
  LEGENDARY: 'Legendární',
};

export const RARITY_COLOR: Record<string, string> = {
  COMMON: '#78716c',
  RARE: '#2563eb',
  EPIC: '#9333ea',
  LEGENDARY: '#d97706',
};

export const ROLE_LABEL: Record<string, string> = {
  SPEARMAN: 'Kopiníci',
  ARCHER: 'Střelci',
  CAVALRY: 'Jízda',
  SIEGE: 'Obléhání',
  HERO: 'Hrdina',
};

export const TAG_LABEL: Record<string, string> = {
  FIRE: 'Oheň',
  POISON: 'Jed',
  BLEED: 'Krvácení',
  LIGHTNING: 'Blesk',
  MULTICAST: 'Multicast',
  SHIELD: 'Štít',
  ECONOMY: 'Ekonomika',
};

export const TAG_COLOR: Record<string, string> = {
  FIRE: '#ea580c',
  POISON: '#65a30d',
  BLEED: '#be123c',
  LIGHTNING: '#0ea5e9',
  MULTICAST: '#a855f7',
  SHIELD: '#64748b',
  ECONOMY: '#ca8a04',
};

export const STATUS_LABEL: Record<string, string> = {
  BURN: 'Hoření',
  POISON: 'Jed',
  BLEED: 'Krvácení',
  SHOCK: 'Šok',
  SHIELD: 'Štít',
  REGEN: 'Regenerace',
};

export const STATUS_ICON: Record<string, string> = {
  BURN: '🔥',
  POISON: '☠️',
  BLEED: '🩸',
  SHOCK: '⚡',
  SHIELD: '🛡️',
  REGEN: '💚',
};
