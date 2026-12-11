import type { CardId, CardInst, RelicId, TowerHp } from '../sim/types';

export type RoomKind = 'combat' | 'elite' | 'camp' | 'altar' | 'boss';

export type Screen = 'map' | 'fight' | 'reward' | 'camp' | 'forge' | 'altar' | 'purge' | 'over' | 'victory';

export interface Reward {
  relics: RelicId[];
  cards: CardId[];
}

export interface Run {
  version: 2;
  seed: number;
  floor: number;
  cards: CardInst[];
  deck: number[];
  nextUid: number;
  relics: RelicId[];
  towers: TowerHp;
  screen: Screen;
  room: RoomKind | null;
  doors: RoomKind[];
  reward: Reward | null;
  kills: number;
}
