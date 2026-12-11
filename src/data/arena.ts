export const COLS = 18;
export const ROWS = 30;
export const RIVER_TOP = 14;
export const RIVER_BOTTOM = 16;
export const RIVER_MID = (RIVER_TOP + RIVER_BOTTOM) / 2;
export const BRIDGES = [3.5, 14.5] as const;
export const DEPLOY_MIN_Y = RIVER_BOTTOM + 1;
export const SIDE_TOWERS = [
  { x: 3.5, y: 23.5 },
  { x: 14.5, y: 23.5 },
] as const;
export const KING_POS = { x: 9, y: 27.3 } as const;
export const ENEMY_TOWERS = [
  { x: 3.5, y: 6.5 },
  { x: 14.5, y: 6.5 },
] as const;
export const ENEMY_KEEP = { x: 9, y: 2.7 } as const;
export const SPAWN_Y = 8.9;
export const LANE_SPREAD = 3.4;
export const LANES = [
  { min: 0.3, max: BRIDGES[0] + LANE_SPREAD },
  { min: BRIDGES[1] - LANE_SPREAD, max: COLS - 0.3 },
] as const;
export const MANA_MAX = 10;
export const MANA_START = 6;
export const MANA_SECONDS = 2.6;
export const TIDE_MULT = 1.5;
export const ASSAULT_DELAY = 5;
export const WAVE_PAUSE = 4;
export const WAVE_INTERVAL = 26;
export const AMPLE_MANA = 2;
export const TIDE_FLOOR = 8;
export const WON_PAUSE = 1.6;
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
