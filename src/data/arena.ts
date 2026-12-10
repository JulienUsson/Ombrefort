export const COLS = 18;
export const ROWS = 30;
export const RIVER_TOP = 14;
export const RIVER_BOTTOM = 16;
export const RIVER_MID = (RIVER_TOP + RIVER_BOTTOM) / 2;
export const BRIDGES = [3.5, 14.5] as const;
export const DEPLOY_MIN_Y = RIVER_BOTTOM + 1;
export const LAST_WAVE = 12;
export const SIDE_TOWERS = [
  { x: 3.5, y: 23.5 },
  { x: 14.5, y: 23.5 },
] as const;
export const KING_POS = { x: 9, y: 27.3 } as const;
export const MANA_MAX = 10;
export const MANA_START = 6;
export const MANA_SECONDS = 2.6;
export const TIDE_WAVE = 8;
export const TIDE_MULT = 1.5;
export const BETWEEN_SECONDS = 7;
export const FIRST_WAVE_DELAY = 5;
export const BOON_EVERY = 3;
export const AGGRO_RANGE = 5;
export const PROJECTILE_SPEED = 14;

export const FORMATIONS: Record<1 | 2 | 3 | 4, ReadonlyArray<readonly [number, number]>> = {
  1: [[0, 0]],
  2: [
    [-0.5, 0],
    [0.5, 0],
  ],
  3: [
    [-0.55, 0.3],
    [0.55, 0.3],
    [0, -0.45],
  ],
  4: [
    [-0.45, -0.45],
    [0.45, -0.45],
    [-0.45, 0.45],
    [0.45, 0.45],
  ],
};
