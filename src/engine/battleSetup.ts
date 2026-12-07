import { NATION_MAP } from '../data/nations';
import type { OpponentState, RunState } from '../types/game';
import { hashString } from '../utils/rng';
import { perkTownCenterBonus, type BattleSetup } from './battleEngine';

export function createBattleSetup(run: RunState, opp: OpponentState): BattleSetup {
  return {
    seed: (run.seed ^ hashString(`battle_${run.day}_${run.trophies}_${run.prestige}`)) >>> 0,
    day: run.day,
    sides: [
      {
        name: NATION_MAP[run.nationId]?.name ?? 'Vy',
        nationId: run.nationId,
        heroId: run.heroId,
        nodes: run.nodes,
        buildings: run.buildings,
        perks: run.activePerks,
        hpMultiplier: 1,
        damageMultiplier: 1,
        townCenterHp: 1000 + perkTownCenterBonus(run.activePerks),
        extraModifiers: [],
        color: NATION_MAP[run.nationId]?.color ?? '#2563eb',
      },
      {
        name: opp.name,
        nationId: opp.nationId,
        heroId: opp.heroId,
        nodes: opp.nodes,
        buildings: opp.buildings,
        perks: opp.activePerks,
        hpMultiplier: opp.hpMultiplier,
        damageMultiplier: opp.damageMultiplier,
        townCenterHp: opp.townCenterHp,
        extraModifiers: opp.bossModifiers,
        color: opp.isBoss ? '#a16207' : '#7f1d1d',
      },
    ],
  };
}
