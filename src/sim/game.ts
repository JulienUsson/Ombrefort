import { FIRST_WAVE_DELAY } from '../data/arena';
import { rand } from './rng';
import { addEntity, createState } from './state';
import type { EnemyId, Side, State, TroopId } from './types';
import { makeWave } from './waves';

export function newGame(seed: number): State {
  const s = createState(seed);
  s.phase = 'between';
  s.bt = FIRST_WAVE_DELAY;
  s.nextQ = makeWave(s, 1);
  return s;
}

const SCENE: ReadonlyArray<readonly [TroopId | EnemyId, Side, number, number]> = [
  ['rodeur', 'e', 3.1, 15.2],
  ['rodeur', 'e', 3.9, 14.4],
  ['rodeur', 'e', 3.4, 13.4],
  ['brute', 'e', 14.5, 11.8],
  ['chauve', 'e', 6.2, 17.8],
  ['chauve', 'e', 7, 18.6],
  ['cracheur', 'e', 13.8, 9.6],
  ['lancier', 'p', 2.9, 17.6],
  ['lancier', 'p', 4.1, 17.8],
  ['lancier', 'p', 3.5, 18.6],
  ['archere', 'p', 5.6, 20.6],
  ['archere', 'p', 6.5, 21.1],
  ['mage', 'p', 13.2, 19.8],
  ['luciole', 'p', 12.6, 13.2],
  ['luciole', 'p', 13.3, 12.8],
];

export function titleScene(seed: number): State {
  const s = createState(seed);
  s.wave = 1;
  for (const [u, side, x, y] of SCENE) {
    const e = addEntity(s, u, side, x, y);
    if (rand(s) < 0.4) e.hp = Math.round(e.max * 0.6);
  }
  s.wave = 0;
  const shot = { tid: 0, dmg: 0, splash: 0, hitsAir: true } as const;
  s.proj.push(
    { ...shot, x: 6, y: 19.8, tx: 6.2, ty: 17.6, side: 'p', k: 'archere' },
    { ...shot, x: 13.4, y: 18.9, tx: 14.2, ty: 13.5, side: 'p', k: 'mage' },
    { ...shot, x: 3.5, y: 22.6, tx: 3.6, ty: 15.5, side: 'p', k: 'tower' },
  );
  return s;
}
