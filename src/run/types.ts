import type { CardId, CardInst, RelicId } from '../sim/types';

export type RoomKind = 'combat' | 'elite' | 'camp' | 'altar' | 'boss';

export type Screen = 'draft' | 'map' | 'fight' | 'reward' | 'camp' | 'forge' | 'altar' | 'purge' | 'over' | 'victory';

export interface Reward {
  relics: RelicId[];
  cards: CardId[];
}

export interface Run {
  version: 10;
  seed: number;
  floor: number;
  cards: CardInst[];
  deck: number[];
  nextUid: number;
  relics: RelicId[];
  keep: number;
  screen: Screen;
  room: RoomKind | null;
  doors: RoomKind[];
  reward: Reward | null;
  draft?: CardId[];
  kills: number;
}
