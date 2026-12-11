import type { CardId, CardInst, RelicId } from '../sim/types';

export type RoomKind = 'combat' | 'elite' | 'camp' | 'altar' | 'shop' | 'event' | 'boss';

export type Screen =
  | 'draft'
  | 'map'
  | 'fight'
  | 'reward'
  | 'camp'
  | 'forge'
  | 'altar'
  | 'purge'
  | 'shop'
  | 'event'
  | 'over'
  | 'victory';

export type EventId = 'marchand' | 'prisonnier' | 'fontaine' | 'pari' | 'armurerie' | 'champion' | 'sanctuaire';

export interface MapNode {
  kind: RoomKind;
  x: number;
  next: number[];
}

export interface Reward {
  relics: RelicId[];
  cards: CardId[];
  gold?: number;
}

export interface Shop {
  cards: CardId[];
  relics: RelicId[];
  sold: string[];
}

export interface RunEvent {
  id: EventId;
  done?: string;
}

export interface Run {
  version: 12;
  seed: number;
  floor: number;
  cards: CardInst[];
  deck: number[];
  nextUid: number;
  relics: RelicId[];
  keep: number;
  gold: number;
  screen: Screen;
  room: RoomKind | null;
  map: MapNode[][];
  pos: number;
  trail: number[];
  reward: Reward | null;
  shop: Shop | null;
  event: RunEvent | null;
  seen: EventId[];
  purges: number;
  ambush?: boolean;
  bounty?: number;
  draft?: CardId[];
  kills: number;
  asc?: number;
  unlock?: number;
}
