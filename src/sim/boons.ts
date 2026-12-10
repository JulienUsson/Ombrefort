import { BETWEEN_SECONDS, SIDE_TOWERS } from '../data/arena';
import { addEntity, isTower } from './state';
import type { BoonId, State } from './types';
import { missingTowerX } from './waves';

export function applyBoon(s: State, k: BoonId): void {
  if (s.phase !== 'boon' || !s.offer.includes(k)) return;
  const m = s.mods;
  switch (k) {
    case 'heal':
      for (const e of s.ents) if (isTower(e.u)) e.hp = Math.min(e.max, e.hp + e.max * 0.6);
      break;
    case 'rebuild': {
      const x = missingTowerX(s);
      const spot = SIDE_TOWERS.find((t) => t.x === x);
      if (spot) {
        const e = addEntity(s, 'tower', 'p', spot.x, spot.y);
        e.hp = e.max / 2;
        s.ruins = s.ruins.filter((r) => r.x !== spot.x);
      }
      break;
    }
    case 'regen':
      m.regen *= 1.2;
      break;
    case 'dmg':
      m.dmg *= 1.25;
      break;
    case 'hp':
      m.hp *= 1.25;
      break;
    case 'tdmg':
      m.tdmg *= 1.3;
      break;
    case 'sdmg':
      m.sdmg *= 1.4;
      break;
  }
  s.taken.push(k);
  s.offer = [];
  s.phase = 'between';
  s.bt = BETWEEN_SECONDS;
}
