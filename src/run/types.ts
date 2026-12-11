import type { CardId, CardInst, ItemId, RelicId, TowerHp } from '../sim/types';

export type RoomKind = 'combat' | 'elite' | 'camp' | 'altar' | 'boss';

export type Screen = 'map' | 'fight' | 'reward' | 'camp' | 'forge' | 'altar' | 'purge' | 'over' | 'victory';

export interface Reward {
  relics: RelicId[];
  items: ItemId[];
  cards: CardId[];
}

export interface Run {
  version: 4;
  seed: number;
  floor: number;
  cards: CardInst[];
  deck: number[];
  nextUid: number;
  relics: RelicId[];
  items: ItemId[];
  towers: TowerHp;
  screen: Screen;
  room: RoomKind | null;
  doors: RoomKind[];
  reward: Reward | null;
  kills: number;
}
