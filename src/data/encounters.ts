import type { EncounterDef, PerkDef } from '../types/game';

export const PERKS: PerkDef[] = [
  {
    id: 'p_poison_heal',
    name: 'Smlouva s alchymisty',
    icon: '💚',
    description: 'Kdykoliv nepřítel dostane Jed, nejbližší spojenec se vyléčí o 10 životů.',
    globalModifier: {
      sourceName: 'Smlouva s alchymisty',
      triggers: [{ event: 'ON_STATUS_APPLIED', filterStatus: 'POISON', chance: 1, action: 'HEAL_NEAREST_ALLY', value: 10, radius: 180 }],
    },
  },
  {
    id: 'p_multicast',
    name: 'Zvon ozvěn',
    icon: '🔔',
    description: 'Multicast šance všech budov se zvýší o +15 %.',
    globalModifier: { sourceName: 'Zvon ozvěn', statBonuses: { multicastChance: 0.15 } },
  },
  {
    id: 'p_war_drums',
    name: 'Válečné bubny',
    icon: '🥁',
    description: 'Všechny jednotky útočí o 15 % rychleji.',
    globalModifier: { sourceName: 'Válečné bubny', statBonuses: { attackSpeedPercent: 0.15 } },
  },
  {
    id: 'p_fortify',
    name: 'Opevnění hradu',
    icon: '🏰',
    description: 'Radnice +500 životů a všechny jednotky +10 % životů.',
    townCenterHp: 500,
    globalModifier: { sourceName: 'Opevnění hradu', statBonuses: { hpPercent: 0.1 } },
  },
  {
    id: 'p_scorched',
    name: 'Spálená země',
    icon: '🔥',
    description: 'Všechny útoky mají 20% šanci přidat 2 Hoření.',
    globalModifier: {
      sourceName: 'Spálená země',
      triggers: [{ event: 'ON_HIT', chance: 0.2, action: 'APPLY_STATUS', status: 'BURN', value: 2 }],
    },
  },
  {
    id: 'p_bloodlust',
    name: 'Krvežíznivost',
    icon: '🩸',
    description: 'Každé zabití zrychlí útoky jednotky o 25 % na 3 s. +5 % krádež života.',
    globalModifier: {
      sourceName: 'Krvežíznivost',
      statBonuses: { lifestealPercent: 0.05 },
      triggers: [{ event: 'ON_KILL', chance: 1, action: 'BUFF_ATTACK_SPEED', value: 25 }],
    },
  },
  {
    id: 'p_taxes',
    name: 'Výběr daní',
    icon: '🪙',
    description: '+3 zlaté každý den.',
    goldBonus: 3,
  },
  {
    id: 'p_mobilize',
    name: 'Rychlá mobilizace',
    icon: '📯',
    description: 'Doba mezi vlnami posil všech budov −15 %.',
    globalModifier: { sourceName: 'Rychlá mobilizace', statBonuses: { cooldownReductionPercent: 0.15 } },
  },
  // --- Dekrety nekonečného režimu
  {
    id: 'd_thunder',
    name: 'Dekret hromu',
    icon: '🌩️',
    description: 'Každý útok má 10% šanci vyslat řetězový blesk (35).',
    globalModifier: {
      sourceName: 'Dekret hromu',
      triggers: [{ event: 'ON_ATTACK', chance: 0.1, action: 'CHAIN_LIGHTNING', value: 35, radius: 150 }],
    },
  },
  {
    id: 'd_echo',
    name: 'Dekret ozvěny',
    icon: '🌀',
    description: 'Všechny jednotky +35 % Multicast.',
    globalModifier: { sourceName: 'Dekret ozvěny', statBonuses: { multicastChance: 0.35 } },
  },
  {
    id: 'd_titan',
    name: 'Dekret titánů',
    icon: '🗿',
    description: 'Všechny jednotky +35 % životů a +20 % poškození.',
    globalModifier: { sourceName: 'Dekret titánů', statBonuses: { hpPercent: 0.35, damagePercent: 0.2 } },
  },
  {
    id: 'd_plague',
    name: 'Dekret moru',
    icon: '☠️',
    description: 'Všechny útoky mají 50% šanci přidat 3 Jed.',
    globalModifier: {
      sourceName: 'Dekret moru',
      triggers: [{ event: 'ON_HIT', chance: 0.5, action: 'APPLY_STATUS', status: 'POISON', value: 3 }],
    },
  },
  {
    id: 'd_inferno',
    name: 'Dekret pekla',
    icon: '💥',
    description: 'Každé zabití vyvolá výbuch (30, poloměr 70).',
    globalModifier: {
      sourceName: 'Dekret pekla',
      triggers: [{ event: 'ON_KILL', chance: 1, action: 'AOE_BLAST', value: 30, radius: 70 }],
    },
  },
  {
    id: 'd_aegis',
    name: 'Dekret egidy',
    icon: '🛡️',
    description: 'Všechny jednotky začínají se Štítem 60 a +10 % rychlostí útoku.',
    globalModifier: { sourceName: 'Dekret egidy', statBonuses: { startingShield: 60, attackSpeedPercent: 0.1 } },
  },
];

