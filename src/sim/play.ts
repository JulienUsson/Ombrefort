import { COLS, DEPLOY_MIN_Y, FORMATIONS, ROWS } from '../data/arena';
import { CARDS, RELIC_FX, levelMult } from '../data/cards';
import { UNITS } from '../data/units';
import { castSpell } from './combat';
import { addEntity, cardCost, cardOf, hasRelic, laneOf } from './state';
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
  const cost = cardCost(s, inst.key);
  if (s.mana < cost) {
    s.fx.push({ k: 'txt', x, y, t: 0, d: 0.9, txt: 'Pas assez de mana' });
    return false;
  }
  s.mana -= cost;
  if (c.kind === 'spell') {
    s.casts = (s.casts ?? 0) + 1;
    if (c.delay > 0) s.del.push({ at: s.time + c.delay, key: inst.key, lvl: inst.lvl, x, y, st: s.time });
    else castSpell(s, inst.key, inst.lvl, x, y);
  } else {
    const p = deployPos(x, y);
    const mult = levelMult(inst.key, inst.lvl);
    const ln = laneOf(s, p.x);
    const count = c.count >= 3 && hasRelic(s, 'banner') ? ((c.count + 1) as 4 | 5) : c.count;
    let hp = hasRelic(s, 'bulwark') && c.cost >= RELIC_FX.bulwark.from ? RELIC_FX.bulwark.hp : 1;
    let pow = 1;
    if (UNITS[c.unit].air && hasRelic(s, 'sky')) {
      hp *= RELIC_FX.sky;
      pow *= RELIC_FX.sky;
    }
    for (const [ox, oy] of FORMATIONS[count]) {
      const e = addEntity(s, c.unit, 'p', p.x + ox, p.y + oy, mult);
      e.ln = ln;
      e.hp = e.max = Math.round(e.max * hp);
      e.pow *= pow;
    }
  }
  s.cyc.push(uid);
  const next = s.cyc.shift();
  if (next !== undefined) s.hand[slot] = next;
  s.sel = null;
  return true;
}
