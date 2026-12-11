export type Side = 'p' | 'e';
export type TroopId =
  | 'lancier'
  | 'archere'
  | 'golem'
  | 'mage'
  | 'luciole'
  | 'baliste'
  | 'bombardier'
  | 'faucon'
  | 'chevalier'
  | 'ecuyer'
  | 'cavalier'
  | 'pretresse'
  | 'necro'
  | 'squelette'
  | 'sapeur';
export type EnemyId =
  | 'rodeur'
  | 'chauve'
  | 'cracheur'
  | 'brute'
  | 'belier'
  | 'colosse'
  | 'boutefeu'
  | 'chaman'
  | 'spectre'
  | 'carapace'
  | 'mere'
  | 'larve'
  | 'mortier';
export type GroupEnemyId = Exclude<EnemyId, 'colosse' | 'larve'>;
export type TowerId = 'king' | 'obelisk';
export type UnitId = TroopId | EnemyId | TowerId;
export type CardId =
  | 'lance'
  | 'arch'
  | 'lucio'
  | 'bomb'
  | 'faucon'
  | 'golem'
  | 'mage'
  | 'bal'
  | 'meteor'
  | 'gel'
  | 'soin'
  | 'eclair'
  | 'chev'
  | 'ecuy'
  | 'cava'
  | 'pret'
  | 'necro'
  | 'sape'
  | 'fleches'
  | 'rage';
export type RelicId =
  | 'regen'
  | 'dmg'
  | 'hp'
  | 'tdmg'
  | 'sdmg'
  | 'ample'
  | 'banner'
  | 'martyr'
  | 'ossuary'
  | 'phylactery'
  | 'harvest'
  | 'echo'
  | 'focus'
  | 'surge'
  | 'static'
  | 'bulwark'
  | 'cleave'
  | 'wings'
  | 'sky'
  | 'siege'
  | 'plunder'
  | 'bastion'
  | 'vampire';
export type RelicTag = 'Essaim' | 'Nécro' | 'Sorts' | 'Colosses' | 'Volants' | 'Siège' | 'Donjon' | 'Général';
export type Rarity = 'common' | 'rare';
export type FightKind = 'combat' | 'elite' | 'boss';
export type Phase = 'title' | 'between' | 'play' | 'won' | 'over';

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
  heal?: number;
  healR?: number;
  summon?: { u: TroopId | EnemyId; n: number; every: number };
  armor?: number;
  kamikaze?: boolean;
}

interface CardBase {
  name: string;
  cost: number;
  rarity: Rarity;
  desc: string;
}

export interface TroopCard extends CardBase {
  kind: 'troop';
  unit: TroopId;
  count: 1 | 2 | 3 | 4;
}

export interface SpellCard extends CardBase {
  kind: 'spell';
  effect: 'damage' | 'heal' | 'bolt' | 'rage';
  radius: number;
  amount: number;
  freeze?: number;
  targets?: number;
  rage?: number;
  delay: number;
}

export type Card = TroopCard | SpellCard;

export interface CardInst {
  uid: number;
  key: CardId;
  lvl: number;
  n?: number;
}

export interface Entity {
  id: number;
  u: UnitId;
  side: Side;
  ln: number;
  x: number;
  y: number;
  hp: number;
  max: number;
  pow: number;
  cd: number;
  tid: number;
  rt: number;
  frz: number;
  fl: number;
  atk: number;
  lk?: number;
  sm?: number;
  rg?: number;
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
  | { k: 'puff' | 'boom' | 'ice' | 'heal'; x: number; y: number; r: number; t: number; d: number; c: string }
  | { k: 'bolt'; x: number; y: number; t: number; d: number }
  | { k: 'txt' | 'ban'; x: number; y: number; t: number; d: number; txt: string };

export interface SpawnGroup {
  t: number;
  u: EnemyId;
  n: number;
  ln: number;
}

export interface Lane {
  x: number;
  min: number;
  max: number;
}

export interface DelayedSpell {
  at: number;
  key: CardId;
  lvl: number;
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
  floor: number;
  kind: FightKind;
  mana: number;
  wt: number;
  bt: number;
  wonT: number;
  q: SpawnGroup[];
  waves: SpawnGroup[][];
  wave: number;
  ents: Entity[];
  proj: Projectile[];
  fx: Fx[];
  del: DelayedSpell[];
  ruins: Ruin[];
  lanes: Lane[];
  layout: string;
  punish?: number;
  relics?: RelicId[];
  asc?: number;
  casts?: number;
  zap?: number;
  deck: CardInst[];
  hand: number[];
  cyc: number[];
  kills: number;
  nid: number;
  mods: Mods;
  sel: number | null;
  time: number;
  seed: number;
}

export interface FightSetup {
  seed: number;
  floor: number;
  kind: FightKind;
  deck: CardInst[];
  relics: RelicId[];
  keep: number;
  layout: number;
  asc?: number;
}
