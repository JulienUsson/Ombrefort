import { COLS, DEPLOY_MIN_Y, FORMATIONS, ROWS } from '../data/arena';
import { CARDS, levelMult } from '../data/cards';
import { castSpell } from './combat';
import { addEntity, cardOf, laneOf } from './state';
import type { State } from './types';

export const canAct = (s: State): boolean => (s.phase === 'play' || s.phase === 'between') && !s.paused;

export const deployPos = (x: number, y: number): { x: number; y: number } => ({
  x: Math.max(0.7, Math.min(COLS - 0.7, x)),
  y: Math.max(DEPLOY_MIN_Y, Math.min(ROWS - 0.7, y)),
});

export function playCard(s: State, slot: number, x: number, y: number): boolean {
  if (!canAct(s)) return false;
  const uid = s.hand[slot];
  const inst = uid === undefined ? undefined : cardOf(s, uid);
  if (uid === undefined || !inst) return false;
  const c = CARDS[inst.key];
  if (s.mana < c.cost) {
    s.fx.push({ k: 'txt', x, y, t: 0, d: 0.9, txt: 'Pas assez de mana' });
    return false;
  }
  s.mana -= c.cost;
  if (c.kind === 'spell') {
    if (c.delay > 0) s.del.push({ at: s.time + c.delay, key: inst.key, lvl: inst.lvl, x, y, st: s.time });
    else castSpell(s, inst.key, inst.lvl, x, y);
  } else {
    const p = deployPos(x, y);
    const mult = levelMult(inst.key, inst.lvl);
    const ln = laneOf(p.x);
    for (const [ox, oy] of FORMATIONS[c.count]) {
      const e = addEntity(s, c.unit, 'p', p.x + ox, p.y + oy, mult);
      e.ln = ln;
      if (inst.item) e.pri = inst.item;
      if (inst.item === 'garde') {
        e.hx = e.x;
        e.hy = e.y;
      }
    }
  }
  s.cyc.push(uid);
  const next = s.cyc.shift();
  if (next !== undefined) s.hand[slot] = next;
  s.sel = null;
  return true;
}
