import { AMPLE_MANA, ASSAULT_DELAY, COLS, ENEMY_ROW_Y, KING_POS, LANE_EDGE, MANA_START } from '../data/arena';
import { CARDS } from '../data/cards';
import { FIRST_LAYOUT, LAYOUTS, SHARED_TOWER } from '../data/layouts';
import { MAX_HAND } from '../data/run';
import { ASC_FX } from '../data/meta';
import { ELITE_HP_MULT, ENEMY_DMG_PER_FLOOR, ENEMY_HP_PER_FLOOR, STRUCTURE_HP_PER_FLOOR, TOWER_COUNT_HP, UNITS } from '../data/units';
import { normalizeSeed, shuffle } from './rng';
import type { CardId, CardInst, Entity, FightSetup, Lane, Mods, RelicId, Side, State, TowerId, UnitId } from './types';
import { makeWaves } from './waves';

export const isTower = (u: UnitId): u is TowerId => u === 'king' || u === 'obelisk';

export const isKeep = (u: UnitId): boolean => u === 'king';

export function lanesFor(bridges: readonly number[]): Lane[] {
  const b = [...bridges].sort((p, q) => p - q);
  return b.map((x, i) => ({
    x,
    min: i === 0 ? LANE_EDGE : (b[i - 1]! + x) / 2,
    max: i === b.length - 1 ? COLS - LANE_EDGE : (x + b[i + 1]!) / 2,
  }));
}

export function laneOf(s: State, x: number): number {
  let best = -1;
  let bd = Infinity;
  s.lanes.forEach((l, i) => {
    const d = Math.abs(l.x - x);
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  return best;
}

function towerLane(s: State, x: number): number {
  const d = s.lanes.map((l) => Math.abs(l.x - x)).sort((p, q) => p - q);
  return d.length > 1 && d[1]! - d[0]! < SHARED_TOWER ? -1 : laneOf(s, x);
}

export const hasRelic = (s: State, r: RelicId): boolean => !!s.relics?.includes(r);

export function cardCost(s: State, key: CardId): number {
  const c = CARDS[key];
  if (c.kind === 'spell') {
    if (hasRelic(s, 'echo') && !s.casts) return 0;
    return Math.max(1, c.cost - (hasRelic(s, 'focus') ? 1 : 0));
  }
  return Math.max(1, c.cost - (hasRelic(s, 'wings') && UNITS[c.unit].air ? 1 : 0));
}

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
    hpMult = (1 + perFloor * (s.floor - 1)) * (s.kind === 'elite' ? ELITE_HP_MULT : 1) * ((s.asc ?? 0) >= 1 && !isTower(u) ? ASC_FX.enemyHp : 1);
    pow = (1 + ENEMY_DMG_PER_FLOOR * (s.floor - 1)) * ((s.asc ?? 0) >= 5 ? ASC_FX.enemyDmg : 1);
  } else if (isTower(u)) {
    pow = s.mods.tdmg;
  } else {
    hpMult = s.mods.hp * mult;
    pow = s.mods.dmg * mult;
  }
  const hp = Math.round(def.hp * hpMult);
  const ln = isKeep(u) ? -1 : u === 'obelisk' ? towerLane(s, x) : laneOf(s, x);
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
    lanes: [],
    layout: '',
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

export function setLayout(s: State, index: number): void {
  const layout = LAYOUTS[index] ?? LAYOUTS[FIRST_LAYOUT]!;
  s.layout = layout.name;
  s.lanes = lanesFor(layout.bridges);
  const share = TOWER_COUNT_HP[layout.towers.length] ?? 1;
  for (const x of layout.towers) {
    const t = addEntity(s, 'obelisk', 'e', x, ENEMY_ROW_Y);
    t.hp = t.max = Math.round(t.max * share);
    t.pow *= share;
  }
}

export function placeKeep(s: State, hp: number): void {
  addEntity(s, 'king', 'p', KING_POS.x, KING_POS.y).hp = Math.max(1, Math.min(UNITS.king.hp, hp));
}

export function createFight(setup: FightSetup): State {
  const s = emptyState(setup.seed);
  s.phase = 'between';
  s.bt = ASSAULT_DELAY;
  s.floor = setup.floor;
  s.kind = setup.kind;
  s.mods = relicMods(setup.relics);
  s.relics = [...setup.relics];
  if (setup.asc) s.asc = setup.asc;
  s.mana = MANA_START + (setup.relics.includes('ample') ? AMPLE_MANA : 0);
  s.deck = setup.deck.map((c) => ({ ...c }));
  const order = shuffle(s, s.deck.map((c) => c.uid));
  const n = handSize(order.length);
  s.hand = order.slice(0, n);
  s.cyc = order.slice(n);
  setLayout(s, setup.layout);
  placeKeep(s, setup.keep);
  const waves = makeWaves(s);
  s.q = waves.shift() ?? [];
  s.waves = waves;
  s.wave = 1;
  return s;
}

export const cardOf = (s: State, uid: number): CardInst | undefined => s.deck.find((c) => c.uid === uid);

export const enemiesAlive = (s: State): number => s.ents.filter((e) => e.side === 'e' && e.hp > 0 && !isTower(e.u)).length;

export const towersLeft = (s: State): number => s.ents.filter((e) => e.u === 'obelisk' && e.hp > 0).length;

export const keepHp = (s: State): number => Math.max(0, s.ents.find((e) => e.u === 'king')?.hp ?? 0);
