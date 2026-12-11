import { AMPLE_MANA, ASSAULT_DELAY, COLS, ENEMY_KEEP, ENEMY_TOWERS, KING_POS, MANA_START, SIDE_TOWERS } from '../data/arena';
import { MAX_HAND } from '../data/run';
import { ELITE_HP_MULT, ENEMY_DMG_PER_FLOOR, ENEMY_HP_PER_FLOOR, STRUCTURE_HP_PER_FLOOR, UNITS } from '../data/units';
import { normalizeSeed, shuffle } from './rng';
import type { CardInst, Entity, FightSetup, Mods, RelicId, Side, State, TowerId, UnitId } from './types';
import { makeWaves } from './waves';

export const isTower = (u: UnitId): u is TowerId => u === 'tower' || u === 'king' || u === 'obelisk' || u === 'coeur';

export const isKeep = (u: UnitId): boolean => u === 'king' || u === 'coeur';

export const laneOf = (x: number): number => (x < COLS / 2 ? 0 : 1);

export function relicMods(relics: readonly RelicId[]): Mods {
  const m: Mods = { dmg: 1, hp: 1, tdmg: 1, sdmg: 1, regen: 1 };
  for (const r of relics) {
    if (r === 'regen') m.regen *= 1.2;
    else if (r === 'dmg') m.dmg *= 1.25;
    else if (r === 'hp') m.hp *= 1.25;
    else if (r === 'tdmg') m.tdmg *= 1.3;
    else if (r === 'sdmg') m.sdmg *= 1.4;
  }
  return m;
}

export function addEntity(s: State, u: UnitId, side: Side, x: number, y: number, mult = 1): Entity {
  const def = UNITS[u];
  let hpMult = 1;
  let pow = 1;
  if (side === 'e') {
    const perFloor = isTower(u) ? STRUCTURE_HP_PER_FLOOR : ENEMY_HP_PER_FLOOR;
    hpMult = (1 + perFloor * (s.floor - 1)) * (s.kind === 'elite' ? ELITE_HP_MULT : 1);
    pow = 1 + ENEMY_DMG_PER_FLOOR * (s.floor - 1);
  } else if (isTower(u)) {
    pow = s.mods.tdmg;
  } else {
    hpMult = s.mods.hp * mult;
    pow = s.mods.dmg * mult;
  }
  const hp = Math.round(def.hp * hpMult);
  const ln = isKeep(u) ? -1 : laneOf(x);
  const e: Entity = { id: s.nid++, u, side, ln, x, y, hp, max: hp, pow, cd: def.hit * 0.5, tid: 0, rt: 0, frz: 0, fl: 0, atk: 0 };
  s.ents.push(e);
  return e;
}

export const handSize = (deckSize: number): number => Math.max(1, Math.min(MAX_HAND, deckSize - 1));

export function emptyState(seed: number): State {
  return {
    phase: 'title',
    paused: false,
    floor: 1,
    kind: 'combat',
    mana: MANA_START,
    wt: 0,
    bt: 0,
    wonT: 0,
    q: [],
    waves: [],
    wave: 0,
    ents: [],
    proj: [],
    fx: [],
    del: [],
    ruins: [],
    deck: [],
    hand: [],
    cyc: [],
    kills: 0,
    nid: 1,
    mods: relicMods([]),
    sel: null,
    time: 0,
    seed: normalizeSeed(seed),
  };
}

export function placeTowers(s: State, towers: FightSetup['towers']): void {
  SIDE_TOWERS.forEach((t, i) => {
    const hp = towers[i as 0 | 1];
    if (hp === null || hp <= 0) {
      s.ruins.push({ x: t.x, y: t.y, r: UNITS.tower.r });
      return;
    }
    addEntity(s, 'tower', 'p', t.x, t.y).hp = Math.min(UNITS.tower.hp, hp);
  });
  addEntity(s, 'king', 'p', KING_POS.x, KING_POS.y).hp = Math.min(UNITS.king.hp, towers[2]);
}

export function placeEnemy(s: State): void {
  for (const t of ENEMY_TOWERS) addEntity(s, 'obelisk', 'e', t.x, t.y);
  addEntity(s, 'coeur', 'e', ENEMY_KEEP.x, ENEMY_KEEP.y);
}

export function createFight(setup: FightSetup): State {
  const s = emptyState(setup.seed);
  s.phase = 'between';
  s.bt = ASSAULT_DELAY;
  s.floor = setup.floor;
  s.kind = setup.kind;
  s.mods = relicMods(setup.relics);
  s.mana = MANA_START + (setup.relics.includes('ample') ? AMPLE_MANA : 0);
  s.deck = setup.deck.map((c) => ({ ...c }));
  const order = shuffle(s, s.deck.map((c) => c.uid));
  const n = handSize(order.length);
  s.hand = order.slice(0, n);
  s.cyc = order.slice(n);
  placeTowers(s, setup.towers);
  placeEnemy(s);
  const waves = makeWaves(s);
  s.q = waves.shift() ?? [];
  s.waves = waves;
  s.wave = 1;
  return s;
}

export const cardOf = (s: State, uid: number): CardInst | undefined => s.deck.find((c) => c.uid === uid);

export const enemiesAlive = (s: State): number => s.ents.filter((e) => e.side === 'e' && e.hp > 0 && !isTower(e.u)).length;

export const towersStanding = (s: State): number => s.ents.filter((e) => e.side === 'p' && isTower(e.u)).length;

export const riftOpen = (s: State, ln: number): boolean => s.ents.some((e) => e.u === 'obelisk' && e.ln === ln && e.hp > 0);

export function towerHp(s: State): FightSetup['towers'] {
  const side = (x: number) => s.ents.find((e) => e.u === 'tower' && e.x === x)?.hp ?? null;
  const [left, right] = SIDE_TOWERS;
  return [side(left.x), side(right.x), Math.max(0, s.ents.find((e) => e.u === 'king')?.hp ?? 0)];
}
