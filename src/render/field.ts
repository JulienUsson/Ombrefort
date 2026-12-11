import { BRIDGES, COLS, ENEMY_KEEP, ENEMY_TOWERS, KING_POS, RIVER_BOTTOM, RIVER_TOP, ROWS, SIDE_TOWERS, SPAWN_Y } from '../data/arena';
import type { Ruin } from '../sim/types';
import { SHADOW_EYE } from './palette';
import { type Ctx, circ, ell, line } from './shapes';

export function drawField(c: Ctx, clock: number, ruins: readonly Ruin[], rifts: readonly number[]): void {
  c.fillStyle = '#6db54c';
  c.fillRect(0, 0, COLS, ROWS);
  c.fillStyle = 'rgba(255,255,255,.06)';
  for (let y = 0; y < ROWS; y++) for (let x = y % 2; x < COLS; x += 2) c.fillRect(x, y, 1, 1);
  const [left, right] = SIDE_TOWERS;
  c.fillStyle = 'rgba(214,190,128,.35)';
  const [eLeft, eRight] = ENEMY_TOWERS;
  for (const bx of BRIDGES) c.fillRect(bx - 0.7, eLeft.y, 1.4, left.y - eLeft.y);
  c.fillRect(left.x, left.y - 0.5, right.x - left.x, 0.9);
  c.fillRect(KING_POS.x - 0.7, left.y, 1.4, KING_POS.y - left.y - 0.8);
  c.fillRect(eLeft.x, eLeft.y - 0.4, eRight.x - eLeft.x, 0.9);
  c.fillRect(ENEMY_KEEP.x - 0.7, ENEMY_KEEP.y + 0.8, 1.4, eLeft.y - ENEMY_KEEP.y - 0.8);
  const fog = c.createLinearGradient(0, 0, 0, RIVER_TOP);
  fog.addColorStop(0, 'rgba(30,14,48,.6)');
  fog.addColorStop(1, 'rgba(30,14,48,0)');
  c.fillStyle = fog;
  c.fillRect(0, 0, COLS, RIVER_TOP);
  for (const ln of rifts) drawRift(c, BRIDGES[ln as 0 | 1] ?? 0, SPAWN_Y + 0.3, clock);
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
  for (const bx of BRIDGES) {
    c.fillStyle = 'rgba(0,0,0,.2)';
    c.fillRect(bx - 0.85, RIVER_TOP - 0.25, 2, h + 0.8);
    c.fillStyle = '#a8743f';
    c.fillRect(bx - 1, RIVER_TOP - 0.4, 2, h + 0.8);
    for (let y = RIVER_TOP - 0.2; y < RIVER_BOTTOM + 0.4; y += 0.4) line(c, bx - 0.95, y, bx + 0.95, y, '#7d5230', 0.05);
    c.fillStyle = '#6b4423';
    c.fillRect(bx - 1.08, RIVER_TOP - 0.45, 0.16, h + 0.9);
    c.fillRect(bx + 0.92, RIVER_TOP - 0.45, 0.16, h + 0.9);
  }
  for (const r of ruins) {
    ell(c, r.x, r.y + 0.2, r.r, r.r * 0.7, 'rgba(0,0,0,.2)');
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9;
      circ(c, r.x + Math.cos(a) * r.r * 0.55, r.y + Math.sin(a) * r.r * 0.45, 0.35 - 0.03 * i, i % 2 ? '#7d8588' : '#a2aaad');
    }
  }
}

function drawRift(c: Ctx, x: number, y: number, clock: number): void {
  const g = c.createRadialGradient(x, y, 0.1, x, y, 1.6);
  g.addColorStop(0, '#0c0712');
  g.addColorStop(0.55, 'rgba(90,40,130,.8)');
  g.addColorStop(1, 'rgba(90,40,130,0)');
  c.save();
  c.translate(x, y);
  c.scale(1, 0.55);
  c.translate(-x, -y);
  circ(c, x, y, 1.6, g);
  c.restore();
  for (let i = 0; i < 5; i++) {
    const a = clock * 1.6 + i * 1.257;
    circ(c, x + Math.cos(a) * 1.1, y + Math.sin(a) * 0.55, 0.07, SHADOW_EYE);
  }
}
