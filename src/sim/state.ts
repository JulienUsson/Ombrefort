import { KING_POS, MANA_START, SIDE_TOWERS } from '../data/arena';
import { CARD_IDS } from '../data/cards';
import { ENEMY_HP_PER_WAVE, UNITS } from '../data/units';
import { normalizeSeed, shuffle } from './rng';
import type { Entity, Side, State, TowerId, UnitId } from './types';

export const isTower = (u: UnitId): u is TowerId => u === 'tower' || u === 'king';

export function addEntity(s: State, u: UnitId, side: Side, x: number, y: number): Entity {
  const def = UNITS[u];
  const mult = side === 'e' ? 1 + ENEMY_HP_PER_WAVE * (s.wave - 1) : isTower(u) ? 1 : s.mods.hp;
  const hp = Math.round(def.hp * mult);
  const e: Entity = { id: s.nid++, u, side, x, y, hp, max: hp, cd: def.hit * 0.5, tid: 0, rt: 0, frz: 0, fl: 0, atk: 0 };
  s.ents.push(e);
  return e;
}

export function createState(seed: number): State {
  const s: State = {
    phase: 'title',
    paused: false,
    wave: 0,
    mana: MANA_START,
    wt: 0,
    bt: 0,
    q: [],
    nextQ: null,
    ents: [],
    proj: [],
    fx: [],
    del: [],
    ruins: [],
    hand: [],
    cyc: [],
    kills: 0,
    nid: 1,
    mods: { dmg: 1, hp: 1, tdmg: 1, sdmg: 1, regen: 1 },
    taken: [],
    offer: [],
    sel: null,
    time: 0,
    seed: normalizeSeed(seed),
  };
  const deck = shuffle(s, CARD_IDS);
  s.hand = deck.slice(0, 4);
  s.cyc = deck.slice(4);
  for (const t of SIDE_TOWERS) addEntity(s, 'tower', 'p', t.x, t.y);
  addEntity(s, 'king', 'p', KING_POS.x, KING_POS.y);
  return s;
}

export const enemiesAlive = (s: State): number => s.ents.filter((e) => e.side === 'e' && e.hp > 0).length;

export const towersStanding = (s: State): number => s.ents.filter((e) => isTower(e.u)).length;
