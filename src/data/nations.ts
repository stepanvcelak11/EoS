// 15 národů doby kolonizace – 5 snadných, 5 středních, 5 těžkých
import type { NationDef } from '../types/game';

export const NATIONS: NationDef[] = [
  // ---------------- Snadné ----------------
  {
    id: 'britain', name: 'Británie', adjective: 'Britská koruna', difficulty: 1, flag: 'britain', color: '#b91c1c',
    difficultyNote: 'Silná pěchota a hodně životů – odpouští chyby.',
    description: 'Disciplinované řadové pluky a pevné ostrovní hradby.',
    bonuses: ['Pěchota +20 % poškození', '+40 max. životů pevnosti'],
    favoredTags: ['INFANTRY', 'FORT'], tagDmgPct: { INFANTRY: 0.2 }, maxHpFlat: 40,
  },
  {
    id: 'netherlands', name: 'Nizozemí', adjective: 'Nizozemská republika', difficulty: 1, flag: 'netherlands', color: '#ea580c',
    difficultyNote: 'Víc zlata každý den – snadno si koupíte, co potřebujete.',
    description: 'Bankéři a obchodní společnosti financují válku.',
    bonuses: ['+2 zlaté každý den', 'Obchod se v obchodě objevuje častěji'],
    favoredTags: ['TRADE', 'NAVAL'], dayGold: 2,
  },
  {
    id: 'portugal', name: 'Portugalsko', adjective: 'Portugalské království', difficulty: 1, flag: 'portugal', color: '#15803d',
    difficultyNote: 'Štěstí v obchodě a rychlé lodě – pohodlné plánování.',
    description: 'Mořeplavci, kteří objevili cestu kolem světa.',
    bonuses: ['+6 % štěstí (šťastné nabídky v obchodě)', 'Loďstvo o 15 % rychlejší'],
    favoredTags: ['NAVAL', 'TRADE'], luck: 6, tagCdPct: { NAVAL: 0.15 },
  },
  {
    id: 'spain', name: 'Španělsko', adjective: 'Španělské impérium', difficulty: 1, flag: 'spain', color: '#ca8a04',
    difficultyNote: 'Bohatší zásilky z metropole a pevné štíty.',
    description: 'Conquistadoři a nekonečné flotily stříbra.',
    bonuses: ['Zásilky z metropole: volba ze 4 místo 3', 'Štíty +15 %'],
    favoredTags: ['INFANTRY', 'CAVALRY'], extraShipmentChoice: true, shieldPct: 0.15,
  },
  {
    id: 'habsburg', name: 'Habsburská monarchie', adjective: 'Habsburská monarchie', difficulty: 1, flag: 'habsburg', color: '#a16207',
    difficultyNote: 'Opevnění a menší ztráty srdcí – velmi bezpečný národ.',
    description: 'Mnohonárodnostní říše s pevnostmi na každé hranici.',
    bonuses: ['Opevnění +25 % štítu', 'Prohra vás stojí o 25 % méně srdcí'],
    favoredTags: ['FORT', 'CAVALRY'], shieldPct: 0.25, lifeLossMult: 0.75,
  },

  // ---------------- Střední ----------------
  {
    id: 'france', name: 'Francie', adjective: 'Francouzské království', difficulty: 2, flag: 'france', color: '#1d4ed8',
    difficultyNote: 'Jízda a domorodí spojenci – chce to správné sousedství.',
    description: 'Lovci kožešin, spojenci kmenů a skvělá jízda.',
    bonuses: ['Jízda +15 % poškození', 'Efekty na sousedy +20 %'],
    favoredTags: ['CAVALRY', 'MYSTIC'], tagDmgPct: { CAVALRY: 0.15 }, adjacencyMult: 1.2,
  },
  {
    id: 'russia', name: 'Rusko', adjective: 'Ruské carství', difficulty: 2, flag: 'russia', color: '#0f766e',
    difficultyNote: 'Masa levných jednotek, ale křehká pevnost.',
    description: 'Nekonečné zástupy a krutá zima.',
    bonuses: ['Bronzové předměty o 20 % rychlejší', 'Pěchota a jízda +10 % poškození', '−10 % max. životů'],
    favoredTags: ['INFANTRY', 'CAVALRY'], tagDmgPct: { INFANTRY: 0.1, CAVALRY: 0.1 }, maxHpPct: -0.1, bronzeCdPct: 0.2,
  },
  {
    id: 'sweden', name: 'Švédsko', adjective: 'Švédské království', difficulty: 2, flag: 'sweden', color: '#2563eb',
    difficultyNote: 'Smrtící dělostřelectvo, které potřebuje podporu.',
    description: 'Lehká děla a rychlé manévry severských králů.',
    bonuses: ['Dělostřelectvo o 15 % rychlejší', 'Hoření +20 %'],
    favoredTags: ['ARTILLERY', 'INFANTRY'], tagCdPct: { ARTILLERY: 0.15 }, burnPct: 0.2,
  },
  {
    id: 'ottoman', name: 'Osmanská říše', adjective: 'Vznešená Porta', difficulty: 2, flag: 'ottoman', color: '#be123c',
    difficultyNote: 'Velká děla a léčení – pomalý, ale vytrvalý styl.',
    description: 'Obří bombardy a janičáři u bran Vídně.',
    bonuses: ['Dělostřelectvo +20 % poškození', 'Léčení a regenerace +25 %'],
    favoredTags: ['ARTILLERY', 'INFANTRY'], tagDmgPct: { ARTILLERY: 0.2 }, healPct: 0.25, regenPct: 0.25,
  },
  {
    id: 'prussia', name: 'Prusko', adjective: 'Pruské království', difficulty: 2, flag: 'prussia', color: '#3f3f46',
    difficultyNote: 'Drill a tempo – musíte si hlídat úroveň.',
    description: 'Armáda, která má svůj stát.',
    bonuses: ['Všechny předměty o 8 % rychlejší', '+1 zkušenost každý den'],
    favoredTags: ['INFANTRY', 'CAVALRY'], tagCdPct: { INFANTRY: 0.08, CAVALRY: 0.08, ARTILLERY: 0.08, FORT: 0.08, NAVAL: 0.08, MYSTIC: 0.08, TRADE: 0.08 }, dayXp: 1,
  },

  // ---------------- Těžké ----------------
  {
    id: 'japan', name: 'Japonsko', adjective: 'Japonský šógunát', difficulty: 3, flag: 'japan', color: '#e11d48',
    difficultyNote: 'Samotářští mistři: předměty bez sousedů jsou smrtící, ale pevnost je malá.',
    description: 'Disciplína, čest a dokonalá čepel.',
    bonuses: ['Předměty bez sousedů +45 % poškození', 'Efekty na sousedy −50 %', 'Pevnost má o 1 pozici méně'],
    favoredTags: ['INFANTRY', 'CAVALRY'], isolatedDmgPct: 0.45, adjacencyMult: 0.5, slotDelta: -1,
  },
  {
    id: 'china', name: 'Čína', adjective: 'Říše Čching', difficulty: 3, flag: 'china', color: '#facc15',
    difficultyNote: 'Obrovská odolnost, ale pomalé zbraně – musíte vyhrát vytrvalostí.',
    description: 'Velká zeď a nekonečné zástupy praporů.',
    bonuses: ['+30 % max. životů', 'Štíty +20 %', 'Poškozující předměty o 15 % pomalejší'],
    favoredTags: ['FORT', 'ARTILLERY'], maxHpPct: 0.3, shieldPct: 0.2,
    tagCdPct: { INFANTRY: -0.15, CAVALRY: -0.15, ARTILLERY: -0.15, NAVAL: -0.15, MYSTIC: -0.15 },
  },
  {
    id: 'mughal', name: 'Mughalská říše', adjective: 'Mughalská říše', difficulty: 3, flag: 'mughal', color: '#16a34a',
    difficultyNote: 'Úroky ze zlata – odměňuje trpělivé šetření, trestá chamtivost.',
    description: 'Bohatství Indie a váleční sloni.',
    bonuses: ['Úroky: +1 zl. za každých 5 nevyužitých (max. 4)', 'Žádný základní bonus k zlatu', 'Jízda +25 % poškození'],
    favoredTags: ['TRADE', 'CAVALRY'], interest: true, dayGold: -2, tagDmgPct: { CAVALRY: 0.25 },
  },
  {
    id: 'aztec', name: 'Aztécká říše', adjective: 'Aztécká trojspolková říše', difficulty: 3, flag: 'aztec', color: '#0d9488',
    difficultyNote: 'Bez střelného prachu: žádná děla v obchodě, ale silní spojenci a hoření.',
    description: 'Jaguáří a orlí válečníci pod slunečním chrámem.',
    bonuses: ['Dělostřelectvo se v obchodě neobjevuje', 'Domorodí spojenci +30 % poškození', 'Hoření a jed +25 %'],
    favoredTags: ['MYSTIC', 'INFANTRY'], bannedTags: ['ARTILLERY'], tagDmgPct: { MYSTIC: 0.3 }, burnPct: 0.25, poisonPct: 0.25,
  },
  {
    id: 'iroquois', name: 'Irokézská konfederace', adjective: 'Irokézská konfederace', difficulty: 3, flag: 'iroquois', color: '#7c3aed',
    difficultyNote: 'Jed a rychlost, ale křehká pevnost a tvrdé tresty za prohry.',
    description: 'Pět národů spojených velkým zákonem míru.',
    bonuses: ['Jed +40 %', 'Šance na opakování +10 %', '−15 % max. životů', 'Prohry stojí o 25 % víc srdcí'],
    favoredTags: ['MYSTIC', 'CAVALRY'], poisonPct: 0.4, multiPct: 0.1, maxHpPct: -0.15, lifeLossMult: 1.25,
  },
];

export const NATION_MAP: Record<string, NationDef> = Object.fromEntries(NATIONS.map((n) => [n.id, n]));
export const DIFFICULTY_LABEL: Record<1 | 2 | 3, string> = { 1: 'Snadný', 2: 'Střední', 3: 'Těžký' };
