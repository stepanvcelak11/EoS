// Archetypy AI soupeřů – preference štítků a tempa
import type { Tag } from '../types/game';

export interface AIArchetype {
  id: string;
  title: string;
  tags: Partial<Record<Tag, number>>;
  tempo: number; // 0..1 – jak agresivně kupuje úrovně
  econ: number; // 0..1 – zájem o ekonomické předměty
  nations: string[];
}

export const AI_ARCHETYPES: AIArchetype[] = [
  { id: 'line', title: 'Generál řadových pluků', tags: { INFANTRY: 3, FORT: 1 }, tempo: 0.5, econ: 0.2, nations: ['britain', 'prussia', 'russia'] },
  { id: 'horde', title: 'Velitel jezdecké hordy', tags: { CAVALRY: 3, MYSTIC: 1 }, tempo: 0.6, econ: 0.1, nations: ['france', 'mughal', 'russia'] },
  { id: 'siege', title: 'Mistr obléhání', tags: { ARTILLERY: 3, FORT: 1 }, tempo: 0.7, econ: 0.2, nations: ['ottoman', 'sweden', 'china'] },
  { id: 'turtle', title: 'Pevnostní architekt', tags: { FORT: 3, ARTILLERY: 1, INFANTRY: 1 }, tempo: 0.5, econ: 0.3, nations: ['habsburg', 'china', 'britain'] },
  { id: 'merchant', title: 'Kupecká liga', tags: { TRADE: 3, NAVAL: 2 }, tempo: 0.6, econ: 0.7, nations: ['netherlands', 'portugal', 'mughal'] },
  { id: 'navy', title: 'Admirál flotily', tags: { NAVAL: 3, ARTILLERY: 1 }, tempo: 0.65, econ: 0.3, nations: ['portugal', 'spain', 'netherlands'] },
  { id: 'tribal', title: 'Kmenový svaz', tags: { MYSTIC: 3, CAVALRY: 1 }, tempo: 0.5, econ: 0.1, nations: ['iroquois', 'aztec', 'france'] },
  { id: 'fire', title: 'Ohnivá legie', tags: { ARTILLERY: 2, MYSTIC: 2 }, tempo: 0.6, econ: 0.1, nations: ['sweden', 'aztec', 'ottoman'] },
  { id: 'conquest', title: 'Conquistador', tags: { INFANTRY: 2, CAVALRY: 2 }, tempo: 0.6, econ: 0.2, nations: ['spain', 'portugal', 'habsburg'] },
  { id: 'militia', title: 'Koloniální milice', tags: { INFANTRY: 1, CAVALRY: 1, ARTILLERY: 1, FORT: 1, NAVAL: 1, MYSTIC: 1, TRADE: 1 }, tempo: 0.5, econ: 0.4, nations: ['britain', 'france', 'japan'] },
];

export const BOSS_NAMES = ['Železná citadela', 'Admirál Bouře', 'Císařská garda', 'Pán sopečných děl', 'Stříbrný místokrál'];
