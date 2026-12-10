export type Side = 'p' | 'e';
export type TroopId = 'lancier' | 'archere' | 'golem' | 'mage' | 'luciole' | 'baliste';
export type EnemyId = 'rodeur' | 'chauve' | 'cracheur' | 'brute' | 'belier' | 'colosse';
export type GroupEnemyId = Exclude<EnemyId, 'colosse'>;
export type TowerId = 'tower' | 'king';
export type UnitId = TroopId | EnemyId | TowerId;
export type CardId = 'lance' | 'arch' | 'golem' | 'mage' | 'lucio' | 'bal' | 'meteor' | 'gel';
export type BoonId = 'heal' | 'rebuild' | 'regen' | 'dmg' | 'hp' | 'tdmg' | 'sdmg';
export type Phase = 'title' | 'between' | 'play' | 'boon' | 'over' | 'win';

export interface UnitDef {
  hp: number;
  dmg: number;
  rng: number;
  spd: number;
  hit: number;
  r: number;
  air?: boolean;
  hitsAir?: boolean;
  proj?: boolean;
  splash?: number;
  building?: boolean;
  buildingsOnly?: boolean;
  life?: number;
}

export interface TroopCard {
  name: string;
  cost: number;
  kind: 'troop';
  unit: TroopId;
  count: 1 | 2 | 3 | 4;
  desc: string;
}

export interface SpellCard {
  name: string;
  cost: number;
  kind: 'spell';
  radius: number;
  dmg: number;
  freeze?: number;
  delay: number;
  desc: string;
}

export type Card = TroopCard | SpellCard;

export interface Entity {
  id: number;
  u: UnitId;
  side: Side;
  x: number;
  y: number;
  hp: number;
  max: number;
  cd: number;
  tid: number;
  rt: number;
  frz: number;
  fl: number;
  atk: number;
  dead?: boolean;
}

export interface Projectile {
  x: number;
  y: number;
  tid: number;
  tx: number;
  ty: number;
  dmg: number;
  splash: number;
  side: Side;
  k: UnitId;
  hitsAir: boolean;
  done?: boolean;
}

export type Fx =
  | { k: 'puff' | 'boom' | 'ice'; x: number; y: number; r: number; t: number; d: number; c: string }
  | { k: 'txt' | 'ban'; x: number; y: number; t: number; d: number; txt: string };

export interface SpawnGroup {
  t: number;
  u: EnemyId;
  n: number;
  x: number;
}

export interface DelayedSpell {
  at: number;
  key: CardId;
  x: number;
  y: number;
  st: number;
  done?: boolean;
}

export interface Ruin {
  x: number;
  y: number;
  r: number;
}

export interface Mods {
  dmg: number;
  hp: number;
  tdmg: number;
  sdmg: number;
  regen: number;
}

export interface State {
  phase: Phase;
  paused: boolean;
  wave: number;
  mana: number;
  wt: number;
  bt: number;
  q: SpawnGroup[];
  nextQ: SpawnGroup[] | null;
  ents: Entity[];
  proj: Projectile[];
  fx: Fx[];
  del: DelayedSpell[];
  ruins: Ruin[];
  hand: CardId[];
  cyc: CardId[];
  kills: number;
  nid: number;
  mods: Mods;
  taken: BoonId[];
  offer: BoonId[];
  sel: number | null;
  time: number;
  seed: number;
}