export const PERK_MAP: Record<string, PerkDef> = Object.fromEntries(PERKS.map((p) => [p.id, p]));

export const ENCOUNTERS: EncounterDef[] = [
  { id: 'e_crater', name: 'Sopečná puklina', icon: '🌋', category: 'SLOT', weight: 10, description: 'Na volném poli vašeho království vznikne Ohnivý kráter (40% šance na 2 Hoření pro budovu na něm).', effects: [{ kind: 'ADD_SLOT', slotType: 'BURN_CRATER', count: 1 }] },
  { id: 'e_spring', name: 'Zázračný pramen', icon: '✨', category: 'SLOT', weight: 9, description: 'Na volném poli vytryskne Pramen ozvěny (+30 % Multicast pro budovu na něm).', effects: [{ kind: 'ADD_SLOT', slotType: 'ECHO_SPRING', count: 1 }] },
  { id: 'e_swamp', name: 'Jedovatá mlha', icon: '🫧', category: 'SLOT', weight: 10, description: 'Volné pole se promění v Jedovatou bažinu (45% šance na 2 Jed).', effects: [{ kind: 'ADD_SLOT', slotType: 'POISON_SWAMP', count: 1 }] },
  { id: 'e_well', name: 'Posvátná studna', icon: '⛲', category: 'SLOT', weight: 10, description: 'Na volném poli vznikne Svatá studna (+25 % životů a Regenerace).', effects: [{ kind: 'ADD_SLOT', slotType: 'HOLY_WELL', count: 1 }] },
  { id: 'e_vein', name: 'Objev zlaté žíly', icon: '🪙', category: 'ECONOMY', weight: 9, description: 'Na volném poli objevíte Zlatou žílu (+2 zlaté denně) a hned získáte 4 zlaté.', effects: [{ kind: 'ADD_SLOT', slotType: 'GOLD_VEIN', count: 1 }, { kind: 'GOLD', amount: 4 }] },
  { id: 'e_alchemy_pact', name: 'Smlouva s alchymisty', icon: '💚', category: 'PERK', weight: 8, description: 'Kdykoliv nepřítel dostane Jed, nejbližší spojenec se vyléčí o 10 životů.', effects: [{ kind: 'PERK', perkId: 'p_poison_heal' }] },
  { id: 'e_echo_bell', name: 'Zvon ozvěn', icon: '🔔', category: 'PERK', weight: 8, description: 'Multicast šance všech budov se zvýší o +15 %.', effects: [{ kind: 'PERK', perkId: 'p_multicast' }] },
  { id: 'e_drums', name: 'Válečné bubny', icon: '🥁', category: 'PERK', weight: 8, description: 'Všechny jednotky útočí o 15 % rychleji.', effects: [{ kind: 'PERK', perkId: 'p_war_drums' }] },
  { id: 'e_fortify', name: 'Opevnění hradu', icon: '🏰', category: 'PERK', weight: 7, description: 'Radnice +500 životů a všechny jednotky +10 % životů.', effects: [{ kind: 'PERK', perkId: 'p_fortify' }] },
  { id: 'e_scorched', name: 'Spálená země', icon: '🔥', category: 'PERK', weight: 7, description: 'Všechny útoky mají 20% šanci přidat 2 Hoření.', effects: [{ kind: 'PERK', perkId: 'p_scorched' }] },
  { id: 'e_bloodlust', name: 'Krvežíznivost', icon: '🩸', category: 'PERK', weight: 7, description: 'Zabití zrychlí útoky o 25 % na 3 s a jednotky kradou 5 % života.', effects: [{ kind: 'PERK', perkId: 'p_bloodlust' }] },
  { id: 'e_taxes', name: 'Výběr daní', icon: '💰', category: 'ECONOMY', weight: 7, description: '+3 zlaté každý den po zbytek výpravy.', effects: [{ kind: 'PERK', perkId: 'p_taxes' }] },
  { id: 'e_mobilize', name: 'Rychlá mobilizace', icon: '📯', category: 'PERK', weight: 7, description: 'Doba mezi vlnami posil všech budov −15 %.', effects: [{ kind: 'PERK', perkId: 'p_mobilize' }] },
  { id: 'e_royal_gift', name: 'Královský dar', icon: '🎁', category: 'BUILDING', weight: 9, description: 'Získáte zdarma náhodnou budovu úrovně ★★ do zásob.', effects: [{ kind: 'FREE_BUILDING', tier: 2, rarity: 'ANY' }] },
  { id: 'e_epic_gift', name: 'Dar mistrů', icon: '🏛️', category: 'BUILDING', weight: 6, description: 'Získáte zdarma epickou nebo legendární budovu ★ do zásob.', effects: [{ kind: 'FREE_BUILDING', tier: 1, rarity: 'EPIC' }] },
  { id: 'e_treasure', name: 'Legendární poklad', icon: '📜', category: 'CONSUMABLE', weight: 7, description: 'Získáte Kovářský nákres a Královskou pečeť do zásob.', effects: [{ kind: 'FREE_CONSUMABLE', consumableId: 'smith_blueprint', count: 1 }, { kind: 'FREE_CONSUMABLE', consumableId: 'royal_seal', count: 1 }] },
  { id: 'e_new_land', name: 'Nové území', icon: '🗺️', category: 'ECONOMY', weight: 6, description: 'Odemkne další stavební pole a přidá 3 zlaté.', effects: [{ kind: 'UNLOCK_NODE', count: 1 }, { kind: 'GOLD', amount: 3 }] },
  { id: 'e_scholars', name: 'Učenci z dálek', icon: '📚', category: 'ECONOMY', weight: 6, description: '+10 zkušeností (posun k dalšímu věku) a 2 zlaté.', effects: [{ kind: 'XP', amount: 10 }, { kind: 'GOLD', amount: 2 }] },
  // --- Dekrety nekonečného režimu
  { id: 'x_thunder', name: 'Dekret hromu', icon: '🌩️', category: 'PERK', weight: 8, endlessOnly: true, description: 'Každý útok má 10% šanci vyslat řetězový blesk (35).', effects: [{ kind: 'PERK', perkId: 'd_thunder' }] },
  { id: 'x_echo', name: 'Dekret ozvěny', icon: '🌀', category: 'PERK', weight: 8, endlessOnly: true, description: 'Všechny jednotky +35 % Multicast.', effects: [{ kind: 'PERK', perkId: 'd_echo' }] },
  { id: 'x_titan', name: 'Dekret titánů', icon: '🗿', category: 'PERK', weight: 8, endlessOnly: true, description: 'Všechny jednotky +35 % životů a +20 % poškození.', effects: [{ kind: 'PERK', perkId: 'd_titan' }] },
  { id: 'x_plague', name: 'Dekret moru', icon: '☠️', category: 'PERK', weight: 8, endlessOnly: true, description: 'Všechny útoky mají 50% šanci přidat 3 Jed.', effects: [{ kind: 'PERK', perkId: 'd_plague' }] },
  { id: 'x_inferno', name: 'Dekret pekla', icon: '💥', category: 'PERK', weight: 8, endlessOnly: true, description: 'Každé zabití vyvolá výbuch (30, poloměr 70).', effects: [{ kind: 'PERK', perkId: 'd_inferno' }] },
  { id: 'x_aegis', name: 'Dekret egidy', icon: '🛡️', category: 'PERK', weight: 8, endlessOnly: true, description: 'Všechny jednotky začínají se Štítem 60 a útočí o 10 % rychleji.', effects: [{ kind: 'PERK', perkId: 'd_aegis' }] },
  { id: 'x_legend_gift', name: 'Císařský dar', icon: '👑', category: 'BUILDING', weight: 6, endlessOnly: true, description: 'Získáte zdarma budovu úrovně ★★★ do zásob.', effects: [{ kind: 'FREE_BUILDING', tier: 3, rarity: 'ANY' }] },
];

export const ENCOUNTER_MAP: Record<string, EncounterDef> = Object.fromEntries(ENCOUNTERS.map((e) => [e.id, e]));

export const MILESTONE_DAYS = [3, 5, 8];
