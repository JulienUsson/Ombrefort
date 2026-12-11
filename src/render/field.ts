import { COLS, ENEMY_ROW_Y, KING_POS, RIVER_BOTTOM, RIVER_TOP, ROWS } from '../data/arena';
import type { State } from '../sim/types';
import { type Ctx, circ, ell, line } from './shapes';

export function drawField(c: Ctx, clock: number, s: State): void {
  const bridges = s.lanes.map((l) => l.x);
  c.fillStyle = '#6db54c';
  c.fillRect(0, 0, COLS, ROWS);
  c.fillStyle = 'rgba(255,255,255,.06)';
  for (let y = 0; y < ROWS; y++) for (let x = y % 2; x < COLS; x += 2) c.fillRect(x, y, 1, 1);
  const road = 'rgba(214,190,128,.35)';
  const row = [...s.ents.filter((e) => e.u === 'obelisk').map((e) => e.x), ...s.ruins.filter((r) => r.y < RIVER_TOP).map((r) => r.x)];
  c.fillStyle = road;
  if (row.length) c.fillRect(Math.min(...row), ENEMY_ROW_Y - 0.45, Math.max(...row) - Math.min(...row), 0.9);
  for (const bx of bridges) {
    c.fillRect(bx - 0.7, ENEMY_ROW_Y, 1.4, RIVER_BOTTOM + 0.9 - ENEMY_ROW_Y);
    line(c, bx, RIVER_BOTTOM + 0.9, KING_POS.x, KING_POS.y - 1, road, 1.4);
  }
  const fog = c.createLinearGradient(0, 0, 0, RIVER_TOP);
  fog.addColorStop(0, 'rgba(30,14,48,.6)');
  fog.addColorStop(1, 'rgba(30,14,48,0)');
  c.fillStyle = fog;
  c.fillRect(0, 0, COLS, RIVER_TOP);
  c.fillStyle = '#2e7a45';
  c.fillRect(0, RIVER_TOP - 0.15, COLS, RIVER_BOTTOM - RIVER_TOP + 0.3);
  const water = c.createLinearGradient(0, RIVER_TOP, 0, RIVER_BOTTOM);
  water.addColorStop(0, '#3a8fd0');
  water.addColorStop(0.5, '#5ab3ea');
  water.addColorStop(1, '#3a8fd0');
  c.fillStyle = water;
  c.fillRect(0, RIVER_TOP, COLS, RIVER_BOTTOM - RIVER_TOP);
  for (let i = 0; i < 9; i++) {
    const x = ((i * 2.3 + clock * 0.6) % (COLS + 2)) - 1;
    const y = RIVER_TOP + 0.4 + (i % 3) * 0.6;
    line(c, x, y, x + 0.7, y, 'rgba(255,255,255,.45)', 0.06);
  }
  const h = RIVER_BOTTOM - RIVER_TOP;
  for (const bx of bridges) {
    c.fillStyle = 'rgba(0,0,0,.2)';
    c.fillRect(bx - 0.85, RIVER_TOP - 0.25, 2, h + 0.8);
    c.fillStyle = '#a8743f';
    c.fillRect(bx - 1, RIVER_TOP - 0.4, 2, h + 0.8);
    for (let y = RIVER_TOP - 0.2; y < RIVER_BOTTOM + 0.4; y += 0.4) line(c, bx - 0.95, y, bx + 0.95, y, '#7d5230', 0.05);
    c.fillStyle = '#6b4423';
    c.fillRect(bx - 1.08, RIVER_TOP - 0.45, 0.16, h + 0.9);
    c.fillRect(bx + 0.92, RIVER_TOP - 0.45, 0.16, h + 0.9);
  }
  for (const r of s.ruins) {
    ell(c, r.x, r.y + 0.2, r.r, r.r * 0.7, 'rgba(0,0,0,.2)');
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9;
      circ(c, r.x + Math.cos(a) * r.r * 0.55, r.y + Math.sin(a) * r.r * 0.45, 0.35 - 0.03 * i, i % 2 ? '#7d8588' : '#a2aaad');
    }
  }
}
