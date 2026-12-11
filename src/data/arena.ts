export const COLS = 18;
export const ROWS = 30;
export const RIVER_TOP = 14;
export const RIVER_BOTTOM = 16;
export const RIVER_MID = (RIVER_TOP + RIVER_BOTTOM) / 2;
export const DEPLOY_MIN_Y = RIVER_BOTTOM + 1;
export const KING_POS = { x: 9, y: 26.5 } as const;
export const ENEMY_ROW_Y = 4;
export const SPAWN_ZONE = { top: 2, bottom: RIVER_TOP - 2, edge: 1 } as const;
export const LANE_EDGE = 0.3;
export const AI = { defend: 0.3, ambush: 3, punishMana: 2, punishCooldown: 12, punishPull: 4 } as const;
export const MANA_MAX = 10;
export const MANA_START = 6;
export const MANA_SECONDS = 2.6;
export const TIDE_MULT = 1.5;
export const GAME_SPEEDS = [1.3, 2.2];
export const ASSAULT_DELAY = 5;
export const WAVE_LULL = 10;
export const AMPLE_MANA = 2;
export const TIDE_FLOOR = 7;
export const WON_PAUSE = 1.6;
export const AGGRO_RANGE = 5;
export const PROJECTILE_SPEED = 14;

export const FORMATIONS: Record<1 | 2 | 3 | 4 | 5, ReadonlyArray<readonly [number, number]>> = {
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
  5: [
    [-0.6, -0.45],
    [0.6, -0.45],
    [0, 0],
    [-0.6, 0.45],
    [0.6, 0.45],
  ],
};
